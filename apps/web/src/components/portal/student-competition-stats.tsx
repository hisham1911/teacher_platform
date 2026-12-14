import type { ComponentType } from 'react';
import { Link, useInRouterContext } from 'react-router';
import {
  ArrowLeft,
  Award,
  Compass,
  GraduationCap,
  Timer,
  Trophy,
  UserRound,
} from 'lucide-react';
import {
  buildStudentChallengeStats,
  formatAttemptsCount,
  formatCompetitionScore,
  type CompetitionCategory,
  type CompetitionLeaderboardData,
} from '../../data/api-client/competition-stats-client';
import { useStudentProgressSummary } from '../../features/progress/use-student-progress';

export interface StudentCompetitionStatsProps {
  leaderboards: Record<CompetitionCategory, CompetitionLeaderboardData> | null;
  loading?: boolean;
  mode?: 'competitions' | 'profile';
  className?: string;
}

const challengeIcons: Record<CompetitionCategory, ComponentType<{ className?: string }>> = {
  million: Award,
  speed: Timer,
  placement: GraduationCap,
  competition: Compass,
};

const toneStyles = {
  amber: {
    iconBg: 'bg-amber-100 text-amber-800 border-amber-200',
    accent: 'text-amber-800',
  },
  rose: {
    iconBg: 'bg-rose-100 text-rose-800 border-rose-200',
    accent: 'text-rose-800',
  },
  indigo: {
    iconBg: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    accent: 'text-indigo-800',
  },
  emerald: {
    iconBg: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    accent: 'text-emerald-800',
  },
} as const;

export function StudentCompetitionStats({
  leaderboards,
  loading = false,
  mode = 'competitions',
  className = '',
}: StudentCompetitionStatsProps) {
  const inRouter = useInRouterContext();
  const summary = useStudentProgressSummary();
  const identity = summary.identity;

  const stats = buildStudentChallengeStats(
    leaderboards,
    summary.rewards,
    summary.results,
    identity,
  );

  const renderActionLink = (
    to: string,
    label: string,
    classes: string,
  ) =>
    inRouter ? (
      <Link to={to} className={classes}>
        <span>{label}</span>
        <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
      </Link>
    ) : (
      <a href={to} className={classes}>
        <span>{label}</span>
        <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
      </a>
    );

  return (
    <section
      className={`overflow-hidden rounded-3xl border border-violet-200/85 bg-white shadow-xl backdrop-blur-xl ${className}`}
      dir="rtl"
    >
      {/* Header */}
      <div className="relative overflow-hidden border-b border-violet-100 bg-gradient-to-l from-violet-50 via-white to-amber-50/70 p-5 sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-10 -top-10 h-32 w-32 rounded-full bg-violet-300/20 blur-2xl"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-700 to-indigo-800 text-white shadow-md shadow-violet-700/20">
              <Trophy className="h-5 w-5 shrink-0" />
            </span>
            <div>
              <h2 className="text-base font-black text-slate-950 sm:text-lg">
                إحصائياتكِ في المسابقات
              </h2>
              <p className="mt-0.5 text-xs font-semibold text-slate-500">
                أفضل نتيجة، عدد المحاولات، وترتيبكِ بين جميع الطالبات في كل تحدٍّ.
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-amber-50/90 px-3.5 py-2 text-center shadow-2xs">
            <span className="block text-[10px] font-bold text-amber-800">
              نقاطكِ في المسابقات
            </span>
            <span className="mt-0.5 block text-lg font-black tabular-nums text-amber-950">
              {summary.competitionPoints} نقطة
            </span>
          </div>
        </div>
      </div>

      <div className="p-4 sm:p-5">
        {!identity ? (
          <div className="rounded-2xl border border-violet-100 bg-violet-50/50 p-5 text-center space-y-3">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
              <UserRound className="h-6 w-6 shrink-0" />
            </span>
            <div>
              <p className="text-sm font-black text-slate-900">
                أنشئي ملفكِ لتُحسب نتائجكِ وترتيبكِ في المسابقات
              </p>
              <p className="mt-1 text-xs font-semibold text-slate-500">
                ستظهر هنا أفضل درجاتكِ وعدد محاولاتكِ وترتيبكِ بين جميع المشاركات تلقائياً.
              </p>
            </div>
            {renderActionLink(
              '/profile',
              'أنشئي ملفكِ الآن',
              'inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-violet-700 px-4 py-2 text-xs font-black text-white shadow-xs transition hover:bg-violet-800',
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {stats.map((item) => {
              const Icon = challengeIcons[item.challenge.category];
              const tone = toneStyles[item.challenge.tone];
              const hasAttempted = item.attemptsCount > 0 && item.bestEntry;

              return (
                <article
                  key={item.challenge.category}
                  data-challenge-stats={item.challenge.category}
                  className="rounded-2xl border border-slate-200/85 bg-slate-50/50 p-3.5 sm:p-4 transition hover:border-violet-300 hover:bg-white"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${tone.iconBg}`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="truncate text-xs sm:text-sm font-black text-slate-950">
                          {item.challenge.titleAr}
                        </h3>
                        <span className="block text-[10px] font-bold text-slate-400" dir="ltr">
                          {item.challenge.titleEn}
                        </span>
                      </div>
                    </div>

                    {renderActionLink(
                      item.challenge.path,
                      hasAttempted ? 'حسّني نتيجتكِ' : 'ابدئي الآن',
                      'inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-black text-violet-800 transition hover:border-violet-300 hover:bg-violet-50 shrink-0',
                    )}
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <div className="rounded-xl border border-slate-200/70 bg-white px-2.5 py-2 text-center">
                      <span className="block text-[10px] font-bold text-slate-400">أفضل نتيجة</span>
                      <span
                        className={`mt-0.5 block text-xs font-black tabular-nums ${
                          hasAttempted ? tone.accent : 'text-slate-400'
                        }`}
                        dir={hasAttempted ? 'ltr' : 'rtl'}
                      >
                        {hasAttempted && item.bestEntry
                          ? formatCompetitionScore(
                              item.challenge.category,
                              item.bestEntry.score,
                              item.bestEntry.totalQuestions,
                            )
                          : 'لم يُجرّب بعد'}
                      </span>
                    </div>

                    <div className="rounded-xl border border-slate-200/70 bg-white px-2.5 py-2 text-center">
                      <span className="block text-[10px] font-bold text-slate-400">المحاولات</span>
                      <span className="mt-0.5 block text-xs font-black tabular-nums text-slate-800">
                        {formatAttemptsCount(item.attemptsCount)}
                      </span>
                    </div>

                    <div className="rounded-xl border border-slate-200/70 bg-white px-2.5 py-2 text-center">
                      <span className="block text-[10px] font-bold text-slate-400">الترتيب</span>
                      <span className="mt-0.5 block text-xs font-black tabular-nums text-violet-900">
                        {loading
                          ? '...'
                          : item.rank
                            ? `#${item.rank} من ${item.totalParticipants}`
                            : '—'}
                      </span>
                    </div>

                    <div className="rounded-xl border border-slate-200/70 bg-white px-2.5 py-2 text-center">
                      <span className="block text-[10px] font-bold text-slate-400">النقاط</span>
                      <span className="mt-0.5 block text-xs font-black tabular-nums text-amber-800">
                        {item.points > 0 ? `+${item.points} نقطة` : '0 نقطة'}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] font-semibold text-slate-500">
              <span>النقاط متطابقة مع رصيد محور «المسابقات والمبادرات» في ملفكِ الشخصي.</span>
              {mode === 'competitions'
                ? renderActionLink(
                    '/profile',
                    'عرض تفصيل النقاط في ملفي',
                    'inline-flex items-center gap-1 font-black text-violet-700 hover:text-violet-900',
                  )
                : renderActionLink(
                    '/competitions',
                    'الذهاب إلى بوابة المسابقات',
                    'inline-flex items-center gap-1 font-black text-violet-700 hover:text-violet-900',
                  )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
