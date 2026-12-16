'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Coins,
  Eraser,
  ExternalLink,
  FileText,
  Headphones,
  Languages,
  Megaphone,
  MessageSquare,
  Mic,
  MicOff,
  PlugZap,
  Send,
  ShieldAlert,
  Star,
  Trophy,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  CHAT_LANGUAGE_LABELS,
  applyAgentRatingToLeaderboard,
  calculateChatTranslationSubscription,
  computeEqualTeamSplit,
  detectBrowserPreferredLocale,
  scrubSensitiveData,
  type EconomyProfileEntry,
} from '@/lib/portal-ecosystem';
import { ThemeToggleCompact } from '@/components/ThemeProvider';
import { usePiSession } from '@/components/PiSessionProvider';
import type { AppLocale } from '@/lib/types';

interface ChatMessage {
  id: string;
  author: string;
  originalLang: AppLocale;
  originalText: string;
  translatedByTarget: Partial<Record<AppLocale, string>>;
  timestamp: string;
  translationSource: 'gemini-server' | 'seed-bilingual' | 'local-scrubbed';
}

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'm1',
    author: 'Lina (@HorizonLead)',
    originalLang: 'en',
    originalText: 'All 4D Turquoise shield streams look steady on Testnet Horizon ledger.',
    translatedByTarget: {
      ar: 'جميع مسارات الدرع التركوازي رباعية الأبعاد تبدو مستقرة على سجل Testnet Horizon.',
      fr: 'Tous les flux 4D Turquoise semblent stables sur le registre Testnet Horizon.',
      id: 'Semua aliran 4D Turquoise terlihat stabil pada buku besar Testnet Horizon.',
      vi: 'Tất cả các luồng 4D Turquoise đều ổn định trên sổ cái Testnet Horizon.',
    },
    timestamp: '09:14 UTC',
    translationSource: 'seed-bilingual',
  },
  {
    id: 'm2',
    author: 'طارق (@CyberSentinel)',
    originalLang: 'ar',
    originalText: 'تمت مراجعة ثغرات CISA KEV وتوزيع مهام المراقبة بالتساوي على الفريق.',
    translatedByTarget: {
      en: 'CISA KEV vulnerabilities reviewed and monitoring tasks divided equally across the team.',
      fr: 'Les vulnérabilités CISA KEV ont été examinées et les tâches réparties équitablement.',
      id: 'Kerentanan CISA KEV telah ditinjau dan tugas dibagi merata kepada tim.',
      vi: 'Đã rà soát lỗ hổng CISA KEV và chia đều nhiệm vụ giám sát cho cả nhóm.',
    },
    timestamp: '09:22 UTC',
    translationSource: 'seed-bilingual',
  },
];

const INITIAL_LEADERBOARD: EconomyProfileEntry[] = [
  {
    id: 'u1',
    handle: '@NoraArchitect',
    agentTitle: '4D Horizon Telemetry Agent',
    pricePi: '0.02',
    ratingAvg: 4.9,
    ratingCount: 14,
    reputationPoints: 740,
    pfosEarned: 195,
    achievements: ['Top Trusted Creator', '500+ Rep Guardian'],
  },
  {
    id: 'u2',
    handle: '@TariqSentinel',
    agentTitle: 'ZeroDay Link & SLA Auditor',
    pricePi: '0.015',
    ratingAvg: 4.8,
    ratingCount: 11,
    reputationPoints: 620,
    pfosEarned: 158,
    achievements: ['Top Trusted Creator', '500+ Rep Guardian'],
  },
  {
    id: 'u3',
    handle: '@LinaBuilder',
    agentTitle: 'No-Code Scenario Split Contract',
    pricePi: '0.01',
    ratingAvg: 4.65,
    ratingCount: 8,
    reputationPoints: 485,
    pfosEarned: 112,
    achievements: ['Equal Team Pioneer'],
  },
];

const ECOSYSTEM_TOOLS = [
  { name: 'Supabase', roleAr: 'قاعدة بيانات ومصادقة ومخطط private معزول', roleEn: 'Isolated private ledger & auth schema', freeTier: 'Free Open Tier' },
  { name: 'Firecrawl', roleAr: 'استخلاص هيكل الصفحات للماسح الضوئي والروابط', roleEn: 'Structured web extraction for Link Sentinel', freeTier: 'OSS / Free Key' },
  { name: 'Figma', roleAr: 'استيراد واجهات المبدعين في الاستوديو بدون أكواد', roleEn: 'Design tokens & UI specs for Scenario Studio', freeTier: 'Starter Free' },
  { name: 'Floot', roleAr: 'تخطيط تدفقات الوكلاء والعقود بسرعة', roleEn: 'Rapid agent workflow prototyping', freeTier: 'Community Tier' },
  { name: 'Netlify', roleAr: 'استضافة البوابات الساكنة ووظائف الحافة', roleEn: 'Edge preview hosting option', freeTier: 'Starter Free' },
  { name: 'Free MCP', roleAr: 'ربط أدوات الذكاء الاصطناعي المفتوحة محلياً وعبر الشبكة', roleEn: 'Open Model Context Protocol servers', freeTier: '100% Open Source' },
  { name: 'Stellar / Horizon', roleAr: 'قراءة كتل شبكة Pi ورسوم المعاملات لحظياً', roleEn: 'Real-time Pi Testnet ledger & fee reads', freeTier: 'Open Protocol' },
  { name: 'ajaxx-data-scrubber', roleAr: 'تنقيح البيانات الحساسة والمفاتيح تلقائياً قبل أي إرسال', roleEn: 'Automated secret & PII redaction pipeline', freeTier: 'Built-in Local' },
  { name: 'Exa Search', roleAr: 'بحث دلالي للمصادر التقنية والأخبار العالمية', roleEn: 'Semantic web discovery for research', freeTier: 'Free API Tier' },
];

export default function GlobalChatAndCommunityPortal({ locale }: { locale: AppLocale }) {
  const ar = locale === 'ar';
  const { user, signInWithPiBrowser, sdkReady, busy } = usePiSession();
  const activeHandle = user?.username ? `@${user.username}` : '@PioneerTeam';

  // Language preference for instant chat reading (defaults to browser/device language)
  const [readerLang, setReaderLang] = useState<AppLocale>(locale);
  useEffect(() => {
    if (typeof navigator === 'undefined') return;
    const detected = detectBrowserPreferredLocale(navigator.language);
    const id = window.requestAnimationFrame(() => setReaderLang(detected));
    return () => window.cancelAnimationFrame(id);
  }, []);

  // Global Chat State
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [draftText, setDraftText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [chatNotice, setChatNotice] = useState('');

  // Separate Chat Translation Subscription (0.000001 Pi/day, 1..1000 days)
  const [translationDays, setTranslationDays] = useState(30);
  const translationQuote = useMemo(
    () => calculateChatTranslationSubscription(translationDays),
    [translationDays]
  );
  const [translationSubSaved, setTranslationSubSaved] = useState(false);

  // Voice Meeting Room State
  const [inVoiceRoom, setInVoiceRoom] = useState(false);
  const [micMuted, setMicMuted] = useState(false);

  // Equal Team Split State
  const [splitPoolPi, setSplitPoolPi] = useState('0.25');
  const [membersInput, setMembersInput] = useState('Nora, Tariq, Lina, Sami');
  const splitResult = useMemo(
    () => computeEqualTeamSplit(splitPoolPi, membersInput.split(',')),
    [splitPoolPi, membersInput]
  );

  // Leaderboard & Rating State
  const [leaderboard, setLeaderboard] = useState<EconomyProfileEntry[]>(INITIAL_LEADERBOARD);

  // ajaxx-data-scrubber Interactive State
  const [rawScrubInput, setRawScrubInput] = useState(
    'Log: reporter@foresight.io sent 192.168.10.22 token AIzaSyDemo1234567890abcdefg'
  );
  const scrubOutput = useMemo(() => scrubSensitiveData(rawScrubInput), [rawScrubInput]);

  // Tab navigation inside Community Portal
  const [activeTab, setActiveTab] = useState<'chat' | 'team' | 'leaderboard' | 'blackpaper' | 'tools'>('chat');

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftText.trim() || isSending) return;
    setIsSending(true);
    setChatNotice('');

    const { scrubbed, redactionsCount } = scrubSensitiveData(draftText.trim());
    let translatedMap: Partial<Record<AppLocale, string>> = {};
    let source: ChatMessage['translationSource'] = 'local-scrubbed';

    try {
      const res = await fetch('/api/chat-translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: scrubbed, targetLocale: readerLang }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        translatedText?: string;
        error?: string;
      };
      if (res.ok && data.ok && data.translatedText) {
        translatedMap = { [readerLang]: data.translatedText };
        source = 'gemini-server';
      } else if (data.error) {
        setChatNotice(data.error);
      }
    } catch {
      setChatNotice(
        ar
          ? 'تم إرسال الرسالة منقّحة محلياً؛ الترجمة السحابية غير متاحة حالياً.'
          : 'Message posted cleanly after local scrubbing; server translation currently unavailable.'
      );
    }

    if (redactionsCount > 0) {
      setChatNotice(
        ar
          ? `قام منقّح البيانات ajaxx-data-scrubber بحجب ${redactionsCount} عناصر حساسة قبل النشر.`
          : `ajaxx-data-scrubber automatically redacted ${redactionsCount} sensitive item(s) before posting.`
      );
    }

    const msg: ChatMessage = {
      id: `m-${Date.now()}`,
      author: ar ? `أنت (${activeHandle})` : `You (${activeHandle})`,
      originalLang: locale,
      originalText: scrubbed,
      translatedByTarget: translatedMap,
      timestamp: new Date().toISOString().slice(11, 16) + ' UTC',
      translationSource: source,
    };
    setMessages((prev) => [...prev, msg]);
    setDraftText('');
    setIsSending(false);
  };

  const handleRetranslateExisting = async (target: AppLocale) => {
    setReaderLang(target);
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-2 dark:border-white/10 dark:bg-white/[0.03]">
        {[
          { id: 'chat', icon: MessageSquare, ar: 'الدردشة المترجمة واشتراك الترجمة', en: 'Auto-Translated Chat & Plan' },
          { id: 'team', icon: Headphones, ar: 'الغرف الصوتية وتقسيم المكافآت بالتساوي', en: 'Voice Rooms & Equal Split' },
          { id: 'leaderboard', icon: Trophy, ar: 'الملف الشخصي والسمعة ولوحة الصدارة', en: 'Profile, Reputation & Leaderboard' },
          { id: 'blackpaper', icon: BookOpen, ar: 'الورقة السوداء والشهرية والإعلانات', en: 'Black Paper, Monthly & Notices' },
          { id: 'tools', icon: PlugZap, ar: 'منقي البيانات وأدوات المصدر المفتوح', en: 'Data Scrubber & Open Tools' },
        ].map(({ id, icon: Icon, ar: labelAr, en: labelEn }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id as typeof activeTab)}
              className={`inline-flex min-h-9 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                active
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/[0.06]'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{ar ? labelAr : labelEn}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Global Auto-Translated Team Chat + Separate 0.000001 Pi/day Translation Plan */}
      {activeTab === 'chat' && (
        <div className="grid gap-5 lg:grid-cols-3">
          {/* Chat Thread */}
          <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-white/[0.03]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-white/10">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {ar ? 'الدردشة العالمية للفرق — ترجمة فورية لكل عضو بلغة جهازه' : 'Global Team Chat — Per-User Language Auto-Translation'}
                </h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {ar
                    ? 'اكتب بأي لغة؛ يقرأ كل عضو الرسالة مترجمة تلقائياً بلغته المختارة مع تنقيح البيانات الحساسة.'
                    : 'Write in any language; each teammate reads translated output in their chosen or device language.'}
                </p>
              </div>
              <div className="flex items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 dark:border-white/15 dark:bg-black/30">
                <Languages className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-300" aria-hidden="true" />
                <label htmlFor="chat-reader-lang" className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  {ar ? 'لغة القراءة:' : 'Read as:'}
                </label>
                <select
                  id="chat-reader-lang"
                  value={readerLang}
                  onChange={(e) => void handleRetranslateExisting(e.target.value as AppLocale)}
                  className="bg-transparent text-xs font-bold text-slate-900 dark:text-white focus:outline-none"
                >
                  {(Object.keys(CHAT_LANGUAGE_LABELS) as AppLocale[]).map((code) => (
                    <option key={code} value={code} className="bg-white text-slate-900 dark:bg-[#0B0F1E] dark:text-white">
                      {CHAT_LANGUAGE_LABELS[code]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {chatNotice && (
              <div role="status" className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
                {chatNotice}
              </div>
            )}

            <div className="mt-4 max-h-[340px] space-y-3 overflow-y-auto pr-1">
              {messages.map((msg) => {
                const translated = msg.translatedByTarget[readerLang];
                const displayBody =
                  readerLang === msg.originalLang
                    ? msg.originalText
                    : translated || msg.originalText;

                return (
                  <article
                    key={msg.id}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-white/10 dark:bg-black/25"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="font-bold text-slate-800 dark:text-indigo-200">{msg.author}</span>
                      <span className="font-latin-math tabular-nums">
                        {msg.originalLang.toUpperCase()} → {readerLang.toUpperCase()} · {msg.timestamp}
                      </span>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-slate-900 dark:text-white">
                      {displayBody}
                    </p>
                    {readerLang !== msg.originalLang && translated && (
                      <p className="mt-2 border-t border-slate-200 pt-1.5 text-[11px] text-slate-500 dark:border-white/10 dark:text-slate-400">
                        {ar ? 'النص الأصلي:' : 'Original:'} {msg.originalText}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>

            <form onSubmit={handleSendMessage} className="mt-4 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                placeholder={ar ? 'اكتب رسالة للفريق (تُنقّح وتُترجم تلقائياً)...' : 'Write a team message (auto-scrubbed & translated)...'}
                className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 dark:border-white/15 dark:bg-[#0B0F1E] dark:text-white"
              />
              <button
                type="submit"
                disabled={isSending || !draftText.trim()}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-xs font-bold text-white transition hover:bg-indigo-500 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isSending ? (ar ? 'جارٍ الترجمة...' : 'Translating...') : ar ? 'إرسال وترجمة' : 'Send & Translate'}</span>
              </button>
            </form>
          </div>

          {/* Isolated Chat Translation Micro-Subscription (0.000001 Pi/day, 1-1000 days) */}
          <div className="rounded-2xl border border-indigo-500/25 bg-white p-5 dark:border-indigo-400/25 dark:bg-indigo-950/20">
            <div className="flex items-center gap-2">
              <Coins className="h-4 w-4 text-indigo-600 dark:text-indigo-300" aria-hidden="true" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {ar ? 'اشتراك ترجمة الدردشة المستقل' : 'Separate Chat Translation Plan'}
              </h3>
            </div>
            <p className="mt-2 text-xs leading-6 text-slate-600 dark:text-slate-300">
              {ar
                ? 'باقة مستقلة تماماً عن اشتراك الصفحة الرئيسية لتحفيز ترجمة الدردشة الجماعية: '
                : 'Completely separate from main observatory subscriptions:'}
              <strong className="font-latin-math text-indigo-700 dark:text-indigo-200"> 0.000001 Pi / {ar ? 'يوم' : 'day'}</strong>.
            </p>

            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="chat-sub-days" className="font-semibold text-slate-700 dark:text-slate-200">
                  {ar ? 'اختر عدد الأيام (1 إلى 1000 يوم)' : 'Duration (1 to 1000 days)'}
                </label>
                <span className="font-latin-math font-bold text-indigo-700 dark:text-indigo-200 tabular-nums">
                  {translationQuote.days} {ar ? 'يوم' : 'days'}
                </span>
              </div>

              <input
                id="chat-sub-days"
                type="range"
                min={1}
                max={1000}
                value={translationDays}
                onChange={(e) => {
                  setTranslationDays(Number(e.target.value));
                  setTranslationSubSaved(false);
                }}
                className="w-full accent-indigo-500"
              />

              <input
                type="number"
                min={1}
                max={1000}
                value={translationDays}
                onChange={(e) => {
                  setTranslationDays(Number(e.target.value));
                  setTranslationSubSaved(false);
                }}
                aria-label={ar ? 'عدد أيام اشتراك الترجمة' : 'Translation subscription days input'}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-latin-math text-xs text-slate-900 dark:border-white/15 dark:bg-black/30 dark:text-white"
              />

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs tabular-nums dark:border-white/10 dark:bg-black/30">
                <div className="flex justify-between text-slate-600 dark:text-slate-300">
                  <span>{ar ? 'التكلفة الإجمالية' : 'Total Cost'}</span>
                  <strong className="font-latin-math text-slate-900 dark:text-white">{translationQuote.totalPi} Pi</strong>
                </div>
                <div className="mt-1 flex justify-between text-slate-500 dark:text-slate-400">
                  <span>{ar ? 'المكافئ الدقيق (Stroops)' : 'Exact Integer Stroops'}</span>
                  <span className="font-latin-math">{translationQuote.totalStroops} stroops</span>
                </div>
                <p className="mt-2 border-t border-slate-200 pt-2 text-[11px] text-emerald-700 dark:border-white/10 dark:text-emerald-300">
                  {ar
                    ? 'معزول بالكامل: لا يغيّر أي اشتراك حالي أو نية دفع رئيسية، ويُفعّل عبر تجميع قسائم الاختبار.'
                    : 'Isolated micro-ledger: leaves existing subscriptions untouched; batched safely under 0.01 Pi minimum.'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setTranslationSubSaved(true)}
                className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white transition hover:bg-indigo-500"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>{ar ? 'حفظ معاينة اشتراك ترجمة الدردشة' : 'Save Isolated Translation Preview'}</span>
              </button>

              {translationSubSaved && (
                <p role="status" className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                  {ar
                    ? `تم تسجيل معاينة باقة الترجمة (${translationQuote.days} يوم = ${translationQuote.totalPi} Pi) بشكل منفصل.`
                    : `Saved isolated chat translation preview (${translationQuote.days}d = ${translationQuote.totalPi} Pi).`}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Voice Meeting Rooms & Equal Team Task/Reward Splitter */}
      {activeTab === 'team' && (
        <div className="grid gap-5 lg:grid-cols-2">
          {/* Voice Meeting Room */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-white/[0.03]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Headphones className="h-4 w-4 text-cyan-600 dark:text-cyan-300" aria-hidden="true" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {ar ? 'غرفة الاجتماعات الصوتية المترجمة للفرق' : 'Cross-Language Team Voice Meeting Room'}
                </h3>
              </div>
              <span className={`text-[11px] font-bold ${inVoiceRoom ? 'text-emerald-600 dark:text-emerald-300' : 'text-slate-500'}`}>
                {inVoiceRoom ? (ar ? 'متصل الآن' : 'Live Session') : (ar ? 'جاهز للانضمام' : 'Standby')}
              </span>
            </div>
            <p className="mt-2 text-xs leading-6 text-slate-600 dark:text-slate-300">
              {ar
                ? 'اجتماعات صوتية لتنسيق الأعمال وتوزيع المهام مع نص مترجم فوري يظهر لكل عضو بلغته.'
                : 'Coordinate deliverables across languages with live captioned summaries in each member’s language.'}
            </p>

            <div className="mt-4 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-white/10 dark:bg-black/25">
              <p className="font-semibold text-slate-800 dark:text-slate-200">
                {ar ? 'الأعضاء في الغرفة (حصص متساوية 25%):' : 'Active Room Members (Equal 25% Quotas):'}
              </p>
              <div className="flex flex-wrap gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                <span>@NoraArchitect · EN</span>
                <span>·</span>
                <span>@TariqSentinel · AR</span>
                <span>·</span>
                <span>@LinaBuilder · FR</span>
                <span>·</span>
                <span>@SamiNode · ID</span>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setInVoiceRoom((v) => !v)}
                className={`inline-flex min-h-10 items-center gap-2 rounded-xl px-4 text-xs font-bold text-white transition ${
                  inVoiceRoom ? 'bg-rose-600 hover:bg-rose-500' : 'bg-cyan-600 hover:bg-cyan-500'
                }`}
              >
                <Users className="h-4 w-4" aria-hidden="true" />
                <span>{inVoiceRoom ? (ar ? 'مغادرة الاجتماع' : 'Leave Voice Room') : (ar ? 'انضمام للاجتماع الصوتي' : 'Join Voice Meeting')}</span>
              </button>

              {inVoiceRoom && (
                <button
                  type="button"
                  onClick={() => setMicMuted((m) => !m)}
                  className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-300 bg-slate-100 px-4 text-xs font-bold text-slate-800 dark:border-white/15 dark:bg-white/10 dark:text-white"
                >
                  {micMuted ? <MicOff className="h-4 w-4 text-rose-500" aria-hidden="true" /> : <Mic className="h-4 w-4 text-emerald-500" aria-hidden="true" />}
                  <span>{micMuted ? (ar ? 'إلغاء كتم المايك' : 'Unmute Mic') : (ar ? 'كتم المايك' : 'Mute Mic')}</span>
                </button>
              )}
            </div>
          </div>

          {/* Equal Team Task & Reward Splitter */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-white/[0.03]">
            <div className="flex items-center gap-2">
              <Coins className="h-4 w-4 text-emerald-600 dark:text-emerald-300" aria-hidden="true" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {ar ? 'توزيع الأعمال والمكافآت بالتساوي بين أعضاء الفريق' : 'Equal Team Task & Reward Splitter'}
              </h3>
            </div>
            <p className="mt-2 text-xs leading-6 text-slate-600 dark:text-slate-300">
              {ar
                ? 'تقسيم دقيق بوحدة stroops الصحيحة لضمان العدالة التامة وتكافؤ الحصص والمهام.'
                : 'Precision integer-stroop division guaranteeing equal tasks and exact payout balance across all teammates.'}
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="split-pool-pi" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {ar ? 'إجمالي مكافأة الفريق (Pi)' : 'Total Team Pool (Pi)'}
                </label>
                <input
                  id="split-pool-pi"
                  type="text"
                  value={splitPoolPi}
                  onChange={(e) => setSplitPoolPi(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-latin-math text-xs text-slate-900 dark:border-white/15 dark:bg-[#0B0F1E] dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="split-members" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {ar ? 'أعضاء الفريق (مفصولين بفاصلة)' : 'Team Members (comma separated)'}
                </label>
                <input
                  id="split-members"
                  type="text"
                  value={membersInput}
                  onChange={(e) => setMembersInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-[#0B0F1E] dark:text-white"
                />
              </div>
            </div>

            <div className="mt-4 space-y-2">
              {splitResult.shares.map((share) => (
                <div
                  key={share.member}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs tabular-nums dark:border-white/10 dark:bg-black/25"
                >
                  <span className="font-bold text-slate-800 dark:text-white">
                    {share.member} ({share.taskQuotaPercent}%)
                  </span>
                  <span className="font-latin-math text-emerald-700 dark:text-emerald-300">
                    {share.sharePi} Pi · {share.shareStroops} stroops
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: User Profile, Theme Switcher, Reputation & Weekly Leaderboard */}
      {activeTab === 'leaderboard' && (
        <div className="grid gap-5 lg:grid-cols-3">
          {/* Profile & Theme */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-white/[0.03]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-violet-600 dark:text-violet-300" aria-hidden="true" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {ar ? 'الملف الشخصي والمظهر والإنجازات' : 'Profile, Theme & Achievements'}
                </h3>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-white/10 dark:bg-black/25">
              <div className="flex items-center justify-between gap-2">
                <p className="font-bold text-slate-900 dark:text-white">{activeHandle} · Foresight Contributor</p>
                {!user && (
                  <button
                    type="button"
                    onClick={() => void signInWithPiBrowser()}
                    disabled={!sdkReady || busy}
                    className="rounded-md bg-violet-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-violet-500 disabled:opacity-50"
                  >
                    {ar ? 'دخول Pi' : 'Pi Login'}
                  </button>
                )}
              </div>
              <p className="mt-1 text-slate-600 dark:text-slate-300">
                {ar ? 'نقاط السمعة: 540 · الرصيد التحفيزي: 140 PFOs' : 'Reputation: 540 pts · Incentive Score: 140 PFOs'}
              </p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 dark:border-white/10">
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {ar ? 'اختيار المظهر:' : 'App Theme:'}
                </span>
                <ThemeToggleCompact locale={locale} />
              </div>
            </div>

            <div className="mt-4 space-y-2 text-xs">
              <p className="font-bold text-slate-800 dark:text-slate-200">
                {ar ? 'شارات الإنجاز المفتوحة:' : 'Unlocked Achievements:'}
              </p>
              <div className="flex flex-wrap gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 font-semibold text-amber-800 dark:text-amber-200">
                  <Award className="h-3 w-3" aria-hidden="true" /> 500+ Rep Guardian
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg border border-teal-500/30 bg-teal-500/10 px-2.5 py-1 font-semibold text-teal-800 dark:text-teal-200">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Equal Team Split
                </span>
              </div>
            </div>
          </div>

          {/* Interactive Weekly Leaderboard */}
          <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-white/[0.03]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-white/10">
              <div className="flex items-center gap-2">
                <Trophy className="h-4 w-4 text-amber-500" aria-hidden="true" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {ar ? 'لوحة الصدارة الأسبوعية ومكافآت PFOs (تتحدث بتقييمات الوكلاء)' : 'Weekly Leaderboard & PFOs Rewards (Live Rating Updates)'}
                </h3>
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {ar ? 'قيّم أي وكيل لرفع سمعة منشئه' : 'Rate an agent to boost creator reputation'}
              </span>
            </div>

            <div className="mt-4 space-y-3">
              {leaderboard.map((row, idx) => (
                <div
                  key={row.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-white/10 dark:bg-black/25"
                >
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">
                      #{idx + 1} · {row.handle} — {row.agentTitle}
                    </p>
                    <p className="mt-1 font-latin-math text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      Rep {row.reputationPoints} · {row.pfosEarned} PFOs · ★ {row.ratingAvg} ({row.ratingCount}) · {row.pricePi} Pi
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    {[4, 5].map((stars) => (
                      <button
                        key={stars}
                        type="button"
                        onClick={() =>
                          setLeaderboard((prev) => applyAgentRatingToLeaderboard(prev, row.id, stars))
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-bold text-amber-800 hover:bg-amber-500/20 dark:text-amber-200"
                      >
                        <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                        <span>+{stars}★</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Announcements + Black Paper + Monthly Paper + Privacy/Terms */}
      {activeTab === 'blackpaper' && (
        <div className="grid gap-5 lg:grid-cols-2">
          {/* Black Paper + Monthly Transparency Sheet */}
          <article className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-white/[0.03]">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-indigo-600 dark:text-indigo-300" aria-hidden="true" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {ar ? 'الورقة السوداء (Black Paper) والورقة الشهرية للمشروع' : 'Project Black Paper & Monthly Architecture Sheet'}
              </h3>
            </div>
            <div className="mt-3 space-y-3 text-xs leading-7 text-slate-700 dark:text-slate-300">
              <p>
                <strong>{ar ? '1. ميثاق المستخدم والوكيل والمساعد:' : '1. User, Agent & Assistant Charter:'}</strong>{' '}
                {ar
                  ? 'يمتلك المبدع كامل حقوق أفكاره وشيفرته الخاصة داخل البوابات المعزولة. لا يُسمح لأي وكيل أو مساعد بتمرير بيانات حساسة أو مفاتيح محافظ أو تغيير دفاتر الدفع والاشتراكات القائمة.'
                  : 'Creators retain full IP custody of private workflows. Agents and assistants cannot exfiltrate keys or alter active payment/subscription ledgers.'}
              </p>
              <p>
                <strong>{ar ? '2. نموذج PFO / PFOs مقابل عملة Pi:' : '2. Dual Accounting (Pi vs PFO / PFOs):'}</strong>{' '}
                {ar
                  ? 'تُنفّذ جميع التسويات والتحويلات المعتمدة بعملة Pi وفق معايير Pi Network Testnet وحدها الأدنى (0.01 Pi على السلسلة)، بينما تمثل PFO و PFOs مؤشرات سمعة وإنجازات وترتيب داخلي للمجتمع دون تداخل مع الدفع القانوني.'
                  : 'Authorized commercial settlements transact in Pi under Pi Network Testnet minimums (0.01 Pi on-chain). PFO / PFOs track reputation, achievements & weekly rewards separately.'}
              </p>
              <p>
                <strong>{ar ? '3. التقرير الشهري الدوري (Monthly Sheet):' : '3. Monthly Project Sheet:'}</strong>{' '}
                {ar
                  ? 'إصدار شهري يوثق فصْل البوابات التسع، توافق التحديثات مع سياسات Pi، ساعات التوقف الصفرية، ونتائج التدقيق الأمني المفتوحة.'
                  : 'Monthly audit summarizing 9-portal separation, Pi policy compliance, uptime & open-source security check results.'}
              </p>
            </div>

            <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-200 pt-4 text-xs dark:border-white/10">
              <Link
                href="/privacy"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-100 px-3 py-1.5 font-semibold text-slate-800 hover:border-indigo-500 dark:border-white/15 dark:bg-white/5 dark:text-indigo-200"
              >
                <span>{ar ? 'سياسة الخصوصية المحدثة' : 'Updated Privacy Policy'}</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link
                href="/terms"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-100 px-3 py-1.5 font-semibold text-slate-800 hover:border-indigo-500 dark:border-white/15 dark:bg-white/5 dark:text-indigo-200"
              >
                <span>{ar ? 'الشروط والأحكام المحدثة' : 'Updated Terms & Rules'}</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </article>

          {/* Announcements Board */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-white/[0.03]">
            <div className="flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-amber-500" aria-hidden="true" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {ar ? 'لوحة الإعلانات والتحديثات الرسمية' : 'Community Announcements Board'}
              </h3>
            </div>
            <div className="mt-4 space-y-3 text-xs">
              {[
                {
                  tag: 'TESTNET ISOLATION',
                  arTitle: 'تفعيل البوابات التسع المستقلة دون المساس بعقود الدفع',
                  enTitle: 'All 9 specialist portals activated with intact payment & subscription guards',
                  date: 'v1.0.3',
                },
                {
                  tag: '4D HOLOGRAM',
                  arTitle: 'إطلاق مرصد Pi العصبي 4D بأربعة مسارات ألوان وسرعة السوق اللحظية',
                  enTitle: 'Pi Neural 4D Hologram launched with 4 live color-coded transaction channels',
                  date: 'Active',
                },
                {
                  tag: 'TRANSLATION TIER',
                  arTitle: 'اشتراك ترجمة الدردشة المستقل: 0.000001 Pi/يوم من 1 حتى 1000 يوم',
                  enTitle: 'Separate chat translation plan enabled at 0.000001 Pi/day (1–1000 days)',
                  date: 'Active',
                },
              ].map((item) => (
                <div
                  key={item.tag}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-white/10 dark:bg-black/25"
                >
                  <div className="flex items-center justify-between text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                    <span className="font-latin-math">{item.tag}</span>
                    <span className="font-latin-math">{item.date}</span>
                  </div>
                  <p className="mt-1.5 font-semibold text-slate-900 dark:text-white">
                    {ar ? item.arTitle : item.enTitle}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: ajaxx-data-scrubber & Open-Source / Free Integrations Hub */}
      {activeTab === 'tools' && (
        <div className="grid gap-5 lg:grid-cols-2">
          {/* Interactive ajaxx-data-scrubber */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-white/[0.03]">
            <div className="flex items-center gap-2">
              <Eraser className="h-4 w-4 text-rose-500" aria-hidden="true" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {ar ? 'منقّح البيانات الحساسة (ajaxx-data-scrubber)' : 'Sensitive Data Scrubber (ajaxx-data-scrubber)'}
              </h3>
            </div>
            <p className="mt-2 text-xs leading-6 text-slate-600 dark:text-slate-300">
              {ar
                ? 'ينقّح محلياً مفاتيح API، البريد، الهواتف، عناوين IP وبذور المحافظ قبل تخزين أو إرسال أي نص للذكاء الاصطناعي.'
                : 'Client-side redaction removing API keys, emails, phones, IPv4 addresses & wallet seeds before external transmission.'}
            </p>

            <textarea
              rows={3}
              value={rawScrubInput}
              onChange={(e) => setRawScrubInput(e.target.value)}
              aria-label={ar ? 'نص لإجراء تنقيح البيانات' : 'Text input for data scrubber'}
              className="mt-3 w-full rounded-xl border border-slate-300 bg-slate-50 p-3 font-latin-math text-xs text-slate-900 dark:border-white/15 dark:bg-[#0B0F1E] dark:text-white"
            />

            <div className="mt-3 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3 text-xs">
              <div className="flex items-center justify-between font-bold text-emerald-800 dark:text-emerald-200">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                  {ar ? 'المخرج المنقّح:' : 'Scrubbed Output:'}
                </span>
                <span className="font-latin-math">{scrubOutput.redactionsCount} redactions</span>
              </div>
              <p dir="ltr" className="mt-2 break-all font-latin-math text-[11px] text-slate-900 dark:text-white">
                {scrubOutput.scrubbed}
              </p>
            </div>
          </div>

          {/* Open-Source & Free-Tier Ecosystem Connectors */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-white/[0.03]">
            <div className="flex items-center gap-2">
              <PlugZap className="h-4 w-4 text-teal-600 dark:text-teal-300" aria-hidden="true" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {ar ? 'منظومة الأدوات المجانية ومفتوحة المصدر المدمجة' : 'Integrated Free-Tier & Open-Source Stack'}
              </h3>
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {ECOSYSTEM_TOOLS.map((tool) => (
                <div
                  key={tool.name}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-white/10 dark:bg-black/25"
                >
                  <div className="flex items-center justify-between gap-2">
                    <strong className="font-latin-math text-slate-900 dark:text-white">{tool.name}</strong>
                    <span className="font-latin-math text-[10px] font-bold text-teal-700 dark:text-teal-300">{tool.freeTier}</span>
                  </div>
                  <p className="mt-1 text-[11px] leading-5 text-slate-600 dark:text-slate-300">
                    {ar ? tool.roleAr : tool.roleEn}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
