'use client';

import React from 'react';
import { CheckCircle2, Globe2, KeyRound, Languages, Plus, SlidersHorizontal } from 'lucide-react';
import { AppLocale, ScenarioId, ScenarioProbabilities } from '@/lib/types';
import { SCENARIO_META } from '@/lib/trajectory-engine';
import { LOCALE_OPTIONS, UI_COPY, getScenarioCopy } from '@/lib/i18n';
import { ThemeToggleCompact } from './ThemeProvider';
import { usePiSession } from './PiSessionProvider';

interface TopNavProps {
  locale: AppLocale;
  onChangeLocale: (locale: AppLocale) => void;
  probabilities: ScenarioProbabilities;
  onResetSelection: () => void;
  isProMode: boolean;
  onToggleProMode: () => void;
  onOpenAddEvent: () => void;
}

export default function TopNav({
  locale,
  onChangeLocale,
  probabilities,
  onResetSelection,
  isProMode,
  onToggleProMode,
  onOpenAddEvent,
}: TopNavProps) {
  const { isAuthenticated, user, signInWithPiBrowser, busy: piBusy } = usePiSession();
  const dominantId: ScenarioId = probabilities.dominant;
  const dominantMeta = SCENARIO_META[dominantId];
  const dominantTitle = getScenarioCopy(dominantId, locale).title;
  const copy = UI_COPY[locale];
  const ar = locale === 'ar';

  return (
    <header className="sticky top-0 z-30 h-14 border-b border-slate-200 bg-white/95 backdrop-blur-md dark:border-[#2B2856] dark:bg-[#0B0B14]/95">
      <div className="mx-auto flex h-full max-w-[1600px] items-center justify-between gap-1.5 px-2.5 sm:gap-3 sm:px-6">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={onResetSelection}
          className="inline-flex min-w-0 flex-1 items-center gap-1.5 whitespace-nowrap text-start text-[12px] sm:text-lg font-bold tracking-tight text-slate-900 hover:text-violet-700 dark:text-white dark:hover:text-[#C084FC] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9333EA]"
        >
          <Globe2
            className="h-4 w-4 sm:h-5 sm:w-5 text-[#E11D48] shrink-0"
            aria-hidden="true"
          />
          <span className="truncate">{copy.brandTitle}</span>
        </button>

        {/* Zone 2: Dominant Scenario + Unified Pi Account + Theme + 5-Language Selector + Pro Mode */}
        <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
          <div className={isProMode ? 'hidden lg:flex items-center gap-2 text-xs text-slate-600 dark:text-[#CBD5E1] tabular-nums' : 'hidden'}>
            <span className="text-indigo-700 dark:text-[#A5B4FC]">{copy.dominantLabel}</span>
            <span
              className="font-bold"
              style={{ color: dominantMeta.color }}
            >
              {dominantTitle} ({probabilities[dominantId]}%)
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              if (!isAuthenticated) void signInWithPiBrowser();
            }}
            disabled={piBusy}
            title={
              isAuthenticated
                ? ar
                  ? `جلسة موحدة فعالة لكامل التطبيق: ${user?.username}`
                  : `Unified app-wide Pi session: ${user?.username}`
                : ar
                ? 'تسجيل دخول موحد لكل الخدمات'
                : 'Sign in once for all services'
            }
            className={`hidden sm:inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[11px] font-semibold transition ${
              isAuthenticated
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-200'
                : 'border-violet-500/35 bg-violet-500/10 text-violet-800 hover:bg-violet-500/20 dark:border-violet-400/30 dark:bg-violet-500/15 dark:text-violet-200'
            }`}
          >
            {isAuthenticated ? (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-300" aria-hidden="true" />
            ) : (
              <KeyRound className="h-3.5 w-3.5 shrink-0 text-violet-600 dark:text-violet-300" aria-hidden="true" />
            )}
            <span className="max-w-28 truncate font-latin-math">
              {isAuthenticated ? `@${user?.username}` : ar ? 'دخول Pi موحّد' : 'Pi Login'}
            </span>
          </button>

          <ThemeToggleCompact locale={locale} />

          <div className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-slate-100 px-1 sm:px-1.5 py-1 hover:border-violet-500 dark:border-[#312E81] dark:bg-[#0C0D16] dark:hover:border-[#9333EA] transition-colors">
            <Languages className="hidden xs:inline h-3.5 w-3.5 text-violet-700 dark:text-[#C084FC] shrink-0" aria-hidden="true" />
            <label htmlFor="app-locale-select" className="sr-only">
              {copy.languageLabel}
            </label>
            <select
              id="app-locale-select"
              value={locale}
              onChange={(e) => onChangeLocale(e.target.value as AppLocale)}
              aria-label={copy.languageLabel}
              className="max-w-[74px] sm:max-w-none bg-transparent font-latin-math text-[10px] sm:text-[11px] font-semibold text-slate-900 dark:text-[#C7D2FE] focus:outline-none cursor-pointer"
            >
              {LOCALE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code} className="bg-white text-slate-900 dark:bg-[#0B0B14] dark:text-white">
                  {opt.nativeLabel}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={onToggleProMode}
            className="inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 rounded-md border border-slate-300 bg-slate-100 px-2 sm:px-3 py-1.5 text-[10px] sm:text-xs font-semibold text-slate-800 hover:border-violet-500 hover:text-slate-950 dark:border-[#312E81] dark:bg-[#121329] dark:text-[#E0E7FF] dark:hover:border-[#9333EA] dark:hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9333EA]"
          >
            <SlidersHorizontal
              className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-violet-700 dark:text-[#C084FC]"
              aria-hidden="true"
            />
            <span>{isProMode ? (locale === 'ar' ? 'بسيط' : 'Simple') : (locale === 'ar' ? 'المحترفين' : 'Pro')}</span>
          </button>
        </div>

        {/* Zone 3: 1 Primary CTA */}
        <div className={isProMode ? 'shrink-0' : 'hidden'}>
          <button
            type="button"
            onClick={onOpenAddEvent}
            className="inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 rounded-md bg-[#DC2626] px-2.5 sm:px-3.5 py-1.5 text-[11px] sm:text-sm font-semibold text-white transition-colors hover:bg-[#B91C1C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E11D48]"
          >
            <Plus
              className="h-3.5 w-3.5 sm:h-4 sm:w-4"
              aria-hidden="true"
            />
            <span>{copy.addEventBtnShort}</span>
            <span className="hidden sm:inline">{copy.addEventBtnTail}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
