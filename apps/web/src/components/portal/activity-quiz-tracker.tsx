/**
 * Wraps InlineQuiz for grammar, reading, and listening activities so finishing
 * automatically records English Spark points, medals, and streak to the student profile.
 */
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { AlertTriangle, ArrowLeft, Sparkles, Star, UserRound } from 'lucide-react';
import {
  recordActivityCompletion,
  type RecordedActivityCompletion,
} from '../../data/api-client/activity-rewards-client';
import { studentResultsClient } from '../../data/api-client/guestbook-client';
import {
  DEFAULT_STUDENT_GRADE,
  getStudentIdentity,
  saveStudentIdentity,
  STUDENT_GRADE_OPTIONS,
} from '../../data/api-client/student-identity-client';
import type { QuizQuestion } from '../../data/content/types';
import { computeSkillActivityPoints } from '../../features/progress/spark-points';
import { useStudentIdentity } from '../../features/progress/use-student-progress';
import { ActivityAchievementCard } from './activity-achievement-card';
import { InlineQuiz, type QuizCompletionResult } from './inline-quiz';

export type SkillQuizAxis = 'grammar' | 'reading' | 'listening';

interface ActivityQuizTrackerProps {
  activitySlug: string;
  activityTitle: string;
  axis: SkillQuizAxis;
  questions: QuizQuestion[];
}

export function ActivityQuizTracker({
  activitySlug,
  activityTitle,
  axis,
  questions,
}: ActivityQuizTrackerProps) {
  const identity = useStudentIdentity();
  const [completion, setCompletion] = useState<QuizCompletionResult | null>(null);
  const [recorded, setRecorded] = useState<RecordedActivityCompletion | null>(null);
  const [nameInput, setNameInput] = useState(() => getStudentIdentity()?.name ?? '');
  const [gradeInput, setGradeInput] = useState(
    () => getStudentIdentity()?.grade ?? DEFAULT_STUDENT_GRADE,
  );
  const [nameError, setNameError] = useState<string | null>(null);

  const saveCompletion = (
    studentName: string,
    studentGrade: string,
    quizResult: QuizCompletionResult,
  ) => {
    const cleanName = studentName.trim();
    if (!cleanName) return;

    const identity =
      getStudentIdentity() ?? saveStudentIdentity({ name: cleanName, grade: studentGrade });
    const attemptPoints = computeSkillActivityPoints(quizResult.percentage);

    const outcome = recordActivityCompletion({
      axis,
      activitySlug,
      activityTitle,
      score: quizResult.score,
      total: quizResult.total,
      percentage: quizResult.percentage,
      points: attemptPoints,
      studentName: identity.name,
      studentGrade: identity.grade,
    });
    setRecorded(outcome);

    void studentResultsClient.recordResult({
      studentName: identity.name,
      studentKey: identity.studentKey,
      studentGrade: identity.grade,
      category: axis,
      activityTitle,
      score: quizResult.score,
      totalQuestions: quizResult.total,
    });
  };

  const handleComplete = (quizResult: QuizCompletionResult) => {
    setCompletion(quizResult);
    setRecorded(null);
    setNameError(null);
    const identity = getStudentIdentity();
    if (identity) {
      saveCompletion(identity.name, identity.grade, quizResult);
    }
  };

  const handleCreateProfileSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (nameInput.trim().split(/\s+/).length < 2) {
      setNameError('اكتبي اسمكِ الثنائي على الأقل لحفظ نقاطكِ في ملفكِ.');
      return;
    }
    setNameError(null);
    if (completion) {
      saveCompletion(nameInput, gradeInput, completion);
    }
  };

  const handleRestart = () => {
    setCompletion(null);
    setRecorded(null);
    setNameError(null);
  };

  return (
    <div className="space-y-4">
      {!identity && !recorded && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-2xl border border-amber-300 bg-amber-50/95 p-4 text-amber-950 shadow-2xs sm:flex-row sm:items-center sm:justify-between"
          dir="rtl"
        >
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white shadow-xs">
              <AlertTriangle className="h-5 w-5 shrink-0" />
            </span>
            <div>
              <p className="text-xs font-black sm:text-sm">
                تنبيه: نقاطكِ وتقدّمكِ لن تُحفظ بدون ملف طالبة
              </p>
              <p className="mt-0.5 text-[11px] font-semibold leading-5 text-amber-900">
                يمكنكِ تجربة الأسئلة الآن، لكن لن يُحتسب النشاط في رصيدكِ أو محاوركِ إلا بعد إنشاء ملفكِ (أو استعادته) من صفحة الملف الشخصي أو بعد إنهاء الاختبار.
              </p>
            </div>
          </div>
          <Link
            to="/profile"
            className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-black text-white shadow-xs transition hover:bg-amber-700"
          >
            <span>إنشاء أو استعادة ملفي الآن</span>
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
          </Link>
        </div>
      )}

      <InlineQuiz
        questions={questions}
        contextType={axis}
        compactFinished={Boolean(recorded)}
        hasProfile={Boolean(identity)}
        onComplete={handleComplete}
        onRestart={handleRestart}
      />

      {completion && !recorded && (
        <form
          onSubmit={handleCreateProfileSubmit}
          className="rounded-3xl border-2 border-amber-300 bg-gradient-to-br from-amber-50/90 via-white to-violet-50/40 p-5 shadow-sm sm:p-6"
          dir="rtl"
        >
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500 text-white shadow-sm">
              <Star className="h-5 w-5 shrink-0" />
            </span>
            <div>
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-100 px-2.5 py-0.5 text-[10px] font-black text-amber-900">
                <AlertTriangle className="h-3 w-3 shrink-0" />
                <span>النتيجة غير محفوظة بعد</span>
              </span>
              <h3 className="mt-1.5 text-base font-black text-slate-950 sm:text-lg">
                أحسنتِ! احفظي نقاطكِ في ملف الطالبة الآن حتى لا تضيع
              </h3>
              <p className="mt-1 text-xs font-semibold text-slate-600">
                سجّلي اسمكِ وصفكِ مرة واحدة الآن لتُحفظ نتيجتكِ ({completion.percentage}%) ويُنشأ
                مفتاحكِ الشخصي تلقائياً، أو{' '}
                <Link to="/profile" className="font-black text-violet-700 underline hover:text-violet-900">
                  استعيدي ملفكِ السابق بالمفتاح والرمز
                </Link>
                .
              </p>
            </div>
          </div>

          {nameError && (
            <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
              {nameError}
            </p>
          )}

          <div className="mt-4 grid gap-3 sm:grid-cols-[1.2fr_1fr_auto]">
            <label className="block">
              <span className="mb-1 block text-xs font-black text-slate-700">اسم الطالبة</span>
              <span className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5">
                <UserRound className="h-4 w-4 shrink-0 text-violet-600" />
                <input
                  value={nameInput}
                  onChange={(event) => setNameInput(event.target.value)}
                  placeholder="مثال: سارة بنت خالد"
                  required
                  className="w-full bg-transparent text-xs font-bold text-slate-900 outline-none"
                />
              </span>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-black text-slate-700">الصف</span>
              <select
                value={gradeInput}
                onChange={(event) => setGradeInput(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-700"
              >
                {STUDENT_GRADE_OPTIONS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="submit"
              className="inline-flex min-h-11 items-center justify-center gap-2 self-end rounded-xl bg-violet-700 px-5 text-xs font-black text-white shadow-sm transition hover:bg-violet-800"
            >
              <Sparkles className="h-4 w-4 shrink-0" />
              <span>حفظ النقاط في ملفي</span>
            </button>
          </div>
        </form>
      )}

      {completion && recorded && (
        <ActivityAchievementCard
          studentName={recorded.record.studentName}
          studentGrade={getStudentIdentity()?.grade}
          activityTitle={activityTitle}
          axis={axis}
          score={completion.score}
          total={completion.total}
          percentage={completion.percentage}
          points={recorded.attemptPoints}
          medal={recorded.attemptMedal}
          completedAt={recorded.record.completedAt}
          previousBest={recorded.previousBest}
        />
      )}
    </div>
  );
}

export default ActivityQuizTracker;
