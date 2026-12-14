import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, Globe2 } from 'lucide-react';

const PORTALS = [
  { id: 'wallet', name: 'PFO Wallet', ar: 'محفظة PFO', description: 'Read-only Pi wallet overview on Pi Testnet.', detail: 'محفظة قراءة فقط متصلة ببيئة Pi Testnet.', url: 'https://pfo-wallet-testnet-portal-h1s4kuzi5-ze0ro99s-projects.vercel.app', icon: '◈', ready: true },
  { id: 'intelligence', name: 'Foresight Intelligence', ar: 'الاستخبارات الاستشرافية', description: 'The independent Testnet portal deployment is not provisioned yet.', detail: 'لم يُجهّز نشر مستقل لهذه البوابة على Testnet بعد.', url: null, icon: '◎', ready: false },
  { id: 'link-sentinel', name: 'Link Sentinel', ar: 'حارس الروابط', description: 'The independent Testnet portal deployment is not provisioned yet.', detail: 'لم يُجهّز نشر مستقل لهذه البوابة على Testnet بعد.', url: null, icon: '⌁', ready: false },
  { id: 'scenario-studio', name: 'Scenario Studio', ar: 'استوديو السيناريوهات', description: 'The independent Testnet portal deployment is not provisioned yet.', detail: 'لم يُجهّز نشر مستقل لهذه البوابة على Testnet بعد.', url: null, icon: '◇', ready: false },
  { id: 'neural-4d', name: 'Pi Neural 4D Observatory', ar: 'مرصد Pi العصبي رباعي الأبعاد', description: 'The independent Testnet portal deployment is not provisioned yet.', detail: 'لم يُجهّز نشر مستقل لهذه البوابة على Testnet بعد.', url: null, icon: '✧', ready: false },
  { id: 'agent-economy', name: 'PFO Agent Economy', ar: 'اقتصاد وكلاء PFO', description: 'The independent Testnet portal deployment is not provisioned yet.', detail: 'لم يُجهّز نشر مستقل لهذه البوابة على Testnet بعد.', url: null, icon: '⌘', ready: false },
  { id: 'cyber-defense', name: 'Foresight Cyber Defense', ar: 'الدفاع السيبراني', description: 'The independent Testnet portal deployment is not provisioned yet.', detail: 'لم يُجهّز نشر مستقل لهذه البوابة على Testnet بعد.', url: null, icon: '⬡', ready: false },
  { id: 'hermes-hosting', name: 'Hermes Hosting', ar: 'استضافة Hermes', description: 'The independent Testnet portal deployment is not provisioned yet.', detail: 'لم يُجهّز نشر مستقل لهذه البوابة على Testnet بعد.', url: null, icon: '⌬', ready: false },
  { id: 'community', name: 'Foresight Community', ar: 'مجتمع Foresight', description: 'The independent Testnet portal deployment is not provisioned yet.', detail: 'لم يُجهّز نشر مستقل لهذه البوابة على Testnet بعد.', url: null, icon: '◉', ready: false },
] as const;

export default function TestnetPortalDirectoryPage() {
  return (
    <main dir="rtl" className="min-h-screen bg-[#07070B] text-[#F3F4F6]">
      <header className="border-b border-white/10 bg-[#090D17]/95">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-200 transition hover:text-cyan-200">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            العودة إلى المرصد
          </Link>
          <span className="rounded-full border border-sky-300/25 bg-sky-300/10 px-3 py-1 text-[11px] font-bold text-sky-100">TESTNET</span>
        </div>
      </header>

      <section className="mx-auto max-w-[1600px] px-4 pb-12 pt-8 sm:px-6 sm:pt-12">
        <div className="mb-8 rounded-3xl border border-sky-300/15 bg-gradient-to-br from-sky-300/[0.09] via-white/[0.025] to-violet-300/[0.07] p-5 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="max-w-4xl">
              <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.24em] text-sky-200/75">FORESIGHT PATHS · TESTNET PORTAL NETWORK</p>
              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-4xl">بوابات منظومة Foresight Paths — شبكة الاختبار</h1>
              <p className="mt-3 text-sm leading-7 text-slate-300 sm:text-base">
                فهرس معزول لشبكة الاختبار. لا تظهر روابط Mainnet هنا، ولا تُعرض أي بوابة كأنها جاهزة على Testnet ما لم يكن لها نشر مستقل تم التحقق منه.
              </p>
              <p className="mt-2 text-xs leading-6 text-slate-400" dir="ltr">
                Isolated Testnet directory. Mainnet deployments, accounts, payment receipts, and entitlements are never substituted or imported.
              </p>
            </div>
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-sky-200/20 bg-sky-200/[0.08] text-3xl text-sky-100">
              <Globe2 className="h-7 w-7" aria-hidden="true" />
            </div>
          </div>
          <div className="mt-6 flex flex-wrap gap-2 text-[11px]">
            <span className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-slate-200">1 نشر مستقل جاهز</span>
            <span className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-slate-200">8 عمليات نشر لم تُجهز</span>
            <span className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-slate-200">بيانات وقواعد Testnet فقط</span>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {PORTALS.map((portal) => (
            <article key={portal.id} className="flex min-h-[205px] flex-col rounded-2xl border border-white/10 bg-white/[0.035] p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-sky-200/15 bg-sky-200/[0.07] text-2xl text-sky-100" aria-hidden="true">{portal.icon}</div>
                <span className={portal.ready ? 'rounded-full border border-emerald-300/20 bg-emerald-300/[0.07] px-2.5 py-1 text-[10px] font-semibold text-emerald-200' : 'rounded-full border border-amber-200/20 bg-amber-200/[0.05] px-2.5 py-1 text-[10px] font-semibold text-amber-100'}>
                  {portal.ready ? 'نشر Testnet موجود' : 'لم يُجهّز على Testnet'}
                </span>
              </div>
              <h2 className="mt-4 text-base font-bold text-white">{portal.ar}</h2>
              <p className="mt-1 text-xs font-semibold text-sky-100/90" dir="ltr">{portal.name}</p>
              <p className="mt-3 text-xs leading-6 text-slate-400">{portal.detail}</p>
              <p className="mt-auto pt-4 text-[10px] leading-5 text-slate-500" dir="ltr">{portal.description}</p>
              {portal.url ? (
                <a href={portal.url} target="_blank" rel="noopener noreferrer" aria-label="Open Testnet wallet in a new tab" className="mt-4 inline-flex min-h-10 items-center justify-between rounded-xl border border-sky-200/20 bg-sky-200/[0.06] px-3 text-xs font-bold text-sky-100 transition hover:border-sky-100/50 hover:bg-sky-200/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-200">
                  <span>فتح محفظة Testnet</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              ) : (
                <div aria-disabled="true" className="mt-4 inline-flex min-h-10 items-center justify-center rounded-xl border border-white/5 bg-white/[0.02] px-3 text-xs font-semibold text-slate-500">
                  بانتظار نشر مستقل واجتياز CI
                </div>
              )}
            </article>
          ))}
        </div>

        <div className="mt-8 rounded-2xl border border-amber-200/15 bg-amber-200/[0.035] p-4 text-xs leading-7 text-amber-50/80">
          <strong className="text-amber-100">فصل الشبكات:</strong>
          بوابة المحفظة المرتبطة هنا مهيأة لـPi Testnet. البوابات الثماني الأخرى لم تُنشأ لها مشاريع Vercel مستقلة على Testnet بعد؛ لا تستخدم روابط Mainnet بدلاً منها. تبقى مدفوعات Testnet والاشتراكات ومكافآت PFO مقيدة حتى اجتياز بوابات الإصدار الخاصة بها.
        </div>
      </section>
    </main>
  );
}
