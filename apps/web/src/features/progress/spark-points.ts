/**
 * English Spark points, medals, and skill-axis breakdown.
 * All scores and totals are computed strictly from English Spark's own activities.
 */
import type { ActivityRewardRecord } from '../../data/api-client/activity-rewards-client';
import type { StudentQuizResultRecord } from '../../data/api-client/guestbook-client';

export type ActivityAxis =
  | 'grammar'
  | 'reading'
  | 'listening'
  | 'writing'
  | 'competitions';

export type ActivityMedal = 'gold' | 'silver' | 'bronze';

export type AxisTone = 'violet' | 'sky' | 'purple' | 'emerald' | 'amber';

export interface SkillAxisMeta {
  id: ActivityAxis;
  labelAr: string;
  labelEn: string;
  path: string;
  tone: AxisTone;
}

export const SKILL_AXES: readonly SkillAxisMeta[] = [
  {
    id: 'grammar',
    labelAr: 'القواعد',
    labelEn: 'Grammar',
    path: '/grammar',
    tone: 'violet',
  },
  {
    id: 'reading',
    labelAr: 'القراءة',
    labelEn: 'Reading',
    path: '/reading',
    tone: 'sky',
  },
  {
    id: 'listening',
    labelAr: 'الاستماع',
    labelEn: 'Listening',
    path: '/listening',
    tone: 'purple',
  },
  {
    id: 'writing',
    labelAr: 'الكتابة',
    labelEn: 'Writing',
    path: '/writing',
    tone: 'emerald',
  },
  {
    id: 'competitions',
    labelAr: 'المسابقات والمبادرات',
    labelEn: 'Competitions',
    path: '/competitions',
    tone: 'amber',
  },
] as const;

export const COMPETITION_SLUGS = [
  'million',
  'speed',
  'placement',
  'national-journey',
] as const;

export function clampPercentage(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, Math.round(value)));
}

export function computeMedal(percentage: number): ActivityMedal {
  const safe = clampPercentage(percentage);
  if (safe >= 90) return 'gold';
  if (safe >= 75) return 'silver';
  return 'bronze';
}

export function computeSkillActivityPoints(percentage: number): number {
  return clampPercentage(percentage);
}

export function computeWritingPoints(input: {
  category: 'sentence' | 'correction' | 'paragraph';
  isExactMatch: boolean;
  wordCount: number;
}): { points: number; percentage: number; medal: ActivityMedal } {
  if (input.category === 'paragraph') {
    const percentage = input.wordCount >= 5 ? 80 : 50;
    return {
      points: percentage,
      percentage,
      medal: computeMedal(percentage),
    };
  }

  const percentage = input.isExactMatch ? 100 : 40;
  return {
    points: percentage,
    percentage,
    medal: computeMedal(percentage),
  };
}

export type CompetitionKind = 'million' | 'speed' | 'placement' | 'national-journey';

export function computeCompetitionPointsForAttempt(input: {
  kind: CompetitionKind;
  score: number;
  total: number;
  percentage: number;
}): number {
  const safeScore = Number.isFinite(input.score) ? Math.max(0, Math.round(input.score)) : 0;
  switch (input.kind) {
    case 'million':
      return Math.min(150, safeScore * 10);
    case 'speed':
      return Math.min(120, safeScore * 5);
    case 'placement':
    case 'national-journey':
      return clampPercentage(input.percentage);
  }
}

export function resolveLegacyCompetitionSlug(
  result: Pick<StudentQuizResultRecord, 'category' | 'activityTitle'>,
): CompetitionKind | null {
  switch (result.category) {
    case 'million':
      return 'million';
    case 'speed':
      return 'speed';
    case 'placement':
      return 'placement';
    case 'competition':
      return 'national-journey';
    default:
      return null;
  }
}

export interface PointsBreakdownItem {
  axis: ActivityAxis;
  labelAr: string;
  labelEn: string;
  points: number;
  tone: AxisTone;
}

export interface PointsBreakdown {
  items: PointsBreakdownItem[];
  total: number;
}

/**
 * Deduplicates activity rewards for a single student by (axis, activitySlug),
 * keeping the highest points and percentage so repeated saves never double-count.
 */
export function dedupeStudentRewards(rewards: ActivityRewardRecord[]): ActivityRewardRecord[] {
  const byActivity = new Map<string, ActivityRewardRecord>();
  for (const reward of rewards) {
    if (!reward?.axis || !reward?.activitySlug) continue;
    const key = `${reward.axis}:${reward.activitySlug}`;
    const pts = Number.isFinite(reward.points) ? Math.max(0, Math.round(reward.points)) : 0;
    const pct = clampPercentage(reward.percentage);
    const existing = byActivity.get(key);
    if (!existing) {
      byActivity.set(key, { ...reward, points: pts, percentage: pct, medal: computeMedal(pct) });
      continue;
    }
    const existingPts = Number.isFinite(existing.points)
      ? Math.max(0, Math.round(existing.points))
      : 0;
    const bestPct = Math.max(existing.percentage, pct);
    const preferred = pts >= existingPts ? reward : existing;
    byActivity.set(key, {
      ...preferred,
      points: Math.max(existingPts, pts),
      percentage: bestPct,
      medal: computeMedal(bestPct),
      score: pts >= existingPts ? reward.score : existing.score,
      total: Math.max(existing.total, reward.total),
    });
  }
  return Array.from(byActivity.values());
}

/**
 * Computes per-axis points and the exact total from activity rewards,
 * falling back to legacy competition results only when no reward record
 * exists for that competition slug (preventing any double-counting).
 */
export function computePointsBreakdown(
  rewards: ActivityRewardRecord[],
  legacyResults: StudentQuizResultRecord[] = [],
): PointsBreakdown {
  const dedupedRewards = dedupeStudentRewards(rewards);
  const axisTotals = new Map<ActivityAxis, number>(
    SKILL_AXES.map((axis) => [axis.id, 0]),
  );
  const coveredCompetitionSlugs = new Set<string>();

  for (const reward of dedupedRewards) {
    const pts = Number.isFinite(reward.points) ? Math.max(0, Math.round(reward.points)) : 0;
    if (axisTotals.has(reward.axis)) {
      axisTotals.set(reward.axis, (axisTotals.get(reward.axis) ?? 0) + pts);
    }
    if (reward.axis === 'competitions') {
      coveredCompetitionSlugs.add(reward.activitySlug);
    }
  }

  const legacyBestBySlug = new Map<CompetitionKind, number>();
  for (const result of legacyResults) {
    const slug = resolveLegacyCompetitionSlug(result);
    if (!slug || coveredCompetitionSlugs.has(slug)) continue;
    const pts = computeCompetitionPointsForAttempt({
      kind: slug,
      score: result.score,
      total: result.totalQuestions,
      percentage: result.percentage,
    });
    legacyBestBySlug.set(slug, Math.max(legacyBestBySlug.get(slug) ?? 0, pts));
  }

  let legacyCompetitionPoints = 0;
  for (const pts of legacyBestBySlug.values()) {
    legacyCompetitionPoints += pts;
  }
  if (legacyCompetitionPoints > 0) {
    axisTotals.set(
      'competitions',
      (axisTotals.get('competitions') ?? 0) + legacyCompetitionPoints,
    );
  }

  const items: PointsBreakdownItem[] = SKILL_AXES.map((axis) => ({
    axis: axis.id,
    labelAr: axis.labelAr,
    labelEn: axis.labelEn,
    points: axisTotals.get(axis.id) ?? 0,
    tone: axis.tone,
  }));

  const total = items.reduce((sum, item) => sum + item.points, 0);
  return { items, total };
}

export function getCompetitionPointsFromBreakdown(breakdown: PointsBreakdown): number {
  return breakdown.items.find((item) => item.axis === 'competitions')?.points ?? 0;
}

const COMPETITION_KIND_SET = new Set<string>(COMPETITION_SLUGS);

function isCompetitionKind(slug: string): slug is CompetitionKind {
  return COMPETITION_KIND_SET.has(slug);
}

/**
 * Computes per-challenge competition points matching `computePointsBreakdown`,
 * deduplicating legacy results per competition slug and never double-counting rewards.
 */
export function computeCompetitionPointsBySlug(
  rewards: ActivityRewardRecord[],
  legacyResults: StudentQuizResultRecord[] = [],
): Record<CompetitionKind, number> {
  const dedupedRewards = dedupeStudentRewards(rewards);
  const bySlug: Record<CompetitionKind, number> = {
    million: 0,
    speed: 0,
    placement: 0,
    'national-journey': 0,
  };
  const coveredCompetitionSlugs = new Set<string>();

  for (const reward of dedupedRewards) {
    if (reward.axis !== 'competitions') continue;
    const pts = Number.isFinite(reward.points) ? Math.max(0, Math.round(reward.points)) : 0;
    coveredCompetitionSlugs.add(reward.activitySlug);
    if (isCompetitionKind(reward.activitySlug)) {
      bySlug[reward.activitySlug] += pts;
    }
  }

  for (const result of legacyResults) {
    const slug = resolveLegacyCompetitionSlug(result);
    if (!slug || coveredCompetitionSlugs.has(slug)) continue;
    const pts = computeCompetitionPointsForAttempt({
      kind: slug,
      score: result.score,
      total: result.totalQuestions,
      percentage: result.percentage,
    });
    bySlug[slug] = Math.max(bySlug[slug], pts);
  }

  return bySlug;
}
