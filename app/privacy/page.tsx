import Link from 'next/link';

export const metadata = {
  title: 'Privacy Policy | Foresight-Paths',
  description: 'Privacy Policy, Data Scrubbing & Retention Rules for Foresight-Paths',
};

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-[#F4F6FA] px-4 py-10 text-slate-900 dark:bg-[#07070B] dark:text-[#E5E7EB] sm:px-6">
      <div className="mx-auto max-w-3xl space-y-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-[#2B2856] dark:bg-[#0B0B14] sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-[#2B2856]">
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
              سياسة الخصوصية وحماية البيانات · Privacy Policy
            </h1>
            <p className="mt-1 text-xs text-indigo-700 dark:text-[#A5B4FC]">
              Foresight-Paths · Black Paper & 9-Portal Privacy Charter
            </p>
          </div>
          <Link
            href="/"
            className="rounded-lg border border-slate-300 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:border-violet-500 dark:border-[#312E81] dark:bg-[#121329] dark:text-[#E0E7FF]"
          >
            العودة إلى التطبيق · Back to App
          </Link>
        </div>

        <section className="space-y-3 text-sm leading-relaxed text-slate-700 dark:text-[#CBD5E1]" dir="rtl">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">1. البيانات التي نجمعها ونطاقها</h2>
          <p>
            يتيح مرصد المسارات الاستشرافي تصفح الخريطة التفاعلية والهولوجرام 4D والأخبار المصدرية دون تسجيل إجباري. عند اختيارك تسجيل الدخول عبر منصة Pi الرسمية، نتحقق من رمز الجلسة خادمياً عبر <code className="font-latin-math text-violet-700 dark:text-[#C084FC]">api.minepi.com/v2/me</code> باستخدام معرّف المستخدم (UID) واسم المستخدم العام فقط.
          </p>
          <p>
            تُحفظ نيات الدفع والدفتر المالي في جدول خاص معزول (<code className="font-latin-math text-violet-700 dark:text-[#C084FC]">private</code> schema) للتحقق من عدم التكرار على شبكة Pi Testnet فقط، دون جمع أرقام هواتف أو مفاتيح محافظ خاصة.
          </p>

          <h2 className="pt-2 text-base font-bold text-slate-900 dark:text-white">2. الدردشة العالمية ومنقّح البيانات (ajaxx-data-scrubber)</h2>
          <p>
            تخضع رسائل الدردشة العالمية المترجمة تلقائياً لتنقيح محلي وخادمي مسبق عبر أداة <code className="font-latin-math text-violet-700 dark:text-[#C084FC]">ajaxx-data-scrubber</code> لحجب عناوين البريد الإلكتروني وأرقام الهواتف وعناوين IP وبذور المحافظ قبل إرسال النص للترجمة الآلية.
          </p>

          <h2 className="pt-2 text-base font-bold text-slate-900 dark:text-white">3. المصادر العامة وفحص الروابط</h2>
          <p>
            تعتمد الإشارات الميدانية على مصادر عامة منسوبة (USGS وNASA EONET وGDELT وCISA KEV وPi Testnet Horizon). ينفّذ حارس الروابط (Link Sentinel) فحص HTTPS خادمي للقراءة فقط مع منع الوصول لأي شبكات داخلية.
          </p>
        </section>

        <section className="space-y-3 border-t border-slate-200 pt-6 text-sm leading-relaxed text-slate-700 dark:border-[#2B2856] dark:text-[#CBD5E1]" dir="ltr">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">4. Data Scrubbing, Global Chat & Portal Isolation</h2>
          <p>
            Global team chat messages pass through <code className="font-latin-math text-violet-700 dark:text-[#C084FC]">ajaxx-data-scrubber</code> to redact API tokens, wallet seeds, emails, phone numbers, and private IPs before automated translation into each reader&apos;s chosen or device language.
          </p>
          <p>
            Public map exploration, 4D Horizon visualization, and sovereign Hermes local hosting run without requiring user credentials. Never submit private keys or wallet passphrases to any field.
          </p>
        </section>

        <footer className="border-t border-slate-200 pt-4 text-xs text-indigo-700 dark:border-[#2B2856] dark:text-[#A5B4FC]">
          Pi, Pi Network and the Pi logo are trademarks of the Pi Community Company.
        </footer>
      </div>
    </main>
  );
}
