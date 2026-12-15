/**
 * Student identity panel for English Spark (preparatory & secondary only).
 * Supports creating a profile (generating ESP-XXXX-XXXX + 4-digit PIN),
 * editing name/grade, restoring on another device, and safely hiding from this device.
 */
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import {
  ArrowLeft,
  BadgeCheck,
  Copy,
  Flame,
  KeyRound,
  Medal,
  Pencil,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserRound,
  X,
} from 'lucide-react';
import {
  clearStudentIdentity,
  DEFAULT_STUDENT_GRADE,
  getStudentIdentity,
  restoreStudentIdentity,
  saveStudentIdentity,
  STUDENT_GRADE_OPTIONS,
  STUDENT_IDENTITY_UPDATED_EVENT,
  type StudentIdentity,
} from '../../data/api-client/student-identity-client';
import { useStudentProgressSummary } from '../../features/progress/use-student-progress';

export function StudentIdentityPanel({
  className = '',
  showProfileLink = false,
}: {
  className?: string;
  showProfileLink?: boolean;
}) {
  const summary = useStudentProgressSummary();
  const [identity, setIdentity] = useState<StudentIdentity | null>(() =>
    getStudentIdentity(),
  );
  const [name, setName] = useState(identity?.name ?? '');
  const [grade, setGrade] = useState(identity?.grade ?? DEFAULT_STUDENT_GRADE);
  const [keyInput, setKeyInput] = useState('');
  const [restorePin, setRestorePin] = useState('');
  const [editing, setEditing] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [confirmHide, setConfirmHide] = useState(false);
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(
    null,
  );
  const [copied, setCopied] = useState<'key' | 'pin' | null>(null);

  const refreshIdentity = useCallback(() => {
    setIdentity(getStudentIdentity());
  }, []);

  useEffect(() => {
    refreshIdentity();
    window.addEventListener(STUDENT_IDENTITY_UPDATED_EVENT, refreshIdentity);
    return () =>
      window.removeEventListener(STUDENT_IDENTITY_UPDATED_EVENT, refreshIdentity);
  }, [refreshIdentity]);

  useEffect(() => {
    if (!identity) return;
    setName(identity.name);
    setGrade(identity.grade);
  }, [identity]);

  const showMessage = (tone: 'ok' | 'error', text: string) => {
    setMessage({ tone, text });
  };

  const handleCreate = (event: FormEvent) => {
    event.preventDefault();
    if (name.trim().split(/\s+/).length < 2) {
      showMessage('error', 'اكتبي اسمكِ الثنائي على الأقل ليظهر بوضوح في ملفكِ.');
      return;
    }
    const created = saveStudentIdentity({ name, grade });
    setIdentity(created);
    setEditing(false);
    setConfirmHide(false);
    showMessage(
      'ok',
      'تم إنشاء ملفكِ وتوليد مفتاح الطالبة ورمز الدخول الرباعي. احتفظي بهما للاستعادة من أي جهاز.',
    );
  };

  const handleSaveEdit = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      showMessage('error', 'اسم الطالبة مطلوب.');
      return;
    }
    const updated = saveStudentIdentity({ name, grade });
    setIdentity(updated);
    setEditing(false);
    showMessage('ok', 'تم تحديث بيانات ملفكِ بنجاح.');
  };

  const handleRestore = async (event: FormEvent) => {
    event.preventDefault();
    setRestoring(true);
    try {
      const result = await restoreStudentIdentity(keyInput, restorePin);
      if (!result.ok) {
        showMessage('error', result.error);
        return;
      }
      setIdentity(result.identity);
      setKeyInput('');
      setRestorePin('');
      setConfirmHide(false);
      showMessage('ok', 'تمت استعادة ملفكِ وإنجازاتكِ بنجاح.');
    } catch {
      showMessage(
        'error',
        'تعذّرت الاستعادة الآن، تحققي من الاتصال بالإنترنت وحاولي مرة أخرى.',
      );
    } finally {
      setRestoring(false);
    }
  };

  const copyValue = async (value: string, kind: 'key' | 'pin') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(kind);
      window.setTimeout(() => setCopied(null), 2000);
    } catch {
      showMessage('error', 'تعذّر النسخ التلقائي، يمكنكِ تحديد الرمز ونسخه يدوياً.');
    }
  };

  const handleConfirmHide = () => {
    clearStudentIdentity();
    setIdentity(null);
    setName('');
    setGrade(DEFAULT_STUDENT_GRADE);
    setKeyInput('');
    setRestorePin('');
    setConfirmHide(false);
    showMessage('ok', 'تم إخفاء الملف من هذا الجهاز. يمكنكِ استعادته بالمفتاح والرمز في أي وقت.');
  };

  return (
    <section
      className={`overflow-hidden rounded-3xl border border-violet-200/80 bg-white shadow-sm ${className}`}
      dir="rtl"
    >
      <div className="relative overflow-hidden border-b border-violet-100 bg-gradient-to-l from-violet-50 via-white to-amber-50/50 p-4 sm:p-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-10 -top-10 h-32 w-32 rounded-full bg-violet-300/20 blur-2xl"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-700 text-white shadow-md shadow-violet-600/20">
              <UserRound className="h-5 w-5 shrink-0" />
            </span>
            <div>
              <h3 className="flex flex-wrap items-center gap-2 text-base font-black leading-snug text-slate-950 sm:text-lg">
                <span>ملف الطالبة</span>
                {identity && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-800">
                    <BadgeCheck className="h-3 w-3 shrink-0" />
                    <span>مفعّل</span>
                  </span>
                )}
              </h3>
              <p className="mt-0.5 text-xs font-semibold text-slate-500">
                اسمكِ ومفتاحكِ يحفظان نقاطكِ وأوسمتكِ دون الحاجة إلى كود من المعلمة.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        {message && (
          <p
            role="status"
            className={`rounded-xl border p-3 text-xs font-bold ${
              message.tone === 'ok'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-rose-200 bg-rose-50 text-rose-800'
            }`}
          >
            {message.text}
          </p>
        )}

        {!identity ? (
          <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr]">
            <form onSubmit={handleCreate} className="space-y-3">
              <label className="block">
                <span className="mb-1 block text-xs font-black text-slate-700">
                  اسم الطالبة
                </span>
                <input
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="مثال: سارة بنت خالد"
                  required
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-800 placeholder:text-slate-400 focus:border-violet-400 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-violet-100"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-black text-slate-700">الصف الدراسي</span>
                <select
                  value={grade}
                  onChange={(event) => setGrade(event.target.value)}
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
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-700 to-indigo-700 px-4 py-2.5 text-xs font-black text-white shadow-md shadow-violet-700/20 transition hover:from-violet-800 hover:to-indigo-800"
              >
                <Sparkles className="h-4 w-4 shrink-0" />
                <span>إنشاء ملفي وحفظ إنجازاتي</span>
              </button>
              <p className="text-[11px] font-semibold leading-5 text-slate-400">
                سيتم توليد مفتاح طالبة بصيغة <span dir="ltr">ESP-XXXX-XXXX</span> ورمز دخول من ٤
                أرقام فور الإنشاء.
              </p>
            </form>

            <form
              onSubmit={handleRestore}
              className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
            >
              <p className="flex items-center gap-1.5 text-xs font-black text-slate-800">
                <KeyRound className="h-4 w-4 shrink-0 text-violet-600" />
                <span>استعادة ملف من جهاز آخر</span>
              </p>
              <label className="block">
                <span className="mb-1 block text-[11px] font-bold text-slate-600">
                  مفتاح الطالبة
                </span>
                <input
                  type="text"
                  value={keyInput}
                  onChange={(event) => setKeyInput(event.target.value)}
                  placeholder="ESP-XXXX-XXXX"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-mono text-xs font-bold text-slate-800 placeholder:font-sans placeholder:text-slate-400 focus:border-violet-400 focus:outline-hidden"
                  dir="ltr"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[11px] font-bold text-slate-600">
                  رمز الدخول (٤ أرقام)
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={restorePin}
                  onChange={(event) => setRestorePin(event.target.value)}
                  placeholder="1234"
                  maxLength={4}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold tracking-[0.4em] text-slate-800 placeholder:tracking-normal placeholder:text-slate-400 focus:border-violet-400 focus:outline-hidden"
                  dir="ltr"
                />
              </label>
              <button
                type="submit"
                disabled={restoring}
                className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-violet-200 bg-white px-3 py-2 text-xs font-black text-violet-800 transition hover:bg-violet-50 disabled:opacity-50"
              >
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>{restoring ? 'جاري الاستعادة...' : 'استعادة ملفي'}</span>
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid gap-3 lg:grid-cols-[1.2fr_1fr]">
              <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
                {editing ? (
                  <form onSubmit={handleSaveEdit} className="space-y-3">
                    <input
                      type="text"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      aria-label="اسم الطالبة"
                      className="w-full rounded-xl border border-violet-300 bg-white px-3 py-2 text-xs font-black text-slate-900 focus:outline-hidden"
                    />
                    <select
                      value={grade}
                      onChange={(event) => setGrade(event.target.value)}
                      aria-label="الصف الدراسي"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700"
                    >
                      {STUDENT_GRADE_OPTIONS.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        className="rounded-lg bg-violet-700 px-3.5 py-2 text-xs font-black text-white hover:bg-violet-800"
                      >
                        حفظ التعديل
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditing(false)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-black text-slate-600"
                      >
                        <X className="h-3.5 w-3.5 shrink-0" />
                        <span>إلغاء</span>
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-black text-slate-950">{identity.name}</p>
                        <p className="mt-0.5 text-xs font-semibold text-slate-500">
                          {identity.grade}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEditing(true)}
                        title="تعديل الاسم أو الصف"
                        aria-label="تعديل بيانات الطالبة"
                        className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-500 transition cursor-pointer hover:text-violet-700"
                      >
                        <Pencil className="h-3.5 w-3.5 shrink-0" />
                      </button>
                    </div>

                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      <SecretRow
                        label="مفتاح الطالبة"
                        value={identity.studentKey}
                        copied={copied === 'key'}
                        onCopy={() => void copyValue(identity.studentKey, 'key')}
                      />
                      <SecretRow
                        label="رمز الدخول"
                        value={identity.pin}
                        copied={copied === 'pin'}
                        onCopy={() => void copyValue(identity.pin, 'pin')}
                      />
                    </div>
                    <p className="mt-2.5 text-[11px] font-semibold leading-5 text-slate-400">
                      احتفظي بمفتاحكِ ورمز الدخول لاستعادة تقدمكِ عند فتح المنصة من جهاز آخر.
                    </p>
                  </>
                )}
              </div>

              <div className="flex flex-col justify-between rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 via-white to-violet-50/60 p-4">
                <div>
                  <p className="flex items-center gap-1.5 text-[11px] font-black text-amber-900">
                    <Trophy className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                    <span>ملخص إنجازاتكِ المباشر</span>
                  </p>
                  <p className="mt-2 flex items-baseline gap-1.5">
                    <span className="text-2xl font-black tabular-nums text-violet-900">
                      {summary.points}
                    </span>
                    <span className="text-xs font-bold text-slate-600">نقطة</span>
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px] font-black">
                    <span className="rounded-lg border border-violet-100 bg-white/90 px-2.5 py-1 text-violet-900">
                      {summary.completedCount} من {summary.totalActivities} نشاطاً
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-white/90 px-2.5 py-1 text-amber-900">
                      <Medal className="h-3 w-3 shrink-0 text-amber-500" />
                      <span>{summary.goldMedals} ذهبية</span>
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white/90 px-2.5 py-1 text-slate-700">
                      <Medal className="h-3 w-3 shrink-0 text-slate-400" />
                      <span>{summary.silverMedals} فضية</span>
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg border border-orange-200 bg-white/90 px-2.5 py-1 text-orange-800">
                      <Flame className="h-3 w-3 shrink-0 text-orange-500" />
                      <span>{summary.streak.streak} يوم</span>
                    </span>
                  </div>
                </div>

                {showProfileLink ? (
                  <Link
                    to="/profile"
                    className="mt-4 inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-violet-700 px-3.5 py-2 text-xs font-black text-white shadow-xs transition hover:bg-violet-800"
                  >
                    <span>افتحي ملفكِ الكامل</span>
                    <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
                  </Link>
                ) : (
                  <p className="mt-3 text-[11px] font-semibold leading-5 text-slate-500">
                    أكملي الأنشطة والاختبارات في الأقسام لترتفع نقاطكِ وتُفتح الأوسمة تلقائياً.
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5">
              <p className="text-[11px] font-semibold text-slate-500">
                يُحفظ التقدم تلقائياً على هذا الجهاز ويُزامن سحابياً عند توفر الاتصال.
              </p>
              {!confirmHide ? (
                <button
                  type="button"
                  onClick={() => setConfirmHide(true)}
                  className="inline-flex min-h-9 items-center px-2 py-1 text-xs font-black text-rose-600 transition hover:text-rose-700"
                >
                  إخفاء الملف من هذا الجهاز
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold text-rose-700">
                    هل أنتِ متأكدة؟ يمكنكِ استعادته لاحقاً بالمفتاح والرمز.
                  </span>
                  <button
                    type="button"
                    onClick={handleConfirmHide}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 text-[11px] font-black text-white hover:bg-rose-700"
                  >
                    نعم، إخفاء الملف
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmHide(false)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-black text-slate-600 hover:bg-slate-100"
                  >
                    تراجع
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function SecretRow({
  label,
  value,
  copied,
  onCopy,
}: {
  label: string;
  value: string;
  copied: boolean;
  onCopy: () => void;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2">
      <span className="block text-[10px] font-black text-slate-400">{label}</span>
      <span className="mt-0.5 flex items-center justify-between gap-1">
        <span className="truncate font-mono text-xs font-black text-slate-800" dir="ltr">
          {value}
        </span>
        <button
          type="button"
          onClick={onCopy}
          title={`نسخ ${label}`}
          aria-label={`نسخ ${label}`}
          className="inline-flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-md p-1.5 text-slate-400 transition cursor-pointer hover:bg-slate-50 hover:text-violet-700"
        >
          {copied ? (
            <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
          ) : (
            <Copy className="h-3.5 w-3.5 shrink-0" />
          )}
        </button>
      </span>
    </div>
  );
}
