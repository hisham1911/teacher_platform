/**
 * English Spark visual Achievement Map on the home page.
 * Modeled after Ship of Knowledge's AchievementMap, built in English Spark's
 * royal-violet & indigo palette and driven live by student rewards across all 5 axes.
 */
import { Link } from 'react-router';
import {
  ArrowLeft,
  BookOpen,
  BookText,
  CheckCircle2,
  Headphones,
  PenLine,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react';
import { useStudentProgressSummary } from '../../features/progress/use-student-progress';
import type { AxisProgress } from '../../features/progress/learning-progress';
import type { ActivityAxis } from '../../features/progress/spark-points';
import { formatRemainingActivities } from '../../lib/arabic-format';

interface StationVisual {
  icon: typeof BookOpen;
  tone: string;
  glow: string;
}

const stationStyles: Record<ActivityAxis, StationVisual> = {
  grammar: {
    icon: BookOpen,
    tone: 'from-violet-400/25 to-indigo-300/10 border-violet-300/25',
    glow: 'text-violet-200',
  },
  reading: {
    icon: BookText,
    tone: 'from-sky-400/25 to-blue-300/10 border-sky-300/25',
    glow: 'text-sky-200',
  },
  listening: {
    icon: Headphones,
    tone: 'from-fuchsia-400/25 to-purple-300/10 border-fuchsia-300/25',
    glow: 'text-fuchsia-200',
  },
  writing: {
    icon: PenLine,
    tone: 'from-emerald-400/25 to-teal-300/10 border-emerald-300/25',
    glow: 'text-emerald-200',
  },
  competitions: {
    icon: Trophy,
    tone: 'from-amber-400/25 to-yellow-300/10 border-amber-300/25',
    glow: 'text-amber-200',
  },
};

function StationCard({ axis, index }: { axis: AxisProgress; index: number }) {
  const style = stationStyles[axis.axis];
  const Icon = style.icon;

  return (
    <Link
      to={axis.path}
      className={`group relative overflow-hidden rounded-2xl border bg-gradient-to-br p-3.5 backdrop-blur-md transition-all hover:-translate-y-0.5 hover:bg-white/15 ${style.tone}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -start-1 -top-2 text-4xl font-black text-white/[0.06]"
      >
        {index + 1}
      </span>

      <div className="relative flex items-center justify-between gap-2">
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 ${style.glow}`}
        >
          <Icon className="h-4 w-4 shrink-0" />
        </span>

        {axis.isComplete ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300/35 bg-emerald-300/20 px-2 py-0.5 text-[9px] font-black text-emerald-100">
            <CheckCircle2 className="h-3 w-3 shrink-0" />
            <span>مكتمل</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2 py-0.5 text-[9px] font-black tabular-nums text-white/80">
            <Star className="h-3 w-3 shrink-0 text-amber-300" />
            <span dir="ltr">
              {axis.completed} / {axis.total}
            </span>
          </span>
        )}
      </div>

      <p className="relative mt-2.5 text-xs font-black text-white">
        {axis.labelAr}{' '}
        <span className="text-[10px] font-bold text-white/60" dir="ltr">
          · {axis.labelEn}
        </span>
      </p>
      <p className="relative mt-0.5 text-[10px] font-semibold leading-4 text-white/70">
        {axis.isComplete
          ? 'أنهيتِ جميع أنشطة هذا المحور بنجاح'
          : `${formatRemainingActivities(axis.remaining)} لإكمال المحور`}
      </p>

      <div className="relative mt-2.5 h-1.5 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-gradient-to-l from-amber-300 via-violet-300 to-emerald-300 transition-all duration-500"
          style={{ width: `${axis.percent}%` }}
        />
      </div>

      <span className="relative mt-2.5 inline-flex items-center gap-1 text-[10px] font-black text-amber-200 transition-colors group-hover:text-amber-100">
        <span>{axis.isComplete ? 'راجعي المهارة' : 'ابدئي الآن'}</span>
        <ArrowLeft className="h-3 w-3 shrink-0 transition-transform group-hover:-translate-x-0.5" />
      </span>
    </Link>
  );
}

export function AchievementMap() {
  const summary = useStudentProgressSummary();
  const identity = summary.identity;
  const overall = summary.overallProgress;
  const coreAxes = summary.axisProgress.filter((axis) => axis.axis !== 'competitions');
  const competitionAxis = summary.axisProgress.find((axis) => axis.axis === 'competitions');

  return (
    <section
      data-achievement-map="true"
      className="relative overflow-hidden rounded-3xl border border-violet-900/20 bg-gradient-to-br from-[#1B1145] via-[#281663] to-[#13193E] p-5 text-white shadow-xl sm:p-7"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-20 -top-24 h-64 w-64 rounded-full bg-violet-400/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-16 h-64 w-64 rounded-full bg-amber-400/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-200/60 to-transparent"
      />

      <div className="relative z-10">
        {/* Top Row: Identity Greeting & KPIs */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-3">
            <span className="animate-float-gentle flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-amber-300/30 bg-amber-300/15 text-amber-200 shadow-lg shadow-amber-900/20">
              <Sparkles className="h-7 w-7 shrink-0" />
            </span>
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/25 bg-amber-300/10 px-3 py-1 text-[10px] font-black text-amber-100">
                <Trophy className="h-3 w-3 shrink-0" />
                <span>خريطة إنجاز English Spark</span>
              </span>
              <h3 className="mt-2 text-xl font-black sm:text-2xl">
                {identity
                  ? `رحلة ${identity.name} في إتقان الإنجليزية`
                  : 'ابدئي رحلتكِ على خريطة الإنجاز'}
              </h3>
              <p className="mt-1 max-w-2xl text-[11px] font-semibold leading-6 text-violet-100/80 sm:text-xs">
                كل نشاط أو مسابقة تُتمّينها تُضيء محطتها هنا تلقائياً وتُضاف إلى رصيدكِ الكلّي
                من مسارات المنصة.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-2xl border border-white/15 bg-white/10 px-2.5 py-2.5 backdrop-blur-md sm:px-4">
              <p className="text-[10px] font-bold text-violet-100/75">الرصيد</p>
              <p className="mt-0.5 text-lg font-black tabular-nums text-amber-200">
                {summary.points}
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 px-2.5 py-2.5 backdrop-blur-md sm:px-4">
              <p className="text-[10px] font-bold text-violet-100/75">الأنشطة المُنجزة</p>
              <p className="mt-0.5 text-lg font-black tabular-nums text-white">
                {overall.completed}/{overall.total}
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 px-2.5 py-2.5 backdrop-blur-md sm:px-4">
              <p className="text-[10px] font-bold text-violet-100/75">الأوسمة</p>
              <p className="mt-0.5 text-lg font-black tabular-nums text-emerald-200">
                {summary.unlockedBadgesCount}/{summary.totalBadgesCount}
              </p>
            </div>
          </div>
        </div>

        {/* Overall Journey Progress Bar */}
        <div className="mt-5">
          <div className="flex items-center justify-between text-[11px] font-bold text-violet-100/80">
            <span>مسار الإتقان الكلّي</span>
            <span className="tabular-nums">
              {overall.percent}% · {formatRemainingActivities(overall.remaining)}
            </span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-l from-amber-300 via-violet-300 to-emerald-300 transition-all duration-500"
              style={{ width: `${overall.percent}%` }}
            />
          </div>
        </div>

        {/* Core 4 Skill Stations */}
        <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {coreAxes.map((axis, index) => (
            <StationCard key={axis.axis} axis={axis} index={index} />
          ))}
        </div>

        {/* 5th Milestone Row: Competitions & Initiatives */}
        {competitionAxis && (
          <Link
            to={competitionAxis.path}
            className="group mt-3 flex flex-col gap-3 rounded-2xl border border-amber-300/25 bg-gradient-to-l from-amber-400/15 via-white/10 to-violet-400/10 px-4 py-3.5 backdrop-blur-md transition hover:border-amber-300/50 hover:bg-white/15 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-300/30 bg-amber-300/20 text-amber-200">
                <Trophy className="h-5 w-5 shrink-0" />
              </span>
              <div>
                <p className="text-xs font-black text-white sm:text-sm">
                  محطة التنافس: {competitionAxis.labelAr}
                </p>
                <p className="mt-0.5 text-[10px] font-semibold text-violet-100/75 sm:text-xs">
                  {competitionAxis.completed} من {competitionAxis.total} مسارات تنافسية ومبادرات
                  مكتملة · نافسي على لوحة الشرف
                </p>
              </div>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl bg-amber-400 px-3.5 py-2 text-[11px] font-black text-slate-950 shadow-xs transition group-hover:bg-amber-300 sm:self-center">
              <span>افتحي المسابقات</span>
              <ArrowLeft className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:-translate-x-0.5" />
            </span>
          </Link>
        )}

        {!identity ? (
          <p className="mt-3 rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-[11px] font-semibold text-violet-100/85">
            أنشئي ملفكِ من البطاقة بالأعلى لتحفظي نقاطكِ وأوسمتكِ على كل الأجهزة وتُضاء رحلتكِ
            هنا تلقائياً.
          </p>
        ) : (
          <p className="mt-3 text-[11px] font-semibold text-violet-100/70">
            {overall.remaining === 0
              ? 'أنهيتِ جميع مسارات البوابة بنجاح!'
              : `أتممتِ ${overall.completedAxes} من ${overall.totalAxes} محاور رئيسية · و${formatRemainingActivities(overall.remaining)} لإكمال جميع مسارات البوابة.`}
          </p>
        )}
      </div>
    </section>
  );
}
