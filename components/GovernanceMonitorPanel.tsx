'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Vote,
  ShieldCheck,
  RefreshCw,
  Lock,
  Unlock,
  PlusCircle,
  Cpu,
  CheckCircle2,
  KeyRound,
} from 'lucide-react';
import { AppLocale } from '@/lib/types';
import { initializePiSdk } from '@/lib/pi-sdk-client';

interface GovernanceItem {
  id: string;
  kind: string;
  activationTrack: 'pioneer_vote' | 'team_urgent';
  status: string;
  quorumRequired: number;
  votesFor: number;
  votesAgainst: number;
  origin: string;
  pricePi: string;
  title: string;
  summary: string;
}

interface BlockchainTelemetry {
  nodeSyncStatus: string;
  latestSequence: string | null;
  protocolVersion: number | string | null;
  totalTransactionsSampled: number;
  failedTransactionsSampled: number;
  operationCountSampled: number;
  failureRatePct: number;
  avgCloseSeconds: number | null;
  loadGrade: string;
  latencyMs: number;
}

interface GovernanceResponse {
  telemetry: {
    horizonStatus: string;
    horizonBaseFeeStroops: string;
    horizonBaseFeePi: string;
    horizonLatencyMs: number;
    mcpPaidExecution: string;
    supabaseReady: boolean;
    anomalies: string[];
    healthState: string;
  };
  blockchainTelemetry?: BlockchainTelemetry;
  adminAuthStatus?: {
    mode: 'env_configured' | 'claimed_runtime' | 'unclaimed';
    canBootstrap: boolean;
  };
  proposals: GovernanceItem[];
}

const GOV_COPY: Record<
  AppLocale,
  {
    title: string;
    subtitle: string;
    refreshBtn: string;
    healthLabel: string;
    horizonFeeLabel: string;
    mcpLabel: string;
    ledgerLabel: string;
    healthStates: Record<string, string>;
    nodeHeading: string;
    latestBlockLabel: string;
    txSampledLabel: string;
    failedRateLabel: string;
    avgCloseLabel: string;
    loadGradeLabel: string;
    loadGrades: Record<string, string>;
    trackPioneer: string;
    trackTeam: string;
    statuses: Record<string, string>;
    voteForBtn: string;
    voteAgainstBtn: string;
    stageBtn: string;
    activateBtn: string;
    teamConsoleHeading: string;
    claimDesc: string;
    claimPlaceholder: string;
    claimBtn: string;
    unlockDesc: string;
    unlockPlaceholder: string;
    unlockBtn: string;
    unlockedBadge: string;
    lockBtn: string;
    newPropToggle: string;
    propTitlePh: string;
    propSummaryPh: string;
    propKindLabel: string;
    propTrackLabel: string;
    propKinds: Record<string, string>;
    submitPropBtn: string;
    authNeededNote: string;
    teamNote: string;
    originAuto: string;
    originSeed: string;
    originCommunity: string;
    loadingText: string;
    connectedLabel: string;
    standbyLabel: string;
  }
> = {
  ar: {
    title: 'المراقبة الحية للبلوك تشين والحوكمة مزدوجة المسار',
    subtitle: 'ترصد رسوم Horizon، إغلاق الكتل، نسبة المعاملات الفاشلة، وتولّد مقترحات التحسين مع مسار تصويت الرواد ومسار اعتماد الفريق المحمي.',
    refreshBtn: 'فحص البلوك تشين الآن',
    healthLabel: 'الحالة التشغيلية',
    horizonFeeLabel: 'رسم الشبكة الحي',
    mcpLabel: 'بوابة الخدمة السحابية',
    ledgerLabel: 'قاعدة البيانات الخاصة',
    healthStates: {
      optimal: 'ممتازة ومستقرة',
      monitoring: 'مراقبة نشطة',
      degraded: 'اتصال محدود',
    },
    nodeHeading: 'قياس عقدة البلوك تشين والكتل الحية (Pi Testnet Horizon)',
    latestBlockLabel: 'أحدث كتلة وإصدار البروتوكول',
    txSampledLabel: 'المعاملات والعمليات (آخر 5 كتل)',
    failedRateLabel: 'نسبة المعاملات الفاشلة',
    avgCloseLabel: 'متوسط زمن إغلاق الكتلة',
    loadGradeLabel: 'تقدير ضغط الشبكة',
    loadGrades: {
      steady: 'مستقر',
      active_throughput: 'نشاط مرتفع',
      elevated_pressure: 'ضغط متزايد',
      unavailable: 'غير متاح حالياً',
    },
    trackPioneer: 'تصويت الرواد (صوت واحد لكل هوية)',
    trackTeam: 'اعتماد الفريق العاجل (وحدة التحكم المحمية)',
    statuses: {
      voting: 'مفتوح للتصويت',
      staged_rollout: 'تفعيل مرحلي',
      activated: 'مُعتمد ومُفعّل',
    },
    voteForBtn: 'تأييد عبر Pi Auth',
    voteAgainstBtn: 'تحفظ عبر Pi Auth',
    stageBtn: 'تفعيل مرحلي',
    activateBtn: 'اعتماد وتفعيل نهائي',
    teamConsoleHeading: 'وحدة تحكم الفريق والاعتماد العاجل',
    claimDesc: 'لم يُعيّن رمز اعتماد الفريق بعد على الخادم. عيّن رمزاً خاصاً من 8 أحرف على الأقل لحماية قرارات التفعيل العاجلة (تبقى الأولوية لإعدادات الخادم إن أُضيفت لاحقاً).',
    claimPlaceholder: 'أدخل رمز اعتماد جديد (8+ أحرف)…',
    claimBtn: 'تفعيل وحفظ الرمز بأمان',
    unlockDesc: 'أدخل رمز اعتماد الفريق في الجلسة الحالية (يُحفظ في الذاكرة المؤقتة فقط) لتفعيل أو ترقية المقترحات.',
    unlockPlaceholder: 'أدخل رمز وحدة تحكم الفريق…',
    unlockBtn: 'فتح وحدة التحكم',
    unlockedBadge: 'تم فتح وحدة تحكم الفريق لهذه الجلسة',
    lockBtn: 'قفل الجلسة',
    newPropToggle: 'إنشاء مقترح ميزة أو تحسين جديد',
    propTitlePh: 'عنوان المقترح أو التطوير المطلوب…',
    propSummaryPh: 'اشرح الفائدة التشغيلية أو الأمنية للمقترح في التطبيق…',
    propKindLabel: 'تصنيف المقترح',
    propTrackLabel: 'مسار الاعتماد',
    propKinds: {
      feature_upgrade: 'إضافة ميزة أو وكيل جديد',
      fee_router_policy: 'تحسين توجيه الرسوم',
      security_guard: 'تعزيز أمني وسيبراني',
      node_optimization: 'تحسين أداء البلوك تشين والعقدة',
    },
    submitPropBtn: 'طرح المقترح للتصويت',
    authNeededNote: 'لتسجيل تصويت حقيقي فريد (صوت واحد لكل حساب)، افتح التطبيق داخل Pi Browser وسجّل الدخول.',
    teamNote: 'إعداد رمز الفريق يُشفّر خادمياً بخوارزمية scrypt ولا يُخزّن أبداً في المتصفح الدائم.',
    originAuto: 'مُولّد تلقائياً من القياس الحي',
    originSeed: 'سياسة أساسية',
    originCommunity: 'مقترح مجتمع / مستخدم',
    loadingText: 'جارٍ فحص البلوك تشين وحالة الحوكمة…',
    connectedLabel: 'متصل وآمن',
    standbyLabel: 'وضع التجربة المحلية الآمن',
  },
  en: {
    title: 'Live Blockchain Telemetry & Dual-Track Governance',
    subtitle: 'Monitors Horizon fees, block close intervals, transaction failure rates, and manages verified Pioneer Voting alongside the Team Activation Console.',
    refreshBtn: 'Inspect Chain Now',
    healthLabel: 'System Health',
    horizonFeeLabel: 'Live Network Fee',
    mcpLabel: 'Cloud Service Gateway',
    ledgerLabel: 'Private Ledger Store',
    healthStates: {
      optimal: 'Optimal & Stable',
      monitoring: 'Active Monitoring',
      degraded: 'Degraded Reachability',
    },
    nodeHeading: 'Live Blockchain & Horizon Node Telemetry (Pi Testnet)',
    latestBlockLabel: 'Latest Ledger & Protocol',
    txSampledLabel: 'Tx & Operations (5 Ledgers)',
    failedRateLabel: 'Failed Tx Rate',
    avgCloseLabel: 'Avg Block Close Interval',
    loadGradeLabel: 'Network Load Grade',
    loadGrades: {
      steady: 'Steady',
      active_throughput: 'High Throughput',
      elevated_pressure: 'Elevated Pressure',
      unavailable: 'Unavailable',
    },
    trackPioneer: 'Pioneer Vote (One-Vote-Per-UID)',
    trackTeam: 'Team Urgent Console (Credential Gated)',
    statuses: {
      voting: 'Open for Voting',
      staged_rollout: 'Staged Rollout',
      activated: 'Activated',
    },
    voteForBtn: 'Vote For (Pi Auth)',
    voteAgainstBtn: 'Flag Concern (Pi Auth)',
    stageBtn: 'Stage Rollout',
    activateBtn: 'Approve & Activate',
    teamConsoleHeading: 'Team Urgent Activation Console',
    claimDesc: 'No Team Console passcode has been initialized yet. Set an initial 8+ character team passcode on the server to protect urgent rollouts (optional server secret configuration always takes precedence).',
    claimPlaceholder: 'Create Team Console passcode (8+ chars)…',
    claimBtn: 'Initialize Team Passcode',
    unlockDesc: 'Enter the Team Console passcode (kept strictly in session memory) to stage or activate proposals.',
    unlockPlaceholder: 'Enter Team Console passcode…',
    unlockBtn: 'Unlock Console',
    unlockedBadge: 'Team Console Unlocked for This Session',
    lockBtn: 'Lock Console',
    newPropToggle: 'Create New Feature or Upgrade Proposal',
    propTitlePh: 'Proposal title (e.g., Add automated liquidity monitor)…',
    propSummaryPh: 'Describe the security, speed, or user-value improvement…',
    propKindLabel: 'Category',
    propTrackLabel: 'Rollout Track',
    propKinds: {
      feature_upgrade: 'New Feature / Agent',
      fee_router_policy: 'Fee Routing Policy',
      security_guard: 'Cybersecurity Guard',
      node_optimization: 'Blockchain & Node Tuning',
    },
    submitPropBtn: 'Submit Proposal for Voting',
    authNeededNote: 'Verified votes require a Pi Browser Bearer session to enforce one-vote-per-UID Sybil protection.',
    teamNote: 'Team credentials are scrypt-hashed server-side and never written to browser storage.',
    originAuto: 'Auto-Generated from Live Telemetry',
    originSeed: 'Baseline Policy',
    originCommunity: 'Community / User Submission',
    loadingText: 'Checking live blockchain telemetry and proposals…',
    connectedLabel: 'Connected',
    standbyLabel: 'Safe Runtime Standby',
  },
  fr: {
    title: 'Télémétrie Blockchain & Gouvernance Double Voie',
    subtitle: 'Surveille les frais Horizon, les blocs et les taux d’échec, et orchestre le Vote Pionnier ainsi que la Console d’Activation Équipe.',
    refreshBtn: 'Inspecter Chaîne',
    healthLabel: 'Santé Système',
    horizonFeeLabel: 'Frais Réseau',
    mcpLabel: 'Passerelle Cloud',
    ledgerLabel: 'Registre Privé',
    healthStates: {
      optimal: 'Optimal',
      monitoring: 'Surveillance Active',
      degraded: 'Accès Dégradé',
    },
    nodeHeading: 'Télémétrie Blockchain & Nœud Horizon (Pi Testnet)',
    latestBlockLabel: 'Dernier Bloc & Protocole',
    txSampledLabel: 'Transactions & Opérations',
    failedRateLabel: 'Taux d’Échec Tx',
    avgCloseLabel: 'Intervalle Moyen de Bloc',
    loadGradeLabel: 'Charge Réseau',
    loadGrades: {
      steady: 'Stable',
      active_throughput: 'Débit Élevé',
      elevated_pressure: 'Pression Élevée',
      unavailable: 'Indisponible',
    },
    trackPioneer: 'Vote Pionnier (Anti-Sybil)',
    trackTeam: 'Console Équipe Urgente',
    statuses: {
      voting: 'Vote Ouvert',
      staged_rollout: 'Déploiement Progressif',
      activated: 'Activé',
    },
    voteForBtn: 'Approuver (Pi Auth)',
    voteAgainstBtn: 'Réserve (Pi Auth)',
    stageBtn: 'Déploiement Progressif',
    activateBtn: 'Approuver & Activer',
    teamConsoleHeading: 'Console d’Activation d’Équipe',
    claimDesc: 'Aucun code d’équipe n’est encore défini sur le serveur. Initialisez un mot de passe (8+ caractères) pour sécuriser les activations urgentes.',
    claimPlaceholder: 'Nouveau mot de passe équipe (8+ car.)…',
    claimBtn: 'Initialiser Code Équipe',
    unlockDesc: 'Saisissez le mot de passe de la Console Équipe (en mémoire session uniquement).',
    unlockPlaceholder: 'Mot de passe équipe…',
    unlockBtn: 'Déverrouiller',
    unlockedBadge: 'Console Équipe Déverrouillée (Session)',
    lockBtn: 'Verrouiller',
    newPropToggle: 'Créer une Nouvelle Proposition',
    propTitlePh: 'Titre de la proposition…',
    propSummaryPh: 'Décrivez l’amélioration proposée…',
    propKindLabel: 'Catégorie',
    propTrackLabel: 'Voie',
    propKinds: {
      feature_upgrade: 'Nouvelle Fonctionnalité',
      fee_router_policy: 'Routage des Frais',
      security_guard: 'Sécurité Cyber',
      node_optimization: 'Optimisation Nœud',
    },
    submitPropBtn: 'Soumettre au Vote',
    authNeededNote: 'Le vote vérifié nécessite une session Pi Browser (/v2/me).',
    teamNote: 'Les accès équipe sont hachés avec scrypt côté serveur et jamais stockés dans le navigateur.',
    originAuto: 'Auto-Généré par Télémétrie',
    originSeed: 'Politique de Base',
    originCommunity: 'Proposition Communauté',
    loadingText: 'Lecture de la télémétrie blockchain…',
    connectedLabel: 'Connecté',
    standbyLabel: 'Veille Locale Sécurisée',
  },
  id: {
    title: 'Telemetri Blockchain Langsung & Tata Kelola Dua Jalur',
    subtitle: 'Memantau biaya Horizon, interval blok, rasio transaksi gagal, serta mengelola Voting Pionir dan Konsol Aktivasi Tim.',
    refreshBtn: 'Periksa Chain',
    healthLabel: 'Kesehatan Sistem',
    horizonFeeLabel: 'Biaya Jaringan',
    mcpLabel: 'Gateway Layanan Cloud',
    ledgerLabel: 'Penyimpanan Privat',
    healthStates: {
      optimal: 'Optimal',
      monitoring: 'Pemantauan Aktif',
      degraded: 'Koneksi Terbatas',
    },
    nodeHeading: 'Telemetri Blockchain & Node Horizon (Pi Testnet)',
    latestBlockLabel: 'Ledger & Protokol Terbaru',
    txSampledLabel: 'Transaksi & Operasi (5 Blok)',
    failedRateLabel: 'Rasio Gagal Tx',
    avgCloseLabel: 'Rata-rata Tutup Blok',
    loadGradeLabel: 'Beban Jaringan',
    loadGrades: {
      steady: 'Stabil',
      active_throughput: 'Trafik Tinggi',
      elevated_pressure: 'Tekanan Meningkat',
      unavailable: 'Tidak Tersedia',
    },
    trackPioneer: 'Voting Pionir (Anti-Sybil)',
    trackTeam: 'Konsol Darurat Tim',
    statuses: {
      voting: 'Voting Terbuka',
      staged_rollout: 'Rilis Bertahap',
      activated: 'Aktif Penuh',
    },
    voteForBtn: 'Setujui (Pi Auth)',
    voteAgainstBtn: 'Catatan (Pi Auth)',
    stageBtn: 'Rilis Bertahap',
    activateBtn: 'Setujui & Aktifkan',
    teamConsoleHeading: 'Konsol Aktivasi Darurat Tim',
    claimDesc: 'Kata sandi Konsol Tim belum diatur di server. Tetapkan sandi awal minimal 8 karakter untuk mengamankan aktivasi tim.',
    claimPlaceholder: 'Buat sandi Konsol Tim (8+ kar.)…',
    claimBtn: 'Tetapkan Sandi Tim',
    unlockDesc: 'Masukkan sandi Konsol Tim (disimpan hanya di memori sesi).',
    unlockPlaceholder: 'Masukkan sandi Konsol Tim…',
    unlockBtn: 'Buka Konsol',
    unlockedBadge: 'Konsol Tim Terbuka untuk Sesi Ini',
    lockBtn: 'Kunci Konsol',
    newPropToggle: 'Buat Proposal Fitur atau Peningkatan Baru',
    propTitlePh: 'Judul proposal…',
    propSummaryPh: 'Jelaskan peningkatan keamanan atau fitur…',
    propKindLabel: 'Kategori',
    propTrackLabel: 'Jalur Aktivasi',
    propKinds: {
      feature_upgrade: 'Fitur / Agen Baru',
      fee_router_policy: 'Kebijakan Rute Biaya',
      security_guard: 'Keamanan Siber',
      node_optimization: 'Optimasi Blockchain & Node',
    },
    submitPropBtn: 'Ajukan Proposal untuk Voting',
    authNeededNote: 'Voting terverifikasi memerlukan sesi Pi Browser (/v2/me).',
    teamNote: 'Kredensial tim di-hash dengan scrypt di server dan tidak disimpan di penyimpanan browser.',
    originAuto: 'Otomatis dari Telemetri',
    originSeed: 'Kebijakan Dasar',
    originCommunity: 'Usulan Komunitas',
    loadingText: 'Memeriksa telemetri blockchain…',
    connectedLabel: 'Terhubung',
    standbyLabel: 'Mode Siaga Lokal Aman',
  },
  vi: {
    title: 'Đo Lường Blockchain Trực Tiếp & Quản Trị Hai Luồng',
    subtitle: 'Theo dõi phí Horizon, chu kỳ đóng khối, tỷ lệ giao dịch lỗi, đồng thời vận hành Bỏ phiếu Pioneer và Bảng điều khiển Đội ngũ.',
    refreshBtn: 'Kiểm Tra Chuỗi',
    healthLabel: 'Trạng Thái Hệ Thống',
    horizonFeeLabel: 'Phí Mạng Trực Tiếp',
    mcpLabel: 'Cổng Dịch Vụ Cloud',
    ledgerLabel: 'Kho Lưu Trữ Riêng',
    healthStates: {
      optimal: 'Tối Ưu & Ổn Định',
      monitoring: 'Đang Giám Sát',
      degraded: 'Kết Nối Hạn Chế',
    },
    nodeHeading: 'Đo Lường Blockchain & Nút Horizon (Pi Testnet)',
    latestBlockLabel: 'Khối & Giao Thức Mới Nhất',
    txSampledLabel: 'Giao Dịch & Tác Vụ (5 Khối)',
    failedRateLabel: 'Tỷ Lệ Giao Dịch Lỗi',
    avgCloseLabel: 'Thời Gian Đóng Khối TB',
    loadGradeLabel: 'Tải Mạng Lưới',
    loadGrades: {
      steady: 'Ổn Định',
      active_throughput: 'Lưu Lượng Cao',
      elevated_pressure: 'Áp Lực Tăng',
      unavailable: 'Không Khả Dụng',
    },
    trackPioneer: 'Bỏ Phiếu Pioneer (Chống Sybil)',
    trackTeam: 'Bảng Điều Khiển Khẩn Cấp Đội Ngũ',
    statuses: {
      voting: 'Đang Mở Bỏ Phiếu',
      staged_rollout: 'Triển Khai Giai Đoạn',
      activated: 'Đã Kích Hoạt',
    },
    voteForBtn: 'Ủng Hộ (Pi Auth)',
    voteAgainstBtn: 'Phản Biện (Pi Auth)',
    stageBtn: 'Triển Khai Giai Đoạn',
    activateBtn: 'Phê Duyệt & Kích Hoạt',
    teamConsoleHeading: 'Bảng Điều Khiển Kích Hoạt Đội Ngũ',
    claimDesc: 'Mật mã Đội ngũ chưa được khởi tạo trên máy chủ. Hãy đặt mật mã ban đầu tối thiểu 8 ký tự để bảo vệ quyền kích hoạt khẩn cấp.',
    claimPlaceholder: 'Tạo mật mã Đội ngũ (8+ ký tự)…',
    claimBtn: 'Khởi Tạo Mật Mã',
    unlockDesc: 'Nhập mật mã Bảng điều khiển Đội ngũ (chỉ giữ trong bộ nhớ phiên).',
    unlockPlaceholder: 'Nhập mật mã Đội ngũ…',
    unlockBtn: 'Mở Khóa Bảng Điều Khiển',
    unlockedBadge: 'Đã Mở Khóa Bảng Điều Khiển Đội Ngũ',
    lockBtn: 'Khóa Lại',
    newPropToggle: 'Tạo Đề Xuất Tính Năng Hoặc Nâng Cấp Mới',
    propTitlePh: 'Tiêu đề đề xuất…',
    propSummaryPh: 'Mô tả lợi ích bảo mật hoặc nâng cấp tính năng…',
    propKindLabel: 'Danh Mục',
    propTrackLabel: 'Luồng Triển Khai',
    propKinds: {
      feature_upgrade: 'Tính Năng / Tác Nhân Mới',
      fee_router_policy: 'Chính Sách Định Tuyến Phí',
      security_guard: 'Bảo Vệ An Ninh Mạng',
      node_optimization: 'Tối Ưu Blockchain & Nút',
    },
    submitPropBtn: 'Gửi Đề Xuất Bỏ Phiếu',
    authNeededNote: 'Bỏ phiếu xác thực cần phiên Pi Browser (/v2/me).',
    teamNote: 'Thông tin đội ngũ được băm bằng scrypt trên máy chủ và không lưu vào bộ nhớ trình duyệt.',
    originAuto: 'Tự Động Từ Đo Lường Thực Tế',
    originSeed: 'Chính Sách Nền',
    originCommunity: 'Đề Xuất Cộng Đồng',
    loadingText: 'Đang đọc thông số blockchain…',
    connectedLabel: 'Đã Kết Nối',
    standbyLabel: 'Chế Độ Chờ An Toàn',
  },
};

export default function GovernanceMonitorPanel({ locale }: { locale: AppLocale }) {
  const copy = GOV_COPY[locale];
  const [data, setData] = useState<GovernanceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState('');

  // Team Console state (never persisted in localStorage)
  const [claimPasscode, setClaimPasscode] = useState('');
  const [adminInput, setAdminInput] = useState('');
  const [unlockedSecret, setUnlockedSecret] = useState('');
  const [adminBusy, setAdminBusy] = useState(false);

  // New proposal builder
  const [showNewForm, setShowNewForm] = useState(false);
  const [propTitle, setPropTitle] = useState('');
  const [propSummary, setPropSummary] = useState('');
  const [propKind, setPropKind] = useState('feature_upgrade');
  const [propTrack, setPropTrack] = useState<'pioneer_vote' | 'team_urgent'>('pioneer_vote');
  const [creatingProp, setCreatingProp] = useState(false);

  const loadGovernance = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/governance?locale=${locale}`, { cache: 'no-store' });
      const payload = (await res.json()) as GovernanceResponse;
      if (res.ok) setData(payload);
    } finally {
      setLoading(false);
    }
  }, [locale]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadGovernance();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadGovernance]);

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage('');
    setAdminBusy(true);
    try {
      const res = await fetch('/api/governance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'claim_team_admin',
          passcode: claimPasscode,
        }),
      });
      const result = await res.json();
      if (!res.ok) {
        setStatusMessage(result.error || 'Unable to claim Team Console.');
        return;
      }
      setUnlockedSecret(claimPasscode.trim());
      setClaimPasscode('');
      setStatusMessage(copy.unlockedBadge);
      await loadGovernance();
    } catch {
      setStatusMessage('Request failed.');
    } finally {
      setAdminBusy(false);
    }
  };

  const handleUnlockSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminInput.trim()) return;
    setUnlockedSecret(adminInput.trim());
    setAdminInput('');
    setStatusMessage(copy.unlockedBadge);
  };

  const handleTeamActivate = async (
    proposalId: string,
    targetStatus: 'staged_rollout' | 'activated'
  ) => {
    setStatusMessage('');
    setAdminBusy(true);
    try {
      const res = await fetch('/api/governance', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-governance-admin-key': unlockedSecret,
        },
        body: JSON.stringify({
          action: 'team_activate',
          proposalId,
          targetStatus,
        }),
      });
      const result = await res.json();
      if (!res.ok) {
        setStatusMessage(result.error || 'Authorization rejected.');
        if (res.status === 403) setUnlockedSecret('');
        return;
      }
      setStatusMessage(`${proposalId} → ${copy.statuses[targetStatus] ?? targetStatus}`);
      await loadGovernance();
    } catch {
      setStatusMessage('Update failed.');
    } finally {
      setAdminBusy(false);
    }
  };

  const handleCreateProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage('');
    setCreatingProp(true);
    try {
      const res = await fetch('/api/governance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_proposal',
          title: propTitle,
          summary: propSummary,
          kind: propKind,
          activationTrack: propTrack,
        }),
      });
      const result = await res.json();
      if (!res.ok) {
        setStatusMessage(result.error || 'Invalid proposal.');
        return;
      }
      setPropTitle('');
      setPropSummary('');
      setShowNewForm(false);
      setStatusMessage(result.proposal?.title || 'Proposal created.');
      await loadGovernance();
    } catch {
      setStatusMessage('Failed to submit proposal.');
    } finally {
      setCreatingProp(false);
    }
  };

  const handlePioneerVote = async (proposalId: string, direction: 'for' | 'against') => {
    setStatusMessage('');
    if (typeof window === 'undefined' || !window.Pi) {
      setStatusMessage(copy.authNeededNote);
      return;
    }
    try {
      await initializePiSdk();
      const auth = await window.Pi.authenticate(['username'], () => undefined);
      const res = await fetch('/api/governance', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${auth.accessToken}`,
        },
        body: JSON.stringify({ action: 'pioneer_vote', proposalId, direction }),
      });
      const result = await res.json();
      if (!res.ok) {
        setStatusMessage(result.error || 'Vote rejected.');
        return;
      }
      setStatusMessage(`${proposalId}: ${direction} recorded (${result.voterUid}).`);
      await loadGovernance();
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : copy.authNeededNote);
    }
  };

  const chain = data?.blockchainTelemetry;
  const authMode = data?.adminAuthStatus?.mode ?? 'unclaimed';

  return (
    <div className="space-y-5">
      <section className="rounded-lg border border-[#2B2856] bg-[#101124] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2B2856] pb-3.5">
          <div>
            <div className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-[#4ADE80]" aria-hidden="true" />
              <h3 className="text-base font-bold text-white">{copy.title}</h3>
            </div>
            <p className="mt-1 text-xs text-[#CBD5E1]">{copy.subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowNewForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#7C3AED] bg-[#7C3AED]/20 px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#7C3AED]/35"
            >
              <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.newPropToggle}</span>
            </button>
            <button
              type="button"
              onClick={() => void loadGovernance()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#312E81] bg-[#0C0D16] px-3 py-1.5 text-xs font-semibold text-[#E0E7FF] hover:border-[#7C3AED] disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>{copy.refreshBtn}</span>
            </button>
          </div>
        </div>

        {/* Core System Telemetry */}
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4 text-xs tabular-nums">
          <div className="rounded border border-[#1E1B4B] bg-[#0C0D16] p-3">
            <div className="text-[11px] text-[#A5B4FC]">{copy.healthLabel}</div>
            <div className="mt-1 text-sm font-bold text-[#4ADE80]">
              {copy.healthStates[data?.telemetry.healthState ?? ''] ?? data?.telemetry.healthState ?? '—'}
            </div>
            <div className="mt-0.5 font-latin-math text-[10px] text-[#CBD5E1]">
              {data?.telemetry.horizonLatencyMs ?? 0}ms Horizon
            </div>
          </div>
          <div className="rounded border border-[#1E1B4B] bg-[#0C0D16] p-3">
            <div className="text-[11px] text-[#A5B4FC]">{copy.horizonFeeLabel}</div>
            <div className="mt-1 font-latin-math text-base font-bold text-[#C084FC]">
              {data?.telemetry.horizonBaseFeePi ?? '0.01'} Pi
            </div>
            <div className="mt-0.5 font-latin-math text-[10px] text-[#CBD5E1]">
              {data?.telemetry.horizonBaseFeeStroops ?? '100000'} stroops
            </div>
          </div>
          <div className="rounded border border-[#1E1B4B] bg-[#0C0D16] p-3">
            <div className="text-[11px] text-[#A5B4FC]">{copy.mcpLabel}</div>
            <div className="mt-1 text-sm font-bold text-white">
              {copy.standbyLabel}
            </div>
            <div className="mt-0.5 text-[10px] text-[#A5B4FC]">Testnet Safe</div>
          </div>
          <div className="rounded border border-[#1E1B4B] bg-[#0C0D16] p-3">
            <div className="text-[11px] text-[#A5B4FC]">{copy.ledgerLabel}</div>
            <div className="mt-1 text-sm font-bold text-white">
              {data?.telemetry.supabaseReady ? copy.connectedLabel : copy.standbyLabel}
            </div>
            <div className="mt-0.5 text-[10px] text-[#A5B4FC]">Strict RLS</div>
          </div>
        </div>

        {/* Live Blockchain & Node Telemetry Strip */}
        {chain && (
          <div className="mt-4 rounded border border-[#1E1B4B] bg-[#0C0D16] p-3.5 text-xs">
            <div className="flex items-center gap-2 font-bold text-white mb-2.5">
              <Cpu className="h-4 w-4 text-[#C084FC]" aria-hidden="true" />
              <span>{copy.nodeHeading}</span>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5 tabular-nums">
              <div>
                <div className="text-[10px] text-[#A5B4FC]">{copy.latestBlockLabel}</div>
                <div className="mt-0.5 font-bold text-white">
                  <span className="font-latin-math">
                    {chain.latestSequence ? `#${chain.latestSequence}` : '—'}
                    {chain.protocolVersion ? ` (v${chain.protocolVersion})` : ''}
                  </span>
                </div>
              </div>
              <div>
                <div className="text-[10px] text-[#A5B4FC]">{copy.txSampledLabel}</div>
                <div className="mt-0.5 font-bold text-[#4ADE80]">
                  <span className="font-latin-math">
                    {chain.totalTransactionsSampled} / {chain.operationCountSampled} ops
                  </span>
                </div>
              </div>
              <div>
                <div className="text-[10px] text-[#A5B4FC]">{copy.failedRateLabel}</div>
                <div className="mt-0.5 font-bold text-[#FBBF24]">
                  <span className="font-latin-math">
                    {chain.failureRatePct}% ({chain.failedTransactionsSampled})
                  </span>
                </div>
              </div>
              <div>
                <div className="text-[10px] text-[#A5B4FC]">{copy.avgCloseLabel}</div>
                <div className="mt-0.5 font-bold text-white">
                  <span className="font-latin-math">
                    {chain.avgCloseSeconds !== null ? `${chain.avgCloseSeconds}s` : '—'}
                  </span>
                </div>
              </div>
              <div>
                <div className="text-[10px] text-[#A5B4FC]">{copy.loadGradeLabel}</div>
                <div className="mt-0.5 font-bold text-[#C084FC]">
                  {copy.loadGrades[chain.loadGrade] ?? chain.loadGrade}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Create New Proposal Form */}
        {showNewForm && (
          <form
            onSubmit={(e) => void handleCreateProposal(e)}
            className="mt-4 rounded border border-[#312E81] bg-[#0C0D16] p-4 text-xs space-y-3"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                minLength={4}
                maxLength={160}
                value={propTitle}
                onChange={(e) => setPropTitle(e.target.value)}
                placeholder={copy.propTitlePh}
                className="rounded border border-[#312E81] bg-[#101124] px-3 py-2 text-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  aria-label={copy.propKindLabel}
                  value={propKind}
                  onChange={(e) => setPropKind(e.target.value)}
                  className="rounded border border-[#312E81] bg-[#101124] px-2.5 py-2 text-white"
                >
                  {Object.entries(copy.propKinds).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
                <select
                  aria-label={copy.propTrackLabel}
                  value={propTrack}
                  onChange={(e) =>
                    setPropTrack(e.target.value === 'team_urgent' ? 'team_urgent' : 'pioneer_vote')
                  }
                  className="rounded border border-[#312E81] bg-[#101124] px-2.5 py-2 text-white"
                >
                  <option value="pioneer_vote">{copy.trackPioneer}</option>
                  <option value="team_urgent">{copy.trackTeam}</option>
                </select>
              </div>
            </div>
            <textarea
              rows={2}
              required
              minLength={10}
              maxLength={600}
              value={propSummary}
              onChange={(e) => setPropSummary(e.target.value)}
              placeholder={copy.propSummaryPh}
              className="w-full rounded border border-[#312E81] bg-[#101124] px-3 py-2 text-white"
            />
            <button
              type="submit"
              disabled={creatingProp}
              className="rounded bg-[#7C3AED] px-4 py-2 font-semibold text-white hover:bg-[#6D28D9] disabled:opacity-50"
            >
              {copy.submitPropBtn}
            </button>
          </form>
        )}

        {/* Team Urgent Console (First-Run Claim OR Unlock Session) */}
        <div className="mt-4 rounded border border-[#2B2856] bg-[#0C0D16] p-4 text-xs space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold text-white">
              <KeyRound className="h-4 w-4 text-[#C084FC]" aria-hidden="true" />
              <span>{copy.teamConsoleHeading}</span>
            </div>
            {unlockedSecret && (
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#4ADE80]">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{copy.unlockedBadge}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setUnlockedSecret('')}
                  className="rounded border border-[#312E81] px-2 py-0.5 text-[11px] text-[#A5B4FC] hover:text-white"
                >
                  {copy.lockBtn}
                </button>
              </div>
            )}
          </div>

          {!unlockedSecret && authMode === 'unclaimed' && (
            <form onSubmit={(e) => void handleClaimAdmin(e)} className="space-y-2">
              <p className="text-[11px] text-[#CBD5E1]">{copy.claimDesc}</p>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="password"
                  required
                  minLength={8}
                  value={claimPasscode}
                  onChange={(e) => setClaimPasscode(e.target.value)}
                  placeholder={copy.claimPlaceholder}
                  className="min-w-[240px] flex-1 rounded border border-[#312E81] bg-[#101124] px-3 py-1.5 text-white"
                />
                <button
                  type="submit"
                  disabled={adminBusy}
                  className="inline-flex items-center gap-1.5 rounded bg-[#7C3AED] px-3.5 py-1.5 font-semibold text-white hover:bg-[#6D28D9] disabled:opacity-50"
                >
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{copy.claimBtn}</span>
                </button>
              </div>
            </form>
          )}

          {!unlockedSecret && authMode !== 'unclaimed' && (
            <form onSubmit={handleUnlockSession} className="space-y-2">
              <p className="text-[11px] text-[#CBD5E1]">{copy.unlockDesc}</p>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="password"
                  required
                  value={adminInput}
                  onChange={(e) => setAdminInput(e.target.value)}
                  placeholder={copy.unlockPlaceholder}
                  className="min-w-[240px] flex-1 rounded border border-[#312E81] bg-[#101124] px-3 py-1.5 text-white"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded border border-[#4ADE80]/60 bg-[#16A34A]/20 px-3.5 py-1.5 font-semibold text-[#4ADE80] hover:bg-[#16A34A]/30"
                >
                  <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{copy.unlockBtn}</span>
                </button>
              </div>
            </form>
          )}
        </div>

        {statusMessage && (
          <p role="status" className="mt-3 rounded border border-[#312E81] bg-[#0C0D16] px-3 py-2 text-xs text-[#FBBF24]">
            {statusMessage}
          </p>
        )}

        {/* Proposals */}
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {loading && !data ? (
            <p className="text-xs text-[#A5B4FC]">{copy.loadingText}</p>
          ) : (
            (data?.proposals ?? []).map((prop) => {
              const pct = Math.min(100, Math.round((prop.votesFor / prop.quorumRequired) * 100));
              const originLabel =
                prop.origin === 'auto_telemetry_monitor'
                  ? copy.originAuto
                  : prop.origin === 'community_submission'
                    ? copy.originCommunity
                    : copy.originSeed;
              return (
                <article
                  key={prop.id}
                  className="rounded border border-[#1E1B4B] bg-[#0C0D16] p-4 text-xs space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] text-[#C084FC]">{originLabel}</span>
                    <span className="text-[11px] font-semibold text-[#4ADE80]">
                      {copy.statuses[prop.status] ?? prop.status}
                    </span>
                  </div>
                  <h4 className="font-bold text-white">{prop.title}</h4>
                  <p className="leading-relaxed text-[#CBD5E1]">{prop.summary}</p>
                  <div className="flex items-center justify-between text-[11px] text-[#A5B4FC] tabular-nums">
                    <span>
                      {prop.activationTrack === 'team_urgent' ? copy.trackTeam : copy.trackPioneer}
                    </span>
                    <span className="font-latin-math">
                      {prop.votesFor}/{prop.quorumRequired} ({pct}%) · -{prop.votesAgainst}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => void handlePioneerVote(prop.id, 'for')}
                      className="inline-flex items-center gap-1 rounded border border-[#16A34A]/60 bg-[#16A34A]/15 px-3 py-1.5 font-semibold text-[#4ADE80] hover:bg-[#16A34A]/25"
                    >
                      <Vote className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{copy.voteForBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handlePioneerVote(prop.id, 'against')}
                      className="rounded border border-[#E11D48]/50 bg-[#2D0A18] px-3 py-1.5 font-semibold text-[#FDA4AF] hover:bg-[#E11D48]/25"
                    >
                      {copy.voteAgainstBtn}
                    </button>
                    {unlockedSecret && (
                      <>
                        <button
                          type="button"
                          disabled={adminBusy}
                          onClick={() => void handleTeamActivate(prop.id, 'staged_rollout')}
                          className="rounded border border-[#7C3AED]/60 bg-[#7C3AED]/20 px-2.5 py-1.5 font-semibold text-[#E0E7FF] hover:bg-[#7C3AED]/35 disabled:opacity-50"
                        >
                          {copy.stageBtn}
                        </button>
                        <button
                          type="button"
                          disabled={adminBusy}
                          onClick={() => void handleTeamActivate(prop.id, 'activated')}
                          className="rounded border border-[#FBBF24]/50 bg-[#FBBF24]/15 px-2.5 py-1.5 font-semibold text-[#FBBF24] hover:bg-[#FBBF24]/25 disabled:opacity-50"
                        >
                          {copy.activateBtn}
                        </button>
                      </>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 text-[11px] text-[#A5B4FC]">
          <div className="flex items-center gap-2 rounded border border-[#1E1B4B] bg-[#0C0D16] p-2.5">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#4ADE80]" aria-hidden="true" />
            <span>{copy.authNeededNote}</span>
          </div>
          <div className="flex items-center gap-2 rounded border border-[#1E1B4B] bg-[#0C0D16] p-2.5">
            <Lock className="h-4 w-4 shrink-0 text-[#C084FC]" aria-hidden="true" />
            <span>{copy.teamNote}</span>
          </div>
        </div>
      </section>
    </div>
  );
}
