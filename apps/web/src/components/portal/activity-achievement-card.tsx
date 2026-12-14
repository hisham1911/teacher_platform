/**
 * Printable & WhatsApp-shareable achievement card displayed after completing
 * any core English Spark activity (Grammar, Reading, Listening, Writing).
 */
import { Link } from 'react-router';
import {
  ArrowLeft,
  Award,
  CalendarDays,
  MessageCircle,
  Printer,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type { ActivityRewardRecord } from '../../data/api-client/activity-rewards-client';
import { TEACHER_OFFICIAL_NAME } from '../../data/api-client/guestbook-client';
import type { ActivityMedal } from '../../features/progress/spark-points';
import { EnglishSparkLogo } from './english-spark-logo';

export type AchievementSkillAxis = 'grammar' | 'reading' | 'listening' | 'writing';

export interface ActivityAchievementCardProps {
  studentName: string;
  studentGrade?: string;
  activityTitle: string;
  axis: AchievementSkillAxis;
  score: number;
  total: number;
  percentage: number;
  points: number;
  medal: ActivityMedal;
  completedAt: string;
  previousBest?: ActivityRewardRecord | null;
}

const axisMeta: Record<
  AchievementSkillAxis,
  { label: string; chipClass: string }
> = {
  grammar: {
    label: 'القواعد Grammar',
    chipClass: 'border-violet-200 bg-violet-100/80 text-violet-900',
  },
  reading: {
    label: 'القراءة Reading',
    chipClass: 'border-sky-200 bg-sky-100/80 text-sky-900',
  },
  listening: {
    label: 'الاستماع Listening',
    chipClass: 'border-purple-200 bg-purple-100/80 text-purple-900',
  },
  writing: {
    label: 'الكتابة Writing',
    chipClass: 'border-emerald-200 bg-emerald-100/80 text-emerald-900',
  },
};

function getMedalMeta(medal: ActivityMedal): {
  label: string;
  badgeClass: string;
  statusMessage: string;
} {
  if (medal === 'gold') {
    return {
      label: 'وسام ذهبي',
      badgeClass: 'border-amber-300 bg-amber-100 text-amber-900',
      statusMessage: 'إتقان رائع! أُضيفت نقاطكِ ووسامكِ الذهبي إلى ملفكِ.',
    };
  }
  if (medal === 'silver') {
    return {
      label: 'وسام فضي',
      badgeClass: 'border-slate-300 bg-slate-100 text-slate-800',
      statusMessage: 'أداء مميز! أُضيفت نقاطكِ ووسامكِ الفضي إلى ملفكِ.',
    };
  }
  return {
    label: 'وسام الاجتهاد',
    badgeClass: 'border-orange-300 bg-orange-100 text-orange-900',
    statusMessage: 'خطوة طيبة! يمكنكِ المحاولة مجدداً لرفع نقاطكِ.',
  };
}

function formatArabicDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (!Number.isFinite(parsed.getTime())) {
    return new Intl.DateTimeFormat('ar-SA', { dateStyle: 'long' }).format(new Date());
  }
  return new Intl.DateTimeFormat('ar-SA', { dateStyle: 'long' }).format(parsed);
}

export function ActivityAchievementCard({
  studentName,
  studentGrade,
  activityTitle,
  axis,
  score,
  total,
  percentage,
  points,
  medal,
  completedAt,
  previousBest,
}: ActivityAchievementCardProps) {
  const axisInfo = axisMeta[axis];
  const medalInfo = getMedalMeta(medal);
  const completedDate = formatArabicDate(completedAt);

  const shareText = [
    '✨ بطاقة إنجاز في English Spark',
    `الطالبة: ${studentName}`,
    `أتمّت نشاط «${activityTitle}» (${axisInfo.label})`,
    `النتيجة: ${score} من ${total} (${percentage}%)`,
    `النقاط: +${points} نقطة (${medalInfo.label})`,
    `إشراف: ${TEACHER_OFFICIAL_NAME}`,
    `التاريخ: ${completedDate}`,
  ].join('\n');

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  return (
    <div className="grid gap-4 lg:grid-cols-[1.25fr_0.75fr]" dir="rtl">
      {/* Printable Achievement Card */}
      <article
        id="spark-achievement-card-print"
        dir="rtl"
        className="relative overflow-hidden rounded-3xl border-2 border-violet-300/90 bg-gradient-to-br from-white via-violet-50/40 to-sky-50/40 p-5 shadow-lg sm:p-7"
      >
        {/* Top brand accent bar */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-l from-violet-700 via-indigo-700 to-sky-600"
        />
        {/* Ambient decorative glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-14 -top-16 h-44 w-44 rounded-full bg-violet-300/20 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 -right-12 h-44 w-44 rounded-full bg-sky-300/20 blur-2xl"
        />

        <div className="relative z-10">
          {/* Card Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-violet-200/70 pb-4">
            <div className="flex items-center gap-3">
              <EnglishSparkLogo variant="icon" className="h-11 w-11 shadow-sm" />
              <div>
                <p
                  className="text-xs font-black tracking-wide text-violet-800"
                  dir="ltr"
                >
                  English Spark
                </p>
                <h3 className="text-sm font-black text-slate-950 sm:text-base">
                  بطاقة إنجاز وتميّز
                </h3>
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-black ${medalInfo.badgeClass}`}
            >
              <Award className="h-3.5 w-3.5 shrink-0" />
              <span>{medalInfo.label}</span>
            </span>
          </div>

          {/* Student & Activity */}
          <div className="mt-5 text-center">
            <p className="text-xs font-bold text-slate-500">تُمنح هذه البطاقة للطالبة</p>
            <p className="mt-1.5 text-2xl font-black text-slate-950 sm:text-3xl">
              {studentName}
            </p>
            {studentGrade && (
              <span className="mt-2 inline-flex items-center rounded-full border border-slate-200 bg-white/90 px-3 py-0.5 text-[11px] font-bold text-slate-600">
                {studentGrade}
              </span>
            )}
            <p className="mt-3 text-xs font-semibold leading-6 text-slate-700 sm:text-sm">
              لإتمامها نشاط
              <span className="mx-1.5 font-black text-slate-950">
                «{activityTitle}»
              </span>
              في محور{' '}
              <span
                className={`inline-flex items-center rounded-lg border px-2 py-0.5 text-xs font-black ${axisInfo.chipClass}`}
              >
                {axisInfo.label}
              </span>
            </p>
          </div>

          {/* Metrics Row */}
          <div className="mt-5 grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl border border-slate-200/80 bg-white/90 p-3 text-center shadow-2xs">
              <p className="text-[11px] font-bold text-slate-500">الدرجة</p>
              <p
                className="mt-1 text-base font-black tabular-nums text-slate-900 sm:text-lg"
                dir="ltr"
              >
                {score} / {total}
              </p>
            </div>
            <div className="rounded-2xl border border-sky-200/80 bg-sky-50/70 p-3 text-center shadow-2xs">
              <p className="text-[11px] font-bold text-sky-800">النسبة</p>
              <p className="mt-1 text-base font-black tabular-nums text-sky-950 sm:text-lg">
                {percentage}%
              </p>
            </div>
            <div className="rounded-2xl border border-amber-200/90 bg-amber-50/80 p-3 text-center shadow-2xs">
              <p className="text-[11px] font-bold text-amber-800">النقاط</p>
              <p className="mt-1 text-base font-black tabular-nums text-amber-950 sm:text-lg">
                +{points} نقطة
              </p>
            </div>
          </div>

          {/* Card Footer */}
          <div className="mt-5 flex flex-wrap items-end justify-between gap-3 border-t border-dashed border-violet-200 pt-4">
            <div>
              <p className="text-[10px] font-bold text-slate-500">إشراف</p>
              <p className="mt-0.5 text-sm font-black text-slate-900">
                {TEACHER_OFFICIAL_NAME}
              </p>
              <p className="text-[10px] font-semibold text-slate-500">
                متوسطة وثانوية الجرادية
              </p>
            </div>
            <div className="text-left">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-600">
                <CalendarDays className="h-3.5 w-3.5 shrink-0 text-violet-600" />
                <span>{completedDate}</span>
              </p>
              <p className="mt-1 text-[10px] font-black text-violet-700" dir="ltr">
                English Spark Portal
              </p>
            </div>
          </div>
        </div>
      </article>

      {/* Action Sidebar (never printed) */}
      <div className="flex flex-col justify-between gap-3">
        <div className="rounded-2xl border border-violet-200/80 bg-gradient-to-br from-violet-50/90 via-white to-amber-50/50 p-4 shadow-xs">
          <p className="flex items-center gap-1.5 text-xs font-black text-violet-900">
            <Trophy className="h-4 w-4 shrink-0 text-amber-500" />
            <span>تم تسجيل الإنجاز في {axisInfo.label}</span>
          </p>
          <p className="mt-1.5 text-xs font-semibold leading-5 text-slate-600">
            {medalInfo.statusMessage}
          </p>
          {previousBest && (
            <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2 text-[11px] font-bold text-amber-900">
              أفضل نتيجة محفوظة لكِ في هذا النشاط: {previousBest.percentage}%
            </p>
          )}
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-violet-200 bg-white px-5 text-sm font-black text-violet-900 shadow-xs transition hover:bg-violet-50 active:scale-95"
          >
            <Printer className="h-4 w-4 shrink-0" />
            <span>طباعة البطاقة</span>
          </button>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#25D366] px-5 text-sm font-black text-white shadow-md shadow-emerald-700/20 transition hover:bg-[#1ebe5b] active:scale-95"
          >
            <MessageCircle className="h-4 w-4 shrink-0" />
            <span>مشاركة عبر واتساب</span>
          </a>

          <Link
            to="/profile"
            className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-2xl bg-violet-700 px-4 text-xs font-black text-white shadow-xs transition hover:bg-violet-800"
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span>عرض ملفي</span>
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
          </Link>
        </div>
      </div>
    </div>
  );
}
