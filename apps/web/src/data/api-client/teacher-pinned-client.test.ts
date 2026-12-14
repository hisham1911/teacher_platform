import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  fetchTeacherPinnedMessage,
  getTeacherPinnedMessage,
  saveTeacherPinnedMessage,
  TEACHER_PINNED_TOPIC_SLUG,
  TEACHER_PINNED_UPDATED_EVENT,
} from './teacher-pinned-client';

describe('teacher-pinned-client', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('starts empty by default and updates localStorage + dispatches live event on save/clear', async () => {
    expect(getTeacherPinnedMessage().pinnedMessage).toBe('');

    const listener = vi.fn();
    window.addEventListener(TEACHER_PINNED_UPDATED_EVENT, listener);

    const saved = await saveTeacherPinnedMessage({
      pinnedMessage: 'مبدعات الصف الثالث متوسط، استمررن في التألق!',
      author: 'أ. مريم',
    });

    expect(saved.pinnedMessage).toBe('مبدعات الصف الثالث متوسط، استمررن في التألق!');
    expect(saved.author).toBe('أ. مريم');
    expect(getTeacherPinnedMessage().pinnedMessage).toBe(
      'مبدعات الصف الثالث متوسط، استمررن في التألق!',
    );
    expect(listener).toHaveBeenCalledTimes(1);

    const cleared = await saveTeacherPinnedMessage({ pinnedMessage: '' });
    expect(cleared.pinnedMessage).toBe('');
    expect(getTeacherPinnedMessage().pinnedMessage).toBe('');
    expect(listener).toHaveBeenCalledTimes(2);

    window.removeEventListener(TEACHER_PINNED_UPDATED_EVENT, listener);
  });

  it('syncs pinned motivational message from Supabase when configured', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'anon-key');

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify([
          {
            id: 42,
            name: 'معلمات اللغة الإنجليزية',
            message: JSON.stringify({
              pinnedMessage: 'رسالة تحفيزية سحابية',
              author: 'معلمات اللغة الإنجليزية',
              updatedAt: '2026-12-14T00:00:00.000Z',
            }),
            created_at: '2026-12-14T00:00:00.000Z',
          },
        ]),
        { status: 200 },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const synced = await fetchTeacherPinnedMessage();
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining(`topic_slug=eq.${TEACHER_PINNED_TOPIC_SLUG}`),
      expect.any(Object),
    );
    expect(synced.pinnedMessage).toBe('رسالة تحفيزية سحابية');
    expect(getTeacherPinnedMessage().pinnedMessage).toBe('رسالة تحفيزية سحابية');
  });
});
