'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  Globe2,
  Languages,
  LogIn,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { PORTAL_SPECS } from '@/lib/portal-ecosystem';
import PortalIcon from '@/components/portals/PortalIcon';
import { ThemeToggleCompact } from '@/components/ThemeProvider';
import { usePiSession } from '@/components/PiSessionProvider';
import type { AppLocale } from '@/lib/types';

export default function TestnetPortalDirectoryPage() {
  const [locale, setLocale] = useState<AppLocale>('ar');
  const ar = locale === 'ar';
  const { user, sdkReady, busy, signInWithPiBrowser } = usePiSession();

  return (
    <main
      dir={ar ? 'rtl' : 'ltr'}
      className="min-h-screen bg-[#F4F6FA] text-slate-900 dark:bg-[#07070B] dark:text-[#F3F4F6]"
    >
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-md dark:border-white/10 dark:bg-[#090D17]/95">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 transition hover:text-cyan-700 dark:text-slate-200 dark:hover:text-cyan-200"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{ar ? 'العودة إلى المرصد' : 'Back to Observatory'}</span>
          </Link>

          <div className="flex items-center gap-2">
            {user ? (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 font-latin-math text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                @{user.username}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => void signInWithPiBrowser()}
                disabled={!sdkReady || busy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-violet-500/30 bg-violet-500/10 px-2.5 py-1.5 text-[11px] font-bold text-violet-700 transition hover:bg-violet-500/20 disabled:opacity-50 dark:text-violet-200"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{busy ? '...' : ar ? 'دخول Pi الموحد' : 'Unified Pi Login'}</span>
              </button>
            )}
            <ThemeToggleCompact locale={locale} />
            <button
              type="button"
              onClick={() => setLocale((l) => (l === 'ar' ? 'en' : 'ar'))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-100 px-2.5 py-1.5 text-xs font-bold text-slate-800 dark:border-white/15 dark:bg-white/5 dark:text-white"
            >
              <Languages className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-300" aria-hidden="true" />
              <span>{ar ? 'EN' : 'العربية'}</span>
            </button>
            <span className="hidden sm:inline-block font-latin-math text-[11px] font-bold text-sky-700 dark:text-sky-200">
              Pi Testnet
            </span>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-[1600px] px-4 pb-12 pt-8 sm:px-6 sm:pt-10">
        <div className="mb-8 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-sky-300/15 dark:bg-[#0D1322] dark:bg-gradient-to-br dark:from-sky-300/[0.09] dark:via-white/[0.025] dark:to-violet-300/[0.07] sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="max-w-4xl">
              <p className="mb-2 font-latin-math text-[10px] font-bold uppercase tracking-[0.24em] text-sky-700 dark:text-sky-200/80">
                FORESIGHT PATHS · 9 SPECIALIST GATEWAYS
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
                {ar
                  ? 'بوابات منظومة Foresight Paths التسع — مساحات عمل متصلة وموحدة'
                  : 'Foresight Paths 9 Specialist Portals — Unified Connected Gateways'}
              </h1>
              <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-300 sm:text-base">
                {ar
                  ? 'تعمل جميع البوابات التسع ضمن جلسة دخول Pi واحدة موحدة دون الحاجة لإعادة تسجيل الدخول في كل خدمة. افتح أي بوابة لتجربة الهولوجرام 4D، عقل أوبسايدن، استوديو السيناريوهات بدون أكواد، الدردشة المترجمة، أو الاستضافة المحلية.'
                  : 'All 9 specialist portals operate under one unified Pi session with no repetitive logins. Open any workspace directly below to explore the 4D Hologram, Obsidian Mind Graph, No-Code Scenario Studio, Auto-Translated Team Chat, or Sovereign Hosting.'}
              </p>
            </div>
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-sky-500/20 bg-sky-500/10 text-sky-700 dark:border-sky-200/20 dark:bg-sky-200/[0.08] dark:text-sky-100">
              <Globe2 className="h-7 w-7" aria-hidden="true" />
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <ShieldCheck className="h-4 w-4 text-emerald-500" aria-hidden="true" />
              {ar ? 'جلسة Pi موحدة لجميع البوابات' : 'Single App-Wide Pi Session'}
            </span>
            <span>·</span>
            <span>{ar ? '9 مساحات عمل تفاعلية نشطة' : '9 Active Interactive Portals'}</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <Sparkles className="h-3.5 w-3.5 text-violet-500" aria-hidden="true" />
              {ar ? 'مدعوم بأدوات مفتوحة المصدر وعقل أوبسايدن' : 'Powered by Open-Source Stack & Obsidian Mind'}
            </span>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {PORTAL_SPECS.map((portal) => {
            const walletReady = Boolean(portal.testnetDeploymentUrl);
            return (
              <article
                key={portal.id}
                className="flex min-h-[240px] flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-400 dark:border-white/10 dark:bg-white/[0.035] dark:hover:border-sky-300/40"
              >
                <div className="flex items-start justify-between gap-3">
                  <div
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 dark:border-sky-200/15 dark:bg-sky-200/[0.07]"
                    style={{ color: portal.accentHex }}
                  >
                    <PortalIcon iconKey={portal.iconKey} className="h-5 w-5" />
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 font-latin-math text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    {walletReady
                      ? ar
                        ? 'Testnet متصل'
                        : 'Testnet Connected'
                      : ar
                      ? 'بوابة نشطة'
                      : 'Active Gateway'}
                  </span>
                </div>

                <h2 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                  {ar ? portal.nameAr : portal.nameEn}
                </h2>
                <p className="mt-1 text-[11px] font-medium text-sky-700 dark:text-sky-200/90">
                  {ar ? portal.networkScopeAr : portal.networkScopeEn}
                </p>
                <p className="mt-3 text-xs leading-6 text-slate-600 dark:text-slate-300">
                  {ar ? portal.taglineAr : portal.taglineEn}
                </p>

                <p className="mt-auto pt-3 font-latin-math text-[10px] text-slate-500 dark:text-slate-400">
                  {portal.openSourceTools.slice(0, 3).join(' · ')}
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  <Link
                    href={`/portals/${portal.id}`}
                    className="inline-flex min-h-10 flex-1 items-center justify-between rounded-xl bg-indigo-600 px-3.5 text-xs font-bold text-white transition hover:bg-indigo-500"
                  >
                    <span>{ar ? 'فتح البوابة' : 'Open Portal'}</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>

                  {portal.testnetDeploymentUrl && (
                    <a
                      href={portal.testnetDeploymentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Open PFO Testnet wallet"
                      className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-sky-500/35 bg-sky-500/10 px-3 text-xs font-bold text-sky-800 hover:bg-sky-500/20 dark:text-sky-200"
                    >
                      <span>Testnet</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        <div className="mt-8 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-4 text-xs leading-7 text-emerald-900 dark:border-emerald-300/20 dark:bg-emerald-300/[0.04] dark:text-emerald-100/85">
          <strong>{ar ? 'حماية المدفوعات والاشتراكات والجلسة الموحدة:' : 'Unified Session & Payment Protection:'}</strong>{' '}
          {ar
            ? 'يتم حفظ تسجيل دخولك عبر Pi Browser مرة واحدة لكافة البوابات التسع والخدمات التفاعلية، مع بقاء عقود الدفع والاشتراكات الحالية محمية بالكامل ضمن بيئة Pi Testnet.'
            : 'Your Pi Browser login persists cleanly across all 9 specialist gateways and interactive services while preserving active payment and subscription protections on Pi Testnet.'}
        </div>
      </section>
    </main>
  );
}
