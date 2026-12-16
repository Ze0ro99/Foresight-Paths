'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import type { AppLocale } from '@/lib/types';

export type ThemePreference = 'dark' | 'light' | 'system';

interface ThemeContextValue {
  preference: ThemePreference;
  resolvedTheme: 'dark' | 'light';
  setPreference: (next: ThemePreference) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  preference: 'dark',
  resolvedTheme: 'dark',
  setPreference: () => {},
});

const STORAGE_KEY = 'foresight_theme_mode';

function resolveTheme(pref: ThemePreference): 'dark' | 'light' {
  if (pref === 'dark' || pref === 'light') return pref;
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }
  return 'dark';
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>('dark');
  const [resolvedTheme, setResolvedTheme] = useState<'dark' | 'light'>('dark');

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY) as ThemePreference | null;
        if (saved === 'dark' || saved === 'light' || saved === 'system') {
          setPreferenceState(saved);
        }
      } catch {
        // ignore localStorage restrictions
      }
    });
    return () => window.cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    const apply = () => {
      const nextResolved = resolveTheme(preference);
      setResolvedTheme(nextResolved);
      const root = document.documentElement;
      root.classList.remove('dark', 'light');
      root.classList.add(nextResolved);
    };

    const rafId = window.requestAnimationFrame(apply);

    if (preference !== 'system' || typeof window === 'undefined' || !window.matchMedia) {
      return () => window.cancelAnimationFrame(rafId);
    }

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = () => apply();
    media.addEventListener('change', listener);
    return () => {
      window.cancelAnimationFrame(rafId);
      media.removeEventListener('change', listener);
    };
  }, [preference]);

  const setPreference = (next: ThemePreference) => {
    setPreferenceState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage failure
    }
  };

  return (
    <ThemeContext.Provider value={{ preference, resolvedTheme, setPreference }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

export function ThemeToggleCompact({ locale = 'ar' }: { locale?: AppLocale }) {
  const { preference, setPreference } = useTheme();
  const ar = locale === 'ar';

  const options: { id: ThemePreference; icon: typeof Moon; label: string }[] = [
    { id: 'dark', icon: Moon, label: ar ? 'الوضع الشامل الداكن' : 'Dark mode' },
    { id: 'light', icon: Sun, label: ar ? 'الوضع المضيء' : 'Light mode' },
    { id: 'system', icon: Monitor, label: ar ? 'إعدادات الهاتف/النظام' : 'System theme' },
  ];

  return (
    <div
      role="group"
      aria-label={ar ? 'تبديل المظهر' : 'Theme switcher'}
      className="inline-flex items-center rounded-md border border-slate-300 bg-slate-100 p-0.5 dark:border-[#312E81] dark:bg-[#0C0D16]"
    >
      {options.map(({ id, icon: Icon, label }) => {
        const active = preference === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => setPreference(id)}
            aria-label={label}
            aria-pressed={active}
            title={label}
            className={
              active
                ? 'inline-flex h-7 w-7 items-center justify-center rounded bg-violet-600 text-white shadow-sm transition-colors'
                : 'inline-flex h-7 w-7 items-center justify-center rounded text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white transition-colors'
            }
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
}
