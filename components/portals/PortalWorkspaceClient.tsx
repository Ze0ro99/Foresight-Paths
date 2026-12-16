'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  Languages,
  Layers,
  LogIn,
  ShieldCheck,
} from 'lucide-react';
import { PORTAL_SPECS, type PortalSpec } from '@/lib/portal-ecosystem';
import { ThemeToggleCompact } from '@/components/ThemeProvider';
import { usePiSession } from '@/components/PiSessionProvider';
import type { AppLocale } from '@/lib/types';
import PortalIcon from './PortalIcon';
import Pi4DHologramCanvas from './Pi4DHologramCanvas';
import GlobalChatAndCommunityPortal from './GlobalChatAndCommunityPortal';
import {
  AgentEconomyPortal,
  CyberDefensePortal,
  HermesHostingPortal,
  IntelligenceMapPortal,
  LinkSentinelPortal,
  PfoWalletPortal,
  ScenarioStudioPortal,
} from './SpecialistPortalsSuite';

export default function PortalWorkspaceClient({ portal }: { portal: PortalSpec }) {
  const [locale, setLocale] = useState<AppLocale>('ar');
  const ar = locale === 'ar';
  const { user, sdkReady, busy, signInWithPiBrowser } = usePiSession();

  useEffect(() => {
    document.documentElement.dir = ar ? 'rtl' : 'ltr';
    document.documentElement.lang = locale;
  }, [ar, locale]);

  const renderBody = () => {
    switch (portal.id) {
      case 'pfo-wallet':
        return <PfoWalletPortal locale={locale} />;
      case 'foresight-intelligence':
        return <IntelligenceMapPortal locale={locale} />;
      case 'foresight-link-sentinel':
        return <LinkSentinelPortal locale={locale} />;
      case 'foresight-scenario-studio':
        return <ScenarioStudioPortal locale={locale} />;
      case 'pi-neural-4d-observatory':
        return <Pi4DHologramCanvas locale={locale} />;
      case 'pfo-agent-economy':
        return <AgentEconomyPortal locale={locale} />;
      case 'foresight-cyber-defense':
        return <CyberDefensePortal locale={locale} />;
      case 'hermes-hosting':
        return <HermesHostingPortal locale={locale} />;
      case 'foresight-community':
        return <GlobalChatAndCommunityPortal locale={locale} />;
    }
  };

  return (
    <main
      dir={ar ? 'rtl' : 'ltr'}
      className="min-h-screen bg-[#F4F6FA] text-slate-900 dark:bg-[#07070B] dark:text-[#F3F4F6]"
    >
      {/* Top Sticky Portal Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md dark:border-white/10 dark:bg-[#090D17]/95">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/portals"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-cyan-700 dark:text-slate-200 dark:hover:text-cyan-200"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{ar ? 'دليل البوابات التسع' : 'All 9 Portals'}</span>
            </Link>
            <span className="text-slate-300 dark:text-white/20">/</span>
            <Link
              href="/"
              className="text-xs font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            >
              {ar ? 'المرصد الرئيسي' : 'Observatory'}
            </Link>
          </div>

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
              onClick={() => setLocale((prev) => (prev === 'ar' ? 'en' : 'ar'))}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:border-indigo-500 dark:border-white/15 dark:bg-white/5 dark:text-white"
            >
              <Languages className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-300" aria-hidden="true" />
              <span>{ar ? 'EN' : 'العربية'}</span>
            </button>
          </div>
        </div>

        {/* Fast Switcher Strip across all 9 portals */}
        <div className="border-t border-slate-200 bg-slate-50/90 px-4 py-2 dark:border-white/10 dark:bg-[#0B1020] sm:px-6">
          <div className="mx-auto flex max-w-[1600px] gap-2 overflow-x-auto">
            {PORTAL_SPECS.map((item) => {
              const active = item.id === portal.id;
              return (
                <Link
                  key={item.id}
                  href={`/portals/${item.id}`}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                    active
                      ? 'border-indigo-500 bg-indigo-600 text-white shadow-sm'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-400 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  <PortalIcon iconKey={item.iconKey} className="h-3.5 w-3.5" />
                  <span>{ar ? item.nameAr : item.nameEn}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </header>

      {/* Portal Hero & Capabilities */}
      <section className="mx-auto max-w-[1600px] space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#0D1322] dark:bg-gradient-to-br dark:from-white/[0.045] dark:via-white/[0.02] dark:to-transparent sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 dark:border-white/15 dark:bg-white/[0.06]"
                style={{ color: portal.accentHex }}
              >
                <PortalIcon iconKey={portal.iconKey} className="h-6 w-6" />
              </div>
              <div>
                <p className="text-[11px] font-bold tracking-wide text-sky-700 dark:text-sky-300">
                  {ar ? 'بوابة تخصصية نشطة · بيئة Pi Testnet' : 'Active Specialist Gateway · Pi Testnet Environment'}
                </p>
                <h1 className="mt-1 text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                  {ar ? portal.nameAr : portal.nameEn}
                </h1>
                <p className="mt-2 max-w-3xl text-xs leading-6 text-slate-600 dark:text-slate-300 sm:text-sm">
                  {ar ? portal.taglineAr : portal.taglineEn}
                </p>
              </div>
            </div>

            {portal.testnetDeploymentUrl && (
              <a
                href={portal.testnetDeploymentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/35 bg-sky-500/10 px-3.5 py-2 text-xs font-bold text-sky-800 hover:bg-sky-500/20 dark:text-sky-200"
              >
                <span>{ar ? 'فتح محفظة PFO Testnet' : 'Open PFO Testnet Wallet'}</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            )}
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {portal.authorities.map((auth, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-6 text-slate-700 dark:border-white/10 dark:bg-black/25 dark:text-slate-300"
              >
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-500" aria-hidden="true" />
                  {ar ? auth.ar : auth.en}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1 font-semibold">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
              {ar ? portal.networkScopeAr : portal.networkScopeEn}
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-1 font-latin-math">
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              {portal.openSourceTools.join(' · ')}
            </span>
          </div>
        </div>

        {/* Dedicated Portal Interactive Surface */}
        {renderBody()}
      </section>
    </main>
  );
}
