import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { StudentsResultsPanel } from './students-results-panel';
import { computeOverviewStats, type TeacherOverview, type TeacherOverviewAttempt, type TeacherOverviewStudent } from '../../data/api-client/teacher-overview-client';

function makeStudent(
  overrides: Partial<TeacherOverviewStudent> & {
    studentKey: string;
    name: string;
    grade: string;
  },
): TeacherOverviewStudent {
  return {
    points: 0,
    activitiesCompleted: 0,
    goldMedals: 0,
    silverMedals: 0,
    bronzeMedals: 0,
    lastActiveAt: '2026-12-10T10:00:00.000Z',
    axisProgress: [
      {
        axis: 'grammar',
        labelAr: 'القواعد',
        labelEn: 'Grammar',
        path: '/grammar',
        tone: 'violet',
        completed: 0,
        total: 5,
        remaining: 5,
        percent: 0,
        isComplete: false,
      },
      {
        axis: 'reading',
        labelAr: 'القراءة',
        labelEn: 'Reading',
        path: '/reading',
        tone: 'emerald',
        completed: 0,
        total: 4,
        remaining: 4,
        percent: 0,
        isComplete: false,
      },
    ],
    attempts: [],
    ...overrides,
  };
}

function makeAttempt(
  overrides: Partial<TeacherOverviewAttempt> & {
    id: string;
    studentKey: string;
    studentName: string;
    studentGrade: string;
    activityTitle: string;
  },
): TeacherOverviewAttempt {
  return {
    category: 'grammar',
    score: 8,
    total: 10,
    percentage: 80,
    createdAt: '2026-12-10T10:00:00.000Z',
    source: 'result',
    ...overrides,
  };
}

function buildFixtureOverview(): TeacherOverview {
  const attemptM1A = makeAttempt({
    id: 'a-m1-1',
    studentKey: 'ESP-M1-01',
    studentName: 'نورة علي',
    studentGrade: 'الصف الأول متوسط',
    category: 'grammar',
    activityTitle: 'المضارع البسيط',
    score: 9,
    total: 10,
    percentage: 90,
  });
  const attemptM1B = makeAttempt({
    id: 'a-m1-2',
    studentKey: 'ESP-M1-02',
    studentName: 'ريم فهد',
    studentGrade: 'الصف الأول متوسط',
    category: 'reading',
    activityTitle: 'نص القراءة الأول',
    score: 7,
    total: 10,
    percentage: 70,
  });
  const attemptM3A = makeAttempt({
    id: 'a-m3-1',
    studentKey: 'ESP-M3-01',
    studentName: 'شهد عبدالله',
    studentGrade: 'الصف الثالث متوسط',
    category: 'listening',
    activityTitle: 'نشاط الاستماع الثالث',
    score: 10,
    total: 10,
    percentage: 100,
  });
  const attemptS1A = makeAttempt({
    id: 'a-s1-1',
    studentKey: 'ESP-S1-01',
    studentName: 'ليان الحربي',
    studentGrade: 'المرحلة الثانوية — أول ثانوي',
    category: 'grammar',
    activityTitle: 'المضارع التام',
    score: 10,
    total: 10,
    percentage: 100,
  });
  const attemptS1B = makeAttempt({
    id: 'a-s1-2',
    studentKey: 'ESP-S1-02',
    studentName: 'جود الدوسري',
    studentGrade: 'المرحلة الثانوية — أول ثانوي',
    category: 'speed',
    activityTitle: 'تحدي السرعة',
    score: 12,
    total: 15,
    percentage: 80,
  });

  // Intentionally unsorted grade order in input to verify canonical grouping
  const students: TeacherOverviewStudent[] = [
    makeStudent({
      studentKey: 'ESP-S1-01',
      name: 'ليان الحربي',
      grade: 'المرحلة الثانوية — أول ثانوي',
      points: 120,
      activitiesCompleted: 1,
      goldMedals: 1,
      attempts: [attemptS1A],
    }),
    makeStudent({
      studentKey: 'ESP-M3-01',
      name: 'شهد عبدالله',
      grade: 'الصف الثالث متوسط',
      points: 100,
      activitiesCompleted: 1,
      goldMedals: 1,
      attempts: [attemptM3A],
    }),
    makeStudent({
      studentKey: 'ESP-M1-01',
      name: 'نورة علي',
      grade: 'الصف الأول متوسط',
      points: 90,
      activitiesCompleted: 1,
      goldMedals: 1,
      attempts: [attemptM1A],
    }),
    makeStudent({
      studentKey: 'ESP-S1-02',
      name: 'جود الدوسري',
      grade: 'المرحلة الثانوية — أول ثانوي',
      points: 60,
      activitiesCompleted: 1,
      silverMedals: 1,
      attempts: [attemptS1B],
    }),
    makeStudent({
      studentKey: 'ESP-M1-02',
      name: 'ريم فهد',
      grade: 'الصف الأول متوسط',
      points: 70,
      activitiesCompleted: 1,
      silverMedals: 1,
      attempts: [attemptM1B],
    }),
  ];

  const attempts = [attemptS1A, attemptM3A, attemptM1A, attemptS1B, attemptM1B];

  return {
    students,
    attempts,
    stats: computeOverviewStats(students, attempts),
  };
}

function readBlobText(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read Blob'));
    reader.readAsText(blob);
  });
}

describe('StudentsResultsPanel — class grouping and per-class statistics', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('groups students and attempts by class in canonical school order and renders per-class statistics breakdown', () => {
    const overview = buildFixtureOverview();

    render(
      <StudentsResultsPanel
        overview={overview}
        loading={false}
        totalActivities={10}
        notify={vi.fn()}
        onRefresh={vi.fn().mockResolvedValue(undefined)}
        onRename={vi.fn().mockResolvedValue(undefined)}
        onDelete={vi.fn().mockResolvedValue(undefined)}
      />,
    );

    // Per-class statistics breakdown visible in default "جميع الفصول" view
    expect(screen.getByText('إحصائية الفصول الدراسية')).toBeInTheDocument();
    expect(screen.getByText('المرحلة المتوسطة')).toBeInTheDocument();
    expect(screen.getByText('المرحلة الثانوية')).toBeInTheDocument();

    // Canonical order in Students table: أول متوسط -> ثالث متوسط -> أول ثانوي
    const tables = screen.getAllByRole('table');
    const studentsTable = tables[0]!;
    const resultsTable = tables[1]!;

    const studentsText = studentsTable.textContent ?? '';
    expect(studentsText.indexOf('نورة علي')).toBeLessThan(studentsText.indexOf('شهد عبدالله'));
    expect(studentsText.indexOf('ريم فهد')).toBeLessThan(studentsText.indexOf('شهد عبدالله'));
    expect(studentsText.indexOf('شهد عبدالله')).toBeLessThan(studentsText.indexOf('ليان الحربي'));
    expect(studentsText.indexOf('شهد عبدالله')).toBeLessThan(studentsText.indexOf('جود الدوسري'));

    // Canonical order in Results table: أول متوسط -> ثالث متوسط -> أول ثانوي
    const resultsText = resultsTable.textContent ?? '';
    expect(resultsText.indexOf('المضارع البسيط')).toBeLessThan(
      resultsText.indexOf('نشاط الاستماع الثالث'),
    );
    expect(resultsText.indexOf('نص القراءة الأول')).toBeLessThan(
      resultsText.indexOf('نشاط الاستماع الثالث'),
    );
    expect(resultsText.indexOf('نشاط الاستماع الثالث')).toBeLessThan(
      resultsText.indexOf('المضارع التام'),
    );
    expect(resultsText.indexOf('نشاط الاستماع الثالث')).toBeLessThan(
      resultsText.indexOf('تحدي السرعة'),
    );
  });

  it('filters statistics, students roster, results log, and category filter counts to a selected class and resets cleanly', () => {
    const overview = buildFixtureOverview();

    render(
      <StudentsResultsPanel
        overview={overview}
        loading={false}
        totalActivities={10}
        notify={vi.fn()}
        onRefresh={vi.fn().mockResolvedValue(undefined)}
        onRename={vi.fn().mockResolvedValue(undefined)}
        onDelete={vi.fn().mockResolvedValue(undefined)}
      />,
    );

    const filterGroup = screen.getByRole('group', { name: 'تصفية حسب الفصل الدراسي' });
    const firstSecondaryBtn = within(filterGroup).getByRole('button', {
      name: /أول ثانوي/,
    });
    fireEvent.click(firstSecondaryBtn);

    // Active banner appears and breakdown hides when a single class is chosen
    expect(screen.getByText(/الكشف النشط: المرحلة الثانوية — أول ثانوي/)).toBeInTheDocument();
    expect(screen.queryByText('إحصائية الفصول الدراسية')).not.toBeInTheDocument();

    // Scoped summary cards for أول ثانوي: 2 students, 2 attempts, 90% mastery, 180 points
    expect(screen.getByText('طالبات الفصل')).toBeInTheDocument();
    expect(screen.getByText('90%')).toBeInTheDocument();
    expect(screen.getByText('180')).toBeInTheDocument();

    // Tables only show أول ثانوي students & attempts
    const [studentsTable, resultsTable] = screen.getAllByRole('table');
    expect(within(studentsTable!).getByText('ليان الحربي')).toBeInTheDocument();
    expect(within(studentsTable!).getByText('جود الدوسري')).toBeInTheDocument();
    expect(within(studentsTable!).queryByText('نورة علي')).not.toBeInTheDocument();
    expect(within(studentsTable!).queryByText('شهد عبدالله')).not.toBeInTheDocument();

    expect(within(resultsTable!).getByText('المضارع التام')).toBeInTheDocument();
    expect(within(resultsTable!).getByText('تحدي السرعة')).toBeInTheDocument();
    expect(within(resultsTable!).queryByText('المضارع البسيط')).not.toBeInTheDocument();

    // Category filter counts reflect أول ثانوي only (2 total: 1 grammar, 1 competitions, 0 reading)
    expect(screen.getByRole('button', { name: 'كل النتائج (2)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'القواعد (1)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'المسابقات (1)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'القراءة (0)' })).toBeInTheDocument();

    // Reset to all classes via header button
    fireEvent.click(screen.getByRole('button', { name: /عرض جميع الفصول/i }));
    expect(screen.getByText('إحصائية الفصول الدراسية')).toBeInTheDocument();
    expect(within(studentsTable!).getByText('نورة علي')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'كل النتائج (5)' })).toBeInTheDocument();
  });

  it('targets the correct printable container for students roster vs results roster when printing', () => {
    const overview = buildFixtureOverview();
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => undefined);

    const { container } = render(
      <StudentsResultsPanel
        overview={overview}
        loading={false}
        totalActivities={10}
        notify={vi.fn()}
        onRefresh={vi.fn().mockResolvedValue(undefined)}
        onRename={vi.fn().mockResolvedValue(undefined)}
        onDelete={vi.fn().mockResolvedValue(undefined)}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'طباعة كشف الطالبات' }));
    expect(printSpy).toHaveBeenCalledTimes(1);
    let printTargets = container.querySelectorAll('#teacher-results-print');
    expect(printTargets).toHaveLength(1);
    expect(printTargets[0]?.textContent).toContain('كشف الطالبات والتقدّم');

    fireEvent.click(screen.getByRole('button', { name: 'طباعة الكشف' }));
    expect(printSpy).toHaveBeenCalledTimes(2);
    printTargets = container.querySelectorAll('#teacher-results-print');
    expect(printTargets).toHaveLength(1);
    expect(printTargets[0]?.textContent).toContain('كشف الدرجات والنتائج');
  });

  it('exports class-scoped Students CSV and Results CSV when filtered to a class', async () => {
    const overview = buildFixtureOverview();
    const notifySpy = vi.fn();
    const capturedBlobs: Blob[] = [];
    const originalCreateObjectURL = URL.createObjectURL;
    const originalRevokeObjectURL = URL.revokeObjectURL;
    URL.createObjectURL = vi.fn((obj: Blob | MediaSource) => {
      if (obj instanceof Blob) capturedBlobs.push(obj);
      return 'blob:mock-csv';
    });
    URL.revokeObjectURL = vi.fn();

    const anchorClickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);

    try {
      render(
        <StudentsResultsPanel
          overview={overview}
          loading={false}
          totalActivities={10}
          notify={notifySpy}
          onRefresh={vi.fn().mockResolvedValue(undefined)}
          onRename={vi.fn().mockResolvedValue(undefined)}
          onDelete={vi.fn().mockResolvedValue(undefined)}
        />,
      );

      // Filter via clicking the أول ثانوي card inside إحصائية الفصول الدراسية
      fireEvent.click(
        screen.getByRole('button', { name: /أول ثانوي.*طالب/ }),
      );

      fireEvent.click(
        screen.getByRole('button', { name: 'تصدير كشف الطالبات (CSV)' }),
      );
      fireEvent.click(
        screen.getByRole('button', { name: 'تصدير لملف Excel (CSV)' }),
      );

      expect(anchorClickSpy).toHaveBeenCalledTimes(2);
      expect(capturedBlobs).toHaveLength(2);

      const studentsCsv = await readBlobText(capturedBlobs[0]!);
      expect(studentsCsv).toContain('ليان الحربي');
      expect(studentsCsv).toContain('جود الدوسري');
      expect(studentsCsv).not.toContain('نورة علي');
      expect(studentsCsv).not.toContain('شهد عبدالله');

      const resultsCsv = await readBlobText(capturedBlobs[1]!);
      expect(resultsCsv).toContain('المضارع التام');
      expect(resultsCsv).toContain('تحدي السرعة');
      expect(resultsCsv).not.toContain('المضارع البسيط');

      expect(notifySpy).toHaveBeenCalledWith(
        expect.stringContaining('أول ثانوي'),
      );
    } finally {
      URL.createObjectURL = originalCreateObjectURL;
      URL.revokeObjectURL = originalRevokeObjectURL;
    }
  });
});
