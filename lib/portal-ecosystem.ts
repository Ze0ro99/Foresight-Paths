import type { AppLocale } from './types';

export type PortalId =
  | 'pfo-wallet'
  | 'foresight-intelligence'
  | 'foresight-link-sentinel'
  | 'foresight-scenario-studio'
  | 'pi-neural-4d-observatory'
  | 'pfo-agent-economy'
  | 'foresight-cyber-defense'
  | 'hermes-hosting'
  | 'foresight-community';

export interface PortalSpec {
  id: PortalId;
  repository: string;
  testnetDeploymentUrl: string | null;
  deploymentStatus: 'testnet-wallet-deployment-ready' | 'not-provisioned';
  nameAr: string;
  nameEn: string;
  taglineAr: string;
  taglineEn: string;
  networkScopeAr: string;
  networkScopeEn: string;
  iconKey:
    | 'wallet'
    | 'globe'
    | 'scan'
    | 'sparkles'
    | 'orbit'
    | 'store'
    | 'shield'
    | 'server'
    | 'users';
  accentHex: string;
  authorities: { ar: string; en: string }[];
  openSourceTools: string[];
}

export const PORTAL_SPECS: PortalSpec[] = [
  {
    id: 'pfo-wallet',
    repository: 'Ze0ro99/PFO-wallet',
    testnetDeploymentUrl:
      'https://pfo-wallet-testnet-portal-h1s4kuzi5-ze0ro99s-projects.vercel.app',
    deploymentStatus: 'testnet-wallet-deployment-ready',
    nameAr: 'محفظة PFO والشبكة',
    nameEn: 'PFO Wallet & Network',
    taglineAr: 'محفظة مستقلة ومراقبة أرصدة الشبكة مع حماية كاملة لدفتر المدفوعات.',
    taglineEn:
      'Dedicated wallet portal tracking Pi Testnet status with immutable payment ledger boundaries.',
    networkScopeAr: 'متصلة بشبكة Pi Testnet · فصل تام عن عقود السوق والحوكمة',
    networkScopeEn: 'Pi Testnet Connected · Strict boundary from marketplace & governance writes',
    iconKey: 'wallet',
    accentHex: '#38BDF8',
    authorities: [
      { ar: 'قراءة أرصدة Testnet والرسوم اللحظية عبر Horizon', en: 'Read Testnet balances & Horizon live fees' },
      { ar: 'فصل تام لمدفوعات Pi والاشتراكات الحالية دون المساس بها', en: 'Strict isolation preserving existing Pi payment & subscription ledgers' },
      { ar: 'متابعة أرصدة PFO و PFOs الداخلية للمكافآت', en: 'Track internal PFO / PFOs incentive balances' },
    ],
    openSourceTools: ['Stellar SDK', 'Pi Browser SDK', 'Horizon Read-Only API'],
  },
  {
    id: 'foresight-intelligence',
    repository: 'Ze0ro99/Foresight-intelligence',
    testnetDeploymentUrl: null,
    deploymentStatus: 'not-provisioned',
    nameAr: 'الاستخبارات الاستشرافية والخريطة',
    nameEn: 'Foresight Intelligence & Map',
    taglineAr: 'خريطة تفاعلية بالسحب والتكبير، عقل أوبسايدن المعرفي، ومؤشرات الأسواق العالمية.',
    taglineEn: 'Interactive pan/zoom intelligence map, Obsidian mind graph, and global market telemetry.',
    networkScopeAr: 'بوابة تفاعلية مباشرة · رصد عالمي وعقل أوبسايدن المعرفي',
    networkScopeEn: 'Live Interactive Gateway · Global telemetry & Obsidian Mind Graph',
    iconKey: 'globe',
    accentHex: '#22D3EE',
    authorities: [
      { ar: 'تكبير وتحريك الخريطة العالمية باللمس والفأرة + شبكة أوبسايدن', en: 'Interactive world map pan & zoom + Obsidian knowledge network' },
      { ar: 'دمج إشارات USGS و NASA EONET و GDELT و CISA KEV', en: 'Correlate USGS, NASA EONET, GDELT & CISA KEV signals' },
      { ar: 'مؤشرات الأسواق والذهب والنفط والعملات الرقمية', en: 'Market, commodities & crypto regime analytics' },
    ],
    openSourceTools: ['Obsidian Mind Graph', 'Free MCP Connectors', 'Stellar Horizon'],
  },
  {
    id: 'foresight-link-sentinel',
    repository: 'Ze0ro99/Foresight-link-sentinel',
    testnetDeploymentUrl: null,
    deploymentStatus: 'not-provisioned',
    nameAr: 'الماسح الضوئي وحارس الروابط',
    nameEn: 'Link Sentinel & App Scanner',
    taglineAr: 'فحص روابط التطبيقات وإصدار تعليمات التوقيت واقتراح وكلاء وعقود ذكية ووكلاء تنفيذ.',
    taglineEn:
      'App URL explorer giving timing/SLA directives plus AI agent, smart contract & execution agent plans.',
    networkScopeAr: 'بوابة فحص مباشرة · حماية SSRF والتحقق عبر HTTPS فقط',
    networkScopeEn: 'Live Security Gateway · SSRF-guarded HTTPS inspection only',
    iconKey: 'scan',
    accentHex: '#A78BFA',
    authorities: [
      { ar: 'تحليل الترويسات الأمنية وأداء الاستجابة للروابط العامة', en: 'Analyze security headers & response latency of public app URLs' },
      { ar: 'توليد تعليمات تحديد الوقت وجدولة الفحص الدوري', en: 'Generate timing windows & automated inspection cadence' },
      { ar: 'ترشيح وكلاء ذكاء اصطناعي وعقود ذكية ووكلاء تنفيذ جاهزين', en: 'Recommend paired AI agents, smart contracts & execution agents' },
    ],
    openSourceTools: ['Firecrawl', 'Free MCP Security Scanners', 'Safe URL Inspector'],
  },
  {
    id: 'foresight-scenario-studio',
    repository: 'Ze0ro99/Foresight-scenario-studio',
    testnetDeploymentUrl: null,
    deploymentStatus: 'not-provisioned',
    nameAr: 'استوديو الأفكار والسيناريوهات',
    nameEn: 'Scenario & No-Code Studio',
    taglineAr: 'كتابة الأفكار وربطها بعقل أوبسايدن والأحداث العالمية وإنتاج وكلاء وعقود ذكية بدون أكواد.',
    taglineEn:
      'Author scenarios linked to Obsidian Mind & global events with realized/unrealized probability splits.',
    networkScopeAr: 'استوديو إنتاج مباشر · بناء الوكلاء والعقود بدون أكواد للتأجير والبيع',
    networkScopeEn: 'Live Creator Studio · No-code agent & contract builder for rent & sale',
    iconKey: 'sparkles',
    accentHex: '#F472B6',
    authorities: [
      { ar: 'تقدير نسبة الأحداث المتحققة مقابل غير المتحققة بدقة منهجية', en: 'Compute realized vs. unrealized scenario probabilities' },
      { ar: 'ربط السيناريوهات بمقاييس المؤشرات العالمية وحلول الوكلاء', en: 'Connect ideas with world indicators and mitigation agents' },
      { ar: 'بناء ونشر وتأجير الوكلاء والعقود الذكية بدون كتابة أكواد', en: 'Build, sell & rent AI agents and smart contracts without code' },
    ],
    openSourceTools: ['Obsidian Mind Graph', 'Supabase Workflows', 'No-Code Blueprints'],
  },
  {
    id: 'pi-neural-4d-observatory',
    repository: 'Ze0ro99/Pi-neural-4d-observatory',
    testnetDeploymentUrl: null,
    deploymentStatus: 'not-provisioned',
    nameAr: 'مرصد Pi العصبي 4D والهولوجرام',
    nameEn: 'Pi Neural 4D Hologram',
    taglineAr: 'هولوجرام تفاعلي 4D لسرعة السوق وشبكة Pi وخطوط المعاملات الحية وتحليل الجودة والعقود.',
    taglineEn:
      'Interactive 4D Pi Network Hologram & Market Velocity gauge with live color-coded transaction streams.',
    networkScopeAr: 'هولوجرام تفاعلي لحظي · مرتبط بنبض Horizon Testnet',
    networkScopeEn: 'Real-time 4D Hologram · Synced to Pi Testnet Horizon intervals',
    iconKey: 'orbit',
    accentHex: '#2DD4BF',
    authorities: [
      { ar: 'خطوط تركوازية: Pi المستلمة وحماية المعاملات الموثقة', en: 'Turquoise lines: Received Pi & shielded protection flows' },
      { ar: 'خطوط أرجوانية: Pi المعدّنة وتوزيعات الفريق الأساسي في P2P', en: 'Purple lines: Mined Pi & Pi Core Team distributions in P2P flows' },
      { ar: 'خطوط خضراء خطية: المحافظ المهاجرة والمقيدة والمرصودة + خطوط سرعة السوق متعددة الألوان', en: 'Green linear lines: Migrated/restricted/monitored wallets + multi-color Market Velocity strands' },
    ],
    openSourceTools: ['Three.js WebGL Engine', 'Pi Horizon Telemetry', '4D Temporal Slicer'],
  },
  {
    id: 'pfo-agent-economy',
    repository: 'Ze0ro99/PFO-agent-economy',
    testnetDeploymentUrl: null,
    deploymentStatus: 'not-provisioned',
    nameAr: 'اقتصاد وكلاء PFO والترتيب',
    nameEn: 'PFO Agent Economy',
    taglineAr: 'متجر تأجير وبيع الوكلاء والعقود وتقييمات المستخدمين والسمعة ولوحة الصدارة الأسبوعية.',
    taglineEn:
      'Commercial agent & contract catalogue with user ratings, profile reputation points & weekly PFOs leaderboard.',
    networkScopeAr: 'اقتصاد Pi و PFO / PFOs · حماية كاملة لحقوق المبدعين',
    networkScopeEn: 'Pi + internal PFO/PFOs incentive ledger · Creator IP protection active',
    iconKey: 'store',
    accentHex: '#FBBF24',
    authorities: [
      { ar: 'عرض وتأجير الوكلاء والعقود الذكية مع حجز حقوق المبدعين', en: 'List, sell & rent AI agents and contracts with creator attribution' },
      { ar: 'تقييم الوكلاء والعقود لرفع نقاط السمعة والإنجازات', en: 'Rate agents & contracts to earn reputation & achievement badges' },
      { ar: 'لوحة صدارة أسبوعية ومكافآت PFOs وفق القواعد المعتمدة', en: 'Weekly leaderboard & rule-based PFOs milestone incentives' },
    ],
    openSourceTools: ['Stroops Precision Math', 'Reputation Ledger', 'Creator Licensing'],
  },
  {
    id: 'foresight-cyber-defense',
    repository: 'Ze0ro99/Foresight-cyber-defense',
    testnetDeploymentUrl: null,
    deploymentStatus: 'not-provisioned',
    nameAr: 'الدفاع السيبراني وحماية الملكية',
    nameEn: 'Foresight Cyber Defense',
    taglineAr: 'حماية الملكية الفكرية، عقود ذكية جاهزة للشركات والمطورين، وجسر لشركات الوكلاء المبتكرة.',
    taglineEn:
      'IP protection guardrails, enterprise-ready smart contracts & onboarding bridge for AI agent companies.',
    networkScopeAr: 'درع مؤسسي متكامل · حماية الأكواد والمدفوعات والاشتراكات',
    networkScopeEn: 'Enterprise Defense Shield · Protects IP, payments & subscriptions',
    iconKey: 'shield',
    accentHex: '#F43F5E',
    authorities: [
      { ar: 'حماية حقوق الملكية الفكرية ومنع تسريب منطق الوكلاء الخاص', en: 'Protect intellectual property & keep proprietary agent code sealed' },
      { ar: 'عقود ذكية جاهزة للتشغيل والتأجير للمطورين والشركات', en: 'Ready-to-deploy & rentable enterprise smart contract templates' },
      { ar: 'ربط شركات الذكاء الاصطناعي والوكلاء المبتكرة دون تعطيل أي عقد قائم', en: 'Bridge innovative AI agent partners while keeping active contracts immutable' },
    ],
    openSourceTools: ['CISA KEV Live Feed', 'Soroban Guardrails', 'IP Vault Contracts'],
  },
  {
    id: 'hermes-hosting',
    repository: 'Ze0ro99/Hermes-hosting',
    testnetDeploymentUrl: null,
    deploymentStatus: 'not-provisioned',
    nameAr: 'استضافة Hermes الوطنية والمحلية',
    nameEn: 'Hermes Local Self-Hosting',
    taglineAr: 'استضافة التطبيق وأي وكيل تريده على جهازك المحلي باستخدام أدوات مجانية ومفتوحة المصدر.',
    taglineEn:
      'Host Foresight Paths or any agent on your personal machine using free open-source MCP & Stellar tooling.',
    networkScopeAr: 'تشغيل محلي سيادي 100% · دون الاعتماد على خوادم مدفوعة',
    networkScopeEn: '100% sovereign local hosting · Zero forced cloud lock-in',
    iconKey: 'server',
    accentHex: '#34D399',
    authorities: [
      { ar: 'ملف Docker Compose وبيئة Node جاهزة للتشغيل المحلي الفوري', en: 'Ready-to-run Docker Compose & local Node.js deployment manifests' },
      { ar: 'ربط خوادم MCP المجانية و Stellar CLI وأدوات مفتوحة المصدر', en: 'Pre-wired Free MCP servers, Stellar CLI & open-source adapters' },
      { ar: 'تشغيل أي وكيل مخصص على جهاز المستخدم مع حماية مفاتيحك محلياً', en: 'Run custom agents directly on your hardware with local key custody' },
    ],
    openSourceTools: ['Docker Compose', 'Node.js 20+', 'Free MCP Runtime', 'Stellar CLI'],
  },
  {
    id: 'foresight-community',
    repository: 'Ze0ro99/Foresight-community',
    testnetDeploymentUrl: null,
    deploymentStatus: 'not-provisioned',
    nameAr: 'المجتمع والدردشة العالمية والحوكمة',
    nameEn: 'Community, Global Chat & Docs',
    taglineAr: 'دردشة جماعية مترجمة تلقائياً لكل مستخدم، اشتراك ترجمة مستقل، غرف صوتية، إعلانات، والورقة السوداء.',
    taglineEn:
      'Auto-translated global team chat, isolated 0.000001 Pi/day translation tier, voice rooms, Black Paper & tools.',
    networkScopeAr: 'مجتمع عالمي مترجم · اشتراك ترجمة منفصل وتنقيح آمن للبيانات',
    networkScopeEn: 'Auto-Translated Community · Isolated chat tier & built-in data scrubber',
    iconKey: 'users',
    accentHex: '#818CF8',
    authorities: [
      { ar: 'دردشة فورية تترجم تلقائياً حسب لغة كل عضو + غرف اجتماعات صوتية وتقسيم المهام والمكافآت بالتساوي', en: 'Auto-translated team chat + voice rooms & equal task/reward split' },
      { ar: 'اشتراك ترجمة الدردشة المستقل: 0.000001 Pi/يوم من 1 إلى 1000 يوم', en: 'Separate chat translation plan: 0.000001 Pi/day (1 to 1000 days)' },
      { ar: 'لوحة إعلانات، الملف الشخصي، السمعة، الورقة السوداء، الشهرية، ومنقي البيانات ajaxx-data-scrubber', en: 'Announcements, profile, Black Paper, Monthly sheet & ajaxx-data-scrubber' },
    ],
    openSourceTools: [
      'Supabase',
      'Firecrawl',
      'Figma',
      'Floot',
      'Netlify',
      'Vercel',
      'Free MCP',
      'ajaxx-data-scrubber',
    ],
  },
];

export function getPortalSpec(id: string): PortalSpec | undefined {
  return PORTAL_SPECS.find((p) => p.id === id);
}

// ============================================================================
// 1. Isolated Chat Translation Subscription (0.000001 Pi/day, 1 to 1000 days)
// ============================================================================

const STROOPS_PER_PI = BigInt(10_000_000);
export const CHAT_TRANSLATION_DAILY_STROOPS = BigInt(10); // 0.000001 Pi = 10 stroops
export const CHAT_TRANSLATION_DAILY_PI = '0.000001';
export const CHAT_TRANSLATION_MIN_DAYS = 1;
export const CHAT_TRANSLATION_MAX_DAYS = 1000;

export interface ChatTranslationQuote {
  days: number;
  dailyRatePi: string;
  dailyRateStroops: string;
  totalStroops: string;
  totalPi: string;
  scope: 'chat-translation-only';
  isolatedFromMainSubscription: true;
}

export function formatStroopsPrecise(stroops: bigint): string {
  const zero = BigInt(0);
  const safe = stroops < zero ? zero : stroops;
  const whole = safe / STROOPS_PER_PI;
  const rem = safe % STROOPS_PER_PI;
  if (rem === zero) return whole.toString();
  return `${whole.toString()}.${rem.toString().padStart(7, '0').replace(/0+$/, '')}`;
}

export function parsePiToStroopsStrict(piAmount: string): bigint | null {
  if (typeof piAmount !== 'string') return null;
  const match = piAmount.trim().match(/^(0|[1-9][0-9]{0,12})(?:\.([0-9]{1,7}))?$/);
  if (!match) return null;
  return BigInt(match[1]) * STROOPS_PER_PI + BigInt((match[2] || '').padEnd(7, '0'));
}

export function calculateChatTranslationSubscription(
  daysInput: number
): ChatTranslationQuote {
  const safeDays = Number.isFinite(daysInput)
    ? Math.max(
        CHAT_TRANSLATION_MIN_DAYS,
        Math.min(CHAT_TRANSLATION_MAX_DAYS, Math.round(daysInput))
      )
    : CHAT_TRANSLATION_MIN_DAYS;

  const totalStroops = BigInt(safeDays) * CHAT_TRANSLATION_DAILY_STROOPS;
  return {
    days: safeDays,
    dailyRatePi: CHAT_TRANSLATION_DAILY_PI,
    dailyRateStroops: CHAT_TRANSLATION_DAILY_STROOPS.toString(),
    totalStroops: totalStroops.toString(),
    totalPi: formatStroopsPrecise(totalStroops),
    scope: 'chat-translation-only',
    isolatedFromMainSubscription: true,
  };
}

// ============================================================================
// 2. Equal Team Task & Reward Split (Exact Stroop Remainder Handling)
// ============================================================================

export interface TeamSplitShare {
  member: string;
  shareStroops: string;
  sharePi: string;
  taskQuotaPercent: number;
}

export interface TeamSplitResult {
  totalPi: string;
  totalStroops: string;
  memberCount: number;
  shares: TeamSplitShare[];
}

export function computeEqualTeamSplit(
  totalPiInput: string,
  members: string[]
): TeamSplitResult {
  const cleanMembers = members.map((m) => m.trim()).filter(Boolean);
  const totalStroops = parsePiToStroopsStrict(totalPiInput) ?? BigInt(0);
  if (cleanMembers.length === 0) {
    return {
      totalPi: formatStroopsPrecise(totalStroops),
      totalStroops: totalStroops.toString(),
      memberCount: 0,
      shares: [],
    };
  }

  const count = BigInt(cleanMembers.length);
  const baseShare = totalStroops / count;
  const remainder = totalStroops % count;
  const equalTaskPct = Number((100 / cleanMembers.length).toFixed(2));

  const shares: TeamSplitShare[] = cleanMembers.map((member, idx) => {
    const extra = BigInt(idx) < remainder ? BigInt(1) : BigInt(0);
    const finalStroops = baseShare + extra;
    return {
      member,
      shareStroops: finalStroops.toString(),
      sharePi: formatStroopsPrecise(finalStroops),
      taskQuotaPercent: equalTaskPct,
    };
  });

  return {
    totalPi: formatStroopsPrecise(totalStroops),
    totalStroops: totalStroops.toString(),
    memberCount: cleanMembers.length,
    shares,
  };
}

// ============================================================================
// 3. ajaxx-data-scrubber: Client/Server PII & Secret Redaction
// ============================================================================

export interface ScrubResult {
  scrubbed: string;
  redactionsCount: number;
  categories: string[];
}

export function scrubSensitiveData(input: string): ScrubResult {
  if (typeof input !== 'string' || !input) {
    return { scrubbed: '', redactionsCount: 0, categories: [] };
  }

  let output = input;
  let redactionsCount = 0;
  const categorySet = new Set<string>();

  const rules: { category: string; pattern: RegExp; replacement: string }[] = [
    {
      category: 'stellar_or_pi_seed',
      pattern: /\bS[A-Z2-7]{55}\b/g,
      replacement: '[REDACTED_STELLAR_SEED]',
    },
    {
      category: 'api_or_secret_key',
      pattern: /\b(AIza[0-9A-Za-z_-]{20,}|sk_[a-zA-Z0-9_]{16,}|ghp_[A-Za-z0-9]{20,}|sbp_[A-Za-z0-9]{20,}|eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)\b/g,
      replacement: '[REDACTED_TOKEN]',
    },
    {
      category: 'hex_private_key',
      pattern: /\b0x[a-fA-F0-9]{40,}\b/g,
      replacement: '[REDACTED_HEX_KEY]',
    },
    {
      category: 'email',
      pattern: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
      replacement: '[REDACTED_EMAIL]',
    },
    {
      category: 'ipv4_address',
      pattern: /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g,
      replacement: '[REDACTED_IP]',
    },
    {
      category: 'phone_number',
      pattern: /\B\+\d{1,3}[\s.-]?\(?\d{2,4}\)?[\s.-]?\d{3,4}[\s.-]?\d{3,5}\b/g,
      replacement: '[REDACTED_PHONE]',
    },
  ];

  for (const rule of rules) {
    output = output.replace(rule.pattern, () => {
      redactionsCount += 1;
      categorySet.add(rule.category);
      return rule.replacement;
    });
  }

  return {
    scrubbed: output,
    redactionsCount,
    categories: Array.from(categorySet),
  };
}

// ============================================================================
// 4. 4D Pi Network Hologram & Market Velocity Metrics
// ============================================================================

export type HologramChannelId =
  | 'turquoise_received_shield'
  | 'purple_mined_p2p'
  | 'green_migrated_monitored'
  | 'multicolor_market_velocity';

export interface HologramChannelStats {
  id: HologramChannelId;
  colorHex: string;
  intensityPct: number;
  flowRateLabel: string;
  activeStrands: number;
}

export interface Hologram4DSnapshot {
  timeSlice: number; // 0..100 (W temporal axis)
  horizonFeeStroops: number;
  marketVelocityIndex: number; // 0..100
  networkQualityScore: number; // 0..100
  channels: HologramChannelStats[];
}

export function compute4DHologramMetrics(
  timeSlice: number,
  velocityFactor = 1.0,
  horizonBaseFeeStroops = 100_000
): Hologram4DSnapshot {
  const clampedW = Math.max(0, Math.min(100, Math.round(timeSlice)));
  const clampedVel = Math.max(0.25, Math.min(2.5, velocityFactor));
  const phaseRad = (clampedW / 100) * Math.PI * 2;

  const turquoiseIntensity = Math.round(
    Math.min(99, 62 + 24 * Math.sin(phaseRad + 0.4) * (0.8 + clampedVel * 0.2))
  );
  const purpleIntensity = Math.round(
    Math.min(99, 58 + 26 * Math.cos(phaseRad - 0.3) * (0.75 + clampedVel * 0.25))
  );
  const greenIntensity = Math.round(
    Math.min(96, 48 + 20 * Math.sin(phaseRad * 1.5 + 1.1))
  );
  const velocityIndex = Math.round(
    Math.min(100, Math.max(12, 42 * clampedVel + 18 * Math.sin(phaseRad * 2)))
  );

  const feePenalty = horizonBaseFeeStroops > 250_000 ? 12 : 0;
  const networkQualityScore = Math.max(
    45,
    Math.min(99, 96 - feePenalty - Math.round(Math.abs(Math.cos(phaseRad)) * 6))
  );

  return {
    timeSlice: clampedW,
    horizonFeeStroops: horizonBaseFeeStroops,
    marketVelocityIndex: velocityIndex,
    networkQualityScore,
    channels: [
      {
        id: 'turquoise_received_shield',
        colorHex: '#2DD4BF',
        intensityPct: Math.max(20, turquoiseIntensity),
        flowRateLabel: `${(turquoiseIntensity * 1.4).toFixed(1)} tx/pulse`,
        activeStrands: 14,
      },
      {
        id: 'purple_mined_p2p',
        colorHex: '#A855F7',
        intensityPct: Math.max(20, purpleIntensity),
        flowRateLabel: `${(purpleIntensity * 1.15).toFixed(1)} P2P/pulse`,
        activeStrands: 12,
      },
      {
        id: 'green_migrated_monitored',
        colorHex: '#22C55E',
        intensityPct: Math.max(15, greenIntensity),
        flowRateLabel: `${(greenIntensity * 0.72).toFixed(1)} locks/pulse`,
        activeStrands: 8,
      },
      {
        id: 'multicolor_market_velocity',
        colorHex: '#F59E0B',
        intensityPct: velocityIndex,
        flowRateLabel: `${(clampedVel * 1.85).toFixed(2)}x velocity`,
        activeStrands: 16,
      },
    ],
  };
}

// ============================================================================
// 5. Scenario Studio Analyzer (Realized vs Unrealized % + Agent Synthesis)
// ============================================================================

export interface ScenarioStudioEvaluation {
  realizedPct: number;
  unrealizedPct: number;
  indicatorAlignmentScore: number;
  recommendedAgentName: string;
  recommendedContractPattern: string;
  executionHorizonHours: number;
}

export function evaluateScenarioAnalysis(
  ideaText: string,
  domain: 'geopolitics' | 'markets' | 'cyber' | 'pi_ecosystem',
  linkedIndicatorsCount: number
): ScenarioStudioEvaluation {
  const cleanText = ideaText.trim();
  const wordBonus = Math.min(24, Math.floor(cleanText.length / 18));
  const indicatorBonus = Math.min(28, Math.max(0, linkedIndicatorsCount) * 7);
  const domainBase =
    domain === 'cyber' ? 42 : domain === 'markets' ? 38 : domain === 'pi_ecosystem' ? 45 : 35;

  const realizedPct = Math.max(12, Math.min(89, domainBase + Math.round((wordBonus + indicatorBonus) * 0.55)));
  const unrealizedPct = 100 - realizedPct;
  const indicatorAlignmentScore = Math.max(25, Math.min(98, 40 + indicatorBonus + Math.round(wordBonus * 0.8)));

  const templates: Record<typeof domain, { agent: string; contract: string; hours: number }> = {
    cyber: {
      agent: 'ZeroDay Sentinel Read-Only Verifier',
      contract: 'SLA-Gated Patch & Disclosure Escrow',
      hours: 12,
    },
    markets: {
      agent: 'Macro Liquidity & Volatility Correlator',
      contract: 'Multi-Source Threshold Alert Subscription',
      hours: 24,
    },
    pi_ecosystem: {
      agent: 'Horizon Flow & PFO Reputation Auditor',
      contract: 'Testnet Escrow & Micro-Rent Receipt Contract',
      hours: 6,
    },
    geopolitics: {
      agent: 'Corridor & Chokepoint Horizon Monitor',
      contract: 'Read-Only Feed & Attribution Oracle',
      hours: 36,
    },
  };

  const picked = templates[domain];
  return {
    realizedPct,
    unrealizedPct,
    indicatorAlignmentScore,
    recommendedAgentName: picked.agent,
    recommendedContractPattern: picked.contract,
    executionHorizonHours: picked.hours,
  };
}

// ============================================================================
// 6. Link Sentinel Timing & Contract Guidance
// ============================================================================

export interface LinkSentinelPlan {
  timingDirectiveAr: string;
  timingDirectiveEn: string;
  cadenceMinutes: number;
  suggestedAgent: string;
  suggestedSmartContract: string;
  executionAgent: string;
}

export function getLinkSentinelGuidance(
  urlInput: string,
  cadenceMinutesInput = 15
): LinkSentinelPlan {
  const cadenceMinutes = Math.max(5, Math.min(1440, Math.round(cadenceMinutesInput)));
  const isPiOrWallet = /minepi|pinet|wallet|horizon|stellar/i.test(urlInput);

  if (isPiOrWallet) {
    return {
      cadenceMinutes,
      timingDirectiveAr: `نافذة فحص كل ${cadenceMinutes} دقيقة مع التحقق من استقرار SSL وتوقيع Pi SDK.`,
      timingDirectiveEn: `Inspect every ${cadenceMinutes}m verifying TLS validity, CSP nonces & Pi SDK framing.`,
      suggestedAgent: 'Pi App Readiness & Horizon Latency Agent',
      suggestedSmartContract: 'Read-Only Wallet Verification & SLA Notice Contract',
      executionAgent: 'Testnet Header & Endpoint Compliance Executor',
    };
  }

  return {
    cadenceMinutes,
    timingDirectiveAr: `فحص دوري كل ${cadenceMinutes} دقيقة عبر وكيل قراءة فقط مع احترام حدود CORS و SSRF.`,
    timingDirectiveEn: `Poll every ${cadenceMinutes}m via read-only probe respecting SSRF & CORS guardrails.`,
    suggestedAgent: 'App Surface & Regression Intelligence Agent',
    suggestedSmartContract: 'Escrow-Free Discovery & Uptime Attestation Contract',
    executionAgent: 'Automated Webhook & Incident Notifier Executor',
  };
}

// ============================================================================
// 7. Economy Leaderboard & Reputation Calculator
// ============================================================================

export interface EconomyProfileEntry {
  id: string;
  handle: string;
  agentTitle: string;
  pricePi: string;
  ratingAvg: number;
  ratingCount: number;
  reputationPoints: number;
  pfosEarned: number;
  achievements: string[];
}

export function applyAgentRatingToLeaderboard(
  entries: EconomyProfileEntry[],
  targetId: string,
  stars: number
): EconomyProfileEntry[] {
  const clampedStars = Math.max(1, Math.min(5, Math.round(stars)));
  return entries
    .map((entry) => {
      if (entry.id !== targetId) return entry;
      const newCount = entry.ratingCount + 1;
      const newAvg = Number(
        ((entry.ratingAvg * entry.ratingCount + clampedStars) / newCount).toFixed(2)
      );
      const repGain = clampedStars * 15;
      const pfosGain = clampedStars >= 4 ? 12 : 4;
      const updatedAchievements = new Set(entry.achievements);
      if (newAvg >= 4.7 && newCount >= 3) {
        updatedAchievements.add('Top Trusted Creator');
      }
      if (entry.reputationPoints + repGain >= 500) {
        updatedAchievements.add('500+ Rep Guardian');
      }
      return {
        ...entry,
        ratingCount: newCount,
        ratingAvg: newAvg,
        reputationPoints: entry.reputationPoints + repGain,
        pfosEarned: entry.pfosEarned + pfosGain,
        achievements: Array.from(updatedAchievements),
      };
    })
    .sort((a, b) => b.reputationPoints - a.reputationPoints);
}

// ============================================================================
// 8. Built-in Offline / Fallback Localization Snippets for Global Chat
// ============================================================================

export const CHAT_LANGUAGE_LABELS: Record<AppLocale, string> = {
  ar: 'العربية',
  en: 'English',
  fr: 'Français',
  id: 'Bahasa Indonesia',
  vi: 'Tiếng Việt',
};

export function detectBrowserPreferredLocale(navLang?: string): AppLocale {
  const raw = (navLang || 'ar').toLowerCase();
  if (raw.startsWith('ar')) return 'ar';
  if (raw.startsWith('fr')) return 'fr';
  if (raw.startsWith('id')) return 'id';
  if (raw.startsWith('vi')) return 'vi';
  return 'en';
}
