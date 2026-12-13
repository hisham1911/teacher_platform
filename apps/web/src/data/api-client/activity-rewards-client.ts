/**
 * Stores and merges per-activity completions (points, medals, scores) for English Spark.
 */
import {
  clampPercentage,
  computeMedal,
  computeSkillActivityPoints,
  type ActivityAxis,
  type ActivityMedal,
} from '../../features/progress/spark-points';
import { recordDailyVisit } from '../../features/progress/student-streak-client';
import {
  getStudentIdentity,
  normalizeStudentName,
  REWARDS_UPDATED_EVENT,
  saveStudentIdentity,
} from './student-identity-client';

export { REWARDS_UPDATED_EVENT };

export const ACTIVITY_REWARDS_STORAGE_KEY = 'esp_activity_rewards_v1';

export interface ActivityRewardRecord {
  id: string;
  studentName: string;
  studentKey?: string;
  axis: ActivityAxis;
  activitySlug: string;
  activityTitle: string;
  points: number;
  score: number;
  total: number;
  percentage: number;
  medal: ActivityMedal;
  completedAt: string;
}

export interface ActivityCompletionInput {
  axis: ActivityAxis;
  activitySlug: string;
  activityTitle: string;
  score: number;
  total: number;
  percentage?: number;
  points?: number;
  studentName?: string;
  studentGrade?: string;
}

export interface RecordedActivityCompletion {
  record: ActivityRewardRecord;
  previousBest: ActivityRewardRecord | null;
  attemptPoints: number;
  attemptPercentage: number;
  attemptMedal: ActivityMedal;
}

const canUseStorage = () => typeof localStorage !== 'undefined';

const safeParse = <T,>(raw: string | null, fallback: T): T => {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
};

function notifyRewardsUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(REWARDS_UPDATED_EVENT));
  }
}

export function getActivityRewards(): ActivityRewardRecord[] {
  if (!canUseStorage()) return [];
  const rewards = safeParse<ActivityRewardRecord[]>(
    localStorage.getItem(ACTIVITY_REWARDS_STORAGE_KEY),
    [],
  );
  return Array.isArray(rewards) ? rewards : [];
}

function writeRewards(rewards: ActivityRewardRecord[]) {
  if (!canUseStorage()) return;
  try {
    localStorage.setItem(ACTIVITY_REWARDS_STORAGE_KEY, JSON.stringify(rewards));
  } catch {
    void import('./progress-sync-engine')
      .then((engine) => engine.pushProgressToCloud())
      .catch(() => undefined);
    return;
  }
  notifyRewardsUpdated();
  void import('./progress-sync-engine')
    .then((engine) => engine.pushProgressToCloud())
    .catch(() => undefined);
}

const normalizeName = (name: string) => name.trim().replace(/\s+/g, ' ');

function belongsToStudent(
  record: { studentKey?: string; studentName: string },
  studentKey: string | undefined,
  studentName: string,
): boolean {
  if (record.studentKey && studentKey) {
    return record.studentKey === studentKey;
  }
  return normalizeStudentName(record.studentName) === normalizeStudentName(studentName);
}

function makeRewardId(
  studentKey: string | undefined,
  studentName: string,
  axis: ActivityAxis,
  activitySlug: string,
): string {
  const owner = studentKey ?? normalizeStudentName(studentName);
  return `${axis}__${activitySlug}__${encodeURIComponent(owner)}`;
}

export function getRewardsByStudent(
  studentName: string,
  studentKey?: string,
): ActivityRewardRecord[] {
  const target = normalizeName(studentName);
  return getActivityRewards().filter((item) =>
    belongsToStudent(item, studentKey, target),
  );
}

export function getCompletedActivitySlugs(
  studentName: string,
  studentKey?: string,
): string[] {
  const rewards = getRewardsByStudent(studentName, studentKey);
  return Array.from(new Set(rewards.map((item) => `${item.axis}:${item.activitySlug}`)));
}

export function recordActivityCompletion(
  input: ActivityCompletionInput,
): RecordedActivityCompletion {
  let identity = getStudentIdentity();
  const resolvedName =
    normalizeName(input.studentName ?? identity?.name ?? '') || 'طالبة English Spark';

  if (!identity && resolvedName) {
    identity = saveStudentIdentity({
      name: resolvedName,
      grade: input.studentGrade,
    });
  }

  const studentKey =
    identity && normalizeStudentName(identity.name) === normalizeStudentName(resolvedName)
      ? identity.studentKey
      : undefined;

  const attemptPercentage = clampPercentage(
    input.percentage ?? (input.score / Math.max(1, input.total)) * 100,
  );
  const attemptPoints =
    typeof input.points === 'number' && Number.isFinite(input.points)
      ? Math.max(0, Math.round(input.points))
      : computeSkillActivityPoints(attemptPercentage);
  const attemptMedal = computeMedal(attemptPercentage);
  const now = new Date().toISOString();

  const current = getActivityRewards();
  const existing =
    current.find(
      (item) =>
        item.axis === input.axis &&
        item.activitySlug === input.activitySlug &&
        belongsToStudent(item, studentKey, resolvedName),
    ) ?? null;

  const previousBest =
    existing && existing.points > attemptPoints ? existing : null;

  const id = makeRewardId(studentKey, resolvedName, input.axis, input.activitySlug);
  const freshRecord: ActivityRewardRecord = {
    id,
    studentName: resolvedName,
    studentKey,
    axis: input.axis,
    activitySlug: input.activitySlug,
    activityTitle: input.activityTitle,
    points: attemptPoints,
    score: input.score,
    total: input.total,
    percentage: attemptPercentage,
    medal: attemptMedal,
    completedAt: now,
  };

  if (existing) {
    const improved = attemptPoints >= existing.points;
    const bestPercentage = Math.max(existing.percentage, attemptPercentage);
    const mergedRecord: ActivityRewardRecord = {
      ...existing,
      id,
      studentName: resolvedName,
      studentKey: studentKey ?? existing.studentKey,
      activityTitle: input.activityTitle,
      points: Math.max(existing.points, attemptPoints),
      score: improved ? input.score : existing.score,
      total: Math.max(existing.total, input.total),
      percentage: bestPercentage,
      medal: computeMedal(bestPercentage),
      completedAt: improved ? now : existing.completedAt,
    };
    const next = current.map((item) => (item.id === existing.id ? mergedRecord : item));
    writeRewards(next);
    recordDailyVisit(studentKey ?? identity?.studentKey);
    return {
      record: mergedRecord,
      previousBest,
      attemptPoints,
      attemptPercentage,
      attemptMedal,
    };
  }

  writeRewards([freshRecord, ...current]);
  recordDailyVisit(studentKey ?? identity?.studentKey);
  return {
    record: freshRecord,
    previousBest: null,
    attemptPoints,
    attemptPercentage,
    attemptMedal,
  };
}
