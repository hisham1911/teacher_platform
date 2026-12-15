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
  variant?: 'card' | 'embedded';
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
  variant = 'card',
  className = '',
}: StudentCompetitionStatsProps) {
  const inRouter = useInRouterContext();
  const summary = useStudentProgressSummary();
  const identity = summary.identity;
  const isEmbedded = variant === 'embedded';

  const stats = buildStudentChallengeStats(
    leaderboards,
    summary.rewards,
    summary.results,
    identity,
  );

  const renderActionLink = (to: string, label: string, classes: string) =>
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

  const emptyStateStrip = (
    <div
      data-stats-empty-bar="true"
      className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-gradient-to-l from-violet-50/75 via-white to-amber-50/55 ${
        isEmbedded ? 'px-5 py-3.5 sm:px-7 sm:py-4' : 'p-4 sm:p-5'
      }`}
    >
      <div className="flex items-start sm:items-center gap-3 min-w-0">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet-200 bg-violet-100/90 text-violet-700">
          <UserRound className="h-4 w-4 shrink-0" />
        </span>
        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-black text-slate-900 leading-snug">
            أنشئي ملفكِ لتُحسب نتائجكِ وترتيبكِ في المسابقات
          </p>
          <p className="mt-0.5 text-[11px] font-semibold text-slate-500 leading-relaxed">
            ستظهر هنا أفضل درجاتكِ وعدد محاولاتكِ وترتيبكِ بين جميع المشاركات تلقائياً.
          </p>
        </div>
      </div>

      {renderActionLink(
        '/profile',
        'أنشئي ملفكِ الآن',
        'inline-flex w-full sm:w-auto min-h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-violet-700 px-4 py-2 text-xs font-black text-white shadow-xs transition hover:bg-violet-800',
      )}
    </div>
  );

  const activeStatsBody = identity && (
    <div
      className={
        isEmbedded
          ? 'bg-gradient-to-b from-violet-50/45 via-slate-50/35 to-white px-5 py-4 sm:px-7 sm:py-5'
          : 'p-4 sm:p-5'
      }
    >
      {/* Summary Header Row */}
      <div className="mb-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-700 to-indigo-800 text-white shadow-xs">
            <Trophy className="h-4 w-4 shrink-0" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-black text-slate-950 leading-snug">
              إحصائياتكِ في المسابقات
            </h2>
            <p className="text-[11px] font-semibold text-slate-500 truncate">
              {identity.name} · أفضل نتيجة، المحاولات، وترتيبكِ في كل تحدٍّ
            </p>
          </div>
        </div>

        <div className="inline-flex self-start sm:self-auto items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50/90 px-3.5 py-2 shadow-2xs shrink-0">
          <span className="text-[11px] font-bold text-amber-800 whitespace-nowrap">
            نقاطكِ في المسابقات:
          </span>
          <span className="text-sm sm:text-base font-black tabular-nums text-amber-950 whitespace-nowrap">
            {summary.competitionPoints} نقطة
          </span>
        </div>
      </div>

      {/* Balanced 2x2 Desktop & Tablet / 1-Col Mobile Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {stats.map((item) => {
          const Icon = challengeIcons[item.challenge.category];
          const tone = toneStyles[item.challenge.tone];
          const hasAttempted = item.attemptsCount > 0 && item.bestEntry;

          return (
            <article
              key={item.challenge.category}
              data-challenge-stats={item.challenge.category}
              className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs transition hover:border-violet-300 hover:shadow-xs"
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex min-w-0 flex-1 items-start gap-2.5">
                    <span
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${tone.iconBg}`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-xs sm:text-sm font-black leading-snug text-slate-950">
                        {item.challenge.titleAr}
                      </h3>
                      <span
                        className="mt-0.5 block text-[10px] font-bold leading-snug text-slate-400"
                        dir="ltr"
                      >
                        {item.challenge.titleEn}
                      </span>
                    </div>
                  </div>
                  <span className="shrink-0 whitespace-nowrap rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[10px] sm:text-[11px] font-black tabular-nums text-amber-900">
                    {item.points > 0 ? `+${item.points} نقطة` : '0 نقطة'}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl border border-slate-100 bg-slate-50/80 px-2 py-2">
                    <span className="block text-[10px] font-bold text-slate-500">أفضل نتيجة</span>
                    <span
                      className={`mt-0.5 block text-[11px] sm:text-xs font-black tabular-nums leading-snug ${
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
                        : '—'}
                    </span>
                  </div>

                  <div className="rounded-xl border border-slate-100 bg-slate-50/80 px-2 py-2">
                    <span className="block text-[10px] font-bold text-slate-500">المحاولات</span>
                    <span className="mt-0.5 block text-[11px] sm:text-xs font-black tabular-nums leading-snug text-slate-800">
                      {formatAttemptsCount(item.attemptsCount)}
                    </span>
                  </div>

                  <div className="rounded-xl border border-slate-100 bg-slate-50/80 px-2 py-2">
                    <span className="block text-[10px] font-bold text-slate-500">الترتيب</span>
                    <span
                      className="mt-0.5 block text-[11px] sm:text-xs font-black tabular-nums leading-snug text-violet-900"
                      dir="rtl"
                    >
                      {loading
                        ? '...'
                        : item.rank
                          ? `#${item.rank} من ${item.totalParticipants}`
                          : '—'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                <span className="text-[10px] font-semibold text-slate-400">
                  {hasAttempted ? 'أعلى محاولة معتمدة في الترتيب' : 'لم تشاركي في هذا المسار بعد'}
                </span>
                {renderActionLink(
                  item.challenge.path,
                  hasAttempted ? 'حسّني نتيجتكِ' : 'ابدئي الآن',
                  'inline-flex shrink-0 items-center gap-1 text-[11px] font-black text-violet-700 transition hover:text-violet-900',
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Footer Note */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-slate-500">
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
  );

  if (isEmbedded) {
    return (
      <div data-competition-stats-variant="embedded" className={className} dir="rtl">
        {!identity ? emptyStateStrip : activeStatsBody}
      </div>
    );
  }

  return (
    <section
      data-competition-stats-variant="card"
      className={`overflow-hidden rounded-3xl border border-violet-200/85 bg-white shadow-sm ${className}`}
      dir="rtl"
    >
      {!identity ? emptyStateStrip : activeStatsBody}
    </section>
  );
}
