/**
 * Slim single-line RTL marquee bar displaying the teacher's motivational pinned message.
 * Hidden completely when no motivational message is set.
 */
import { useEffect, useState } from 'react';
import { GraduationCap } from 'lucide-react';
import {
  fetchTeacherPinnedMessage,
  getTeacherPinnedMessage,
  TEACHER_PINNED_UPDATED_EVENT,
  type TeacherPinnedContent,
} from '../../data/api-client/teacher-pinned-client';

export function TeacherPinnedMessageCard() {
  const [content, setContent] = useState<TeacherPinnedContent>(getTeacherPinnedMessage);

  useEffect(() => {
    void fetchTeacherPinnedMessage();
    const handleUpdate = () => setContent(getTeacherPinnedMessage());
    window.addEventListener(TEACHER_PINNED_UPDATED_EVENT, handleUpdate);
    return () => {
      window.removeEventListener(TEACHER_PINNED_UPDATED_EVENT, handleUpdate);
    };
  }, []);

  const message = content.pinnedMessage.trim();
  if (!message) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="رسالة المعلمة التحفيزية"
      className="mx-auto max-w-6xl px-4 pt-3 pb-0"
    >
      <div className="esp-marquee-container flex h-9 sm:h-10 items-center gap-2.5 rounded-full border border-amber-300/80 bg-gradient-to-r from-amber-50 via-violet-50/60 to-amber-50 px-3 shadow-xs backdrop-blur-md">
        <div className="flex shrink-0 items-center gap-1.5 rounded-full bg-gradient-to-r from-violet-700 to-indigo-700 px-2.5 py-0.5 text-[10px] sm:text-[11px] font-black text-white shadow-xs">
          <GraduationCap className="h-3.5 w-3.5 shrink-0 text-amber-300" />
          <span>رسالة المعلمة 📌</span>
        </div>
        <span className="hidden shrink-0 text-[10px] font-black text-violet-950 sm:inline">
          {content.author || 'معلمات اللغة الإنجليزية'}:
        </span>
        <div className="relative min-w-0 flex-1 overflow-hidden">
          <span className="sr-only">{message}</span>
          <div className="animate-esp-marquee" aria-hidden="true">
            <span className="text-xs font-black text-slate-800">
              {message} ✦ {message} ✦{' '}
            </span>
            <span className="text-xs font-black text-slate-800">
              {message} ✦ {message} ✦{' '}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
