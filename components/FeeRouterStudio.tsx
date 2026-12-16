'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { ArrowRightLeft, Coins, RefreshCw, ShieldCheck, FileCode2 } from 'lucide-react';
import { AppLocale } from '@/lib/types';

interface RouterPayload {
  network: string;
  onChainMinimumPi: string;
  horizon: {
    status: string;
    baseFeeStroops: string;
    ledgerSequence: string | null;
    latencyMs: number;
  };
  routing: {
    route: 'direct_onchain' | 'prepaid_credit_debit' | 'prepaid_topup_required' | 'x402_batch_voucher';
    onChainEligible: boolean;
    pricePi: string;
    priceStroops: string;
    estimatedBaseFeeStroops: string;
    estimatedBaseFeePi: string;
    totalEstimatedUserOutflowPi: string;
    feeToPricePct: number;
    executionMethod: string;
    piCreatePaymentAcceptsFeeParam: boolean;
    recommendedTopupPackPi: string | null;
    batchThresholdPi: string | null;
    operationsPerBatch: string;
    overheadAtBatchPct: number;
  };
  xdrSpec: {
    networkPassphrase: string;
    builderOptions: { fee: string; memo: string; timeoutSeconds: number };
    hardcodedFeeUsed: boolean;
    codeSnippet: string;
  };
}

const FEE_ROUTER_COPY: Record<
  AppLocale,
  {
    title: string;
    subtitle: string;
    horizonLedger: string;
    liveBaseFee: string;
    onChainMin: string;
    priceInputLabel: string;
    microModeLabel: string;
    modePrepaid: string;
    modeVoucher: string;
    prepaidBalLabel: string;
    refreshBtn: string;
    routeLabel: string;
    routes: Record<RouterPayload['routing']['route'], string>;
    methodLabel: string;
    methods: Record<string, string>;
    operationsLabel: string;
    overheadLabel: string;
    topupRecLabel: string;
    directNoTopup: string;
    sdkPolicyNote: string;
    xdrTitle: string;
    toggleTechShow: string;
    toggleTechHide: string;
    loadingText: string;
    errorText: string;
  }
> = {
  ar: {
    title: 'محرك التوجيه التلقائي للرسوم والمعاملات (Pi-Only Fee Router)',
    subtitle: 'يقرأ رسوم Horizon الحية ويوجّه أي سعر تلقائياً: >= 0.01 Pi على السلسلة، أو < 0.01 Pi عبر الرصيد المسبق أو قسائم التجميع.',
    horizonLedger: 'دفتر Pi Testnet الحالي',
    liveBaseFee: 'رسوم الشبكة الحية (Horizon)',
    onChainMin: 'الحد الأدنى للمعاملة على السلسلة',
    priceInputLabel: 'سعر الخدمة المخصص بـ Pi (حتى 7 خانات عشرية)',
    microModeLabel: 'استراتيجية المبالغ الدقيقة (< 0.01 Pi)',
    modePrepaid: 'خصم رصيد مسبق (شحن مجمّع 0.1 / 1 Pi)',
    modeVoucher: 'قسائم تجميع x402 خارج السلسلة',
    prepaidBalLabel: 'رصيد المعاينة المسبق (Pi)',
    refreshBtn: 'قراءة Horizon وإعادة التوجيه',
    routeLabel: 'قرار التوجيه التلقائي',
    routes: {
      direct_onchain: 'توجيه مباشر على السلسلة عبر Pi.createPayment',
      prepaid_credit_debit: 'خصم فوري من الرصيد المسبق (0 رسوم غاز إضافية)',
      prepaid_topup_required: 'شحن رصيد مجمّع أولاً (0.1 أو 1 Pi) لتغطية الطلبات الدقيقة',
      x402_batch_voucher: 'إصدار قسيمة تجميع x402 خارج السلسلة للتسوية المجمّعة',
    },
    methodLabel: 'مسار التنفيذ',
    methods: {
      'Pi.createPayment': 'تسوية فورية على السلسلة عبر محفظة Pi',
      'prepaid_credit_ledger': 'دفتر الرصيد المجمّع المسبق',
      'x402_offchain_voucher': 'قسيمة تجميع ذكية خارج السلسلة',
    },
    operationsLabel: 'عدد العمليات لبلوغ عتبة التسوية',
    overheadLabel: 'نسبة الرسوم عند التسوية المجمّعة',
    topupRecLabel: 'حزمة الشحن المقترحة',
    directNoTopup: 'تنفيذ مباشر (>= 0.01 Pi)',
    sdkPolicyNote: 'ضبط صارم: معاملات المحفظة تطبق الحد الأدنى للشبكة تلقائياً عند التوقيع ولا يمكن خفضه برمجياً.',
    xdrTitle: 'المواصفة التقنية لبناء المعاملة (للمطورين)',
    toggleTechShow: 'عرض المواصفة التقنية للمطورين',
    toggleTechHide: 'إخفاء المواصفة التقنية',
    loadingText: 'جارٍ فحص Horizon وحساب مسار التوجيه…',
    errorText: 'تعذر احتساب التوجيه. تحقق من أن القيمة أكبر من 0 وبحد أقصى 7 خانات عشرية.',
  },
  en: {
    title: 'Automatic Fee & Transaction Routing Engine (Pi-Only)',
    subtitle: 'Queries live Horizon base_fee_in_stroops and routes any Pi price automatically: >= 0.01 Pi direct on-chain, or < 0.01 Pi off-chain via prepaid credit or x402 batch vouchers.',
    horizonLedger: 'Latest Testnet Ledger',
    liveBaseFee: 'Live Horizon Base Fee',
    onChainMin: 'On-Chain Minimum Floor',
    priceInputLabel: 'Custom Developer Price in Pi (up to 7 decimals)',
    microModeLabel: 'Micro-Price Strategy (< 0.01 Pi)',
    modePrepaid: 'Prepaid Credit Ledger (0.1 / 1 Pi Top-Up)',
    modeVoucher: 'x402 Off-Chain Batch Voucher',
    prepaidBalLabel: 'Preview Prepaid Balance (Pi)',
    refreshBtn: 'Fetch Horizon & Route',
    routeLabel: 'Automatic Route Selected',
    routes: {
      direct_onchain: 'Direct On-Chain Execution via Pi.createPayment',
      prepaid_credit_debit: 'Instant Prepaid Credit Debit (Zero Per-Call Gas)',
      prepaid_topup_required: 'Prepaid Top-Up Pack Recommended (0.1 or 1 Pi)',
      x402_batch_voucher: 'Queued x402 Off-Chain Batch Voucher Settlement',
    },
    methodLabel: 'Execution Channel',
    methods: {
      'Pi.createPayment': 'Direct Wallet On-Chain Settlement',
      'prepaid_credit_ledger': 'Prepaid Batch Credit Ledger',
      'x402_offchain_voucher': 'Queued Micro-Batch Voucher',
    },
    operationsLabel: 'Micro-Calls per Batch Settlement',
    overheadLabel: 'Fee Overhead at Batch Threshold',
    topupRecLabel: 'Recommended Top-Up Pack',
    directNoTopup: 'Direct (>= 0.01 Pi)',
    sdkPolicyNote: 'Pi wallet enforces the live network fee floor automatically at signing time.',
    xdrTitle: 'Technical Transaction Spec (Developers)',
    toggleTechShow: 'Show Technical Builder Spec',
    toggleTechHide: 'Hide Technical Spec',
    loadingText: 'Reading Horizon ledger and computing transaction route…',
    errorText: 'Unable to route amount. Enter a positive decimal Pi value with <= 7 decimal digits.',
  },
  fr: {
    title: 'Moteur de Routage Automatique des Frais & Transactions (Pi Uniquement)',
    subtitle: 'Interroge base_fee_in_stroops sur Horizon et route automatiquement : >= 0,01 Pi sur chaîne ou < 0,01 Pi via solde prépayé / bons x402.',
    horizonLedger: 'Dernier Registre Testnet',
    liveBaseFee: 'Frais de Base Horizon',
    onChainMin: 'Plancher Minimum Sur Chaîne',
    priceInputLabel: 'Prix Développeur Personnalisé (max 7 décimales)',
    microModeLabel: 'Stratégie Micro-Prix (< 0,01 Pi)',
    modePrepaid: 'Crédit Prépayé (Recharge 0,1 / 1 Pi)',
    modeVoucher: 'Bon de Lot Hors-Chaîne x402',
    prepaidBalLabel: 'Solde Prépayé Aperçu (Pi)',
    refreshBtn: 'Actualiser Horizon',
    routeLabel: 'Itinéraire Sélectionné',
    routes: {
      direct_onchain: 'Paiement Direct Sur Chaîne via Pi.createPayment',
      prepaid_credit_debit: 'Débit Instantané sur Crédit Prépayé',
      prepaid_topup_required: 'Recharge Prépayée Requise (0,1 ou 1 Pi)',
      x402_batch_voucher: 'Bon de Lot x402 Hors-Chaîne en File',
    },
    methodLabel: 'Canal d’Exécution',
    methods: {
      'Pi.createPayment': 'Règlement Direct Sur Chaîne',
      'prepaid_credit_ledger': 'Registre de Crédit Prépayé',
      'x402_offchain_voucher': 'Bon de Regroupement Micro-Appels',
    },
    operationsLabel: 'Appels par Lot de Règlement',
    overheadLabel: 'Frais Effectifs au Seuil de Lot',
    topupRecLabel: 'Pack de Recharge Suggéré',
    directNoTopup: 'Direct (>= 0,01 Pi)',
    sdkPolicyNote: 'Le portefeuille applique automatiquement le plancher de frais réseau lors de la signature.',
    xdrTitle: 'Spécification Technique (Développeurs)',
    toggleTechShow: 'Afficher Spécification Technique',
    toggleTechHide: 'Masquer Spécification Technique',
    loadingText: 'Lecture d’Horizon et calcul du routage…',
    errorText: 'Montant invalide. Saisissez un décimal positif (<= 7 décimales).',
  },
  id: {
    title: 'Mesin Rute Biaya & Transaksi Otomatis (Khusus Pi)',
    subtitle: 'Membaca base_fee Horizon langsung dan mengarahkan harga apa pun otomatis: >= 0.01 Pi on-chain atau < 0.01 Pi via saldo prabayar / voucher batch x402.',
    horizonLedger: 'Ledger Testnet Terbaru',
    liveBaseFee: 'Biaya Dasar Horizon Langsung',
    onChainMin: 'Batas Minimum On-Chain',
    priceInputLabel: 'Harga Kustom Pengembang dalam Pi (maks 7 desimal)',
    microModeLabel: 'Strategi Harga Mikro (< 0.01 Pi)',
    modePrepaid: 'Saldo Prabayar (Isi Ulang 0.1 / 1 Pi)',
    modeVoucher: 'Voucher Batch Off-Chain x402',
    prepaidBalLabel: 'Pratinjau Saldo Prabayar (Pi)',
    refreshBtn: 'Ambil Horizon & Rute',
    routeLabel: 'Rute Otomatis Dipilih',
    routes: {
      direct_onchain: 'Eksekusi On-Chain Langsung via Pi.createPayment',
      prepaid_credit_debit: 'Debit Saldo Prabayar Instan (Tanpa Gas Tambahan)',
      prepaid_topup_required: 'Perlu Isi Ulang Saldo Prabayar (0.1 atau 1 Pi)',
      x402_batch_voucher: 'Antrean Voucher Batch Off-Chain x402',
    },
    methodLabel: 'Kanal Eksekusi',
    methods: {
      'Pi.createPayment': 'Penyelesaian Langsung On-Chain',
      'prepaid_credit_ledger': 'Saldo Prabayar Terpadu',
      'x402_offchain_voucher': 'Voucher Batch Off-Chain',
    },
    operationsLabel: 'Panggilan Mikro per Batch',
    overheadLabel: 'Rasio Biaya saat Ambang Batch',
    topupRecLabel: 'Paket Top-Up Disarankan',
    directNoTopup: 'Langsung (>= 0.01 Pi)',
    sdkPolicyNote: 'Dompet Pi otomatis menerapkan batas biaya jaringan minimum saat tanda tangan.',
    xdrTitle: 'Spesifikasi Teknis (Pengembang)',
    toggleTechShow: 'Tampilkan Spesifikasi Teknis',
    toggleTechHide: 'Sembunyikan Spesifikasi Teknis',
    loadingText: 'Membaca Horizon dan menghitung rute transaksi…',
    errorText: 'Nominal tidak valid. Masukkan angka desimal Pi positif (maks 7 desimal).',
  },
  vi: {
    title: 'Bộ Định Tuyến Phí & Giao Dịch Tự Động (Chỉ Dùng Pi)',
    subtitle: 'Đọc base_fee Horizon trực tiếp và định tuyến mọi mức giá: >= 0,01 Pi trực tiếp trên chuỗi, hoặc < 0,01 Pi qua số dư trả trước / phiếu gộp x402.',
    horizonLedger: 'Sổ Cái Testnet Mới Nhất',
    liveBaseFee: 'Phí Nền Horizon Trực Tiếp',
    onChainMin: 'Mức Tối Thiểu Trên Chuỗi',
    priceInputLabel: 'Giá Tùy Chỉnh Bằng Pi (tối đa 7 chữ số thập phân)',
    microModeLabel: 'Chiến Lược Giao Dịch Vi Mô (< 0,01 Pi)',
    modePrepaid: 'Số Dư Trả Trước (Nạp Gói 0,1 / 1 Pi)',
    modeVoucher: 'Phiếu Gộp Lô Ngoài Chuỗi x402',
    prepaidBalLabel: 'Số Dư Trả Trước Thử Nghiệm (Pi)',
    refreshBtn: 'Đọc Horizon & Định Tuyến',
    routeLabel: 'Tuyến Tự Động Được Chọn',
    routes: {
      direct_onchain: 'Thanh Toán Trực Tiếp Trên Chuỗi Qua Pi.createPayment',
      prepaid_credit_debit: 'Trừ Trực Tiếp Số Dư Trả Trước (0 Phí Gas Lẻ)',
      prepaid_topup_required: 'Khuyến Nghị Nạp Gói Trả Trước (0,1 hoặc 1 Pi)',
      x402_batch_voucher: 'Xếp Hàng Phiếu Gộp Lô Ngoài Chuỗi x402',
    },
    methodLabel: 'Kênh Thực Thi',
    methods: {
      'Pi.createPayment': 'Thanh Toán Trực Tiếp Trên Chuỗi',
      'prepaid_credit_ledger': 'Số Dư Trả Trước Tích Hợp',
      'x402_offchain_voucher': 'Phiếu Gộp Lô Ngoài Chuỗi',
    },
    operationsLabel: 'Số Lượt Gọi Mỗi Lô Quyết Toán',
    overheadLabel: 'Tỷ Lệ Phí Tại Ngưỡng Gộp Lô',
    topupRecLabel: 'Gói Nạp Đề Xuất',
    directNoTopup: 'Trực tiếp (>= 0,01 Pi)',
    sdkPolicyNote: 'Ví Pi tự động áp dụng mức phí tối thiểu của mạng lưới khi ký.',
    xdrTitle: 'Đặc Tả Kỹ Thuật (Nhà Phát Triển)',
    toggleTechShow: 'Hiện Đặc Tả Kỹ Thuật',
    toggleTechHide: 'Ẩn Đặc Tả Kỹ Thuật',
    loadingText: 'Đang đọc Horizon và tính toán định tuyến…',
    errorText: 'Giá Pi không hợp lệ. Nhập số dương có tối đa 7 chữ số thập phân.',
  },
};

const QUICK_PRICES = ['0.0000021', '0.0001', '0.005', '0.01', '0.1', '1'];

export default function FeeRouterStudio({ locale }: { locale: AppLocale }) {
  const copy = FEE_ROUTER_COPY[locale];
  const [pricePi, setPricePi] = useState('0.0001');
  const [preferredMicroMode, setPreferredMicroMode] = useState<'prepaid_credit' | 'x402_batch_voucher'>('prepaid_credit');
  const [prepaidBalancePi, setPrepaidBalancePi] = useState('0.1');
  const [data, setData] = useState<RouterPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showTechSpec, setShowTechSpec] = useState(false);

  const calculateRoute = useCallback(async (
    nextPrice = pricePi,
    nextMode = preferredMicroMode,
    nextBalance = prepaidBalancePi
  ) => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({
        pricePi: nextPrice.trim(),
        preferredMicroMode: nextMode,
        prepaidBalancePi: nextBalance.trim() || '0',
      });
      const res = await fetch(`/api/pi/fee-router?${qs.toString()}`, { cache: 'no-store' });
      const payload = await res.json();
      if (!res.ok) {
        setError(payload.error || copy.errorText);
        return;
      }
      setData(payload as RouterPayload);
    } catch {
      setError(copy.errorText);
    } finally {
      setLoading(false);
    }
  }, [copy.errorText, prepaidBalancePi, preferredMicroMode, pricePi]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void calculateRoute();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [calculateRoute]);

  return (
    <div className="space-y-5">
      <section className="rounded-lg border border-[#2B2856] bg-[#101124] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2B2856] pb-3.5">
          <div>
            <div className="flex items-center gap-2">
              <ArrowRightLeft className="h-5 w-5 text-[#C084FC]" aria-hidden="true" />
              <h3 className="text-base font-bold text-white">{copy.title}</h3>
            </div>
            <p className="mt-1 text-xs text-[#CBD5E1]">{copy.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => void calculateRoute()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#312E81] bg-[#0C0D16] px-3 py-1.5 text-xs font-semibold text-[#E0E7FF] hover:border-[#7C3AED] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{copy.refreshBtn}</span>
          </button>
        </div>

        {/* Top Telemetry Strip */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3 tabular-nums">
          <div className="rounded border border-[#1E1B4B] bg-[#0C0D16] p-3">
            <div className="text-[11px] text-[#A5B4FC]">{copy.horizonLedger}</div>
            <div className="mt-1 font-latin-math text-lg font-bold text-white">
              {data?.horizon.ledgerSequence ? `#${data.horizon.ledgerSequence}` : '—'}
            </div>
            <div className="mt-0.5 text-[11px] text-[#4ADE80]">
              {data?.horizon.status ?? '—'} · {data?.horizon.latencyMs ?? 0}ms
            </div>
          </div>
          <div className="rounded border border-[#1E1B4B] bg-[#0C0D16] p-3">
            <div className="text-[11px] text-[#A5B4FC]">{copy.liveBaseFee}</div>
            <div className="mt-1 font-latin-math text-lg font-bold text-[#C084FC]">
              {data?.routing.estimatedBaseFeePi ?? '0.01'} Pi
            </div>
            <div className="mt-0.5 font-latin-math text-[11px] text-[#CBD5E1]">
              {data?.routing.estimatedBaseFeeStroops ?? '100000'} stroops
            </div>
          </div>
          <div className="rounded border border-[#1E1B4B] bg-[#0C0D16] p-3">
            <div className="text-[11px] text-[#A5B4FC]">{copy.onChainMin}</div>
            <div className="mt-1 font-latin-math text-lg font-bold text-white">
              {data?.onChainMinimumPi ?? '0.01'} Pi
            </div>
            <div className="mt-0.5 text-[11px] text-[#A5B4FC]">100,000 stroops</div>
          </div>
        </div>

        {/* Inputs + Decision Matrix */}
        <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-3 text-xs">
            <div>
              <label htmlFor="fee-router-price" className="block font-semibold text-white">
                {copy.priceInputLabel}
              </label>
              <input
                id="fee-router-price"
                type="text"
                dir="ltr"
                value={pricePi}
                onChange={(e) => setPricePi(e.target.value)}
                className="mt-1 w-full rounded border border-[#312E81] bg-[#0C0D16] px-3 py-2 font-latin-math text-sm text-white"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {QUICK_PRICES.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setPricePi(preset);
                      void calculateRoute(preset, preferredMicroMode, prepaidBalancePi);
                    }}
                    className={`rounded border px-2 py-1 font-latin-math text-[11px] transition-colors ${
                      pricePi === preset
                        ? 'border-[#9333EA] bg-[#2E1065] text-white'
                        : 'border-[#312E81] bg-[#0C0D16] text-[#A5B4FC] hover:text-white'
                    }`}
                  >
                    {preset} Pi
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="fee-router-micro-mode" className="block font-semibold text-white">
                {copy.microModeLabel}
              </label>
              <select
                id="fee-router-micro-mode"
                value={preferredMicroMode}
                onChange={(e) => {
                  const val = e.target.value === 'x402_batch_voucher' ? 'x402_batch_voucher' : 'prepaid_credit';
                  setPreferredMicroMode(val);
                  void calculateRoute(pricePi, val, prepaidBalancePi);
                }}
                className="mt-1 w-full rounded border border-[#312E81] bg-[#0C0D16] px-3 py-2 text-xs text-white"
              >
                <option value="prepaid_credit">{copy.modePrepaid}</option>
                <option value="x402_batch_voucher">{copy.modeVoucher}</option>
              </select>
            </div>

            <div>
              <label htmlFor="fee-router-prepaid-bal" className="block font-semibold text-white">
                {copy.prepaidBalLabel}
              </label>
              <input
                id="fee-router-prepaid-bal"
                type="text"
                dir="ltr"
                value={prepaidBalancePi}
                onChange={(e) => setPrepaidBalancePi(e.target.value)}
                className="mt-1 w-full rounded border border-[#312E81] bg-[#0C0D16] px-3 py-2 font-latin-math text-xs text-white"
              />
            </div>

            <div className="flex items-start gap-2 rounded border border-[#1E1B4B] bg-[#0C0D16] p-3 text-[11px] text-[#CBD5E1]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#4ADE80]" aria-hidden="true" />
              <span>{copy.sdkPolicyNote}</span>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-3">
            {error && (
              <p role="alert" className="rounded border border-[#E11D48] bg-[#2D0A18] p-3 text-xs text-[#FDA4AF]">
                {error}
              </p>
            )}

            {loading && !data ? (
              <div className="rounded border border-[#1E1B4B] bg-[#0C0D16] p-6 text-xs text-[#A5B4FC]">
                {copy.loadingText}
              </div>
            ) : data ? (
              <div className="rounded border border-[#2B2856] bg-[#0C0D16] p-4 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E1B4B] pb-2.5">
                  <span className="font-semibold text-[#A5B4FC]">{copy.routeLabel}</span>
                  <span className="font-latin-math font-bold text-white">
                    {data.routing.pricePi} Pi ({data.routing.priceStroops} stroops)
                  </span>
                </div>
                <div className="flex items-center gap-2 text-sm font-bold text-[#4ADE80]">
                  <Coins className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{copy.routes[data.routing.route]}</span>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-1 tabular-nums">
                  <div className="rounded border border-[#1E1B4B] bg-[#101124] p-2.5">
                    <div className="text-[11px] text-[#A5B4FC]">{copy.methodLabel}</div>
                    <div className="mt-1 font-semibold text-white">
                      {copy.methods[data.routing.executionMethod] ?? copy.routes[data.routing.route]}
                    </div>
                  </div>
                  <div className="rounded border border-[#1E1B4B] bg-[#101124] p-2.5">
                    <div className="text-[11px] text-[#A5B4FC]">{copy.operationsLabel}</div>
                    <div className="mt-1 font-latin-math font-semibold text-white">
                      {data.routing.operationsPerBatch}
                    </div>
                  </div>
                  <div className="rounded border border-[#1E1B4B] bg-[#101124] p-2.5">
                    <div className="text-[11px] text-[#A5B4FC]">{copy.overheadLabel}</div>
                    <div className="mt-1 font-latin-math font-semibold text-[#C084FC]">
                      {data.routing.overheadAtBatchPct}%
                    </div>
                  </div>
                  <div className="rounded border border-[#1E1B4B] bg-[#101124] p-2.5">
                    <div className="text-[11px] text-[#A5B4FC]">{copy.topupRecLabel}</div>
                    <div className="mt-1 font-latin-math font-semibold text-white">
                      {data.routing.recommendedTopupPackPi
                        ? `${data.routing.recommendedTopupPackPi} Pi`
                        : copy.directNoTopup}
                    </div>
                  </div>
                </div>
              </div>
            ) : null}

            {data && (
              <div className="rounded border border-[#2B2856] bg-[#0C0D16] p-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-semibold text-white">
                    <FileCode2 className="h-4 w-4 text-[#C084FC]" aria-hidden="true" />
                    <span>{copy.xdrTitle}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowTechSpec((v) => !v)}
                    className="rounded border border-[#312E81] bg-[#101124] px-2.5 py-1 text-[11px] font-semibold text-[#A5B4FC] hover:border-[#7C3AED] hover:text-white"
                  >
                    {showTechSpec ? copy.toggleTechHide : copy.toggleTechShow}
                  </button>
                </div>
                {showTechSpec && (
                  <div className="mt-2.5 border-t border-[#1E1B4B] pt-2">
                    <div className="mb-1.5 font-latin-math text-[11px] text-[#4ADE80]">
                      fee: {data.xdrSpec.builderOptions.fee} stroops
                    </div>
                    <pre
                      dir="ltr"
                      className="max-h-[160px] overflow-auto whitespace-pre-wrap font-latin-math text-[11px] text-[#E0E7FF]"
                    >
                      {data.xdrSpec.codeSnippet}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
