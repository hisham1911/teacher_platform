import { describe, expect, it } from 'vitest';
import type { ActivityRewardRecord } from '../../data/api-client/activity-rewards-client';
import type { StudentQuizResultRecord } from '../../data/api-client/guestbook-client';
import {
  computeCompetitionPointsForAttempt,
  computeMedal,
  computePointsBreakdown,
  computeSkillActivityPoints,
  computeWritingPoints,
} from './spark-points';

function makeReward(overrides: Partial<ActivityRewardRecord>): ActivityRewardRecord {
  return {
    id: 'grammar__present-simple__ESP-1',
    studentName: 'سارة خالد',
    studentKey: 'ESP-1',
    axis: 'grammar',
    activitySlug: 'present-simple',
    activityTitle: 'المضارع البسيط',
    points: 100,
    score: 4,
    total: 4,
    percentage: 100,
    medal: 'gold',
    completedAt: '2026-12-13T00:00:00.000Z',
    ...overrides,
  };
}

describe('spark-points (English Spark points & medals)', () => {
  it('assigns gold, silver, and bronze medals by percentage threshold', () => {
    expect(computeMedal(100)).toBe('gold');
    expect(computeMedal(90)).toBe('gold');
    expect(computeMedal(89)).toBe('silver');
    expect(computeMedal(75)).toBe('silver');
    expect(computeMedal(74)).toBe('bronze');
    expect(computeMedal(0)).toBe('bronze');
  });

  it('computes skill points directly from English Spark mastery percentage', () => {
    expect(computeSkillActivityPoints(100)).toBe(100);
    expect(computeSkillActivityPoints(75)).toBe(75);
    expect(computeSkillActivityPoints(0)).toBe(0);
    expect(computeSkillActivityPoints(140)).toBe(100);
    expect(computeSkillActivityPoints(-10)).toBe(0);
  });

  it('computes writing points for sentence, correction, and paragraph prompts', () => {
    expect(
      computeWritingPoints({ category: 'sentence', isExactMatch: true, wordCount: 6 }),
    ).toEqual({ points: 100, percentage: 100, medal: 'gold' });

    expect(
      computeWritingPoints({ category: 'correction', isExactMatch: false, wordCount: 4 }),
    ).toEqual({ points: 40, percentage: 40, medal: 'bronze' });

    expect(
      computeWritingPoints({ category: 'paragraph', isExactMatch: false, wordCount: 8 }),
    ).toEqual({ points: 80, percentage: 80, medal: 'silver' });

    expect(
      computeWritingPoints({ category: 'paragraph', isExactMatch: false, wordCount: 3 }),
    ).toEqual({ points: 50, percentage: 50, medal: 'bronze' });
  });

  it('computes competition points per English Spark challenge type', () => {
    expect(
      computeCompetitionPointsForAttempt({ kind: 'million', score: 15, total: 15, percentage: 100 }),
    ).toBe(150);
    expect(
      computeCompetitionPointsForAttempt({ kind: 'speed', score: 10, total: 12, percentage: 83 }),
    ).toBe(50);
    expect(
      computeCompetitionPointsForAttempt({ kind: 'placement', score: 18, total: 20, percentage: 90 }),
    ).toBe(90);
    expect(
      computeCompetitionPointsForAttempt({
        kind: 'national-journey',
        score: 5,
        total: 5,
        percentage: 100,
      }),
    ).toBe(100);
  });

  it('sums axis points cleanly and never double-counts competitions covered by rewards', () => {
    const rewards: ActivityRewardRecord[] = [
      makeReward({ axis: 'grammar', activitySlug: 'present-simple', points: 100 }),
      makeReward({ axis: 'reading', activitySlug: 'passage-1', points: 80, percentage: 80, medal: 'silver' }),
      makeReward({ axis: 'competitions', activitySlug: 'million', points: 150 }),
    ];

    const legacyResults: StudentQuizResultRecord[] = [
      {
        id: 'r1',
        studentName: 'سارة خالد',
        studentKey: 'ESP-1',
        studentGrade: 'الصف الأول متوسط',
        category: 'million',
        activityTitle: 'تحدي المليون Spark',
        score: 15,
        totalQuestions: 15,
        percentage: 100,
        createdAt: '2026-12-13T00:00:00.000Z',
      },
      {
        id: 'r2',
        studentName: 'سارة خالد',
        studentKey: 'ESP-1',
        studentGrade: 'الصف الأول متوسط',
        category: 'speed',
        activityTitle: 'تحدي السرعة Spark',
        score: 8,
        totalQuestions: 10,
        percentage: 80,
        createdAt: '2026-12-13T00:00:00.000Z',
      },
    ];

    const breakdown = computePointsBreakdown(rewards, legacyResults);
    const sumOfAxes = breakdown.items.reduce((acc, item) => acc + item.points, 0);
    expect(breakdown.total).toBe(sumOfAxes);
    // million (150 from reward, NOT doubled by legacy r1) + legacy speed (8*5=40) = 190
    expect(breakdown.items.find((i) => i.axis === 'competitions')?.points).toBe(190);
    expect(breakdown.total).toBe(100 + 80 + 190);
  });
});
