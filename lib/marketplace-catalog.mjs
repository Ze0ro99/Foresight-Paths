import { piDecimalToStroops, routeTransactionByPrice } from './fee-router.mjs';
import { stroopsToPi } from './pi-fee.mjs';

/**
 * Stage-1 marketplace credit split (95% creator payable, 5% platform clearing)
 * using exact BigInt stroop arithmetic (no floating-point rounding drift).
 * @param {string | number} pricePi
 */
export function computeStage1RentalSplit(pricePi) {
  const totalStroops = piDecimalToStroops(pricePi);
  const platformFeeStroops = (totalStroops * 5n) / 100n;
  const creatorNetStroops = totalStroops - platformFeeStroops;
  return {
    currency: 'PI',
    totalPi: stroopsToPi(totalStroops.toString()),
    totalStroops: totalStroops.toString(),
    creatorPayablePi: stroopsToPi(creatorNetStroops.toString()),
    creatorPayableStroops: creatorNetStroops.toString(),
    platformClearingPi: stroopsToPi(platformFeeStroops.toString()),
    platformClearingStroops: platformFeeStroops.toString(),
    settlementStage: 'stage_1_server_credit_ledger',
  };
}

/** @type {ReadonlyArray<{
 *   slug: string;
 *   kind: 'mcp_agent' | 'pirc2_contract' | 'subscription_pack';
 *   visibility: 'private' | 'for_rent' | 'votable';
 *   defaultPricePi: string;
 *   concernTags: string[];
 *   capabilityLevel: 'sandbox_ready' | 'prototype';
 *   creatorHandle: string;
 *   titles: Record<'ar'|'en'|'fr'|'id'|'vi', string>;
 *   summaries: Record<'ar'|'en'|'fr'|'id'|'vi', string>;
 * }>} */
export const AUTHORITATIVE_MARKETPLACE_CATALOG = Object.freeze([
  {
    slug: 'mcp_bgp_spof_sentinel',
    kind: 'mcp_agent',
    visibility: 'for_rent',
    defaultPricePi: '0.0001',
    concernTags: ['supply_choke', 'dns_telemetry', 'web_exploit'],
    capabilityLevel: 'sandbox_ready',
    creatorHandle: '@foresight_core',
    titles: {
      ar: 'وكيل رصد نقاط الفشل والشذوذ الشبكي (MCP Sentinel)',
      en: 'BGP & Infrastructure SPOF Sentinel (MCP Agent)',
      fr: 'Sentinelle BGP & SPOF Infrastructure (Agent MCP)',
      id: 'Agen Pemantau BGP & Titik Gagal SPOF (MCP)',
      vi: 'Tác Nhân Giám Sát BGP & Điểm Lỗi SPOF (MCP)',
    },
    summaries: {
      ar: 'يفحص مسارات البنية التحتية وتنبيهات الثغرات الحرجة ويُسعر بالمايكرو-دفع عبر قسائم x402 أو الرصيد المسبق.',
      en: 'Inspects infrastructure routing and vulnerability alerts with micro-pricing routed via prepaid credit or x402 vouchers.',
      fr: 'Surveille le routage et les failles critiques avec micro-tarification prépayée ou bons x402.',
      id: 'Memantau rute infrastruktur dan celah kritis dengan tarif mikro via saldo prabayar atau voucher x402.',
      vi: 'Theo dõi định tuyến hạ tầng và lỗ hổng trọng yếu với mức giá vi mô qua số dư trả trước hoặc phiếu x402.',
    },
  },
  {
    slug: 'mcp_nano_ticker_probe',
    kind: 'mcp_agent',
    visibility: 'for_rent',
    defaultPricePi: '0.0000021',
    concernTags: ['payment_liquidity', 'dns_telemetry'],
    capabilityLevel: 'sandbox_ready',
    creatorHandle: '@horizon_micro_lab',
    titles: {
      ar: 'مجسّ النانو للتأكد من زمن استجابة Horizon وx402',
      en: 'Nano Telemetry Probe for Horizon & x402 Latency',
      fr: 'Sonde Nano de Latence Horizon & x402',
      id: 'Probe Nano Latensi Horizon & x402',
      vi: 'Cảm Biến Nano Đo Độ Trễ Horizon & x402',
    },
    summaries: {
      ar: 'تكلفة استدعاء فائقة الانخفاض (0.0000021 Pi) مجمّعة تلقائياً في قسائم لتفادي استنزاف رسوم 0.01 Pi.',
      en: 'Ultra-micro call pricing (0.0000021 Pi) automatically batched off-chain to eliminate 0.01 Pi base fee waste.',
      fr: 'Micro-tarif unitaire (0,0000021 Pi) agrégé hors-chaîne pour éviter les frais de base de 0,01 Pi.',
      id: 'Tarif super mikro (0.0000021 Pi) digabung otomatis di luar rantai untuk menghindari biaya dasar 0.01 Pi.',
      vi: 'Mức giá siêu vi mô (0,0000021 Pi) gộp lô tự động ngoài chuỗi để tránh phí nền 0,01 Pi.',
    },
  },
  {
    slug: 'pirc2_micro_allowance_contract',
    kind: 'pirc2_contract',
    visibility: 'votable',
    defaultPricePi: '0.05',
    concernTags: ['payment_liquidity', 'pios_compliance'],
    capabilityLevel: 'prototype',
    creatorHandle: '@pirc_builders',
    titles: {
      ar: 'عقد اشتراك Soroban PiRC2 + قاطع الدائرة 254',
      en: 'Soroban PiRC2 Allowance + Circuit Breaker 254 Contract',
      fr: 'Contrat Soroban PiRC2 + Disjoncteur 254',
      id: 'Kontrak Soroban PiRC2 + Pemutus Sirkuit 254',
      vi: 'Hợp Đồng Soroban PiRC2 + Cầu Dao Ngắt Mạch 254',
    },
    summaries: {
      ar: 'عقد ذكي يدير سماحية الاشتراكات المحدودة السقف مع إيقاف تلقائي عند ارتفاع مخاطر الشبكة.',
      en: 'Smart contract template managing capped subscription allowances with automated risk-halt protection.',
      fr: 'Modèle de contrat intelligent gérant les allocations d’abonnement plafonnées avec arrêt automatique.',
      id: 'Templat kontrak pintar pengelola izin langganan berbatas dengan penghentian otomatis saat risiko tinggi.',
      vi: 'Mẫu hợp đồng thông minh quản lý hạn mức thuê bao kèm ngắt mạch an toàn khi rủi ro tăng cao.',
    },
  },
  {
    slug: 'sub_app_inspector_shield',
    kind: 'subscription_pack',
    visibility: 'for_rent',
    defaultPricePi: '0.1',
    concernTags: ['pios_compliance', 'web_exploit', 'ai_ransomware'],
    capabilityLevel: 'sandbox_ready',
    creatorHandle: '@foresight_core',
    titles: {
      ar: 'باقة حماية وفحص تطبيقات Pi + قواعد PiOS',
      en: 'App Compliance Shield & PiOS Readiness Bundle',
      fr: 'Bouclier de Conformité App & Pack PiOS',
      id: 'Paket Perlindungan Aplikasi & Kesiapan PiOS',
      vi: 'Gói Bảo Vệ Ứng Dụng & Sẵn Sàng PiOS',
    },
    summaries: {
      ar: 'حزمة اشتراك مباشرة على Testnet (>= 0.01 Pi) تضم وكيل الفحص الآلي وتوثيق الخصوصية والعلامة التجارية.',
      en: 'Direct Testnet subscription pack (>= 0.01 Pi) bundling app compliance checks, privacy audit, and breaker template.',
      fr: 'Pack d’abonnement Testnet direct (>= 0,01 Pi) incluant audit de conformité, confidentialité et disjoncteur.',
      id: 'Paket langganan Testnet langsung (>= 0.01 Pi) mencakup audit aplikasi, privasi, dan templat pelindung.',
      vi: 'Gói thuê bao Testnet trực tiếp (>= 0,01 Pi) gồm kiểm tra tuân thủ ứng dụng, quyền riêng tư và mẫu bảo vệ.',
    },
  },
]);

/**
 * Recommends & quotes marketplace assets based on user concern or asset kind.
 * @param {{
 *   concern?: string;
 *   kind?: string;
 *   visibilityFilter?: string;
 *   customPricePi?: string | number | null;
 *   horizonBaseFeeStroops?: string | number | null;
 *   preferredMicroMode?: 'prepaid_credit' | 'x402_batch_voucher';
 *   prepaidBalancePi?: string | number | null;
 *   locale?: string;
 * }} [params]
 */
export function recommendMarketplaceAssets({
  concern = 'all',
  kind = 'all',
  visibilityFilter = 'all',
  customPricePi = null,
  horizonBaseFeeStroops = '100000',
  preferredMicroMode = 'prepaid_credit',
  prepaidBalancePi = '0',
  locale = 'ar',
} = {}) {
  const safeLocale = ['ar', 'en', 'fr', 'id', 'vi'].includes(locale) ? locale : 'ar';
  return AUTHORITATIVE_MARKETPLACE_CATALOG.filter((item) => {
    if (kind !== 'all' && item.kind !== kind) return false;
    if (visibilityFilter !== 'all' && item.visibility !== visibilityFilter) return false;
    if (concern !== 'all' && !item.concernTags.includes(concern)) return false;
    return true;
  }).map((item) => {
    const effectivePrice = customPricePi || item.defaultPricePi;
    const routing = routeTransactionByPrice({
      pricePi: effectivePrice,
      horizonBaseFeeStroops,
      preferredMicroMode,
      prepaidBalancePi,
    });
    return {
      slug: item.slug,
      kind: item.kind,
      visibility: item.visibility,
      pricePi: routing.pricePi,
      capabilityLevel: item.capabilityLevel,
      creatorHandle: item.creatorHandle,
      origin: /** @type {const} */ ('catalog'),
      title: item.titles[safeLocale] || item.titles.en,
      summary: item.summaries[safeLocale] || item.summaries.en,
      concernTags: item.concernTags,
      routing,
      stage1Split: computeStage1RentalSplit(routing.pricePi),
    };
  });
}

/**
 * Path 2: Auto-generates defensive marketplace bundles directly from observed live risks/signals.
 * Strictly attributes origin to observed risk data without fabricating unverified telemetry.
 */
export function deriveRiskBundlesFromSignals(
  signals = [],
  { horizonBaseFeeStroops = '100000', preferredMicroMode = 'prepaid_credit', prepaidBalancePi = '0', locale = 'ar' } = {}
) {
  const safeLocale = ['ar', 'en', 'fr', 'id', 'vi'].includes(locale) ? locale : 'ar';
  const highSignals = (Array.isArray(signals) ? signals : [])
    .filter((s) => s && typeof s.magnitudeOrSeverity === 'number' && s.magnitudeOrSeverity >= 4.5)
    .slice(0, 3);

  const labelByLocale = {
    ar: (sig) => `حزمة استجابة تلقائية: ${sig.title}`,
    en: (sig) => `Auto-Generated Defense Pack: ${sig.title}`,
    fr: (sig) => `Pack Défense Auto-Généré : ${sig.title}`,
    id: (sig) => `Paket Pertahanan Otomatis: ${sig.title}`,
    vi: (sig) => `Gói Phòng Vệ Tự Động: ${sig.title}`,
  };

  const summaryByLocale = {
    ar: (sig) =>
      `مُولّدة تلقائياً من إشارة مرصودة (${sig.source} · ${sig.locationName}). تشمل وكيل MCP + مراقب أثر + اشتراك دقيق.`,
    en: (sig) =>
      `Auto-derived from observed telemetry (${sig.source} · ${sig.locationName}). Includes MCP sentinel + micro-alert subscription.`,
    fr: (sig) =>
      `Généré à partir de télémétrie observée (${sig.source} · ${sig.locationName}). Inclut agent MCP et alerte micro-tarifée.`,
    id: (sig) =>
      `Dibuat otomatis dari telemetri terpantau (${sig.source} · ${sig.locationName}). Mencakup agen MCP + langganan mikro.`,
    vi: (sig) =>
      `Tự động tạo từ tín hiệu quan sát (${sig.source} · ${sig.locationName}). Bao gồm tác nhân MCP + gói cảnh báo vi mô.`,
  };

  return highSignals.map((sig, idx) => {
    const pricePi = idx === 0 ? '0.0001' : idx === 1 ? '0.0005' : '0.05';
    const routing = routeTransactionByPrice({
      pricePi,
      horizonBaseFeeStroops,
      preferredMicroMode,
      prepaidBalancePi,
    });
    return {
      slug: `auto_signal_${String(sig.id || idx).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 36)}`,
      kind: idx === 2 ? /** @type {const} */ ('pirc2_contract') : /** @type {const} */ ('mcp_agent'),
      visibility: /** @type {const} */ ('votable'),
      pricePi: routing.pricePi,
      capabilityLevel: /** @type {const} */ ('prototype'),
      creatorHandle: '@auto_signal_synthesizer',
      origin: /** @type {const} */ ('auto_risk_signal'),
      observedSource: String(sig.source || 'LiveTelemetry'),
      title: labelByLocale[safeLocale](sig),
      summary: summaryByLocale[safeLocale](sig),
      concernTags: ['supply_choke', 'dns_telemetry'],
      routing,
      stage1Split: computeStage1RentalSplit(routing.pricePi),
    };
  });
}
