import { Link } from 'react-router';
import { ArrowLeft, BookText, CheckCircle2, Layers3 } from 'lucide-react';
import { PublicBackdrop } from '../../components/layout/root-layout';
import { PortalNav, PortalFooter } from '../../components/portal/portal-nav';
import {
  PortalSectionHeader,
  SkillIndexHero,
} from '../../components/portal/portal-section-primitives';
import { getBalancedGridCols } from '../../lib/portal-layout';
import { getMergedReadingPassages } from '../../data/api-client/guestbook-client';
import type { ReadingPassage } from '../../data/content/types';
import { useStudentProgressSummary } from '../../features/progress/use-student-progress';
import {
  formatQuestionsCount,
  formatReadingTextsCount,
  getAvailableItemsLabel,
  getCompletedTileLabel,
} from '../../lib/arabic-format';

function levelBadge(level: ReadingPassage['level']) {
  if (level === 'easy') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (level === 'medium') return 'bg-amber-50 text-amber-700 border-amber-200';
  return 'bg-rose-50 text-rose-700 border-rose-200';
}

function levelLabel(level: ReadingPassage['level']) {
  if (level === 'easy') return 'مبتدئ • Easy';
  if (level === 'medium') return 'متوسط • Medium';
  return 'متقدم • Advanced';
}

export default function ReadingIndexPage() {
  const readingPassages = getMergedReadingPassages();
  const summary = useStudentProgressSummary();
  const readingProgress = summary.axisProgress.find((axis) => axis.axis === 'reading');
  const completedSlugs = new Set(
    summary.rewards.filter((r) => r.axis === 'reading').map((r) => r.activitySlug),
  );
  const nextPassage =
    readingPassages.find((item) => !completedSlugs.has(item.slug)) ?? readingPassages[0];
  const allCompleted =
    readingPassages.length > 0 && completedSlugs.size >= readingPassages.length;
  const completedCount = readingProgress?.completed ?? 0;

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip bg-slate-50/50" dir="rtl">
      <PublicBackdrop />
      <PortalNav />

      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 pb-20 pt-8 sm:px-6 sm:pt-12">
        <SkillIndexHero
          tone="sky"
          icon={BookText}
          axisBadge="محور القراءة"
          countBadge={`${formatReadingTextsCount(readingPassages.length)} تفاعلية`}
          extraBadge="نطق صوتي + أسئلة فهم"
          titleAr="القراءة والفهم"
          titleEn="Reading"
          description="اقرئي نصوصاً إنجليزية متنوّعة واستمعي لنطقها الصحيح، ثم اختبري فهمكِ واستيعابكِ عبر الأسئلة التفاعلية."
          primaryAction={
            nextPassage
              ? {
                  to: `/reading/${nextPassage.slug}`,
                  label: allCompleted
                    ? 'راجعي النص الأول'
                    : completedCount > 0
                      ? `أكملي: ${nextPassage.titleAr}`
                      : `ابدئي: ${nextPassage.titleAr}`,
                }
              : undefined
          }
          studentName={summary.identity?.name}
          progress={{
            completed: completedCount,
            total: readingPassages.length,
            percent: readingProgress?.percent ?? 0,
            points:
              summary.pointsBreakdown.items.find((i) => i.axis === 'reading')?.points ?? 0,
            availableLabel: getAvailableItemsLabel(readingPassages.length, 'reading'),
            completedLabel: getCompletedTileLabel(completedCount, false),
          }}
        />

        <section className="mt-10 animate-page-enter sm:mt-14">
          <PortalSectionHeader
            eyebrow="مكتبة النصوص"
            title="نصوص القراءة والاستيعاب"
            subtitle="متدرجة من المستوى المبتدئ إلى المتقدم مع استماع صوتي فوري لكل نص."
            icon={Layers3}
            tone="sky"
            action={
              <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-black text-slate-700">
                {formatReadingTextsCount(readingPassages.length)} متاحة
              </span>
            }
          />

          <div className={`grid gap-4 sm:gap-5 ${getBalancedGridCols(readingPassages.length)}`}>
            {readingPassages.map((passage, index) => {
              const isCompleted = completedSlugs.has(passage.slug);
              return (
                <Link
                  key={passage.slug}
                  to={`/reading/${passage.slug}`}
                  className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200/85 bg-white/95 p-5 shadow-xs ring-1 ring-slate-900/5 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:border-sky-300 hover:shadow-xl hover:shadow-sky-900/10 sm:p-6"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent"
                  />

                  <div>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-lg bg-sky-100/80 px-2.5 py-0.5 text-xs font-black text-sky-800">
                        نص #{index + 1}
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
                            passage.level,
                          )}`}
                        >
                          {levelLabel(passage.level)}
                        </span>
                      </div>
                    </div>

                    <h3 className="text-base font-black text-slate-950 transition-colors group-hover:text-sky-900 sm:text-lg">
                      {passage.titleAr}
                    </h3>
                    <p className="mt-0.5 text-xs font-bold tracking-wider text-sky-700" dir="ltr">
                      {passage.titleEn}
                    </p>

                    <div className="mt-3.5 rounded-xl border border-sky-100/80 bg-slate-50/70 p-3">
                      <p
                        className="line-clamp-3 text-xs font-medium leading-relaxed text-slate-600 sm:text-sm"
                        dir="ltr"
                      >
                        {passage.text}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3">
                    {passage.questions.length > 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-1 text-xs font-bold text-sky-700">
                        <CheckCircle2 className="h-3 w-3 shrink-0 text-sky-600" />
                        <span>{formatQuestionsCount(passage.questions.length)} للفهم</span>
                      </span>
                    ) : (
                      <span className="text-xs font-semibold text-slate-400">قراءة حرة</span>
                    )}
                    <span
                      aria-hidden="true"
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200/70 bg-white text-slate-400 shadow-2xs transition-all group-hover:-translate-x-0.5 group-hover:border-transparent group-hover:bg-sky-600 group-hover:text-white"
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
