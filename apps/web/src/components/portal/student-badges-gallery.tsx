/**
 * Student badges gallery UI component for English Spark.
 */
import { Medal, Trophy } from 'lucide-react';
import type { ActivityRewardRecord } from '../../data/api-client/activity-rewards-client';
import type { StudentQuizResultRecord } from '../../data/api-client/guestbook-client';
import { computeStudentBadges } from '../../features/progress/student-badges';
import { formatBadgesProgress } from '../../lib/arabic-format';

export function StudentBadgesGallery({
  rewards,
  results,
  streak,
}: {
  rewards: ActivityRewardRecord[];
  results: StudentQuizResultRecord[];
  streak: number;
}) {
  const badges = computeStudentBadges({ rewards, results, streak });
  const unlockedCount = badges.filter((badge) => badge.unlocked).length;

  return (
    <section className="mt-7">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-base font-black text-slate-950 sm:text-lg">
            <Trophy className="h-5 w-5 shrink-0 text-amber-500" />
            <span>معرض الأوسمة والإنجازات</span>
          </h2>
          <p className="mt-0.5 text-xs font-semibold text-slate-500">
            تُفتح الأوسمة تلقائياً مع كل مهارة تتقنينها في English Spark.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-black text-amber-900">
          <Medal className="h-3.5 w-3.5 shrink-0 text-amber-600" />
          <span>
            {formatBadgesProgress(unlockedCount, badges.length)}
          </span>
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {badges.map((badge) => {
          const Icon = badge.icon;
          return (
            <article
              key={badge.id}
              className={`relative flex flex-col justify-between overflow-hidden rounded-3xl border p-4 transition-all ${
                badge.unlocked
                  ? 'border-violet-200/80 bg-white shadow-xs hover:-translate-y-0.5 hover:shadow-md'
                  : 'border-slate-200/70 bg-slate-50/70 opacity-65'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-sm ${
                      badge.unlocked ? badge.color : 'from-slate-400 to-slate-500'
                    }`}
                  >
                    <Icon className="h-5 w-5 shrink-0" />
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-black ${
                      badge.unlocked
                        ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border border-slate-200 bg-slate-100 text-slate-500'
                    }`}
                  >
                    {badge.unlocked ? 'مكتسب ✓' : 'قيد الإنجاز'}
                  </span>
                </div>

                <h3 className="mt-3 text-sm font-black text-slate-900">{badge.title}</h3>
                <p className="mt-1 text-xs font-semibold leading-5 text-slate-500">
                  {badge.description}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] font-bold">
                <span className="text-slate-400">{badge.category}</span>
                <span className={badge.unlocked ? 'font-black text-violet-700' : 'text-slate-400'}>
                  {badge.progressText}
                </span>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
