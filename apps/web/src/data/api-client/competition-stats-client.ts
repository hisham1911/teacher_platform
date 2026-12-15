/**
 * Competition ranking, best-score deduplication, attempt counting,
 * and per-student competition stats for English Spark.
 */
import {
  computeCompetitionPointsBySlug,
  type CompetitionKind,
} from '../../features/progress/spark-points';
import type { ActivityRewardRecord } from './activity-rewards-client';
import {
  getSupabaseConfig,
  studentResultsClient,
  type StudentQuizResultRecord,
} from './guestbook-client';
import {
  getStudentIdentity,
  normalizeStudentName,
  type StudentIdentity,
} from './student-identity-client';
import {
  fetchCloudProgressSnapshots,
  filterResultsForIdentity,
  filterRewardsForIdentity,
  getLocalProgressSnapshot,
  getLocalProgressSnapshots,
  type ProgressSnapshot,
} from './student-progress-client';

export type CompetitionCategory = 'million' | 'speed' | 'placement' | 'competition';

export interface CompetitionChallengeDefinition {
  category: CompetitionCategory;
  slug: CompetitionKind;
  titleAr: string;
  titleEn: string;
  path: string;
  tone: 'amber' | 'rose' | 'indigo' | 'emerald';
}

export const COMPETITION_CHALLENGES: readonly CompetitionChallengeDefinition[] = [
  {
    category: 'million',
    slug: 'million',
    titleAr: 'تحدي Spark',
    titleEn: 'Spark Challenge',
    path: '/challenge',
    tone: 'amber',
  },
  {
    category: 'speed',
    slug: 'speed',
    titleAr: 'تحدي السرعة 60 ثانية',
    titleEn: '60-Second Speed Quiz',
    path: '/competitions/speed',
    tone: 'rose',
  },
  {
    category: 'placement',
    slug: 'placement',
    titleAr: 'اختبار تحديد المستوى والتشخيص',
    titleEn: 'Placement & Diagnostic Test',
    path: '/competitions/placement',
    tone: 'indigo',
  },
  {
    category: 'competition',
    slug: 'national-journey',
    titleAr: 'مبادرة في القلب وطن وقيادة',
    titleEn: 'National Journey',
    path: '/national-journey',
    tone: 'emerald',
  },
] as const;

export interface RankedCompetitionEntry extends StudentQuizResultRecord {
  rank: number;
  attemptsCount: number;
  ownerKey: string;
  isCurrentStudent: boolean;
}

export interface CompetitionLeaderboardData {
  category: CompetitionCategory;
  entries: RankedCompetitionEntry[];
  totalParticipants: number;
  currentStudent: RankedCompetitionEntry | null;
}

export interface StudentChallengeStats {
  challenge: CompetitionChallengeDefinition;
  bestEntry: RankedCompetitionEntry | null;
  attemptsCount: number;
  rank: number | null;
  totalParticipants: number;
  points: number;
}

function timestampMs(value?: string): number {
  const time = value ? new Date(value).getTime() : 0;
  return Number.isFinite(time) ? time : 0;
}

export function isCurrentStudentCompetitionEntry(
  entry: Pick<StudentQuizResultRecord, 'studentKey' | 'studentName'>,
  identity: StudentIdentity | null,
): boolean {
  if (!identity) return false;
  const entryKey = entry.studentKey?.trim();
  if (entryKey && !entryKey.startsWith('local:')) {
    return entryKey === identity.studentKey;
  }
  return normalizeStudentName(entry.studentName) === normalizeStudentName(identity.name);
}

const COMPETITION_CATEGORIES = new Set<CompetitionCategory>([
  'million',
  'speed',
  'placement',
  'competition',
]);

function isCompetitionCategory(value: string): value is CompetitionCategory {
  return COMPETITION_CATEGORIES.has(value as CompetitionCategory);
}

function slugToCompetitionCategory(slug: string): CompetitionCategory | null {
  switch (slug) {
    case 'million':
      return 'million';
    case 'speed':
      return 'speed';
    case 'placement':
      return 'placement';
    case 'national-journey':
      return 'competition';
    default:
      return null;
  }
}

function challengeTitleForCategory(category: CompetitionCategory): string {
  return (
    COMPETITION_CHALLENGES.find((challenge) => challenge.category === category)?.titleAr ??
    'تحدي Spark'
  );
}

export function formatAttemptsCount(count: number): string {
  const safe = Number.isFinite(count) ? Math.max(0, Math.round(count)) : 0;
  if (safe === 0) return '0 محاولات';
  if (safe === 1) return 'محاولة واحدة';
  if (safe === 2) return 'محاولتان';
  if (safe <= 10) return `${safe} محاولات`;
  return `${safe} محاولة`;
}

/**
 * Merges competition attempts from `guestbook_entries` (`results`) and
 * `student_progress` snapshots (`results` + `rewards`), preventing both
 * missing leaderboard entries (when only `student_progress` was saved)
 * and duplicate/double-counted attempts.
 */
export function mergeCompetitionSources(
  rawResults: StudentQuizResultRecord[],
  snapshots: ProgressSnapshot[],
): StudentQuizResultRecord[] {
  const merged: StudentQuizResultRecord[] = [];
  const seenCodes = new Set<string>();
  const seenIds = new Set<string>();
  const seenSignatures = new Set<string>();
  const keysByName = new Map<string, Set<string>>();

  const recordNameKey = (name: string, key?: string) => {
    const cleanKey = key?.trim();
    if (!cleanKey || cleanKey.startsWith('local:')) return;
    const norm = normalizeStudentName(name);
    if (!norm) return;
    const set = keysByName.get(norm) ?? new Set<string>();
    set.add(cleanKey);
    keysByName.set(norm, set);
  };

  for (const snapshot of snapshots) {
    recordNameKey(snapshot.name, snapshot.studentKey);
  }
  for (const result of rawResults) {
    recordNameKey(result.studentName, result.studentKey);
  }

  const resolveOwnerId = (name: string, key?: string): string | null => {
    const cleanKey = key?.trim();
    if (cleanKey?.startsWith('local:')) return null;
    if (cleanKey) return `key:${cleanKey}`;
    const normName = normalizeStudentName(name);
    if (!normName) return null;
    const candidates = keysByName.get(normName);
    if (candidates?.size === 1) {
      return `key:${Array.from(candidates)[0]!}`;
    }
    return `name:${normName}`;
  };

  const hasResultForOwnerCategory = new Set<string>();
  const bestScoreForOwnerCategory = new Map<string, number>();

  const registerRecord = (record: StudentQuizResultRecord) => {
    const ownerId = resolveOwnerId(record.studentName, record.studentKey);
    if (!ownerId || !isCompetitionCategory(record.category)) return;

    const code = record.verificationCode?.trim();
    if (code && seenCodes.has(code)) return;
    if (record.id && seenIds.has(record.id)) return;
    const sig = `${ownerId}|${record.category}|${record.score}|${record.totalQuestions}|${record.createdAt}`;
    if (seenSignatures.has(sig)) return;

    if (code) seenCodes.add(code);
    if (record.id) seenIds.add(record.id);
    seenSignatures.add(sig);

    const ownerCategoryKey = `${ownerId}|${record.category}`;
    hasResultForOwnerCategory.add(ownerCategoryKey);
    const prevBest = bestScoreForOwnerCategory.get(ownerCategoryKey) ?? -Infinity;
    if (record.score > prevBest) {
      bestScoreForOwnerCategory.set(ownerCategoryKey, record.score);
    }

    merged.push(record);
  };

  for (const result of rawResults) {
    if (!isCompetitionCategory(result.category)) continue;
    registerRecord(result);
  }

  for (const snapshot of snapshots) {
    const cleanKey = snapshot.studentKey?.trim();
    if (!cleanKey || cleanKey.startsWith('local:')) continue;

    for (const res of snapshot.results ?? []) {
      if (!isCompetitionCategory(res.category)) continue;
      registerRecord({
        ...res,
        studentKey: res.studentKey?.trim() || cleanKey,
        studentName: res.studentName?.trim() || snapshot.name,
        studentGrade: res.studentGrade?.trim() || snapshot.grade,
      });
    }

    for (const reward of snapshot.rewards ?? []) {
      if (reward.axis !== 'competitions') continue;
      const category = slugToCompetitionCategory(reward.activitySlug);
      if (!category) continue;
      const ownerCategoryKey = `key:${cleanKey}|${category}`;
      const existingBest = bestScoreForOwnerCategory.get(ownerCategoryKey) ?? -1;
      if (hasResultForOwnerCategory.has(ownerCategoryKey) && reward.score <= existingBest) {
        continue;
      }
      registerRecord({
        id: `reward:${reward.id || `${cleanKey}:${category}`}`,
        studentName: snapshot.name || reward.studentName,
        studentKey: cleanKey,
        studentGrade: snapshot.grade,
        category,
        activityTitle: reward.activityTitle || challengeTitleForCategory(category),
        score: reward.score,
        totalQuestions: reward.total,
        percentage: reward.percentage,
        createdAt: reward.completedAt,
      });
    }
  }

  return merged;
}

export function formatCompetitionScore(
  category: CompetitionCategory,
  score: number,
  totalQuestions?: number,
): string {
  const safeScore = Number.isFinite(score) ? Math.max(0, Math.round(score)) : 0;
  if (category === 'million') {
    return safeScore === 15 ? '1,000,000' : `Lv.${safeScore}`;
  }
  if (category === 'speed') {
    return `${safeScore} pts`;
  }
  const safeTotal =
    typeof totalQuestions === 'number' && Number.isFinite(totalQuestions)
      ? Math.max(0, Math.round(totalQuestions))
      : 0;
  return `${safeScore} / ${safeTotal}`;
}

export function buildCompetitionLeaderboard(
  rawResults: StudentQuizResultRecord[],
  category: CompetitionCategory,
  identity: StudentIdentity | null = null,
): CompetitionLeaderboardData {
  const categoryResults = rawResults.filter((result) => result.category === category);

  // Map normalized student names -> distinct real studentKeys so legacy attempts
  // without a studentKey can merge safely when unambiguous.
  const keysByName = new Map<string, Set<string>>();
  const recordKey = (name: string, key?: string) => {
    const cleanKey = key?.trim();
    if (!cleanKey || cleanKey.startsWith('local:')) return;
    const norm = normalizeStudentName(name);
    if (!norm) return;
    const set = keysByName.get(norm) ?? new Set<string>();
    set.add(cleanKey);
    keysByName.set(norm, set);
  };

  if (identity) {
    recordKey(identity.name, identity.studentKey);
  }
  for (const result of categoryResults) {
    recordKey(result.studentName, result.studentKey);
  }

  const groups = new Map<string, StudentQuizResultRecord[]>();

  for (const result of categoryResults) {
    const cleanKey = result.studentKey?.trim();
    if (cleanKey?.startsWith('local:')) continue;

    const normName = normalizeStudentName(result.studentName);
    if (!cleanKey && !normName) continue;

    let ownerKey = `name:${normName}`;
    if (cleanKey) {
      ownerKey = `key:${cleanKey}`;
    } else {
      const candidates = keysByName.get(normName);
      if (candidates?.size === 1) {
        ownerKey = `key:${Array.from(candidates)[0]!}`;
      }
    }

    const existing = groups.get(ownerKey) ?? [];
    existing.push(result);
    groups.set(ownerKey, existing);
  }

  const deduped: Array<Omit<RankedCompetitionEntry, 'rank'>> = [];

  for (const [ownerKey, attempts] of groups.entries()) {
    attempts.sort(
      (a, b) =>
        b.score - a.score ||
        b.percentage - a.percentage ||
        timestampMs(b.createdAt) - timestampMs(a.createdAt),
    );
    const best = attempts[0]!;
    const resolvedStudentKey =
      best.studentKey?.trim() && !best.studentKey.startsWith('local:')
        ? best.studentKey.trim()
        : attempts.find((item) => item.studentKey?.trim() && !item.studentKey.startsWith('local:'))
            ?.studentKey?.trim();
    const attemptsCount = attempts.reduce(
      (sum, item) => sum + Math.max(1, item.attemptsCount ?? 1),
      0,
    );

    const candidate: StudentQuizResultRecord = {
      ...best,
      studentKey: resolvedStudentKey ?? best.studentKey,
      attemptsCount,
    };

    deduped.push({
      ...candidate,
      attemptsCount,
      ownerKey,
      isCurrentStudent: isCurrentStudentCompetitionEntry(candidate, identity),
    });
  }

  deduped.sort(
    (a, b) =>
      b.score - a.score ||
      b.percentage - a.percentage ||
      timestampMs(b.createdAt) - timestampMs(a.createdAt),
  );

  const entries: RankedCompetitionEntry[] = deduped.map((item, index) => ({
    ...item,
    rank: index + 1,
  }));

  const currentStudent = entries.find((entry) => entry.isCurrentStudent) ?? null;

  return {
    category,
    entries,
    totalParticipants: entries.length,
    currentStudent,
  };
}

export function buildAllCompetitionLeaderboards(
  rawResults: StudentQuizResultRecord[],
  identity: StudentIdentity | null = null,
): Record<CompetitionCategory, CompetitionLeaderboardData> {
  return {
    million: buildCompetitionLeaderboard(rawResults, 'million', identity),
    speed: buildCompetitionLeaderboard(rawResults, 'speed', identity),
    placement: buildCompetitionLeaderboard(rawResults, 'placement', identity),
    competition: buildCompetitionLeaderboard(rawResults, 'competition', identity),
  };
}

export function buildStudentChallengeStats(
  leaderboards: Record<CompetitionCategory, CompetitionLeaderboardData> | null,
  rewards: ActivityRewardRecord[],
  results: StudentQuizResultRecord[],
  identity: StudentIdentity | null,
): StudentChallengeStats[] {
  const studentRewards = identity ? filterRewardsForIdentity(rewards, identity) : [];
  const studentResults = identity ? filterResultsForIdentity(results, identity) : [];
  const pointsBySlug = computeCompetitionPointsBySlug(studentRewards, studentResults);

  return COMPETITION_CHALLENGES.map((challenge) => {
    const board = leaderboards?.[challenge.category] ?? null;
    const currentStudent = identity ? board?.currentStudent ?? null : null;
    return {
      challenge,
      bestEntry: currentStudent,
      attemptsCount: currentStudent?.attemptsCount ?? 0,
      rank: currentStudent?.rank ?? null,
      totalParticipants: board?.totalParticipants ?? 0,
      points: identity ? pointsBySlug[challenge.slug] ?? 0 : 0,
    };
  });
}

async function loadMergedCompetitionResults(
  identity: StudentIdentity | null,
): Promise<StudentQuizResultRecord[]> {
  const hasConfig = Boolean(getSupabaseConfig());
  const localCurrent = identity ? getLocalProgressSnapshot(identity) : null;
  const [allResults, cloudSnapshots] = await Promise.all([
    studentResultsClient.getAllResults({ deduplicate: false }).catch(() => []),
    hasConfig ? fetchCloudProgressSnapshots().catch(() => []) : Promise.resolve([]),
  ]);
  const snapshots = hasConfig
    ? [...cloudSnapshots, ...(localCurrent ? [localCurrent] : [])]
    : [...cloudSnapshots, ...getLocalProgressSnapshots()];
  return mergeCompetitionSources(allResults, snapshots);
}

export async function loadCompetitionLeaderboardData(
  category: CompetitionCategory,
  identity: StudentIdentity | null = getStudentIdentity(),
): Promise<CompetitionLeaderboardData> {
  const mergedResults = await loadMergedCompetitionResults(identity);
  return buildCompetitionLeaderboard(mergedResults, category, identity);
}

export async function loadAllCompetitionLeaderboards(
  identity: StudentIdentity | null = getStudentIdentity(),
): Promise<Record<CompetitionCategory, CompetitionLeaderboardData>> {
  const mergedResults = await loadMergedCompetitionResults(identity);
  return buildAllCompetitionLeaderboards(mergedResults, identity);
}
