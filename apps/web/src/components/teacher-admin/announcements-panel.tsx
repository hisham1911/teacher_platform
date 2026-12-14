/**
 * Teacher motivational pinned message editor for the English Spark Teacher Dashboard.
 * Saves to localStorage immediately and syncs to Supabase so all students see it
 * at the top of the home page and profile page.
 */
import { useEffect, useState } from 'react';
import { GraduationCap, Megaphone, Save, Trash2 } from 'lucide-react';
import { TEACHER_OFFICIAL_NAME } from '../../data/api-client/guestbook-client';
import {
  fetchTeacherPinnedMessage,
  getTeacherPinnedMessage,
  saveTeacherPinnedMessage,
} from '../../data/api-client/teacher-pinned-client';

export function AnnouncementsPanel({
  notify,
}: {
  notify: (message: string) => void;
}) {
  const initial = getTeacherPinnedMessage();
  const [pinnedMessage, setPinnedMessage] = useState(initial.pinnedMessage);
  const [author, setAuthor] = useState(initial.author || TEACHER_OFFICIAL_NAME);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    void fetchTeacherPinnedMessage().then((synced) => {
      if (!active) return;
      setPinnedMessage(synced.pinnedMessage);
      setAuthor(synced.author || TEACHER_OFFICIAL_NAME);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await saveTeacherPinnedMessage({
        pinnedMessage: pinnedMessage.trim(),
        author: author.trim() || TEACHER_OFFICIAL_NAME,
      });
      setPinnedMessage(updated.pinnedMessage);
      setAuthor(updated.author);
      notify(
        updated.pinnedMessage
          ? 'تم حفظ ونشر الرسالة التحفيزية للطالبات بنجاح ✅'
          : 'تم إخفاء الرسالة التحفيزية من الصفحة الرئيسية 🗑️',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleClear = async () => {
    setSaving(true);
    try {
      setPinnedMessage('');
      await saveTeacherPinnedMessage({
        pinnedMessage: '',
        author: author.trim() || TEACHER_OFFICIAL_NAME,
      });
      notify('تم مسح الرسالة التحفيزية وإخفاؤها من الصفحة الرئيسية 🗑️');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="rounded-3xl border border-amber-200/80 bg-white p-5 shadow-xs sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-md">
            <Megaphone className="h-5 w-5 shrink-0" />
          </span>
          <div>
            <h2 className="text-base font-black text-slate-950 sm:text-lg">
              الرسالة التحفيزية المثبتة أعلى الرئيسية
            </h2>
            <p className="text-xs font-semibold text-slate-500">
              سطر تشجيعي يظهر في أعلى البوابة وملف الطالبة لجميع الطالبات. عند مسحه يُخفى تماماً.
            </p>
          </div>
        </div>
        {pinnedMessage.trim() && (
          <button
            type="button"
            onClick={() => void handleClear()}
            disabled={saving}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
          >
            <Trash2 className="h-3.5 w-3.5 shrink-0" />
            <span>مسح الرسالة</span>
          </button>
        )}
      </div>

      <div className="mt-4 space-y-4">
        <div>
          <label
            htmlFor="pinned-message-input"
            className="mb-1 block text-xs font-bold text-slate-700"
          >
            نص الرسالة التحفيزية:
          </label>
          <textarea
            id="pinned-message-input"
            rows={3}
            value={pinnedMessage}
            onChange={(event) => setPinnedMessage(event.target.value)}
            placeholder="اكتبي رسالة تشجيعية أو تهنئة للطالبات تظهر أعلى الصفحة الرئيسية..."
            className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 p-3.5 text-sm font-bold text-slate-900 placeholder-slate-400 focus:border-amber-400 focus:bg-white focus:outline-hidden focus:ring-4 focus:ring-amber-100"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="pinned-author-input"
              className="mb-1 block text-xs font-bold text-slate-700"
            >
              صفة الكاتب / التوقيع:
            </label>
            <input
              id="pinned-author-input"
              type="text"
              value={author}
              onChange={(event) => setAuthor(event.target.value)}
              placeholder={TEACHER_OFFICIAL_NAME}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:border-amber-400 focus:bg-white focus:outline-hidden"
            />
          </div>
        </div>

        {pinnedMessage.trim() && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-3 sm:p-4">
            <span className="mb-2 block text-[10px] font-black text-amber-800">
              معاينة مباشرة لشكل الرسالة على الصفحة الرئيسية:
            </span>
            <div className="esp-marquee-container flex h-9 sm:h-10 items-center gap-2.5 rounded-full border border-amber-300/80 bg-gradient-to-r from-amber-50 via-violet-50/60 to-amber-50 px-3 shadow-xs">
              <div className="flex shrink-0 items-center gap-1.5 rounded-full bg-gradient-to-r from-violet-700 to-indigo-700 px-2.5 py-0.5 text-[10px] sm:text-[11px] font-black text-white shadow-xs">
                <GraduationCap className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                <span>رسالة المعلمة 📌</span>
              </div>
              <span className="hidden shrink-0 text-[10px] font-black text-violet-950 sm:inline">
                {author.trim() || TEACHER_OFFICIAL_NAME}:
              </span>
              <div className="relative min-w-0 flex-1 overflow-hidden">
                <div className="animate-esp-marquee" aria-hidden="true">
                  <span className="text-xs font-black text-slate-800">
                    {pinnedMessage.trim()} ✦ {pinnedMessage.trim()} ✦{' '}
                  </span>
                  <span className="text-xs font-black text-slate-800">
                    {pinnedMessage.trim()} ✦ {pinnedMessage.trim()} ✦{' '}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={saving}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl bg-violet-700 px-6 py-3 text-sm font-black text-white shadow-md transition hover:bg-violet-800 active:scale-[0.98] disabled:opacity-60"
          >
            <Save className="h-4 w-4 shrink-0" />
            <span>{saving ? 'جاري الحفظ...' : 'حفظ ونشر الرسالة'}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
