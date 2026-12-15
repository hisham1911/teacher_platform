import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildTeacherOverview,
  computeGradeSummaries,
  groupAttemptsByGrade,
  groupStudentsByGrade,
  OTHER_GRADE_KEY,
  resolveCanonicalGrade,
  resolveGradeGroupKey,
} from './teacher-overview-client';
import {
  deleteCloudProgressSnapshot,
  type ProgressSnapshot,
} from './student-progress-client';
import type { StudentQuizResultRecord } from './guestbook-client';
import type { CatalogTotals } from '../../features/progress/learning-progress';

const SAMPLE_TOTALS: CatalogTotals = {
  grammar: 5,
  reading: 4,
  listening: 4,
  writing: 3,
  competitions: 4,
};

describe('teacher-overview-client (buildTeacherOverview)', () => {
  it('merges snapshots and results without double-counting, computing English Spark points', () => {
    const snapshots: ProgressSnapshot[] = [
      {
        studentKey: 'ESP-1111-AAAA',
        name: 'شهد عبدالله',
        grade: 'الصف الثالث متوسط',
        pin: '1234',
        rewards: [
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
            completedAt: '2026-12-10T10:00:00.000Z',
          },
          {
            id: 'grammar__present-simple__legacy',
            studentName: 'شهد عبدالله',
            axis: 'grammar',
            activitySlug: 'present-simple',
            activityTitle: 'المضارع البسيط',
            points: 80,
            score: 3,
            total: 4,
            percentage: 75,
            medal: 'silver',
            completedAt: '2026-12-09T10:00:00.000Z',
          },
        ],
        results: [],
        points: 100,
        lessons: 1,
        goldMedals: 1,
        silverMedals: 0,
        lastActiveAt: '2026-12-10T10:00:00.000Z',
        updatedAt: '2026-12-10T10:00:00.000Z',
      },
      {
        studentKey: 'ESP-2222-BBBB',
        name: 'ليان محمد',
        grade: 'المرحلة الثانوية — أول ثانوي',
        pin: '5678',
        rewards: [],
        results: [],
        points: 0,
        lessons: 0,
        goldMedals: 0,
        silverMedals: 0,
        lastActiveAt: '2026-12-10T08:00:00.000Z',
        updatedAt: '2026-12-10T08:00:00.000Z',
      },
    ];

    const results: StudentQuizResultRecord[] = [
      {
        id: 'res-1',
        studentName: 'شهد عبدالله',
        studentKey: 'ESP-1111-AAAA',
        studentGrade: 'الصف الثالث متوسط',
        category: 'speed',
        activityTitle: 'تحدي السرعة',
        score: 10,
        totalQuestions: 15,
        percentage: 67,
        verificationCode: 'SPARK-101',
        createdAt: '2026-12-10T11:00:00.000Z',
      },
      {
        id: 'res-legacy',
        studentName: 'زائرة سابقة',
        studentGrade: 'الصف الثاني متوسط',
        category: 'placement',
        activityTitle: 'تحديد المستوى',
        score: 8,
        totalQuestions: 10,
        percentage: 80,
        verificationCode: 'SPARK-202',
        createdAt: '2026-12-10T09:00:00.000Z',
      },
    ];

    const overview = buildTeacherOverview(snapshots, results, SAMPLE_TOTALS);

    expect(overview.stats.studentsCount).toBe(2);
    // 100 (grammar) + min(120, 10*5)=50 (speed) = 150
    const shahd = overview.students.find((s) => s.studentKey === 'ESP-1111-AAAA');
    expect(shahd).toBeDefined();
    expect(shahd?.points).toBe(150);
    expect(shahd?.activitiesCompleted).toBe(2);
    expect(shahd?.goldMedals).toBe(1);
    expect(shahd?.silverMedals).toBe(0);
    expect(shahd?.attempts).toHaveLength(2);
    expect(shahd?.axisProgress.find((a) => a.axis === 'grammar')?.completed).toBe(1);

    // 0-activity student still appears in dashboard table
    const layan = overview.students.find((s) => s.studentKey === 'ESP-2222-BBBB');
    expect(layan).toBeDefined();
    expect(layan?.points).toBe(0);

    // Legacy unmatched result remains visible in general log
    expect(overview.attempts.some((a) => a.studentName === 'زائرة سابقة')).toBe(true);
    expect(overview.stats.totalPoints).toBe(150);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('deletes matching __student_result__ rows in Supabase when deleting a student snapshot', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'anon-key');

    const calls: Array<{ url: string; method: string }> = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = (init?.method ?? 'GET').toUpperCase();
        calls.push({ url, method });

        if (method === 'GET' && url.includes('topic_slug=eq.__student_result__')) {
          return new Response(
            JSON.stringify([
              {
                id: 11,
                name: 'ريم فهد',
                message: JSON.stringify({
                  studentKey: 'ESP-DDCL-XT55',
                  studentName: 'ريم فهد',
                }),
              },
              {
                id: 12,
                name: 'ريم فهد',
                message: JSON.stringify({
                  studentName: 'ريم فهد',
                }),
              },
              {
                id: 13,
                name: 'طالبة أخرى',
                message: JSON.stringify({
                  studentKey: 'ESP-OTHER-9999',
                  studentName: 'طالبة أخرى',
                }),
              },
            ]),
            { status: 200 },
          );
        }
        return new Response('[]', { status: 200 });
      }),
    );

    const ok = await deleteCloudProgressSnapshot('ESP-DDCL-XT55');
    expect(ok).toBe(true);

    const deleteCalls = calls.filter((c) => c.method === 'DELETE');
    expect(
      deleteCalls.some((c) => c.url.includes('student_progress?student_key=eq.ESP-DDCL-XT55')),
    ).toBe(true);
    // Row 11 matches studentKey; Row 13 belongs to another student
    const resultsDelete = deleteCalls.find((c) => c.url.includes('id=in.'));
    expect(resultsDelete).toBeDefined();
    expect(resultsDelete?.url).toContain('11');
    expect(resultsDelete?.url).not.toContain('13');
  });

  it('resolves canonical grades including competition suffixes and short Arabic variants', () => {
    expect(resolveCanonicalGrade('الصف الأول متوسط')).toBe('الصف الأول متوسط');
    expect(resolveCanonicalGrade('المرحلة الثانوية — ثالث ثانوي')).toBe(
      'المرحلة الثانوية — ثالث ثانوي',
    );
    expect(
      resolveCanonicalGrade('المرحلة الثانوية — أول ثانوي • 32,000 ⭐ (انسحاب ذكي)'),
    ).toBe('المرحلة الثانوية — أول ثانوي');
    expect(
      resolveCanonicalGrade('الصف الأول متوسط • صاروخ الإنجليزية (150 نقطة)'),
    ).toBe('الصف الأول متوسط');
    expect(resolveCanonicalGrade('اول ثانوي')).toBe('المرحلة الثانوية — أول ثانوي');
    expect(resolveCanonicalGrade('ثاني متوسط')).toBe('الصف الثاني متوسط');
    expect(resolveCanonicalGrade('الصف الثالث المتوسط')).toBe('الصف الثالث متوسط');
    expect(resolveCanonicalGrade('ولي أمر')).toBeNull();
    expect(resolveCanonicalGrade('')).toBeNull();
    expect(resolveCanonicalGrade('عام')).toBeNull();
    expect(resolveGradeGroupKey('ولي أمر')).toBe(OTHER_GRADE_KEY);
  });

  it('normalizes suffixed competition grades inside buildTeacherOverview and groups/summarizes by canonical school order', () => {
    const snapshots: ProgressSnapshot[] = [
      {
        studentKey: 'ESP-SEC-1',
        name: 'ليان الحربي',
        grade: 'المرحلة الثانوية — أول ثانوي',
        pin: '1111',
        rewards: [
          {
            id: 'r-sec-1',
            studentName: 'ليان الحربي',
            studentKey: 'ESP-SEC-1',
            axis: 'grammar',
            activitySlug: 'conditionals',
            activityTitle: 'الجمل الشرطية',
            points: 100,
            score: 5,
            total: 5,
            percentage: 100,
            medal: 'gold',
            completedAt: '2026-12-10T12:00:00.000Z',
          },
        ],
        results: [],
        points: 100,
        lessons: 1,
        goldMedals: 1,
        silverMedals: 0,
        lastActiveAt: '2026-12-10T12:00:00.000Z',
        updatedAt: '2026-12-10T12:00:00.000Z',
      },
      {
        studentKey: 'ESP-MID-1',
        name: 'سارة القحطاني',
        grade: 'الصف الأول متوسط',
        pin: '2222',
        rewards: [],
        results: [],
        points: 0,
        lessons: 0,
        goldMedals: 0,
        silverMedals: 0,
        lastActiveAt: '2026-12-10T09:00:00.000Z',
        updatedAt: '2026-12-10T09:00:00.000Z',
      },
    ];

    const results: StudentQuizResultRecord[] = [
      {
        id: 'res-speed-1',
        studentName: 'سارة القحطاني',
        studentKey: 'ESP-MID-1',
        studentGrade: 'الصف الأول متوسط • صاروخ الإنجليزية (150 نقطة)',
        category: 'speed',
        activityTitle: 'تحدي السرعة',
        score: 12,
        totalQuestions: 15,
        percentage: 80,
        createdAt: '2026-12-10T11:00:00.000Z',
      },
      {
        id: 'res-legacy-million',
        studentName: 'زائرة سابقة',
        studentGrade: 'المرحلة الثانوية — أول ثانوي • 32,000 ⭐ (انسحاب ذكي)',
        category: 'million',
        activityTitle: 'تحدي Spark',
        score: 10,
        totalQuestions: 15,
        percentage: 67,
        createdAt: '2026-12-10T10:00:00.000Z',
      },
    ];

    const overview = buildTeacherOverview(snapshots, results, SAMPLE_TOTALS);

    const speedAttempt = overview.attempts.find((a) => a.activityTitle === 'تحدي السرعة');
    expect(speedAttempt?.studentGrade).toBe('الصف الأول متوسط');

    const legacyAttempt = overview.attempts.find((a) => a.studentName === 'زائرة سابقة');
    expect(legacyAttempt?.studentGrade).toBe('المرحلة الثانوية — أول ثانوي');

    const studentGroups = groupStudentsByGrade(overview.students);
    expect(studentGroups.map((g) => g.gradeKey)).toEqual([
      'الصف الأول متوسط',
      'المرحلة الثانوية — أول ثانوي',
    ]);

    const attemptGroups = groupAttemptsByGrade(overview.attempts);
    expect(attemptGroups.map((g) => g.gradeKey)).toEqual([
      'الصف الأول متوسط',
      'المرحلة الثانوية — أول ثانوي',
    ]);

    const summaries = computeGradeSummaries(overview.students, overview.attempts);
    // Only 6 canonical grades since no unmatched OTHER_GRADE_KEY records exist
    expect(summaries).toHaveLength(6);
    const firstMiddle = summaries.find((s) => s.gradeKey === 'الصف الأول متوسط');
    const firstSecondary = summaries.find(
      (s) => s.gradeKey === 'المرحلة الثانوية — أول ثانوي',
    );
    expect(firstMiddle).toMatchObject({
      studentsCount: 1,
      attemptsCount: 1,
      averageMastery: 80,
      totalPoints: 60,
    });
    expect(firstSecondary).toMatchObject({
      studentsCount: 1,
      attemptsCount: 2,
      averageMastery: 84,
      totalPoints: 100,
    });

    // Adding an unmatched record appends OTHER_GRADE_KEY
    const withOther = computeGradeSummaries(overview.students, [
      ...overview.attempts,
      {
        id: 'res-other',
        studentKey: '',
        studentName: 'ولي أمر',
        studentGrade: 'ولي أمر',
        category: 'placement',
        activityTitle: 'تحديد المستوى',
        score: 7,
        total: 10,
        percentage: 70,
        createdAt: '2026-12-10T08:00:00.000Z',
        source: 'result',
      },
    ]);
    expect(withOther).toHaveLength(7);
    expect(withOther[6]?.gradeKey).toBe(OTHER_GRADE_KEY);
    expect(withOther[6]?.attemptsCount).toBe(1);
  });
});
