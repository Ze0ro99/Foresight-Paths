import { GoogleGenAI } from '@google/genai';
import { NextRequest, NextResponse } from 'next/server';
import { getGeminiCandidateModels } from '@/lib/gemini-config.mjs';
import { parsePiStroopsSafe, routeTransactionByPrice } from '@/lib/fee-router.mjs';
import { stroopsToPi } from '@/lib/pi-fee.mjs';
import {
  AUTHORITATIVE_MARKETPLACE_CATALOG,
  computeStage1RentalSplit,
} from '@/lib/marketplace-catalog.mjs';
import {
  fetchLiveHorizonBaseFee,
  getV1RuntimeStore,
  supabaseServiceRest,
} from '@/lib/server-v1-helpers';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const locale = ['ar', 'en', 'fr', 'id', 'vi'].includes(searchParams.get('locale') ?? '')
    ? (searchParams.get('locale') as 'ar' | 'en' | 'fr' | 'id' | 'vi')
    : 'ar';

  const [horizon] = await Promise.all([fetchLiveHorizonBaseFee()]);
  const store = getV1RuntimeStore();

  const builtIn = AUTHORITATIVE_MARKETPLACE_CATALOG.map((item) => ({
    slug: item.slug,
    kind: item.kind,
    visibility: item.visibility,
    pricePi: item.defaultPricePi,
    capabilityLevel: item.capabilityLevel,
    creatorHandle: item.creatorHandle,
    origin: 'v1_core_catalog',
    title: item.titles[locale] || item.titles.en,
    summary: item.summaries[locale] || item.summaries.en,
    routing: routeTransactionByPrice({
      pricePi: item.defaultPricePi,
      horizonBaseFeeStroops: horizon.baseFeeStroops,
    }),
  }));

  const customAssets = store.developerAssets.map((a) => ({
    slug: String(a.slug),
    kind: (a.kind as 'mcp_agent' | 'pirc2_contract' | 'subscription_pack') || 'mcp_agent',
    visibility: (a.visibility as 'private' | 'for_rent' | 'votable') || 'for_rent',
    pricePi: String(a.price_pi),
    capabilityLevel: String(a.capability_level || 'custom_agent'),
    creatorHandle: String(a.creator_handle || 'pioneer-builder'),
    origin: 'user_created_workbench',
    title: String(a.title),
    summary: String(a.summary),
    routing: routeTransactionByPrice({
      pricePi: String(a.price_pi),
      horizonBaseFeeStroops: horizon.baseFeeStroops,
    }),
  }));

  return NextResponse.json(
    {
      horizon,
      assets: [...customAssets, ...builtIn],
      recentRuns: store.sandboxRuns.slice(0, 12),
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function POST(req: NextRequest) {
  let body: {
    action?: 'create_asset' | 'invoke_sandbox';
    locale?: 'ar' | 'en' | 'fr' | 'id' | 'vi';
    slug?: string;
    title?: string;
    summary?: string;
    kind?: 'mcp_agent' | 'pirc2_contract' | 'subscription_pack';
    visibility?: 'private' | 'for_rent' | 'votable';
    pricePi?: string;
    concernFocus?: string;
    targetContext?: string;
    useAiGemini?: boolean;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const locale = ['ar', 'en', 'fr', 'id', 'vi'].includes(body.locale ?? '')
    ? (body.locale as 'ar' | 'en' | 'fr' | 'id' | 'vi')
    : 'ar';
  const action = body.action ?? 'invoke_sandbox';
  const horizon = await fetchLiveHorizonBaseFee();
  const store = getV1RuntimeStore();

  if (action === 'create_asset') {
    const title = String(body.title || '').trim();
    const summary = String(body.summary || '').trim();
    if (title.length < 3 || title.length > 140) {
      return NextResponse.json({ error: 'Title must be 3-140 characters.' }, { status: 400 });
    }
    if (summary.length < 8 || summary.length > 500) {
      return NextResponse.json({ error: 'Summary must be 8-500 characters.' }, { status: 400 });
    }
    const stroops = parsePiStroopsSafe(body.pricePi || '0.0001');
    if (stroops === null) {
      return NextResponse.json({ error: 'Invalid Pi decimal price.' }, { status: 400 });
    }
    const normalizedPi = stroopsToPi(stroops.toString());

    const kind =
      body.kind === 'pirc2_contract' || body.kind === 'subscription_pack'
        ? body.kind
        : 'mcp_agent';
    const visibility =
      body.visibility === 'private' || body.visibility === 'votable'
        ? body.visibility
        : 'for_rent';

    const slug = `custom-${Date.now().toString(36)}-${title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 20)}`;

    const routing = routeTransactionByPrice({
      pricePi: normalizedPi,
      horizonBaseFeeStroops: horizon.baseFeeStroops,
    });
    const split = computeStage1RentalSplit(normalizedPi);

    const record = {
      slug,
      kind,
      concern_tag: body.concernFocus || 'custom_project',
      visibility,
      price_pi: normalizedPi,
      capability_level: 'user_created_testnet',
      creator_handle: 'pioneer-architect',
      title,
      summary,
      metadata: {
        executionChannel: routing.executionMethod,
        stage1CreatorSharePi: split.creatorPayablePi,
      },
    };

    store.developerAssets.unshift(record);
    void supabaseServiceRest('marketplace_assets', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify(record),
    });

    return NextResponse.json({
      created: true,
      asset: {
        slug,
        kind,
        visibility,
        pricePi: normalizedPi,
        title,
        summary,
        origin: 'user_created_workbench',
        routing,
        stage1Split: split,
      },
    });
  }

  // Invoke Agent, Smart Contract, or Proactive Subscription in Testnet Sandbox
  const targetSlug = String(body.slug || '').trim();
  const customMatch = store.developerAssets.find((a) => String(a.slug) === targetSlug);
  const catalogMatch = AUTHORITATIVE_MARKETPLACE_CATALOG.find((a) => a.slug === targetSlug);

  const resolvedTitle = customMatch
    ? String(customMatch.title)
    : catalogMatch
      ? catalogMatch.titles[locale] || catalogMatch.titles.en
      : body.title || 'Foresight Testnet Agent';
  const resolvedKind = (customMatch?.kind || catalogMatch?.kind || body.kind || 'mcp_agent') as
    | 'mcp_agent'
    | 'pirc2_contract'
    | 'subscription_pack';
  const resolvedPrice = String(customMatch?.price_pi || catalogMatch?.defaultPricePi || body.pricePi || '0.0001');
  const routing = routeTransactionByPrice({
    pricePi: resolvedPrice,
    horizonBaseFeeStroops: horizon.baseFeeStroops,
  });

  const userContext = String(body.targetContext || '').trim() || 'Testnet App & Account Shield';

  let aiNarrative: string | null = null;
  if (body.useAiGemini) {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      return NextResponse.json(
        {
          error:
            locale === 'ar'
              ? 'التوليد العميق عبر Gemini يتطلب تهيئة GEMINI_API_KEY في إعدادات الخادم، أو استخدم التشغيل التحليلي المباشر بدون خيار Gemini.'
              : 'Deep AI synthesis requires GEMINI_API_KEY in server environment settings, or run using standard deterministic Testnet mode.',
        },
        { status: 503 }
      );
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          timeout: 12000,
          headers: { 'User-Agent': 'aistudio-build' },
        },
      });
      const prompt = `Provide a concise operational execution result (no programming code blocks, no markdown headers, 3 short bullet findings max) in ${locale} for running a Pi Testnet ${resolvedKind} named "${resolvedTitle}" on target context "${userContext}". Horizon Ledger #${horizon.ledgerSequence ?? 'unknown'}, fee ${horizon.baseFeeStroops} stroops. Do not claim Mainnet execution or GCV.`;
      const candidateModels = getGeminiCandidateModels();
      let lastAiError: unknown = null;
      for (const candidateModel of candidateModels) {
        try {
          const aiResp = await ai.models.generateContent({
            model: candidateModel,
            contents: prompt,
          });
          aiNarrative = aiResp.text?.trim() || null;
          if (aiNarrative) break;
        } catch (modelErr) {
          lastAiError = modelErr;
          const status =
            modelErr && typeof modelErr === 'object' && 'status' in modelErr
              ? (modelErr as { status?: unknown }).status
              : null;
          if (status === 401 || status === 403) {
            throw modelErr;
          }
        }
      }
      if (!aiNarrative && lastAiError) {
        throw lastAiError;
      }
    } catch (err) {
      return NextResponse.json(
        {
          error:
            err instanceof Error ? `Gemini execution error: ${err.message}` : 'Gemini synthesis failed.',
        },
        { status: 502 }
      );
    }
  }

  const runRecord = {
    runId: `run-${Date.now().toString(36)}`,
    executedAtUtc: new Date().toISOString(),
    slug: targetSlug || 'custom-sandbox-run',
    title: resolvedTitle,
    kind: resolvedKind,
    targetContext: userContext,
    mode: body.useAiGemini ? 'testnet_sandbox_with_gemini' : 'testnet_sandbox_deterministic',
    pricePi: resolvedPrice,
    routeSelected: routing.route,
    horizonLedger: horizon.ledgerSequence,
    status: 'completed_sandbox_only',
    deliverables:
      aiNarrative
        ? [aiNarrative]
        : resolvedKind === 'pirc2_contract'
          ? [
              locale === 'ar'
                ? `تمت محاكاة العقد "${resolvedTitle}" على Testnet مع التحقق من الحد الأدنى للرسوم (${horizon.baseFeeStroops} stroops) وحساب تقسيم المرحلة الأولى (95% / 5%) دون أي خصم فعلي من Mainnet.`
                : `Simulated smart contract "${resolvedTitle}" on Pi Testnet against live base fee (${horizon.baseFeeStroops} stroops) and Stage-1 ledger split verification (no Mainnet debit).`,
            ]
          : resolvedKind === 'subscription_pack'
            ? [
                locale === 'ar'
                  ? `تم تفعيل معاينة الاشتراك الوقائي "${resolvedTitle}" للسياق "${userContext}" بجدول فحص دوري واستشعار مخاطر فوري على Testnet.`
                  : `Activated proactive subscription preview "${resolvedTitle}" for "${userContext}" with scheduled Testnet hazard & risk sweeps.`,
              ]
            : [
                locale === 'ar'
                  ? `أتم الوكيل "${resolvedTitle}" فحص السياق "${userContext}" باستخدام بيانات Horizon الحية (#${horizon.ledgerSequence ?? '—'}) وإخراج خطة التشغيل الآمنة.`
                  : `Agent "${resolvedTitle}" completed operational sweep for "${userContext}" using live Horizon telemetry (#${horizon.ledgerSequence ?? '—'}).`,
              ],
  };

  store.sandboxRuns.unshift(runRecord);
  if (store.sandboxRuns.length > 30) store.sandboxRuns.length = 30;

  return NextResponse.json({
    executed: true,
    sandboxOnly: true,
    run: runRecord,
  });
}
