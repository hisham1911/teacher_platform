/**
 * Lightweight student identity for English Spark (preparatory & secondary only).
 * Generates ESP-XXXX-XXXX + 4-digit PIN, stores locally, and restores across devices via Supabase REST.
 */
import { getSupabaseConfig } from './guestbook-client';

export const STUDENT_PROFILE_STORAGE_KEY = 'esp_student_profile_v1';
export const STUDENT_IDENTITY_UPDATED_EVENT = 'esp:identity-updated';
export const REWARDS_UPDATED_EVENT = 'esp:rewards-updated';

export const STUDENT_GRADE_OPTIONS = [
  'الصف الأول متوسط',
  'الصف الثاني متوسط',
  'الصف الثالث متوسط',
  'المرحلة الثانوية — أول ثانوي',
  'المرحلة الثانوية — ثاني ثانوي',
  'المرحلة الثانوية — ثالث ثانوي',
] as const;

export const DEFAULT_STUDENT_GRADE = STUDENT_GRADE_OPTIONS[0];

export interface StudentIdentity {
  name: string;
  grade: string;
  studentKey: string;
  pin: string;
  createdAt: string;
  updatedAt: string;
}

export interface StudentIdentityInput {
  name: string;
  grade?: string;
  studentKey?: string;
  pin?: string;
  createdAt?: string;
}

const canUseStorage = () => typeof localStorage !== 'undefined';

function isValidDate(value: unknown): value is string {
  if (typeof value !== 'string' || !value.trim()) return false;
  return Number.isFinite(new Date(value).getTime());
}

/** Normalize Arabic/English student names for matching and deduplication. */
export function normalizeStudentName(name: string): string {
  return (name || '')
    .trim()
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[ًٌٍَُِّْـ]/g, '')
    .replace(/\s+/g, ' ');
}

export function normalizeDisplayName(name: string): string {
  return (name || '').trim().replace(/\s+/g, ' ');
}

function resolveGrade(grade?: string): string {
  const clean = grade?.trim();
  if (clean && (STUDENT_GRADE_OPTIONS as readonly string[]).includes(clean)) {
    return clean;
  }
  return DEFAULT_STUDENT_GRADE;
}

function createStudentKey(name: string): string {
  const normalized = normalizeStudentName(name);
  let hash = 0;
  for (let index = 0; index < normalized.length; index += 1) {
    hash = (hash * 31 + normalized.charCodeAt(index)) >>> 0;
  }
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const randomPart = Array.from(
    { length: 4 },
    () => alphabet[Math.floor(Math.random() * alphabet.length)],
  ).join('');
  const hashPart = hash.toString(36).toUpperCase().padStart(4, '0').slice(-4);
  return `ESP-${hashPart}-${randomPart}`;
}

function createPin(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

function dispatchIdentityEvents() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(STUDENT_IDENTITY_UPDATED_EVENT));
  window.dispatchEvent(new Event(REWARDS_UPDATED_EVENT));
}

export function isStudentPinValid(pin: string): boolean {
  return /^\d{4}$/.test(pin.trim());
}

export function getStudentIdentity(): StudentIdentity | null {
  if (!canUseStorage()) return null;
  try {
    const raw = localStorage.getItem(STUDENT_PROFILE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StudentIdentity>;
    const name = normalizeDisplayName(parsed.name ?? '');
    if (!name) return null;
    const identity: StudentIdentity = {
      name,
      grade: resolveGrade(parsed.grade),
      studentKey: parsed.studentKey?.trim() || createStudentKey(name),
      pin: isStudentPinValid(parsed.pin ?? '') ? parsed.pin!.trim() : createPin(),
      createdAt: isValidDate(parsed.createdAt)
        ? parsed.createdAt
        : isValidDate(parsed.updatedAt)
          ? parsed.updatedAt
          : new Date().toISOString(),
      updatedAt: isValidDate(parsed.updatedAt)
        ? parsed.updatedAt
        : new Date().toISOString(),
    };
    if (
      !parsed.studentKey ||
      !isStudentPinValid(parsed.pin ?? '') ||
      !isValidDate(parsed.createdAt) ||
      !isValidDate(parsed.updatedAt) ||
      parsed.grade !== identity.grade
    ) {
      localStorage.setItem(STUDENT_PROFILE_STORAGE_KEY, JSON.stringify(identity));
    }
    return identity;
  } catch {
    return null;
  }
}

function writeStudentIdentity(
  identity: StudentIdentity,
  options?: { silent?: boolean; syncCloud?: boolean },
): StudentIdentity {
  if (!canUseStorage()) return identity;
  try {
    localStorage.setItem(STUDENT_PROFILE_STORAGE_KEY, JSON.stringify(identity));
  } catch {
    // Storage full or blocked; continue cloud sync
  }
  if (!options?.silent) {
    dispatchIdentityEvents();
  }
  if (options?.syncCloud !== false) {
    void import('./progress-sync-engine')
      .then((engine) => engine.pushProgressToCloud())
      .catch(() => undefined);
  }
  return identity;
}

const LOCAL_REWARDS_KEY = 'esp_activity_rewards_v1';
const LOCAL_RESULTS_KEY = 'english_spark_student_results_v1';

function renameLocalProgressRecords(
  previousName: string,
  nextName: string,
  studentKey: string,
): void {
  if (!canUseStorage()) return;
  const previous = normalizeStudentName(previousName);
  const next = normalizeStudentName(nextName);
  if (!previous || previous === next) return;

  try {
    const rawRewards = localStorage.getItem(LOCAL_REWARDS_KEY);
    const rewards = rawRewards ? (JSON.parse(rawRewards) as unknown) : [];
    if (Array.isArray(rewards)) {
      const updated = rewards.map((reward) => {
        if (!reward || typeof reward !== 'object') return reward;
        const record = reward as Record<string, unknown>;
        const belongs = record.studentKey
          ? record.studentKey === studentKey
          : normalizeStudentName(String(record.studentName ?? '')) === previous;
        if (!belongs) return reward;
        const axis = String(record.axis ?? 'grammar');
        const activitySlug = String(record.activitySlug ?? '');
        return {
          ...record,
          studentName: nextName,
          studentKey,
          id: `${axis}__${activitySlug}__${encodeURIComponent(studentKey)}`,
        };
      });
      localStorage.setItem(LOCAL_REWARDS_KEY, JSON.stringify(updated));
    }
  } catch {
    // Ignore malformed local records
  }

  try {
    const rawResults = localStorage.getItem(LOCAL_RESULTS_KEY);
    const results = rawResults ? (JSON.parse(rawResults) as unknown) : [];
    if (Array.isArray(results)) {
      const updated = results.map((result) => {
        if (!result || typeof result !== 'object') return result;
        const record = result as Record<string, unknown>;
        const belongs = record.studentKey
          ? record.studentKey === studentKey
          : normalizeStudentName(String(record.studentName ?? '')) === previous;
        if (!belongs) return result;
        return { ...record, studentName: nextName, studentKey };
      });
      localStorage.setItem(LOCAL_RESULTS_KEY, JSON.stringify(updated));
    }
  } catch {
    // Ignore malformed local records
  }
}

export function saveStudentIdentity(
  input: StudentIdentityInput,
  options: { syncCloud?: boolean } = {},
): StudentIdentity {
  const current = getStudentIdentity();
  const name = normalizeDisplayName(input.name) || current?.name || 'طالبة English Spark';
  const now = new Date().toISOString();
  const studentKey =
    input.studentKey?.trim().toUpperCase() || current?.studentKey || createStudentKey(name);
  const createdAt = isValidDate(input.createdAt)
    ? input.createdAt
    : isValidDate(current?.createdAt)
      ? current.createdAt
      : now;

  const identity: StudentIdentity = {
    name,
    grade: resolveGrade(input.grade ?? current?.grade),
    studentKey,
    pin:
      input.pin?.trim() && isStudentPinValid(input.pin)
        ? input.pin.trim()
        : current?.pin && isStudentPinValid(current.pin)
          ? current.pin
          : createPin(),
    createdAt,
    updatedAt: now,
  };

  if (current && normalizeStudentName(current.name) !== normalizeStudentName(name)) {
    renameLocalProgressRecords(current.name, name, studentKey);
  }

  return writeStudentIdentity(identity, { syncCloud: options.syncCloud });
}

export function ensureStudentIdentity(
  name: string,
  grade?: string,
): StudentIdentity {
  return saveStudentIdentity({ name, grade });
}

export function clearStudentIdentity(): void {
  if (!canUseStorage()) return;
  localStorage.removeItem(STUDENT_PROFILE_STORAGE_KEY);
  dispatchIdentityEvents();
}

interface CloudIdentityRow {
  student_key?: string;
  display_name?: string;
  grade?: string;
  pin_code?: string;
  created_at?: string;
  updated_at?: string;
}

async function fetchFallbackCreatedAt(studentKey: string): Promise<string | null> {
  const config = getSupabaseConfig();
  if (!config) return null;

  try {
    const res = await fetch(
      `${config.url}/rest/v1/guestbook_entries?select=created_at,message&topic_slug=eq.__student_progress__&order=created_at.asc&limit=500`,
      {
        headers: {
          apikey: config.anonKey,
          Authorization: `Bearer ${config.anonKey}`,
        },
      },
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<{ created_at: string; message: string }>;
    for (const row of rows) {
      try {
        const parsed = JSON.parse(row.message) as { studentKey?: string };
        if (parsed.studentKey === studentKey && isValidDate(row.created_at)) {
          return row.created_at;
        }
      } catch {
        // Ignore malformed fallback row
      }
    }
  } catch {
    // Offline
  }
  return null;
}

async function fetchCloudIdentityRow(studentKey: string): Promise<CloudIdentityRow | null> {
  const config = getSupabaseConfig();
  if (!config) return null;

  let row: CloudIdentityRow | null = null;
  let usedFallback = false;

  for (const columns of [
    'student_key,display_name,grade,pin_code,created_at,updated_at',
    'student_key,display_name,grade,pin_code,updated_at',
  ]) {
    try {
      const res = await fetch(
        `${config.url}/rest/v1/student_progress?select=${columns}&student_key=eq.${encodeURIComponent(studentKey)}&limit=1`,
        {
          headers: {
            apikey: config.anonKey,
            Authorization: `Bearer ${config.anonKey}`,
          },
        },
      );
      if (!res.ok) continue;
      const rows = (await res.json()) as CloudIdentityRow[];
      row = rows[0] ?? null;
      break;
    } catch {
      // Try next column set or fallback
    }
  }

  if (!row) {
    try {
      const res = await fetch(
        `${config.url}/rest/v1/guestbook_entries?select=name,role,message,created_at&topic_slug=eq.__student_progress__&order=created_at.desc&limit=200`,
        {
          headers: {
            apikey: config.anonKey,
            Authorization: `Bearer ${config.anonKey}`,
          },
        },
      );
      if (res.ok) {
        const rows = (await res.json()) as Array<{
          name: string;
          role: string;
          message: string;
          created_at: string;
        }>;
        for (const item of rows) {
          try {
            const parsed = JSON.parse(item.message) as {
              studentKey?: string;
              name?: string;
              grade?: string;
              pin?: string;
              createdAt?: string;
              updatedAt?: string;
            };
            if (parsed.studentKey === studentKey) {
              row = {
                student_key: parsed.studentKey,
                display_name: parsed.name || item.name,
                grade: parsed.grade || item.role,
                pin_code: parsed.pin,
                created_at: parsed.createdAt || item.created_at,
                updated_at: parsed.updatedAt || item.created_at,
              };
              usedFallback = true;
              break;
            }
          } catch {
            // Ignore malformed row
          }
        }
      }
    } catch {
      // Offline
    }
  }

  if (!row) return null;

  if (!usedFallback && !isValidDate(row.created_at)) {
    row.created_at = (await fetchFallbackCreatedAt(studentKey)) ?? undefined;
  }

  return row;
}

export type RestoreIdentityResult =
  | { ok: true; identity: StudentIdentity }
  | { ok: false; error: string };

export async function restoreStudentIdentity(
  studentKey: string,
  pin: string,
): Promise<RestoreIdentityResult> {
  const cleanKey = studentKey.trim().toUpperCase();
  const cleanPin = pin.trim();
  if (!cleanKey) {
    return { ok: false, error: 'أدخلي مفتاح الطالبة كما يظهر في ملفكِ.' };
  }
  if (!isStudentPinValid(cleanPin)) {
    return { ok: false, error: 'رمز الدخول يتكوّن من ٤ أرقام.' };
  }

  const row = await fetchCloudIdentityRow(cleanKey);
  if (!row) {
    return {
      ok: false,
      error: 'لم نجد حساباً بهذا المفتاح على السحابة. تأكدي من المفتاح أو أنشئي ملفاً جديداً.',
    };
  }
  if ((row.pin_code ?? '').trim() !== cleanPin) {
    return { ok: false, error: 'رمز الدخول غير صحيح. حاولي مرة أخرى.' };
  }

  if (getStudentIdentity()) {
    clearStudentIdentity();
  }

  const identity = saveStudentIdentity(
    {
      name: row.display_name || 'طالبة English Spark',
      grade: row.grade,
      studentKey: cleanKey,
      pin: cleanPin,
      createdAt: isValidDate(row.created_at) ? row.created_at : undefined,
    },
    { syncCloud: false },
  );

  void import('./progress-sync-engine')
    .then((engine) => engine.syncStudentProgress())
    .catch(() => undefined);

  return { ok: true, identity };
}
