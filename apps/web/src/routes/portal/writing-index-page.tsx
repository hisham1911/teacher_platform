import { useState } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, CheckCircle2, Layers3, PenLine } from 'lucide-react';
import { PublicBackdrop } from '../../components/layout/root-layout';
import { PortalNav, PortalFooter } from '../../components/portal/portal-nav';
import {
  PortalSectionHeader,
  SkillIndexHero,
} from '../../components/portal/portal-section-primitives';
import { getBalancedGridCols } from '../../lib/portal-layout';
import { getMergedWritingPrompts } from '../../data/api-client/guestbook-client';
import type { WritingPrompt } from '../../data/content/types';
import { useStudentProgressSummary } from '../../features/progress/use-student-progress';
import {
  formatWritingExercisesCount,
  getAvailableItemsLabel,
  getCompletedTileLabel,
} from '../../lib/arabic-format';

function categoryBadge(category: WritingPrompt['category']) {
  if (category === 'sentence') return 'bg-sky-50 text-sky-800 border-sky-200';
  if (category === 'correction') return 'bg-amber-50 text-amber-800 border-amber-200';
  return 'bg-emerald-50 text-emerald-800 border-emerald-200';
}

function categoryLabel(category: WritingPrompt['category']) {
  if (category === 'sentence') return 'ترتيب الجمل';
  if (category === 'correction') return 'تصحيح الأخطاء';
  return 'كتابة فقرة';
}

function levelBadge(level: WritingPrompt['level']) {
  if (level === 'easy') return 'bg-slate-100 text-slate-700';
  if (level === 'medium') return 'bg-emerald-100 text-emerald-800';
  return 'bg-rose-100 text-rose-800';
}

function levelLabel(level: WritingPrompt['level']) {
  if (level === 'easy') return 'مبتدئ';
  if (level === 'medium') return 'متوسط';
  return 'متقدم';
}

export default function WritingIndexPage() {
  const [filter, setFilter] = useState<'all' | 'sentence' | 'correction' | 'paragraph'>('all');
  const writingPrompts = getMergedWritingPrompts();
  const summary = useStudentProgressSummary();
  const writingProgress = summary.axisProgress.find((axis) => axis.axis === 'writing');
  const completedSlugs = new Set(
    summary.rewards.filter((r) => r.axis === 'writing').map((r) => r.activitySlug),
  );
  const nextPrompt =
    writingPrompts.find((item) => !completedSlugs.has(item.slug)) ?? writingPrompts[0];
  const allCompleted =
    writingPrompts.length > 0 && completedSlugs.size >= writingPrompts.length;
  const completedCount = writingProgress?.completed ?? 0;

  const filtered =
    filter === 'all'
      ? writingPrompts
      : writingPrompts.filter((item) => item.category === filter);

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip bg-slate-50/50" dir="rtl">
      <PublicBackdrop />
      <PortalNav />

      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 pb-20 pt-8 sm:px-6 sm:pt-12">
        <SkillIndexHero
          tone="emerald"
          icon={PenLine}
          axisBadge="محور الكتابة"
          countBadge={`${formatWritingExercisesCount(writingPrompts.length)} تفاعلية`}
          extraBadge="نماذج إجابة وتصحيح فوري"
          titleAr="مهارات الكتابة"
          titleEn="Writing"
          description="تدرّبي على تكوين الجمل السليمة، تصحيح الأخطاء الشائعة، وصياغة الفقرات الإنجليزية مع التقييم الفوري ونموذج الإجابة الإرشادي."
          primaryAction={
            nextPrompt
              ? {
                  to: `/writing/${nextPrompt.slug}`,
                  label: allCompleted
                    ? 'راجعي التدريب الأول'
                    : completedCount > 0
                      ? `أكملي: ${nextPrompt.titleAr}`
                      : `ابدئي: ${nextPrompt.titleAr}`,
                }
              : undefined
          }
          studentName={summary.identity?.name}
          progress={{
            completed: completedCount,
            total: writingPrompts.length,
            percent: writingProgress?.percent ?? 0,
            points:
              summary.pointsBreakdown.items.find((i) => i.axis === 'writing')?.points ?? 0,
            availableLabel: getAvailableItemsLabel(writingPrompts.length, 'writing'),
            completedLabel: getCompletedTileLabel(completedCount, false),
          }}
        />

        <section className="mt-10 animate-page-enter sm:mt-14">
          <PortalSectionHeader
            eyebrow="مسارات الصياغة والكتابة"
            title="تدريبات الكتابة والتعبير"
            subtitle="اختاري نوع التدريب أو استعرضي جميع التمارين المصنفة حسب المهارة."
            icon={Layers3}
            tone="emerald"
            action={
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'all', label: 'الكل' },
                  { id: 'sentence', label: 'ترتيب الجمل' },
                  { id: 'correction', label: 'تصحيح الأخطاء' },
                  { id: 'paragraph', label: 'كتابة الفقرات' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id as typeof filter)}
                    className={`min-h-[36px] rounded-xl px-3.5 py-1.5 text-xs font-black transition-all cursor-pointer ${
                      filter === tab.id
                        ? 'bg-emerald-700 text-white shadow-xs'
                        : 'border border-slate-200/80 bg-white text-slate-700 hover:bg-emerald-50 hover:text-emerald-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            }
          />

          <div className={`grid gap-4 sm:gap-5 ${getBalancedGridCols(filtered.length)}`}>
            {filtered.map((item) => {
              const isCompleted = completedSlugs.has(item.slug);
              return (
                <Link
                  key={item.slug}
                  to={`/writing/${item.slug}`}
                  className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200/85 bg-white/95 p-5 shadow-xs ring-1 ring-slate-900/5 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:border-emerald-300 hover:shadow-xl hover:shadow-emerald-900/10 sm:p-6"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent"
                  />

                  <div>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-1.5">
                      <span className="rounded-lg bg-emerald-100/80 px-2.5 py-0.5 text-xs font-black text-emerald-800">
                        تدريب #{writingPrompts.findIndex((p) => p.slug === item.slug) + 1}
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {isCompleted && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-black text-emerald-800">
                            <CheckCircle2 className="h-3 w-3 shrink-0" />
                            <span>مكتمل</span>
                          </span>
                        )}
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold shadow-2xs ${categoryBadge(
                            item.category,
                          )}`}
                        >
                          {categoryLabel(item.category)}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${levelBadge(
                            item.level,
                          )}`}
                        >
                          {levelLabel(item.level)}
                        </span>
                      </div>
                    </div>

                    <h3 className="text-base font-black text-slate-950 transition-colors group-hover:text-emerald-950 sm:text-lg">
                      {item.titleAr}
                    </h3>
                    <p
                      className="mt-0.5 text-xs font-bold tracking-wider text-emerald-700"
                      dir="ltr"
                    >
                      {item.titleEn}
                    </p>

                    <p className="mt-2.5 text-xs font-semibold leading-relaxed text-slate-600 sm:text-sm">
                      {item.instructionAr}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                      <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-600" />
                      <span>نموذج إجابة وتصحيح</span>
                    </span>
                    <span
                      aria-hidden="true"
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200/70 bg-white text-slate-400 shadow-2xs transition-all group-hover:-translate-x-0.5 group-hover:border-transparent group-hover:bg-emerald-700 group-hover:text-white"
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
