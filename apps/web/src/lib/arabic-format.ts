/**
 * Centralized Arabic counting, agreement, and Western-digit formatting helpers for English Spark.
 */

const ARABIC_INDIC_DIGIT_MAP: Record<string, string> = {
  '\u0660': '0',
  '\u0661': '1',
  '\u0662': '2',
  '\u0663': '3',
  '\u0664': '4',
  '\u0665': '5',
  '\u0666': '6',
  '\u0667': '7',
  '\u0668': '8',
  '\u0669': '9',
  '\u06F0': '0',
  '\u06F1': '1',
  '\u06F2': '2',
  '\u06F3': '3',
  '\u06F4': '4',
  '\u06F5': '5',
  '\u06F6': '6',
  '\u06F7': '7',
  '\u06F8': '8',
  '\u06F9': '9',
};

export function toWesternDigits(text: string): string {
  return text.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (ch) => ARABIC_INDIC_DIGIT_MAP[ch] ?? ch);
}

export function formatNumber(value: number): string {
  const safe = Number.isFinite(value) ? Math.round(value) : 0;
  return safe.toLocaleString('en-US');
}

function parseValidDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isFinite(date.getTime()) ? date : null;
}

export function formatArabicLongDate(value: string | Date | null | undefined): string {
  const date = parseValidDate(value);
  if (!date) return '—';
  return toWesternDigits(
    new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { dateStyle: 'long' }).format(date),
  );
}

export function formatArabicShortDate(value: string | Date | null | undefined): string {
  const date = parseValidDate(value);
  if (!date) return '—';
  return toWesternDigits(
    new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date),
  );
}

export function formatArabicDateTime(
  value: string | Date | null | undefined,
  fallback = 'غير مسجل',
): string {
  const date = parseValidDate(value);
  if (!date) return fallback;
  return toWesternDigits(
    new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date),
  );
}

export interface ArabicNounForms {
  zero: string;
  one: string;
  two: string;
  few: string;
  many: string;
  hundred: string;
}

function toSafeCount(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0;
}

export function getArabicCountNoun(value: number, forms: ArabicNounForms): string {
  const safe = toSafeCount(value);
  if (safe === 0) return forms.zero;
  if (safe === 1) return forms.one;
  if (safe === 2) return forms.two;
  const mod100 = safe % 100;
  if (mod100 >= 3 && mod100 <= 10) return forms.few;
  if (mod100 >= 11 && mod100 <= 99) return forms.many;
  return forms.hundred;
}

export function formatArabicCount(value: number, forms: ArabicNounForms): string {
  const safe = toSafeCount(value);
  if (safe === 0) return forms.zero;
  if (safe === 1) return forms.one;
  if (safe === 2) return forms.two;
  return `${formatNumber(safe)} ${getArabicCountNoun(safe, forms)}`;
}

const DAY_FORMS: ArabicNounForms = {
  zero: '0 أيام',
  one: 'يوم واحد',
  two: 'يومان',
  few: 'أيام',
  many: 'يوماً',
  hundred: 'يوم',
};

const POINT_FORMS: ArabicNounForms = {
  zero: '0 نقطة',
  one: 'نقطة واحدة',
  two: 'نقطتان',
  few: 'نقاط',
  many: 'نقطة',
  hundred: 'نقطة',
};

const QUESTION_FORMS: ArabicNounForms = {
  zero: '0 أسئلة',
  one: 'سؤال واحد',
  two: 'سؤالان',
  few: 'أسئلة',
  many: 'سؤالاً',
  hundred: 'سؤال',
};

const MINUTE_FORMS: ArabicNounForms = {
  zero: '0 دقائق',
  one: 'دقيقة واحدة',
  two: 'دقيقتان',
  few: 'دقائق',
  many: 'دقيقة',
  hundred: 'دقيقة',
};

const SECOND_FORMS: ArabicNounForms = {
  zero: '0 ثوانٍ',
  one: 'ثانية واحدة',
  two: 'ثانيتان',
  few: 'ثوانٍ',
  many: 'ثانية',
  hundred: 'ثانية',
};

const WORD_FORMS: ArabicNounForms = {
  zero: '0 كلمات',
  one: 'كلمة واحدة',
  two: 'كلمتان',
  few: 'كلمات',
  many: 'كلمة',
  hundred: 'كلمة',
};

const CHAR_FORMS: ArabicNounForms = {
  zero: '0 أحرف',
  one: 'حرف واحد',
  two: 'حرفان',
  few: 'أحرف',
  many: 'حرفاً',
  hundred: 'حرف',
};

const ACTIVITY_NOUN_TAIL: ArabicNounForms = {
  zero: 'نشاطاً',
  one: 'نشاط',
  two: 'نشاطين',
  few: 'أنشطة',
  many: 'نشاطاً',
  hundred: 'نشاط',
};

export function formatDays(count: number): string {
  return formatArabicCount(count, DAY_FORMS);
}

export function formatStreakDays(count: number): string {
  const safe = toSafeCount(count);
  if (safe === 0) return '0 أيام مواظبة';
  if (safe === 1) return 'يوم مواظبة واحد';
  if (safe === 2) return 'يوما مواظبة';
  const mod100 = safe % 100;
  if (mod100 >= 3 && mod100 <= 10) return `${formatNumber(safe)} أيام مواظبة`;
  return `${formatNumber(safe)} يوماً من المواظبة`;
}

export function formatConsecutiveDays(count: number): string {
  const safe = toSafeCount(count);
  if (safe === 0) return '0 أيام متتالية';
  if (safe === 1) return 'يوم واحد متتالٍ';
  if (safe === 2) return 'يومان متتاليان';
  const mod100 = safe % 100;
  if (mod100 >= 3 && mod100 <= 10) return `${formatNumber(safe)} أيام متتالية`;
  return `${formatNumber(safe)} يوماً متتالياً`;
}

export function formatPoints(count: number, options?: { signed?: boolean }): string {
  const safe = toSafeCount(count);
  if (options?.signed) {
    if (safe === 0) return '0 نقطة';
    const mod100 = safe % 100;
    const unit = safe >= 3 && mod100 >= 3 && mod100 <= 10 ? 'نقاط' : 'نقطة';
    return `+${formatNumber(safe)} ${unit}`;
  }
  return formatArabicCount(safe, POINT_FORMS);
}

export function formatRemainingActivities(count: number): string {
  const safe = toSafeCount(count);
  if (safe === 0) return 'مكتمل بالكامل';
  if (safe === 1) return 'تبقّى نشاط واحد';
  if (safe === 2) return 'تبقّى نشاطان';
  const mod100 = safe % 100;
  if (mod100 >= 3 && mod100 <= 10) return `تبقّت ${formatNumber(safe)} أنشطة`;
  if (mod100 >= 11 && mod100 <= 99) return `تبقّى ${formatNumber(safe)} نشاطاً`;
  return `تبقّى ${formatNumber(safe)} نشاط`;
}

export function formatActivitiesOfTotal(completed: number, total: number): string {
  const safeCompleted = toSafeCount(completed);
  const safeTotal = toSafeCount(total);
  return `${formatNumber(safeCompleted)} من ${formatNumber(safeTotal)} ${getArabicCountNoun(
    safeTotal,
    ACTIVITY_NOUN_TAIL,
  )}`;
}

export function formatQuestionsCount(count: number): string {
  return formatArabicCount(count, QUESTION_FORMS);
}

export function formatMinutes(count: number): string {
  return formatArabicCount(count, MINUTE_FORMS);
}

export function formatSeconds(count: number): string {
  return formatArabicCount(count, SECOND_FORMS);
}

export function formatWordsCount(count: number): string {
  return formatArabicCount(count, WORD_FORMS);
}

export function formatCharsCount(count: number): string {
  return formatArabicCount(count, CHAR_FORMS);
}

export function formatCompletedGrammar(count: number): string {
  const safe = toSafeCount(count);
  if (safe === 1) return 'أتممتِ قاعدة واحدة';
  if (safe === 2) return 'أتممتِ قاعدتين';
  const mod100 = safe % 100;
  if (mod100 >= 3 && mod100 <= 10) return `أتممتِ ${formatNumber(safe)} قواعد`;
  return `أتممتِ ${formatNumber(safe)} قاعدة`;
}

export function formatCompletedReading(count: number): string {
  const safe = toSafeCount(count);
  if (safe === 1) return 'أتممتِ نصاً واحداً';
  if (safe === 2) return 'أتممتِ نصّين';
  const mod100 = safe % 100;
  if (mod100 >= 3 && mod100 <= 10) return `أتممتِ ${formatNumber(safe)} نصوص`;
  return `أتممتِ ${formatNumber(safe)} نصاً`;
}

export function formatCompletedListening(count: number): string {
  const safe = toSafeCount(count);
  if (safe === 1) return 'أتممتِ مقطعاً واحداً';
  if (safe === 2) return 'أتممتِ مقطعين';
  const mod100 = safe % 100;
  if (mod100 >= 3 && mod100 <= 10) return `أتممتِ ${formatNumber(safe)} مقاطع`;
  return `أتممتِ ${formatNumber(safe)} مقطعاً`;
}

export function formatCompletedWriting(count: number): string {
  const safe = toSafeCount(count);
  if (safe === 1) return 'أنجزتِ تدريباً واحداً';
  if (safe === 2) return 'أنجزتِ تدريبين';
  const mod100 = safe % 100;
  if (mod100 >= 3 && mod100 <= 10) return `أنجزتِ ${formatNumber(safe)} تدريبات`;
  return `أنجزتِ ${formatNumber(safe)} تدريباً`;
}

export function formatPerfectTimes(count: number): string {
  const safe = toSafeCount(count);
  if (safe === 1) return 'حققتِها مرة واحدة';
  if (safe === 2) return 'حققتِها مرتين';
  const mod100 = safe % 100;
  if (mod100 >= 3 && mod100 <= 10) return `حققتِها ${formatNumber(safe)} مرات`;
  return `حققتِها ${formatNumber(safe)} مرة`;
}

export function formatBadgesProgress(unlocked: number, total: number): string {
  const safeUnlocked = toSafeCount(unlocked);
  const safeTotal = toSafeCount(total);
  const noun =
    safeTotal === 1
      ? 'وسام مكتسب'
      : safeTotal === 2
        ? 'وسامين مكتسبين'
        : safeTotal % 100 >= 3 && safeTotal % 100 <= 10
          ? 'أوسمة مكتسبة'
          : 'وساماً مكتسباً';
  return `${formatNumber(safeUnlocked)} من ${formatNumber(safeTotal)} ${noun}`;
}

export function formatGrammarCardsCount(count: number): string {
  return formatArabicCount(count, {
    zero: '0 بطاقات',
    one: 'بطاقة واحدة',
    two: 'بطاقتان',
    few: 'بطاقات',
    many: 'بطاقة',
    hundred: 'بطاقة',
  });
}

export function formatReadingTextsCount(count: number): string {
  return formatArabicCount(count, {
    zero: '0 نصوص',
    one: 'نص واحد',
    two: 'نصّان',
    few: 'نصوص',
    many: 'نصاً',
    hundred: 'نص',
  });
}

const ACTIVITY_FORMS: ArabicNounForms = {
  zero: '0 أنشطة',
  one: 'نشاط واحد',
  two: 'نشاطان',
  few: 'أنشطة',
  many: 'نشاطاً',
  hundred: 'نشاط',
};

export function formatActivitiesCount(count: number): string {
  return formatArabicCount(count, ACTIVITY_FORMS);
}

export function formatListeningActivitiesCount(count: number): string {
  return formatArabicCount(count, ACTIVITY_FORMS);
}

export function formatWritingExercisesCount(count: number): string {
  return formatArabicCount(count, {
    zero: '0 تدريبات',
    one: 'تدريب واحد',
    two: 'تدريبان',
    few: 'تدريبات',
    many: 'تدريباً',
    hundred: 'تدريب',
  });
}

export function formatCompetitionTracksCount(count: number): string {
  return formatArabicCount(count, {
    zero: '0 تحديات',
    one: 'تحدٍّ واحد',
    two: 'تحدّيان',
    few: 'تحديات',
    many: 'تحدياً',
    hundred: 'تحدٍّ',
  });
}

export function getAvailableItemsLabel(
  count: number,
  kind: 'grammar' | 'reading' | 'listening' | 'writing',
): string {
  const safe = toSafeCount(count);
  const mod100 = safe % 100;
  switch (kind) {
    case 'grammar':
      if (safe === 1) return 'قاعدة متاحة';
      if (safe === 2) return 'قاعدتان متاحتان';
      if (safe >= 3 && mod100 >= 3 && mod100 <= 10) return 'قواعد متاحة';
      return 'قاعدة متاحة';
    case 'reading':
      if (safe === 1) return 'نص متاح';
      if (safe === 2) return 'نصان متاحان';
      if (safe >= 3 && mod100 >= 3 && mod100 <= 10) return 'نصوص متاحة';
      return 'نصاً متاحاً';
    case 'listening':
      if (safe === 1) return 'نشاط متاح';
      if (safe === 2) return 'نشاطان متاحان';
      if (safe >= 3 && mod100 >= 3 && mod100 <= 10) return 'أنشطة متاحة';
      return 'نشاطاً متاحاً';
    case 'writing':
      if (safe === 1) return 'تدريب متاح';
      if (safe === 2) return 'تدريبان متاحان';
      if (safe >= 3 && mod100 >= 3 && mod100 <= 10) return 'تدريبات متاحة';
      return 'تدريباً متاحاً';
  }
}

export function getCompletedTileLabel(count: number, feminine = false): string {
  const safe = toSafeCount(count);
  const mod100 = safe % 100;
  if (feminine) {
    if (safe === 2) return 'مكتملتان بنجاح';
    return 'مكتملة بنجاح';
  }
  if (safe <= 1) return 'منجز بنجاح';
  if (safe === 2) return 'منجزان بنجاح';
  if (mod100 >= 3 && mod100 <= 10) return 'منجزة بنجاح';
  return 'منجزاً بنجاح';
}

export function formatTimeAgoArabic(dateString: string): string {
  const date = parseValidDate(dateString);
  if (!date) return 'مؤخراً';
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return 'الآن';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    if (diffMin === 1) return 'منذ دقيقة';
    if (diffMin === 2) return 'منذ دقيقتين';
    if (diffMin <= 10) return `منذ ${diffMin} دقائق`;
    return `منذ ${diffMin} دقيقة`;
  }
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) {
    if (diffHour === 1) return 'منذ ساعة';
    if (diffHour === 2) return 'منذ ساعتين';
    if (diffHour <= 10) return `منذ ${diffHour} ساعات`;
    return `منذ ${diffHour} ساعة`;
  }
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay === 1) return 'أمس';
  if (diffDay === 2) return 'منذ يومين';
  if (diffDay < 7) return `منذ ${diffDay} أيام`;
  return formatArabicShortDate(date);
}
