import { useState, useEffect, useCallback, useRef, type ReactNode } from 'react';
import { Link, useInRouterContext } from 'react-router';
import {
  Trophy,
  Award,
  Zap,
  Sparkles,
  RefreshCw,
  Medal,
  GraduationCap,
  UserCheck,
} from 'lucide-react';
import {
  STUDENT_RESULTS_SYNCED_EVENT,
  STUDENT_RESULTS_UPDATED_EVENT,
} from '../../data/api-client/guestbook-client';
import {
  REWARDS_UPDATED_EVENT,
  STUDENT_IDENTITY_UPDATED_EVENT,
} from '../../data/api-client/student-identity-client';
import { PROGRESS_SYNC_EVENT } from '../../data/api-client/student-progress-client';
import {
  formatAttemptsCount,
  formatCompetitionScore,
  loadCompetitionLeaderboardData,
  type CompetitionCategory,
  type CompetitionLeaderboardData,
  type RankedCompetitionEntry,
} from '../../data/api-client/competition-stats-client';
import { useStudentProgressSummary } from '../../features/progress/use-student-progress';
import { formatPoints } from '../../lib/arabic-format';

export interface ChampionsLeaderboardProps {
  category?: CompetitionCategory | 'all';
  title?: string;
  subtitle?: string;
  showTabs?: boolean;
  showPersonalSummary?: boolean;
  topBand?: ReactNode;
  limit?: number;
  variant?: 'light' | 'dark';
  className?: string;
}

type SelectableTab = 'million' | 'speed' | 'placement';

function resolveInitialTab(category: ChampionsLeaderboardProps['category']): SelectableTab {
  if (category === 'speed') return 'speed';
  if (category === 'placement') return 'placement';
  return 'million';
}

function resolveTargetCategory(
  category: ChampionsLeaderboardProps['category'],
  showTabs: boolean,
  activeTab: SelectableTab,
): CompetitionCategory {
  if (showTabs || category === 'all' || !category) {
    return activeTab;
  }
  return category;
}

interface LeaderboardRowProps {
  champion: RankedCompetitionEntry;
  currentTab: CompetitionCategory;
  isDark: boolean;
  outsideTopLimit?: boolean;
}

function sanitizeLeaderboardGradeLabel(grade?: string): string {
  const clean = grade?.trim();
  if (!clean) return 'المرحلة المتوسطة';
  return clean
    .replace(/تحدي\s*المليون\s*Spark/g, 'تحدي Spark')
    .replace(/بطل\s*المليون/g, 'بطل تحدي Spark')
    .replace(/تحدي\s*المليون/g, 'تحدي Spark');
}

function LeaderboardRow({
  champion,
  currentTab,
  isDark,
  outsideTopLimit = false,
}: LeaderboardRowProps) {
  const rank = champion.rank;
  const isTop1 = rank === 1;
  const isTop2 = rank === 2;
  const isTop3 = rank === 3;
  const isPodium = isTop1 || isTop2 || isTop3;
  const isMe = champion.isCurrentStudent;

  let rankBadgeClass = '';
  let medalEmoji = '';
  let rowBorderClass = '';

  if (isTop1) {
    medalEmoji = '🥇';
    rankBadgeClass = 'bg-amber-400 text-slate-950 ring-2 ring-amber-300';
    rowBorderClass = isDark
      ? 'border-amber-400/50 bg-gradient-to-r from-amber-500/20 via-slate-900/70 to-transparent'
      : 'border-amber-300 bg-gradient-to-r from-amber-50/95 via-white to-amber-50/45 shadow-xs';
  } else if (isTop2) {
    medalEmoji = '🥈';
    rankBadgeClass = 'bg-slate-300 text-slate-900 ring-2 ring-slate-200';
    rowBorderClass = isDark
      ? 'border-slate-400/35 bg-gradient-to-r from-slate-400/15 via-slate-900/60 to-transparent'
      : 'border-slate-300 bg-gradient-to-r from-slate-50 via-white to-slate-50/60';
  } else if (isTop3) {
    medalEmoji = '🥉';
    rankBadgeClass = 'bg-amber-700 text-amber-50 ring-2 ring-amber-600';
    rowBorderClass = isDark
      ? 'border-amber-600/35 bg-gradient-to-r from-amber-700/15 via-slate-900/60 to-transparent'
      : 'border-amber-200 bg-gradient-to-r from-amber-50/70 via-white to-amber-50/35';
  } else {
    rankBadgeClass = isDark ? 'bg-white/10 text-slate-200' : 'bg-slate-100 text-slate-700';
    rowBorderClass = isDark
      ? 'border-white/10 bg-white/5 hover:border-white/20'
      : 'border-slate-200/80 bg-white hover:border-slate-300';
  }

  if (isMe) {
    rowBorderClass = isDark
      ? 'border-amber-400/80 bg-gradient-to-r from-amber-500/20 via-violet-950/65 to-slate-900/80 ring-2 ring-amber-400/70 shadow-lg shadow-amber-500/10'
      : 'border-violet-400 bg-gradient-to-r from-violet-50 via-white to-amber-50/60 ring-2 ring-violet-500/75 shadow-sm';
    if (!isPodium) {
      rankBadgeClass = isDark
        ? 'bg-amber-400 text-slate-950'
        : 'bg-violet-700 text-white';
    }
  }

  return (
    <div
      data-current-student={isMe ? 'true' : undefined}
      data-outside-top-limit={outsideTopLimit ? 'true' : undefined}
      className={`flex items-center justify-between gap-2 rounded-2xl border p-3 sm:p-4 transition-all duration-200 ${rowBorderClass}`}
    >
      <div className="flex items-center gap-3 min-w-0">
        {/* Rank Badge / Medal */}
        <div
          className={`flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl font-black text-xs sm:text-sm shadow-xs tabular-nums ${rankBadgeClass}`}
        >
          {isPodium ? (
            <span className="text-base sm:text-lg">{medalEmoji}</span>
          ) : (
            <span dir="ltr">#{rank}</span>
          )}
        </div>

        {/* Student Details */}
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
            <h4 className="text-xs sm:text-sm font-black truncate">
              {champion.studentName}
            </h4>
            {isMe && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-black border ${
                  isDark
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-violet-700 text-white border-violet-700'
                }`}
              >
                <UserCheck className="h-3 w-3 shrink-0" />
                <span>أنتِ</span>
              </span>
            )}
            {isTop1 && (
              <span className="rounded-md bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-black text-amber-500 border border-amber-400/30">
                بطل الصدارة 👑
              </span>
            )}
            {champion.attemptsCount > 1 && (
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  isDark
                    ? 'bg-violet-900/50 text-violet-300 border border-violet-700/50'
                    : 'bg-violet-50 text-violet-700 border border-violet-200'
                }`}
              >
                {formatAttemptsCount(champion.attemptsCount)}
              </span>
            )}
          </div>
          <p
            className={`text-[11px] font-semibold truncate ${
              isDark ? 'text-sky-200/70' : 'text-slate-500'
            }`}
          >
            {sanitizeLeaderboardGradeLabel(champion.studentGrade)}
          </p>
        </div>
      </div>

      {/* Score & Achievements */}
      <div className="shrink-0 text-left pr-2" dir="ltr">
        <div className="flex items-center gap-1.5 justify-end">
          {currentTab === 'million' ? (
            <>
              <span className="text-xs sm:text-sm font-black text-amber-500 tabular-nums">
                {formatCompetitionScore('million', champion.score, champion.totalQuestions)}
              </span>
              <Award className="h-4 w-4 text-amber-500 shrink-0" />
            </>
          ) : currentTab === 'speed' ? (
            <>
              <span className="text-xs sm:text-sm font-black text-rose-500 tabular-nums">
                {formatCompetitionScore('speed', champion.score, champion.totalQuestions)}
              </span>
              <Zap className="h-4 w-4 text-rose-500 shrink-0" />
            </>
          ) : (
            <>
              <span
                className={`text-xs sm:text-sm font-black tabular-nums ${
                  currentTab === 'placement' ? 'text-indigo-500' : 'text-emerald-500'
                }`}
              >
                {formatCompetitionScore(currentTab, champion.score, champion.totalQuestions)}
              </span>
              <GraduationCap
                className={`h-4 w-4 shrink-0 ${
                  currentTab === 'placement' ? 'text-indigo-500' : 'text-emerald-500'
                }`}
              />
            </>
          )}
        </div>
        <span className="block text-[10px] font-bold text-slate-400">
          {champion.percentage}% إتقان
        </span>
      </div>
    </div>
  );
}

export function ChampionsLeaderboard({
  category = 'all',
  title = 'لوحة شرف المتصدرين',
  subtitle = 'أفضل 10 طالبات في تحديات اللغة الإنجليزية — تُعرض أعلى نتيجة محققة لكل طالبة لمنع التكرار',
  showTabs = true,
  showPersonalSummary = true,
  topBand,
  limit = 10,
  variant = 'light',
  className = '',
}: ChampionsLeaderboardProps) {
  const inRouter = useInRouterContext();
  const summary = useStudentProgressSummary();
  const identity = summary.identity;

  const [activeTab, setActiveTab] = useState<SelectableTab>(() =>
    resolveInitialTab(category),
  );
  const [board, setBoard] = useState<CompetitionLeaderboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const loadSequenceRef = useRef(0);

  const isDark = variant === 'dark';
  const currentTab = resolveTargetCategory(category, showTabs, activeTab);

  const loadLeaderboard = useCallback(async () => {
    const sequence = loadSequenceRef.current + 1;
    loadSequenceRef.current = sequence;
    setLoading(true);
    try {
      const data = await loadCompetitionLeaderboardData(currentTab, identity);
      if (loadSequenceRef.current === sequence) {
        setBoard(data);
      }
    } catch {
      if (loadSequenceRef.current === sequence) {
        setBoard({
          category: currentTab,
          entries: [],
          totalParticipants: 0,
          currentStudent: null,
        });
      }
    } finally {
      if (loadSequenceRef.current === sequence) {
        setLoading(false);
      }
    }
  }, [currentTab, identity]);

  useEffect(() => {
    void loadLeaderboard();
  }, [loadLeaderboard]);

  useEffect(() => {
    const handleUpdate = () => void loadLeaderboard();
    window.addEventListener(STUDENT_RESULTS_UPDATED_EVENT, handleUpdate);
    window.addEventListener(STUDENT_RESULTS_SYNCED_EVENT, handleUpdate);
    window.addEventListener(REWARDS_UPDATED_EVENT, handleUpdate);
    window.addEventListener(PROGRESS_SYNC_EVENT, handleUpdate);
    window.addEventListener(STUDENT_IDENTITY_UPDATED_EVENT, handleUpdate);
    return () => {
      window.removeEventListener(STUDENT_RESULTS_UPDATED_EVENT, handleUpdate);
      window.removeEventListener(STUDENT_RESULTS_SYNCED_EVENT, handleUpdate);
      window.removeEventListener(REWARDS_UPDATED_EVENT, handleUpdate);
      window.removeEventListener(PROGRESS_SYNC_EVENT, handleUpdate);
      window.removeEventListener(STUDENT_IDENTITY_UPDATED_EVENT, handleUpdate);
    };
  }, [loadLeaderboard]);

  const visibleResults = (board?.entries ?? []).slice(0, limit);
  const currentStudent = board?.currentStudent ?? null;
  const totalParticipants = board?.totalParticipants ?? 0;
  const isOutsideTopLimit = Boolean(currentStudent && currentStudent.rank > limit);

  return (
    <div
      className={`overflow-hidden rounded-3xl border transition-all duration-300 ${
        isDark
          ? 'border-white/15 bg-slate-900/80 text-white shadow-2xl backdrop-blur-2xl'
          : 'border-slate-200/90 bg-white/95 text-slate-900 shadow-xl backdrop-blur-xl'
      } ${className}`}
      dir="rtl"
    >
      {/* Header Band */}
      <div
        className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b px-5 py-5 sm:px-7 sm:py-6 ${
          isDark
            ? 'border-white/10 bg-white/[0.03]'
            : 'border-slate-100 bg-gradient-to-l from-amber-50/70 via-white to-violet-50/40'
        }`}
      >
        <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
          <div
            className={`flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-2xl shadow-md ${
              isDark
                ? 'bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 shadow-amber-500/20'
                : 'bg-gradient-to-br from-amber-500 to-amber-600 text-white shadow-amber-500/30'
            }`}
          >
            <Trophy className="h-5 w-5 sm:h-6 sm:w-6" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-lg sm:text-xl font-black leading-snug">{title}</h3>
              <span
                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-black ${
                  isDark
                    ? 'bg-amber-400/20 text-amber-300 border border-amber-400/30'
                    : 'bg-amber-100 text-amber-900 border border-amber-200'
                }`}
              >
                <Sparkles className="h-3 w-3 shrink-0" />
                <span>Live</span>
              </span>
            </div>
            {subtitle && (
              <p
                className={`mt-1 text-xs font-semibold leading-relaxed ${
                  isDark ? 'text-sky-200/70' : 'text-slate-500'
                }`}
              >
                {subtitle}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadLeaderboard()}
          disabled={loading}
          className={`self-start sm:self-center shrink-0 inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition active:scale-95 ${
            isDark
              ? 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 shadow-2xs'
          }`}
          title="تحديث لوحة الشرف"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>تحديث</span>
        </button>
      </div>

      {/* Integrated Top Band (e.g. unified competition stats on /competitions) */}
      {topBand && (
        <div
          className={`border-b ${
            isDark ? 'border-white/10' : 'border-slate-200/80'
          }`}
        >
          {topBand}
        </div>
      )}

      <div className="p-5 sm:p-7">
        {/* Tabs if enabled */}
        {showTabs && (
          <div className="mb-5 grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-2.5">
            <button
              type="button"
              onClick={() => setActiveTab('million')}
              className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-2xl py-2.5 px-3 text-xs sm:text-sm font-black transition cursor-pointer ${
                activeTab === 'million'
                  ? isDark
                    ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                    : 'bg-amber-500 text-white shadow-md shadow-amber-500/30'
                  : isDark
                    ? 'bg-white/5 text-slate-300 hover:bg-white/10'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Award className="h-4 w-4 shrink-0" />
              <span>تحدي Spark 🏆</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('speed')}
              className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-2xl py-2.5 px-3 text-xs sm:text-sm font-black transition cursor-pointer ${
                activeTab === 'speed'
                  ? isDark
                    ? 'bg-gradient-to-r from-rose-500 to-pink-500 text-white shadow-md shadow-rose-500/20'
                    : 'bg-rose-500 text-white shadow-md shadow-rose-500/30'
                  : isDark
                    ? 'bg-white/5 text-slate-300 hover:bg-white/10'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Zap className="h-4 w-4 shrink-0" />
              <span>تحدي السرعة ⚡</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('placement')}
              className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-2xl py-2.5 px-3 text-xs sm:text-sm font-black transition cursor-pointer ${
                activeTab === 'placement'
                  ? isDark
                    ? 'bg-gradient-to-r from-indigo-500 to-violet-500 text-white shadow-md shadow-indigo-500/20'
                    : 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : isDark
                    ? 'bg-white/5 text-slate-300 hover:bg-white/10'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <GraduationCap className="h-4 w-4 shrink-0" />
              <span>تحديد المستوى 🎯</span>
            </button>
          </div>
        )}

        {/* Student Personal Standing Strip (single-challenge views) */}
        {showPersonalSummary && (
          <div
            className={`mb-5 rounded-2xl border p-3.5 sm:p-4 ${
              isDark
                ? 'border-white/15 bg-white/5'
                : 'border-violet-200/80 bg-gradient-to-l from-violet-50/80 via-white to-amber-50/70'
            }`}
          >
            {identity ? (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-black ${
                      isDark ? 'text-amber-300' : 'text-violet-950'
                    }`}
                  >
                    <UserCheck className="h-4 w-4 shrink-0" />
                    <span>إحصائيات {identity.name} في هذا التحدي</span>
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-black tabular-nums ${
                      isDark
                        ? 'bg-amber-400/20 text-amber-200 border border-amber-400/30'
                        : 'bg-amber-100 text-amber-900 border border-amber-200'
                    }`}
                  >
                    نقاطكِ في المسابقات: {formatPoints(summary.competitionPoints)}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div
                    className={`rounded-xl border px-2.5 py-2 ${
                      isDark ? 'border-white/10 bg-slate-950/50' : 'border-slate-200/80 bg-white'
                    }`}
                  >
                    <span className="block text-[10px] font-bold text-slate-400">ترتيبكِ</span>
                    <span
                      className={`mt-0.5 block text-xs sm:text-sm font-black tabular-nums ${
                        isDark ? 'text-amber-300' : 'text-violet-900'
                      }`}
                    >
                      {currentStudent ? (
                        <span dir="rtl" className="[unicode-bidi:isolate]">
                          {`#${currentStudent.rank} من ${totalParticipants}`}
                        </span>
                      ) : (
                        'لم تشاركي بعد'
                      )}
                    </span>
                  </div>
                  <div
                    className={`rounded-xl border px-2.5 py-2 ${
                      isDark ? 'border-white/10 bg-slate-950/50' : 'border-slate-200/80 bg-white'
                    }`}
                  >
                    <span className="block text-[10px] font-bold text-slate-400">أفضل نتيجة</span>
                    <span
                      className={`mt-0.5 block text-xs sm:text-sm font-black tabular-nums ${
                        isDark ? 'text-emerald-300' : 'text-emerald-800'
                      }`}
                      dir="ltr"
                    >
                      {currentStudent
                        ? formatCompetitionScore(
                            currentTab,
                            currentStudent.score,
                            currentStudent.totalQuestions,
                          )
                        : '—'}
                    </span>
                  </div>
                  <div
                    className={`rounded-xl border px-2.5 py-2 ${
                      isDark ? 'border-white/10 bg-slate-950/50' : 'border-slate-200/80 bg-white'
                    }`}
                  >
                    <span className="block text-[10px] font-bold text-slate-400">المحاولات</span>
                    <span
                      className={`mt-0.5 block text-xs sm:text-sm font-black tabular-nums ${
                        isDark ? 'text-sky-200' : 'text-slate-900'
                      }`}
                    >
                      {formatAttemptsCount(currentStudent?.attemptsCount ?? 0)}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 text-xs font-bold">
                <span className={isDark ? 'text-sky-100/80' : 'text-slate-600'}>
                  أنشئي ملفكِ لتظهر نقاطكِ وترتيبكِ بين الطالبات في كل مسابقة.
                </span>
                {inRouter ? (
                  <Link
                    to="/profile"
                    className={`inline-flex shrink-0 items-center justify-center rounded-xl px-3.5 py-1.5 text-[11px] font-black transition ${
                      isDark
                        ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                        : 'bg-violet-700 text-white hover:bg-violet-800'
                    }`}
                  >
                    افتحي ملفكِ
                  </Link>
                ) : (
                  <a
                    href="/profile"
                    className={`inline-flex shrink-0 items-center justify-center rounded-xl px-3.5 py-1.5 text-[11px] font-black transition ${
                      isDark
                        ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                        : 'bg-violet-700 text-white hover:bg-violet-800'
                    }`}
                  >
                    افتحي ملفكِ
                  </a>
                )}
              </div>
            )}
          </div>
        )}

        {/* Leaderboard Entries */}
        {loading ? (
          <div className="py-12 text-center">
            <RefreshCw className="mx-auto h-8 w-8 animate-spin text-amber-500" />
            <p className={`mt-3 text-xs font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              جاري تحميل لوحة المتصدرين المحدثة...
            </p>
          </div>
        ) : visibleResults.length === 0 ? (
          <div
            className={`rounded-2xl border p-8 text-center ${
              isDark ? 'border-white/10 bg-white/5' : 'border-slate-200 bg-slate-50'
            }`}
          >
            <Trophy className="mx-auto h-10 w-10 text-amber-400 opacity-60 mb-2" />
            <p className="text-sm font-bold">لا توجد محاولات مسجلة في هذا التحدي بعد</p>
            <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              كوني أول من تخوض التحدي وتتصدر لوحة الشرف! 🌟
            </span>
          </div>
        ) : (
          <div className="space-y-2.5">
            {visibleResults.map((champion) => (
              <LeaderboardRow
                key={champion.ownerKey || champion.id}
                champion={champion}
                currentTab={currentTab}
                isDark={isDark}
              />
            ))}

            {isOutsideTopLimit && currentStudent && (
              <div className="pt-3 mt-3 border-t border-dashed border-slate-300/60 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-black">
                  <span className={isDark ? 'text-amber-300' : 'text-violet-800'}>
                    موقعكِ الحالي في الترتيب
                  </span>
                  <span
                    className={`[unicode-bidi:isolate] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}
                    dir="rtl"
                  >
                    {`المركز #${currentStudent.rank} من ${totalParticipants}`}
                  </span>
                </div>
                <LeaderboardRow
                  champion={currentStudent}
                  currentTab={currentTab}
                  isDark={isDark}
                  outsideTopLimit
                />
              </div>
            )}
          </div>
        )}

        {/* Motivational Bottom Footer */}
        <div
          className={`mt-4 pt-3.5 border-t flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] font-bold ${
            isDark ? 'border-white/10 text-slate-400' : 'border-slate-100 text-slate-500'
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            <Medal className="h-3.5 w-3.5 text-amber-500 shrink-0" />
            <span>يتم تحديث الترتيب فورياً مع حفظ أعلى رقم قياسي تحققه كل طالبة في المسابقات.</span>
          </span>
          <span className="text-amber-500">المنافسة مفتوحة للجميع ✦</span>
        </div>
      </div>
    </div>
  );
}
