'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  Copy,
  FileCode2,
  Globe2,
  LockKeyhole,
  ScanSearch,
  Server,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  Terminal,
  Trophy,
  Wallet,
} from 'lucide-react';
import {
  applyAgentRatingToLeaderboard,
  evaluateScenarioAnalysis,
  getLinkSentinelGuidance,
  type EconomyProfileEntry,
} from '@/lib/portal-ecosystem';
import { SEED_EVENTS } from '@/lib/seed-data';
import { localizeEvent } from '@/lib/i18n';
import { computeScenarioProbabilities } from '@/lib/trajectory-engine';
import type { AppLocale, GlobalSensedSignal } from '@/lib/types';
import { usePiSession } from '@/components/PiSessionProvider';
import ObsidianMindGraph from './ObsidianMindGraph';

// ============================================================================
// 1. PFO Wallet Portal
// ============================================================================
export function PfoWalletPortal({ locale }: { locale: AppLocale }) {
  const ar = locale === 'ar';
  const { user, sdkReady, busy, signInWithPiBrowser } = usePiSession();
  const [feeData, setFeeData] = useState<{ baseFeeStroops?: string | number; ledgerSequence?: string | number } | null>(null);

  useEffect(() => {
    fetch('/api/pi/testnet-fee')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setFeeData(d))
      .catch(() => {});
  }, []);

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="rounded-2xl border border-sky-500/25 bg-white p-5 dark:border-sky-300/20 dark:bg-white/[0.03]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-sky-600 dark:text-sky-300" aria-hidden="true" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {ar ? 'محفظة PFO المتصلة بشبكة Pi (Testnet Read-Only)' : 'PFO Wallet — Pi Testnet Gateway (Read-Only)'}
            </h3>
          </div>
          {user ? (
            <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-latin-math text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> @{user.username}
            </span>
          ) : (
            <button
              type="button"
              onClick={() => void signInWithPiBrowser()}
              disabled={!sdkReady || busy}
              className="rounded-lg bg-sky-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-sky-500 disabled:opacity-50"
            >
              {busy ? '...' : ar ? 'تفعيل جلسة Pi' : 'Connect Pi'}
            </button>
          )}
        </div>
        <p className="mt-2 text-xs leading-6 text-slate-600 dark:text-slate-300">
          {ar
            ? 'بوابة مخصصة لمتابعة أرصدة PFO / PFOs ومؤشرات Pi Testnet عبر جلسة Pi الموحدة دون تعديل أو تعطيل أي معاملة أو اشتراك قائم في المنصة.'
            : 'Dedicated wallet gateway tracking Pi Testnet telemetry and internal PFO / PFOs balances via your unified Pi session without altering live payments or subscriptions.'}
        </p>

        <div className="mt-4 grid grid-cols-2 gap-3 text-xs tabular-nums">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-white/10 dark:bg-black/25">
            <p className="text-slate-500 dark:text-slate-400">{ar ? 'الشبكة الفعالة' : 'Active Network'}</p>
            <p className="mt-1 font-latin-math font-bold text-sky-700 dark:text-sky-300">
              Pi Testnet {feeData?.ledgerSequence ? `#${feeData.ledgerSequence}` : '(Horizon)'}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-white/10 dark:bg-black/25">
            <p className="text-slate-500 dark:text-slate-400">{ar ? 'رسوم الكتلة اللحظية' : 'Live Ledger Base Fee'}</p>
            <p className="mt-1 font-latin-math font-bold text-emerald-700 dark:text-emerald-300">
              {feeData?.baseFeeStroops ?? '100'} stroops
            </p>
          </div>
        </div>

        <a
          href="https://pfo-wallet-testnet-portal-h1s4kuzi5-ze0ro99s-projects.vercel.app"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex min-h-10 w-full items-center justify-between rounded-xl bg-sky-600 px-4 text-xs font-bold text-white transition hover:bg-sky-500"
        >
          <span>{ar ? 'فتح تطبيق محفظة PFO Testnet المستقل' : 'Open PFO Testnet Wallet Portal'}</span>
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </a>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-white/[0.03]">
        <div className="flex items-center gap-2">
          <LockKeyhole className="h-4 w-4 text-emerald-600 dark:text-emerald-300" aria-hidden="true" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            {ar ? 'ضوابط حماية المدفوعات والاشتراكات' : 'Payment & Subscription Immutability Guard'}
          </h3>
        </div>
        <ul className="mt-3 space-y-2 text-xs leading-6 text-slate-600 dark:text-slate-300">
          <li>• {ar ? 'فصل تام بين نيات الدفع (payment_intents) على الخادم وصلاحيات القراءة في المحفظة.' : 'Strict boundary between server payment_intents ledger and read-only wallet inspection.'}</li>
          <li>• {ar ? 'جميع المدفوعات على السلسلة تلتزم بالحد الأدنى لشبكة Pi (0.01 Pi).' : 'All on-chain transfers respect Pi Network 0.01 Pi minimum.'}</li>
          <li>• {ar ? 'دعم عملة Pi بجانب أرصدة PFO / PFOs الداخلية للمكافآت والسمعة.' : 'Tracks Pi alongside internal PFO / PFOs incentive credits.'}</li>
        </ul>
      </div>
    </div>
  );
}

// ============================================================================
// 2. Foresight Intelligence & Map Portal (+ Obsidian Mind Graph)
// ============================================================================
export function IntelligenceMapPortal({ locale }: { locale: AppLocale }) {
  const ar = locale === 'ar';
  const [globalSignals, setGlobalSignals] = useState<GlobalSensedSignal[]>([]);
  const [marketStatus, setMarketStatus] = useState<string>('loading');

  useEffect(() => {
    fetch('/api/global-sense')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => Array.isArray(d?.signals) && setGlobalSignals(d.signals))
      .catch(() => {});

    fetch('/api/market-indicators')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setMarketStatus(d?.regime || 'live'))
      .catch(() => setMarketStatus('cached'));
  }, []);

  const localizedSeed = useMemo(
    () => SEED_EVENTS.slice(0, 6).map((e) => localizeEvent(e, locale)),
    [locale]
  );
  const probs = useMemo(() => computeScenarioProbabilities(localizedSeed), [localizedSeed]);

  return (
    <div className="space-y-6">
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-cyan-500/25 bg-white p-5 dark:border-cyan-300/20 dark:bg-white/[0.03]">
          <div className="flex items-center gap-2">
            <Globe2 className="h-4 w-4 text-cyan-600 dark:text-cyan-300" aria-hidden="true" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {ar ? 'خريطة التحليلات الاستشرافية والتنقل بالتكبير والسحب' : 'Interactive Map Analytics & Pan/Zoom Controls'}
            </h3>
          </div>
          <p className="mt-2 text-xs leading-6 text-slate-600 dark:text-slate-300">
            {ar
              ? 'يدعم المرصد السحب التفاعلي والتكبير والانتقال الجغرافي بين القارات والممرات البحرية والكوابل البحرية على سطح المكتب والهاتف.'
              : 'Full-screen intelligence map supports touch/pointer pan-drag, zoom scaling, maritime chokepoints, and regional presets.'}
          </p>

          <div className="mt-4 grid grid-cols-2 gap-3 text-xs tabular-nums">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-white/10 dark:bg-black/25">
              <p className="text-slate-500 dark:text-slate-400">{ar ? 'إشارات الرصد الحي' : 'Live Global Signals'}</p>
              <p className="mt-1 font-latin-math font-bold text-cyan-700 dark:text-cyan-300">
                {globalSignals.length > 0 ? `${globalSignals.length} signals` : 'USGS + EONET'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-white/10 dark:bg-black/25">
              <p className="text-slate-500 dark:text-slate-400">{ar ? 'حالة مؤشرات الأسواق' : 'Market Regime Feed'}</p>
              <p className="mt-1 font-latin-math font-bold text-emerald-700 dark:text-emerald-300">{marketStatus}</p>
            </div>
          </div>

          <Link
            href="/"
            className="mt-4 inline-flex min-h-10 w-full items-center justify-between rounded-xl bg-cyan-600 px-4 text-xs font-bold text-white transition hover:bg-cyan-500"
          >
            <span>{ar ? 'فتح الخريطة العالمية التفاعلية والمؤشرات' : 'Open Live World Map & Indicators'}</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-white/[0.03]">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-violet-600 dark:text-violet-300" aria-hidden="true" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {ar ? 'ربط MCP المجاني ومصادر Stellar و Exa' : 'Free MCP, Stellar & Open Intelligence Tools'}
            </h3>
          </div>
          <ul className="mt-3 space-y-2 text-xs leading-6 text-slate-600 dark:text-slate-300">
            <li>• {ar ? 'مفاتيح MCP المجانية للوصول لخلاصات USGS و NASA و CISA KEV.' : 'Free MCP endpoints streaming USGS, NASA EONET & CISA KEV telemetry.'}</li>
            <li>• {ar ? 'مراقبة ارتباط الأسواق (ذهب، نفط، عملات مشفرة) بالممرات الملاحية.' : 'Correlates Gold, Oil & Crypto regimes against maritime corridor stress.'}</li>
            <li>• {ar ? 'فصل صارم بين الأدلة الميدانية المرصودة والتوقعات الاحتمالية.' : 'Strict epistemic separation between observed evidence and forecast branches.'}</li>
          </ul>
        </div>
      </div>

      {/* Embedded Obsidian Knowledge Graph & Multi-Agent Team Coordinator */}
      <ObsidianMindGraph
        locale={locale}
        events={localizedSeed}
        globalSignals={globalSignals}
        probabilities={probs}
      />
    </div>
  );
}

// ============================================================================
// 3. Link Sentinel & Timing Scanner Portal
// ============================================================================
export function LinkSentinelPortal({ locale }: { locale: AppLocale }) {
  const ar = locale === 'ar';
  const [url, setUrl] = useState('https://foresight-paths-observatory.vercel.app');
  const [cadence, setCadence] = useState(15);
  const [scanResult, setScanResult] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);

  const guidance = useMemo(() => getLinkSentinelGuidance(url, cadence), [url, cadence]);

  const handleLiveInspect = async (e: React.FormEvent) => {
    e.preventDefault();
    setScanning(true);
    setScanResult(null);
    try {
      const res = await fetch('/api/app-inspector', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();
      setScanResult(JSON.stringify(data, null, 2));
    } catch {
      setScanResult(ar ? 'تعذر إكمال الفحص الشبكي حالياً.' : 'Inspection request failed.');
    } finally {
      setScanning(false);
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <form
        onSubmit={handleLiveInspect}
        className="rounded-2xl border border-violet-500/25 bg-white p-5 dark:border-violet-300/20 dark:bg-white/[0.03]"
      >
        <div className="flex items-center gap-2">
          <ScanSearch className="h-4 w-4 text-violet-600 dark:text-violet-300" aria-hidden="true" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            {ar ? 'الماسح الضوئي لروابط التطبيقات وجدولة التوقيت' : 'App Link Scanner & Timing Directives'}
          </h3>
        </div>

        <div className="mt-4 space-y-3">
          <div>
            <label htmlFor="sentinel-url" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              {ar ? 'رابط التطبيق العام (HTTPS فقط)' : 'Public Application URL (HTTPS only)'}
            </label>
            <input
              id="sentinel-url"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-latin-math text-xs text-slate-900 dark:border-white/15 dark:bg-[#0B0F1E] dark:text-white"
            />
          </div>

          <div>
            <label htmlFor="sentinel-cadence" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              {ar ? 'تكرار الفحص الموصى به (دقيقة)' : 'Recommended Audit Cadence (minutes)'}
            </label>
            <input
              id="sentinel-cadence"
              type="number"
              min={5}
              max={1440}
              value={cadence}
              onChange={(e) => setCadence(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-latin-math text-xs text-slate-900 dark:border-white/15 dark:bg-[#0B0F1E] dark:text-white"
            />
          </div>

          <button
            type="submit"
            disabled={scanning}
            className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 text-xs font-bold text-white transition hover:bg-violet-500 disabled:opacity-50"
          >
            <ScanSearch className="h-4 w-4" aria-hidden="true" />
            <span>{scanning ? (ar ? 'جارٍ الفحص...' : 'Inspecting...') : ar ? 'تشغيل الفحص الأمني المباشر' : 'Run Live Compliance Inspection'}</span>
          </button>
        </div>

        {scanResult && (
          <pre dir="ltr" className="mt-4 max-h-44 overflow-auto rounded-xl bg-slate-950 p-3 font-latin-math text-[11px] text-violet-200">
            {scanResult}
          </pre>
        )}
      </form>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-white/[0.03]">
        <div className="flex items-center gap-2">
          <Bot className="h-4 w-4 text-teal-600 dark:text-teal-300" aria-hidden="true" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            {ar ? 'تعليمات التوقيت واقتراحات الوكلاء وعقود التنفيذ' : 'Timing Directives, Suggested Agents & Execution Contracts'}
          </h3>
        </div>

        <div className="mt-4 space-y-3 text-xs">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-white/10 dark:bg-black/25">
            <p className="font-bold text-slate-900 dark:text-white">{ar ? 'توجيه تحديد الوقت:' : 'Timing Directive:'}</p>
            <p className="mt-1 text-slate-600 dark:text-slate-300">{ar ? guidance.timingDirectiveAr : guidance.timingDirectiveEn}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-white/10 dark:bg-black/25">
            <p className="font-bold text-slate-900 dark:text-white">{ar ? 'وكيل الذكاء الاصطناعي المقترح:' : 'Suggested AI Agent:'}</p>
            <p className="mt-1 font-latin-math text-teal-700 dark:text-teal-300">{guidance.suggestedAgent}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-white/10 dark:bg-black/25">
            <p className="font-bold text-slate-900 dark:text-white">{ar ? 'العقد الذكي ووكيل التنفيذ:' : 'Smart Contract & Execution Agent:'}</p>
            <p className="mt-1 font-latin-math text-violet-700 dark:text-violet-300">
              {guidance.suggestedSmartContract} → {guidance.executionAgent}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 4. Scenario Studio & No-Code Agent Creator Portal (+ Obsidian Mind Graph)
// ============================================================================
export function ScenarioStudioPortal({ locale }: { locale: AppLocale }) {
  const ar = locale === 'ar';
  const [idea, setIdea] = useState(
    ar
      ? 'سيناريو: استباق اضطرابات كوابل البحر الأحمر وربطها بمؤشر الطاقة لحماية مزودي السيولة عبر عقود ذكية بدون أكواد.'
      : 'Scenario: Pre-empt Red Sea subsea disruption linked to energy indices using a no-code resilience agent.'
  );
  const [domain, setDomain] = useState<'geopolitics' | 'markets' | 'cyber' | 'pi_ecosystem'>('pi_ecosystem');
  const [indicatorsCount, setIndicatorsCount] = useState(3);
  const [publishedDrafts, setPublishedDrafts] = useState<{ title: string; ratio: string }[]>([]);
  const [globalSignals, setGlobalSignals] = useState<GlobalSensedSignal[]>([]);

  useEffect(() => {
    fetch('/api/global-sense')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => Array.isArray(d?.signals) && setGlobalSignals(d.signals))
      .catch(() => {});
  }, []);

  const evaluation = useMemo(
    () => evaluateScenarioAnalysis(idea, domain, indicatorsCount),
    [idea, domain, indicatorsCount]
  );

  const localizedSeed = useMemo(
    () => SEED_EVENTS.slice(0, 6).map((e) => localizeEvent(e, locale)),
    [locale]
  );
  const probs = useMemo(() => computeScenarioProbabilities(localizedSeed), [localizedSeed]);

  const publishNoCodePackage = () => {
    setPublishedDrafts((prev) => [
      {
        title: evaluation.recommendedAgentName,
        ratio: `${evaluation.realizedPct}% / ${evaluation.unrealizedPct}%`,
      },
      ...prev,
    ]);
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-pink-500/25 bg-white p-5 dark:border-pink-300/20 dark:bg-white/[0.03]">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-pink-600 dark:text-pink-300" aria-hidden="true" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {ar ? 'كتابة الأفكار والسيناريوهات بدون أكواد' : 'Idea Authoring & No-Code Agent/Contract Studio'}
            </h3>
          </div>

          <div className="mt-4 space-y-3">
            <textarea
              rows={4}
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              aria-label={ar ? 'نص الفكرة أو السيناريو' : 'Scenario or idea description'}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3 text-xs text-slate-900 dark:border-white/15 dark:bg-[#0B0F1E] dark:text-white"
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="studio-domain" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {ar ? 'مجال المؤشرات العالمية' : 'Global Indicator Domain'}
                </label>
                <select
                  id="studio-domain"
                  value={domain}
                  onChange={(e) => setDomain(e.target.value as typeof domain)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-[#0B0F1E] dark:text-white"
                >
                  <option value="pi_ecosystem">{ar ? 'منظومة Pi و PFO' : 'Pi & PFO Ecosystem'}</option>
                  <option value="markets">{ar ? 'الأسواق والذهب والنفط' : 'Markets, Gold & Oil'}</option>
                  <option value="cyber">{ar ? 'الأمن السيبراني و KEV' : 'Cybersecurity & KEV'}</option>
                  <option value="geopolitics">{ar ? 'الممرات الجيوسياسية' : 'Geopolitical Corridors'}</option>
                </select>
              </div>
              <div>
                <label htmlFor="studio-indicators" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {ar ? 'عدد المؤشرات العالمية المربوطة' : 'Linked World Indicators'}
                </label>
                <input
                  id="studio-indicators"
                  type="number"
                  min={0}
                  max={12}
                  value={indicatorsCount}
                  onChange={(e) => setIndicatorsCount(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-latin-math text-xs text-slate-900 dark:border-white/15 dark:bg-[#0B0F1E] dark:text-white"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={publishNoCodePackage}
              className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-pink-600 px-4 text-xs font-bold text-white transition hover:bg-pink-500"
            >
              <Bot className="h-4 w-4" aria-hidden="true" />
              <span>{ar ? 'توليد وحفظ الوكيل والعقد بدون أكواد للتأجير والبيع' : 'Build & Stage No-Code Agent for Rent/Sale'}</span>
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-white/[0.03]">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            {ar ? 'نسبة الأحداث الممكن حصولها مقابل غير المتحققة والحلول' : 'Realized vs Unrealized Ratio & Synthesized Solutions'}
          </h3>

          <div className="mt-4 grid grid-cols-2 gap-3 text-xs tabular-nums">
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
              <p className="text-emerald-800 dark:text-emerald-200">{ar ? 'نسبة تحقق السيناريو' : 'Realized Probability'}</p>
              <p className="mt-1 font-latin-math text-xl font-bold text-emerald-700 dark:text-emerald-300">
                {evaluation.realizedPct}%
              </p>
            </div>
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
              <p className="text-amber-800 dark:text-amber-200">{ar ? 'نسبة عدم التحقق' : 'Unrealized / Mitigated'}</p>
              <p className="mt-1 font-latin-math text-xl font-bold text-amber-700 dark:text-amber-300">
                {evaluation.unrealizedPct}%
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-white/10 dark:bg-black/25">
            <p className="font-bold text-slate-900 dark:text-white">
              {ar ? 'الحل المولّد:' : 'Synthesized Solution:'}{' '}
              <span className="font-latin-math text-pink-600 dark:text-pink-300">{evaluation.recommendedAgentName}</span>
            </p>
            <p className="text-slate-600 dark:text-slate-300">
              {ar ? 'العقد الذكي:' : 'Smart Contract:'} {evaluation.recommendedContractPattern} · {evaluation.executionHorizonHours}h window
            </p>
          </div>

          {publishedDrafts.length > 0 && (
            <div className="mt-4 space-y-2 text-xs">
              <p className="font-bold text-slate-800 dark:text-slate-200">
                {ar ? 'حزم المبدعين الجاهزة للتأجير والبيع:' : 'Staged No-Code Creator Packages:'}
              </p>
              {publishedDrafts.map((d, i) => (
                <div key={`${d.title}-${i}`} className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-white/10 dark:bg-black/20">
                  <span className="font-semibold text-slate-900 dark:text-white">{d.title}</span>
                  <span className="font-latin-math text-emerald-600 dark:text-emerald-300">{d.ratio}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Obsidian Knowledge Vault linking user scenario with global events */}
      <ObsidianMindGraph
        locale={locale}
        events={localizedSeed}
        globalSignals={globalSignals}
        probabilities={probs}
      />
    </div>
  );
}

// ============================================================================
// 5. PFO Agent Economy & Ratings Portal
// ============================================================================
export function AgentEconomyPortal({ locale }: { locale: AppLocale }) {
  const ar = locale === 'ar';
  const { user } = usePiSession();
  const [items, setItems] = useState<EconomyProfileEntry[]>([
    {
      id: 'ec1',
      handle: '@CreatorAlpha',
      agentTitle: '4D Horizon Fee & Shield Auditor',
      pricePi: '0.025',
      ratingAvg: 4.8,
      ratingCount: 9,
      reputationPoints: 510,
      pfosEarned: 130,
      achievements: ['Top Trusted Creator'],
    },
    {
      id: 'ec2',
      handle: '@QuantumNoCode',
      agentTitle: 'Bank Cyber Breach Simulation Contract',
      pricePi: '0.04',
      ratingAvg: 4.7,
      ratingCount: 6,
      reputationPoints: 460,
      pfosEarned: 98,
      achievements: ['Verified Contract Author'],
    },
  ]);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-amber-500/25 bg-white p-5 dark:border-amber-300/20 dark:bg-white/[0.03]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Store className="h-4 w-4 text-amber-600 dark:text-amber-300" aria-hidden="true" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {ar ? 'سوق الوكلاء والعقود — تسعير بـ Pi مع مكافآت PFO / PFOs وتقييم السمعة' : 'Agent & Contract Economy — Pi Pricing + PFO/PFOs Reputation'}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            {user && (
              <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-latin-math text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> @{user.username}
              </span>
            )}
            <Link
              href="/#agent-marketplace"
              className="inline-flex items-center gap-1 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-800 dark:text-amber-200"
            >
              <span>{ar ? 'الانتقال لسوق Pi Browser SDK' : 'Open Pi SDK Marketplace'}</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
        <p className="mt-2 text-xs leading-6 text-slate-600 dark:text-slate-300">
          {ar
            ? 'قيّم أي وكيل أو عقد ذكي لزيادة نقاط السمعة في ملف منشئه ومنحه مكافآت PFOs في لوحة الصدارة الأسبوعية، مع بقاء معاملات Pi الحالية محمية بالكامل.'
            : 'Rate any agent or smart contract to update creator profile reputation, weekly leaderboard ranking & PFOs milestone credits while preserving live Pi ledgers.'}
        </p>

        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {items.map((item, idx) => (
            <div
              key={item.id}
              className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs dark:border-white/10 dark:bg-black/25"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                  <Trophy className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                  #{idx + 1} · {item.agentTitle}
                </span>
                <span className="font-latin-math font-bold text-emerald-700 dark:text-emerald-300">{item.pricePi} Pi</span>
              </div>
              <p className="mt-1 text-slate-500 dark:text-slate-400">
                {item.handle} · Rep {item.reputationPoints} · {item.pfosEarned} PFOs
              </p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <span className="font-latin-math font-semibold text-amber-700 dark:text-amber-300">
                  ★ {item.ratingAvg} ({item.ratingCount} {ar ? 'تقييمات' : 'ratings'})
                </span>
                <button
                  type="button"
                  onClick={() => setItems((prev) => applyAgentRatingToLeaderboard(prev, item.id, 5))}
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-amber-500"
                >
                  <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                  <span>{ar ? 'تقييم 5★ (+سمعة و PFOs)' : 'Rate 5★ (+Rep & PFOs)'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 6. Cyber Defense, IP Protection & Enterprise Bridge Portal
// ============================================================================
export function CyberDefensePortal({ locale }: { locale: AppLocale }) {
  const ar = locale === 'ar';
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="rounded-2xl border border-rose-500/25 bg-white p-5 dark:border-rose-300/20 dark:bg-white/[0.03]">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-rose-600 dark:text-rose-300" aria-hidden="true" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            {ar ? 'حماية الملكية الفكرية وجسر شركات الوكلاء المبتكرة' : 'IP Protection & Enterprise AI Company Bridge'}
          </h3>
        </div>
        <p className="mt-2 text-xs leading-6 text-slate-600 dark:text-slate-300">
          {ar
            ? 'عقود ذكية جاهزة للشركات والمطورين لبيع وتأجير قدرات الوكلاء عبر نقاط نهاية معزولة، دون كشف الشيفرة الأساسية أو المساس بالمدفوعات والاشتراكات.'
            : 'Enterprise smart contract templates enabling AI companies & developers to rent execution capabilities via sealed APIs without exposing source IP.'}
        </p>
        <Link
          href="/#cyber-defense"
          className="mt-4 inline-flex min-h-10 w-full items-center justify-between rounded-xl bg-rose-600 px-4 text-xs font-bold text-white transition hover:bg-rose-500"
        >
          <span>{ar ? 'عرض تنبيهات ثغرات CISA KEV الحية' : 'View Live CISA KEV Threat Feed'}</span>
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-white/[0.03]">
        <div className="flex items-center gap-2">
          <FileCode2 className="h-4 w-4 text-violet-600 dark:text-violet-300" aria-hidden="true" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            {ar ? 'قوالب العقود الجاهزة للمطورين والشركات' : 'Ready-to-Deploy Developer & Enterprise Contracts'}
          </h3>
        </div>
        <ul className="mt-3 space-y-2 text-xs leading-6 text-slate-600 dark:text-slate-300">
          <li>• <strong className="font-latin-math">IP-Sealed Rental Wrapper</strong> — {ar ? 'عقد ترخيص استخدام دون تسريب المعمارية.' : 'Rental usage contract with zero IP disclosure.'}</li>
          <li>• <strong className="font-latin-math">Enterprise SLA Alert Contract</strong> — {ar ? 'فحص ثغرات ومراقبة البنية التحتية المصرفية والشبكية.' : 'Automated bank & infrastructure CVE watch contract.'}</li>
          <li>• <strong className="font-latin-math">Subscription Guardrail</strong> — {ar ? 'ضمان عدم تغيير شروط أي عقد نشط بعد النشر.' : 'Immutable active subscription terms lock.'}</li>
        </ul>
      </div>
    </div>
  );
}

// ============================================================================
// 7. Hermes Local Sovereign Self-Hosting Portal
// ============================================================================
export function HermesHostingPortal({ locale }: { locale: AppLocale }) {
  const ar = locale === 'ar';
  const [agentSlug, setAgentSlug] = useState('my-sovereign-sentinel');
  const [localPort, setLocalPort] = useState('3400');
  const [copied, setCopied] = useState(false);

  const composeManifest = useMemo(
    () => `version: "3.9"
services:
  foresight-observatory:
    image: node:20-alpine
    working_dir: /app
    command: sh -c "npm ci && npm run build && npm run start"
    ports:
      - "3000:3000"
    environment:
      PI_NETWORK: "Pi Testnet"
      NEXT_PUBLIC_PI_SANDBOX_MODE: "true"
  ${agentSlug.replace(/[^a-zA-Z0-9_-]/g, '-') || 'custom-agent'}:
    image: node:20-alpine
    ports:
      - "${localPort || '3400'}:3400"
    environment:
      MCP_FREE_RUNTIME: "enabled"
      STELLAR_HORIZON_URL: "https://api.testnet.minepi.com"
      LOCAL_SOVEREIGN_CUSTODY: "true"`,
    [agentSlug, localPort]
  );

  const handleCopy = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(composeManifest);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="rounded-2xl border border-emerald-500/25 bg-white p-5 dark:border-emerald-300/20 dark:bg-white/[0.03]">
        <div className="flex items-center gap-2">
          <Server className="h-4 w-4 text-emerald-600 dark:text-emerald-300" aria-hidden="true" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            {ar ? 'بوابة Hermes للاستضافة الوطنية والمحلية على جهازك' : 'Hermes Sovereign Self-Hosting on Your Local Machine'}
          </h3>
        </div>
        <p className="mt-2 text-xs leading-6 text-slate-600 dark:text-slate-300">
          {ar
            ? 'شغّل التطبيق بالكامل أو أي وكيل تريده على حاسوبك الشخصي باستخدام Docker و Node.js وخوادم MCP و Stellar المجانية ومفتوحة المصدر.'
            : 'Self-host the observatory or any custom AI agent directly on your own hardware using free open-source MCP & Stellar tooling.'}
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="hermes-agent-slug" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              {ar ? 'اسم وكيلك المحلي' : 'Your Custom Agent Service Name'}
            </label>
            <input
              id="hermes-agent-slug"
              type="text"
              value={agentSlug}
              onChange={(e) => setAgentSlug(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-latin-math text-xs text-slate-900 dark:border-white/15 dark:bg-[#0B0F1E] dark:text-white"
            />
          </div>
          <div>
            <label htmlFor="hermes-local-port" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              {ar ? 'المنفذ المحلي (Port)' : 'Local Machine Port'}
            </label>
            <input
              id="hermes-local-port"
              type="text"
              value={localPort}
              onChange={(e) => setLocalPort(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-latin-math text-xs text-slate-900 dark:border-white/15 dark:bg-[#0B0F1E] dark:text-white"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="mt-4 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white transition hover:bg-emerald-500"
        >
          {copied ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
          <span>{copied ? (ar ? 'تم النسخ!' : 'Copied Docker Manifest!') : ar ? 'نسخ ملف التشغيل المحلي (Docker Compose)' : 'Copy Local Docker Compose Manifest'}</span>
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-white/[0.03]">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-emerald-600 dark:text-emerald-300" aria-hidden="true" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            {ar ? 'حزمة التشغيل السيادية المجانية' : 'Generated Local Hosting Config (Free Stack)'}
          </h3>
        </div>
        <pre dir="ltr" className="mt-3 max-h-60 overflow-auto rounded-xl bg-slate-950 p-3.5 font-latin-math text-[11px] leading-relaxed text-emerald-200">
          {composeManifest}
        </pre>
      </div>
    </div>
  );
}
