import { FileCheck2 } from 'lucide-react';
import { PortalShell } from '../../components/portal/portal-nav';

export default function TermsPage() {
  return (
    <PortalShell>
      <article className="mx-auto max-w-3xl divide-y divide-slate-100 rounded-3xl border border-violet-100 bg-white/95 p-6 leading-8 text-slate-700 shadow-xs ring-1 ring-slate-900/5 sm:p-10">
        <header className="pb-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-violet-50 px-3 py-1 text-xs font-black text-violet-800">
            <FileCheck2 className="h-3.5 w-3.5 shrink-0" />
            <span>آخر تحديث: ديسمبر 2026</span>
          </span>
          <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-950">شروط الاستخدام</h1>
          <p className="mt-3 text-sm font-semibold text-slate-600 sm:text-base">
            باستخدام بوابة English Spark التعليمية، يلتزم المستخدمون بالاستخدام التعليمي اللائق
            ومراعاة الآداب العامة عند كتابة الاستفسارات والمشاركات.
          </p>
        </header>

        <section aria-labelledby="terms-content" className="py-6">
          <h2 id="terms-content" className="text-xl font-black text-slate-950">
            المحتوى والمشاركات
          </h2>
          <p className="mt-2.5 text-sm font-semibold text-slate-600">
            يُمنع نشر الروابط الخارجية أو أرقام الهواتف أو أي محتوى غير لائق في سجل الزوار أو
            استفسارات الدروس، وتحتفظ المعلمات المشرفات بحق مراجعة المشاركات وحذف المخالف منها.
          </p>
        </section>

        <section aria-labelledby="terms-results" className="py-6">
          <h2 id="terms-results" className="text-xl font-black text-slate-950">
            النقاط والأوسمة والشهادات
          </h2>
          <p className="mt-2.5 text-sm font-semibold text-slate-600">
            تُحتسب النقاط والأوسمة التشجيعية وشهادات الإتمام الرقمية لدعم التعلّم والتحفيز الذاتي
            داخل البوابة، ولا تمثل وثيقة رسمية صادرة من جهة خارجية.
          </p>
        </section>

        <section aria-labelledby="terms-profile" className="pt-6">
          <h2 id="terms-profile" className="text-xl font-black text-slate-950">
            ملف الطالبة ومفتاح الاستعادة
          </h2>
          <p className="mt-2.5 text-sm font-semibold text-slate-600">
            تتحمل الطالبة مسؤولية الاحتفاظ بمفتاح ملفها (ESP-XXXX-XXXX) ورمز الدخول الرباعي
            لاستعادة تقدمها من أي جهاز آخر.
          </p>
        </section>
      </article>
    </PortalShell>
  );
}
