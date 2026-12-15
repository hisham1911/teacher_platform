/**
 * Home-page live leaderboard displaying top registered students in English Spark,
 * matching Ship of Knowledge's LessonHeroesBoard structure and English Spark's palette.
 */
import { useCallback, useEffect, useState } from 'react';
import { Crown, Medal, RefreshCw, Sparkles, Trophy, UserRound } from 'lucide-react';
import {
  STUDENT_RESULTS_SYNCED_EVENT,
  STUDENT_RESULTS_UPDATED_EVENT,
} from '../../data/api-client/guestbook-client';
import {
  loadLeaderboard,
  type LeaderboardEntry,
} from '../../data/api-client/leaderboard-client';
import {
  getStudentIdentity,
  normalizeStudentName,
  REWARDS_UPDATED_EVENT,
  STUDENT_IDENTITY_UPDATED_EVENT,
} from '../../data/api-client/student-identity-client';
import { PROGRESS_SYNC_EVENT } from '../../data/api-client/student-progress-client';
import { formatActivitiesCount, formatPoints } from '../../lib/arabic-format';

interface LessonHeroesBoardProps {
  limit?: number;
  className?: string;
}

const podiumStyles = [
  {
    ring: 'border-amber-300 bg-gradient-to-br from-amber-50 via-white to-yellow-50/70',
    badge: 'bg-gradient-to-br from-amber-400 to-amber-600 text-white',
    icon: Crown,
    label: 'البطلة الأولى',
  },
  {
    ring: 'border-slate-300 bg-gradient-to-br from-slate-50 via-white to-slate-100/80',
    badge: 'bg-gradient-to-br from-slate-300 to-slate-500 text-white',
    icon: Medal,
    label: 'الوصيفة الأولى',
  },
  {
    ring: 'border-orange-300 bg-gradient-to-br from-orange-50 via-white to-amber-50/70',
    badge: 'bg-gradient-to-br from-orange-400 to-amber-700 text-white',
    icon: Medal,
    label: 'الوصيفة الثانية',
  },
] as const;

export function LessonHeroesBoard({ limit = 10, className = '' }: LessonHeroesBoardProps) {
  const [heroes, setHeroes] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const identity = getStudentIdentity();

  const visible = heroes
    .filter((hero) => !hero.studentKey.startsWith('local:'))
    .slice(0, limit);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const entries = await loadLeaderboard();
      setHeroes(entries);
    } catch {
      setHeroes([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const handleUpdate = () => void refresh();
    window.addEventListener(REWARDS_UPDATED_EVENT, handleUpdate);
    window.addEventListener(PROGRESS_SYNC_EVENT, handleUpdate);
    window.addEventListener(STUDENT_IDENTITY_UPDATED_EVENT, handleUpdate);
    window.addEventListener(STUDENT_RESULTS_UPDATED_EVENT, handleUpdate);
    window.addEventListener(STUDENT_RESULTS_SYNCED_EVENT, handleUpdate);
    return () => {
      window.removeEventListener(REWARDS_UPDATED_EVENT, handleUpdate);
      window.removeEventListener(PROGRESS_SYNC_EVENT, handleUpdate);
      window.removeEventListener(STUDENT_IDENTITY_UPDATED_EVENT, handleUpdate);
      window.removeEventListener(STUDENT_RESULTS_UPDATED_EVENT, handleUpdate);
      window.removeEventListener(STUDENT_RESULTS_SYNCED_EVENT, handleUpdate);
    };
  }, [refresh]);

  const isCurrent = (hero: LeaderboardEntry) =>
    Boolean(
      identity &&
        ((identity.studentKey && hero.studentKey === identity.studentKey) ||
          normalizeStudentName(hero.name) === normalizeStudentName(identity.name)),
    );

  return (
    <div
      data-lesson-heroes-board="true"
      className={`overflow-hidden rounded-3xl border border-violet-200/80 bg-white shadow-sm ${className}`}
      dir="rtl"
    >
      <div className="relative overflow-hidden border-b border-violet-100 bg-gradient-to-l from-amber-50/90 via-white to-violet-50/60 p-4 sm:p-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-10 -top-10 h-32 w-32 rounded-full bg-amber-300/20 blur-2xl"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500 to-amber-700 text-white shadow-md shadow-amber-600/20">
              <Trophy className="h-5 w-5 shrink-0" />
            </span>
            <div>
              <h3 className="flex flex-wrap items-center gap-2 text-base font-black text-slate-950 sm:text-lg">
                <span>لوحة شرف بطلات English Spark</span>
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-100 px-2 py-0.5 text-[9px] font-black text-amber-900">
                  <Sparkles className="h-3 w-3 shrink-0" />
                  <span>سجل حي</span>
                </span>
              </h3>
              <p className="mt-0.5 text-[11px] font-semibold text-slate-500 sm:text-xs">
                لوحة شرف عامة تضم الطالبات المسجلات بمفتاح حساب فقط ونقاطهن في المهارات
                والمسابقات.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={loading}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-[11px] font-black text-slate-600 shadow-xs transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 shrink-0 ${loading ? 'animate-spin' : ''}`} />
            <span>تحديث</span>
          </button>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="p-6 text-center sm:p-8">
          <span className="mx-auto flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-500">
            <Trophy className="h-8 w-8 shrink-0" />
          </span>
          <p className="mt-3 text-sm font-black text-slate-800">لوحة الشرف بانتظار أول إنجاز</p>
          <p className="mx-auto mt-1 max-w-md text-[11px] font-semibold leading-6 text-slate-500">
            أكملي أي نشاط تعليمي أو مسابقة بعد إنشاء ملفكِ، وستظهرين هنا تلقائياً مع نقاطكِ
            وإنجازاتكِ.
          </p>
        </div>
      ) : (
        <div className="p-4 sm:p-5">
          <div className="grid gap-3 sm:grid-cols-3">
            {visible.slice(0, 3).map((hero, index) => {
              const style = podiumStyles[index] ?? podiumStyles[0];
              const Icon = style.icon;
              const isMe = isCurrent(hero);
              return (
                <div
                  key={hero.studentKey}
                  className={`relative overflow-hidden rounded-2xl border p-3.5 shadow-xs ${style.ring} ${
                    isMe ? 'ring-2 ring-violet-500/60' : ''
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -left-2 -top-3 text-5xl font-black text-slate-900/[0.04]"
                  >
                    {index + 1}
                  </span>
                  <div className="relative flex items-center justify-between gap-2">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-sm ${style.badge}`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                    </span>
                    <span className="rounded-full bg-white/85 px-2 py-0.5 text-[9px] font-black text-slate-600">
                      {style.label}
                    </span>
                  </div>
                  <p className="relative mt-3 truncate text-sm font-black text-slate-950">
                    {hero.name}
                    {isMe && (
                      <span className="ms-1.5 inline-flex rounded-full bg-violet-100 px-1.5 py-0.5 text-[9px] font-black text-violet-800">
                        أنتِ
                      </span>
                    )}
                  </p>
                  <div className="relative mt-2 flex items-center justify-between text-[11px] font-bold tabular-nums text-slate-600">
                    <span className="font-black text-amber-800">{formatPoints(hero.points)}</span>
                    <span>{formatActivitiesCount(hero.lessons)}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {visible.length > 3 && (
            <ul className="mt-4 space-y-2">
              {visible.slice(3).map((hero, index) => {
                const isMe = isCurrent(hero);
                return (
                  <li
                    key={hero.studentKey}
                    className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 ${
                      isMe
                        ? 'border-violet-300 bg-violet-50/70'
                        : 'border-slate-100 bg-slate-50/60'
                    }`}
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-[11px] font-black tabular-nums text-slate-600 shadow-2xs">
                      {index + 4}
                    </span>
                    <UserRound className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span className="min-w-0 flex-1 truncate text-xs font-black text-slate-800">
                      {hero.name}
                      {isMe && (
                        <span className="ms-1.5 inline-flex rounded-full bg-violet-100 px-1.5 py-0.5 text-[9px] font-black text-violet-800">
                          أنتِ
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 text-[10px] font-bold tabular-nums text-slate-500">
                      {formatActivitiesCount(hero.lessons)}
                    </span>
                    <span className="shrink-0 rounded-lg bg-amber-100 px-2 py-0.5 text-[10px] font-black tabular-nums text-amber-900">
                      {formatPoints(hero.points)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
