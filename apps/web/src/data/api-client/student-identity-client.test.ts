import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearStudentIdentity,
  DEFAULT_STUDENT_GRADE,
  getStudentIdentity,
  restoreStudentIdentity,
  saveStudentIdentity,
  STUDENT_GRADE_OPTIONS,
} from './student-identity-client';
import { getRewardsByStudent, recordActivityCompletion } from './activity-rewards-client';

describe('student-identity-client', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('offers preparatory and secondary grades only (no elementary grades)', () => {
    expect(STUDENT_GRADE_OPTIONS.length).toBe(6);
    expect(STUDENT_GRADE_OPTIONS.some((g) => g.includes('الابتدائي'))).toBe(false);
    expect(DEFAULT_STUDENT_GRADE).toBe('الصف الأول متوسط');
  });

  it('generates ESP-XXXX-XXXX key and 4-digit PIN, and falls back invalid grades to preparatory default', () => {
    const identity = saveStudentIdentity(
      { name: 'سارة خالد', grade: 'الصف الرابع الابتدائي' },
      { syncCloud: false },
    );

    expect(identity.studentKey).toMatch(/^ESP-[A-Z0-9]{4}-[A-Z2-9]{4}$/);
    expect(identity.pin).toMatch(/^\d{4}$/);
    expect(identity.grade).toBe('الصف الأول متوسط');
    expect(getStudentIdentity()?.studentKey).toBe(identity.studentKey);
  });

  it('migrates local activity rewards when student edits her name', () => {
    const initial = saveStudentIdentity(
      { name: 'نورة أحمد', grade: 'الصف الثاني متوسط' },
      { syncCloud: false },
    );
    recordActivityCompletion({
      axis: 'grammar',
      activitySlug: 'present-simple',
      activityTitle: 'المضارع البسيط',
      score: 4,
      total: 4,
    });

    const updated = saveStudentIdentity({ name: 'نورة أحمد الدوسري' }, { syncCloud: false });
    expect(updated.studentKey).toBe(initial.studentKey);

    const rewards = getRewardsByStudent(updated.name, updated.studentKey);
    expect(rewards).toHaveLength(1);
    expect(rewards[0]?.studentName).toBe('نورة أحمد الدوسري');
  });

  it('restores identity from cloud row when key and 4-digit PIN match, and rejects wrong PIN', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'anon-key');

    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url: string) => {
        if (url.includes('/rest/v1/student_progress')) {
          return Promise.resolve(
            new Response(
              JSON.stringify([
                {
                  student_key: 'ESP-1234-ABCD',
                  display_name: 'ريم عبدالله',
                  grade: 'المرحلة الثانوية — أول ثانوي',
                  pin_code: '4321',
                  created_at: '2026-10-01T10:00:00.000Z',
                  updated_at: '2026-12-01T10:00:00.000Z',
                  rewards: [],
                  results: [],
                },
              ]),
              { status: 200 },
            ),
          );
        }
        return Promise.resolve(new Response('[]', { status: 200 }));
      }),
    );

    const wrong = await restoreStudentIdentity('ESP-1234-ABCD', '9999');
    expect(wrong.ok).toBe(false);

    const ok = await restoreStudentIdentity('esp-1234-abcd', '4321');
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.identity.studentKey).toBe('ESP-1234-ABCD');
      expect(ok.identity.name).toBe('ريم عبدالله');
      expect(ok.identity.grade).toBe('المرحلة الثانوية — أول ثانوي');
      expect(ok.identity.createdAt).toBe('2026-10-01T10:00:00.000Z');
    }

    clearStudentIdentity();
    expect(getStudentIdentity()).toBeNull();
  });
});
