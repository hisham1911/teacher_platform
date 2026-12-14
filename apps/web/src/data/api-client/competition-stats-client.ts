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
  studentResultsClient,
  type StudentQuizResultRecord,
} from './guestbook-client';
import {
  getStudentIdentity,
  normalizeStudentName,
  type StudentIdentity,
} from './student-identity-client';
import {
  filterResultsForIdentity,
  filterRewardsForIdentity,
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

export function formatAttemptsCount(count: number): string {
  const safe = Number.isFinite(count) ? Math.max(0, Math.round(count)) : 0;
  if (safe === 0) return '0 محاولات';
  if (safe === 1) return 'محاولة واحدة';
  if (safe === 2) return 'محاولتان';
  if (safe <= 10) return `${safe} محاولات`;
  return `${safe} محاولة`;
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

export async function loadCompetitionLeaderboardData(
  category: CompetitionCategory,
  identity: StudentIdentity | null = getStudentIdentity(),
): Promise<CompetitionLeaderboardData> {
  const allResults = await studentResultsClient.getAllResults({ deduplicate: false });
  return buildCompetitionLeaderboard(allResults, category, identity);
}

export async function loadAllCompetitionLeaderboards(
  identity: StudentIdentity | null = getStudentIdentity(),
): Promise<Record<CompetitionCategory, CompetitionLeaderboardData>> {
  const allResults = await studentResultsClient.getAllResults({ deduplicate: false });
  return buildAllCompetitionLeaderboards(allResults, identity);
}
