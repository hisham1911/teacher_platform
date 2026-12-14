/**
 * Celebratory header band + printable landscape certificate & WhatsApp-shareable
 * achievement card displayed after completing any core English Spark activity
 * (Grammar, Reading, Listening, Writing).
 */
import { Link } from 'react-router';
import {
  ArrowLeft,
  Award,
  BadgeCheck,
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

const sparkFlecks = Array.from({ length: 12 }, (_, index) => ({
  left: `${7 + index * 7.6}%`,
  top: `${(index % 4) * 11 + 4}%`,
  delay: `${index * 0.14}s`,
  size: index % 3 === 0 ? 9 : 6,
  toneClass: index % 2 === 0 ? 'bg-amber-300/80' : 'bg-sky-300/75',
}));

const axisMeta: Record<AchievementSkillAxis, { label: string }> = {
  grammar: { label: 'القواعد Grammar' },
  reading: { label: 'القراءة Reading' },
  listening: { label: 'الاستماع Listening' },
  writing: { label: 'الكتابة Writing' },
};

function getMedalMeta(medal: ActivityMedal): {
  label: string;
  pillClass: string;
  statusMessage: string;
} {
  if (medal === 'gold') {
    return {
      label: 'وسام ذهبي',
      pillClass:
        'from-amber-300 via-yellow-400 to-amber-500 text-amber-950 ring-1 ring-amber-500/40',
      statusMessage: 'إتقان رائع! أُضيفت نقاطكِ ووسامكِ الذهبي إلى ملفكِ.',
    };
  }
  if (medal === 'silver') {
    return {
      label: 'وسام فضي',
      pillClass:
        'from-slate-200 via-slate-300 to-slate-400 text-slate-900 ring-1 ring-slate-400/50',
      statusMessage: 'أداء مميز! أُضيفت نقاطكِ ووسامكِ الفضي إلى ملفكِ.',
    };
  }
  return {
    label: 'وسام الاجتهاد',
    pillClass:
      'from-orange-300 via-amber-400 to-orange-500 text-orange-950 ring-1 ring-orange-500/40',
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
    <div className="space-y-5" dir="rtl">
      {/* Full-width Celebration Band above the certificate (never printed) */}
      <div className="spark-celebrate-pop relative overflow-hidden rounded-3xl border border-violet-400/35 bg-gradient-to-br from-[#1B1040] via-violet-950 to-[#0E1E4A] p-5 text-white shadow-xl sm:p-6">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          {sparkFlecks.map((fleck, index) => (
            <span
              key={index}
              className={`spark-celebrate-fleck absolute rounded-sm ${fleck.toneClass}`}
              style={{
                left: fleck.left,
                top: fleck.top,
                width: fleck.size,
                height: fleck.size,
                animationDelay: fleck.delay,
              }}
            />
          ))}
        </div>

        <div className="relative z-10 flex flex-col items-center text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-black text-sky-100">
            <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-amber-300" />
            <span>تم تسجيل الإنجاز في {axisInfo.label}</span>
          </span>

          <h3 className="mt-3 text-xl font-black sm:text-2xl">
            تألّق رائع يا {studentName}!
          </h3>
          <p className="mt-1 text-xs font-semibold text-violet-100/80 sm:text-sm">
            {medalInfo.statusMessage}
          </p>

          <div className="mt-4 grid w-full max-w-lg grid-cols-3 gap-2.5">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-2.5 sm:p-3">
              <p className="text-[10px] font-bold text-violet-100/75">الدرجة</p>
              <p className="mt-0.5 text-base font-black tabular-nums text-white sm:text-lg" dir="ltr">
                {score} / {total}
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-2.5 sm:p-3">
              <p className="text-[10px] font-bold text-violet-100/75">النسبة</p>
              <p className="mt-0.5 text-base font-black tabular-nums text-white sm:text-lg">
                {percentage}%
              </p>
            </div>
            <div className="spark-celebrate-glow rounded-2xl border border-amber-300/40 bg-amber-400/15 p-2.5 sm:p-3">
              <p className="text-[10px] font-bold text-amber-100/85">النقاط</p>
              <p className="mt-0.5 text-base font-black tabular-nums text-amber-200 sm:text-lg">
                +{points}
              </p>
            </div>
          </div>

          <div
            className={`mt-3.5 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-l px-4 py-1.5 text-xs font-black shadow-md ${medalInfo.pillClass}`}
          >
            <Award className="h-3.5 w-3.5 shrink-0" />
            <span>{medalInfo.label}</span>
          </div>
        </div>
      </div>

      {previousBest && (
        <p className="rounded-2xl border border-amber-200 bg-amber-50/85 px-4 py-2.5 text-center text-[11px] font-bold text-amber-900">
          أفضل نتيجة سابقة لكِ في هذا النشاط: {previousBest.score} من {previousBest.total} ({previousBest.percentage}%) — وتبقى محفوظة في ملفكِ.
        </p>
      )}

      {/* 2-Column Landscape Certificate + Actions */}
      <div className="grid gap-5 lg:grid-cols-[1.32fr_0.68fr] lg:items-start">
        {/* Printable Landscape Certificate */}
        <article
          id="spark-achievement-card-print"
          dir="rtl"
          className="relative overflow-hidden rounded-3xl border-2 border-violet-600 bg-gradient-to-br from-[#F8F6FF] via-white to-[#EEF5FF] p-5 shadow-xl shadow-violet-950/15 ring-1 ring-inset ring-amber-400/40 sm:p-7"
        >
          {/* Decorative corner arcs */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-16 -top-20 h-52 w-52 rounded-full border-[24px] border-violet-400/15"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-20 -right-14 h-48 w-48 rounded-full bg-sky-400/15 blur-2xl"
          />

          <div className="relative z-10">
            {/* Compact Header Row: Round Medallion + Filled Medal Pill */}
            <div className="flex items-center justify-between gap-2.5 border-b border-violet-200/80 pb-3.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-700 via-indigo-700 to-sky-600 p-1.5 shadow-md shadow-violet-900/20 ring-2 ring-amber-300/80 sm:h-14 sm:w-14">
                  <EnglishSparkLogo
                    variant="icon"
                    className="h-9 w-9 rounded-full sm:h-10 sm:w-10"
                  />
                </span>
                <div>
                  <p className="text-[10px] font-black tracking-wide text-violet-700" dir="ltr">
                    English Spark
                  </p>
                  <p className="text-sm font-black text-slate-950">بطاقة إنجاز وتميّز</p>
                </div>
              </div>

              <span
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full bg-gradient-to-l px-3 py-1 text-[10px] font-black shadow-sm sm:px-3.5 sm:text-[11px] ${medalInfo.pillClass}`}
              >
                <Award className="h-3.5 w-3.5 shrink-0" />
                <span>{medalInfo.label}</span>
              </span>
            </div>

            {/* Calm 3-Line Center Body */}
            <div className="mt-4 text-center">
              <p className="text-[11px] font-bold text-slate-500">تُمنح هذه البطاقة للطالبة</p>
              <p className="mt-1 text-2xl font-black text-violet-950 sm:text-[30px] sm:leading-tight">
                {studentName}
              </p>
              <p className="mt-1.5 text-xs font-semibold leading-5 text-slate-600">
                لإتمامها نشاط
                <span className="mx-1 font-black text-slate-950">«{activityTitle}»</span>
                في محور{' '}
                <span className="font-black text-violet-800">{axisInfo.label}</span>
                {studentGrade ? (
                  <span className="text-slate-500"> · {studentGrade}</span>
                ) : null}
              </p>
            </div>

            {/* Three Pale-Tinted Stat Tiles */}
            <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-2.5">
              <div className="rounded-[14px] bg-violet-50/90 px-2 py-2.5 text-center sm:px-3">
                <p className="text-[9px] font-bold text-violet-700">النقاط</p>
                <p className="mt-0.5 whitespace-nowrap text-sm font-black tabular-nums text-violet-950 sm:text-base">
                  +{points} نقطة
                </p>
              </div>
              <div className="rounded-[14px] bg-amber-50/90 px-2 py-2.5 text-center sm:px-3">
                <p className="text-[9px] font-bold text-amber-700">النسبة</p>
                <p className="mt-0.5 whitespace-nowrap text-sm font-black tabular-nums text-amber-950 sm:text-base">
                  {percentage}%
                </p>
              </div>
              <div className="rounded-[14px] bg-sky-50/90 px-2 py-2.5 text-center sm:px-3">
                <p className="text-[9px] font-bold text-sky-700">الدرجة</p>
                <p
                  className="mt-0.5 whitespace-nowrap text-sm font-black tabular-nums text-sky-950 sm:text-base"
                  dir="ltr"
                >
                  {score} / {total}
                </p>
              </div>
            </div>

            {/* Compact Footer */}
            <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-dashed border-violet-200 pt-3.5">
              <div>
                <p className="text-[10px] font-bold text-slate-500">إشراف</p>
                <p className="mt-0.5 text-sm font-black text-slate-900">
                  {TEACHER_OFFICIAL_NAME}
                </p>
              </div>
              <div className="text-left">
                <p className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500">
                  <CalendarDays className="h-3 w-3 shrink-0 text-violet-600" />
                  <span>{completedDate}</span>
                </p>
                <p className="mt-0.5 text-[10px] font-black text-violet-700">
                  متوسطة وثانوية الجرادية · English Spark
                </p>
              </div>
            </div>
          </div>
        </article>

        {/* Action Column (never printed) */}
        <div className="space-y-3">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl bg-[#25D366] px-5 text-sm font-black text-white shadow-md shadow-emerald-700/20 transition hover:bg-[#1ebe5b] active:scale-95"
          >
            <MessageCircle className="h-5 w-5 shrink-0" />
            <span>مشاركة عبر واتساب</span>
          </a>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-violet-200 bg-white px-5 text-sm font-black text-violet-950 shadow-xs transition hover:bg-violet-50 active:scale-95"
          >
            <Printer className="h-4 w-4 shrink-0" />
            <span>طباعة البطاقة</span>
          </button>

          <Link
            to="/profile"
            className="inline-flex min-h-12 w-full items-center justify-center gap-1.5 rounded-2xl bg-violet-700 px-5 text-sm font-black text-white shadow-sm shadow-violet-700/20 transition hover:bg-violet-800"
          >
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>عرض ملفي</span>
            <ArrowLeft className="h-4 w-4 shrink-0" />
          </Link>

          <div className="rounded-2xl border border-violet-200/80 bg-violet-50/70 p-3.5">
            <p className="flex items-center gap-1.5 text-[11px] font-black text-violet-900">
              <Trophy className="h-3.5 w-3.5 shrink-0 text-amber-500" />
              <span>تمت إضافة النقاط والوسام إلى ملفكِ</span>
            </p>
            <p className="mt-1 text-[10px] font-semibold leading-5 text-violet-800">
              تجدين نقاطكِ وتفصيل مهاراتكِ وأوسمتكِ محفوظة تلقائياً في ملف الطالبة.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
