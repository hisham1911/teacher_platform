import { Link } from 'react-router';
import { ArrowLeft, CheckCircle2, Headphones, Layers3, Video } from 'lucide-react';
import { PublicBackdrop } from '../../components/layout/root-layout';
import { PortalNav, PortalFooter } from '../../components/portal/portal-nav';
import {
  PortalSectionHeader,
  SkillIndexHero,
} from '../../components/portal/portal-section-primitives';
import { getBalancedGridCols } from '../../lib/portal-layout';
import { getMergedListeningActivities } from '../../data/api-client/guestbook-client';
import type { ListeningActivity } from '../../data/content/types';
import { useStudentProgressSummary } from '../../features/progress/use-student-progress';
import {
  formatListeningActivitiesCount,
  formatQuestionsCount,
  getAvailableItemsLabel,
  getCompletedTileLabel,
} from '../../lib/arabic-format';

function levelBadge(level: ListeningActivity['level']) {
  if (level === 'easy') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (level === 'medium') return 'bg-amber-50 text-amber-700 border-amber-200';
  return 'bg-rose-50 text-rose-700 border-rose-200';
}

function levelLabel(level: ListeningActivity['level']) {
  if (level === 'easy') return 'مبتدئ • Easy';
  if (level === 'medium') return 'متوسط • Medium';
  return 'متقدم • Advanced';
}

export default function ListeningIndexPage() {
  const listeningActivities = getMergedListeningActivities();
  const summary = useStudentProgressSummary();
  const listeningProgress = summary.axisProgress.find((axis) => axis.axis === 'listening');
  const completedSlugs = new Set(
    summary.rewards.filter((r) => r.axis === 'listening').map((r) => r.activitySlug),
  );
  const nextActivity =
    listeningActivities.find((item) => !completedSlugs.has(item.slug)) ?? listeningActivities[0];
  const allCompleted =
    listeningActivities.length > 0 && completedSlugs.size >= listeningActivities.length;
  const completedCount = listeningProgress?.completed ?? 0;

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip bg-slate-50/50" dir="rtl">
      <PublicBackdrop />
      <PortalNav />

      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 pb-20 pt-8 sm:px-6 sm:pt-12">
        <SkillIndexHero
          tone="purple"
          icon={Headphones}
          axisBadge="محور الاستماع"
          countBadge={`${formatListeningActivitiesCount(listeningActivities.length)} استماع وفيديو`}
          extraBadge="محادثات + نص مسموع"
          titleAr="الاستماع الصوتي"
          titleEn="Listening"
          description="استمعي لمحادثات ونصوص ناطقة بالإنجليزية ومقاطع تعليمية مرئية لتطوّري مهارة الفهم السمعي بثقة."
          primaryAction={
            nextActivity
              ? {
                  to: `/listening/${nextActivity.slug}`,
                  label: allCompleted
                    ? 'راجعي النشاط الأول'
                    : completedCount > 0
                      ? `أكملي: ${nextActivity.titleAr}`
                      : `ابدئي: ${nextActivity.titleAr}`,
                }
              : undefined
          }
          studentName={summary.identity?.name}
          progress={{
            completed: completedCount,
            total: listeningActivities.length,
            percent: listeningProgress?.percent ?? 0,
            points:
              summary.pointsBreakdown.items.find((i) => i.axis === 'listening')?.points ?? 0,
            availableLabel: getAvailableItemsLabel(listeningActivities.length, 'listening'),
            completedLabel: getCompletedTileLabel(completedCount, false),
          }}
        />

        <section className="mt-10 animate-page-enter sm:mt-14">
          <PortalSectionHeader
            eyebrow="مكتبة الصوتيات والفيديو"
            title="أنشطة الاستماع والفهم السمعي"
            subtitle="اختاري النشاط الذي يناسبكِ للاستماع والتدرّب على الأسئلة التفاعلية."
            icon={Layers3}
            tone="purple"
            action={
              <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-black text-slate-700">
                {formatListeningActivitiesCount(listeningActivities.length)} متاحة
              </span>
            }
          />

          <div className={`grid gap-4 sm:gap-5 ${getBalancedGridCols(listeningActivities.length)}`}>
            {listeningActivities.map((activity, index) => {
              const isCompleted = completedSlugs.has(activity.slug);
              return (
                <Link
                  key={activity.slug}
                  to={`/listening/${activity.slug}`}
                  className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200/85 bg-white/95 p-5 shadow-xs ring-1 ring-slate-900/5 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:border-purple-300 hover:shadow-xl hover:shadow-purple-900/10 sm:p-6"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent"
                  />

                  <div>
                    {activity.posterUrl ? (
                      <div className="relative mb-4 aspect-video overflow-hidden rounded-2xl bg-slate-950 shadow-xs">
                        <img
                          src={activity.posterUrl}
                          alt={activity.titleAr}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          loading="lazy"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />
                        <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full border border-white/10 bg-slate-950/80 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-md">
                          <Video className="h-3 w-3 shrink-0 text-rose-400" />
                          <span>فيديو كرتوني</span>
                        </span>
                      </div>
                    ) : (
                      <div className="relative mb-4 flex aspect-video flex-col justify-between overflow-hidden rounded-2xl border border-purple-500/20 bg-gradient-to-br from-purple-700 via-indigo-900 to-purple-950 p-4 shadow-xs">
                        <div className="flex items-center justify-between">
                          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-white/15 text-white backdrop-blur-md">
                            <Headphones className="h-4 w-4 shrink-0 text-purple-200" />
                          </div>
                          <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/15 px-2.5 py-0.5 text-[10px] font-black text-purple-100 backdrop-blur-md">
                            <span>محادثة صوتية</span>
                          </span>
                        </div>

                        <div className="flex items-center justify-center gap-1.5 py-1 opacity-80">
                          <span className="h-3 w-1 rounded-full bg-purple-300" />
                          <span className="h-5 w-1 rounded-full bg-pink-300" />
                          <span className="h-9 w-1 rounded-full bg-purple-200" />
                          <span className="h-4 w-1 rounded-full bg-pink-300" />
                          <span className="h-8 w-1 rounded-full bg-purple-300" />
                          <span className="h-5 w-1 rounded-full bg-pink-300" />
                          <span className="h-7 w-1 rounded-full bg-purple-200" />
                        </div>

                        <div className="flex items-center justify-between text-[11px] font-bold text-purple-200">
                          <span>استماع مباشر</span>
                          <span dir="ltr">Audio Dialogue</span>
                        </div>
                      </div>
                    )}

                    <div className="mb-3 flex flex-wrap items-center justify-between gap-1.5">
                      <span className="rounded-lg bg-purple-100/80 px-2.5 py-0.5 text-xs font-black text-purple-800">
                        نشاط #{index + 1}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {isCompleted && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-black text-emerald-800">
                            <CheckCircle2 className="h-3 w-3 shrink-0" />
                            <span>مكتمل</span>
                          </span>
                        )}
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold shadow-2xs ${levelBadge(
                            activity.level,
                          )}`}
                        >
                          {levelLabel(activity.level)}
                        </span>
                      </div>
                    </div>

                    <h3 className="text-base font-black text-slate-950 transition-colors group-hover:text-purple-950 sm:text-lg">
                      {activity.titleAr}
                    </h3>
                    <p className="mt-0.5 text-xs font-bold tracking-wider text-purple-700" dir="ltr">
                      {activity.titleEn}
                    </p>

                    <div className="mt-3 flex items-center gap-2 text-xs font-semibold text-slate-500">
                      {activity.mediaUrl ? (
                        <>
                          <Video className="h-4 w-4 shrink-0 text-rose-500" />
                          <span>مقطع فيديو كرتوني + أسئلة تفاعلية</span>
                        </>
                      ) : (
                        <>
                          <Headphones className="h-4 w-4 shrink-0 text-purple-500" />
                          <span>مقطع ناطق بالإنجليزية + نص مسموع</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3">
                    {activity.questions.length > 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-2.5 py-1 text-xs font-bold text-purple-700">
                        <CheckCircle2 className="h-3 w-3 shrink-0 text-purple-600" />
                        <span>{formatQuestionsCount(activity.questions.length)} للاستماع</span>
                      </span>
                    ) : (
                      <span className="text-xs font-semibold text-slate-400">استماع حر</span>
                    )}
                    <span
                      aria-hidden="true"
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200/70 bg-white text-slate-400 shadow-2xs transition-all group-hover:-translate-x-0.5 group-hover:border-transparent group-hover:bg-purple-600 group-hover:text-white"
                    >
                      <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </main>

      <PortalFooter />
    </div>
  );
}
