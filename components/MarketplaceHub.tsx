'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Store, Zap, Shield, SlidersHorizontal, Coins, Play } from 'lucide-react';
import { AppLocale } from '@/lib/types';

interface MarketplaceAssetItem {
  slug: string;
  kind: 'mcp_agent' | 'pirc2_contract' | 'subscription_pack';
  visibility: 'private' | 'for_rent' | 'votable';
  pricePi: string;
  capabilityLevel: string;
  creatorHandle: string;
  origin: string;
  title: string;
  summary: string;
  observedSource?: string;
  routing: {
    route: string;
    executionMethod: string;
    overheadAtBatchPct: number;
    recommendedTopupPackPi: string | null;
  };
  stage1Split: {
    creatorPayablePi: string;
    platformClearingPi: string;
    settlementStage: string;
  };
}

const MARKETPLACE_COPY: Record<
  AppLocale,
  {
    title: string;
    subtitle: string;
    concernLabel: string;
    kindLabel: string;
    visLabel: string;
    microModeLabel: string;
    customSimHeading: string;
    customTitlePh: string;
    customPriceLabel: string;
    quoteBtn: string;
    concerns: Record<string, string>;
    kinds: Record<string, string>;
    visibilities: Record<string, string>;
    routeHuman: Record<string, string>;
    modePrepaid: string;
    modeVoucher: string;
    invokeBtn: string;
    path1Heading: string;
    path2Heading: string;
    path2Sub: string;
    splitLabel: string;
    routeLabel: string;
    stage1Note: string;
    emptyList: string;
    emptyAuto: string;
    loadingText: string;
  }
> = {
  ar: {
    title: 'سوق تأجير الوكلاء والعقود والاشتراكات (تسعير بعملة Pi فقط)',
    subtitle: 'مساران متكاملان: بحث وتخصيص من المستخدم، وتوليد تلقائي لحزم الحماية من المخاطر المرصودة، مع ربط مباشر بمحرك التوجيه.',
    concernLabel: 'مجال الخطر / التحدي',
    kindLabel: 'نوع الأصل',
    visLabel: 'حالة النشر والظهور',
    microModeLabel: 'توجيه المبالغ الدقيقة',
    customSimHeading: 'محاكي تسعير وتجهيز أصل جديد من المطور (يدعم < 0.01 Pi)',
    customTitlePh: 'اسم الوكيل أو العقد المخصص',
    customPriceLabel: 'السعر المخصص بـ Pi (مثال 0.0000021)',
    quoteBtn: 'معاينة التوجيه وحصة العائد',
    concerns: {
      all: 'جميع المجالات',
      supply_choke: 'اختناق الإمداد والكابلات',
      web_exploit: 'ثغرات الويب والحماية',
      ai_ransomware: 'مكافحة الفدية والوكلاء',
      payment_liquidity: 'سيولة المدفوعات الدقيقة',
      pios_compliance: 'امتثال تطبيقات PiOS',
      dns_telemetry: 'مراقبة الشبكات وHorizon',
    },
    kinds: {
      all: 'الكل',
      mcp_agent: 'وكيل MCP',
      pirc2_contract: 'عقد PiRC2 / Soroban',
      subscription_pack: 'باقة اشتراك',
    },
    visibilities: {
      all: 'الكل',
      for_rent: 'متاح للتأجير',
      votable: 'قابل للتصويت',
      private: 'خاص بالمشروع',
    },
    routeHuman: {
      direct_onchain: 'تسوية مباشرة على السلسلة',
      prepaid_credit_debit: 'خصم رصيد مسبق',
      prepaid_topup_required: 'شحن رصيد مجمّع (0.1 Pi)',
      x402_batch_voucher: 'تجميع ذكي للطلبات الدقيقة',
    },
    modePrepaid: 'الرصيد المجمّع المسبق (0.1 / 1 Pi)',
    modeVoucher: 'قسائم التجميع الدقيقة',
    invokeBtn: 'تشغيل وتجربة على Testnet',
    path1Heading: 'المسار الأول: الأصول والعقود المتاحة والمخصّصة',
    path2Heading: 'المسار الثاني: حزم مولّدة تلقائياً من المخاطر والأحداث الحية',
    path2Sub: 'تستمد من قياسات المخاطر المرصودة فعلياً (USGS / NASA / Horizon).',
    splitLabel: 'تقسيم المرحلة 1 (95% للمنشئ / 5% للمنصة):',
    routeLabel: 'مسار الرسوم:',
    stage1Note: 'المرحلة 1: تُدار عوائد التأجير داخل دفتر أرصدة المنشئين في الخادم وتُسوى مجمّعة وفق ضوابط الشبكة.',
    emptyList: 'لا توجد أصول مطابقة للتصفية الحالية.',
    emptyAuto: 'لم تُسجّل إشارات خطورة مرتفعة حالياً لتوليد حزم تلقائية.',
    loadingText: 'جارٍ تحميل السوق ومحرك التسعير…',
  },
  en: {
    title: 'Agents, Contracts & Subscriptions Marketplace (Pi-Only Pricing)',
    subtitle: 'Dual discovery paths: user concern filtering + auto-generated bundles from live hazards, integrated directly with the Automatic Fee Router.',
    concernLabel: 'Threat / Concern Focus',
    kindLabel: 'Asset Type',
    visLabel: 'Visibility State',
    microModeLabel: 'Micro-Payment Route',
    customSimHeading: 'Developer Custom Pricing & Visibility Preview (Supports < 0.01 Pi)',
    customTitlePh: 'Custom agent or contract title',
    customPriceLabel: 'Custom Price in Pi (e.g. 0.0000021)',
    quoteBtn: 'Preview Route & Split',
    concerns: {
      all: 'All Concerns',
      supply_choke: 'Supply & Cable Chokepoints',
      web_exploit: 'Web Exploits & Defense',
      ai_ransomware: 'AI Ransomware Guard',
      payment_liquidity: 'Micro-Payment Liquidity',
      pios_compliance: 'PiOS App Compliance',
      dns_telemetry: 'Horizon & Network Telemetry',
    },
    kinds: {
      all: 'All Types',
      mcp_agent: 'MCP Agent',
      pirc2_contract: 'PiRC2 / Soroban Contract',
      subscription_pack: 'Subscription Bundle',
    },
    visibilities: {
      all: 'All States',
      for_rent: 'Available for Rent',
      votable: 'Open for Vote',
      private: 'Private',
    },
    routeHuman: {
      direct_onchain: 'Direct On-Chain Settlement',
      prepaid_credit_debit: 'Prepaid Ledger Debit',
      prepaid_topup_required: 'Prepaid Batch Top-Up (0.1 Pi)',
      x402_batch_voucher: 'Micro-Batch Voucher',
    },
    modePrepaid: 'Prepaid Credit (0.1 / 1 Pi)',
    modeVoucher: 'Micro-Batch Voucher',
    invokeBtn: 'Test in Workbench',
    path1Heading: 'Path 1: Catalog & Developer-Configured Rental Assets',
    path2Heading: 'Path 2: Auto-Generated Defense Packs from Live Hazards',
    path2Sub: 'Derived directly from observed hazard telemetry (USGS / NASA / Horizon).',
    splitLabel: 'Stage-1 Credit Split (95% Creator / 5% Platform):',
    routeLabel: 'Fee Route:',
    stage1Note: 'Stage 1 settles creator revenue inside the secure server creator ledger until separate A2U Core Team payout clearance.',
    emptyList: 'No marketplace assets match the current filter.',
    emptyAuto: 'No elevated hazard signals detected for auto-generated packs right now.',
    loadingText: 'Loading marketplace catalog and live fee routing…',
  },
  fr: {
    title: 'Place de Marché Agents, Contrats & Abonnements (Prix en Pi Uniquement)',
    subtitle: 'Double découverte : filtrage par besoin + packs générés automatiquement selon les risques réels, reliés au routeur de frais.',
    concernLabel: 'Domaine de Risque',
    kindLabel: 'Type d’Actif',
    visLabel: 'Visibilité',
    microModeLabel: 'Mode Micro-Paiement',
    customSimHeading: 'Simulateur de Prix Développeur (Supporte < 0,01 Pi)',
    customTitlePh: 'Nom de l’agent ou contrat',
    customPriceLabel: 'Prix personnalisé en Pi (ex. 0.0000021)',
    quoteBtn: 'Prévisualiser Routage',
    concerns: {
      all: 'Tous',
      supply_choke: 'Câbles & Logistique',
      web_exploit: 'Failles Web',
      ai_ransomware: 'Protection Rançongiciel',
      payment_liquidity: 'Liquidité Micro-Paiements',
      pios_compliance: 'Conformité PiOS',
      dns_telemetry: 'Télémétrie Horizon',
    },
    kinds: {
      all: 'Tout',
      mcp_agent: 'Agent MCP',
      pirc2_contract: 'Contrat PiRC2 / Soroban',
      subscription_pack: 'Pack Abonnement',
    },
    visibilities: {
      all: 'Tous statuts',
      for_rent: 'À louer',
      votable: 'Soumis au vote',
      private: 'Privé',
    },
    routeHuman: {
      direct_onchain: 'Règlement sur chaîne',
      prepaid_credit_debit: 'Crédit prépayé',
      prepaid_topup_required: 'Recharge prépayée (0,1 Pi)',
      x402_batch_voucher: 'Bon de lot micro-appels',
    },
    modePrepaid: 'Crédit prépayé (0,1 / 1 Pi)',
    modeVoucher: 'Bon de lot x402',
    invokeBtn: 'Tester dans l’Atelier',
    path1Heading: 'Voie 1 : Catalogue & Actifs Configurables',
    path2Heading: 'Voie 2 : Packs Auto-Générés par Risques Observés',
    path2Sub: 'Dérivés uniquement des flux observés (USGS / NASA / Horizon).',
    splitLabel: 'Partage Étape 1 (95% Créateur / 5% Plateforme) :',
    routeLabel: 'Route :',
    stage1Note: 'Étape 1 gérée via le registre sécurisé des créateurs en attente d’approbation A2U.',
    emptyList: 'Aucun actif ne correspond aux filtres actuels.',
    emptyAuto: 'Aucun signal critique actif pour la génération automatique.',
    loadingText: 'Chargement du marché…',
  },
  id: {
    title: 'Marketplace Agen, Kontrak & Langganan (Harga Khusus Pi)',
    subtitle: 'Dua jalur: pencarian berdasarkan kebutuhan risiko pengguna + paket otomatis dari sinyal bahaya nyata, terhubung dengan Router Biaya.',
    concernLabel: 'Fokus Ancaman',
    kindLabel: 'Jenis Aset',
    visLabel: 'Status Visibilitas',
    microModeLabel: 'Rute Pembayaran Mikro',
    customSimHeading: 'Pratinjau Harga Kustom Pengembang (Mendukung < 0.01 Pi)',
    customTitlePh: 'Nama agen atau kontrak kustom',
    customPriceLabel: 'Harga Kustom dalam Pi (mis. 0.0000021)',
    quoteBtn: 'Pratinjau Rute & Bagi Hasil',
    concerns: {
      all: 'Semua Topik',
      supply_choke: 'Rantai Pasok & Kabel',
      web_exploit: 'Celah Web & Pertahanan',
      ai_ransomware: 'Penjaga Ransomware AI',
      payment_liquidity: 'Likuiditas Pembayaran Mikro',
      pios_compliance: 'Kepatuhan PiOS',
      dns_telemetry: 'Telemetri Horizon',
    },
    kinds: {
      all: 'Semua Jenis',
      mcp_agent: 'Agen MCP',
      pirc2_contract: 'Kontrak PiRC2 / Soroban',
      subscription_pack: 'Paket Langganan',
    },
    visibilities: {
      all: 'Semua Status',
      for_rent: 'Tersedia Disewa',
      votable: 'Terbuka untuk Vote',
      private: 'Privat',
    },
    routeHuman: {
      direct_onchain: 'Penyelesaian On-Chain',
      prepaid_credit_debit: 'Debit Prabayar',
      prepaid_topup_required: 'Isi Ulang Prabayar (0.1 Pi)',
      x402_batch_voucher: 'Voucher Batch Mikro',
    },
    modePrepaid: 'Saldo Prabayar (0.1 / 1 Pi)',
    modeVoucher: 'Voucher Batch x402',
    invokeBtn: 'Uji di Bengkel Testnet',
    path1Heading: 'Jalur 1: Katalog & Aset Sewa Pengembang',
    path2Heading: 'Jalur 2: Paket Pertahanan Otomatis dari Sinyal Risiko Nyata',
    path2Sub: 'Dibuat langsung dari telemetri resmi (USGS / NASA / Horizon).',
    splitLabel: 'Pembagian Tahap 1 (95% Kreator / 5% Platform):',
    routeLabel: 'Rute Biaya:',
    stage1Note: 'Tahap 1 mengelola pendapatan di buku besar kreator server sebelum persetujuan A2U terpisah.',
    emptyList: 'Tidak ada aset yang cocok dengan filter.',
    emptyAuto: 'Belum ada sinyal bahaya tinggi saat ini.',
    loadingText: 'Memuat marketplace…',
  },
  vi: {
    title: 'Chợ Thuê Tác Nhân, Hợp Đồng & Thuê Bao (Chỉ Định Giá Bằng Pi)',
    subtitle: 'Hai luồng tạo gói: theo nhu cầu của người dùng hoặc tự động sinh từ tín hiệu rủi ro thực tế, tích hợp thẳng Bộ Định Tuyến Phí.',
    concernLabel: 'Nhóm Rủi Ro',
    kindLabel: 'Loại Tài Sản',
    visLabel: 'Trạng Thái Hiển Thị',
    microModeLabel: 'Tuyến Vi Giao Dịch',
    customSimHeading: 'Xem Trước Giá Tùy Chỉnh Cho Nhà Phát Triển (Hỗ trợ < 0,01 Pi)',
    customTitlePh: 'Tên tác nhân hoặc hợp đồng tùy chỉnh',
    customPriceLabel: 'Giá Tùy Chỉnh Bằng Pi (vd. 0.0000021)',
    quoteBtn: 'Xem Trước Tuyến & Chia Doanh Thu',
    concerns: {
      all: 'Tất Cả',
      supply_choke: 'Chuỗi Cung Ứng & Cáp Biển',
      web_exploit: 'Lỗ Hổng Web & Bảo Vệ',
      ai_ransomware: 'Phòng Chống Mã Độc AI',
      payment_liquidity: 'Thanh Khoản Vi Giao Dịch',
      pios_compliance: 'Tuân Thủ PiOS',
      dns_telemetry: 'Đo Lường Horizon',
    },
    kinds: {
      all: 'Tất Cả Loại',
      mcp_agent: 'Tác Nhân MCP',
      pirc2_contract: 'Hợp Đồng PiRC2 / Soroban',
      subscription_pack: 'Gói Thuê Bao',
    },
    visibilities: {
      all: 'Tất Cả Trạng Thái',
      for_rent: 'Cho Thuê',
      votable: 'Mở Bỏ Phiếu',
      private: 'Riêng Tư',
    },
    routeHuman: {
      direct_onchain: 'Quyết toán trên chuỗi',
      prepaid_credit_debit: 'Trừ số dư trả trước',
      prepaid_topup_required: 'Nạp gói trả trước (0,1 Pi)',
      x402_batch_voucher: 'Phiếu gộp lô vi mô',
    },
    modePrepaid: 'Số Dư Trả Trước (0,1 / 1 Pi)',
    modeVoucher: 'Phiếu Gộp Lô x402',
    invokeBtn: 'Chạy Thử Testnet',
    path1Heading: 'Luồng 1: Danh Mục & Tài Sản Cho Thuê Tùy Chỉnh',
    path2Heading: 'Luồng 2: Gói Phòng Vệ Tự Động Sinh Từ Tín Hiệu Rủi Ro',
    path2Sub: 'Trích xuất trực tiếp từ dữ liệu quan sát thực tế (USGS / NASA / Horizon).',
    splitLabel: 'Chia Doanh Thu Giai Đoạn 1 (95% Tác Giả / 5% Nền Tảng):',
    routeLabel: 'Tuyến Phí:',
    stage1Note: 'Giai đoạn 1 ghi nhận doanh thu trong sổ cái tác giả bảo mật trước khi có phê duyệt A2U riêng.',
    emptyList: 'Không có tài sản phù hợp bộ lọc hiện tại.',
    emptyAuto: 'Chưa có tín hiệu rủi ro cao để tự động tạo gói.',
    loadingText: 'Đang tải chợ tác nhân…',
  },
};

export default function MarketplaceHub({
  locale,
  onInvokeInWorkbench,
}: {
  locale: AppLocale;
  onInvokeInWorkbench?: (slug: string) => void;
}) {
  const copy = MARKETPLACE_COPY[locale];
  const [concern, setConcern] = useState('all');
  const [kind, setKind] = useState('all');
  const [visibility, setVisibility] = useState('all');
  const [preferredMicroMode, setPreferredMicroMode] = useState<'prepaid_credit' | 'x402_batch_voucher'>('prepaid_credit');
  const [assets, setAssets] = useState<MarketplaceAssetItem[]>([]);
  const [autoBundles, setAutoBundles] = useState<MarketplaceAssetItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Custom developer pricing simulator
  const [customPricePi, setCustomPricePi] = useState('0.0000021');
  const [customVis, setCustomVis] = useState<'private' | 'for_rent' | 'votable'>('for_rent');
  const [customPreview, setCustomPreview] = useState<{
    pricePi: string;
    route: string;
    creatorPayablePi: string;
    platformClearingPi: string;
  } | null>(null);
  const [customError, setCustomError] = useState('');

  const loadMarketplace = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        locale,
        concern,
        kind,
        visibility,
        preferredMicroMode,
      });
      const res = await fetch(`/api/marketplace?${qs.toString()}`, { cache: 'no-store' });
      const data = await res.json();
      if (res.ok) {
        setAssets(Array.isArray(data.assets) ? data.assets : []);
        setAutoBundles(Array.isArray(data.autoRiskBundles) ? data.autoRiskBundles : []);
      }
    } finally {
      setLoading(false);
    }
  }, [concern, kind, locale, preferredMicroMode, visibility]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadMarketplace();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadMarketplace]);

  const previewCustomQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    setCustomError('');
    try {
      const res = await fetch('/api/marketplace', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'recommend',
          locale,
          concern: concern === 'all' ? 'payment_liquidity' : concern,
          pricePi: customPricePi.trim(),
          preferredMicroMode,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setCustomError(payload.error || 'Invalid Pi price.');
        return;
      }
      const first = payload.recommendations?.[0];
      if (first) {
        setCustomPreview({
          pricePi: first.pricePi,
          route: first.routing.route,
          creatorPayablePi: first.stage1Split.creatorPayablePi,
          platformClearingPi: first.stage1Split.platformClearingPi,
        });
      }
    } catch {
      setCustomError('Preview failed.');
    }
  };

  return (
    <div className="space-y-5">
      <section className="rounded-lg border border-[#2B2856] bg-[#101124] p-5">
        <div className="border-b border-[#2B2856] pb-3.5">
          <div className="flex items-center gap-2">
            <Store className="h-5 w-5 text-[#C084FC]" aria-hidden="true" />
            <h3 className="text-base font-bold text-white">{copy.title}</h3>
          </div>
          <p className="mt-1 text-xs text-[#CBD5E1]">{copy.subtitle}</p>
        </div>

        {/* Filters */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          <div>
            <label htmlFor="mkt-concern" className="block font-semibold text-white">
              {copy.concernLabel}
            </label>
            <select
              id="mkt-concern"
              value={concern}
              onChange={(e) => setConcern(e.target.value)}
              className="mt-1 w-full rounded border border-[#312E81] bg-[#0C0D16] px-2.5 py-2 text-xs text-white"
            >
              {Object.entries(copy.concerns).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="mkt-kind" className="block font-semibold text-white">
              {copy.kindLabel}
            </label>
            <select
              id="mkt-kind"
              value={kind}
              onChange={(e) => setKind(e.target.value)}
              className="mt-1 w-full rounded border border-[#312E81] bg-[#0C0D16] px-2.5 py-2 text-xs text-white"
            >
              {Object.entries(copy.kinds).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="mkt-vis" className="block font-semibold text-white">
              {copy.visLabel}
            </label>
            <select
              id="mkt-vis"
              value={visibility}
              onChange={(e) => setVisibility(e.target.value)}
              className="mt-1 w-full rounded border border-[#312E81] bg-[#0C0D16] px-2.5 py-2 text-xs text-white"
            >
              {Object.entries(copy.visibilities).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="mkt-route-mode" className="block font-semibold text-white">
              {copy.microModeLabel}
            </label>
            <select
              id="mkt-route-mode"
              value={preferredMicroMode}
              onChange={(e) =>
                setPreferredMicroMode(
                  e.target.value === 'x402_batch_voucher' ? 'x402_batch_voucher' : 'prepaid_credit'
                )
              }
              className="mt-1 w-full rounded border border-[#312E81] bg-[#0C0D16] px-2.5 py-2 text-xs text-white"
            >
              <option value="prepaid_credit">{copy.modePrepaid}</option>
              <option value="x402_batch_voucher">{copy.modeVoucher}</option>
            </select>
          </div>
        </div>

        {/* Custom Developer Price & Visibility Quote Simulator */}
        <form
          onSubmit={(e) => void previewCustomQuote(e)}
          className="mt-4 rounded border border-[#1E1B4B] bg-[#0C0D16] p-3.5 text-xs space-y-3"
        >
          <div className="flex items-center gap-2 font-bold text-white">
            <SlidersHorizontal className="h-4 w-4 text-[#C084FC]" aria-hidden="true" />
            <span>{copy.customSimHeading}</span>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 items-end">
            <div className="sm:col-span-5">
              <label htmlFor="mkt-custom-price" className="block text-[#A5B4FC]">
                {copy.customPriceLabel}
              </label>
              <input
                id="mkt-custom-price"
                type="text"
                dir="ltr"
                value={customPricePi}
                onChange={(e) => setCustomPricePi(e.target.value)}
                className="mt-1 w-full rounded border border-[#312E81] bg-[#101124] px-3 py-1.5 font-latin-math text-white"
              />
            </div>
            <div className="sm:col-span-4">
              <label htmlFor="mkt-custom-vis" className="block text-[#A5B4FC]">
                {copy.visLabel}
              </label>
              <select
                id="mkt-custom-vis"
                value={customVis}
                onChange={(e) => setCustomVis(e.target.value as 'private' | 'for_rent' | 'votable')}
                className="mt-1 w-full rounded border border-[#312E81] bg-[#101124] px-2.5 py-1.5 text-white"
              >
                <option value="private">{copy.visibilities.private}</option>
                <option value="for_rent">{copy.visibilities.for_rent}</option>
                <option value="votable">{copy.visibilities.votable}</option>
              </select>
            </div>
            <div className="sm:col-span-3">
              <button
                type="submit"
                className="w-full rounded bg-[#7C3AED] px-3 py-1.5 font-semibold text-white hover:bg-[#6D28D9]"
              >
                {copy.quoteBtn}
              </button>
            </div>
          </div>
          {customError && <p className="text-[#FDA4AF]">{customError}</p>}
          {customPreview && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E1B4B] pt-2 tabular-nums text-[11px]">
              <span className="text-[#4ADE80]">
                {copy.routeLabel}{' '}
                <strong>{copy.routeHuman[customPreview.route] ?? customPreview.route}</strong> ·{' '}
                {copy.visibilities[customVis]}
              </span>
              <span className="text-[#CBD5E1]">
                {copy.splitLabel}{' '}
                <strong className="font-latin-math text-white">{customPreview.creatorPayablePi} Pi</strong> /{' '}
                <strong className="font-latin-math text-[#C084FC]">{customPreview.platformClearingPi} Pi</strong>
              </span>
            </div>
          )}
        </form>

        {/* Path 1: Catalog & Rentable Assets */}
        <div className="mt-5 space-y-3">
          <h4 className="text-xs font-bold text-white">{copy.path1Heading}</h4>
          {loading ? (
            <p className="text-xs text-[#A5B4FC]">{copy.loadingText}</p>
          ) : assets.length === 0 ? (
            <p className="text-xs text-[#A5B4FC]">{copy.emptyList}</p>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {assets.map((item) => (
                <article
                  key={item.slug}
                  className="rounded border border-[#1E1B4B] bg-[#0C0D16] p-3.5 text-xs space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-bold text-white">{item.title}</div>
                    <span className="shrink-0 font-latin-math font-bold text-[#C084FC] tabular-nums">
                      {item.pricePi} Pi
                    </span>
                  </div>
                  <p className="leading-relaxed text-[#CBD5E1]">{item.summary}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E1B4B] pt-2 text-[11px] tabular-nums">
                    <span className="text-[#4ADE80]">
                      {copy.kinds[item.kind] ?? item.kind} · {copy.visibilities[item.visibility] ?? item.visibility}
                    </span>
                    <span className="text-[#A5B4FC]">
                      95%: {item.stage1Split.creatorPayablePi} Pi
                    </span>
                  </div>
                  {onInvokeInWorkbench && (
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => onInvokeInWorkbench(item.slug)}
                        className="inline-flex items-center gap-1.5 rounded border border-[#7C3AED]/60 bg-[#7C3AED]/15 px-3 py-1 text-[11px] font-semibold text-[#E0E7FF] hover:bg-[#7C3AED]/30"
                      >
                        <Play className="h-3 w-3" aria-hidden="true" />
                        <span>{copy.invokeBtn}</span>
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>

        {/* Path 2: Auto-generated Risk Defense Bundles */}
        <div className="mt-6 space-y-2 border-t border-[#2B2856] pt-4">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-[#FBBF24]" aria-hidden="true" />
            <h4 className="text-xs font-bold text-white">{copy.path2Heading}</h4>
          </div>
          <p className="text-[11px] text-[#A5B4FC]">{copy.path2Sub}</p>
          {autoBundles.length === 0 ? (
            <p className="text-xs text-[#A5B4FC]">{copy.emptyAuto}</p>
          ) : (
            <div className="mt-2 grid grid-cols-1 gap-3 md:grid-cols-3">
              {autoBundles.map((bundle) => (
                <article
                  key={bundle.slug}
                  className="rounded border border-[#1E1B4B] bg-[#0C0D16] p-3 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-latin-math text-[11px] text-[#FBBF24]">
                      {bundle.observedSource || 'LiveSignal'}
                    </span>
                    <span className="font-latin-math font-bold text-[#C084FC] tabular-nums">
                      {bundle.pricePi} Pi
                    </span>
                  </div>
                  <div className="font-bold text-white">{bundle.title}</div>
                  <p className="text-[11px] text-[#CBD5E1]">{bundle.summary}</p>
                  <div className="pt-1 text-[10px] text-[#4ADE80]">
                    {copy.visibilities[bundle.visibility] ?? bundle.visibility} ·{' '}
                    {copy.routeHuman[bundle.routing.route] ?? bundle.routing.route}
                  </div>
                  {onInvokeInWorkbench && (
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => onInvokeInWorkbench(bundle.slug)}
                        className="inline-flex items-center gap-1 rounded border border-[#7C3AED]/60 bg-[#7C3AED]/15 px-2.5 py-1 text-[11px] font-semibold text-[#E0E7FF] hover:bg-[#7C3AED]/30"
                      >
                        <Play className="h-3 w-3" aria-hidden="true" />
                        <span>{copy.invokeBtn}</span>
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>

        <div className="mt-4 flex items-start gap-2 rounded border border-[#1E1B4B] bg-[#0C0D16] p-3 text-[11px] text-[#A5B4FC]">
          <Coins className="mt-0.5 h-4 w-4 shrink-0 text-[#C084FC]" aria-hidden="true" />
          <div className="flex items-center gap-1.5">
            <Shield className="h-3.5 w-3.5 shrink-0 text-[#4ADE80]" aria-hidden="true" />
            <span>{copy.stage1Note}</span>
          </div>
        </div>
      </section>
    </div>
  );
}
