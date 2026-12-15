import { describe, expect, it } from 'vitest';
import {
  getDailyTask,
  getNextRecommendedActivity,
  getOrderedEnglishSparkActivities,
} from './daily-engagement';
import type { ActivityRewardRecord } from '../../data/api-client/activity-rewards-client';

function makeReward(
  axis: ActivityRewardRecord['axis'],
  activitySlug: string,
  completedAt = '2026-12-15T10:00:00.000Z',
): ActivityRewardRecord {
  return {
    id: `${axis}-${activitySlug}`,
    studentName: 'شهد عبدالله',
    studentKey: 'ESP-1234-5678',
    axis,
    activitySlug,
    activityTitle: activitySlug,
    points: 100,
    score: 5,
    total: 5,
    percentage: 100,
    medal: 'gold',
    completedAt,
  };
}

describe('daily-engagement helpers', () => {
  it('recommends the first incomplete activity in catalog order and wraps back when all are completed', () => {
    const catalog = getOrderedEnglishSparkActivities();
    expect(catalog.length).toBeGreaterThan(5);

    const first = getNextRecommendedActivity([], catalog);
    expect(first?.slug).toBe(catalog[0]?.slug);

    const second = getNextRecommendedActivity(
      [makeReward(catalog[0]!.axis, catalog[0]!.slug)],
      catalog,
    );
    expect(second?.slug).toBe(catalog[1]?.slug);

    const allCompletedRewards = catalog.map((item) => makeReward(item.axis, item.slug));
    const fallback = getNextRecommendedActivity(allCompletedRewards, catalog);
    expect(fallback?.slug).toBe(catalog[0]?.slug);
  });

  it('selects a deterministic daily task for a given day and marks it completed when the student earns a reward today or finishes it', () => {
    const day = new Date(2026, 11, 15, 9, 0, 0);
    const task = getDailyTask([], day);
    expect(task).not.toBeNull();
    expect(task?.isCompleted).toBe(false);
    expect(task?.route.startsWith('/')).toBe(true);

    const completedTask = getDailyTask(
      [makeReward(task!.axis, task!.slug, '2026-12-15T08:00:00.000Z')],
      day,
    );
    expect(completedTask?.isCompleted).toBe(true);
  });
});
