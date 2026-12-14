/**
 * Teacher motivational pinned message client for English Spark.
 * Stores immediately in localStorage, dispatches live DOM events, and syncs
 * across devices via Supabase `guestbook_entries` (`topic_slug = '__teacher_pinned__'`).
 */
import { getSupabaseConfig, TEACHER_OFFICIAL_NAME } from './guestbook-client';

export const TEACHER_PINNED_STORAGE_KEY = 'esp_teacher_pinned_v1';
export const TEACHER_PINNED_UPDATED_EVENT = 'esp:teacher-pinned-updated';
export const TEACHER_PINNED_TOPIC_SLUG = '__teacher_pinned__';

export interface TeacherPinnedContent {
  pinnedMessage: string;
  author: string;
  updatedAt: string;
}

export const DEFAULT_TEACHER_PINNED: TeacherPinnedContent = {
  pinnedMessage: '',
  author: TEACHER_OFFICIAL_NAME,
  updatedAt: '',
};

const canUseStorage = () => typeof localStorage !== 'undefined';

function notifyPinnedUpdated(content: TeacherPinnedContent): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<TeacherPinnedContent>(TEACHER_PINNED_UPDATED_EVENT, {
      detail: content,
    }),
  );
}

function writeLocalPinned(content: TeacherPinnedContent): void {
  if (!canUseStorage()) return;
  try {
    localStorage.setItem(TEACHER_PINNED_STORAGE_KEY, JSON.stringify(content));
  } catch {
    // Storage unavailable
  }
}

export function getTeacherPinnedMessage(): TeacherPinnedContent {
  if (!canUseStorage()) return DEFAULT_TEACHER_PINNED;
  try {
    const raw = localStorage.getItem(TEACHER_PINNED_STORAGE_KEY);
    if (!raw) return DEFAULT_TEACHER_PINNED;
    const parsed = JSON.parse(raw) as Partial<TeacherPinnedContent>;
    return {
      pinnedMessage:
        typeof parsed.pinnedMessage === 'string' ? parsed.pinnedMessage : '',
      author:
        typeof parsed.author === 'string' && parsed.author.trim()
          ? parsed.author.trim()
          : TEACHER_OFFICIAL_NAME,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
    };
  } catch {
    return DEFAULT_TEACHER_PINNED;
  }
}

export async function fetchTeacherPinnedMessage(): Promise<TeacherPinnedContent> {
  const local = getTeacherPinnedMessage();
  const config = getSupabaseConfig();
  if (!config) return local;

  try {
    const res = await fetch(
      `${config.url}/rest/v1/guestbook_entries?select=id,name,message,created_at&topic_slug=eq.${TEACHER_PINNED_TOPIC_SLUG}&order=created_at.desc&limit=1`,
      {
        headers: {
          apikey: config.anonKey,
          Authorization: `Bearer ${config.anonKey}`,
        },
      },
    );
    if (!res.ok) return local;

    const rows = (await res.json()) as Array<{
      id: string | number;
      name: string;
      message: string;
      created_at: string;
    }>;

    const latest = rows[0];
    if (!latest) {
      const empty: TeacherPinnedContent = {
        pinnedMessage: '',
        author: local.author || TEACHER_OFFICIAL_NAME,
        updatedAt: '',
      };
      writeLocalPinned(empty);
      notifyPinnedUpdated(empty);
      return empty;
    }

    let pinnedMessage = '';
    let author = latest.name?.trim() || TEACHER_OFFICIAL_NAME;
    let updatedAt = latest.created_at || '';

    try {
      const parsed = JSON.parse(latest.message) as Partial<TeacherPinnedContent>;
      if (typeof parsed.pinnedMessage === 'string') {
        pinnedMessage = parsed.pinnedMessage;
      }
      if (typeof parsed.author === 'string' && parsed.author.trim()) {
        author = parsed.author.trim();
      }
      if (typeof parsed.updatedAt === 'string' && parsed.updatedAt) {
        updatedAt = parsed.updatedAt;
      }
    } catch {
      pinnedMessage = latest.message || '';
    }

    const synced: TeacherPinnedContent = {
      pinnedMessage,
      author,
      updatedAt,
    };
    writeLocalPinned(synced);
    notifyPinnedUpdated(synced);
    return synced;
  } catch {
    return local;
  }
}

export async function saveTeacherPinnedMessage(
  updates: Partial<TeacherPinnedContent>,
): Promise<TeacherPinnedContent> {
  const current = getTeacherPinnedMessage();
  const next: TeacherPinnedContent = {
    pinnedMessage:
      typeof updates.pinnedMessage === 'string'
        ? updates.pinnedMessage.trim()
        : current.pinnedMessage,
    author:
      typeof updates.author === 'string'
        ? updates.author.trim() || TEACHER_OFFICIAL_NAME
        : current.author || TEACHER_OFFICIAL_NAME,
    updatedAt: new Date().toISOString(),
  };

  writeLocalPinned(next);
  notifyPinnedUpdated(next);

  const config = getSupabaseConfig();
  if (!config) return next;

  try {
    if (!next.pinnedMessage) {
      await fetch(
        `${config.url}/rest/v1/guestbook_entries?topic_slug=eq.${TEACHER_PINNED_TOPIC_SLUG}`,
        {
          method: 'DELETE',
          headers: {
            apikey: config.anonKey,
            Authorization: `Bearer ${config.anonKey}`,
          },
        },
      );
      return next;
    }

    const existingRes = await fetch(
      `${config.url}/rest/v1/guestbook_entries?select=id&topic_slug=eq.${TEACHER_PINNED_TOPIC_SLUG}&order=created_at.desc&limit=5`,
      {
        headers: {
          apikey: config.anonKey,
          Authorization: `Bearer ${config.anonKey}`,
        },
      },
    );

    const payload = {
      name: next.author,
      role: 'معلمة',
      message: JSON.stringify(next),
      topic_slug: TEACHER_PINNED_TOPIC_SLUG,
      likes: 0,
    };

    const existingRows = existingRes.ok
      ? ((await existingRes.json()) as Array<{ id: string | number }>)
      : [];

    if (existingRows[0]?.id !== undefined) {
      await fetch(
        `${config.url}/rest/v1/guestbook_entries?id=eq.${encodeURIComponent(String(existingRows[0].id))}`,
        {
          method: 'PATCH',
          headers: {
            apikey: config.anonKey,
            Authorization: `Bearer ${config.anonKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        },
      );
    } else {
      await fetch(`${config.url}/rest/v1/guestbook_entries`, {
        method: 'POST',
        headers: {
          apikey: config.anonKey,
          Authorization: `Bearer ${config.anonKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
    }
  } catch {
    // Keep local saved state
  }

  return next;
}
