/**
 * Student profile page for English Spark (/profile):
 * accessible with no teacher-issued code, showing points, activities completed,
 * gold & silver medals, per-skill-axis progress bars, badge gallery, streak,
 * and cross-device identity management.
 */
import { useEffect } from 'react';
import { Link } from 'react-router';
import {
  ArrowLeft,
  BadgeCheck,
  BookOpen,
  BookText,
  Flame,
  Headphones,
  KeyRound,
  Medal,
  PenLine,
  Sparkles,
  Trophy,
  UserRound,
} from 'lucide-react';
import { PublicBackdrop } from '../../components/layout/root-layout';
import { PortalFooter, PortalNav } from '../../components/portal/portal-nav';
import { StudentBadgesGallery } from '../../components/portal/student-badges-gallery';
import { StudentCompetitionStats } from '../../components/portal/student-competition-stats';
import { useAllCompetitionLeaderboards } from '../../features/progress/use-competition-leaderboards';
import { StudentIdentityPanel } from '../../components/portal/student-identity-panel';
import { TeacherPinnedMessageCard } from '../../components/portal/teacher-pinned-message-card';
import type { ActivityRewardRecord } from '../../data/api-client/activity-rewards-client';
import type { StudentIdentity } from '../../data/api-client/student-identity-client';
import type { AxisProgress, OverallProgress } from '../../features/progress/learning-progress';
import type { ActivityAxis, AxisTone, PointsBreakdown } from '../../features/progress/spark-points';
import { recordDailyVisit, type StudentStreakData } from '../../features/progress/student-streak-client';
import { useStudentProgressSummary } from '../../features/progress/use-student-progress';

const formatDate = (value: string | null): string =>
  value ? new Intl.DateTimeFormat('ar-SA', { dateStyle: 'long' }).format(new Date(value)) : '—';

const statToneClasses = {
  amber: 'text-amber-900',
  violet: 'text-violet-900',
  yellow: 'text-amber-800',
  slate: 'text-slate-800',
  orange: 'text-orange-700',
} as const;

const axisBarColors: Record<AxisTone, string> = {
  violet: 'bg-violet-600',
  sky: 'bg-sky-600',
  purple: 'bg-purple-600',
  emerald: 'bg-emerald-600',
  amber: 'bg-amber-500',
};

const axisIconByKind: Record<ActivityAxis, typeof BookOpen> = {
  grammar: BookOpen,
  reading: BookText,
  listening: Headphones,
  writing: PenLine,
  competitions: Trophy,
};

function StatCell({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: number;
  hint?: string;
  tone: keyof typeof statToneClasses;
}) {
  return (
    <div className="bg-white px-4 py-3.5 text-center">
      <p className="text-[11px] font-bold text-slate-500">{label}</p>
      <p className={`mt-1 text-xl font-black tabular-nums ${statToneClasses[tone]}`}>
        {value}
        {hint && <span className="ms-1 text-[11px] font-bold text-slate-400">{hint}</span>}
      </p>
    </div>
  );
}

export default function StudentProfilePage() {
  const summary = useStudentProgressSummary();
  const identity = summary.identity;
  const { leaderboards, loading: loadingLeaderboards } = useAllCompetitionLeaderboards(
    Boolean(identity),
  );

  useEffect(() => {
    if (identity?.studentKey) {
      recordDailyVisit(identity.studentKey);
    }
  }, [identity?.studentKey]);

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip bg-slate-50/40" dir="rtl">
      <PublicBackdrop />
      <PortalNav />

      <main className="relative z-10 mx-auto w-full max-w-5xl flex-1 px-4 pb-16 pt-6 sm:px-6 sm:pt-8">
        <div className="mb-4">
          <TeacherPinnedMessageCard />
        </div>

        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-black text-violet-800 transition hover:text-violet-950"
        >
          <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
          <span>العودة إلى English Spark</span>
        </Link>

        <ProfileHero identity={identity} streak={summary.streak} />

        <ProfileStats
          points={summary.points}
          completedCount={summary.completedCount}
          totalActivities={summary.totalActivities}
          goldMedals={summary.goldMedals}
          silverMedals={summary.silverMedals}
          streakDays={identity ? summary.streak.streak : 0}
        />

        <PointsBreakdownCard breakdown={summary.pointsBreakdown} total={summary.points} />

        {identity && (
          <div className="mt-6">
            <StudentCompetitionStats
              leaderboards={leaderboards}
              loading={loadingLeaderboards}
              mode="profile"
            />
          </div>
        )}

        <section className="mt-6">
          <h2 className="flex items-center gap-2 text-base font-black text-slate-950 sm:text-lg">
            <Sparkles className="h-4 w-4 shrink-0 text-violet-600" />
            <span>تقدّمكِ في محاور المهارات</span>
          </h2>
          <p className="mt-1 text-xs font-semibold text-slate-500">
            نسبة الإنجاز محسوبة مباشرة من دروس وأنشطة English Spark في كل محور.
          </p>
          <AxisProgressList
            axes={summary.axisProgress}
            overall={summary.overallProgress}
          />
        </section>

        {summary.rewards.length > 0 && <RecentRewards rewards={summary.rewards} />}

        <StudentBadgesGallery
          rewards={summary.rewards}
          results={summary.results}
          streak={identity ? summary.streak.streak : 0}
        />

        <section className="mt-7">
          <h2 className="flex items-center gap-2 text-base font-black text-slate-950 sm:text-lg">
            <UserRound className="h-4 w-4 shrink-0 text-violet-600" />
            <span>إدارة ملفكِ ومفتاحكِ</span>
          </h2>
          <p className="mb-3 mt-1 text-xs font-semibold text-slate-500">
            يمكنكِ إنشاء ملف جديد، أو تعديل اسمكِ وصفكِ، أو استعادة حسابكِ من جهاز آخر.
          </p>
          <StudentIdentityPanel />
        </section>
      </main>

      <PortalFooter />
    </div>
  );
}

function ProfileHero({
  identity,
  streak,
}: {
  identity: StudentIdentity | null;
  streak: StudentStreakData;
}) {
  const initial = identity?.name.trim().charAt(0) ?? 'S';

  return (
    <section className="mt-4 overflow-hidden rounded-3xl border border-violet-200/80 bg-white shadow-sm">
      <div className="relative overflow-hidden border-b border-violet-100 bg-gradient-to-l from-violet-50 via-white to-amber-50/70 p-5 sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-12 -top-16 h-44 w-44 rounded-full bg-violet-300/20 blur-3xl"
        />
        <div className="relative flex flex-wrap items-center gap-4">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-700 to-indigo-800 text-2xl font-black text-white shadow-md shadow-violet-800/20">
            {initial}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-black text-slate-950 sm:text-2xl">
                {identity ? identity.name : 'مرحباً بكِ في ملف الطالبة'}
              </h1>
              {identity && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-100 px-2.5 py-0.5 text-[10px] font-black text-emerald-800">
                  <BadgeCheck className="h-3 w-3 shrink-0" />
                  <span>ملف نشط</span>
                </span>
              )}
            </div>
            <p className="mt-1 text-xs font-semibold text-slate-500 sm:text-sm">
              {identity
                ? `${identity.grade} · عضو منذ ${formatDate(identity.createdAt)}`
                : 'أنشئي ملفكِ من الأسفل ليُحفظ رصيدكِ وأوسمتكِ تلقائياً بلا كود من المعلمة.'}
            </p>
            {identity && (
              <p
                className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white/90 px-2.5 py-1 font-mono text-[11px] font-black text-slate-700"
                dir="ltr"
              >
                <KeyRound className="h-3.5 w-3.5 shrink-0 text-violet-600" />
                <span>{identity.studentKey}</span>
              </p>
            )}
          </div>
          {identity && (
            <div className="rounded-2xl border border-orange-200 bg-orange-50 px-4 py-3 text-center">
              <p className="flex items-center justify-center gap-1 text-[11px] font-black text-orange-800">
                <Flame className="h-3.5 w-3.5 shrink-0 text-orange-600" />
                <span>سلسلة المواظبة</span>
              </p>
              <p className="mt-0.5 text-2xl font-black tabular-nums text-orange-900">
                {streak.streak} {streak.streak === 1 ? 'يوم' : 'أيام'}
              </p>
              <p className="text-[10px] font-bold text-orange-700">
                {streak.isWelcomeBack
                  ? 'أهلاً بعودتكِ 🌸'
                  : streak.streak >= 2
                    ? 'استمري بتألّق!'
                    : 'بداية موفقة!'}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function ProfileStats({
  points,
  completedCount,
  totalActivities,
  goldMedals,
  silverMedals,
  streakDays,
}: {
  points: number;
  completedCount: number;
  totalActivities: number;
  goldMedals: number;
  silverMedals: number;
  streakDays: number;
}) {
  return (
    <div className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-violet-200/80 bg-slate-100 shadow-sm sm:grid-cols-5">
      <StatCell label="نقاطكِ" value={points} tone="amber" />
      <StatCell
        label="أنشطة مكتملة"
        value={completedCount}
        hint={`من ${totalActivities}`}
        tone="violet"
      />
      <StatCell label="أوسمة ذهبية" value={goldMedals} tone="yellow" />
      <StatCell label="أوسمة فضية" value={silverMedals} tone="slate" />
      <StatCell label="أيام المواظبة" value={streakDays} tone="orange" />
    </div>
  );
}

function PointsBreakdownCard({
  breakdown,
  total,
}: {
  breakdown: PointsBreakdown;
  total: number;
}) {
  return (
    <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-black text-slate-950 sm:text-lg">
          <Sparkles className="h-4 w-4 shrink-0 text-violet-600" />
          <span>تفصيل نقاطكِ في English Spark</span>
        </h2>
        <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-black text-violet-800">
          المجموع {total} نقطة
        </span>
      </div>
      <ul className="mt-3 divide-y divide-slate-100">
        {breakdown.items.map((item) => {
          const Icon = axisIconByKind[item.axis];
          return (
            <li key={item.axis} className="flex items-center justify-between gap-3 py-2.5">
              <span className="flex min-w-0 items-center gap-2.5 text-xs font-bold text-slate-700">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-700">
                  <Icon className="h-4 w-4 shrink-0" />
                </span>
                <span className="truncate">
                  {item.labelAr} <span className="text-[11px] font-semibold text-slate-400">({item.labelEn})</span>
                </span>
              </span>
              <span className="shrink-0 text-xs font-black tabular-nums text-violet-800">
                {item.points} نقطة
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function AxisProgressList({
  axes,
  overall,
}: {
  axes: AxisProgress[];
  overall: OverallProgress;
}) {
  return (
    <div className="mt-3 overflow-hidden rounded-2xl border border-slate-200 bg-white">
      {axes.map((axis) => (
        <div
          key={axis.axis}
          className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-4 py-3.5 last:border-b-0"
        >
          <div className="min-w-[150px] flex-1">
            <Link
              to={axis.path}
              className="text-sm font-black text-slate-900 transition hover:text-violet-700"
            >
              {axis.labelAr}
            </Link>
            <p className="text-[11px] font-semibold text-slate-500" dir="ltr">
              {axis.labelEn}
            </p>
          </div>
          <ProgressBar percent={axis.percent} barClass={axisBarColors[axis.tone]} />
          <span className="w-20 text-end text-xs font-black tabular-nums text-slate-700">
            {axis.completed} / {axis.total}
          </span>
          <span className="w-12 text-end text-xs font-black tabular-nums text-violet-700">
            {axis.percent}%
          </span>
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-3 bg-violet-50/70 px-4 py-3.5">
        <p className="min-w-[150px] flex-1 text-sm font-black text-violet-950">
          التقدّم الكلي في المنصة
        </p>
        <ProgressBar percent={overall.percent} barClass="bg-violet-700" />
        <span className="w-20 text-end text-xs font-black tabular-nums text-violet-900">
          {overall.completed} / {overall.total}
        </span>
        <span className="w-12 text-end text-xs font-black tabular-nums text-violet-800">
          {overall.percent}%
        </span>
      </div>
    </div>
  );
}

function ProgressBar({ percent, barClass }: { percent: number; barClass: string }) {
  return (
    <div className="h-2.5 w-full max-w-[320px] flex-1 overflow-hidden rounded-full bg-slate-100">
      <div
        className={`h-full rounded-full transition-all duration-500 ${barClass}`}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}

function RecentRewards({ rewards }: { rewards: ActivityRewardRecord[] }) {
  return (
    <section className="mt-6">
      <h2 className="flex items-center gap-2 text-base font-black text-slate-950 sm:text-lg">
        <Trophy className="h-4 w-4 shrink-0 text-amber-600" />
        <span>آخر إنجازاتكِ</span>
      </h2>
      <ul className="mt-3 divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {rewards.slice(0, 6).map((reward) => (
          <li
            key={reward.id}
            className="flex flex-wrap items-center gap-3 px-4 py-3 text-xs font-semibold"
          >
            <Medal
              className={`h-4 w-4 shrink-0 ${
                reward.medal === 'gold'
                  ? 'text-amber-500'
                  : reward.medal === 'silver'
                    ? 'text-slate-400'
                    : 'text-orange-500'
              }`}
            />
            <span className="min-w-[160px] flex-1 font-black text-slate-900">
              {reward.activityTitle}
            </span>
            <span className="font-mono font-bold text-slate-600" dir="ltr">
              {reward.score}/{reward.total}
            </span>
            <span className="w-14 text-end font-black tabular-nums text-emerald-800">
              {reward.percentage}%
            </span>
            <span className="w-20 text-end font-black tabular-nums text-amber-700">
              +{reward.points}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
