import { ShieldCheck } from 'lucide-react';
import { PortalShell } from '../../components/portal/portal-nav';

export default function PrivacyPage() {
  return (
    <PortalShell>
      <article className="mx-auto max-w-3xl divide-y divide-slate-100 rounded-3xl border border-violet-100 bg-white/95 p-6 leading-8 text-slate-700 shadow-xs ring-1 ring-slate-900/5 sm:p-10">
        <header className="pb-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-violet-50 px-3 py-1 text-xs font-black text-violet-800">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            <span>آخر تحديث: ديسمبر 2026</span>
          </span>
          <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-950">سياسة الخصوصية</h1>
          <p className="mt-3 text-sm font-semibold text-slate-600 sm:text-base">
            توضّح هذه السياسة البيانات التي تعالجها بوابة English Spark التعليمية لتقديم الدروس
            والتدريبات التفاعلية وملف الطالبة، والخيارات المتاحة للطالبات والمعلمات.
          </p>
        </header>

        <section aria-labelledby="privacy-data" className="py-6">
          <h2 id="privacy-data" className="text-xl font-black text-slate-950">
            البيانات التي نعالجها
          </h2>
          <ul className="mt-2.5 list-disc space-y-2 pr-6 text-sm font-semibold text-slate-600">
            <li>الاسم والصف الدراسي ومفتاح الطالبة ورمز الدخول الرباعي المحفوظة في ملف الطالبة.</li>
            <li>سجلات إنجاز الدروس والتدريبات والمسابقات والنقاط والأوسمة المكتسبة.</li>
            <li>المشاركات والأسئلة المنشورة في سجل الزوار وجدار «أصوات تحب الوطن» واستفسارات الدروس.</li>
          </ul>
        </section>

        <section aria-labelledby="privacy-use" className="py-6">
          <h2 id="privacy-use" className="text-xl font-black text-slate-950">
            لماذا نستخدم البيانات
          </h2>
          <p className="mt-2.5 text-sm font-semibold text-slate-600">
            نستخدم هذه البيانات لحفظ تقدّم الطالبة محلياً على جهازها ومزامنتها عند استعادة ملفها
            من جهاز آخر، وعرض لوحات الشرف والنتائج للمعلمات. لا تُستخدم بيانات الطالبات لأي أغراض إعلانية.
          </p>
        </section>

        <section aria-labelledby="privacy-storage" className="py-6">
          <h2 id="privacy-storage" className="text-xl font-black text-slate-950">
            التخزين المحلي والسحابي
          </h2>
          <p className="mt-2.5 text-sm font-semibold text-slate-600">
            تُحفظ بيانات الملف محلياً في المتصفح (localStorage) وتُزامن عند التفعيل مع قاعدة بيانات
            البوابة السحابية، ويمكن للطالبة إخفاء ملفها من الجهاز في أي وقت من صفحة ملفها الشخصي.
          </p>
        </section>

        <section aria-labelledby="privacy-rights" className="pt-6">
          <h2 id="privacy-rights" className="text-xl font-black text-slate-950">
            الطلبات والأسئلة
          </h2>
          <p className="mt-2.5 text-sm font-semibold text-slate-600">
            لطلب تعديل أو حذف مشاركة أو نتيجة، يمكن التواصل مع معلمات اللغة الإنجليزية المشرفات على
            البوابة.
          </p>
        </section>
      </article>
    </PortalShell>
  );
}
