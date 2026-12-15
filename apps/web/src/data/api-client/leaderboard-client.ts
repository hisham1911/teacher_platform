/**
 * Home-page live leaderboard (`لوحة شرف بطلات English Spark`):
 * merges cloud `student_progress` snapshots (or local records when offline)
 * using the same point and completion rules as Profile & Teacher Dashboard.
 */
import type { ActivityRewardRecord } from './activity-rewards-client';
import { getSupabaseConfig, type StudentQuizResultRecord } from './guestbook-client';
import {
  DEFAULT_STUDENT_GRADE,
  getStudentIdentity,
  normalizeStudentName,
  type StudentIdentity,
} from './student-identity-client';
import {
  computeProgressSnapshot,
  fetchCloudProgressSnapshots,
  mergeActivityRewards,
  mergeStudentResults,
  readLocalActivityRewards,
  readLocalStudentResults,
  type ProgressSnapshot,
} from './student-progress-client';

export interface LeaderboardEntry {
  studentKey: string;
  name: string;
  grade: string;
  points: number;
  lessons: number;
  goldMedals: number;
  silverMedals: number;
  competitionPoints: number;
  lastActiveAt: string;
  rank: number;
}

export interface LeaderboardOptions {
  includeCloud?: boolean;
  includeLocal?: boolean;
}

function timestampMs(value?: string): number {
  const parsed = value ? new Date(value).getTime() : 0;
  return Number.isFinite(parsed) ? parsed : 0;
}

function buildLocalSnapshots(
  identity: StudentIdentity | null,
  rewards: ActivityRewardRecord[],
  results: StudentQuizResultRecord[],
): ProgressSnapshot[] {
  const grouped = new Map<
    string,
    {
      studentKey: string;
      name: string;
      grade: string;
      rewards: ActivityRewardRecord[];
      results: StudentQuizResultRecord[];
      updatedAt: string;
    }
  >();

  const ensureGroup = (
    key: string,
    name: string,
    grade: string,
    at: string,
  ) => {
    const existing = grouped.get(key);
    if (existing) {
      if (timestampMs(at) > timestampMs(existing.updatedAt)) {
        existing.updatedAt = at;
      }
      return existing;
    }
    const created = {
      studentKey: key,
      name,
      grade,
      rewards: [] as ActivityRewardRecord[],
      results: [] as StudentQuizResultRecord[],
      updatedAt: at,
    };
    grouped.set(key, created);
    return created;
  };

  for (const reward of rewards) {
    const cleanKey = reward.studentKey?.trim();
    if (cleanKey?.startsWith('local:')) continue;
    const matchesCurrent =
      identity &&
      (cleanKey
        ? cleanKey === identity.studentKey
        : normalizeStudentName(identity.name) === normalizeStudentName(reward.studentName));
    const resolvedKey = cleanKey || (matchesCurrent && identity ? identity.studentKey : '');
    if (!resolvedKey || resolvedKey.startsWith('local:')) continue;
    const group = ensureGroup(
      resolvedKey,
      reward.studentName || identity?.name || 'طالبة English Spark',
      matchesCurrent && identity ? identity.grade : DEFAULT_STUDENT_GRADE,
      reward.completedAt,
    );
    group.rewards = mergeActivityRewards(group.rewards, [reward]);
  }

  for (const result of results) {
    const cleanKey = result.studentKey?.trim();
    if (cleanKey?.startsWith('local:')) continue;
    const matchesCurrent =
      identity &&
      (cleanKey
        ? cleanKey === identity.studentKey
        : normalizeStudentName(identity.name) === normalizeStudentName(result.studentName));
    const resolvedKey = cleanKey || (matchesCurrent && identity ? identity.studentKey : '');
    if (!resolvedKey || resolvedKey.startsWith('local:')) continue;
    const group = ensureGroup(
      resolvedKey,
      result.studentName || identity?.name || 'طالبة English Spark',
      result.studentGrade || (matchesCurrent && identity ? identity.grade : DEFAULT_STUDENT_GRADE),
      result.createdAt,
    );
    group.results = mergeStudentResults(group.results, [result]);
  }

  return Array.from(grouped.values()).map((group) =>
    computeProgressSnapshot(
      {
        name: group.name,
        grade: group.grade,
        studentKey: group.studentKey,
        pin: identity && identity.studentKey === group.studentKey ? identity.pin : '',
        createdAt: group.updatedAt,
        updatedAt: group.updatedAt,
      },
      group.rewards,
      group.results,
    ),
  );
}

/**
 * Loads the general home-page leaderboard for registered student accounts (`ESP-*`),
 * matching total points, completed activities, and medals shown on Profile & Teacher Dashboard.
 */
export async function loadLeaderboard(
  options: LeaderboardOptions = {},
): Promise<LeaderboardEntry[]> {
  const hasConfig = Boolean(getSupabaseConfig());
  const {
    includeCloud = hasConfig,
    includeLocal = options.includeLocal ?? !hasConfig,
  } = options;
  const identity = getStudentIdentity();

  const byStudentKey = new Map<string, ProgressSnapshot>();

  const registerSnapshot = (snapshot: ProgressSnapshot) => {
    const key = snapshot.studentKey?.trim();
    if (!key || key.startsWith('local:')) return;
    const existing = byStudentKey.get(key);
    if (!existing) {
      byStudentKey.set(key, snapshot);
      return;
    }
    const mergedRewards = mergeActivityRewards(existing.rewards, snapshot.rewards);
    const mergedResults = mergeStudentResults(existing.results, snapshot.results);
    const newer = timestampMs(snapshot.updatedAt) >= timestampMs(existing.updatedAt);
    const preferred = newer ? snapshot : existing;
    byStudentKey.set(
      key,
      computeProgressSnapshot(
        {
          name: preferred.name || existing.name,
          grade: preferred.grade || existing.grade,
          studentKey: key,
          pin: preferred.pin || existing.pin,
          createdAt: '',
          updatedAt: preferred.updatedAt,
        },
        mergedRewards,
        mergedResults,
      ),
    );
  };

  if (includeLocal) {
    for (const snapshot of buildLocalSnapshots(
      identity,
      readLocalActivityRewards(),
      readLocalStudentResults(),
    )) {
      registerSnapshot(snapshot);
    }
  }

  if (includeCloud) {
    const cloudRows = await fetchCloudProgressSnapshots();
    for (const row of cloudRows) {
      registerSnapshot(
        computeProgressSnapshot(
          {
            name: row.name,
            grade: row.grade,
            studentKey: row.studentKey,
            pin: row.pin,
            createdAt: '',
            updatedAt: row.updatedAt,
          },
          row.rewards,
          row.results,
        ),
      );
    }
  }

  const entries: LeaderboardEntry[] = Array.from(byStudentKey.values())
    .filter((snapshot) => snapshot.points > 0 || snapshot.lessons > 0)
    .map((snapshot) => ({
      studentKey: snapshot.studentKey,
      name: snapshot.name,
      grade: snapshot.grade,
      points: snapshot.points,
      lessons: snapshot.lessons,
      goldMedals: snapshot.goldMedals,
      silverMedals: snapshot.silverMedals,
      competitionPoints: snapshot.competitionPoints ?? 0,
      lastActiveAt: snapshot.lastActiveAt || snapshot.updatedAt,
      rank: 0,
    }));

  entries.sort(
    (a, b) =>
      b.points - a.points ||
      b.lessons - a.lessons ||
      b.goldMedals - a.goldMedals ||
      b.silverMedals - a.silverMedals ||
      timestampMs(b.lastActiveAt) - timestampMs(a.lastActiveAt),
  );

  return entries.map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export function getCurrentStudentEntry(
  entries: LeaderboardEntry[],
  identity: StudentIdentity | null = getStudentIdentity(),
): LeaderboardEntry | null {
  if (!identity) return null;
  return (
    entries.find((entry) => entry.studentKey === identity.studentKey) ??
    entries.find(
      (entry) => normalizeStudentName(entry.name) === normalizeStudentName(identity.name),
    ) ??
    null
  );
}
