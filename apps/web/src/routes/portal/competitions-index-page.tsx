import { Link } from 'react-router';
import {
  Trophy,
  Award,
  GraduationCap,
  Timer,
  CheckCircle2,
  Clock,
  BookOpen,
  ArrowLeft,
  ShieldCheck,
  Layers,
  Sparkles,
} from 'lucide-react';
import { PortalNav, PortalFooter } from '../../components/portal/portal-nav';
import { PublicBackdrop } from '../../components/layout/root-layout';
import { portalCompetitions } from '../../data/content/competitions';
import { ChampionsLeaderboard } from '../../components/portal/champions-leaderboard';
import { StudentCompetitionStats } from '../../components/portal/student-competition-stats';
import { PortalSectionHeader } from '../../components/portal/portal-section-primitives';
import { useAllCompetitionLeaderboards } from '../../features/progress/use-competition-leaderboards';
import {
  formatAttemptsCount,
  formatCompetitionScore,
  type CompetitionCategory,
} from '../../data/api-client/competition-stats-client';
import { useStudentProgressSummary } from '../../features/progress/use-student-progress';
import { formatQuestionsCount } from '../../lib/arabic-format';

function CompetitionIcon({ id, className = 'h-7 w-7' }: { id: string; className?: string }) {
  if (id === 'million') return <Award className={className} />;
  if (id === 'placement') return <GraduationCap className={className} />;
  if (id === 'speed') return <Timer className={className} />;
  return <Trophy className={className} />;
}

interface CompCardTheme {
  surface: string;
  border: string;
  glow: string;
  ring: string;
  shadow: string;
  watermarkColor: string;
}

const DEFAULT_COMP_THEME: CompCardTheme = {
  surface: 'bg-gradient-to-br from-white via-amber-50/25 to-yellow-50/50',
  border: 'border-amber-200/90',
  glow: 'from-amber-400/20 via-yellow-400/8 to-transparent',
  ring: 'hover:ring-amber-400/25',
  shadow: 'hover:shadow-xl hover:shadow-amber-900/12 hover:border-amber-400',
  watermarkColor: 'text-amber-500/[0.07]',
};

const compCardThemes: Record<string, CompCardTheme> = {
  million: {
    surface: 'bg-gradient-to-br from-white via-amber-50/25 to-yellow-50/50',
    border: 'border-amber-200/90',
    glow: 'from-amber-400/20 via-yellow-400/8 to-transparent',
    ring: 'hover:ring-amber-400/25',
    shadow: 'hover:shadow-xl hover:shadow-amber-900/12 hover:border-amber-400',
    watermarkColor: 'text-amber-500/[0.07]',
  },
  speed: {
    surface: 'bg-gradient-to-br from-white via-sky-50/25 to-indigo-50/45',
    border: 'border-sky-200/90',
    glow: 'from-sky-400/20 via-indigo-400/8 to-transparent',
    ring: 'hover:ring-sky-400/25',
    shadow: 'hover:shadow-xl hover:shadow-sky-900/12 hover:border-sky-400',
    watermarkColor: 'text-sky-500/[0.07]',
  },
  placement: {
    surface: 'bg-gradient-to-br from-white via-emerald-50/25 to-teal-50/45',
    border: 'border-emerald-200/90',
    glow: 'from-emerald-400/20 via-teal-400/8 to-transparent',
    ring: 'hover:ring-emerald-400/25',
    shadow: 'hover:shadow-xl hover:shadow-emerald-900/12 hover:border-emerald-400',
    watermarkColor: 'text-emerald-500/[0.07]',
  },
};

function getCompCardTheme(id: string): CompCardTheme {
  return compCardThemes[id] ?? DEFAULT_COMP_THEME;
}

export default function CompetitionsIndexPage() {
  const summary = useStudentProgressSummary();
  const identity = summary.identity;
  const { leaderboards, loading: loadingLeaderboards } = useAllCompetitionLeaderboards();

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip bg-slate-50/50" dir="rtl">
      <PublicBackdrop />
      <PortalNav />

      <main className="relative z-10 flex-1">
        {/* Hero Section with clear bottom boundary */}
        <section className="animate-page-enter border-b border-slate-200/75 bg-white/40 backdrop-blur-[2px]">
          <div className="mx-auto max-w-4xl px-4 pt-10 pb-10 text-center sm:pt-14 sm:pb-12">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-amber-200/90 bg-amber-50/90 px-4 py-1.5 text-xs font-black text-amber-900 shadow-xs">
              <Trophy className="h-3.5 w-3.5 shrink-0 text-amber-600" />
              <span>
                بوابة المسابقات التفاعلية • <span dir="ltr">English Competitions</span>
              </span>
            </div>

            <h1 className="text-balance text-3xl font-black leading-[1.35] text-slate-950 sm:text-4xl sm:leading-[1.32] md:text-5xl md:leading-[1.3]">
              تحديات ومسابقات
              <span className="mt-1.5 block bg-gradient-to-r from-amber-600 via-violet-600 to-indigo-600 bg-clip-text pt-0.5 pb-2.5 leading-[1.42] text-transparent sm:mt-2">
                تختبر مهاراتكِ وتزيد حماسكِ ✦
              </span>
            </h1>

            <p className="mx-auto mt-4 max-w-2xl text-pretty text-xs font-semibold leading-relaxed text-slate-600 sm:text-base">
              اختاري نوع التحدي الذي تفضّلينه: تسلّقي سلم تحدي Spark، أو قيّمي مستواكِ بدقة عبر
              اختبار تحديد المستوى، أو جرّبي سرعتكِ في{' '}
              <span className="inline-block whitespace-nowrap">تحدي الـ 60 ثانية!</span>
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-[11px] font-black">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-amber-900">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                <span>15 سؤالاً متدرجاً</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-indigo-800">
                <Layers className="h-3.5 w-3.5 shrink-0" />
                <span>4 مسارات تشخيصية</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-rose-800">
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>نقاط ولوحة شرف</span>
              </span>
            </div>
          </div>
        </section>

        {/* Competitions Cards */}
        <section className="mx-auto max-w-6xl px-4 pt-10 pb-12 sm:pt-12 sm:pb-14">
          <PortalSectionHeader
            eyebrow="بوابة التحديات"
            title="اختاري التحدي المناسب لمستواكِ"
            subtitle="ثلاثة مسارات تنافسية معتمدة في اللغة الإنجليزية بنقاط فورية وترتيب حيّ."
            icon={Trophy}
            tone="amber"
            action={
              <span className="text-[11px] font-bold text-slate-400">
                3 مسارات تنافسية • نتائج موثّقة
              </span>
            }
          />
          <div className="grid grid-cols-1 gap-5 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
            {portalCompetitions.map((comp, idx) => {
              const theme = getCompCardTheme(comp.id);
              const compCategory = comp.id as CompetitionCategory;
              const board = leaderboards?.[compCategory] ?? null;
              const myEntry = identity ? board?.currentStudent ?? null : null;
              const spanTabletLast = idx === 2 ? 'md:col-span-2 lg:col-span-1' : '';
              return (
                <Link
                  key={comp.id}
                  to={comp.path}
                  className={`group relative flex flex-col justify-between overflow-hidden rounded-3xl border ${theme.border} ${theme.surface} p-6 sm:p-7 shadow-xs backdrop-blur-xl ring-1 ring-slate-900/5 transition-all duration-300 hover:-translate-y-1.5 cursor-pointer ${theme.shadow} ${theme.ring} ${spanTabletLast}`}
                >
                  {/* Luminous Specular Top Highlight */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/90 to-transparent"
                  />

                  {/* Ambient Interior Corner Glow */}
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute -top-12 -left-12 h-36 w-36 rounded-full bg-gradient-to-br ${theme.glow} blur-2xl opacity-70 group-hover:opacity-100 transition-opacity`}
                  />

                  <div className="relative z-10">
                    {/* Top Bar: Icon & Badge */}
                    <div className="mb-5 flex items-start justify-between">
                      <div
                        className={`flex h-13 w-13 items-center justify-center rounded-2xl bg-gradient-to-br ${comp.gradient} text-white shadow-md shadow-slate-900/10 transition-transform duration-300 group-hover:scale-105`}
                      >
                        <CompetitionIcon id={comp.id} className="h-6 w-6" />
                      </div>
                      <span
                        className={`rounded-full border px-3 py-1 text-[11px] font-black ${comp.badgeColor} shadow-2xs whitespace-nowrap`}
                      >
                        {comp.badge}
                      </span>
                    </div>

                    {/* Title & Subtitle */}
                    <span className="text-[11px] font-black tracking-wider text-slate-400" dir="ltr">
                      {comp.titleEn}
                    </span>
                    <h2 className="mt-1 text-xl sm:text-2xl font-black text-slate-950 transition-colors group-hover:text-violet-950">
                      {comp.titleAr}
                    </h2>
                    <p className="mt-0.5 text-xs font-bold text-violet-700">{comp.subtitle}</p>

                    {/* Description */}
                    <p className="mt-3 text-xs sm:text-sm font-semibold leading-relaxed text-slate-600">
                      {comp.description}
                    </p>

                    {/* Feature checklist */}
                    <div className="mt-5 space-y-2 border-t border-slate-200/60 pt-3.5">
                      {comp.features.map((feature) => (
                        <div
                          key={feature}
                          className="flex items-center gap-2 text-xs font-bold text-slate-700"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                          <span dir="auto">{feature}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Footer CTA */}
                  <div className="relative z-10 mt-6 border-t border-slate-200/60 pt-4">
                    {identity && (
                      <div
                        data-comp-card-stats={comp.id}
                        className="mb-3 rounded-xl border border-slate-200/80 bg-white/90 px-3 py-2 text-[11px] font-bold text-slate-700"
                      >
                        {myEntry && board ? (
                          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                            <span className="font-black text-violet-900">
                              أفضل نتيجة:{' '}
                              <bdi dir="ltr">
                                {formatCompetitionScore(
                                  compCategory,
                                  myEntry.score,
                                  myEntry.totalQuestions,
                                )}
                              </bdi>
                            </span>
                            <span className="text-slate-600" dir="rtl">
                              {formatAttemptsCount(myEntry.attemptsCount)} ·{' '}
                              <bdi>#{myEntry.rank}</bdi> من {board.totalParticipants}
                            </span>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center justify-between gap-1.5 text-slate-500">
                            <span>لم تشاركي في هذا التحدي بعد</span>
                            <span>0 محاولات</span>
                          </div>
                        )}
                      </div>
                    )}
                    <div className="mb-3.5 flex items-center justify-between text-xs font-bold text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        <span>{comp.duration}</span>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <BookOpen className="h-3.5 w-3.5 text-slate-400" />
                        <span>{comp.questionCountLabel ?? formatQuestionsCount(comp.questionCount)}</span>
                      </span>
                    </div>
                    <div
                      className={`flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r ${comp.gradient} py-3.5 text-xs sm:text-sm font-black text-white shadow-md shadow-slate-900/10 transition-all duration-200 group-hover:brightness-110 active:scale-[0.98]`}
                    >
                      <span>
                        {comp.id === 'placement' ? 'ابدئي التقييم والتشخيص' : 'ابدئي التحدي الآن'}
                      </span>
                      <ArrowLeft className="h-4 w-4" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Unified Competition Stats & Champions Leaderboard Surface */}
        <section className="mx-auto max-w-6xl px-4 pb-20">
          <ChampionsLeaderboard
            category="all"
            showTabs={true}
            showPersonalSummary={false}
            title="لوحة شرف المتصدرين"
            subtitle="أفضل 10 طالبات في تحديات اللغة الإنجليزية — تُعرض أعلى نتيجة محققة لكل متسابقة لمنع التكرار"
            topBand={
              <StudentCompetitionStats
                leaderboards={leaderboards}
                loading={loadingLeaderboards}
                mode="competitions"
                variant="embedded"
              />
            }
          />
        </section>
      </main>

      <PortalFooter />
    </div>
  );
}
