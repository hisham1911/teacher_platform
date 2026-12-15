/**
 * Ordered English Spark curriculum activity catalog for continuity recommendations
 * ("أكملي من حيث توقفتِ") and deterministic daily task selection ("مهمة اليوم").
 */
import type { ActivityRewardRecord } from '../../data/api-client/activity-rewards-client';
import {
  getMergedGrammarTopics,
  getMergedListeningActivities,
  getMergedReadingPassages,
  getMergedWritingPrompts,
} from '../../data/api-client/guestbook-client';
import { SKILL_AXES, type ActivityAxis } from './spark-points';
import { formatQuestionsCount } from '../../lib/arabic-format';

export interface PortalActivityDescriptor {
  axis: Exclude<ActivityAxis, 'competitions'>;
  axisLabelAr: string;
  slug: string;
  titleAr: string;
  titleEn: string;
  description: string;
  route: string;
  orderInAxis: number;
  pointsHint: number;
}

export interface DailyTaskSummary {
  axis: Exclude<ActivityAxis, 'competitions'>;
  axisLabelAr: string;
  slug: string;
  title: string;
  subtitle: string;
  route: string;
  pointsReward: number;
  isCompleted: boolean;
}

const axisLabelMap = new Map(SKILL_AXES.map((axis) => [axis.id, axis.labelAr]));

export function getOrderedEnglishSparkActivities(): PortalActivityDescriptor[] {
  const grammar = getMergedGrammarTopics().map((topic, index) => ({
    axis: 'grammar' as const,
    axisLabelAr: axisLabelMap.get('grammar') ?? 'القواعد',
    slug: topic.slug,
    titleAr: topic.titleAr,
    titleEn: topic.titleEn,
    description: topic.description,
    route: `/grammar/${topic.slug}`,
    orderInAxis: index + 1,
    pointsHint: 100,
  }));

  const reading = getMergedReadingPassages().map((passage, index) => ({
    axis: 'reading' as const,
    axisLabelAr: axisLabelMap.get('reading') ?? 'القراءة',
    slug: passage.slug,
    titleAr: passage.titleAr,
    titleEn: passage.titleEn,
    description: passage.text.slice(0, 110),
    route: `/reading/${passage.slug}`,
    orderInAxis: index + 1,
    pointsHint: 100,
  }));

  const listening = getMergedListeningActivities().map((activity, index) => ({
    axis: 'listening' as const,
    axisLabelAr: axisLabelMap.get('listening') ?? 'الاستماع',
    slug: activity.slug,
    titleAr: activity.titleAr,
    titleEn: activity.titleEn,
    description: `${formatQuestionsCount(activity.questions.length)} استماع وفهم سمعي`,
    route: `/listening/${activity.slug}`,
    orderInAxis: index + 1,
    pointsHint: 100,
  }));

  const writing = getMergedWritingPrompts().map((prompt, index) => ({
    axis: 'writing' as const,
    axisLabelAr: axisLabelMap.get('writing') ?? 'الكتابة',
    slug: prompt.slug,
    titleAr: prompt.titleAr,
    titleEn: prompt.titleEn,
    description: prompt.instructionAr,
    route: `/writing/${prompt.slug}`,
    orderInAxis: index + 1,
    pointsHint: prompt.category === 'paragraph' ? 80 : 100,
  }));

  return [...grammar, ...reading, ...listening, ...writing];
}

function buildCompletedKeySet(rewards: ActivityRewardRecord[]): Set<string> {
  return new Set(rewards.map((reward) => `${reward.axis}:${reward.activitySlug}`));
}

export function getNextRecommendedActivity(
  rewards: ActivityRewardRecord[],
  activities: PortalActivityDescriptor[] = getOrderedEnglishSparkActivities(),
): PortalActivityDescriptor | null {
  if (activities.length === 0) return null;
  const completed = buildCompletedKeySet(rewards);
  return (
    activities.find((activity) => !completed.has(`${activity.axis}:${activity.slug}`)) ??
    activities[0]!
  );
}

function getLocalDayIndex(now: Date): number {
  const startOfYear = new Date(now.getFullYear(), 0, 1);
  const currentDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.max(
    0,
    Math.round((currentDay.getTime() - startOfYear.getTime()) / (24 * 60 * 60 * 1000)),
  );
}

export function getDailyTask(
  rewards: ActivityRewardRecord[],
  now: Date = new Date(),
  activities: PortalActivityDescriptor[] = getOrderedEnglishSparkActivities(),
): DailyTaskSummary | null {
  if (activities.length === 0) return null;
  const completed = buildCompletedKeySet(rewards);
  const index = getLocalDayIndex(now) % activities.length;
  const chosen = activities[index]!;
  const isChosenCompleted = completed.has(`${chosen.axis}:${chosen.slug}`);

  return {
    axis: chosen.axis,
    axisLabelAr: chosen.axisLabelAr,
    slug: chosen.slug,
    title: chosen.titleAr,
    subtitle: `${chosen.axisLabelAr} • النشاط ${chosen.orderInAxis} — ${chosen.description}`,
    route: chosen.route,
    pointsReward: chosen.pointsHint,
    isCompleted: isChosenCompleted || rewards.some((r) => r.completedAt.startsWith(formatDay(now))),
  };
}

function formatDay(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
