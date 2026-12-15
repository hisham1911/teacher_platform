/**
 * Unified Students, Progress, and Results panel for the English Spark Teacher Dashboard.
 * Supports class/grade filtering, class-grouped rosters, per-class statistics, CSV export, and printing.
 */
import { Fragment, useMemo, useState } from 'react';
import { flushSync } from 'react-dom';
import {
  Check,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
  GraduationCap,
  Layers,
  Medal,
  Pencil,
  Printer,
  RefreshCw,
  Search,
  Trash2,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { normalizeStudentName } from '../../data/api-client/student-identity-client';
import {
  formatArabicCount,
  formatArabicDateTime,
  formatArabicShortDate,
  formatNumber,
  formatPoints,
} from '../../lib/arabic-format';
import {
  computeGradeSummaries,
  computeOverviewStats,
  getGradeMetadata,
  groupAttemptsByGrade,
  groupStudentsByGrade,
  resolveGradeGroupKey,
  type GradeGroupKey,
  type TeacherAttemptCategory,
  type TeacherGradeSummary,
  type TeacherOverview,
  type TeacherOverviewAttempt,
  type TeacherOverviewStudent,
} from '../../data/api-client/teacher-overview-client';

interface StudentsResultsPanelProps {
  overview: TeacherOverview;
  loading: boolean;
  totalActivities: number;
  notify: (message: string) => void;
  onRefresh: () => Promise<void>;
  onRename: (studentKey: string, oldName: string, newName: string) => Promise<void>;
  onDelete: (student: TeacherOverviewStudent) => Promise<void>;
  onDeleteAttempt?: (attempt: TeacherOverviewAttempt) => Promise<void>;
}

type LogFilter =
  | 'all'
  | 'grammar'
  | 'reading'
  | 'listening'
  | 'writing'
  | 'placement'
  | 'competitions';

const categoryLabels: Record<TeacherAttemptCategory, string> = {
  grammar: 'القواعد',
  reading: 'القراءة',
  listening: 'الاستماع',
  writing: 'الكتابة',
  placement: 'تحديد المستوى',
  million: 'المسابقات',
  speed: 'المسابقات',
  competition: 'المسابقات',
};

const competitionCategories = new Set<TeacherAttemptCategory>([
  'million',
  'speed',
  'competition',
]);

const logFilters: Array<{ id: LogFilter; label: string }> = [
  { id: 'all', label: 'كل النتائج' },
  { id: 'grammar', label: 'القواعد' },
  { id: 'reading', label: 'القراءة' },
  { id: 'listening', label: 'الاستماع' },
  { id: 'writing', label: 'الكتابة' },
  { id: 'placement', label: 'تحديد المستوى' },
  { id: 'competitions', label: 'المسابقات' },
];

function formatStudentsCount(count: number): string {
  return formatArabicCount(count, {
    zero: '0 طالبات',
    one: 'طالبة واحدة',
    two: 'طالبتان',
    few: 'طالبات',
    many: 'طالبة',
    hundred: 'طالبة',
  });
}

function formatAttemptsCount(count: number): string {
  return formatArabicCount(count, {
    zero: '0 محاولات',
    one: 'محاولة واحدة',
    two: 'محاولتان',
    few: 'محاولات',
    many: 'محاولة',
    hundred: 'محاولة',
  });
}

function escapeCsvCell(value: string): string {
  return `"${String(value ?? '').replace(/"/g, '""')}"`;
}

function downloadCsvFile(filename: string, headers: string[], rows: string[][]): void {
  const csv =
    '\ufeff' +
    [
      headers.map(escapeCsvCell).join(','),
      ...rows.map((row) => row.map(escapeCsvCell).join(',')),
    ].join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function clampPercent(value: number | undefined): number {
  return Math.min(100, Math.max(0, Math.round(value || 0)));
}

function computeAveragePercentage(attempts: TeacherOverviewAttempt[]): number {
  if (attempts.length === 0) return 0;
  const total = attempts.reduce((sum, attempt) => sum + clampPercent(attempt.percentage), 0);
  return Math.round(total / attempts.length);
}

function gradeLabel(percentage: number): string {
  if (percentage >= 85) return 'ممتاز · متقن 🌟';
  if (percentage >= 60) return 'جيد جداً · مجتاز ✓';
  return 'بحاجة لدعم ومراجعة';
}

function gradeBadge(percentage: number): string {
  if (percentage >= 85) return 'border-emerald-200 bg-emerald-100 text-emerald-800';
  if (percentage >= 60) return 'border-sky-200 bg-sky-100 text-sky-800';
  return 'border-amber-200 bg-amber-100 text-amber-800';
}

function formatDate(value?: string): string {
  return formatArabicShortDate(value);
}

function formatDateTime(value?: string): string {
  return formatArabicDateTime(value, 'غير مسجل');
}

function matchesText(haystack: string, query: string): boolean {
  return normalizeStudentName(haystack).includes(normalizeStudentName(query));
}

function matchesLogFilter(
  attempt: TeacherOverviewAttempt,
  filter: LogFilter,
): boolean {
  if (filter === 'all') return true;
  if (filter === 'competitions') return competitionCategories.has(attempt.category);
  return attempt.category === filter;
}

export function StudentsResultsPanel({
  overview,
  loading,
  totalActivities,
  notify,
  onRefresh,
  onRename,
  onDelete,
  onDeleteAttempt,
}: StudentsResultsPanelProps) {
  const [selectedGrade, setSelectedGrade] = useState<'all' | GradeGroupKey>('all');
  const [printTarget, setPrintTarget] = useState<'students' | 'results'>('results');
  const [studentSearch, setStudentSearch] = useState('');
  const [logSearch, setLogSearch] = useState('');
  const [filter, setFilter] = useState<LogFilter>('all');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState('');
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [confirmDeleteAttemptId, setConfirmDeleteAttemptId] = useState<string | null>(null);
  const [busyAttemptId, setBusyAttemptId] = useState<string | null>(null);

  const registeredStudents = useMemo(
    () => overview.students.filter((student) => !student.studentKey.startsWith('local:')),
    [overview.students],
  );

  const gradeSummaries = useMemo(
    () => computeGradeSummaries(registeredStudents, overview.attempts),
    [registeredStudents, overview.attempts],
  );

  const gradeScopedStudents = useMemo(() => {
    if (selectedGrade === 'all') return registeredStudents;
    return registeredStudents.filter(
      (student) => resolveGradeGroupKey(student.grade) === selectedGrade,
    );
  }, [registeredStudents, selectedGrade]);

  const gradeScopedAttempts = useMemo(() => {
    if (selectedGrade === 'all') return overview.attempts;
    return overview.attempts.filter(
      (attempt) => resolveGradeGroupKey(attempt.studentGrade) === selectedGrade,
    );
  }, [overview.attempts, selectedGrade]);

  const scopedStats = useMemo(
    () => computeOverviewStats(gradeScopedStudents, gradeScopedAttempts),
    [gradeScopedStudents, gradeScopedAttempts],
  );

  const activeGradeMeta = useMemo(
    () => (selectedGrade === 'all' ? null : getGradeMetadata(selectedGrade)),
    [selectedGrade],
  );

  const visibleStudents = useMemo(() => {
    const query = studentSearch.trim();
    if (!query) return gradeScopedStudents;
    return gradeScopedStudents.filter(
      (student) =>
        matchesText(student.name, query) ||
        matchesText(student.studentKey, query) ||
        matchesText(student.grade, query),
    );
  }, [gradeScopedStudents, studentSearch]);

  const groupedVisibleStudents = useMemo(
    () => groupStudentsByGrade(visibleStudents),
    [visibleStudents],
  );

  const filterCounts = useMemo(() => {
    const counts = new Map<LogFilter, number>();
    for (const { id } of logFilters) counts.set(id, 0);
    for (const attempt of gradeScopedAttempts) {
      counts.set('all', (counts.get('all') ?? 0) + 1);
      for (const { id } of logFilters) {
        if (id !== 'all' && matchesLogFilter(attempt, id)) {
          counts.set(id, (counts.get(id) ?? 0) + 1);
        }
      }
    }
    return counts;
  }, [gradeScopedAttempts]);

  const visibleAttempts = useMemo(() => {
    const query = logSearch.trim();
    return gradeScopedAttempts.filter((attempt) => {
      if (!matchesLogFilter(attempt, filter)) return false;
      if (!query) return true;
      return (
        matchesText(attempt.studentName, query) ||
        matchesText(attempt.studentGrade, query) ||
        matchesText(attempt.activityTitle, query)
      );
    });
  }, [gradeScopedAttempts, filter, logSearch]);

  const groupedVisibleAttempts = useMemo(
    () => groupAttemptsByGrade(visibleAttempts),
    [visibleAttempts],
  );

  const orderedVisibleStudents = useMemo(
    () => groupedVisibleStudents.flatMap((group) => group.items),
    [groupedVisibleStudents],
  );

  const orderedVisibleAttempts = useMemo(
    () => groupedVisibleAttempts.flatMap((group) => group.items),
    [groupedVisibleAttempts],
  );

  const middleGradeSummaries = useMemo(
    () => gradeSummaries.filter((summary) => summary.stage === 'middle'),
    [gradeSummaries],
  );

  const secondaryGradeSummaries = useMemo(
    () => gradeSummaries.filter((summary) => summary.stage === 'secondary'),
    [gradeSummaries],
  );

  const otherGradeSummaries = useMemo(
    () => gradeSummaries.filter((summary) => summary.stage === 'other'),
    [gradeSummaries],
  );

  const startEditing = (student: TeacherOverviewStudent) => {
    setConfirmDeleteKey(null);
    setEditingKey(student.studentKey);
    setNameDraft(student.name);
  };

  const saveName = async (student: TeacherOverviewStudent) => {
    const clean = nameDraft.trim().replace(/\s+/g, ' ');
    if (!clean) {
      notify('اسم الطالبة لا يمكن أن يكون فارغاً');
      return;
    }
    if (clean === student.name) {
      setEditingKey(null);
      return;
    }
    setBusyKey(student.studentKey);
    try {
      await onRename(student.studentKey, student.name, clean);
      setEditingKey(null);
    } finally {
      setBusyKey(null);
    }
  };

  const removeStudent = async (student: TeacherOverviewStudent) => {
    setBusyKey(student.studentKey);
    try {
      await onDelete(student);
      setConfirmDeleteKey(null);
      if (expanded === student.studentKey) setExpanded(null);
    } finally {
      setBusyKey(null);
    }
  };

  const removeAttempt = async (attempt: TeacherOverviewAttempt) => {
    if (!onDeleteAttempt) return;
    setBusyAttemptId(attempt.id);
    try {
      await onDeleteAttempt(attempt);
      setConfirmDeleteAttemptId(null);
    } finally {
      setBusyAttemptId(null);
    }
  };

  const handlePrint = (target: 'students' | 'results') => {
    flushSync(() => {
      setPrintTarget(target);
    });
    window.print();
  };

  const exportStudentsCsv = () => {
    const headers = [
      'الصف',
      'اسم الطالبة',
      'مفتاح الطالبة',
      'النقاط',
      'الأنشطة المكتملة',
      'إجمالي الأنشطة',
      'متوسط الإتقان',
      'ميداليات ذهبية',
      'ميداليات فضية',
      'ميداليات برونزية',
      'آخر نشاط',
    ];
    const rows = orderedVisibleStudents.map((student) => [
      student.grade || '—',
      student.name,
      student.studentKey,
      String(student.points),
      String(student.activitiesCompleted),
      String(totalActivities),
      `${computeAveragePercentage(student.attempts)}%`,
      String(student.goldMedals),
      String(student.silverMedals),
      String(student.bronzeMedals),
      formatDate(student.lastActiveAt),
    ]);
    const dateSlug = new Date().toISOString().slice(0, 10);
    const gradeSlug = activeGradeMeta ? activeGradeMeta.fileSlug : 'all_grades';
    downloadCsvFile(`students_roster_${gradeSlug}_${dateSlug}.csv`, headers, rows);
    notify(
      activeGradeMeta
        ? `تم تصدير كشف طالبات ${activeGradeMeta.shortLabel} بصيغة Excel (CSV) بنجاح! 📊`
        : 'تم تصدير كشف الطالبات المجمّع حسب الفصول بصيغة Excel (CSV) بنجاح! 📊',
    );
  };

  const exportResultsCsv = () => {
    const headers = [
      'اسم الطالبة',
      'الصف',
      'المحور',
      'النشاط',
      'الدرجة',
      'الدرجة الكلية',
      'النسبة المئوية',
      'التقدير',
      'التاريخ',
    ];
    const rows = orderedVisibleAttempts.map((attempt) => {
      const pct = clampPercent(attempt.percentage);
      return [
        attempt.studentName,
        attempt.studentGrade || '—',
        categoryLabels[attempt.category],
        attempt.activityTitle,
        String(attempt.score),
        String(attempt.total),
        `${pct}%`,
        gradeLabel(pct),
        formatDate(attempt.createdAt),
      ];
    });
    const dateSlug = new Date().toISOString().slice(0, 10);
    const gradeSlug = activeGradeMeta ? activeGradeMeta.fileSlug : 'all_grades';
    downloadCsvFile(`student_results_${gradeSlug}_${dateSlug}.csv`, headers, rows);
    notify(
      activeGradeMeta
        ? `تم تصدير كشف درجات ${activeGradeMeta.shortLabel} بصيغة Excel (CSV) بنجاح! 📊`
        : 'تم تصدير كشف الدرجات بصيغة Excel (CSV) بنجاح! 📊',
    );
  };

  const renderStudentRow = (student: TeacherOverviewStudent) => {
    const isExpanded = expanded === student.studentKey;
    const isEditing = editingKey === student.studentKey;
    const isConfirmingDelete = confirmDeleteKey === student.studentKey;
    const isBusy = busyKey === student.studentKey;

    return (
      <Fragment key={student.studentKey}>
        <tr className="group hover:bg-slate-50">
          <td className="p-3">
            {isEditing ? (
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={nameDraft}
                  onChange={(event) => setNameDraft(event.target.value)}
                  autoFocus
                  aria-label="اسم الطالبة الجديد"
                  className="w-44 rounded-lg border border-violet-300 px-2 py-1 text-xs font-black text-slate-900 focus:outline-hidden"
                />
                <button
                  type="button"
                  onClick={() => void saveName(student)}
                  disabled={isBusy}
                  title="حفظ الاسم"
                  aria-label="حفظ الاسم"
                  className="inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded-lg bg-violet-700 p-1.5 text-white transition hover:bg-violet-800 disabled:opacity-50"
                >
                  <Check className="h-3.5 w-3.5 shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={() => setEditingKey(null)}
                  title="إلغاء"
                  aria-label="إلغاء تعديل الاسم"
                  className="inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded-lg bg-slate-100 p-1.5 text-slate-500 transition hover:bg-slate-200"
                >
                  <X className="h-3.5 w-3.5 shrink-0" />
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-black text-slate-900">{student.name}</span>
                <span className="font-mono text-[10px] text-slate-400" dir="ltr">
                  {student.studentKey}
                </span>
              </div>
            )}
          </td>
          <td className="p-3 font-semibold text-slate-700">{student.grade || '—'}</td>
          <td className="p-3 font-black text-amber-900">
            {formatPoints(student.points)}
          </td>
          <td className="p-3 font-bold text-violet-800">
            {student.activitiesCompleted}
            {totalActivities > 0 ? (
              <span className="text-[10px] font-semibold text-slate-400">
                {' '}
                من {totalActivities}
              </span>
            ) : null}
          </td>
          <td className="p-3">
            <div className="flex flex-wrap items-center gap-1">
              <MedalChip
                label="ذهبي"
                count={student.goldMedals}
                className="border-amber-200 bg-amber-50 text-amber-900"
              />
              <MedalChip
                label="فضي"
                count={student.silverMedals}
                className="border-slate-200 bg-slate-50 text-slate-700"
              />
              <MedalChip
                label="برونزي"
                count={student.bronzeMedals}
                className="border-orange-200 bg-orange-50 text-orange-900"
              />
            </div>
          </td>
          <td className="p-3 text-[11px] text-slate-500">
            {formatDateTime(student.lastActiveAt)}
          </td>
          <td className="p-3 print:hidden">
            {isConfirmingDelete ? (
              <div className="flex items-center justify-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void removeStudent(student)}
                  disabled={isBusy}
                  className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-[11px] font-black text-white transition hover:bg-rose-700 disabled:opacity-50"
                >
                  تأكيد الحذف
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteKey(null)}
                  disabled={isBusy}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-600 transition hover:bg-slate-50"
                >
                  إلغاء
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-center gap-1">
                <button
                  type="button"
                  onClick={() => startEditing(student)}
                  title="تعديل اسم الطالبة"
                  aria-label="تعديل اسم الطالبة"
                  className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl p-2 text-slate-400 transition hover:bg-violet-50 hover:text-violet-700"
                >
                  <Pencil className="h-4 w-4 shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingKey(null);
                    setConfirmDeleteKey(student.studentKey);
                  }}
                  disabled={isBusy}
                  title="حذف السجل"
                  aria-label="حذف سجل الطالبة"
                  className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                >
                  <Trash2 className="h-4 w-4 shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setExpanded(isExpanded ? null : student.studentKey)
                  }
                  aria-expanded={isExpanded}
                  title={isExpanded ? 'إخفاء التفاصيل' : 'عرض تفاصيل النتائج'}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-black text-slate-600 transition hover:bg-slate-50"
                >
                  <span>التفاصيل</span>
                  {isExpanded ? (
                    <ChevronUp className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0" />
                  )}
                </button>
              </div>
            )}
          </td>
        </tr>
        {isExpanded ? (
          <tr className="print:hidden">
            <td colSpan={7} className="bg-slate-50/70 p-3.5">
              <StudentExpandedDetails student={student} />
            </td>
          </tr>
        ) : null}
      </Fragment>
    );
  };

  const renderAttemptRow = (attempt: TeacherOverviewAttempt) => {
    const percentage = clampPercent(attempt.percentage);
    const isConfirmingAttempt = confirmDeleteAttemptId === attempt.id;
    const isBusyAttempt = busyAttemptId === attempt.id;

    return (
      <tr key={attempt.id} className="hover:bg-slate-50">
        <td className="p-3 font-black text-slate-900">{attempt.studentName}</td>
        <td className="p-3 font-semibold text-slate-700">
          {attempt.studentGrade || '—'}
        </td>
        <td className="p-3 font-bold text-violet-900">
          {categoryLabels[attempt.category]}
        </td>
        <td className="p-3 font-bold text-indigo-900">{attempt.activityTitle}</td>
        <td className="p-3 font-mono font-bold" dir="ltr">
          {attempt.score} / {attempt.total}
        </td>
        <td className="p-3">
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-black text-slate-800">
            {percentage}%
          </span>
        </td>
        <td className="p-3">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-black ${gradeBadge(percentage)}`}
          >
            {gradeLabel(percentage)}
          </span>
        </td>
        <td className="p-3 text-xs text-slate-400">
          {formatDate(attempt.createdAt)}
        </td>
        {onDeleteAttempt ? (
          <td className="p-3 text-center print:hidden">
            {attempt.source === 'result' ? (
              isConfirmingAttempt ? (
                <div className="flex items-center justify-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void removeAttempt(attempt)}
                    disabled={isBusyAttempt}
                    className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-black text-white transition hover:bg-rose-700 disabled:opacity-50"
                  >
                    تأكيد الحذف
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteAttemptId(null)}
                    disabled={isBusyAttempt}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-600 transition hover:bg-slate-50"
                  >
                    إلغاء
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteAttemptId(attempt.id)}
                  disabled={isBusyAttempt}
                  title="حذف النتيجة"
                  aria-label="حذف النتيجة"
                  className="inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded-xl p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                >
                  <Trash2 className="h-4 w-4 shrink-0" />
                </button>
              )
            ) : (
              <span className="text-[11px] font-semibold text-slate-400">
                من ملف الطالبة
              </span>
            )}
          </td>
        ) : null}
      </tr>
    );
  };

  return (
    <section className="space-y-5">
      {/* شريط اختيار الفصل الدراسي */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-black text-slate-950 sm:text-base">
              <GraduationCap className="h-4 w-4 shrink-0 text-violet-600" />
              <span>الكشوف والإحصائيات حسب الفصل الدراسي</span>
            </h3>
            <p className="mt-0.5 text-[11px] font-semibold text-slate-500">
              اعرضي كل فصل على حدة (أول متوسط، أول ثانوي...) أو استعرضي جميع الفصول مجمّعة حسب المرحلة في الكشف والإحصائية.
            </p>
          </div>
          {activeGradeMeta ? (
            <button
              type="button"
              onClick={() => setSelectedGrade('all')}
              className="inline-flex items-center gap-1.5 self-start rounded-xl border border-violet-200 bg-violet-50 px-3 py-1.5 text-xs font-black text-violet-800 transition hover:bg-violet-100 lg:self-auto"
            >
              <Layers className="h-3.5 w-3.5 shrink-0" />
              <span>عرض جميع الفصول</span>
            </button>
          ) : null}
        </div>

        <div
          role="group"
          aria-label="تصفية حسب الفصل الدراسي"
          className="mt-3.5 flex flex-wrap items-center gap-1.5 rounded-2xl border border-slate-200 bg-slate-50 p-1.5"
        >
          <button
            type="button"
            onClick={() => setSelectedGrade('all')}
            aria-pressed={selectedGrade === 'all'}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-black transition ${
              selectedGrade === 'all'
                ? 'bg-violet-700 text-white shadow-2xs'
                : 'text-slate-600 hover:bg-white'
            }`}
          >
            <span>جميع الفصول</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                selectedGrade === 'all'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-200/80 text-slate-700'
              }`}
            >
              {formatNumber(registeredStudents.length)}
            </span>
          </button>

          {gradeSummaries.map((summary) => {
            const isSelected = selectedGrade === summary.gradeKey;
            return (
              <button
                key={summary.gradeKey}
                type="button"
                title={summary.label}
                aria-pressed={isSelected}
                onClick={() => setSelectedGrade(summary.gradeKey)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-black transition ${
                  isSelected
                    ? 'bg-violet-700 text-white shadow-2xs'
                    : 'text-slate-600 hover:bg-white'
                }`}
              >
                <span>{summary.shortLabel}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                    isSelected
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-200/80 text-slate-700'
                  }`}
                >
                  {formatNumber(summary.studentsCount)}
                </span>
              </button>
            );
          })}
        </div>

        {activeGradeMeta ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-violet-200 bg-violet-50/70 px-3.5 py-2 text-xs">
            <span className="font-black text-violet-950">
              الكشف النشط: {activeGradeMeta.label} ({formatStudentsCount(scopedStats.studentsCount)})
            </span>
            <span className="text-[11px] font-semibold text-violet-700">
              الإحصائيات وجدول الطالبات وسجل الدرجات تعرض طالبات هذا الفصل فقط
            </span>
          </div>
        ) : null}
      </div>

      {/* بطاقات الإحصائية العامة أو إحصائية الفصل المختار */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <SummaryCard
          label={activeGradeMeta ? 'طالبات الفصل' : 'الطالبات المسجلات'}
          value={scopedStats.studentsCount}
          hint={activeGradeMeta ? activeGradeMeta.label : 'سجلات الطالبات المعتمدة'}
          tone="violet"
        />
        <SummaryCard
          label={activeGradeMeta ? 'محاولات الفصل' : 'إجمالي المحاولات'}
          value={scopedStats.attemptsCount}
          hint={activeGradeMeta ? activeGradeMeta.stageLabel : 'عبر الدروس والمسابقات'}
          tone="sky"
        />
        <SummaryCard
          label={activeGradeMeta ? 'متوسط إتقان الفصل' : 'متوسط الإتقان'}
          value={`${scopedStats.averageMastery}%`}
          hint="متوسط نسب المحاولات"
          tone="emerald"
        />
        <SummaryCard
          label={activeGradeMeta ? 'نقاط الفصل' : 'مجموع النقاط'}
          value={formatNumber(scopedStats.totalPoints)}
          hint="نقاط المهارات والتحديات"
          tone="amber"
        />
      </div>

      {/* إحصائية الفصول الدراسية عند عرض جميع الفصول */}
      {selectedGrade === 'all' ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-black text-slate-950 sm:text-base">
                <Layers className="h-4 w-4 shrink-0 text-indigo-600" />
                <span>إحصائية الفصول الدراسية</span>
              </h3>
              <p className="mt-0.5 text-[11px] font-semibold text-slate-500">
                اضغطي على أي فصل لعرض كشف طالباته وإحصائياته بشكل مستقل.
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-4">
            <GradeStageSection
              title="المرحلة المتوسطة"
              summaries={middleGradeSummaries}
              onSelectGrade={setSelectedGrade}
            />
            <GradeStageSection
              title="المرحلة الثانوية"
              summaries={secondaryGradeSummaries}
              onSelectGrade={setSelectedGrade}
            />
            {otherGradeSummaries.length > 0 ? (
              <GradeStageSection
                title="سجلات أخرى"
                summaries={otherGradeSummaries}
                onSelectGrade={setSelectedGrade}
              />
            ) : null}
          </div>
        </div>
      ) : null}

      {/* جدول الطالبات وتقدّمهن */}
      <div className="w-full max-w-full overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h3 className="flex flex-wrap items-center gap-2 text-sm font-black text-slate-950 sm:text-base">
              <Users className="h-4 w-4 shrink-0 text-violet-600" />
              <span>الطالبات والتقدّم</span>
              <span className="rounded-full border border-violet-200 bg-violet-50 px-2 py-0.5 text-[10px] font-black text-violet-800">
                {activeGradeMeta ? activeGradeMeta.label : 'مجمّع حسب الفصول'}
              </span>
            </h3>
            <p className="mt-0.5 text-[11px] font-semibold text-slate-500">
              كشف طالبات كل فصل، نقاطهن، أوسمتهن، وتقدّمهن في محاور English Spark.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute start-3 top-2.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
              <input
                type="text"
                value={studentSearch}
                onChange={(event) => setStudentSearch(event.target.value)}
                placeholder="ابحثي بالاسم أو المفتاح أو الصف..."
                aria-label="بحث في سجلات الطالبات"
                className="w-60 rounded-xl border border-slate-200 bg-slate-50 py-2 ps-8 pe-3 text-xs font-bold text-slate-700 placeholder:text-slate-400 focus:border-violet-400 focus:bg-white focus:outline-hidden"
              />
            </div>
            <button
              type="button"
              onClick={exportStudentsCsv}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-black text-white shadow-xs transition hover:bg-emerald-700"
            >
              <FileSpreadsheet className="h-4 w-4 shrink-0" />
              <span>تصدير كشف الطالبات (CSV)</span>
            </button>
            <button
              type="button"
              onClick={() => handlePrint('students')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
            >
              <Printer className="h-4 w-4 shrink-0" />
              <span>طباعة كشف الطالبات</span>
            </button>
            <button
              type="button"
              onClick={() => void onRefresh()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-4 w-4 shrink-0 ${loading ? 'animate-spin text-violet-600' : ''}`}
              />
              <span>تحديث</span>
            </button>
          </div>
        </div>

        <div
          id={printTarget === 'students' ? 'teacher-results-print' : undefined}
          className="mt-4 w-full max-w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200"
        >
          <div className="hidden border-b border-slate-300 bg-slate-50 p-4 text-right print:block">
            <p className="text-[11px] font-bold text-slate-500">
              بوابة English Spark — إدارة تعليم جازان • متوسطة وثانوية الجرادية
            </p>
            <h4 className="mt-1 text-base font-black text-slate-950">
              كشف الطالبات والتقدّم —{' '}
              {activeGradeMeta ? activeGradeMeta.label : 'جميع الفصول (مجمّع حسب المرحلة)'}
            </h4>
            <p className="mt-1 text-xs font-semibold text-slate-600">
              عدد الطالبات: {formatNumber(orderedVisibleStudents.length)} • مجموع النقاط:{' '}
              {formatNumber(scopedStats.totalPoints)} • تاريخ الطباعة:{' '}
              {formatArabicShortDate(new Date())}
            </p>
          </div>

          <table className="w-full min-w-[780px] border-collapse text-right text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 font-black text-slate-500">
                <th className="p-3">الطالبة</th>
                <th className="p-3">الصف</th>
                <th className="p-3">النقاط</th>
                <th className="p-3">الأنشطة المكتملة</th>
                <th className="p-3">الميداليات</th>
                <th className="p-3">آخر نشاط</th>
                <th className="p-3 text-center print:hidden">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && overview.students.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400">
                    جاري تحميل سجلات الطالبات...
                  </td>
                </tr>
              ) : visibleStudents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400">
                    {activeGradeMeta
                      ? `لا توجد طالبات مسجلات في ${activeGradeMeta.shortLabel} حتى الآن`
                      : 'لا توجد سجلات طالبات مطابقة حتى الآن'}
                  </td>
                </tr>
              ) : selectedGrade === 'all' ? (
                groupedVisibleStudents.map((group) => {
                  const groupPoints = group.items.reduce(
                    (sum, student) => sum + student.points,
                    0,
                  );
                  const groupAttempts = group.items.flatMap((student) => student.attempts);
                  const groupMastery = computeAveragePercentage(groupAttempts);
                  return (
                    <Fragment key={group.gradeKey}>
                      <tr className="border-y border-violet-200/80 bg-violet-50/75">
                        <td colSpan={7} className="px-3.5 py-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded-lg bg-violet-700 px-2.5 py-0.5 text-[11px] font-black text-white">
                                {group.meta.label}
                              </span>
                              <span className="text-[11px] font-black text-violet-950">
                                {formatStudentsCount(group.items.length)}
                              </span>
                              <span className="text-[11px] font-bold text-slate-600">
                                · النقاط: {formatNumber(groupPoints)}
                              </span>
                              <span className="text-[11px] font-bold text-emerald-800">
                                · متوسط الإتقان: {groupMastery}%
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setSelectedGrade(group.gradeKey)}
                              className="rounded-lg border border-violet-200 bg-white px-2.5 py-1 text-[11px] font-black text-violet-800 transition hover:bg-violet-100 print:hidden"
                            >
                              عرض هذا الفصل فقط
                            </button>
                          </div>
                        </td>
                      </tr>
                      {group.items.map(renderStudentRow)}
                    </Fragment>
                  );
                })
              ) : (
                visibleStudents.map(renderStudentRow)
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* سجل النتائج العام */}
      <div className="w-full max-w-full overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h3 className="flex flex-wrap items-center gap-2 text-sm font-black text-slate-950 sm:text-base">
              <Trophy className="h-4 w-4 shrink-0 text-amber-600" />
              <span>سجل النتائج العام</span>
              <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-black text-amber-900">
                {activeGradeMeta ? activeGradeMeta.label : 'مجمّع حسب الفصول'}
              </span>
            </h3>
            <p className="mt-0.5 text-[11px] font-semibold text-slate-500">
              أحدث محاولات الطالبات في القواعد والقراءة والاستماع والكتابة وتحديد المستوى والمسابقات.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute start-2.5 top-2.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
              <input
                type="text"
                value={logSearch}
                onChange={(event) => setLogSearch(event.target.value)}
                placeholder="ابحثي باسم الطالبة أو النشاط..."
                aria-label="بحث في سجل النتائج العام"
                className="w-56 rounded-xl border border-slate-200 bg-slate-50 py-2 pe-3 ps-8 text-xs font-bold focus:border-violet-400 focus:bg-white focus:outline-hidden"
              />
            </div>
            <button
              type="button"
              onClick={exportResultsCsv}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-black text-white shadow-xs transition hover:bg-emerald-700"
            >
              <FileSpreadsheet className="h-4 w-4 shrink-0" />
              <span>تصدير لملف Excel (CSV)</span>
            </button>
            <button
              type="button"
              onClick={() => handlePrint('results')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
            >
              <Printer className="h-4 w-4 shrink-0" />
              <span>طباعة الكشف</span>
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-1.5 rounded-2xl border border-slate-200 bg-slate-50 p-1.5">
          {logFilters.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-black transition ${
                filter === id
                  ? 'bg-violet-700 text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-white'
              }`}
            >
              {label} ({filterCounts.get(id) ?? 0})
            </button>
          ))}
        </div>

        <div
          id={printTarget === 'results' ? 'teacher-results-print' : undefined}
          className="mt-4 w-full max-w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200"
        >
          <div className="hidden border-b border-slate-300 bg-slate-50 p-4 text-right print:block">
            <p className="text-[11px] font-bold text-slate-500">
              بوابة English Spark — إدارة تعليم جازان • متوسطة وثانوية الجرادية
            </p>
            <h4 className="mt-1 text-base font-black text-slate-950">
              كشف الدرجات والنتائج —{' '}
              {activeGradeMeta ? activeGradeMeta.label : 'جميع الفصول (مجمّع حسب المرحلة)'}
            </h4>
            <p className="mt-1 text-xs font-semibold text-slate-600">
              عدد النتائج: {formatNumber(orderedVisibleAttempts.length)} • متوسط الإتقان:{' '}
              {computeAveragePercentage(orderedVisibleAttempts)}% • تاريخ الطباعة:{' '}
              {formatArabicShortDate(new Date())}
            </p>
          </div>

          <table className="w-full min-w-[750px] border-collapse text-right text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 font-black text-slate-500">
                <th className="p-3">اسم الطالبة</th>
                <th className="p-3">الصف</th>
                <th className="p-3">المحور</th>
                <th className="p-3">النشاط</th>
                <th className="p-3">الدرجة</th>
                <th className="p-3">النسبة</th>
                <th className="p-3">التقدير</th>
                <th className="p-3">التاريخ</th>
                {onDeleteAttempt ? (
                  <th className="p-3 text-center print:hidden">إجراءات</th>
                ) : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && overview.attempts.length === 0 ? (
                <tr>
                  <td colSpan={onDeleteAttempt ? 9 : 8} className="p-8 text-center text-slate-400">
                    جاري تحميل النتائج...
                  </td>
                </tr>
              ) : visibleAttempts.length === 0 ? (
                <tr>
                  <td colSpan={onDeleteAttempt ? 9 : 8} className="p-8 text-center text-slate-400">
                    {activeGradeMeta
                      ? `لا توجد نتائج مسجلة لطالبات ${activeGradeMeta.shortLabel} حتى الآن`
                      : 'لا توجد نتائج مطابقة حتى الآن'}
                  </td>
                </tr>
              ) : selectedGrade === 'all' ? (
                groupedVisibleAttempts.map((group) => {
                  const groupMastery = computeAveragePercentage(group.items);
                  return (
                    <Fragment key={group.gradeKey}>
                      <tr className="border-y border-amber-200/80 bg-amber-50/70">
                        <td colSpan={onDeleteAttempt ? 9 : 8} className="px-3.5 py-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded-lg bg-amber-700 px-2.5 py-0.5 text-[11px] font-black text-white">
                                {group.meta.label}
                              </span>
                              <span className="text-[11px] font-black text-amber-950">
                                {formatAttemptsCount(group.items.length)}
                              </span>
                              <span className="text-[11px] font-bold text-emerald-800">
                                · متوسط الإتقان: {groupMastery}%
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setSelectedGrade(group.gradeKey)}
                              className="rounded-lg border border-amber-200 bg-white px-2.5 py-1 text-[11px] font-black text-amber-900 transition hover:bg-amber-100 print:hidden"
                            >
                              عرض هذا الفصل فقط
                            </button>
                          </div>
                        </td>
                      </tr>
                      {group.items.map(renderAttemptRow)}
                    </Fragment>
                  );
                })
              ) : (
                visibleAttempts.map(renderAttemptRow)
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function GradeStageSection({
  title,
  summaries,
  onSelectGrade,
}: {
  title: string;
  summaries: TeacherGradeSummary[];
  onSelectGrade: (gradeKey: GradeGroupKey) => void;
}) {
  if (summaries.length === 0) return null;

  return (
    <div className="space-y-2">
      <h4 className="text-xs font-black text-slate-600">{title}</h4>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {summaries.map((summary) => (
          <button
            key={summary.gradeKey}
            type="button"
            onClick={() => onSelectGrade(summary.gradeKey)}
            className="group rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 text-right transition hover:border-violet-300 hover:bg-violet-50/50"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black text-slate-900 group-hover:text-violet-900">
                {summary.shortLabel}
              </span>
              <span className="rounded-full border border-violet-200 bg-white px-2 py-0.5 text-[10px] font-black text-violet-800">
                {formatStudentsCount(summary.studentsCount)}
              </span>
            </div>
            <div className="mt-2.5 grid grid-cols-3 gap-1.5 border-t border-slate-200/70 pt-2 text-[11px]">
              <div>
                <span className="block text-[10px] font-semibold text-slate-500">
                  المحاولات
                </span>
                <span className="font-black text-slate-800 tabular-nums">
                  {formatNumber(summary.attemptsCount)}
                </span>
              </div>
              <div>
                <span className="block text-[10px] font-semibold text-slate-500">
                  متوسط الإتقان
                </span>
                <span className="font-black text-emerald-800 tabular-nums">
                  {summary.averageMastery}%
                </span>
              </div>
              <div>
                <span className="block text-[10px] font-semibold text-slate-500">
                  النقاط
                </span>
                <span className="font-black text-amber-900 tabular-nums">
                  {formatNumber(summary.totalPoints)}
                </span>
              </div>
            </div>
            <span className="mt-2 block text-[10px] font-black text-violet-700 group-hover:underline">
              فتح كشف الفصل
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function StudentExpandedDetails({ student }: { student: TeacherOverviewStudent }) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {student.axisProgress.map((axis) => (
          <span
            key={axis.axis}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-black text-slate-700"
          >
            <span>{axis.labelAr}:</span>
            <span className="tabular-nums text-violet-800" dir="ltr">
              {axis.completed} / {axis.total}
            </span>
          </span>
        ))}
      </div>

      {student.attempts.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-200 bg-white p-4 text-center text-[11px] font-semibold text-slate-400">
          لا توجد محاولات مسجلة لهذه الطالبة بعد.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full min-w-[580px] border-collapse text-right text-[11px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 font-black text-slate-500">
                <th className="p-2.5">النشاط</th>
                <th className="p-2.5">المحور</th>
                <th className="p-2.5">الدرجة</th>
                <th className="p-2.5">النسبة</th>
                <th className="p-2.5">التاريخ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {student.attempts.map((attempt) => {
                const percentage = clampPercent(attempt.percentage);
                return (
                  <tr key={attempt.id}>
                    <td className="p-2.5 font-black text-slate-800">
                      {attempt.activityTitle}
                    </td>
                    <td className="p-2.5 font-bold text-violet-800">
                      {categoryLabels[attempt.category]}
                    </td>
                    <td className="p-2.5 font-mono font-bold text-slate-700" dir="ltr">
                      {attempt.score} / {attempt.total}
                    </td>
                    <td className="p-2.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                          percentage >= 90
                            ? 'bg-emerald-100 text-emerald-800'
                            : percentage >= 60
                              ? 'bg-sky-100 text-sky-800'
                              : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {percentage}%
                      </span>
                    </td>
                    <td className="p-2.5 text-slate-400">
                      {formatDate(attempt.createdAt)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function MedalChip({
  label,
  count,
  className,
}: {
  label: string;
  count: number;
  className: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-black ${className}`}
      title={`${count} ${label}`}
    >
      <Medal className="h-3 w-3 shrink-0" />
      {count} {label}
    </span>
  );
}

type SummaryTone = 'violet' | 'sky' | 'emerald' | 'amber';

const summaryToneClasses: Record<SummaryTone, string> = {
  violet: 'border-violet-100 bg-violet-50/60 text-violet-950',
  sky: 'border-sky-100 bg-sky-50/60 text-sky-950',
  emerald: 'border-emerald-100 bg-emerald-50/60 text-emerald-950',
  amber: 'border-amber-100 bg-amber-50/60 text-amber-950',
};

function SummaryCard({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: number | string;
  hint: string;
  tone: SummaryTone;
}) {
  return (
    <div className={`rounded-2xl border p-4 ${summaryToneClasses[tone]}`}>
      <span className="block text-[11px] font-bold">{label}</span>
      <p className="mt-1 text-2xl font-black">{value}</p>
      <span className="text-[10px] font-semibold text-slate-500">{hint}</span>
    </div>
  );
}
