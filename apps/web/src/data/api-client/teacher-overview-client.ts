/**
 * Unified student progress & results source for the English Spark Teacher Dashboard.
 * Merges cloud progress snapshots (`student_progress`) with quiz results
 * (`studentResultsClient`), preventing duplicate counts while preserving legacy scores.
 */
import {
  computeAxisProgress,
  computeOverallProgress,
  getEnglishSparkCatalogTotals,
  type AxisProgress,
  type CatalogTotals,
} from '../../features/progress/learning-progress';
import {
  computeMedal,
  computePointsBreakdown,
} from '../../features/progress/spark-points';
import type { ActivityRewardRecord } from './activity-rewards-client';
import {
  getSupabaseConfig,
  studentResultsClient,
  type StudentQuizResultRecord,
} from './guestbook-client';
import {
  DEFAULT_STUDENT_GRADE,
  STUDENT_GRADE_OPTIONS,
  normalizeStudentName,
} from './student-identity-client';
import {
  fetchCloudProgressSnapshots,
  getLocalProgressSnapshots,
  mergeActivityRewards,
  mergeStudentResults,
  readLocalActivityRewards,
  readLocalStudentResults,
  writeLocalActivityRewards,
  writeLocalStudentResults,
  type ProgressSnapshot,
} from './student-progress-client';

export type TeacherAttemptCategory = StudentQuizResultRecord['category'];
export type TeacherAttemptSource = 'result' | 'reward';

export interface TeacherOverviewAttempt {
  id: string;
  studentKey: string;
  studentName: string;
  studentGrade: string;
  category: TeacherAttemptCategory;
  activityTitle: string;
  score: number;
  total: number;
  percentage: number;
  createdAt: string;
  source: TeacherAttemptSource;
}

export interface TeacherOverviewStudent {
  studentKey: string;
  name: string;
  grade: string;
  points: number;
  activitiesCompleted: number;
  goldMedals: number;
  silverMedals: number;
  bronzeMedals: number;
  lastActiveAt: string;
  axisProgress: AxisProgress[];
  attempts: TeacherOverviewAttempt[];
}

export interface TeacherOverviewStats {
  studentsCount: number;
  attemptsCount: number;
  averageMastery: number;
  totalPoints: number;
}

export interface TeacherOverview {
  students: TeacherOverviewStudent[];
  attempts: TeacherOverviewAttempt[];
  stats: TeacherOverviewStats;
}

export type CanonicalStudentGrade = (typeof STUDENT_GRADE_OPTIONS)[number];
export const OTHER_GRADE_KEY = '__other__' as const;
export type GradeGroupKey = CanonicalStudentGrade | typeof OTHER_GRADE_KEY;
export type GradeStage = 'middle' | 'secondary' | 'other';

export interface GradeMetadata {
  key: GradeGroupKey;
  label: string;
  shortLabel: string;
  stage: GradeStage;
  stageLabel: string;
  fileSlug: string;
}

export const CANONICAL_GRADE_METADATA: readonly GradeMetadata[] = [
  {
    key: 'الصف الأول متوسط',
    label: 'الصف الأول متوسط',
    shortLabel: 'أول متوسط',
    stage: 'middle',
    stageLabel: 'المرحلة المتوسطة',
    fileSlug: 'grade-1-middle',
  },
  {
    key: 'الصف الثاني متوسط',
    label: 'الصف الثاني متوسط',
    shortLabel: 'ثاني متوسط',
    stage: 'middle',
    stageLabel: 'المرحلة المتوسطة',
    fileSlug: 'grade-2-middle',
  },
  {
    key: 'الصف الثالث متوسط',
    label: 'الصف الثالث متوسط',
    shortLabel: 'ثالث متوسط',
    stage: 'middle',
    stageLabel: 'المرحلة المتوسطة',
    fileSlug: 'grade-3-middle',
  },
  {
    key: 'المرحلة الثانوية — أول ثانوي',
    label: 'المرحلة الثانوية — أول ثانوي',
    shortLabel: 'أول ثانوي',
    stage: 'secondary',
    stageLabel: 'المرحلة الثانوية',
    fileSlug: 'grade-1-secondary',
  },
  {
    key: 'المرحلة الثانوية — ثاني ثانوي',
    label: 'المرحلة الثانوية — ثاني ثانوي',
    shortLabel: 'ثاني ثانوي',
    stage: 'secondary',
    stageLabel: 'المرحلة الثانوية',
    fileSlug: 'grade-2-secondary',
  },
  {
    key: 'المرحلة الثانوية — ثالث ثانوي',
    label: 'المرحلة الثانوية — ثالث ثانوي',
    shortLabel: 'ثالث ثانوي',
    stage: 'secondary',
    stageLabel: 'المرحلة الثانوية',
    fileSlug: 'grade-3-secondary',
  },
];

export const OTHER_GRADE_METADATA: GradeMetadata = {
  key: OTHER_GRADE_KEY,
  label: 'صفوف أخرى / غير محددة',
  shortLabel: 'أخرى',
  stage: 'other',
  stageLabel: 'أخرى',
  fileSlug: 'other',
};

const GRADE_METADATA_BY_KEY = new Map<GradeGroupKey, GradeMetadata>([
  ...CANONICAL_GRADE_METADATA.map((meta) => [meta.key, meta] as const),
  [OTHER_GRADE_KEY, OTHER_GRADE_METADATA],
]);

const NORMALIZED_GRADE_LOOKUP = new Map<string, CanonicalStudentGrade>(
  STUDENT_GRADE_OPTIONS.map((grade) => [normalizeStudentName(grade), grade]),
);

export function getGradeMetadata(key: GradeGroupKey): GradeMetadata {
  return GRADE_METADATA_BY_KEY.get(key) ?? OTHER_GRADE_METADATA;
}

/**
 * Resolves any stored grade string (including competition suffixes like "الصف الأول متوسط • ...")
 * to one of the 6 canonical preparatory/secondary classes, or null if non-class/unknown.
 */
export function resolveCanonicalGrade(raw?: string): CanonicalStudentGrade | null {
  if (!raw) return null;
  const base = raw.split(/[•·|]/)[0]?.trim();
  if (!base) return null;

  const normalized = normalizeStudentName(base);
  const exact = NORMALIZED_GRADE_LOOKUP.get(normalized);
  if (exact) return exact;

  const isMiddle = normalized.includes('متوسط');
  const isSecondary =
    normalized.includes('ثانوي') || normalized.includes('الثانويه');
  if (!isMiddle && !isSecondary) return null;

  const hasFirst = /(?:^|\s)(?:الاول|اول|1)(?:\s|$)/.test(normalized);
  const hasSecond = /(?:^|\s)(?:الثاني|ثاني|2)(?:\s|$)/.test(normalized);
  const hasThird = /(?:^|\s)(?:الثالث|ثالث|3)(?:\s|$)/.test(normalized);

  if (isMiddle) {
    if (hasFirst) return 'الصف الأول متوسط';
    if (hasSecond) return 'الصف الثاني متوسط';
    if (hasThird) return 'الصف الثالث متوسط';
  }
  if (isSecondary) {
    if (hasFirst) return 'المرحلة الثانوية — أول ثانوي';
    if (hasSecond) return 'المرحلة الثانوية — ثاني ثانوي';
    if (hasThird) return 'المرحلة الثانوية — ثالث ثانوي';
  }

  return null;
}

export function resolveGradeGroupKey(raw?: string): GradeGroupKey {
  return resolveCanonicalGrade(raw) ?? OTHER_GRADE_KEY;
}

export interface TeacherGradeSummary {
  gradeKey: GradeGroupKey;
  label: string;
  shortLabel: string;
  stage: GradeStage;
  stageLabel: string;
  fileSlug: string;
  studentsCount: number;
  attemptsCount: number;
  averageMastery: number;
  totalPoints: number;
}

export interface GradeGroup<T> {
  gradeKey: GradeGroupKey;
  meta: GradeMetadata;
  items: T[];
}

export function computeOverviewStats(
  students: TeacherOverviewStudent[],
  attempts: TeacherOverviewAttempt[],
): TeacherOverviewStats {
  const registeredStudents = students.filter(
    (student) => !student.studentKey.startsWith('local:'),
  );
  const totalPoints = registeredStudents.reduce(
    (sum, student) => sum + student.points,
    0,
  );
  const averageMastery =
    attempts.length === 0
      ? 0
      : Math.round(
          attempts.reduce((sum, attempt) => sum + attempt.percentage, 0) /
            attempts.length,
        );

  return {
    studentsCount: registeredStudents.length,
    attemptsCount: attempts.length,
    averageMastery,
    totalPoints,
  };
}

function groupByGradeKey<T>(
  items: T[],
  getGrade: (item: T) => string | undefined,
): GradeGroup<T>[] {
  const buckets = new Map<GradeGroupKey, T[]>();
  for (const item of items) {
    const key = resolveGradeGroupKey(getGrade(item));
    const list = buckets.get(key);
    if (list) {
      list.push(item);
    } else {
      buckets.set(key, [item]);
    }
  }

  const orderedKeys: GradeGroupKey[] = [
    ...CANONICAL_GRADE_METADATA.map((meta) => meta.key),
    OTHER_GRADE_KEY,
  ];

  const groups: GradeGroup<T>[] = [];
  for (const gradeKey of orderedKeys) {
    const groupItems = buckets.get(gradeKey);
    if (!groupItems || groupItems.length === 0) continue;
    groups.push({
      gradeKey,
      meta: getGradeMetadata(gradeKey),
      items: groupItems,
    });
  }
  return groups;
}

export function groupStudentsByGrade(
  students: TeacherOverviewStudent[],
): GradeGroup<TeacherOverviewStudent>[] {
  return groupByGradeKey(students, (student) => student.grade);
}

export function groupAttemptsByGrade(
  attempts: TeacherOverviewAttempt[],
): GradeGroup<TeacherOverviewAttempt>[] {
  return groupByGradeKey(attempts, (attempt) => attempt.studentGrade);
}

export function computeGradeSummaries(
  students: TeacherOverviewStudent[],
  attempts: TeacherOverviewAttempt[],
): TeacherGradeSummary[] {
  const registeredStudents = students.filter(
    (student) => !student.studentKey.startsWith('local:'),
  );
  const studentsByGrade = new Map<GradeGroupKey, TeacherOverviewStudent[]>();
  for (const student of registeredStudents) {
    const key = resolveGradeGroupKey(student.grade);
    const list = studentsByGrade.get(key);
    if (list) {
      list.push(student);
    } else {
      studentsByGrade.set(key, [student]);
    }
  }

  const attemptsByGrade = new Map<GradeGroupKey, TeacherOverviewAttempt[]>();
  for (const attempt of attempts) {
    const key = resolveGradeGroupKey(attempt.studentGrade);
    const list = attemptsByGrade.get(key);
    if (list) {
      list.push(attempt);
    } else {
      attemptsByGrade.set(key, [attempt]);
    }
  }

  const toSummary = (meta: GradeMetadata): TeacherGradeSummary => {
    const gradeStudents = studentsByGrade.get(meta.key) ?? [];
    const gradeAttempts = attemptsByGrade.get(meta.key) ?? [];
    const stats = computeOverviewStats(gradeStudents, gradeAttempts);
    return {
      gradeKey: meta.key,
      label: meta.label,
      shortLabel: meta.shortLabel,
      stage: meta.stage,
      stageLabel: meta.stageLabel,
      fileSlug: meta.fileSlug,
      studentsCount: stats.studentsCount,
      attemptsCount: stats.attemptsCount,
      averageMastery: stats.averageMastery,
      totalPoints: stats.totalPoints,
    };
  };

  const summaries = CANONICAL_GRADE_METADATA.map(toSummary);
  const hasOther =
    (studentsByGrade.get(OTHER_GRADE_KEY)?.length ?? 0) > 0 ||
    (attemptsByGrade.get(OTHER_GRADE_KEY)?.length ?? 0) > 0;
  if (hasOther) {
    summaries.push(toSummary(OTHER_GRADE_METADATA));
  }
  return summaries;
}

function timestamp(value?: string): number {
  const time = value ? new Date(value).getTime() : 0;
  return Number.isFinite(time) ? time : 0;
}

function later(a: string | undefined, b: string | undefined): string {
  return timestamp(a) >= timestamp(b) ? (a ?? '') : (b ?? '');
}

function clampPercentage(value: number | undefined): number {
  return Math.min(100, Math.max(0, Math.round(value || 0)));
}

function rewardCategory(reward: ActivityRewardRecord): TeacherAttemptCategory {
  if (reward.axis === 'competitions') {
    if (reward.activitySlug === 'million') return 'million';
    if (reward.activitySlug === 'speed') return 'speed';
    if (reward.activitySlug === 'placement') return 'placement';
    return 'competition';
  }
  return reward.axis;
}

function resultToAttempt(
  result: StudentQuizResultRecord,
  studentKey: string,
  studentGrade: string,
  preferFallbackGrade = false,
): TeacherOverviewAttempt {
  const resolvedGrade = preferFallbackGrade
    ? (resolveCanonicalGrade(studentGrade) ??
      resolveCanonicalGrade(result.studentGrade) ??
      (result.studentGrade || studentGrade))
    : (resolveCanonicalGrade(result.studentGrade) ??
      (result.studentGrade || studentGrade));
  return {
    id: `result:${result.id}`,
    studentKey,
    studentName: result.studentName,
    studentGrade: resolvedGrade,
    category: result.category,
    activityTitle: result.activityTitle,
    score: Number(result.score ?? 0),
    total: Number(result.totalQuestions ?? 0),
    percentage: clampPercentage(result.percentage),
    createdAt: result.createdAt,
    source: 'result',
  };
}

function rewardToAttempt(
  reward: ActivityRewardRecord,
  studentKey: string,
  studentName: string,
  studentGrade: string,
): TeacherOverviewAttempt {
  return {
    id: `reward:${reward.id}`,
    studentKey,
    studentName: studentName || reward.studentName,
    studentGrade,
    category: rewardCategory(reward),
    activityTitle: reward.activityTitle,
    score: Number(reward.score ?? 0),
    total: Number(reward.total ?? 0),
    percentage: clampPercentage(reward.percentage),
    createdAt: reward.completedAt,
    source: 'reward',
  };
}

function isBetterAttempt(
  candidate: TeacherOverviewAttempt,
  current: TeacherOverviewAttempt,
): boolean {
  if (candidate.score !== current.score) return candidate.score > current.score;
  if (candidate.percentage !== current.percentage) {
    return candidate.percentage > current.percentage;
  }
  return timestamp(candidate.createdAt) > timestamp(current.createdAt);
}

function dedupeRewardsByActivity(
  rewards: ActivityRewardRecord[],
): ActivityRewardRecord[] {
  const map = new Map<string, ActivityRewardRecord>();
  for (const reward of rewards) {
    const key = `${reward.axis}:${reward.activitySlug}`;
    const existing = map.get(key);
    if (!existing) {
      map.set(key, reward);
      continue;
    }
    const candidateBetter = isBetterAttempt(
      rewardToAttempt(reward, '', reward.studentName, ''),
      rewardToAttempt(existing, '', existing.studentName, ''),
    );
    const preferred = candidateBetter ? reward : existing;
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
      completedAt: later(existing.completedAt, reward.completedAt),
    });
  }
  return Array.from(map.values());
}

interface StudentBucket {
  studentKey: string;
  name: string;
  grade: string;
  rewards: ActivityRewardRecord[];
  results: StudentQuizResultRecord[];
  lastActiveAt: string;
}

function mergeSnapshotRows(rows: ProgressSnapshot[]): ProgressSnapshot[] {
  const map = new Map<string, ProgressSnapshot>();
  for (const row of rows) {
    const existing = map.get(row.studentKey);
    if (!existing) {
      map.set(row.studentKey, row);
      continue;
    }
    const newer =
      timestamp(row.updatedAt) > timestamp(existing.updatedAt) ? row : existing;
    map.set(row.studentKey, {
      ...existing,
      ...newer,
      studentKey: row.studentKey,
      name: newer.name || existing.name,
      grade: newer.grade || existing.grade,
      rewards: mergeActivityRewards(existing.rewards, row.rewards),
      results: mergeStudentResults(existing.results, row.results),
      lastActiveAt: later(existing.lastActiveAt, row.lastActiveAt),
      updatedAt: later(existing.updatedAt, row.updatedAt),
    });
  }
  return Array.from(map.values());
}

/**
 * Pure aggregation builder for the Teacher Dashboard (network-free & testable).
 */
export function buildTeacherOverview(
  snapshots: ProgressSnapshot[],
  results: StudentQuizResultRecord[],
  catalogTotals: CatalogTotals = getEnglishSparkCatalogTotals(),
): TeacherOverview {
  const mergedSnapshots = mergeSnapshotRows(snapshots);
  const keysByName = new Map<string, Set<string>>();

  for (const snapshot of mergedSnapshots) {
    if (!snapshot.studentKey || snapshot.studentKey.startsWith('local:')) continue;
    const normalized = normalizeStudentName(snapshot.name);
    const keys = keysByName.get(normalized) ?? new Set<string>();
    keys.add(snapshot.studentKey);
    keysByName.set(normalized, keys);
  }

  const resolveKey = (name: string, studentKey?: string): string | null => {
    const cleanKey = studentKey?.trim();
    if (cleanKey && !cleanKey.startsWith('local:')) return cleanKey;
    const candidates = keysByName.get(normalizeStudentName(name));
    if (candidates?.size === 1) return Array.from(candidates)[0]!;
    return null;
  };

  const buckets = new Map<string, StudentBucket>();
  for (const snapshot of mergedSnapshots) {
    if (!snapshot.studentKey || snapshot.studentKey.startsWith('local:')) continue;
    const existing = buckets.get(snapshot.studentKey);
    if (existing) {
      if (snapshot.grade && existing.grade === DEFAULT_STUDENT_GRADE) {
        existing.grade = snapshot.grade;
      }
      existing.rewards.push(...snapshot.rewards);
      existing.results.push(...snapshot.results);
      existing.lastActiveAt = later(existing.lastActiveAt, snapshot.lastActiveAt);
      continue;
    }
    buckets.set(snapshot.studentKey, {
      studentKey: snapshot.studentKey,
      name: snapshot.name,
      grade: snapshot.grade || DEFAULT_STUDENT_GRADE,
      rewards: [...snapshot.rewards],
      results: [...snapshot.results],
      lastActiveAt: snapshot.lastActiveAt,
    });
  }

  const legacyUnmatchedResults: StudentQuizResultRecord[] = [];
  for (const result of results) {
    const key = resolveKey(result.studentName, result.studentKey);
    const bucket = key ? buckets.get(key) : undefined;
    if (bucket) {
      bucket.results.push(result);
      bucket.lastActiveAt = later(bucket.lastActiveAt, result.createdAt);
    } else {
      legacyUnmatchedResults.push(result);
    }
  }

  const singleTrackCompetitions = new Set<TeacherAttemptCategory>([
    'million',
    'speed',
    'competition',
  ]);
  const attemptsByKey = new Map<string, TeacherOverviewAttempt>();
  const considerAttempt = (attempt: TeacherOverviewAttempt) => {
    const owner =
      attempt.studentKey || `name:${normalizeStudentName(attempt.studentName)}`;
    const dedupeKey = singleTrackCompetitions.has(attempt.category)
      ? `${owner}|${attempt.category}`
      : `${owner}|${normalizeStudentName(attempt.activityTitle)}|${attempt.category}`;
    const existing = attemptsByKey.get(dedupeKey);
    if (!existing || isBetterAttempt(attempt, existing)) {
      attemptsByKey.set(dedupeKey, attempt);
    }
  };

  for (const bucket of buckets.values()) {
    bucket.rewards = dedupeRewardsByActivity(bucket.rewards);
    bucket.results = mergeStudentResults([], bucket.results);
    for (const reward of bucket.rewards) {
      considerAttempt(
        rewardToAttempt(reward, bucket.studentKey, bucket.name, bucket.grade),
      );
    }
    for (const result of bucket.results) {
      considerAttempt(
        resultToAttempt(
          { ...result, studentName: bucket.name },
          bucket.studentKey,
          bucket.grade,
          true,
        ),
      );
    }
  }

  for (const legacy of legacyUnmatchedResults) {
    considerAttempt(
      resultToAttempt(
        legacy,
        legacy.studentKey ?? '',
        legacy.studentGrade || DEFAULT_STUDENT_GRADE,
      ),
    );
  }

  const allAttempts = Array.from(attemptsByKey.values()).sort(
    (a, b) => timestamp(b.createdAt) - timestamp(a.createdAt),
  );

  const students: TeacherOverviewStudent[] = Array.from(buckets.values()).map(
    (bucket) => {
      const studentAttempts = allAttempts.filter(
        (attempt) => attempt.studentKey === bucket.studentKey,
      );
      const breakdown = computePointsBreakdown(bucket.rewards, bucket.results);
      const axisProgress = computeAxisProgress(
        bucket.rewards,
        catalogTotals,
        bucket.results,
      );
      const overall = computeOverallProgress(axisProgress);
      const lastActiveAt = bucket.rewards
        .map((reward) => reward.completedAt)
        .concat(bucket.results.map((result) => result.createdAt))
        .reduce((latest, value) => later(latest, value), bucket.lastActiveAt);

      return {
        studentKey: bucket.studentKey,
        name: bucket.name,
        grade: bucket.grade,
        points: breakdown.total,
        activitiesCompleted: overall.completed,
        goldMedals: bucket.rewards.filter((reward) => reward.medal === 'gold').length,
        silverMedals: bucket.rewards.filter((reward) => reward.medal === 'silver')
          .length,
        bronzeMedals: bucket.rewards.filter((reward) => reward.medal === 'bronze')
          .length,
        lastActiveAt,
        axisProgress,
        attempts: studentAttempts,
      };
    },
  );

  students.sort(
    (a, b) =>
      b.points - a.points ||
      b.activitiesCompleted - a.activitiesCompleted ||
      timestamp(b.lastActiveAt) - timestamp(a.lastActiveAt),
  );

  const totalPoints = students.reduce((sum, student) => sum + student.points, 0);
  const averageMastery =
    allAttempts.length === 0
      ? 0
      : Math.round(
          allAttempts.reduce((sum, attempt) => sum + attempt.percentage, 0) /
            allAttempts.length,
        );

  return {
    students,
    attempts: allAttempts,
    stats: {
      studentsCount: students.length,
      attemptsCount: allAttempts.length,
      averageMastery,
      totalPoints,
    },
  };
}

export async function loadTeacherOverview(): Promise<TeacherOverview> {
  const hasConfig = Boolean(getSupabaseConfig());
  const [cloudSnapshots, results] = await Promise.all([
    fetchCloudProgressSnapshots().catch(() => []),
    studentResultsClient.getAllResults({ deduplicate: false }).catch(() => []),
  ]);
  return buildTeacherOverview(
    hasConfig ? cloudSnapshots : [...cloudSnapshots, ...getLocalProgressSnapshots()],
    results,
  );
}

export function renameLocalStudentRecords(
  studentKey: string,
  oldName: string,
  newName: string,
): void {
  const normalizedOld = normalizeStudentName(oldName);
  const belongs = (record: { studentKey?: string; studentName: string }) =>
    record.studentKey
      ? record.studentKey === studentKey
      : normalizeStudentName(record.studentName) === normalizedOld;

  writeLocalActivityRewards(
    readLocalActivityRewards().map((reward) =>
      belongs(reward)
        ? {
            ...reward,
            studentName: newName,
            studentKey: reward.studentKey ?? studentKey,
            id: `${reward.axis}__${reward.activitySlug}__${encodeURIComponent(
              reward.studentKey ?? studentKey,
            )}`,
          }
        : reward,
    ),
  );

  writeLocalStudentResults(
    readLocalStudentResults().map((result) =>
      belongs(result)
        ? {
            ...result,
            studentName: newName,
            studentKey: result.studentKey ?? studentKey,
          }
        : result,
    ),
  );
}
