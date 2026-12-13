/**
 * Skill-axis and overall progress calculation grounded in English Spark's live content catalog.
 */
import type { ActivityRewardRecord } from '../../data/api-client/activity-rewards-client';
import {
  getMergedGrammarTopics,
  getMergedListeningActivities,
  getMergedReadingPassages,
  getMergedWritingPrompts,
  type StudentQuizResultRecord,
} from '../../data/api-client/guestbook-client';
import {
  COMPETITION_SLUGS,
  resolveLegacyCompetitionSlug,
  SKILL_AXES,
  type ActivityAxis,
  type AxisTone,
} from './spark-points';

export interface AxisProgress {
  axis: ActivityAxis;
  labelAr: string;
  labelEn: string;
  path: string;
  tone: AxisTone;
  completed: number;
  total: number;
  remaining: number;
  percent: number;
  isComplete: boolean;
}

export interface OverallProgress {
  completed: number;
  total: number;
  remaining: number;
  percent: number;
  completedAxes: number;
  totalAxes: number;
}

export type CatalogTotals = Record<ActivityAxis, number>;

export function getEnglishSparkCatalogTotals(): CatalogTotals {
  return {
    grammar: getMergedGrammarTopics().length,
    reading: getMergedReadingPassages().length,
    listening: getMergedListeningActivities().length,
    writing: getMergedWritingPrompts().length,
    competitions: COMPETITION_SLUGS.length,
  };
}

function toPercent(completed: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.round((completed / total) * 100));
}

export function computeAxisProgress(
  rewards: ActivityRewardRecord[],
  totals: CatalogTotals = getEnglishSparkCatalogTotals(),
  legacyResults: StudentQuizResultRecord[] = [],
): AxisProgress[] {
  const completedSlugsByAxis = new Map<ActivityAxis, Set<string>>(
    SKILL_AXES.map((axis) => [axis.id, new Set<string>()]),
  );

  for (const reward of rewards) {
    completedSlugsByAxis.get(reward.axis)?.add(reward.activitySlug);
  }

  const competitionSlugs = completedSlugsByAxis.get('competitions');
  if (competitionSlugs) {
    for (const result of legacyResults) {
      const slug = resolveLegacyCompetitionSlug(result);
      if (slug) competitionSlugs.add(slug);
    }
  }

  return SKILL_AXES.map((axis) => {
    const total = Math.max(0, totals[axis.id] ?? 0);
    const completed = Math.min(completedSlugsByAxis.get(axis.id)?.size ?? 0, total);
    return {
      axis: axis.id,
      labelAr: axis.labelAr,
      labelEn: axis.labelEn,
      path: axis.path,
      tone: axis.tone,
      completed,
      total,
      remaining: Math.max(0, total - completed),
      percent: toPercent(completed, total),
      isComplete: total > 0 && completed === total,
    };
  });
}

export function computeOverallProgress(axes: AxisProgress[]): OverallProgress {
  const total = axes.reduce((sum, item) => sum + item.total, 0);
  const completed = axes.reduce((sum, item) => sum + item.completed, 0);
  return {
    completed,
    total,
    remaining: Math.max(0, total - completed),
    percent: toPercent(completed, total),
    completedAxes: axes.filter((item) => item.isComplete).length,
    totalAxes: axes.length,
  };
}
