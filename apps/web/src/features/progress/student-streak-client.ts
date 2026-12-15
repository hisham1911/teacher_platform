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

const EMPTY_STREAK: StudentStreakData = {
  streak: 0,
  lastDate: '',
  isWelcomeBack: false,
  isFirstDay: false,
};

export function getStudentStreak(studentKey?: string): StudentStreakData {
  const cleanKey = studentKey?.trim();
  if (!cleanKey || !canUseStorage()) {
    return { ...EMPTY_STREAK };
  }

  try {
    const raw = localStorage.getItem(storageKeyFor(cleanKey));
    if (!raw) {
      return { ...EMPTY_STREAK };
    }
    const parsed = JSON.parse(raw) as Partial<StudentStreakData>;
    return {
      streak: typeof parsed.streak === 'number' && parsed.streak > 0 ? parsed.streak : 0,
      lastDate: typeof parsed.lastDate === 'string' ? parsed.lastDate : '',
      isWelcomeBack: Boolean(parsed.isWelcomeBack),
      isFirstDay: Boolean(parsed.isFirstDay),
    };
  } catch {
    return { ...EMPTY_STREAK };
  }
}

export function recordDailyVisit(
  studentKey?: string,
  now: Date = new Date(),
): StudentStreakData {
  const cleanKey = studentKey?.trim();
  if (!cleanKey || !canUseStorage()) {
    return { ...EMPTY_STREAK };
  }

  const today = formatLocalDay(now);
  const yesterday = getYesterdayString(now);
  const current = getStudentStreak(cleanKey);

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
    localStorage.setItem(storageKeyFor(cleanKey), JSON.stringify(nextData));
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
