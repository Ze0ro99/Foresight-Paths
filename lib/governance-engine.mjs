import { normalizeHorizonInt, stroopsToPi } from './pi-fee.mjs';

export const BASE_GOVERNANCE_PROPOSALS = Object.freeze([
  {
    id: 'gov-pirc2-micro-router',
    kind: 'fee_router_policy',
    activationTrack: 'pioneer_vote',
    status: 'voting',
    quorumRequired: 120,
    votesFor: 94,
    votesAgainst: 6,
    origin: 'seed_baseline',
    pricePi: '0.0001',
    titles: {
      ar: 'سياسة التوجيه التلقائي للمدفوعات الدقيقة (< 0.01 Pi) عبر قسائم x402 والرصيد المسبق',
      en: 'Auto-Route Sub-0.01 Pi Micro-Payments via Prepaid Packs & x402 Batch Vouchers',
      fr: 'Routage Auto des Micro-Paiements (< 0,01 Pi) via Prépayé & Bons x402',
      id: 'Rute Otomatis Pembayaran Mikro (< 0.01 Pi) via Saldo Prabayar & x402',
      vi: 'Định Tuyến Tự Động Giao Dịch Vi Mô (< 0,01 Pi) Qua Trả Trước & Phiếu x402',
    },
    summaries: {
      ar: 'يمنع استنزاف رسوم 0.01 Pi على كل طلب دقيق، مع ترحيل التسوية عند عتبة 0.1–1 Pi باستخدام base_fee الحي من Horizon.',
      en: 'Prevents 0.01 Pi base fee overhead on micro-calls, settling batched vouchers at 0.1–1 Pi using live Horizon base_fee_in_stroops.',
      fr: 'Évite les frais de base de 0,01 Pi par micro-appel en regroupant à 0,1–1 Pi avec base_fee Horizon en direct.',
      id: 'Mencegah pemborosan biaya 0.01 Pi pada panggilan mikro dengan penggabungan pada ambang 0.1–1 Pi berbasis Horizon base_fee.',
      vi: 'Tránh phí nền 0,01 Pi cho mỗi lượt gọi vi mô, quyết toán gộp ở ngưỡng 0,1–1 Pi theo base_fee thực tế từ Horizon.',
    },
  },
  {
    id: 'gov-ssrf-app-inspector',
    kind: 'security_guard',
    activationTrack: 'team_urgent',
    status: 'staged_rollout',
    quorumRequired: 100,
    votesFor: 108,
    votesAgainst: 2,
    origin: 'seed_baseline',
    pricePi: '0.05',
    titles: {
      ar: 'فرض جدار SSRF الصارم وفحص شعارات العلامة التجارية في محلل روابط التطبيقات',
      en: 'Enforce Strict SSRF DNS/IP Guard & Trademark Compliance in App Link Inspector',
      fr: 'Pare-feu SSRF DNS/IP Strict & Conformité Marque dans l’Inspecteur d’Apps',
      id: 'Terapkan Penjaga SSRF DNS/IP Ketat & Cek Merek di Pemeriksa Tautan Aplikasi',
      vi: 'Áp Dụng Lá Chắn SSRF DNS/IP Nghiêm Ngặt & Kiểm Tra Thương Hiệu PiOS',
    },
    summaries: {
      ar: 'يحظر جميع نطاقات الشبكة الخاصة وبيانات السحابة في فحص الروابط، ويتحقق من وجود سياسة الخصوصية وإشعار Pi Community Company.',
      en: 'Blocks private/loopback/metadata IPs step-by-step on HTTPS redirects and audits Privacy Policy & Pi trademark compliance.',
      fr: 'Bloque les IP privées/métadonnées sur chaque redirection HTTPS et vérifie confidentialité et mention officielle Pi.',
      id: 'Memblokir IP privat/metadata di setiap redirect HTTPS dan mengaudit kebijakan privasi serta pemberitahuan merek dagang Pi.',
      vi: 'Chặn mọi IP nội bộ/metadata qua các bước chuyển hướng HTTPS và kiểm tra liên kết Quyền riêng tư cùng thông báo thương hiệu Pi.',
    },
  },
]);

/**
 * Evaluates live Horizon, x402 MCP gateway, and latency telemetry to produce
 * auto-generated governance optimization proposals ONLY when a real bottleneck/anomaly exists.
 */
export function evaluateSystemTelemetryAndProposals({
  horizonStatus = 'unknown',
  horizonBaseFeeStroops = '100000',
  horizonLatencyMs = 0,
  mcpPaidExecution = 'disabled',
  supabaseReady = false,
  locale = 'ar',
}) {
  const safeLocale = ['ar', 'en', 'fr', 'id', 'vi'].includes(locale) ? locale : 'ar';
  const normalizedFee = normalizeHorizonInt(horizonBaseFeeStroops) ?? '100000';
  const baseFeeBig = BigInt(normalizedFee);
  const feeElevated = baseFeeBig > 100_000n;
  const highHorizonLatency = typeof horizonLatencyMs === 'number' && horizonLatencyMs > 1800;

  const anomalies = [];
  if (horizonStatus !== 'connected') anomalies.push('horizon_unreachable');
  if (feeElevated) anomalies.push('horizon_base_fee_spike');
  if (highHorizonLatency) anomalies.push('horizon_high_latency');
  if (mcpPaidExecution === 'disabled') anomalies.push('x402_facilitator_pending');
  if (!supabaseReady) anomalies.push('ledger_credentials_incomplete');

  const autoProposals = [];

  if (feeElevated || highHorizonLatency || horizonStatus !== 'connected') {
    const labelMap = {
      ar: `تحسين تلقائي: ارتفاع زمن/رسوم Horizon (${stroopsToPi(baseFeeBig.toString())} Pi · ${horizonLatencyMs}ms)`,
      en: `Auto-Proposal: Horizon Fee/Latency Adaptation (${stroopsToPi(baseFeeBig.toString())} Pi · ${horizonLatencyMs}ms)`,
      fr: `Auto-Proposition : Adaptation Frais/Latence Horizon (${stroopsToPi(baseFeeBig.toString())} Pi)`,
      id: `Proposal Otomatis: Adaptasi Biaya/Latensi Horizon (${stroopsToPi(baseFeeBig.toString())} Pi)`,
      vi: `Đề Xuất Tự Động: Thích Ứng Phí/Độ Trễ Horizon (${stroopsToPi(baseFeeBig.toString())} Pi)`,
    };
    const sumMap = {
      ar: 'رصد المراقب ارتفاعاً في رسوم أو زمن Horizon؛ يُوصى برفع عتبة التجميع إلى 1 Pi وتفعيل التخزين المؤقت الآمن.',
      en: 'Telemetry detected elevated Horizon fee or latency; recommends raising batch settlement threshold to 1 Pi with safe caching.',
      fr: 'La télémétrie signale une hausse de latence/frais Horizon ; recommande un seuil de lot à 1 Pi.',
      id: 'Telemetri mendeteksi lonjakan biaya atau latensi Horizon; merekomendasikan kenaikan ambang batch ke 1 Pi.',
      vi: 'Hệ thống phát hiện phí hoặc độ trễ Horizon tăng; khuyến nghị nâng ngưỡng gộp lô lên 1 Pi.',
    };
    autoProposals.push({
      id: 'auto-horizon-batch-tune',
      kind: 'telemetry_optimization',
      activationTrack: 'team_urgent',
      status: 'voting',
      quorumRequired: 80,
      votesFor: 12,
      votesAgainst: 0,
      origin: 'auto_telemetry_monitor',
      pricePi: '0.0001',
      title: labelMap[safeLocale],
      summary: sumMap[safeLocale],
    });
  }

  if (mcpPaidExecution === 'disabled') {
    const labelMap = {
      ar: 'مقترح تشغيلي: ترقية مسار التسوية المجمعة x402 عند جاهزية الميسّر الرسمي',
      en: 'Operational Proposal: Staged x402 Batch Facilitator Verification Bridge',
      fr: 'Proposition Opérationnelle : Pont de Vérification Facilitateur x402',
      id: 'Proposal Operasional: Jembatan Verifikasi Fasilitator Batch x402',
      vi: 'Đề Xuất Vận Hành: Cầu Nối Xác Minh Bộ Xử Lý Lô x402',
    };
    const sumMap = {
      ar: 'بوابة x402 تعمل حالياً في وضع الاستكشاف الآمن؛ يضيف هذا المقترح قسائم مجمعة مع مفتاح عدم التكرار قبل التسوية.',
      en: 'x402 currently runs in safe read-only discovery; this proposal governs staged idempotent batch vouchers prior to settlement.',
      fr: 'x402 fonctionne en découverte sécurisée ; ce module encadre les bons par lots idempotents avant règlement.',
      id: 'x402 saat ini berjalan dalam mode baca-saja; proposal ini mengatur voucher batch idempoten sebelum settlement.',
      vi: 'x402 hiện ở chế độ khám phá chỉ đọc; đề xuất này chuẩn hóa phiếu gộp lô chống lặp trước khi quyết toán.',
    };
    autoProposals.push({
      id: 'auto-x402-staged-bridge',
      kind: 'telemetry_optimization',
      activationTrack: 'pioneer_vote',
      status: 'voting',
      quorumRequired: 150,
      votesFor: 67,
      votesAgainst: 4,
      origin: 'auto_telemetry_monitor',
      pricePi: '0.0001',
      title: labelMap[safeLocale],
      summary: sumMap[safeLocale],
    });
  }

  const baseLocalized = BASE_GOVERNANCE_PROPOSALS.map((p) => ({
    id: p.id,
    kind: p.kind,
    activationTrack: p.activationTrack,
    status: p.status,
    quorumRequired: p.quorumRequired,
    votesFor: p.votesFor,
    votesAgainst: p.votesAgainst,
    origin: p.origin,
    pricePi: p.pricePi,
    title: p.titles[safeLocale] || p.titles.en,
    summary: p.summaries[safeLocale] || p.summaries.en,
  }));

  return {
    telemetry: {
      horizonStatus,
      horizonBaseFeeStroops: baseFeeBig.toString(),
      horizonBaseFeePi: stroopsToPi(baseFeeBig.toString()),
      horizonLatencyMs,
      mcpPaidExecution,
      supabaseReady,
      anomalies,
      healthState: anomalies.length === 0 ? 'optimal' : anomalies.includes('horizon_unreachable') ? 'degraded' : 'monitoring',
    },
    proposals: [...autoProposals, ...baseLocalized],
  };
}

/**
 * Evaluates live Pi Testnet Horizon ledger series to compute blockchain,
 * transaction throughput, failed-tx rate, and node sync telemetry.
 * @param {Array<Record<string, unknown>>} ledgers
 * @param {number} latencyMs
 */
export function evaluateBlockchainNodeTelemetry(ledgers = [], latencyMs = 0) {
  const validLedgers = Array.isArray(ledgers) ? ledgers.filter((l) => l && typeof l === 'object') : [];
  if (validLedgers.length === 0) {
    return {
      nodeSyncStatus: 'unreachable',
      latestSequence: null,
      protocolVersion: null,
      totalTransactionsSampled: 0,
      failedTransactionsSampled: 0,
      operationCountSampled: 0,
      failureRatePct: 0,
      avgCloseSeconds: null,
      loadGrade: 'unavailable',
      latencyMs,
    };
  }

  let totalTx = 0;
  let failedTx = 0;
  let totalOps = 0;
  for (const l of validLedgers) {
    totalTx += Number(l.successful_transaction_count ?? 0) + Number(l.failed_transaction_count ?? 0);
    failedTx += Number(l.failed_transaction_count ?? 0);
    totalOps += Number(l.operation_count ?? 0);
  }

  const timestamps = validLedgers
    .map((l) => Date.parse(String(l.closed_at || '')))
    .filter((ms) => Number.isFinite(ms))
    .sort((a, b) => b - a);

  let avgCloseSeconds = null;
  if (timestamps.length >= 2) {
    const spanSec = (timestamps[0] - timestamps[timestamps.length - 1]) / 1000;
    avgCloseSeconds = Number((spanSec / (timestamps.length - 1)).toFixed(2));
  }

  const failureRatePct = totalTx > 0 ? Number(((failedTx / totalTx) * 100).toFixed(2)) : 0;
  const latest = validLedgers[0];
  const loadGrade =
    failureRatePct > 10 || latencyMs > 2500
      ? 'elevated_pressure'
      : totalOps > 200
        ? 'active_throughput'
        : 'steady';

  return {
    nodeSyncStatus: 'synced_testnet',
    latestSequence: normalizeHorizonInt(latest.sequence),
    protocolVersion: latest.protocol_version ?? null,
    totalTransactionsSampled: totalTx,
    failedTransactionsSampled: failedTx,
    operationCountSampled: totalOps,
    failureRatePct,
    avgCloseSeconds,
    loadGrade,
    latencyMs,
  };
}

/**
 * Validates and constructs a new user/team governance proposal ready for voting.
 */
export function createCustomGovernanceProposal({
  title,
  summary,
  kind = 'feature_upgrade',
  activationTrack = 'pioneer_vote',
  proposerHandle = 'pioneer-architect',
  pricePi = '0.0001',
}) {
  const safeTitle = String(title || '').trim();
  const safeSummary = String(summary || '').trim();
  if (safeTitle.length < 4 || safeTitle.length > 160) {
    return { valid: false, error: 'Proposal title must be between 4 and 160 characters.' };
  }
  if (safeSummary.length < 10 || safeSummary.length > 600) {
    return { valid: false, error: 'Proposal summary must be between 10 and 600 characters.' };
  }
  const safeKind = ['feature_upgrade', 'fee_router_policy', 'security_guard', 'node_optimization'].includes(kind)
    ? kind
    : 'feature_upgrade';
  const safeTrack = activationTrack === 'team_urgent' ? 'team_urgent' : 'pioneer_vote';
  const slug = safeTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 30);
  const id = `gov-${slug || 'custom'}-${Date.now().toString(36)}`;

  return {
    valid: true,
    proposal: {
      id,
      kind: safeKind,
      activationTrack: safeTrack,
      status: 'voting',
      quorumRequired: safeTrack === 'team_urgent' ? 50 : 100,
      votesFor: 1,
      votesAgainst: 0,
      origin: 'community_submission',
      proposerHandle: String(proposerHandle || 'pioneer-architect').slice(0, 60),
      pricePi: String(pricePi || '0.0001'),
      title: safeTitle,
      summary: safeSummary,
    },
  };
}

