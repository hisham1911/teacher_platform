/**
 * Gentle, penalty-free daily streak tracker for English Spark.
 * Celebrates consecutive days; after an absence, resets quietly to 1 with a warm welcome back.
 */
export const STUDENT_STREAK_STORAGE_KEY = 'esp_student_streak_v1';
export const STUDENT_STREAK_UPDATED_EVENT = 'esp:student-streak-updated';

export interface StudentStreakData {
  streak: number;
  lastDate: string; // YYYY-MM-DD
  isWelcomeBack: boolean;
  isFirstDay: boolean;
}

function formatLocalDay(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getYesterdayString(now: Date): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  return formatLocalDay(d);
}

function storageKeyFor(studentKey?: string): string {
  const clean = studentKey?.trim();
  return clean ? `${STUDENT_STREAK_STORAGE_KEY}_${clean}` : STUDENT_STREAK_STORAGE_KEY;
}

const canUseStorage = () => typeof localStorage !== 'undefined';

export function getStudentStreak(studentKey?: string): StudentStreakData {
  if (!canUseStorage()) {
    return {
      streak: 1,
      lastDate: formatLocalDay(new Date()),
      isWelcomeBack: false,
      isFirstDay: true,
    };
  }

  try {
    const raw = localStorage.getItem(storageKeyFor(studentKey));
    if (!raw) {
      return { streak: 1, lastDate: '', isWelcomeBack: false, isFirstDay: true };
    }
    const parsed = JSON.parse(raw) as Partial<StudentStreakData>;
    return {
      streak: typeof parsed.streak === 'number' && parsed.streak > 0 ? parsed.streak : 1,
      lastDate: typeof parsed.lastDate === 'string' ? parsed.lastDate : '',
      isWelcomeBack: Boolean(parsed.isWelcomeBack),
      isFirstDay: Boolean(parsed.isFirstDay),
    };
  } catch {
    return { streak: 1, lastDate: '', isWelcomeBack: false, isFirstDay: true };
  }
}

export function recordDailyVisit(
  studentKey?: string,
  now: Date = new Date(),
): StudentStreakData {
  const today = formatLocalDay(now);
  if (!canUseStorage()) {
    return { streak: 1, lastDate: today, isWelcomeBack: false, isFirstDay: true };
  }

  const yesterday = getYesterdayString(now);
  const current = getStudentStreak(studentKey);

  if (current.lastDate === today) {
    return current;
  }

  let nextStreak = 1;
  let isWelcomeBack = false;
  let isFirstDay = false;

  if (!current.lastDate) {
    nextStreak = 1;
    isFirstDay = true;
  } else if (current.lastDate === yesterday) {
    nextStreak = current.streak + 1;
  } else {
    nextStreak = 1;
    isWelcomeBack = true;
  }

  const nextData: StudentStreakData = {
    streak: nextStreak,
    lastDate: today,
    isWelcomeBack,
    isFirstDay,
  };

  try {
    localStorage.setItem(storageKeyFor(studentKey), JSON.stringify(nextData));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent(STUDENT_STREAK_UPDATED_EVENT, { detail: nextData }),
      );
    }
  } catch {
    // Storage unavailable
  }

  return nextData;
}
