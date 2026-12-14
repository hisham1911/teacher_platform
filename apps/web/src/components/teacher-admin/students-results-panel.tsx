/**
 * Unified Students, Progress, and Results panel for the English Spark Teacher Dashboard.
 * Consumes normalized data from `teacher-overview-client`.
 */
import { Fragment, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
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
import type {
  TeacherAttemptCategory,
  TeacherOverview,
  TeacherOverviewAttempt,
  TeacherOverviewStudent,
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

function clampPercent(value: number | undefined): number {
  return Math.min(100, Math.max(0, Math.round(value || 0)));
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
  if (!value) return '—';
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleDateString('ar-SA') : '—';
}

function formatDateTime(value?: string): string {
  if (!value) return 'غير مسجل';
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleString('ar-SA') : 'غير مسجل';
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

  const visibleStudents = useMemo(() => {
    const base = overview.students.filter(
      (student) => !student.studentKey.startsWith('local:'),
    );
    const query = studentSearch.trim();
    if (!query) return base;
    return base.filter(
      (student) =>
        matchesText(student.name, query) ||
        matchesText(student.studentKey, query) ||
        matchesText(student.grade, query),
    );
  }, [overview.students, studentSearch]);

  const filterCounts = useMemo(() => {
    const counts = new Map<LogFilter, number>();
    for (const { id } of logFilters) counts.set(id, 0);
    for (const attempt of overview.attempts) {
      counts.set('all', (counts.get('all') ?? 0) + 1);
      for (const { id } of logFilters) {
        if (id !== 'all' && matchesLogFilter(attempt, id)) {
          counts.set(id, (counts.get(id) ?? 0) + 1);
        }
      }
    }
    return counts;
  }, [overview.attempts]);

  const visibleAttempts = useMemo(() => {
    const query = logSearch.trim();
    return overview.attempts.filter((attempt) => {
      if (!matchesLogFilter(attempt, filter)) return false;
      if (!query) return true;
      return (
        matchesText(attempt.studentName, query) ||
        matchesText(attempt.studentGrade, query) ||
        matchesText(attempt.activityTitle, query)
      );
    });
  }, [overview.attempts, filter, logSearch]);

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

  const exportCsv = () => {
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
    const rows = visibleAttempts.map((attempt) => [
      `"${attempt.studentName}"`,
      `"${attempt.studentGrade || '—'}"`,
      `"${categoryLabels[attempt.category]}"`,
      `"${attempt.activityTitle}"`,
      String(attempt.score),
      String(attempt.total),
      `"${clampPercent(attempt.percentage)}%"`,
      `"${gradeLabel(clampPercent(attempt.percentage))}"`,
      `"${formatDate(attempt.createdAt)}"`,
    ]);
    const csv =
      '\ufeff' + [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const url = URL.createObjectURL(
      new Blob([csv], { type: 'text/csv;charset=utf-8;' }),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = `student_results_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    notify('تم تصدير كشف الدرجات بصيغة Excel (CSV) بنجاح! 📊');
  };

  return (
    <section className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <SummaryCard
          label="الطالبات المسجلات"
          value={overview.stats.studentsCount}
          hint="سجلات الطالبات المعتمدة"
          tone="violet"
        />
        <SummaryCard
          label="إجمالي المحاولات"
          value={overview.stats.attemptsCount}
          hint="عبر الدروس والمسابقات"
          tone="sky"
        />
        <SummaryCard
          label="متوسط الإتقان"
          value={`${overview.stats.averageMastery}%`}
          hint="متوسط نسب المحاولات"
          tone="emerald"
        />
        <SummaryCard
          label="مجموع النقاط"
          value={overview.stats.totalPoints}
          hint="نقاط المهارات والتحديات"
          tone="amber"
        />
      </div>

      {/* جدول الطالبات وتقدّمهن */}
      <div className="w-full max-w-full overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-black text-slate-950 sm:text-base">
              <Users className="h-4 w-4 shrink-0 text-violet-600" />
              <span>الطالبات والتقدّم</span>
              <span className="rounded-full border border-violet-200 bg-violet-50 px-2 py-0.5 text-[10px] font-black text-violet-800">
                مصدر موحّد
              </span>
            </h3>
            <p className="mt-0.5 text-[11px] font-semibold text-slate-500">
              ملف كل طالبة، نقاطها، أوسمتها، وتقدّمها في محاور English Spark.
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

        <div className="mt-4 w-full max-w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200">
          <table className="w-full min-w-[780px] border-collapse text-right text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 font-black text-slate-500">
                <th className="p-3">الطالبة</th>
                <th className="p-3">الصف</th>
                <th className="p-3">النقاط</th>
                <th className="p-3">الأنشطة المكتملة</th>
                <th className="p-3">الأوسمة</th>
                <th className="p-3">آخر نشاط</th>
                <th className="p-3 text-center">إجراءات</th>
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
                    لا توجد سجلات طالبات مطابقة حتى الآن
                  </td>
                </tr>
              ) : (
                visibleStudents.map((student) => {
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
                              <span className="font-black text-slate-900">
                                {student.name}
                              </span>
                              <span
                                className="font-mono text-[10px] text-slate-400"
                                dir="ltr"
                              >
                                {student.studentKey}
                              </span>
                            </div>
                          )}
                        </td>
                        <td className="p-3 font-semibold text-slate-700">
                          {student.grade || '—'}
                        </td>
                        <td className="p-3 font-black text-amber-900">
                          {student.points} نقطة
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
                        <td className="p-3">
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
                                title={
                                  isExpanded ? 'إخفاء التفاصيل' : 'عرض تفاصيل النتائج'
                                }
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
                        <tr>
                          <td colSpan={7} className="bg-slate-50/70 p-3.5">
                            <StudentExpandedDetails student={student} />
                          </td>
                        </tr>
                      ) : null}
                    </Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* سجل النتائج العام */}
      <div className="w-full max-w-full overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-black text-slate-950 sm:text-base">
              <Trophy className="h-4 w-4 shrink-0 text-amber-600" />
              <span>سجل النتائج العام</span>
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
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-black text-white shadow-xs transition hover:bg-emerald-700"
            >
              <FileSpreadsheet className="h-4 w-4 shrink-0" />
              <span>تصدير لملف Excel (CSV)</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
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
          id="teacher-results-print"
          className="mt-4 w-full max-w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200"
        >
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
                {onDeleteAttempt ? <th className="p-3 text-center">إجراءات</th> : null}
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
                    لا توجد نتائج مطابقة حتى الآن
                  </td>
                </tr>
              ) : (
                visibleAttempts.map((attempt) => {
                  const percentage = clampPercent(attempt.percentage);
                  const isConfirmingAttempt = confirmDeleteAttemptId === attempt.id;
                  const isBusyAttempt = busyAttemptId === attempt.id;
                  return (
                    <tr key={attempt.id} className="hover:bg-slate-50">
                      <td className="p-3 font-black text-slate-900">
                        {attempt.studentName}
                      </td>
                      <td className="p-3 font-semibold text-slate-700">
                        {attempt.studentGrade || '—'}
                      </td>
                      <td className="p-3 font-bold text-violet-900">
                        {categoryLabels[attempt.category]}
                      </td>
                      <td className="p-3 font-bold text-indigo-900">
                        {attempt.activityTitle}
                      </td>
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
                        <td className="p-3 text-center">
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
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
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
            <span className="tabular-nums text-violet-800">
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
