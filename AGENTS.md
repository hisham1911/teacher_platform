# AGENTS.md — بوابة English Spark التعليمية

## البنية

```text
apps/web/          React 19 + Vite + TypeScript strict (SPA, تُنشر على Vercel كـ Static)
  src/app/         التوجيه (`router.tsx`) ونقطة الدخول (`App.tsx`)
  src/components/  مكوّنات التخطيط والبوابة (`layout/`, `portal/`)
  src/data/        عملاء Supabase REST/localStorage (`api-client/`) والمحتوى (`content/`)
  src/features/    منطق التقدم والنقاط والأوسمة وسلسلة المواظبة (`progress/`)
  src/routes/      صفحات البوابة التعليمية (`portal/`) والصفحات العامة (`public/`)
```

> تم فصل منصة الـSaaS ومحرك `.NET 10` القديم إلى مجلد مستقل (`f:\teacher-saas-platform`) مع حفظ نقطة أرشيف على التاج `archive/pre-saas-removal`.

## قواعد إلزامية

- ممنوع Next.js أو Supabase SDK في الواجهة؛ التواصل مع Supabase يتم عبر `fetch` لـREST API داخل `src/data/api-client/` مع fallback محلي عبر `localStorage`.
- متغيرات `VITE_*` مكشوفة للمتصفح — ممنوع وضع أي Secret أو `service_role` key فيها.
- لا Secrets في Git؛ استخدم `*.example` فقط.
- ملف الطالبة (`/profile`) مخصص للمرحلتين المتوسطة والثانوية فقط (بلا صفوف ابتدائية)، ويُدار ذاتياً بمفتاح `ESP-XXXX-XXXX` ورمز رباعي بدون كود من المعلمة.
- Tailwind CSS 4 + ESLint + Vitest في `apps/web`.

## أوامر الجودة

من مجلد `apps/web`:
```bash
npm run lint && npm run typecheck && npm run test && npm run build
```
