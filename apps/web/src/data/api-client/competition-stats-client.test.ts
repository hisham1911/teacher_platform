import { describe, expect, it } from 'vitest';
import type { ActivityRewardRecord } from './activity-rewards-client';
import type { StudentQuizResultRecord } from './guestbook-client';
import type { StudentIdentity } from './student-identity-client';
import {
  computePointsBreakdown,
  getCompetitionPointsFromBreakdown,
} from '../../features/progress/spark-points';
import {
  buildAllCompetitionLeaderboards,
  buildCompetitionLeaderboard,
  buildStudentChallengeStats,
  formatAttemptsCount,
  formatCompetitionScore,
  mergeCompetitionSources,
} from './competition-stats-client';
import type { ProgressSnapshot } from './student-progress-client';

function makeResult(
  id: string,
  overrides: Partial<StudentQuizResultRecord>,
): StudentQuizResultRecord {
  return {
    id,
    studentName: 'طالبة تجريبية',
    studentGrade: 'الصف الأول متوسط',
    category: 'speed',
    activityTitle: 'تحدي السرعة Spark',
    score: 10,
    totalQuestions: 25,
    percentage: 40,
    createdAt: '2026-12-10T10:00:00.000Z',
    ...overrides,
  };
}

describe('competition-stats-client', () => {
  const currentStudentIdentity: StudentIdentity = {
    name: 'شهد عبدالله',
    grade: 'الصف الثاني متوسط',
    studentKey: 'ESP-1111-AAAA',
    pin: '1234',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-10T10:00:00.000Z',
  };

  it('picks best score, counts all attempts accurately, eliminates duplicates, and preserves names/scores', () => {
    const rawResults: StudentQuizResultRecord[] = [
      makeResult('a1', {
        studentName: 'شهد عبدالله',
        studentKey: 'ESP-1111-AAAA',
        category: 'speed',
        score: 7,
        percentage: 28,
        createdAt: '2026-12-10T08:00:00.000Z',
      }),
      makeResult('a2', {
        studentName: 'شهد عبدالله',
        category: 'speed',
        score: 14,
        percentage: 56,
        createdAt: '2026-12-10T09:00:00.000Z',
      }),
      makeResult('a3', {
        studentName: 'شهد عبدالله',
        studentKey: 'ESP-1111-AAAA',
        category: 'speed',
        score: 9,
        percentage: 36,
        createdAt: '2026-12-10T11:00:00.000Z',
      }),
      makeResult('b1', {
        studentName: 'نورة فهد',
        studentKey: 'ESP-2222-BBBB',
        category: 'speed',
        score: 20,
        percentage: 80,
      }),
    ];

    const board = buildCompetitionLeaderboard(rawResults, 'speed', currentStudentIdentity);
    expect(board.totalParticipants).toBe(2);
    expect(board.entries.map((e) => e.studentName)).toEqual(['نورة فهد', 'شهد عبدالله']);
    expect(board.entries[0]!.rank).toBe(1);
    expect(board.entries[0]!.isCurrentStudent).toBe(false);

    expect(board.currentStudent).not.toBeNull();
    expect(board.currentStudent!.rank).toBe(2);
    expect(board.currentStudent!.score).toBe(14);
    expect(board.currentStudent!.attemptsCount).toBe(3);
    expect(board.currentStudent!.isCurrentStudent).toBe(true);
  });

  it('computes accurate rank outside the top ten among all participants', () => {
    const rawResults: StudentQuizResultRecord[] = Array.from({ length: 14 }, (_, idx) =>
      makeResult(`top-${idx}`, {
        studentName: `متسابقة ${idx + 1}`,
        studentKey: `ESP-90${String(idx).padStart(2, '0')}-AAAA`,
        category: 'million',
        score: 15 - Math.floor(idx / 2),
        totalQuestions: 15,
        percentage: Math.round(((15 - Math.floor(idx / 2)) / 15) * 100),
        createdAt: `2026-12-10T${String(10 + idx).padStart(2, '0')}:00:00.000Z`,
      }),
    );

    rawResults.push(
      makeResult('me-low', {
        studentName: 'شهد عبدالله',
        studentKey: 'ESP-1111-AAAA',
        category: 'million',
        score: 3,
        totalQuestions: 15,
        percentage: 20,
        createdAt: '2026-12-10T01:00:00.000Z',
      }),
      makeResult('me-best', {
        studentName: 'شهد عبدالله',
        studentKey: 'ESP-1111-AAAA',
        category: 'million',
        score: 5,
        totalQuestions: 15,
        percentage: 33,
        createdAt: '2026-12-10T02:00:00.000Z',
      }),
    );

    const board = buildCompetitionLeaderboard(rawResults, 'million', currentStudentIdentity);
    expect(board.totalParticipants).toBe(15);
    expect(board.currentStudent).not.toBeNull();
    expect(board.currentStudent!.rank).toBe(15);
    expect(board.currentStudent!.score).toBe(5);
    expect(board.currentStudent!.attemptsCount).toBe(2);
  });

  it('keeps same-named students with different keys separate and reconciles points with profile breakdown', () => {
    const rawResults: StudentQuizResultRecord[] = [
      makeResult('same-other', {
        studentName: 'شهد عبدالله',
        studentKey: 'ESP-9999-ZZZZ',
        category: 'speed',
        score: 22,
        percentage: 88,
      }),
      makeResult('me-speed', {
        studentName: 'شهد عبدالله',
        studentKey: 'ESP-1111-AAAA',
        category: 'speed',
        score: 12,
        percentage: 48,
      }),
      makeResult('me-placement', {
        studentName: 'شهد عبدالله',
        studentKey: 'ESP-1111-AAAA',
        category: 'placement',
        activityTitle: 'التشخيص الشامل',
        score: 18,
        totalQuestions: 20,
        percentage: 90,
      }),
    ];

    const rewards: ActivityRewardRecord[] = [
      {
        id: 'grammar__present-simple__ESP-1111-AAAA',
        studentName: 'شهد عبدالله',
        studentKey: 'ESP-1111-AAAA',
        axis: 'grammar',
        activitySlug: 'present-simple',
        activityTitle: 'المضارع البسيط',
        points: 100,
        score: 4,
        total: 4,
        percentage: 100,
        medal: 'gold',
        completedAt: '2026-12-10T05:00:00.000Z',
      },
      {
        id: 'competitions__speed__ESP-1111-AAAA',
        studentName: 'شهد عبدالله',
        studentKey: 'ESP-1111-AAAA',
        axis: 'competitions',
        activitySlug: 'speed',
        activityTitle: 'تحدي السرعة 60 ثانية',
        points: 60,
        score: 12,
        total: 25,
        percentage: 48,
        medal: 'bronze',
        completedAt: '2026-12-10T10:00:00.000Z',
      },
    ];

    const leaderboards = buildAllCompetitionLeaderboards(rawResults, currentStudentIdentity);
    expect(leaderboards.speed.totalParticipants).toBe(2);
    expect(leaderboards.speed.currentStudent?.studentKey).toBe('ESP-1111-AAAA');
    expect(leaderboards.speed.currentStudent?.rank).toBe(2);

    const stats = buildStudentChallengeStats(
      leaderboards,
      rewards,
      rawResults,
      currentStudentIdentity,
    );
    const totalCompetitionPtsFromStats = stats.reduce((sum, item) => sum + item.points, 0);
    const profileBreakdown = computePointsBreakdown(
      rewards,
      rawResults.filter((r) => r.studentKey === currentStudentIdentity.studentKey),
    );

    // speed (60 from reward) + placement (90 from legacy result) = 150
    expect(totalCompetitionPtsFromStats).toBe(150);
    expect(totalCompetitionPtsFromStats).toBe(getCompetitionPointsFromBreakdown(profileBreakdown));
  });

  it('formats Arabic attempt counts and competition scores cleanly', () => {
    expect(formatAttemptsCount(0)).toBe('0 محاولات');
    expect(formatAttemptsCount(1)).toBe('محاولة واحدة');
    expect(formatAttemptsCount(2)).toBe('محاولتان');
    expect(formatAttemptsCount(5)).toBe('5 محاولات');
    expect(formatAttemptsCount(12)).toBe('12 محاولة');

    expect(formatCompetitionScore('million', 15, 15)).toBe('1,000,000');
    expect(formatCompetitionScore('million', 9, 15)).toBe('Lv.9');
    expect(formatCompetitionScore('speed', 18, 25)).toBe('18 pts');
    expect(formatCompetitionScore('placement', 17, 20)).toBe('17 / 20');
    expect(formatCompetitionScore('competition', 5, 5)).toBe('5 / 5');
  });

  it('merges student_progress rewards and results into leaderboard without double-counting', () => {
    const snapshots: ProgressSnapshot[] = [
      {
        studentKey: 'ESP-TEST-1111',
        name: 'شهد عبدالله',
        grade: 'الصف الثاني متوسط',
        pin: '1111',
        points: 100,
        competitionPoints: 100,
        lessons: 2,
        goldMedals: 0,
        silverMedals: 0,
        lastActiveAt: '2026-12-15T09:00:00.000Z',
        updatedAt: '2026-12-15T09:00:00.000Z',
        results: [],
        rewards: [
          {
            id: 'competitions__million__ESP-TEST-1111',
            studentName: 'شهد عبدالله',
            studentKey: 'ESP-TEST-1111',
            axis: 'competitions',
            activitySlug: 'million',
            activityTitle: 'تحدي Spark',
            points: 40,
            score: 4,
            total: 15,
            percentage: 27,
            medal: 'bronze',
            completedAt: '2026-12-15T08:00:00.000Z',
          },
          {
            id: 'competitions__speed__ESP-TEST-1111',
            studentName: 'شهد عبدالله',
            studentKey: 'ESP-TEST-1111',
            axis: 'competitions',
            activitySlug: 'speed',
            activityTitle: 'تحدي السرعة 60 ثانية',
            points: 60,
            score: 12,
            total: 20,
            percentage: 60,
            medal: 'bronze',
            completedAt: '2026-12-15T09:00:00.000Z',
          },
        ],
      },
      {
        studentKey: 'ESP-TEST-9911',
        name: 'شهد عبدالله',
        grade: 'الصف الثالث متوسط',
        pin: '9911',
        points: 295,
        competitionPoints: 195,
        lessons: 3,
        goldMedals: 1,
        silverMedals: 1,
        lastActiveAt: '2026-12-15T10:00:00.000Z',
        updatedAt: '2026-12-15T10:00:00.000Z',
        results: [
          makeResult('snap-million', {
            studentName: 'شهد عبدالله',
            studentKey: 'ESP-TEST-9911',
            category: 'million',
            activityTitle: 'تحدي Spark',
            score: 11,
            totalQuestions: 15,
            percentage: 73,
            verificationCode: 'SPARK-SNAP-1',
            createdAt: '2026-12-15T10:00:00.000Z',
          }),
        ],
        rewards: [
          {
            id: 'competitions__million__ESP-TEST-9911',
            studentName: 'شهد عبدالله',
            studentKey: 'ESP-TEST-9911',
            axis: 'competitions',
            activitySlug: 'million',
            activityTitle: 'تحدي Spark',
            points: 110,
            score: 11,
            total: 15,
            percentage: 73,
            medal: 'bronze',
            completedAt: '2026-12-15T10:00:00.000Z',
          },
        ],
      },
    ];

    const guestbookResults: StudentQuizResultRecord[] = [
      makeResult('gb-dup', {
        studentName: 'شهد عبدالله',
        studentKey: 'ESP-TEST-9911',
        category: 'million',
        activityTitle: 'تحدي Spark',
        score: 11,
        totalQuestions: 15,
        percentage: 73,
        verificationCode: 'SPARK-SNAP-1',
        createdAt: '2026-12-15T10:00:00.000Z',
      }),
    ];

    const merged = mergeCompetitionSources(guestbookResults, snapshots);
    const boards = buildAllCompetitionLeaderboards(merged, null);

    // Million has both ESP-TEST-9911 (11/15, 1 attempt!) and ESP-TEST-1111 (4/15 from reward)
    expect(boards.million.totalParticipants).toBe(2);
    expect(boards.million.entries[0]!.studentKey).toBe('ESP-TEST-9911');
    expect(boards.million.entries[0]!.attemptsCount).toBe(1);
    expect(boards.million.entries[1]!.studentKey).toBe('ESP-TEST-1111');
    expect(boards.million.entries[1]!.score).toBe(4);

    // Speed has ESP-TEST-1111 (12/20 from reward)
    expect(boards.speed.totalParticipants).toBe(1);
    expect(boards.speed.entries[0]!.studentKey).toBe('ESP-TEST-1111');
    expect(boards.speed.entries[0]!.score).toBe(12);
  });
});
