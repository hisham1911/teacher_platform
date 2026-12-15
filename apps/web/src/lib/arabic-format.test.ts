import { describe, expect, it } from 'vitest';
import {
  formatActivitiesCount,
  formatActivitiesOfTotal,
  formatArabicDateTime,
  formatArabicLongDate,
  formatArabicShortDate,
  formatBadgesProgress,
  formatCharsCount,
  formatCompletedGrammar,
  formatCompletedListening,
  formatCompletedReading,
  formatCompletedWriting,
  formatConsecutiveDays,
  formatDays,
  formatMinutes,
  formatPerfectTimes,
  formatPoints,
  formatQuestionsCount,
  formatRemainingActivities,
  formatSeconds,
  formatStreakDays,
  formatTimeAgoArabic,
  formatWordsCount,
  getAvailableItemsLabel,
  getCompletedTileLabel,
  toWesternDigits,
} from './arabic-format';

describe('arabic-format', () => {
  it('converts Arabic-Indic and Eastern Arabic digits to Western digits', () => {
    expect(toWesternDigits('١٤ ديسمبر ٢٠٢٦ — ٤ أرقام ٦٠')).toBe('14 ديسمبر 2026 — 4 أرقام 60');
  });

  it('formats dates using Western digits only', () => {
    const longDate = formatArabicLongDate('2026-12-14T10:00:00.000Z');
    const shortDate = formatArabicShortDate('2026-12-14T10:00:00.000Z');
    const dateTime = formatArabicDateTime('2026-12-14T10:00:00.000Z');

    for (const output of [longDate, shortDate, dateTime]) {
      expect(output).not.toMatch(/[\u0660-\u0669\u06F0-\u06F9]/);
      expect(output).toMatch(/\d/);
    }
    expect(formatArabicLongDate(null)).toBe('—');
    expect(formatArabicDateTime(undefined)).toBe('غير مسجل');
  });

  it('formats days, streak days, consecutive days, and points with proper Arabic agreement', () => {
    expect(formatDays(0)).toBe('0 أيام');
    expect(formatDays(1)).toBe('يوم واحد');
    expect(formatDays(2)).toBe('يومان');
    expect(formatDays(3)).toBe('3 أيام');
    expect(formatDays(11)).toBe('11 يوماً');

    expect(formatActivitiesCount(0)).toBe('0 أنشطة');
    expect(formatActivitiesCount(1)).toBe('نشاط واحد');
    expect(formatActivitiesCount(2)).toBe('نشاطان');
    expect(formatActivitiesCount(5)).toBe('5 أنشطة');
    expect(formatActivitiesCount(15)).toBe('15 نشاطاً');

    expect(formatStreakDays(0)).toBe('0 أيام مواظبة');
    expect(formatStreakDays(1)).toBe('يوم مواظبة واحد');
    expect(formatStreakDays(2)).toBe('يوما مواظبة');
    expect(formatStreakDays(5)).toBe('5 أيام مواظبة');
    expect(formatStreakDays(14)).toBe('14 يوماً من المواظبة');

    expect(formatConsecutiveDays(2)).toBe('يومان متتاليان');
    expect(formatConsecutiveDays(3)).toBe('3 أيام متتالية');
    expect(formatConsecutiveDays(12)).toBe('12 يوماً متتالياً');

    expect(formatPoints(0)).toBe('0 نقطة');
    expect(formatPoints(1)).toBe('نقطة واحدة');
    expect(formatPoints(2)).toBe('نقطتان');
    expect(formatPoints(5)).toBe('5 نقاط');
    expect(formatPoints(100)).toBe('100 نقطة');
    expect(formatPoints(10, { signed: true })).toBe('+10 نقاط');
    expect(formatPoints(80, { signed: true })).toBe('+80 نقطة');
  });

  it('formats remaining activities, totals, questions, time units, words, and chars cleanly', () => {
    expect(formatRemainingActivities(0)).toBe('مكتمل بالكامل');
    expect(formatRemainingActivities(1)).toBe('تبقّى نشاط واحد');
    expect(formatRemainingActivities(2)).toBe('تبقّى نشاطان');
    expect(formatRemainingActivities(3)).toBe('تبقّت 3 أنشطة');
    expect(formatRemainingActivities(28)).toBe('تبقّى 28 نشاطاً');
    expect(formatRemainingActivities(100)).toBe('تبقّى 100 نشاط');

    expect(formatActivitiesOfTotal(2, 30)).toBe('2 من 30 نشاطاً');
    expect(formatActivitiesOfTotal(2, 4)).toBe('2 من 4 أنشطة');

    expect(formatQuestionsCount(1)).toBe('سؤال واحد');
    expect(formatQuestionsCount(2)).toBe('سؤالان');
    expect(formatQuestionsCount(4)).toBe('4 أسئلة');
    expect(formatQuestionsCount(15)).toBe('15 سؤالاً');

    expect(formatMinutes(1)).toBe('دقيقة واحدة');
    expect(formatMinutes(2)).toBe('دقيقتان');
    expect(formatMinutes(5)).toBe('5 دقائق');
    expect(formatMinutes(15)).toBe('15 دقيقة');

    expect(formatSeconds(1)).toBe('ثانية واحدة');
    expect(formatSeconds(2)).toBe('ثانيتان');
    expect(formatSeconds(5)).toBe('5 ثوانٍ');
    expect(formatSeconds(60)).toBe('60 ثانية');

    expect(formatWordsCount(1)).toBe('كلمة واحدة');
    expect(formatWordsCount(2)).toBe('كلمتان');
    expect(formatWordsCount(4)).toBe('4 كلمات');
    expect(formatCharsCount(2)).toBe('حرفان');
    expect(formatCharsCount(12)).toBe('12 حرفاً');
  });

  it('formats badge progress and SkillIndexHero labels without agreement errors', () => {
    expect(formatCompletedGrammar(1)).toBe('أتممتِ قاعدة واحدة');
    expect(formatCompletedGrammar(2)).toBe('أتممتِ قاعدتين');
    expect(formatCompletedGrammar(4)).toBe('أتممتِ 4 قواعد');
    expect(formatCompletedGrammar(11)).toBe('أتممتِ 11 قاعدة');

    expect(formatCompletedReading(1)).toBe('أتممتِ نصاً واحداً');
    expect(formatCompletedReading(2)).toBe('أتممتِ نصّين');
    expect(formatCompletedReading(3)).toBe('أتممتِ 3 نصوص');

    expect(formatCompletedListening(1)).toBe('أتممتِ مقطعاً واحداً');
    expect(formatCompletedListening(2)).toBe('أتممتِ مقطعين');
    expect(formatCompletedListening(7)).toBe('أتممتِ 7 مقاطع');

    expect(formatCompletedWriting(1)).toBe('أنجزتِ تدريباً واحداً');
    expect(formatCompletedWriting(2)).toBe('أنجزتِ تدريبين');
    expect(formatCompletedWriting(6)).toBe('أنجزتِ 6 تدريبات');

    expect(formatPerfectTimes(1)).toBe('حققتِها مرة واحدة');
    expect(formatPerfectTimes(2)).toBe('حققتِها مرتين');
    expect(formatPerfectTimes(3)).toBe('حققتِها 3 مرات');

    expect(formatBadgesProgress(4, 10)).toBe('4 من 10 أوسمة مكتسبة');

    expect(getAvailableItemsLabel(3, 'reading')).toBe('نصوص متاحة');
    expect(getAvailableItemsLabel(7, 'listening')).toBe('أنشطة متاحة');
    expect(getAvailableItemsLabel(6, 'writing')).toBe('تدريبات متاحة');
    expect(getAvailableItemsLabel(10, 'grammar')).toBe('قواعد متاحة');

    expect(getCompletedTileLabel(1, false)).toBe('منجز بنجاح');
    expect(getCompletedTileLabel(2, false)).toBe('منجزان بنجاح');
    expect(getCompletedTileLabel(3, false)).toBe('منجزة بنجاح');
    expect(getCompletedTileLabel(1, true)).toBe('مكتملة بنجاح');
  });

  it('formats relative time with Western digits', () => {
    const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    expect(formatTimeAgoArabic(fiveMinAgo)).toBe('منذ 5 دقائق');
    const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();
    expect(formatTimeAgoArabic(twoDaysAgo)).toBe('منذ يومين');
  });
});
