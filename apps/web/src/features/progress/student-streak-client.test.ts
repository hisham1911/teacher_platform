import { beforeEach, describe, expect, it } from 'vitest';
import { getStudentStreak, recordDailyVisit } from './student-streak-client';

describe('student-streak-client', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('returns 0 streak for a visitor with no studentKey and does not write to storage', () => {
    expect(getStudentStreak().streak).toBe(0);
    expect(recordDailyVisit().streak).toBe(0);
    expect(localStorage.length).toBe(0);
  });

  it('starts at 1 on the first day and stays idempotent on repeat visits the same day', () => {
    const day1 = new Date(2026, 11, 10, 10, 0, 0);
    const first = recordDailyVisit('ESP-AAA-1111', day1);
    expect(first.streak).toBe(1);
    expect(first.isFirstDay).toBe(true);
    expect(first.isWelcomeBack).toBe(false);

    const sameDayLater = new Date(2026, 11, 10, 20, 0, 0);
    const second = recordDailyVisit('ESP-AAA-1111', sameDayLater);
    expect(second.streak).toBe(1);
    expect(getStudentStreak('ESP-AAA-1111').lastDate).toBe('2026-12-10');
  });

  it('increments streak on consecutive days and resets gently after a gap', () => {
    recordDailyVisit('ESP-AAA-1111', new Date(2026, 11, 10, 12, 0, 0));
    const day2 = recordDailyVisit('ESP-AAA-1111', new Date(2026, 11, 11, 9, 0, 0));
    expect(day2.streak).toBe(2);
    expect(day2.isWelcomeBack).toBe(false);

    const day3 = recordDailyVisit('ESP-AAA-1111', new Date(2026, 11, 12, 14, 0, 0));
    expect(day3.streak).toBe(3);

    // Missed Dec 13 -> returns Dec 14
    const afterGap = recordDailyVisit('ESP-AAA-1111', new Date(2026, 11, 14, 14, 0, 0));
    expect(afterGap.streak).toBe(1);
    expect(afterGap.isWelcomeBack).toBe(true);
  });

  it('isolates streaks per studentKey', () => {
    recordDailyVisit('ESP-ONE-1111', new Date(2026, 11, 10));
    recordDailyVisit('ESP-ONE-1111', new Date(2026, 11, 11));
    const other = recordDailyVisit('ESP-TWO-2222', new Date(2026, 11, 11));

    expect(getStudentStreak('ESP-ONE-1111').streak).toBe(2);
    expect(other.streak).toBe(1);
  });
});
