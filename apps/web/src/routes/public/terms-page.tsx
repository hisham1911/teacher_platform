import { PortalShell } from '../../components/portal/portal-nav';

export default function TermsPage() {
  return (
    <PortalShell>
      <article className="mx-auto max-w-3xl space-y-7 rounded-3xl border border-violet-100 bg-white/95 p-6 leading-8 text-slate-700 shadow-xs sm:p-10">
        <header>
          <p className="text-sm font-bold text-violet-700">آخر تحديث: ديسمبر 2026</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">شروط الاستخدام</h1>
          <p className="mt-3">
            باستخدام بوابة English Spark التعليمية، يلتزم المستخدمون بالاستخدام التعليمي اللائق
            ومراعاة الآداب العامة عند كتابة الاستفسارات والمشاركات.
          </p>
        </header>

        <section aria-labelledby="terms-content">
          <h2 id="terms-content" className="text-xl font-bold text-slate-950">المحتوى والمشاركات</h2>
          <p className="mt-2">
            يُمنع نشر الروابط الخارجية أو أرقام الهواتف أو أي محتوى غير لائق في سجل الزوار أو
            استفسارات الدروس، وتحتفظ المعلمات المشرفات بحق مراجعة المشاركات وحذف المخالف منها.
          </p>
        </section>

        <section aria-labelledby="terms-results">
          <h2 id="terms-results" className="text-xl font-bold text-slate-950">النقاط والأوسمة والشهادات</h2>
          <p className="mt-2">
            تُحتسب النقاط والأوسمة التشجيعية وشهادات الإتمام الرقمية لدعم التعلّم والتحفيز الذاتي
            داخل البوابة، ولا تمثل وثيقة رسمية صادرة من جهة خارجية.
          </p>
        </section>

        <section aria-labelledby="terms-profile">
          <h2 id="terms-profile" className="text-xl font-bold text-slate-950">ملف الطالبة ومفتاح الاستعادة</h2>
          <p className="mt-2">
            تتحمل الطالبة مسؤولية الاحتفاظ بمفتاح ملفها (`ESP-XXXX-XXXX`) ورمز الدخول الرباعي
            لاستعادة تقدمها من أي جهاز آخر.
          </p>
        </section>
      </article>
    </PortalShell>
  );
}
