'use client';

import React, { useState } from 'react';
import { ShieldAlert, ShieldCheck, Globe, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { AppLocale } from '@/lib/types';

interface InspectionReport {
  inspectedUrl: string;
  pageTitle: string;
  httpStatus: number;
  responseMs: number;
  readinessScore: number;
  checks: Array<{ key: string; passed: boolean; severity: string }>;
  recommendedPackage: {
    packageSlug: string;
    recommendedModules: string[];
    customPricePi: string;
    routingDecision: {
      route: string;
      executionMethod: string;
      overheadAtBatchPct: number;
    };
  };
  trademarkNoticeRequired: string;
}

const INSPECTOR_COPY: Record<
  AppLocale,
  {
    title: string;
    subtitle: string;
    urlLabel: string;
    urlPlaceholder: string;
    customPriceLabel: string;
    inspectBtn: string;
    inspectingBtn: string;
    ssrfNote: string;
    scoreLabel: string;
    latencyLabel: string;
    checksHeading: string;
    packageHeading: string;
    routeWord: string;
    checkNames: Record<string, string>;
    emptyState: string;
  }
> = {
  ar: {
    title: 'محلل روابط التطبيقات وفحص جاهزية PiOS (محمي ضد SSRF)',
    subtitle: 'أدخل رابط HTTPS لتطبيق ويب لإجراء فحص خادمي آمن لـ Pi SDK وخصوصية البيانات والعلامة التجارية مع اقتراح باقة حماية مسعّرة بـ Pi.',
    urlLabel: 'رابط التطبيق (HTTPS فقط)',
    urlPlaceholder: 'https://foresight-paths-observatory.vercel.app',
    customPriceLabel: 'سعر باقة الحماية المخصص (Pi)',
    inspectBtn: 'فحص التطبيق الآن',
    inspectingBtn: 'جارٍ الفحص الآمن…',
    ssrfNote: 'حماية SSRF نشطة: حظر الشبكات الخاصة وLoopback وMetadata وإعادة التحقق عند كل Redirect دون تنفيذ HTML.',
    scoreLabel: 'درجة الجاهزية',
    latencyLabel: 'زمن الاستجابة',
    checksHeading: 'نتائج الفحص المعماري والامتثال',
    packageHeading: 'باقة الحماية والعقد المقترح (دفع بالـ Pi داخل التطبيق)',
    routeWord: 'مسار التوجيه',
    checkNames: {
      https_enforced: 'فرض اتصال HTTPS مشفّر',
      pi_sdk_official: 'وجود سكربت Pi SDK الرسمي (sdk.minepi.com)',
      pi_init_present: 'تهيئة Pi.init في الواجهة',
      viewport_responsive: 'دعم تجاوب الجوال وPi Browser (viewport)',
      privacy_policy_link: 'توفر رابط سياسة الخصوصية الحقيقي',
      terms_link: 'توفر رابط شروط الاستخدام',
      trademark_notice: 'إشعار العلامة التجارية (Pi Community Company)',
      non_misleading_title: 'اسم تطبيق متوافق (بدون بادئة Pi مضللة)',
      security_headers_csp_hsts: 'ترويسات الأمان (CSP / HSTS / NoSniff)',
    },
    emptyState: 'أدخل رابط HTTPS واضغط فحص التطبيق للحصول على التقرير الكامل وباقة الحماية.',
  },
  en: {
    title: 'External Pi App Link Inspector & PiOS Auditor (SSRF-Protected)',
    subtitle: 'Submit an HTTPS app URL for read-only server inspection of Pi SDK, Privacy/Terms links, and trademark compliance, plus a Pi-priced protection bundle.',
    urlLabel: 'Application URL (HTTPS Only)',
    urlPlaceholder: 'https://foresight-paths-observatory.vercel.app',
    customPriceLabel: 'Custom Protection Package Price (Pi)',
    inspectBtn: 'Inspect App URL',
    inspectingBtn: 'Scanning Safely…',
    ssrfNote: 'SSRF protection active: private/loopback/metadata IPs blocked, every redirect hop DNS-verified, zero HTML execution.',
    scoreLabel: 'Readiness Score',
    latencyLabel: 'Response Time',
    checksHeading: 'Compliance & Security Findings',
    packageHeading: 'Recommended In-App Protection Bundle (Pi-Only)',
    routeWord: 'Fee Route',
    checkNames: {
      https_enforced: 'HTTPS Transport Enforced',
      pi_sdk_official: 'Official Pi SDK Script (sdk.minepi.com)',
      pi_init_present: 'Pi.init Initialization Detected',
      viewport_responsive: 'Mobile / Pi Browser Viewport Meta',
      privacy_policy_link: 'Real Privacy Policy Link Present',
      terms_link: 'Terms of Use Link Present',
      trademark_notice: 'Pi Community Company Trademark Notice',
      non_misleading_title: 'Compliant App Naming (No Misleading Pi Prefix)',
      security_headers_csp_hsts: 'HTTP Security Headers (CSP / HSTS / NoSniff)',
    },
    emptyState: 'Enter an HTTPS URL and run inspection to view compliance checks and a customizable Pi package.',
  },
  fr: {
    title: 'Inspecteur de Liens Apps Pi & Audit PiOS (Protégé SSRF)',
    subtitle: 'Analysez une URL HTTPS côté serveur pour vérifier Pi SDK, Confidentialité, Marque et générer un pack de protection tarifé en Pi.',
    urlLabel: 'URL de l’application (HTTPS uniquement)',
    urlPlaceholder: 'https://foresight-paths-observatory.vercel.app',
    customPriceLabel: 'Prix personnalisé du pack (Pi)',
    inspectBtn: 'Inspecter le lien',
    inspectingBtn: 'Analyse en cours…',
    ssrfNote: 'Protection SSRF active : IP privées/loopback/métadonnées bloquées, vérification DNS par redirection, zéro exécution HTML.',
    scoreLabel: 'Score de Conformité',
    latencyLabel: 'Latence',
    checksHeading: 'Vérifications & Conformité',
    packageHeading: 'Pack de Protection Recommandé (Pi Uniquement)',
    routeWord: 'Routage',
    checkNames: {
      https_enforced: 'HTTPS obligatoire',
      pi_sdk_official: 'Script Pi SDK officiel',
      pi_init_present: 'Initialisation Pi.init détectée',
      viewport_responsive: 'Balise viewport mobile',
      privacy_policy_link: 'Lien Politique de Confidentialité',
      terms_link: 'Lien Conditions d’Utilisation',
      trademark_notice: 'Mention Pi Community Company',
      non_misleading_title: 'Nom conforme sans préfixe Pi trompeur',
      security_headers_csp_hsts: 'En-têtes de sécurité HTTP',
    },
    emptyState: 'Saisissez une URL HTTPS pour lancer l’audit PiOS sans quitter l’application.',
  },
  id: {
    title: 'Pemeriksa Tautan Aplikasi & Audit PiOS (Dilindungi SSRF)',
    subtitle: 'Masukkan URL HTTPS aplikasi untuk audit server baca-saja atas Pi SDK, Privasi, Merek Dagang, dan paket perlindungan berharga Pi.',
    urlLabel: 'URL Aplikasi (Hanya HTTPS)',
    urlPlaceholder: 'https://foresight-paths-observatory.vercel.app',
    customPriceLabel: 'Harga Kustom Paket Proteksi (Pi)',
    inspectBtn: 'Periksa Aplikasi',
    inspectingBtn: 'Memindai Aman…',
    ssrfNote: 'Perlindungan SSRF aktif: IP privat/loopback/metadata diblokir, setiap redirect diverifikasi DNS, nol eksekusi HTML.',
    scoreLabel: 'Skor Kesiapan',
    latencyLabel: 'Waktu Respons',
    checksHeading: 'Temuan Kepatuhan & Keamanan',
    packageHeading: 'Paket Perlindungan Disarankan (Khusus Pi)',
    routeWord: 'Rute Biaya',
    checkNames: {
      https_enforced: 'Koneksi HTTPS Wajib',
      pi_sdk_official: 'Skrip Pi SDK Resmi',
      pi_init_present: 'Inisialisasi Pi.init Terdeteksi',
      viewport_responsive: 'Meta Viewport Responsif',
      privacy_policy_link: 'Tautan Kebijakan Privasi',
      terms_link: 'Tautan Ketentuan Layanan',
      trademark_notice: 'Pemberitahuan Merek Pi Community Company',
      non_misleading_title: 'Penamaan Sesuai Aturan Merek',
      security_headers_csp_hsts: 'Header Keamanan HTTP',
    },
    emptyState: 'Masukkan URL HTTPS lalu mulai pemindaian untuk melihat audit PiOS dan paket Pi.',
  },
  vi: {
    title: 'Trình Kiểm Tra Liên Kết Ứng Dụng & PiOS (Chống SSRF)',
    subtitle: 'Nhập URL HTTPS để máy chủ kiểm tra chỉ đọc Pi SDK, Quyền riêng tư, Thương hiệu và đề xuất gói bảo vệ tính giá bằng Pi.',
    urlLabel: 'URL Ứng Dụng (Chỉ HTTPS)',
    urlPlaceholder: 'https://foresight-paths-observatory.vercel.app',
    customPriceLabel: 'Giá Gói Bảo Vệ Tùy Chỉnh (Pi)',
    inspectBtn: 'Kiểm Tra Ngay',
    inspectingBtn: 'Đang Quét An Toàn…',
    ssrfNote: 'Bảo vệ SSRF đang bật: chặn IP nội bộ/loopback/metadata, xác minh DNS mỗi chuyển hướng, không chạy mã HTML.',
    scoreLabel: 'Điểm Sẵn Sàng',
    latencyLabel: 'Thời Gian Phản Hồi',
    checksHeading: 'Kết Quả Kiểm Tra Tuân Thủ',
    packageHeading: 'Gói Bảo Vệ Đề Xuất Trong Ứng Dụng (Chỉ Dùng Pi)',
    routeWord: 'Tuyến Phí',
    checkNames: {
      https_enforced: 'Bắt buộc kết nối HTTPS',
      pi_sdk_official: 'Có Pi SDK chính thức',
      pi_init_present: 'Có khởi tạo Pi.init',
      viewport_responsive: 'Thẻ viewport tương thích di động',
      privacy_policy_link: 'Liên kết Chính sách Quyền riêng tư',
      terms_link: 'Liên kết Điều khoản Sử dụng',
      trademark_notice: 'Thông báo thương hiệu Pi Community Company',
      non_misleading_title: 'Tên ứng dụng hợp lệ',
      security_headers_csp_hsts: 'Tiêu đề bảo mật HTTP',
    },
    emptyState: 'Nhập URL HTTPS và nhấn kiểm tra để nhận báo cáo tuân thủ và gói bảo vệ bằng Pi.',
  },
};

export default function AppLinkInspector({ locale }: { locale: AppLocale }) {
  const copy = INSPECTOR_COPY[locale];
  const [url, setUrl] = useState('https://foresight-paths-observatory.vercel.app');
  const [customPricePi, setCustomPricePi] = useState('0.0001');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [report, setReport] = useState<InspectionReport | null>(null);

  const runInspection = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/app-inspector', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: url.trim(),
          customProtectionPricePi: customPricePi.trim() || '0.0001',
        }),
      });
      const payload = await res.json();
      if (!res.ok || !payload.inspected) {
        setReport(null);
        const prefix =
          locale === 'ar'
            ? 'تم رفض الرابط بواسطة حارس SSRF:'
            : locale === 'fr'
              ? 'URL rejetée par le filtre SSRF :'
              : locale === 'id'
                ? 'URL ditolak oleh pelindung SSRF:'
                : locale === 'vi'
                  ? 'URL bị từ chối bởi bộ lọc SSRF:'
                  : 'URL rejected by SSRF guard:';
        setError(`${prefix} ${payload.error || 'Inspection rejected.'}`);
        return;
      }
      setReport(payload.report as InspectionReport);
    } catch {
      setError('Inspection network request failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <section className="rounded-lg border border-[#2B2856] bg-[#101124] p-5">
        <div className="border-b border-[#2B2856] pb-3.5">
          <div className="flex items-center gap-2">
            <Globe className="h-5 w-5 text-[#C084FC]" aria-hidden="true" />
            <h3 className="text-base font-bold text-white">{copy.title}</h3>
          </div>
          <p className="mt-1 text-xs text-[#CBD5E1]">{copy.subtitle}</p>
        </div>

        <form onSubmit={(e) => void runInspection(e)} className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-12 items-end text-xs">
          <div className="md:col-span-6">
            <label htmlFor="inspector-url-input" className="block font-semibold text-white">
              {copy.urlLabel}
            </label>
            <input
              id="inspector-url-input"
              type="url"
              dir="ltr"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder={copy.urlPlaceholder}
              className="mt-1 w-full rounded border border-[#312E81] bg-[#0C0D16] px-3 py-2 font-latin-math text-xs text-white"
            />
          </div>
          <div className="md:col-span-3">
            <label htmlFor="inspector-price-input" className="block font-semibold text-white">
              {copy.customPriceLabel}
            </label>
            <input
              id="inspector-price-input"
              type="text"
              dir="ltr"
              value={customPricePi}
              onChange={(e) => setCustomPricePi(e.target.value)}
              className="mt-1 w-full rounded border border-[#312E81] bg-[#0C0D16] px-3 py-2 font-latin-math text-xs text-white"
            />
          </div>
          <div className="md:col-span-3">
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-md bg-[#7C3AED] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6D28D9] disabled:opacity-50"
            >
              {busy ? copy.inspectingBtn : copy.inspectBtn}
            </button>
          </div>
        </form>

        <div className="mt-3 flex items-start gap-2 rounded border border-[#1E1B4B] bg-[#0C0D16] p-2.5 text-[11px] text-[#A5B4FC]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#4ADE80]" aria-hidden="true" />
          <span>{copy.ssrfNote}</span>
        </div>

        {error && (
          <div role="alert" className="mt-4 flex items-center gap-2 rounded border border-[#E11D48] bg-[#2D0A18] p-3 text-xs text-[#FDA4AF]">
            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {!report && !error && (
          <p className="mt-4 text-xs text-[#A5B4FC]">{copy.emptyState}</p>
        )}

        {report && (
          <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-7 rounded border border-[#2B2856] bg-[#0C0D16] p-4 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E1B4B] pb-2.5">
                <div>
                  <div className="font-bold text-white">{report.pageTitle}</div>
                  <div dir="ltr" className="font-latin-math text-[11px] text-[#A5B4FC]">
                    {report.inspectedUrl} · HTTP {report.httpStatus}
                  </div>
                </div>
                <div className="text-end tabular-nums">
                  <div className="font-latin-math text-lg font-bold text-[#4ADE80]">
                    {report.readinessScore}/100
                  </div>
                  <div className="text-[10px] text-[#A5B4FC]">
                    {copy.scoreLabel} · {report.responseMs}ms
                  </div>
                </div>
              </div>

              <div className="font-semibold text-white">{copy.checksHeading}</div>
              <ul className="space-y-1.5">
                {report.checks.map((chk) => (
                  <li key={chk.key} className="flex items-center justify-between gap-2 rounded border border-[#1E1B4B] bg-[#101124] px-3 py-2">
                    <span className="text-[#CBD5E1]">{copy.checkNames[chk.key] || chk.key}</span>
                    {chk.passed ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#4ADE80]" aria-hidden="true" />
                    ) : chk.severity === 'high' ? (
                      <XCircle className="h-4 w-4 shrink-0 text-[#E11D48]" aria-hidden="true" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 shrink-0 text-[#FBBF24]" aria-hidden="true" />
                    )}
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-5 rounded border border-[#2B2856] bg-[#0C0D16] p-4 space-y-3 text-xs">
              <div className="font-bold text-white">{copy.packageHeading}</div>
              <div className="rounded border border-[#1E1B4B] bg-[#101124] p-3 space-y-2 tabular-nums">
                <div className="flex items-center justify-between">
                  <span className="text-[#A5B4FC]">Package</span>
                  <span className="font-latin-math font-semibold text-white">
                    {report.recommendedPackage.packageSlug}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#A5B4FC]">Price</span>
                  <span className="font-latin-math text-sm font-bold text-[#C084FC]">
                    {report.recommendedPackage.customPricePi} Pi
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#A5B4FC]">{copy.routeWord}</span>
                  <span className="font-latin-math font-semibold text-[#4ADE80]">
                    {report.recommendedPackage.routingDecision.route}
                  </span>
                </div>
              </div>
              <ul className="space-y-1 text-[11px] text-[#CBD5E1]">
                {report.recommendedPackage.recommendedModules.map((mod) => (
                  <li key={mod} className="rounded border border-[#1E1B4B] bg-[#101124] px-2.5 py-1.5 font-latin-math">
                    + {mod}
                  </li>
                ))}
              </ul>
              <p className="border-t border-[#1E1B4B] pt-2 text-[11px] text-[#A5B4FC]">
                {report.trademarkNoticeRequired}
              </p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
