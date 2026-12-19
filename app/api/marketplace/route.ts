import { NextRequest, NextResponse } from 'next/server';
import {
  AUTHORITATIVE_MARKETPLACE_CATALOG,
  computeStage1RentalSplit,
  deriveRiskBundlesFromSignals,
  recommendMarketplaceAssets,
} from '@/lib/marketplace-catalog.mjs';
import { isValidIdempotencyKey, parsePiStroopsSafe, routeTransactionByPrice } from '@/lib/fee-router.mjs';
import {
  fetchLiveHorizonBaseFee,
  getV1RuntimeStore,
  supabaseServiceRest,
} from '@/lib/server-v1-helpers';
import { getVerifiedPiCookieSession, isSameOriginRequest } from '@/lib/pi-cookie-session';

export const dynamic = 'force-dynamic';

const VALID_VISIBILITIES = new Set(['private', 'for_rent', 'votable']);
const VALID_KINDS = new Set(['mcp_agent', 'pirc2_contract', 'subscription_pack']);

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const locale = searchParams.get('locale') ?? 'ar';
  const concern = searchParams.get('concern') ?? 'all';
  const kind = searchParams.get('kind') ?? 'all';
  const visibility = searchParams.get('visibility') ?? 'all';
  const preferredMicroMode =
    searchParams.get('preferredMicroMode') === 'x402_batch_voucher'
      ? 'x402_batch_voucher'
      : 'prepaid_credit';

  const horizon = await fetchLiveHorizonBaseFee();
  const catalogAssets = recommendMarketplaceAssets({
    concern,
    kind,
    visibilityFilter: visibility,
    horizonBaseFeeStroops: horizon.baseFeeStroops,
    preferredMicroMode,
    locale,
  });

  // Load any live hazard signals from Supabase to auto-generate risk-driven bundles (Path 2)
  let liveHazards: Array<{ id: string; title: string; hazard_type?: string; magnitude?: number; location_label?: string }> = [];
  const hazRes = await supabaseServiceRest<typeof liveHazards>(
    'hazard_events?select=id,title,hazard_type,magnitude,location_label&order=occurred_at.desc.nullslast&limit=6'
  );
  if (hazRes.ok && Array.isArray(hazRes.data)) {
    liveHazards = hazRes.data;
  }

  const autoSignalBundles = deriveRiskBundlesFromSignals(
    liveHazards.map((h) => ({
      id: h.id,
      title: h.title,
      source: h.hazard_type || 'LiveHazard',
      locationName: h.location_label || 'Global',
      magnitudeOrSeverity: typeof h.magnitude === 'number' ? h.magnitude : 5.2,
    })),
    {
      horizonBaseFeeStroops: horizon.baseFeeStroops,
      preferredMicroMode,
      locale,
    }
  );

  // Merge any developer-submitted runtime or DB assets
  let persistenceMode = 'catalog_and_runtime';
  const dbAssetsRes = await supabaseServiceRest<Array<{
    slug: string;
    asset_kind: 'mcp_agent' | 'pirc2_contract' | 'subscription_pack';
    visibility: 'private' | 'for_rent' | 'votable';
    price_pi: string | number;
    title: string;
    summary: string;
    concern_tags: string[];
    creator_uid: string;
    capability_level: string;
    origin: string;
  }>>('marketplace_assets?select=*&order=updated_at.desc&limit=24');

  const store = getV1RuntimeStore();
  const customAssetsRaw: Array<{
    slug: string;
    asset_kind: string;
    visibility: string;
    price_pi: string | number;
    title: string;
    summary?: string;
    concern_tags?: string[];
    creator_uid?: string;
    capability_level?: string;
    origin?: string;
  }> =
    dbAssetsRes.ok && Array.isArray(dbAssetsRes.data)
      ? ((persistenceMode = 'supabase'), dbAssetsRes.data)
      : (store.developerAssets as Array<{
          slug: string;
          asset_kind: string;
          visibility: string;
          price_pi: string | number;
          title: string;
          summary?: string;
          concern_tags?: string[];
          creator_uid?: string;
          capability_level?: string;
          origin?: string;
        }>);

  const customAssets = customAssetsRaw
    .filter((item) => {
      const itemVis = String(item.visibility || 'private');
      const itemKind = String(item.asset_kind || 'mcp_agent');
      if (visibility !== 'all' && itemVis !== visibility) return false;
      if (kind !== 'all' && itemKind !== kind) return false;
      return true;
    })
    .map((item) => {
      const rawPrice = String(item.price_pi ?? '0.0001');
      const routing = routeTransactionByPrice({
        pricePi: rawPrice,
        horizonBaseFeeStroops: horizon.baseFeeStroops,
        preferredMicroMode,
      });
      return {
        slug: String(item.slug),
        kind: String(item.asset_kind || 'mcp_agent'),
        visibility: String(item.visibility || 'private'),
        pricePi: routing.pricePi,
        capabilityLevel: String(item.capability_level || 'prototype'),
        creatorHandle: typeof item.creator_uid === 'string' && item.creator_uid.startsWith('@')
          ? item.creator_uid
          : '@pioneer',
        origin: String(item.origin || 'developer'),
        title: String(item.title),
        summary: String(item.summary || ''),
        concernTags: Array.isArray(item.concern_tags) ? item.concern_tags : [],
        routing,
        stage1Split: computeStage1RentalSplit(routing.pricePi),
      };
    });

  return NextResponse.json(
    {
      service: 'Foresight-Paths Pi-Only Agents, Contracts & Subscriptions Marketplace',
      currency: 'PI',
      settlementStage: 'stage_1_server_credit_ledger_until_a2u_approval',
      persistenceMode,
      horizon,
      assets: [...customAssets, ...catalogAssets],
      autoRiskBundles: autoSignalBundles,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function POST(req: NextRequest) {
  let body: {
    action?: 'recommend' | 'register_asset' | 'update_visibility' | 'quote_rental';
    locale?: string;
    concern?: string;
    kind?: string;
    visibility?: string;
    pricePi?: string | number;
    slug?: string;
    title?: string;
    summary?: string;
    preferredMicroMode?: 'prepaid_credit' | 'x402_batch_voucher';
    idempotencyKey?: string;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const action = body.action ?? 'recommend';
  const horizon = await fetchLiveHorizonBaseFee();
  const preferredMicroMode =
    body.preferredMicroMode === 'x402_batch_voucher' ? 'x402_batch_voucher' : 'prepaid_credit';

  if (action === 'recommend') {
    const customPriceValid = body.pricePi !== undefined ? parsePiStroopsSafe(body.pricePi) : null;
    if (body.pricePi !== undefined && !customPriceValid) {
      return NextResponse.json({ error: 'Invalid custom Pi price.' }, { status: 400 });
    }
    const items = recommendMarketplaceAssets({
      concern: body.concern ?? 'all',
      kind: body.kind ?? 'all',
      visibilityFilter: body.visibility ?? 'all',
      customPricePi: body.pricePi !== undefined ? String(body.pricePi) : null,
      horizonBaseFeeStroops: horizon.baseFeeStroops,
      preferredMicroMode,
      locale: body.locale ?? 'ar',
    });
    return NextResponse.json({ currency: 'PI', horizon, recommendations: items });
  }

  if (action === 'quote_rental') {
    const asset = AUTHORITATIVE_MARKETPLACE_CATALOG.find((a) => a.slug === body.slug);
    const store = getV1RuntimeStore();
    const custom = store.developerAssets.find((a) => a.slug === body.slug);
    const effectivePrice = asset
      ? asset.defaultPricePi
      : custom
      ? String(custom.pricePi ?? custom.price_pi)
      : null;

    if (!effectivePrice) {
      return NextResponse.json({ error: 'Marketplace asset slug not found.' }, { status: 404 });
    }
    const routing = routeTransactionByPrice({
      pricePi: effectivePrice,
      horizonBaseFeeStroops: horizon.baseFeeStroops,
      preferredMicroMode,
    });
    return NextResponse.json({
      currency: 'PI',
      assetSlug: body.slug,
      authoritativePricePi: routing.pricePi,
      routing,
      stage1Split: computeStage1RentalSplit(routing.pricePi),
      horizon,
    });
  }

  if (action !== 'register_asset' && action !== 'update_visibility') {
    return NextResponse.json({ error: 'Unsupported marketplace action.' }, { status: 400 });
  }
  if (!isSameOriginRequest(req)) {
    return NextResponse.json({ error: 'Same-origin requests are required.' }, { status: 403 });
  }
  const auth = await getVerifiedPiCookieSession(req);
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.status === 503 ? 'Pi session verification is temporarily unavailable.' : 'A verified Pi host session is required to change marketplace assets.' },
      { status: auth.status },
    );
  }
  const user = auth.session;

  if (action === 'register_asset') {
    if (!body.title || body.title.trim().length < 3 || body.title.trim().length > 200) {
      return NextResponse.json({ error: 'Asset title must be 3-200 characters.' }, { status: 400 });
    }
    if (!parsePiStroopsSafe(body.pricePi)) {
      return NextResponse.json(
        { error: 'Custom pricePi must be a valid positive Pi decimal (min 0.0000001 Pi, <=7 decimals).' },
        { status: 400 }
      );
    }
    const vis = body.visibility && VALID_VISIBILITIES.has(body.visibility) ? body.visibility : 'private';
    const assetKind = body.kind && VALID_KINDS.has(body.kind) ? body.kind : 'mcp_agent';
    const slug = (
      body.slug ||
      `dev_${body.title.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 32)}_${Date.now().toString(36)}`
    ).replace(/[^a-z0-9_-]/g, '_');
    if (slug.length < 3 || slug.length > 80) {
      return NextResponse.json({ error: 'Asset slug must be 3-80 lowercase letters, numbers, underscores or hyphens.' }, { status: 400 });
    }
    const store = getV1RuntimeStore();
    if (store.developerAssets.some((asset) => asset.slug === slug)) {
      return NextResponse.json({ error: 'This marketplace asset slug is already in use.' }, { status: 409 });
    }

    const routing = routeTransactionByPrice({
      pricePi: String(body.pricePi),
      horizonBaseFeeStroops: horizon.baseFeeStroops,
      preferredMicroMode,
    });

    const record = {
      slug,
      asset_kind: assetKind,
      visibility: vis,
      price_pi: routing.pricePi,
      title: body.title.trim(),
      summary: (body.summary ?? '').trim().slice(0, 400),
      concern_tags: [body.concern || 'web_exploit'],
      creator_uid: user.username ? `@${user.username}` : user.uid,
      capability_level: 'prototype',
      origin: 'developer',
    };

    const dbInsert = await supabaseServiceRest('marketplace_assets', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(record),
    });

    if (!dbInsert.ok && dbInsert.status === 409) {
      return NextResponse.json({ error: 'This marketplace asset slug is already in use.' }, { status: 409 });
    }
    if (!dbInsert.ok) {
      // A process-local fallback is not durable and must never be reported as a saved listing.
      return NextResponse.json(
        {
          registered: false,
          persisted: false,
          error: 'Marketplace storage is unavailable. The listing was not saved; retry after storage is restored.',
        },
        { status: 503 },
      );
    }

    return NextResponse.json(
      {
        registered: true,
        persisted: true,
        persistenceMode: 'supabase',
        asset: { ...record, routing, stage1Split: computeStage1RentalSplit(routing.pricePi) },
      },
      { status: 201 }
    );
  }

  if (action === 'update_visibility') {
    if (!body.slug || !body.visibility || !VALID_VISIBILITIES.has(body.visibility)) {
      return NextResponse.json(
        { error: 'Valid slug and visibility (private | for_rent | votable) are required.' },
        { status: 400 }
      );
    }
    if (body.idempotencyKey && !isValidIdempotencyKey(body.idempotencyKey)) {
      return NextResponse.json({ error: 'Invalid idempotencyKey.' }, { status: 400 });
    }
    const dbRead = await supabaseServiceRest<Array<{ slug: string; creator_uid: string }>>(
      `marketplace_assets?select=slug,creator_uid&slug=eq.${encodeURIComponent(body.slug)}&limit=1`
    );
    if (!dbRead.ok) {
      // Never authorize an owner mutation from an isolate-local cache when the
      // authoritative record cannot be read from Supabase.
      return NextResponse.json({
        error: 'Marketplace ownership could not be verified. No change was made.',
        persisted: false,
      }, { status: 503 });
    }

    const ownerRecord = Array.isArray(dbRead.data) ? dbRead.data[0] : undefined;
    const creatorUid = typeof ownerRecord?.creator_uid === 'string' ? ownerRecord.creator_uid : null;
    if (!ownerRecord || !creatorUid) {
      return NextResponse.json({ error: 'Marketplace asset was not found.' }, { status: 404 });
    }

    const expectedCreator = user.username ? `@${user.username}` : user.uid;
    if (creatorUid !== expectedCreator && creatorUid !== user.uid) {
      // Do not reveal whether another Pioneer owns the requested slug.
      return NextResponse.json({ error: 'Marketplace asset was not found.' }, { status: 404 });
    }

    const dbPatch = await supabaseServiceRest<Array<{ slug: string; creator_uid: string; visibility: string }>>(
      `marketplace_assets?slug=eq.${encodeURIComponent(body.slug)}&creator_uid=eq.${encodeURIComponent(creatorUid)}`,
      {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({ visibility: body.visibility }),
      }
    );
    if (!dbPatch.ok) {
      return NextResponse.json({
        error: 'Marketplace storage is temporarily unavailable. No change was made.',
        persisted: false,
      }, { status: 503 });
    }

    // PostgREST may return 2xx with an empty representation when no row matched.
    // Do not report a successful mutation unless exactly the authorized row is returned.
    const updatedRows = Array.isArray(dbPatch.data) ? dbPatch.data : [];
    if (updatedRows.length !== 1
      || updatedRows[0]?.slug !== body.slug
      || updatedRows[0]?.creator_uid !== creatorUid
      || updatedRows[0]?.visibility !== body.visibility) {
      return NextResponse.json({
        error: 'Marketplace asset changed before the update could be confirmed. Refresh and retry.',
        persisted: false,
      }, { status: 409 });
    }

    return NextResponse.json({
      updated: true,
      persisted: true,
      slug: body.slug,
      visibility: body.visibility,
      persistenceMode: 'supabase',
    });
  }

}
