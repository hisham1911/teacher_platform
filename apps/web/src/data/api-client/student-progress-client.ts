/**
 * Low-level progress snapshot storage & cloud union-merge for English Spark.
 */
import {
  computeAxisProgress,
  computeOverallProgress,
  getEnglishSparkCatalogTotals,
} from '../../features/progress/learning-progress';
import {
  computeMedal,
  computePointsBreakdown,
  dedupeStudentRewards,
  getCompetitionPointsFromBreakdown,
} from '../../features/progress/spark-points';
import type { ActivityRewardRecord } from './activity-rewards-client';
import { getSupabaseConfig, type StudentQuizResultRecord } from './guestbook-client';
import {
  clearStudentIdentity,
  DEFAULT_STUDENT_GRADE,
  getStudentIdentity,
  normalizeStudentName,
  REWARDS_UPDATED_EVENT,
  saveStudentIdentity,
  type StudentIdentity,
} from './student-identity-client';

export const REWARDS_STORAGE_KEY = 'esp_activity_rewards_v1';
export const RESULTS_STORAGE_KEY = 'english_spark_student_results_v1';
export const PROGRESS_SYNC_EVENT = 'esp:progress-synced';

export interface ProgressSnapshot {
  studentKey: string;
  name: string;
  grade: string;
  pin: string;
  rewards: ActivityRewardRecord[];
  results: StudentQuizResultRecord[];
  points: number;
  competitionPoints?: number;
  lessons: number;
  goldMedals: number;
  silverMedals: number;
  lastActiveAt: string;
  updatedAt: string;
}

interface CloudProgressRow {
  student_key: string;
  display_name: string;
  grade: string;
  pin_code: string;
  rewards: ActivityRewardRecord[];
  results: StudentQuizResultRecord[];
  points: number;
  lessons: number;
  gold_medals: number;
  silver_medals: number;
  competition_points?: number;
  last_active_at: string;
  updated_at: string;
}

const canUseStorage = () => typeof localStorage !== 'undefined';

const safeParse = <T,>(raw: string | null, fallback: T): T => {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw) as T;
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
};

export function readLocalActivityRewards(): ActivityRewardRecord[] {
  if (!canUseStorage()) return [];
  const parsed = safeParse<ActivityRewardRecord[]>(
    localStorage.getItem(REWARDS_STORAGE_KEY),
    [],
  );
  return Array.isArray(parsed) ? parsed : [];
}

export function readLocalStudentResults(): StudentQuizResultRecord[] {
  if (!canUseStorage()) return [];
  const parsed = safeParse<StudentQuizResultRecord[]>(
    localStorage.getItem(RESULTS_STORAGE_KEY),
    [],
  );
  return Array.isArray(parsed) ? parsed : [];
}

export function writeLocalActivityRewards(rewards: ActivityRewardRecord[]): void {
  if (!canUseStorage()) return;
  try {
    localStorage.setItem(REWARDS_STORAGE_KEY, JSON.stringify(rewards));
  } catch {
    return;
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(REWARDS_UPDATED_EVENT));
  }
}

export function writeLocalStudentResults(results: StudentQuizResultRecord[]): void {
  if (!canUseStorage()) return;
  try {
    localStorage.setItem(RESULTS_STORAGE_KEY, JSON.stringify(results));
  } catch {
    // Storage unavailable
  }
}

function timestamp(value?: string): number {
  const time = value ? new Date(value).getTime() : 0;
  return Number.isFinite(time) ? time : 0;
}

export function mergeActivityRewards(
  first: ActivityRewardRecord[],
  second: ActivityRewardRecord[],
): ActivityRewardRecord[] {
  const map = new Map<string, ActivityRewardRecord>();
  for (const reward of [...first, ...second]) {
    if (!reward?.activitySlug || !reward?.axis) continue;
    const owner = reward.studentKey ?? normalizeStudentName(reward.studentName);
    const key = `${reward.axis}__${reward.activitySlug}__${owner}`;
    const existing = map.get(key);
    if (!existing) {
      map.set(key, reward);
      continue;
    }
    const preferred =
      reward.points > existing.points ||
      (reward.points === existing.points &&
        timestamp(reward.completedAt) > timestamp(existing.completedAt))
        ? reward
        : existing;
    const bestPercentage = Math.max(existing.percentage, reward.percentage);
    map.set(key, {
      ...preferred,
      studentKey: reward.studentKey ?? existing.studentKey,
      studentName: preferred.studentName || existing.studentName,
      points: Math.max(existing.points, reward.points),
      percentage: bestPercentage,
      medal: computeMedal(bestPercentage),
      score: Math.max(existing.score, reward.score),
      total: Math.max(existing.total, reward.total),
      completedAt:
        timestamp(reward.completedAt) > timestamp(existing.completedAt)
          ? reward.completedAt
          : existing.completedAt,
    });
  }
  return Array.from(map.values()).sort(
    (a, b) => timestamp(b.completedAt) - timestamp(a.completedAt),
  );
}

export function mergeStudentResults(
  first: StudentQuizResultRecord[],
  second: StudentQuizResultRecord[],
): StudentQuizResultRecord[] {
  const map = new Map<string, StudentQuizResultRecord>();
  for (const result of [...first, ...second]) {
    const key = result.verificationCode || result.id;
    if (!key) continue;
    const existing = map.get(key);
    if (!existing) {
      map.set(key, result);
      continue;
    }
    const preferred =
      timestamp(result.createdAt) >= timestamp(existing.createdAt) ? result : existing;
    map.set(key, {
      ...preferred,
      studentKey: result.studentKey ?? existing.studentKey,
      score: Math.max(existing.score, result.score),
      percentage: Math.max(existing.percentage, result.percentage),
      totalQuestions: Math.max(existing.totalQuestions, result.totalQuestions),
      attemptsCount: Math.max(existing.attemptsCount ?? 1, result.attemptsCount ?? 1),
    });
  }
  return Array.from(map.values()).sort(
    (a, b) => timestamp(b.createdAt) - timestamp(a.createdAt),
  );
}

export function filterRewardsForIdentity(
  rewards: ActivityRewardRecord[],
  identity: StudentIdentity,
): ActivityRewardRecord[] {
  const target = normalizeStudentName(identity.name);
  return rewards.filter((reward) =>
    reward.studentKey
      ? reward.studentKey === identity.studentKey
      : normalizeStudentName(reward.studentName) === target,
  );
}

export function filterResultsForIdentity(
  results: StudentQuizResultRecord[],
  identity: StudentIdentity,
): StudentQuizResultRecord[] {
  const target = normalizeStudentName(identity.name);
  return results.filter((result) =>
    result.studentKey
      ? result.studentKey === identity.studentKey
      : normalizeStudentName(result.studentName) === target,
  );
}

export function computeProgressSnapshot(
  identity: StudentIdentity,
  rewards: ActivityRewardRecord[],
  results: StudentQuizResultRecord[],
): ProgressSnapshot {
  const dedupedRewards = dedupeStudentRewards(rewards);
  const axisProgress = computeAxisProgress(
    dedupedRewards,
    getEnglishSparkCatalogTotals(),
    results,
  );
  const overallProgress = computeOverallProgress(axisProgress);
  const breakdown = computePointsBreakdown(dedupedRewards, results);
  const rewardsDates = dedupedRewards.map((reward) => reward.completedAt);
  const resultsDates = results.map((result) => result.createdAt);
  const lastActiveAt =
    [identity.updatedAt, ...rewardsDates, ...resultsDates]
      .filter(Boolean)
      .sort((a, b) => timestamp(b) - timestamp(a))[0] ?? new Date().toISOString();

  return {
    studentKey: identity.studentKey,
    name: identity.name,
    grade: identity.grade,
    pin: identity.pin,
    rewards: dedupedRewards,
    results,
    points: breakdown.total,
    competitionPoints: getCompetitionPointsFromBreakdown(breakdown),
    lessons: overallProgress.completed,
    goldMedals: dedupedRewards.filter((reward) => reward.medal === 'gold').length,
    silverMedals: dedupedRewards.filter((reward) => reward.medal === 'silver').length,
    lastActiveAt,
    updatedAt: lastActiveAt,
  };
}

export function getLocalProgressSnapshot(
  identity: StudentIdentity | null = getStudentIdentity(),
): ProgressSnapshot | null {
  if (!identity) return null;
  return computeProgressSnapshot(
    identity,
    filterRewardsForIdentity(readLocalActivityRewards(), identity),
    filterResultsForIdentity(readLocalStudentResults(), identity),
  );
}

function normalizeSnapshotRow(
  row: Partial<CloudProgressRow> & { student_key?: string; updated_at?: string },
): ProgressSnapshot | null {
  const studentKey = row.student_key?.trim();
  if (!studentKey) return null;
  const rewards = Array.isArray(row.rewards) ? row.rewards : [];
  const results = Array.isArray(row.results) ? row.results : [];
  const computedCompetitionPoints = getCompetitionPointsFromBreakdown(
    computePointsBreakdown(rewards, results),
  );
  return {
    studentKey,
    name: row.display_name?.trim() || 'طالبة English Spark',
    grade: row.grade?.trim() || DEFAULT_STUDENT_GRADE,
    pin: row.pin_code?.trim() || '',
    rewards,
    results,
    points: Number(row.points ?? 0),
    competitionPoints:
      typeof row.competition_points === 'number' && Number.isFinite(row.competition_points)
        ? Math.max(0, Math.round(row.competition_points))
        : computedCompetitionPoints,
    lessons: Number(row.lessons ?? 0),
    goldMedals: Number(row.gold_medals ?? 0),
    silverMedals: Number(row.silver_medals ?? 0),
    lastActiveAt: row.last_active_at || row.updated_at || new Date().toISOString(),
    updatedAt: row.updated_at || new Date().toISOString(),
  };
}

function deduplicateSnapshots(rows: ProgressSnapshot[]): ProgressSnapshot[] {
  const map = new Map<string, ProgressSnapshot>();
  for (const row of rows) {
    const existing = map.get(row.studentKey);
    if (!existing) {
      map.set(row.studentKey, row);
      continue;
    }
    const newer = timestamp(row.updatedAt) > timestamp(existing.updatedAt);
    const newerRow = newer ? row : existing;
    const mergedRewards = mergeActivityRewards(existing.rewards, row.rewards);
    const mergedResults = mergeStudentResults(existing.results, row.results);
    const lastActiveAt =
      timestamp(row.lastActiveAt) > timestamp(existing.lastActiveAt)
        ? row.lastActiveAt
        : existing.lastActiveAt;
    const updatedAt =
      timestamp(row.updatedAt) > timestamp(existing.updatedAt)
        ? row.updatedAt
        : existing.updatedAt;
    const recomputed = computeProgressSnapshot(
      {
        name: newerRow.name || existing.name,
        grade: newerRow.grade || existing.grade,
        studentKey: row.studentKey,
        pin: newerRow.pin || existing.pin,
        createdAt: '',
        updatedAt,
      },
      mergedRewards,
      mergedResults,
    );
    map.set(row.studentKey, {
      ...recomputed,
      lastActiveAt,
      updatedAt,
    });
  }
  return Array.from(map.values());
}

let schemaAvailable: boolean | null = null;

async function fetchTableRows(): Promise<ProgressSnapshot[]> {
  const config = getSupabaseConfig();
  if (!config || schemaAvailable === false) return [];
  try {
    const res = await fetch(
      `${config.url}/rest/v1/student_progress?select=*&order=updated_at.desc&limit=500`,
      {
        headers: {
          apikey: config.anonKey,
          Authorization: `Bearer ${config.anonKey}`,
        },
      },
    );
    if (!res.ok) {
      schemaAvailable = false;
      return [];
    }
    schemaAvailable = true;
    const rows = (await res.json()) as Array<Partial<CloudProgressRow>>;
    return rows
      .map((row) => normalizeSnapshotRow(row))
      .filter((row): row is ProgressSnapshot => Boolean(row));
  } catch {
    return [];
  }
}

async function fetchFallbackRows(): Promise<ProgressSnapshot[]> {
  const config = getSupabaseConfig();
  if (!config) return [];
  try {
    const res = await fetch(
      `${config.url}/rest/v1/guestbook_entries?select=id,name,role,message,created_at&topic_slug=eq.__student_progress__&order=created_at.desc&limit=500`,
      {
        headers: {
          apikey: config.anonKey,
          Authorization: `Bearer ${config.anonKey}`,
        },
      },
    );
    if (!res.ok) return [];
    const rows = (await res.json()) as Array<{
      id: string | number;
      name: string;
      role: string;
      message: string;
      created_at: string;
    }>;
    const snapshots: ProgressSnapshot[] = [];
    for (const row of rows) {
      try {
        const parsed = JSON.parse(row.message) as Partial<ProgressSnapshot>;
        if (!parsed.studentKey) continue;
        const parsedRewards = Array.isArray(parsed.rewards) ? parsed.rewards : [];
        const parsedResults = Array.isArray(parsed.results) ? parsed.results : [];
        const computedCompetitionPoints = getCompetitionPointsFromBreakdown(
          computePointsBreakdown(parsedRewards, parsedResults),
        );
        snapshots.push({
          studentKey: parsed.studentKey,
          name: parsed.name || row.name,
          grade: parsed.grade || row.role || DEFAULT_STUDENT_GRADE,
          pin: parsed.pin || '',
          rewards: parsedRewards,
          results: parsedResults,
          points: Number(parsed.points ?? 0),
          competitionPoints:
            typeof parsed.competitionPoints === 'number' &&
            Number.isFinite(parsed.competitionPoints)
              ? Math.max(0, Math.round(parsed.competitionPoints))
              : computedCompetitionPoints,
          lessons: Number(parsed.lessons ?? 0),
          goldMedals: Number(parsed.goldMedals ?? 0),
          silverMedals: Number(parsed.silverMedals ?? 0),
          lastActiveAt: parsed.lastActiveAt || row.created_at,
          updatedAt: parsed.updatedAt || row.created_at,
        });
      } catch {
        // Ignore invalid JSON
      }
    }
    return snapshots;
  } catch {
    return [];
  }
}

export async function fetchCloudProgressSnapshots(): Promise<ProgressSnapshot[]> {
  const [tableRows, fallbackRows] = await Promise.all([
    fetchTableRows(),
    fetchFallbackRows(),
  ]);
  return deduplicateSnapshots([...tableRows, ...fallbackRows]);
}

export function getLocalProgressSnapshots(): ProgressSnapshot[] {
  const rewards = readLocalActivityRewards();
  const results = readLocalStudentResults();
  const identity = getStudentIdentity();

  const keyByName = new Map<string, string>();
  if (identity?.studentKey && !identity.studentKey.startsWith('local:')) {
    keyByName.set(normalizeStudentName(identity.name), identity.studentKey);
  }
  for (const reward of rewards) {
    if (reward.studentKey && !reward.studentKey.startsWith('local:')) {
      keyByName.set(normalizeStudentName(reward.studentName), reward.studentKey);
    }
  }
  for (const result of results) {
    if (result.studentKey && !result.studentKey.startsWith('local:')) {
      keyByName.set(normalizeStudentName(result.studentName), result.studentKey);
    }
  }

  const groups = new Map<
    string,
    {
      name: string;
      grade: string;
      studentKey: string;
      rewards: ActivityRewardRecord[];
      results: StudentQuizResultRecord[];
    }
  >();

  const ensureGroup = (
    name: string,
    grade: string,
    studentKey?: string,
  ): {
    name: string;
    grade: string;
    studentKey: string;
    rewards: ActivityRewardRecord[];
    results: StudentQuizResultRecord[];
  } | null => {
    const cleanName = name.trim();
    if (!cleanName) return null;
    const normalized = normalizeStudentName(cleanName);
    const cleanKey =
      (studentKey?.trim() && !studentKey.startsWith('local:')
        ? studentKey.trim()
        : undefined) ?? keyByName.get(normalized);
    if (!cleanKey) return null;

    const existing = groups.get(cleanKey);
    if (existing) {
      if (grade && existing.grade === DEFAULT_STUDENT_GRADE) {
        existing.grade = grade;
      }
      return existing;
    }
    const group = {
      name: cleanName,
      grade: grade || DEFAULT_STUDENT_GRADE,
      studentKey: cleanKey,
      rewards: [],
      results: [],
    };
    groups.set(cleanKey, group);
    return group;
  };

  if (identity) {
    ensureGroup(identity.name, identity.grade, identity.studentKey);
  }
  for (const reward of rewards) {
    const isIdentityReward =
      !reward.studentKey &&
      Boolean(identity) &&
      normalizeStudentName(identity!.name) === normalizeStudentName(reward.studentName);
    const group = ensureGroup(
      reward.studentName,
      identity && isIdentityReward ? identity.grade : DEFAULT_STUDENT_GRADE,
      reward.studentKey ?? (isIdentityReward ? identity!.studentKey : undefined),
    );
    group?.rewards.push(reward);
  }
  for (const result of results) {
    const group = ensureGroup(
      result.studentName,
      result.studentGrade || DEFAULT_STUDENT_GRADE,
      result.studentKey,
    );
    group?.results.push(result);
  }

  return Array.from(groups.values()).map((group) =>
    computeProgressSnapshot(
      {
        name: group.name,
        grade: group.grade,
        studentKey: group.studentKey,
        pin: '',
        createdAt: '',
        updatedAt: '',
      },
      group.rewards,
      group.results,
    ),
  );
}

async function fetchCloudRow(studentKey: string): Promise<ProgressSnapshot | null> {
  const config = getSupabaseConfig();
  if (!config) return null;
  try {
    const res = await fetch(
      `${config.url}/rest/v1/student_progress?student_key=eq.${encodeURIComponent(studentKey)}&select=*&limit=1`,
      {
        headers: {
          apikey: config.anonKey,
          Authorization: `Bearer ${config.anonKey}`,
        },
      },
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<Partial<CloudProgressRow>>;
    const row = rows[0];
    return row ? normalizeSnapshotRow(row) : null;
  } catch {
    return null;
  }
}

async function fetchFallbackRow(studentKey: string): Promise<ProgressSnapshot | null> {
  const config = getSupabaseConfig();
  if (!config) return null;
  try {
    const res = await fetch(
      `${config.url}/rest/v1/guestbook_entries?select=id,name,role,message,created_at&topic_slug=eq.__student_progress__&order=created_at.desc&limit=500`,
      {
        headers: {
          apikey: config.anonKey,
          Authorization: `Bearer ${config.anonKey}`,
        },
      },
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<{
      id: string | number;
      name: string;
      role: string;
      message: string;
      created_at: string;
    }>;
    for (const row of rows) {
      try {
        const parsed = JSON.parse(row.message) as Partial<ProgressSnapshot>;
        if (parsed.studentKey === studentKey) {
          const parsedRewards = Array.isArray(parsed.rewards) ? parsed.rewards : [];
          const parsedResults = Array.isArray(parsed.results) ? parsed.results : [];
          const computedCompetitionPoints = getCompetitionPointsFromBreakdown(
            computePointsBreakdown(parsedRewards, parsedResults),
          );
          return {
            studentKey: parsed.studentKey,
            name: parsed.name || row.name,
            grade: parsed.grade || row.role || DEFAULT_STUDENT_GRADE,
            pin: parsed.pin || '',
            rewards: parsedRewards,
            results: parsedResults,
            points: Number(parsed.points ?? 0),
            competitionPoints:
              typeof parsed.competitionPoints === 'number' &&
              Number.isFinite(parsed.competitionPoints)
                ? Math.max(0, Math.round(parsed.competitionPoints))
                : computedCompetitionPoints,
            lessons: Number(parsed.lessons ?? 0),
            goldMedals: Number(parsed.goldMedals ?? 0),
            silverMedals: Number(parsed.silverMedals ?? 0),
            lastActiveAt: parsed.lastActiveAt || row.created_at,
            updatedAt: parsed.updatedAt || row.created_at,
          };
        }
      } catch {
        // Ignore invalid JSON
      }
    }
  } catch {
    // Offline
  }
  return null;
}

function mergeSnapshotsForPush(
  snapshot: ProgressSnapshot,
  remote: ProgressSnapshot | null,
): ProgressSnapshot {
  if (!remote) return snapshot;

  const rewards = mergeActivityRewards(remote.rewards, snapshot.rewards);
  const results = mergeStudentResults(remote.results, snapshot.results);
  const lastActiveAt =
    timestamp(remote.lastActiveAt) > timestamp(snapshot.lastActiveAt)
      ? remote.lastActiveAt
      : snapshot.lastActiveAt;

  const computed = computeProgressSnapshot(
    {
      name: snapshot.name,
      grade: snapshot.grade,
      studentKey: snapshot.studentKey,
      pin: snapshot.pin,
      createdAt: '',
      updatedAt: lastActiveAt,
    },
    rewards,
    results,
  );

  return {
    ...computed,
    lastActiveAt,
    updatedAt: lastActiveAt,
  };
}

async function upsertFallbackSnapshot(snapshot: ProgressSnapshot): Promise<void> {
  const config = getSupabaseConfig();
  if (!config) return;
  try {
    const res = await fetch(
      `${config.url}/rest/v1/guestbook_entries?select=id,message&topic_slug=eq.__student_progress__&order=created_at.desc&limit=300`,
      {
        headers: {
          apikey: config.anonKey,
          Authorization: `Bearer ${config.anonKey}`,
        },
      },
    );
    let existingId: string | null = null;
    let existingSnapshot: ProgressSnapshot | null = null;
    if (res.ok) {
      const rows = (await res.json()) as Array<{ id: string | number; message: string }>;
      for (const row of rows) {
        try {
          const parsed = JSON.parse(row.message) as Partial<ProgressSnapshot>;
          if (parsed.studentKey === snapshot.studentKey) {
            existingId = String(row.id);
            existingSnapshot = {
              ...snapshot,
              ...parsed,
              rewards: Array.isArray(parsed.rewards) ? parsed.rewards : [],
              results: Array.isArray(parsed.results) ? parsed.results : [],
            } as ProgressSnapshot;
            break;
          }
        } catch {
          // Ignore malformed row
        }
      }
    }

    const merged = mergeSnapshotsForPush(snapshot, existingSnapshot);
    const body = {
      name: merged.name,
      role: merged.grade,
      message: JSON.stringify(merged),
      topic_slug: '__student_progress__',
      likes: 0,
    };

    if (existingId) {
      await fetch(`${config.url}/rest/v1/guestbook_entries?id=eq.${existingId}`, {
        method: 'PATCH',
        headers: {
          apikey: config.anonKey,
          Authorization: `Bearer ${config.anonKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });
      return;
    }

    await fetch(`${config.url}/rest/v1/guestbook_entries`, {
      method: 'POST',
      headers: {
        apikey: config.anonKey,
        Authorization: `Bearer ${config.anonKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
  } catch {
    // Keep local state intact
  }
}

export async function upsertCloudProgress(snapshot: ProgressSnapshot): Promise<void> {
  const config = getSupabaseConfig();
  if (!config) return;

  if (schemaAvailable !== false) {
    try {
      const remote = await fetchCloudRow(snapshot.studentKey);
      const merged = mergeSnapshotsForPush(snapshot, remote);
      const res = await fetch(
        `${config.url}/rest/v1/student_progress?on_conflict=student_key`,
        {
          method: 'POST',
          headers: {
            apikey: config.anonKey,
            Authorization: `Bearer ${config.anonKey}`,
            'Content-Type': 'application/json',
            Prefer: 'resolution=merge-duplicates,return=minimal',
          },
          body: JSON.stringify({
            student_key: merged.studentKey,
            display_name: merged.name,
            grade: merged.grade,
            pin_code: merged.pin,
            rewards: merged.rewards,
            results: merged.results,
            points: merged.points,
            lessons: merged.lessons,
            gold_medals: merged.goldMedals,
            silver_medals: merged.silverMedals,
            competition_points: merged.competitionPoints ?? 0,
            last_active_at: merged.lastActiveAt,
            updated_at: merged.updatedAt,
          }),
        },
      );
      if (res.ok) {
        schemaAvailable = true;
        return;
      }
      schemaAvailable = false;
    } catch {
      schemaAvailable = false;
    }
  }

  await upsertFallbackSnapshot(snapshot);
}

export async function hydrateLocalProgressFromCloud(
  identity: StudentIdentity | null = getStudentIdentity(),
): Promise<ProgressSnapshot | null> {
  if (!identity) return null;
  const local = getLocalProgressSnapshot(identity);
  if (!local) return null;

  const cloud =
    (await fetchCloudRow(identity.studentKey)) ??
    (await fetchFallbackRow(identity.studentKey));
  if (!cloud) {
    return local;
  }

  const cloudRewards = cloud.rewards.map((reward) => ({
    ...reward,
    studentName: identity.name,
    studentKey: identity.studentKey,
  }));
  const cloudResults = cloud.results.map((result) => ({
    ...result,
    studentName: identity.name,
    studentKey: identity.studentKey,
  }));

  const rewards = mergeActivityRewards(local.rewards, cloudRewards);
  const results = mergeStudentResults(local.results, cloudResults);
  const merged = computeProgressSnapshot(identity, rewards, results);

  const targetName = normalizeStudentName(identity.name);
  const otherRewards = readLocalActivityRewards().filter((reward) =>
    reward.studentKey
      ? reward.studentKey !== identity.studentKey
      : normalizeStudentName(reward.studentName) !== targetName,
  );
  const otherResults = readLocalStudentResults().filter((result) =>
    result.studentKey
      ? result.studentKey !== identity.studentKey
      : normalizeStudentName(result.studentName) !== targetName,
  );

  writeLocalActivityRewards(mergeActivityRewards(otherRewards, rewards));
  writeLocalStudentResults(mergeStudentResults(otherResults, results));

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(PROGRESS_SYNC_EVENT));
  }
  return merged;
}

async function findFallbackProgressRow(
  studentKey: string,
): Promise<{ id: string; message: string } | null> {
  const config = getSupabaseConfig();
  if (!config) return null;
  try {
    const res = await fetch(
      `${config.url}/rest/v1/guestbook_entries?select=id,message&topic_slug=eq.__student_progress__&order=created_at.desc&limit=500`,
      {
        headers: {
          apikey: config.anonKey,
          Authorization: `Bearer ${config.anonKey}`,
        },
      },
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<{ id: string | number; message: string }>;
    for (const row of rows) {
      try {
        const parsed = JSON.parse(row.message) as { studentKey?: string };
        if (parsed.studentKey === studentKey) {
          return { id: String(row.id), message: row.message };
        }
      } catch {
        // Ignore malformed fallback row
      }
    }
  } catch {
    // Offline
  }
  return null;
}

export async function updateCloudStudentName(
  studentKey: string,
  name: string,
): Promise<boolean> {
  const cleanName = name.trim().replace(/\s+/g, ' ');
  if (!cleanName) return false;

  const identity = getStudentIdentity();
  if (identity?.studentKey === studentKey) {
    saveStudentIdentity({ name: cleanName }, { syncCloud: false });
  }

  const config = getSupabaseConfig();
  if (!config) return identity?.studentKey === studentKey;

  let updated = false;
  if (schemaAvailable !== false) {
    try {
      const res = await fetch(
        `${config.url}/rest/v1/student_progress?student_key=eq.${encodeURIComponent(studentKey)}`,
        {
          method: 'PATCH',
          headers: {
            apikey: config.anonKey,
            Authorization: `Bearer ${config.anonKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            display_name: cleanName,
            updated_at: new Date().toISOString(),
          }),
        },
      );
      if (res.ok) {
        schemaAvailable = true;
        updated = true;
      } else {
        schemaAvailable = false;
      }
    } catch {
      schemaAvailable = false;
    }
  }

  const fallback = await findFallbackProgressRow(studentKey);
  if (fallback) {
    try {
      const parsed = JSON.parse(fallback.message) as ProgressSnapshot;
      const next: ProgressSnapshot = {
        ...parsed,
        name: cleanName,
        updatedAt: new Date().toISOString(),
      };
      const res = await fetch(
        `${config.url}/rest/v1/guestbook_entries?id=eq.${encodeURIComponent(fallback.id)}`,
        {
          method: 'PATCH',
          headers: {
            apikey: config.anonKey,
            Authorization: `Bearer ${config.anonKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ name: cleanName, message: JSON.stringify(next) }),
        },
      );
      if (res.ok) updated = true;
    } catch {
      // Keep local update intact
    }
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(PROGRESS_SYNC_EVENT));
  }
  return updated;
}

export async function deleteCloudProgressSnapshot(studentKey: string): Promise<boolean> {
  const config = getSupabaseConfig();
  const identity = getStudentIdentity();
  const snapshots = await fetchCloudProgressSnapshots().catch(() => []);
  const match =
    snapshots.find((row) => row.studentKey === studentKey) ??
    getLocalProgressSnapshots().find((row) => row.studentKey === studentKey);
  const targetNames = new Set(
    [match?.name, identity?.studentKey === studentKey ? identity.name : '']
      .filter((value): value is string => Boolean(value))
      .map((value) => normalizeStudentName(value)),
  );
  const belongsToDeletedStudent = (record: {
    studentKey?: string;
    studentName: string;
  }) =>
    record.studentKey
      ? record.studentKey === studentKey
      : targetNames.has(normalizeStudentName(record.studentName));

  let deleted = false;

  if (config) {
    if (schemaAvailable !== false) {
      try {
        const res = await fetch(
          `${config.url}/rest/v1/student_progress?student_key=eq.${encodeURIComponent(studentKey)}`,
          {
            method: 'DELETE',
            headers: {
              apikey: config.anonKey,
              Authorization: `Bearer ${config.anonKey}`,
            },
          },
        );
        if (res.ok) {
          schemaAvailable = true;
          deleted = true;
        } else {
          schemaAvailable = false;
        }
      } catch {
        schemaAvailable = false;
      }
    }

    const fallback = await findFallbackProgressRow(studentKey);
    if (fallback) {
      try {
        const res = await fetch(
          `${config.url}/rest/v1/guestbook_entries?id=eq.${encodeURIComponent(fallback.id)}`,
          {
            method: 'DELETE',
            headers: {
              apikey: config.anonKey,
              Authorization: `Bearer ${config.anonKey}`,
            },
          },
        );
        if (res.ok) deleted = true;
      } catch {
        // Keep local cleanup
      }
    }

    try {
      const resultsRes = await fetch(
        `${config.url}/rest/v1/guestbook_entries?select=id,name,message&topic_slug=eq.__student_result__&limit=500`,
        {
          headers: {
            apikey: config.anonKey,
            Authorization: `Bearer ${config.anonKey}`,
          },
        },
      );
      if (resultsRes.ok) {
        const rows = (await resultsRes.json()) as Array<{
          id: string | number;
          name: string;
          message: string;
        }>;
        const matchingIds: string[] = [];
        for (const row of rows) {
          let record: { studentKey?: string; studentName: string } = {
            studentName: row.name,
          };
          try {
            const parsed = JSON.parse(row.message) as {
              studentKey?: string;
              studentName?: string;
            };
            record = {
              studentKey: parsed.studentKey,
              studentName: parsed.studentName || row.name,
            };
          } catch {
            // Fall back to row.name
          }
          if (belongsToDeletedStudent(record)) {
            matchingIds.push(String(row.id));
          }
        }
        if (matchingIds.length > 0) {
          await fetch(
            `${config.url}/rest/v1/guestbook_entries?id=in.(${matchingIds.map((id) => encodeURIComponent(id)).join(',')})`,
            {
              method: 'DELETE',
              headers: {
                apikey: config.anonKey,
                Authorization: `Bearer ${config.anonKey}`,
              },
            },
          );
        }
      }
    } catch {
      // Keep local cleanup
    }
  }

  if (identity?.studentKey === studentKey) {
    clearStudentIdentity();
  }

  writeLocalActivityRewards(
    readLocalActivityRewards().filter((reward) => !belongsToDeletedStudent(reward)),
  );
  writeLocalStudentResults(
    readLocalStudentResults().filter(
      (result) => result.studentKey !== studentKey && !belongsToDeletedStudent(result),
    ),
  );

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(PROGRESS_SYNC_EVENT));
  }

  return deleted || !config;
}
