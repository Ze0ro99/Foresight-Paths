import Link from 'next/link';

export const metadata = {
  title: 'Terms of Use | Foresight-Paths',
  description: 'Terms of Service, Pi Testnet Boundaries & Black Paper Rules for Foresight-Paths',
};

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-[#F4F6FA] px-4 py-10 text-slate-900 dark:bg-[#07070B] dark:text-[#E5E7EB] sm:px-6">
      <div className="mx-auto max-w-3xl space-y-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-[#2B2856] dark:bg-[#0B0B14] sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-[#2B2856]">
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
              شروط الاستخدام وضوابط الورقة السوداء · Terms of Use
            </h1>
            <p className="mt-1 text-xs text-indigo-700 dark:text-[#A5B4FC]">
              Foresight-Paths · 9-Portal Architecture, Pi Testnet & Chat Translation Rules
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
          <h2 className="text-base font-bold text-slate-900 dark:text-white">1. الحدود التشغيلية لشبكة الاختبار وفصل الاشتراكات</h2>
          <p>
            تعمل جميع تدفقات الدفع والتحقق في المنصة على بيئة <strong>Pi Testnet / Sandbox</strong> حصراً، مع الحفاظ التام على الاشتراكات ونوايا الدفع القائمة دون تغيير. تلتزم التحويلات على السلسلة بالحد الأدنى (0.01 Pi)، بينما يعمل اشتراك ترجمة الدردشة العالمية كمسار مستقل بسعر <strong>0.000001 Pi يومياً</strong> لمدة قابلة للاختيار من يوم واحد حتى 1000 يوم.
          </p>
          <h2 className="pt-2 text-base font-bold text-slate-900 dark:text-white">2. عملة Pi مقابل مؤشرات PFO و PFOs</h2>
          <p>
            تتم التسويات التجارية وتأجير الوكلاء بعملة Pi المعتمدة فقط، بينما تُستخدم مؤشرات PFO و PFOs لتتبع السمعة، وتقييمات الوكلاء والعقود الذكية، ولوحة الصدارة الأسبوعية ومكافآت الفرق المتساوية.
          </p>
          <h2 className="pt-2 text-base font-bold text-slate-900 dark:text-white">3. الفصل بين الأدلة المرصودة والتوقعات</h2>
          <p>
            لا تُعد التوقعات الاستشرافية أو رسومات الهولوجرام 4D نصيحة استثمارية أو أمنية ملزمة. يجب على المستخدمين التحقق من المصادر المرفقة قبل اتخاذ أي قرار تشغيلي.
          </p>
        </section>

        <section className="space-y-3 border-t border-slate-200 pt-6 text-sm leading-relaxed text-slate-700 dark:border-[#2B2856] dark:text-[#CBD5E1]" dir="ltr">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">4. Operational Terms, Separate Translation Plan & IP Rights</h2>
          <p>
            All transaction flows operate strictly on <strong>Pi Testnet / Sandbox</strong> with immutable existing subscription and payment ledgers. On-chain transfers enforce the network minimum (0.01 Pi). The community chat translation tier is isolated from main observatory plans at <strong>0.000001 Pi/day</strong> (1 to 1000 days).
          </p>
          <p>
            Creators retain intellectual property rights over agents and contracts published across the 9 modular portals. Foresight-Paths is an independent ecosystem project and is not officially endorsed by Pi Core Team unless explicitly listed in official Pi registries.
          </p>
        </section>

        <footer className="border-t border-slate-200 pt-4 text-xs text-indigo-700 dark:border-[#2B2856] dark:text-[#A5B4FC]">
          Pi, Pi Network and the Pi logo are trademarks of the Pi Community Company.
        </footer>
      </div>
    </main>
  );
}
