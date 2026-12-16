'use client';

import { useState } from 'react';
import type { FormEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Globe,
  LoaderCircle,
  LockKeyhole,
  ScanSearch,
  ShieldCheck,
} from 'lucide-react';
import type { AppLocale } from '@/lib/types';
import { usePiSession } from './PiSessionProvider';

type InspectionReport = {
  status: 'reachable' | 'http_error';
  inspectedAtUtc: string;
  requestedHost: string;
  finalUrl: string;
  httpStatus: number;
  contentType: string;
  redirects: Array<{ statusCode: number; host: string }>;
  transport: { https: boolean };
  securityHeaders: {
    strictTransportSecurity: boolean;
    contentSecurityPolicy: boolean;
    xContentTypeOptions: boolean;
    frameProtection: boolean;
  };
  appSignals: {
    title: string | null;
    description: string | null;
    hasViewport: boolean;
    hasPiSdk: boolean;
    hasPiInit: boolean;
    hasPiAuthenticate: boolean;
    hasPrivacyPolicy: boolean;
  };
  recommendations: string[];
  limitations: string[];
};
type IntegrationBlueprint = {
  title: string;
  priority: 'high' | 'medium' | 'exploratory';
  why: string;
  steps: string[];
};

function buildIntegrationBlueprints(report: InspectionReport, ar: boolean): IntegrationBlueprint[] {
  const securityGaps = [
    !report.transport.https && (ar ? 'تفعيل HTTPS وإعادة توجيه HTTP بأمان' : 'Enforce HTTPS and safely redirect HTTP'),
    !report.securityHeaders.strictTransportSecurity &&
      (ar ? 'إضافة HSTS بعد التأكد من إعداد HTTPS' : 'Add HSTS after confirming HTTPS is correctly configured'),
    !report.securityHeaders.contentSecurityPolicy &&
      (ar ? 'كتابة CSP صريحة تسمح فقط بالمصادر اللازمة' : 'Define an explicit CSP with only required origins'),
    !report.securityHeaders.frameProtection &&
      (ar ? 'تحديد سياسة frame-ancestors المناسبة لتضمين PiNet' : 'Set frame-ancestors for the intended PiNet embedding'),
  ].filter(Boolean);
  const piGaps = [
    !report.appSignals.hasPiSdk && (ar ? 'تحميل Pi SDK من المصدر الرسمي' : 'Load the Pi SDK from the official source'),
    !report.appSignals.hasPiInit && (ar ? 'تهيئة Pi SDK قبل استدعاء المصادقة' : 'Initialize the Pi SDK before authentication'),
    !report.appSignals.hasPiAuthenticate &&
      (ar ? 'إضافة مصادقة Pi مع تحقق خادمي من الهوية' : 'Add Pi sign-in with server-side identity verification'),
    !report.appSignals.hasPrivacyPolicy &&
      (ar ? 'نشر سياسة خصوصية واضحة وسهلة الوصول' : 'Publish a clear, accessible privacy policy'),
  ].filter(Boolean);
  return [
    {
      title: ar ? 'الأمان وجاهزية Pi' : 'Security & Pi readiness',
      priority: securityGaps.length ? 'high' : 'medium',
      why: securityGaps.length
        ? ar
          ? 'تظهر نتيجة الفحص مؤشرات تحتاج مراجعة قبل الإطلاق.'
          : 'The scan found configuration signals worth reviewing before launch.'
        : ar
        ? 'راجع الإعدادات دوريًا واختبرها داخل Pi Browser وPiNet.'
        : 'Re-test these controls in Pi Browser and the PiNet embed.',
      steps: securityGaps.length
        ? (securityGaps as string[])
        : [
            ar ? 'اختبر تسجيل الدخول والجلسة داخل Pi Browser.' : 'Exercise sign-in and session behavior in Pi Browser.',
            ar ? 'تحقق من سياسة التضمين داخل PiNet دون تعطيل الحماية.' : 'Verify PiNet embedding without weakening protections.',
          ],
    },
    {
      title: ar ? 'وكلاء مساعدة المطوّر' : 'Developer-assistant agents',
      priority: 'medium',
      why: ar
        ? 'يمكن للوكلاء تحويل نتائج الفحص إلى مهام مراجعة قابلة للتتبع؛ لا ينبغي منحهم صلاحية نشر تلقائي.'
        : 'Agents can turn scan findings into reviewable tasks; they should not receive automatic deployment authority.',
      steps: [
        ar ? 'وكيل مراجعة يحوّل كل ملاحظة إلى مهمة مع دليل ودرجة أولوية.' : 'A review agent converts each finding into a cited, prioritized task.',
        ar ? 'وكيل اختبار ينشئ حالات تحقق وبيانات اختبار غير حساسة.' : 'A test agent drafts validation cases and non-sensitive test data.',
        ar
          ? 'استخدم Hermes أو SoloHost كتكاملات اختيارية بعد التحقق من واجهاتها وصلاحياتها.'
          : 'Treat Hermes or SoloHost as optional integrations only after verifying their APIs and permissions.',
      ],
    },
    {
      title: ar ? 'تكامل Pi SDK وحماية المستخدم' : 'Pi SDK Readiness & Privacy',
      priority: piGaps.length ? 'high' : 'medium',
      why: piGaps.length
        ? ar
          ? 'يوصى باستكمال متطلبات SDK وسياسة الخصوصية.'
          : 'Completing SDK and privacy requirements improves user trust.'
        : ar
        ? 'عناصر Pi SDK الأساسية متوفرة في الصفحة.'
        : 'Core Pi SDK and privacy indicators are present.',
      steps: piGaps.length
        ? (piGaps as string[])
        : [ar ? 'تأكد من جلسة موحدة عبر كامل المسارات.' : 'Verify unified Pi session persistence across all routes.'],
    },
    {
      title: ar ? 'خيار عقد ذكي على Testnet' : 'Testnet smart-contract option',
      priority: 'exploratory',
      why: ar
        ? 'اقترح العقد الذكي فقط إذا كانت هناك حاجة فعلية إلى حالة مشتركة أو قواعد قابلة للتحقق.'
        : 'Consider a contract only for a real shared-state or verifiable-rules requirement.',
      steps: [
        ar ? 'اكتب المتطلبات ومخطط التهديدات قبل اختيار Soroban.' : 'Document requirements and a threat model before choosing Soroban.',
        ar ? 'ابدأ بعقد تجريبي واختبارات وحدود صلاحيات واضحة.' : 'Start with a testnet contract, tests, and explicit authorization boundaries.',
      ],
    },
  ];
}

function StatusLine({ ok, label }: { ok: boolean; label: string }) {
  return (
    <div className="flex items-start gap-2 text-sm">
      {ok ? (
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500 dark:text-emerald-400" aria-hidden="true" />
      ) : (
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500 dark:text-amber-300" aria-hidden="true" />
      )}
      <span className={ok ? 'text-slate-800 dark:text-white/80' : 'text-slate-600 dark:text-white/70'}>{label}</span>
    </div>
  );
}

export default function LinkScannerPanel({ locale }: { locale: AppLocale }) {
  const ar = locale === 'ar';
  const { user, accessToken, sdkReady, sdkError, busy: globalBusy, signInWithPiBrowser } = usePiSession();
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [report, setReport] = useState<InspectionReport | null>(null);

  const signIn = async () => {
    setBusy(true);
    setMessage('');
    try {
      const signed = await signInWithPiBrowser();
      if (signed) {
        setMessage(ar ? 'تم تفعيل جلسة Pi الموحّدة؛ يمكنك الآن فحص رابط عام.' : 'Unified Pi session verified. You can now inspect a public URL.');
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : ar ? 'تعذر تسجيل الدخول.' : 'Pi sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  const inspect = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!accessToken || !url.trim()) return;
    setBusy(true);
    setMessage('');
    setReport(null);
    try {
      const response = await fetch('/api/links/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + accessToken },
        body: JSON.stringify({ url: url.trim() }),
      });
      const payload = await response.json();
      if (!response.ok || payload.ok !== true) {
        const error = new Error(payload.error || 'The URL could not be inspected.') as Error & { retryAfter?: string };
        error.retryAfter = response.headers.get('retry-after') || undefined;
        throw error;
      }
      setReport(payload.report as InspectionReport);
    } catch (error) {
      const retryAfter = (error as Error & { retryAfter?: string }).retryAfter;
      setMessage(
        error instanceof Error
          ? error.message + (retryAfter ? ' Retry after ' + retryAfter + ' seconds.' : '')
          : ar
          ? 'فشل فحص الرابط.'
          : 'Link inspection failed.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      id="link-analyzer"
      aria-labelledby="link-scanner-heading"
      className="mx-4 my-4 rounded-2xl border border-cyan-500/20 bg-white p-4 shadow-sm dark:border-cyan-400/20 dark:bg-[#0B1220] md:mx-6 md:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="rounded-xl border border-cyan-500/25 bg-cyan-500/10 p-3 text-cyan-700 dark:border-cyan-300/20 dark:bg-cyan-300/10 dark:text-cyan-200">
            <ScanSearch className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <h2 id="link-scanner-heading" className="text-lg font-bold text-slate-900 dark:text-white">
              {ar ? 'محلل روابط التطبيقات' : 'Application Link Analyzer'}
            </h2>
            <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-600 dark:text-white/60">
              {ar
                ? 'أدخل رابط تطبيقك للحصول على فحص أولي آمن للاتصال وتهيئة Pi SDK وسياسات الحماية. لا ينفّذ المحلل الشيفرات ولا يجري اختبار اختراق.'
                : 'Inspect a public app URL for basic reachability, Pi SDK indicators, and security headers. The analyzer does not execute code or perform penetration testing.'}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-700 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-200">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          {ar ? 'فحص سلبي محمي من SSRF' : 'SSRF-protected passive check'}
        </span>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-white/10 dark:bg-white/[0.03]">
        <div className="flex items-center gap-2 text-sm text-slate-700 dark:text-white/75">
          <LockKeyhole className="h-4 w-4 text-cyan-600 dark:text-cyan-200" aria-hidden="true" />
          {user
            ? ar
              ? `متصل بالجلسة الموحدة: @${user.username}`
              : `Unified Pi session active: @${user.username}`
            : ar
            ? 'يتطلب جلسة Pi الموحّدة'
            : 'Requires Unified Pi Session'}
        </div>
        {!user && (
          <button
            type="button"
            onClick={() => void signIn()}
            disabled={!sdkReady || busy || globalBusy}
            className="rounded-lg bg-cyan-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-cyan-500 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-cyan-300 dark:text-slate-950"
          >
            {busy || globalBusy ? (ar ? 'جارٍ التحقق...' : 'Verifying...') : ar ? 'دخول Pi موحّد' : 'Unified Pi Sign-In'}
          </button>
        )}
      </div>

      {!user && sdkError && <p className="mt-3 text-xs text-amber-700 dark:text-amber-200/80">{sdkError}</p>}

      <form onSubmit={inspect} className="mt-4 flex flex-col gap-2 sm:flex-row">
        <label htmlFor="application-url" className="sr-only">
          {ar ? 'رابط التطبيق' : 'Application URL'}
        </label>
        <div className="relative min-w-0 flex-1">
          <Globe className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-white/35" aria-hidden="true" />
          <input
            id="application-url"
            type="url"
            inputMode="url"
            autoComplete="url"
            maxLength={2048}
            required
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="https://your-app.example"
            className="w-full rounded-lg border border-slate-300 bg-slate-50 py-3 pl-10 pr-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-cyan-500 dark:border-white/15 dark:bg-black/30 dark:text-white dark:placeholder:text-white/30"
          />
        </div>
        <button
          type="submit"
          disabled={!accessToken || busy || !url.trim()}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {busy ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : <ScanSearch className="h-4 w-4" aria-hidden="true" />}
          {busy ? (ar ? 'جارٍ الفحص...' : 'Inspecting...') : ar ? 'فحص الرابط' : 'Inspect URL'}
        </button>
      </form>

      {message && <p role="status" className="mt-3 text-sm text-cyan-700 dark:text-cyan-100/80">{message}</p>}

      {report && (
        <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-black/20">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3 dark:border-white/10">
            <div className="min-w-0">
              <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-white/45">{ar ? 'نتيجة الفحص' : 'Inspection result'}</p>
              <h3 className="mt-1 truncate font-semibold text-slate-900 dark:text-white">
                {report.appSignals.title || report.requestedHost}
              </h3>
              {report.appSignals.description && <p className="mt-1 text-xs text-slate-600 dark:text-white/55">{report.appSignals.description}</p>}
              <p className="mt-1 truncate text-xs text-slate-500 dark:text-white/45">{report.finalUrl}</p>
            </div>
            <span
              className={
                'rounded-full px-3 py-1 text-xs font-semibold ' +
                (report.status === 'reachable'
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-200'
                  : 'bg-amber-500/15 text-amber-700 dark:text-amber-200')
              }
            >
              HTTP {report.httpStatus} · {report.status === 'reachable' ? (ar ? 'يمكن الوصول' : 'Reachable') : ar ? 'استجابة خطأ' : 'HTTP error'}
            </span>
          </div>
          <div className="grid gap-5 pt-4 lg:grid-cols-2">
            <div className="space-y-2">
              <h4 className="mb-2 text-sm font-bold text-slate-900 dark:text-white">{ar ? 'الأمان والاتصال' : 'Transport and security'}</h4>
              <StatusLine ok={report.transport.https} label={ar ? 'اتصال HTTPS' : 'HTTPS transport'} />
              <StatusLine ok={report.securityHeaders.strictTransportSecurity} label="Strict-Transport-Security" />
              <StatusLine ok={report.securityHeaders.contentSecurityPolicy} label="Content-Security-Policy" />
              <StatusLine ok={report.securityHeaders.xContentTypeOptions} label="X-Content-Type-Options: nosniff" />
              <StatusLine ok={report.securityHeaders.frameProtection} label={ar ? 'حماية تضمين الإطارات' : 'Frame embedding protection'} />
              <StatusLine ok={report.appSignals.hasViewport} label={ar ? 'تهيئة عرض الهواتف' : 'Mobile viewport metadata'} />
            </div>
            <div className="space-y-2">
              <h4 className="mb-2 text-sm font-bold text-slate-900 dark:text-white">{ar ? 'مؤشرات تكامل Pi' : 'Pi integration indicators'}</h4>
              <StatusLine ok={report.appSignals.hasPiSdk} label="Pi SDK script reference" />
              <StatusLine ok={report.appSignals.hasPiInit} label="Pi.init() reference" />
              <StatusLine ok={report.appSignals.hasPiAuthenticate} label="Pi.authenticate() reference" />
              <StatusLine ok={report.appSignals.hasPrivacyPolicy} label={ar ? 'وجود مؤشر لسياسة الخصوصية' : 'Privacy policy indicator'} />
            </div>
          </div>
          {report.recommendations.length > 0 && (
            <div className="mt-5 border-t border-slate-200 pt-4 dark:border-white/10">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">{ar ? 'مقترحات التحسين' : 'Improvement recommendations'}</h4>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-slate-700 dark:text-white/65">
                {report.recommendations.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="mt-5 border-t border-slate-200 pt-4 dark:border-white/10">
            <div className="mt-3 grid gap-3 xl:grid-cols-2">
              {buildIntegrationBlueprints(report, ar).map((blueprint, index) => (
                <article key={blueprint.title} className="rounded-lg border border-slate-200 bg-white p-3 dark:border-white/10 dark:bg-white/[0.025]">
                  <h5 className="text-sm font-semibold text-slate-900 dark:text-white">
                    {index + 1}. {blueprint.title}
                  </h5>
                  <p className="mt-2 text-xs leading-5 text-slate-600 dark:text-white/55">{blueprint.why}</p>
                  <ol className="mt-2 list-decimal space-y-1 pl-4 text-xs leading-5 text-slate-700 dark:text-white/70">
                    {blueprint.steps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                </article>
              ))}
            </div>
          </div>
          <a
            href={report.finalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-center gap-1 text-xs text-cyan-700 underline underline-offset-4 dark:text-cyan-200"
          >
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
            {ar ? 'فتح الرابط في علامة تبويب منفصلة' : 'Open target in a separate tab'}
          </a>
        </div>
      )}
    </section>
  );
}