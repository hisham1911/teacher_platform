/**
 * Reactive React hooks for reading the current student identity, points,
 * per-axis progress, medals, and daily streak in English Spark.
 */
import { useEffect, useState } from 'react';
import {
  getRewardsByStudent,
  type ActivityRewardRecord,
} from '../../data/api-client/activity-rewards-client';
import {
  STUDENT_RESULTS_SYNCED_EVENT,
  STUDENT_RESULTS_UPDATED_EVENT,
  type StudentQuizResultRecord,
} from '../../data/api-client/guestbook-client';
import {
  getStudentIdentity,
  REWARDS_UPDATED_EVENT,
  STUDENT_IDENTITY_UPDATED_EVENT,
  type StudentIdentity,
} from '../../data/api-client/student-identity-client';
import {
  filterResultsForIdentity,
  PROGRESS_SYNC_EVENT,
  readLocalStudentResults,
} from '../../data/api-client/student-progress-client';
import {
  computeAxisProgress,
  computeOverallProgress,
  getEnglishSparkCatalogTotals,
  type AxisProgress,
  type OverallProgress,
} from './learning-progress';
import {
  computeCompetitionPointsBySlug,
  computePointsBreakdown,
  dedupeStudentRewards,
  getCompetitionPointsFromBreakdown,
  type CompetitionKind,
  type PointsBreakdown,
} from './spark-points';
import { computeStudentBadges, type StudentBadgeItem } from './student-badges';
import {
  getStudentStreak,
  STUDENT_STREAK_UPDATED_EVENT,
  type StudentStreakData,
} from './student-streak-client';

export interface StudentProgressSummary {
  identity: StudentIdentity | null;
  rewards: ActivityRewardRecord[];
  results: StudentQuizResultRecord[];
  points: number;
  competitionPoints: number;
  competitionPointsBySlug: Record<CompetitionKind, number>;
  pointsBreakdown: PointsBreakdown;
  completedCount: number;
  totalActivities: number;
  goldMedals: number;
  silverMedals: number;
  badges: StudentBadgeItem[];
  unlockedBadgesCount: number;
  totalBadgesCount: number;
  axisProgress: AxisProgress[];
  overallProgress: OverallProgress;
  streak: StudentStreakData;
  lastActiveAt: string | null;
}

function latestDate(values: string[]): string | null {
  const times = values
    .map((value) => new Date(value).getTime())
    .filter((time) => Number.isFinite(time));
  if (!times.length) return null;
  return new Date(Math.max(...times)).toISOString();
}

function readSummary(identity: StudentIdentity | null): StudentProgressSummary {
  const totals = getEnglishSparkCatalogTotals();
  if (!identity) {
    const emptyAxes = computeAxisProgress([], totals, []);
    const emptyOverall = computeOverallProgress(emptyAxes);
    const emptyBreakdown = computePointsBreakdown([], []);
    const emptyBadges = computeStudentBadges({ rewards: [], results: [], streak: 0 });
    return {
      identity: null,
      rewards: [],
      results: [],
      points: 0,
      competitionPoints: 0,
      competitionPointsBySlug: computeCompetitionPointsBySlug([], []),
      pointsBreakdown: emptyBreakdown,
      completedCount: 0,
      totalActivities: emptyOverall.total,
      goldMedals: 0,
      silverMedals: 0,
      badges: emptyBadges,
      unlockedBadgesCount: 0,
      totalBadgesCount: emptyBadges.length,
      axisProgress: emptyAxes,
      overallProgress: emptyOverall,
      streak: getStudentStreak(),
      lastActiveAt: null,
    };
  }

  const rewards = dedupeStudentRewards(getRewardsByStudent(identity.name, identity.studentKey));
  const results = filterResultsForIdentity(readLocalStudentResults(), identity);
  const pointsBreakdown = computePointsBreakdown(rewards, results);
  const competitionPoints = getCompetitionPointsFromBreakdown(pointsBreakdown);
  const competitionPointsBySlug = computeCompetitionPointsBySlug(rewards, results);
  const axisProgress = computeAxisProgress(rewards, totals, results);
  const overallProgress = computeOverallProgress(axisProgress);
  const streak = getStudentStreak(identity.studentKey);
  const badges = computeStudentBadges({ rewards, results, streak: streak.streak });

  return {
    identity,
    rewards,
    results,
    points: pointsBreakdown.total,
    competitionPoints,
    competitionPointsBySlug,
    pointsBreakdown,
    completedCount: overallProgress.completed,
    totalActivities: overallProgress.total,
    goldMedals: rewards.filter((reward) => reward.medal === 'gold').length,
    silverMedals: rewards.filter((reward) => reward.medal === 'silver').length,
    badges,
    unlockedBadgesCount: badges.filter((badge) => badge.unlocked).length,
    totalBadgesCount: badges.length,
    axisProgress,
    overallProgress,
    streak,
    lastActiveAt: latestDate([
      ...rewards.map((reward) => reward.completedAt),
      ...results.map((result) => result.createdAt),
    ]),
  };
}

export function useStudentIdentity(): StudentIdentity | null {
  const [identity, setIdentity] = useState<StudentIdentity | null>(() =>
    getStudentIdentity(),
  );

  useEffect(() => {
    const update = () => setIdentity(getStudentIdentity());
    window.addEventListener(STUDENT_IDENTITY_UPDATED_EVENT, update);
    window.addEventListener(REWARDS_UPDATED_EVENT, update);
    window.addEventListener('storage', update);
    return () => {
      window.removeEventListener(STUDENT_IDENTITY_UPDATED_EVENT, update);
      window.removeEventListener(REWARDS_UPDATED_EVENT, update);
      window.removeEventListener('storage', update);
    };
  }, []);

  return identity;
}

export function useStudentProgressSummary(): StudentProgressSummary {
  const identity = useStudentIdentity();
  const [summary, setSummary] = useState<StudentProgressSummary>(() =>
    readSummary(identity),
  );

  useEffect(() => {
    setSummary(readSummary(identity));
  }, [identity]);

  useEffect(() => {
    const update = () => setSummary(readSummary(identity));
    window.addEventListener(REWARDS_UPDATED_EVENT, update);
    window.addEventListener(PROGRESS_SYNC_EVENT, update);
    window.addEventListener(STUDENT_IDENTITY_UPDATED_EVENT, update);
    window.addEventListener(STUDENT_STREAK_UPDATED_EVENT, update);
    window.addEventListener(STUDENT_RESULTS_UPDATED_EVENT, update);
    window.addEventListener(STUDENT_RESULTS_SYNCED_EVENT, update);
    return () => {
      window.removeEventListener(REWARDS_UPDATED_EVENT, update);
      window.removeEventListener(PROGRESS_SYNC_EVENT, update);
      window.removeEventListener(STUDENT_IDENTITY_UPDATED_EVENT, update);
      window.removeEventListener(STUDENT_STREAK_UPDATED_EVENT, update);
      window.removeEventListener(STUDENT_RESULTS_UPDATED_EVENT, update);
      window.removeEventListener(STUDENT_RESULTS_SYNCED_EVENT, update);
    };
  }, [identity]);

  return summary;
}
