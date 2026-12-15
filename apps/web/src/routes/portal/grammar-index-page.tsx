import { Link } from 'react-router';
import { ArrowLeft, BookOpen, CheckCircle2, Layers3, Video } from 'lucide-react';
import { PublicBackdrop } from '../../components/layout/root-layout';
import { PortalNav, PortalFooter } from '../../components/portal/portal-nav';
import {
  PortalSectionHeader,
  SkillIndexHero,
} from '../../components/portal/portal-section-primitives';
import { getBalancedGridCols } from '../../lib/portal-layout';
import { getMergedGrammarTopics } from '../../data/api-client/guestbook-client';
import { useStudentProgressSummary } from '../../features/progress/use-student-progress';
import {
  formatGrammarCardsCount,
  formatQuestionsCount,
  getAvailableItemsLabel,
  getCompletedTileLabel,
} from '../../lib/arabic-format';

export default function GrammarIndexPage() {
  const grammarTopics = getMergedGrammarTopics();
  const summary = useStudentProgressSummary();
  const grammarProgress = summary.axisProgress.find((axis) => axis.axis === 'grammar');
  const completedSlugs = new Set(
    summary.rewards.filter((r) => r.axis === 'grammar').map((r) => r.activitySlug),
  );
  const nextTopic =
    grammarTopics.find((topic) => !completedSlugs.has(topic.slug)) ?? grammarTopics[0];
  const allCompleted =
    grammarTopics.length > 0 && completedSlugs.size >= grammarTopics.length;
  const completedCount = grammarProgress?.completed ?? 0;

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip bg-slate-50/50" dir="rtl">
      <PublicBackdrop />
      <PortalNav />

      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 pb-20 pt-8 sm:px-6 sm:pt-12">
        <SkillIndexHero
          tone="violet"
          icon={BookOpen}
          axisBadge="محور القواعد"
          countBadge={`${formatGrammarCardsCount(grammarTopics.length)} تعليمية معتمدة`}
          extraBadge="شرح بصري + تمارين"
          titleAr="القواعد النحوية"
          titleEn="Grammar"
          description="تعلّمي قواعد اللغة الإنجليزية بأسلوب بصري مبسّط مع بطاقات الشرح الدقيقة، ومقاطع الفيديو التعليمية، والتمارين التفاعلية."
          primaryAction={
            nextTopic
              ? {
                  to: `/grammar/${nextTopic.slug}`,
                  label: allCompleted
                    ? 'راجعي القاعدة الأولى'
                    : completedCount > 0
                      ? `أكملي: ${nextTopic.titleAr}`
                      : `ابدئي: ${nextTopic.titleAr}`,
                }
              : undefined
          }
          studentName={summary.identity?.name}
          progress={{
            completed: completedCount,
            total: grammarTopics.length,
            percent: grammarProgress?.percent ?? 0,
            points:
              summary.pointsBreakdown.items.find((i) => i.axis === 'grammar')?.points ?? 0,
            availableLabel: getAvailableItemsLabel(grammarTopics.length, 'grammar'),
            completedLabel: getCompletedTileLabel(completedCount, true),
          }}
        />

        <section className="mt-10 animate-page-enter sm:mt-14">
          <PortalSectionHeader
            eyebrow="بطاقات القواعد"
            title="جميع موضوعات القواعد النحوية"
            subtitle="بطاقات مرئية مرتّبة للتعلّم المتدرج — افتحي أي بطاقة لاستعراض الشرح وحل التمرين."
            icon={Layers3}
            tone="violet"
            action={
              <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-black text-slate-700">
                {formatGrammarCardsCount(grammarTopics.length)} متاحة
              </span>
            }
          />

          <div className={`grid gap-4 sm:gap-5 ${getBalancedGridCols(grammarTopics.length)}`}>
            {grammarTopics.map((topic, index) => {
              const isCompleted = completedSlugs.has(topic.slug);
              const isDesktopOrphanLast =
                grammarTopics.length > 3 &&
                grammarTopics.length % 3 === 1 &&
                index === grammarTopics.length - 1;
              return (
                <Link
                  key={topic.slug}
                  to={`/grammar/${topic.slug}`}
                  className={`group relative flex ${
                    isDesktopOrphanLast
                      ? 'flex-col lg:col-span-3 lg:flex-row lg:items-stretch'
                      : 'flex-col'
                  } overflow-hidden rounded-3xl border border-slate-200/85 bg-white/95 shadow-xs ring-1 ring-slate-900/5 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:border-violet-300 hover:shadow-xl hover:shadow-violet-900/10`}
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent"
                  />

                  <div
                    className={`relative flex items-center justify-center bg-gradient-to-b from-violet-50/45 via-white to-slate-50/70 p-3 sm:p-4 ${
                      isDesktopOrphanLast
                        ? 'w-full border-b border-violet-100/70 lg:w-80 lg:shrink-0 lg:border-b-0 lg:border-l lg:border-violet-100/70'
                        : 'w-full border-b border-violet-100/70'
                    }`}
                  >
                    <img
                      src={topic.imageUrl}
                      alt={topic.titleEn}
                      className="mx-auto h-40 w-full rounded-xl object-contain transition-transform duration-300 group-hover:scale-[1.03] sm:h-44"
                      loading="lazy"
                    />
                    <span className="absolute top-3 right-3 rounded-lg border border-white/20 bg-violet-950/85 px-2.5 py-0.5 text-[10px] font-black text-white shadow-xs backdrop-blur-md">
                      بطاقة #{index + 1}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
                    <div>
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5">
                        <span
                          className="text-[11px] font-black tracking-wider text-violet-700"
                          dir="ltr"
                        >
                          {topic.titleEn.toUpperCase()}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {topic.videoUrl && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-rose-200/70 bg-rose-50 px-2 py-0.5 text-[10px] font-black text-rose-700">
                              <Video className="h-3 w-3 shrink-0 text-rose-600" />
                              <span>فيديو</span>
                            </span>
                          )}
                          {isCompleted && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-black text-emerald-800">
                              <CheckCircle2 className="h-3 w-3 shrink-0" />
                              <span>مكتملة</span>
                            </span>
                          )}
                        </div>
                      </div>

                      <h3 className="text-base font-black text-slate-950 transition-colors group-hover:text-violet-950 sm:text-lg">
                        {topic.titleAr}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-xs font-semibold leading-6 text-slate-600 sm:text-sm">
                        {topic.description}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                      {topic.questions.length > 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                          <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-600" />
                          <span>{formatQuestionsCount(topic.questions.length)} تفاعلية</span>
                        </span>
                      ) : (
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-500">
                          بطاقة الشرح
                        </span>
                      )}
                      <span
                        aria-hidden="true"
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200/70 bg-white text-slate-400 shadow-2xs transition-all group-hover:-translate-x-0.5 group-hover:border-transparent group-hover:bg-violet-700 group-hover:text-white"
                      >
                        <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
                      </span>
                    </div>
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
