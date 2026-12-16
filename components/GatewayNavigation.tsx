'use client';

import React from 'react';
import Link from 'next/link';
import {
  BrainCircuit,
  Calculator,
  Globe,
  Layers,
  LayoutGrid,
  MessageSquare,
  Network,
  Newspaper,
  Orbit,
  ScanSearch,
  Shield,
  Store,
} from 'lucide-react';
import type { AppLocale } from '@/lib/types';

export type WorkspaceViewTab =
  | 'all'
  | 'map'
  | 'obsidian'
  | 'markets_news'
  | 'security_links'
  | 'projects_agents';

const WORKSPACE_TABS: Array<{
  id: WorkspaceViewTab;
  anchor: string;
  icon: typeof Globe;
  label: [string, string];
}> = [
  { id: 'all', anchor: 'global-intelligence', icon: LayoutGrid, label: ['المرصد الشامل', 'All Views'] },
  { id: 'map', anchor: 'global-intelligence', icon: Globe, label: ['الخريطة الحية', 'Live Map'] },
  { id: 'obsidian', anchor: 'obsidian-mind', icon: BrainCircuit, label: ['عقل أوبسايدن والوكلاء', 'Obsidian & Agents'] },
  { id: 'markets_news', anchor: 'global-news', icon: Newspaper, label: ['الأخبار والأسواق', 'News & Markets'] },
  { id: 'security_links', anchor: 'cyber-defense', icon: Shield, label: ['الدفاع والروابط', 'Defense & Links'] },
  { id: 'projects_agents', anchor: 'project-economics', icon: Store, label: ['المشاريع وسوق الوكلاء', 'Projects & Agents'] },
];

const QUICK_ANCHORS: Array<{
  id: string;
  icon: typeof Globe;
  tab: WorkspaceViewTab;
  label: [string, string];
}> = [
  { id: 'project-economics', icon: Calculator, tab: 'projects_agents', label: ['اقتصاد Pi', 'Economics'] },
  { id: 'link-analyzer', icon: ScanSearch, tab: 'security_links', label: ['فاحص الروابط', 'Scanner'] },
  { id: 'network-governance', icon: Network, tab: 'projects_agents', label: ['الشبكة', 'Network'] },
];

export default function GatewayNavigation({
  locale,
  activeTab = 'all',
  onSelectTab,
}: {
  locale: AppLocale;
  activeTab?: WorkspaceViewTab;
  onSelectTab?: (tab: WorkspaceViewTab) => void;
}) {
  const ar = locale === 'ar';

  return (
    <nav
      aria-label={ar ? 'تبويبات المرصد والبوابات التخصصية' : 'Observatory tabs and specialist portals'}
      dir={ar ? 'rtl' : 'ltr'}
      className="sticky top-14 z-20 border-b border-slate-200 bg-slate-50/95 px-3 py-2 backdrop-blur-md dark:border-white/10 dark:bg-[#090D17]/95 md:px-6"
    >
      <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-3 overflow-x-auto">
        {/* Destination Group 1: Observatory Workspace Tabs */}
        <div role="tablist" aria-label={ar ? 'أقسام مساحة العمل' : 'Workspace views'} className="flex shrink-0 items-center gap-1.5">
          {WORKSPACE_TABS.map(({ id, icon: Icon, label }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectTab?.(id)}
                className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 ${
                  active
                    ? 'border-indigo-500 bg-indigo-600 text-white shadow-sm'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-400 hover:bg-indigo-50/60 hover:text-slate-950 dark:border-white/10 dark:bg-white/[0.035] dark:text-slate-200 dark:hover:border-indigo-400/50 dark:hover:text-white'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-white' : 'text-indigo-600 dark:text-indigo-300'}`} aria-hidden="true" />
                <span>{label[ar ? 0 : 1]}</span>
              </button>
            );
          })}

          {activeTab === 'all' &&
            QUICK_ANCHORS.map(({ id, icon: Icon, label }) => (
              <a
                key={id}
                href={`#${id}`}
                className="hidden 2xl:inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-600 transition hover:border-cyan-500 hover:text-slate-900 dark:border-white/10 dark:bg-white/[0.025] dark:text-slate-300 dark:hover:text-white"
              >
                <Icon className="h-3.5 w-3.5 shrink-0 text-cyan-600 dark:text-cyan-300" aria-hidden="true" />
                <span>{label[ar ? 0 : 1]}</span>
              </a>
            ))}
        </div>

        {/* Visual Destination Divider */}
        <div className="h-5 w-px shrink-0 bg-slate-300 dark:bg-white/15" aria-hidden="true" />

        {/* Destination Group 2: Dedicated External Portal Routes */}
        <div className="flex shrink-0 items-center gap-1.5">
          <Link
            href="/portals/pi-neural-4d-observatory"
            className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border border-teal-500/35 bg-teal-500/10 px-3 py-1.5 text-[11px] font-semibold text-teal-800 transition hover:bg-teal-500/20 dark:border-teal-300/30 dark:bg-teal-300/[0.08] dark:text-teal-100"
          >
            <Orbit className="h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-200" aria-hidden="true" />
            <span>{ar ? 'هولوجرام 4D' : '4D Hologram'}</span>
          </Link>

          <Link
            href="/portals/foresight-community"
            className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border border-violet-500/30 bg-violet-500/10 px-3 py-1.5 text-[11px] font-semibold text-violet-800 transition hover:bg-violet-500/20 dark:border-violet-300/25 dark:bg-violet-300/[0.08] dark:text-violet-100"
          >
            <MessageSquare className="h-3.5 w-3.5 shrink-0 text-violet-600 dark:text-violet-200" aria-hidden="true" />
            <span>{ar ? 'المجتمع والورقة السوداء' : 'Community & Black Paper'}</span>
          </Link>

          <Link
            href="/portals"
            className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border border-cyan-600/30 bg-cyan-500/10 px-3 py-1.5 text-[11px] font-semibold text-cyan-800 transition hover:border-cyan-500 dark:border-cyan-300/25 dark:bg-cyan-300/[0.06] dark:text-cyan-100"
          >
            <Layers className="h-3.5 w-3.5 shrink-0 text-cyan-700 dark:text-cyan-200" aria-hidden="true" />
            <span>{ar ? 'البوابات التسع' : '9 Portals'}</span>
          </Link>
        </div>
      </div>
    </nav>
  );
}
