/**
 * Continuity cards on English Spark's home page:
 * 1) Continue where you left off
 * 2) Daily streak (gentle, penalty-free)
 * 3) Today's task
 */
import { useEffect } from 'react';
import { Link } from 'react-router';
import {
  ArrowLeft,
  BookOpen,
  BookText,
  Flame,
  Headphones,
  PenLine,
  Sparkles,
  Target,
} from 'lucide-react';
import {
  getDailyTask,
  getNextRecommendedActivity,
} from '../../features/progress/daily-engagement';
import { recordDailyVisit } from '../../features/progress/student-streak-client';
import { useStudentProgressSummary } from '../../features/progress/use-student-progress';
import type { ActivityAxis } from '../../features/progress/spark-points';
import { formatPoints, formatStreakDays } from '../../lib/arabic-format';

const axisIcons: Record<Exclude<ActivityAxis, 'competitions'>, typeof BookOpen> = {
  grammar: BookOpen,
  reading: BookText,
  listening: Headphones,
  writing: PenLine,
};

export function HomeContinuityStrip() {
  const summary = useStudentProgressSummary();

  useEffect(() => {
    if (summary.identity?.studentKey) {
      recordDailyVisit(summary.identity.studentKey);
    }
  }, [summary.identity?.studentKey]);

  const nextActivity = getNextRecommendedActivity(summary.rewards);
  const dailyTask = getDailyTask(summary.rewards);
  const streak = summary.streak;
  const hasProfile = Boolean(summary.identity);

  if (!nextActivity || !dailyTask) {
    return null;
  }

  const NextIcon = axisIcons[nextActivity.axis];
  const isNewStudent = summary.completedCount === 0;

  return (
    <section
      aria-label="المتابعة والمواظبة ومهمة اليوم"
      data-home-section="continuity"
      className="animate-page-enter mx-auto max-w-6xl px-4 pb-10"
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {/* 1. Continue Learning Card */}
        <article className="relative flex flex-col justify-between overflow-hidden rounded-3xl border border-violet-200/80 bg-gradient-to-br from-white via-violet-50/45 to-indigo-50/35 p-5 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-700 text-white shadow-md shadow-violet-900/15">
                <NextIcon className="h-6 w-6 shrink-0" />
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-violet-200 bg-violet-100/80 px-2.5 py-0.5 text-[10px] font-black text-violet-900">
                <Sparkles className="h-3 w-3 shrink-0 text-amber-500" />
                <span>{isNewStudent ? 'ابدئي رحلتكِ' : 'أكملي التعلم'}</span>
              </span>
            </div>

            <div className="mt-3">
              <span className="text-[10px] font-bold text-slate-500">
                محور {nextActivity.axisLabelAr} • النشاط {nextActivity.orderInAxis}
              </span>
              <h3 className="mt-1 text-base font-black text-slate-950 sm:text-lg">
                {nextActivity.titleAr}
              </h3>
              <p className="mt-1 line-clamp-2 text-xs font-semibold leading-relaxed text-slate-600">
                {nextActivity.description}
              </p>
            </div>
          </div>

          <div className="mt-4 border-t border-violet-100/80 pt-3">
            <Link
              to={nextActivity.route}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-violet-700 px-4 py-2.5 text-xs font-black text-white shadow-md shadow-violet-900/15 transition hover:bg-violet-800 active:scale-[0.98] sm:text-sm"
            >
              <span>{isNewStudent ? 'ابدئي النشاط الآن' : 'تابعي من حيث توقفتِ'}</span>
              <ArrowLeft className="h-4 w-4 shrink-0" />
            </Link>
          </div>
        </article>

        {/* 2. Daily Streak Card */}
        <article
          data-home-streak-card="true"
          className="relative flex flex-col justify-between overflow-hidden rounded-3xl border border-amber-200/80 bg-gradient-to-br from-white via-amber-50/45 to-orange-50/30 p-5 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:shadow-md"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-md shadow-amber-900/15">
                <Flame className="h-6 w-6 shrink-0" />
              </span>
              <span className="rounded-full border border-amber-300/80 bg-amber-100/80 px-2.5 py-0.5 text-[10px] font-black text-amber-950 tabular-nums">
                {formatStreakDays(streak.streak)}
              </span>
            </div>

            <div className="mt-3">
              <span className="text-[10px] font-black tracking-wide text-amber-700">
                سلسلة أيام المواظبة
              </span>
              <h3 className="mt-1 text-base font-black text-slate-950 sm:text-lg">
                {!hasProfile
                  ? 'ابدئي سلسلة مواظبتكِ'
                  : streak.streak > 1
                    ? `يومكِ الـ ${streak.streak} على التوالي`
                    : 'بداية رحلة مميزة'}
              </h3>
              <p className="mt-1 text-xs font-semibold leading-relaxed text-slate-600">
                {!hasProfile
                  ? 'أنشئي ملف الطالبة أولاً ليُحتسب حضوركِ اليومي وتُحفظ سلسلتكِ دون ضغط.'
                  : streak.isWelcomeBack
                    ? 'أهلاً بعودتكِ يا متألقة! سعيدات برؤيتكِ من جديد في English Spark.'
                    : streak.streak > 1
                      ? 'استمري في الحضور اليومي واجمعي نقاطكِ وأوسمتكِ في كل مهارة.'
                      : 'زيارتكِ اليومية تبني مهارتكِ خطوة بخطوة وتحفظ سلسلتكِ دون ضغط.'}
              </p>
            </div>
          </div>

          <div className="mt-4 border-t border-amber-100/80 pt-3">
            <Link
              to="/profile"
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl border border-amber-300/70 bg-amber-100/80 px-4 py-2.5 text-xs font-black text-amber-950 transition hover:bg-amber-200/80 sm:text-sm"
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-700" />
              <span>تابعي أوسمتكِ وسلسلتكِ</span>
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
            </Link>
          </div>
        </article>

        {/* 3. Today's Task Card */}
        <article
          data-home-daily-task="true"
          className="relative flex flex-col justify-between overflow-hidden rounded-3xl border border-sky-200/80 bg-gradient-to-br from-white via-sky-50/45 to-indigo-50/30 p-5 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:shadow-md md:col-span-2 lg:col-span-1"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-600 to-indigo-700 text-white shadow-md shadow-sky-900/15">
                <Target className="h-6 w-6 shrink-0" />
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-black ${
                  dailyTask.isCompleted
                    ? 'border border-emerald-300 bg-emerald-100/80 text-emerald-900'
                    : hasProfile
                      ? 'border border-sky-300 bg-sky-100/80 text-sky-950'
                      : 'border border-amber-300 bg-amber-100/80 text-amber-950'
                }`}
              >
                {dailyTask.isCompleted
                  ? 'مكتملة بنجاح ✓'
                  : hasProfile
                    ? `حتى ${formatPoints(dailyTask.pointsReward)}`
                    : 'تحتاج ملف طالبة لحفظ النقاط'}
              </span>
            </div>

            <div className="mt-3">
              <span className="text-[10px] font-black tracking-wide text-sky-700">
                مهمة اليوم
              </span>
              <h3 className="mt-1 text-base font-black text-slate-950 sm:text-lg">
                {dailyTask.title}
              </h3>
              <p className="mt-1 line-clamp-2 text-xs font-semibold leading-relaxed text-slate-600">
                {dailyTask.subtitle}
              </p>
            </div>
          </div>

          <div className="mt-4 border-t border-sky-100/80 pt-3">
            <Link
              to={dailyTask.route}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-sky-700 px-4 py-2.5 text-xs font-black text-white shadow-md shadow-sky-950/15 transition hover:bg-sky-800 active:scale-[0.98] sm:text-sm"
            >
              <span>{dailyTask.isCompleted ? 'مراجعة مهمة اليوم' : 'إنجاز مهمة اليوم'}</span>
              <ArrowLeft className="h-4 w-4 shrink-0" />
            </Link>
          </div>
        </article>
      </div>
    </section>
  );
}
