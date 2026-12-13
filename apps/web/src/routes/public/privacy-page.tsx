import { PortalShell } from '../../components/portal/portal-nav';

export default function PrivacyPage() {
  return (
    <PortalShell>
      <article className="mx-auto max-w-3xl space-y-7 rounded-3xl border border-violet-100 bg-white/95 p-6 leading-8 text-slate-700 shadow-xs sm:p-10">
        <header>
          <p className="text-sm font-bold text-violet-700">آخر تحديث: ديسمبر 2026</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">سياسة الخصوصية</h1>
          <p className="mt-3">
            توضح هذه السياسة البيانات التي تعالجها بوابة English Spark التعليمية لتقديم الدروس
            والتدريبات التفاعلية وملف الطالبة، والخيارات المتاحة للطالبات والمعلمات.
          </p>
        </header>

        <section aria-labelledby="privacy-data">
          <h2 id="privacy-data" className="text-xl font-bold text-slate-950">البيانات التي نعالجها</h2>
          <ul className="mt-2 list-disc space-y-2 pr-6">
            <li>الاسم والصف الدراسي ومفتاح الطالبة ورمز الدخول الرباعي المحفوظة في ملف الطالبة.</li>
            <li>سجلات إنجاز الدروس والتدريبات والمسابقات والنقاط والأوسمة المكتسبة.</li>
            <li>المشاركات والأسئلة المنشورة في سجل الزوار وجدار «أصوات تحب الوطن» واستفسارات الدروس.</li>
          </ul>
        </section>

        <section aria-labelledby="privacy-use">
          <h2 id="privacy-use" className="text-xl font-bold text-slate-950">لماذا نستخدم البيانات</h2>
          <p className="mt-2">
            نستخدم هذه البيانات لحفظ تقدّم الطالبة محلياً على جهازها ومزامنتها عند استعادة ملفها
            من جهاز آخر، وعرض لوحات الشرف والنتائج للمعلمات. لا تُستخدم بيانات الطالبات لأي أغراض إعلانية.
          </p>
        </section>

        <section aria-labelledby="privacy-storage">
          <h2 id="privacy-storage" className="text-xl font-bold text-slate-950">التخزين المحلي والسحابي</h2>
          <p className="mt-2">
            تُحفظ بيانات الملف محلياً في المتصفح (`localStorage`) وتُزامن عند التفعيل مع قاعدة بيانات
            البوابة السحابية، ويمكن للطالبة إخفاء ملفها من الجهاز في أي وقت من صفحة ملفها الشخصي.
          </p>
        </section>

        <section aria-labelledby="privacy-rights">
          <h2 id="privacy-rights" className="text-xl font-bold text-slate-950">الطلبات والأسئلة</h2>
          <p className="mt-2">
            لطلب تعديل أو حذف مشاركة أو نتيجة، يمكن التواصل مع معلمات اللغة الإنجليزية المشرفات على
            البوابة.
          </p>
        </section>
      </article>
    </PortalShell>
  );
}
