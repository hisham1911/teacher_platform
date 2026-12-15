import type { ComponentType, ReactNode } from 'react';
import { Link } from 'react-router';
import {
  ArrowLeft,
  BadgeCheck,
  ChevronRight,
  Clock3,
  GraduationCap,
  Layers3,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { PublicBackdrop } from '../layout/root-layout';
import { PortalFooter, PortalNav } from './portal-nav';
import { TEACHER_OFFICIAL_NAME } from '../../data/api-client/guestbook-client';
import { formatPoints } from '../../lib/arabic-format';

export type PortalTone = 'violet' | 'sky' | 'purple' | 'emerald' | 'amber' | 'rose';

const sectionHeaderTones: Record<
  PortalTone,
  { eyebrow: string; iconBox: string }
> = {
  violet: {
    eyebrow: 'border-violet-200 bg-violet-50 text-violet-900',
    iconBox: 'from-violet-600 to-indigo-700 shadow-violet-800/20',
  },
  sky: {
    eyebrow: 'border-sky-200 bg-sky-50 text-sky-900',
    iconBox: 'from-sky-500 to-blue-600 shadow-sky-700/20',
  },
  purple: {
    eyebrow: 'border-purple-200 bg-purple-50 text-purple-900',
    iconBox: 'from-purple-600 to-pink-600 shadow-purple-700/20',
  },
  emerald: {
    eyebrow: 'border-emerald-200 bg-emerald-50 text-emerald-900',
    iconBox: 'from-emerald-600 to-teal-700 shadow-emerald-800/20',
  },
  amber: {
    eyebrow: 'border-amber-200 bg-amber-50 text-amber-900',
    iconBox: 'from-amber-500 to-amber-600 shadow-amber-700/20',
  },
  rose: {
    eyebrow: 'border-rose-200 bg-rose-50 text-rose-900',
    iconBox: 'from-rose-600 to-fuchsia-700 shadow-rose-800/20',
  },
};

export interface PortalSectionHeaderProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  icon?: ComponentType<{ className?: string }>;
  tone?: PortalTone;
  action?: ReactNode;
  className?: string;
}

export function PortalSectionHeader({
  eyebrow,
  title,
  subtitle,
  icon: Icon,
  tone = 'violet',
  action,
  className = '',
}: PortalSectionHeaderProps) {
  const toneStyle = sectionHeaderTones[tone];

  return (
    <div
      className={`mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between ${className}`}
    >
      <div className="flex items-start gap-3">
        {Icon && (
          <span
            className={`mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-md ${toneStyle.iconBox}`}
          >
            <Icon className="h-5 w-5 shrink-0" />
          </span>
        )}
        <div>
          {eyebrow && (
            <span
              className={`mb-1.5 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-black ${toneStyle.eyebrow}`}
            >
              <Sparkles className="h-3 w-3 shrink-0" />
              <span>{eyebrow}</span>
            </span>
          )}
          <h2 className="text-xl font-black text-slate-950 sm:text-2xl">{title}</h2>
          {subtitle && (
            <p className="mt-1 max-w-2xl text-xs font-semibold leading-relaxed text-slate-500 sm:text-sm">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

const heroThemeStyles: Record<
  PortalTone,
  {
    gradient: string;
    glow: string;
    accent: string;
    softBadge: string;
    cta: string;
    bar: string;
    badgeBorder: string;
  }
> = {
  violet: {
    gradient: 'from-[#1B1145] via-[#2B1768] to-slate-950',
    glow: 'bg-violet-400/25',
    accent: 'text-violet-300',
    softBadge: 'border-violet-300/30 bg-violet-300/15 text-violet-100',
    cta: 'bg-violet-300 text-slate-950 hover:bg-violet-200',
    bar: 'from-violet-300 via-indigo-300 to-sky-300',
    badgeBorder: 'border-violet-200 bg-violet-50 text-violet-900',
  },
  sky: {
    gradient: 'from-sky-950 via-indigo-950 to-slate-950',
    glow: 'bg-sky-400/25',
    accent: 'text-sky-300',
    softBadge: 'border-sky-300/30 bg-sky-300/15 text-sky-100',
    cta: 'bg-sky-300 text-slate-950 hover:bg-sky-200',
    bar: 'from-sky-300 via-cyan-300 to-indigo-300',
    badgeBorder: 'border-sky-200 bg-sky-50 text-sky-900',
  },
  purple: {
    gradient: 'from-purple-950 via-fuchsia-950 to-slate-950',
    glow: 'bg-fuchsia-400/25',
    accent: 'text-fuchsia-300',
    softBadge: 'border-purple-300/30 bg-purple-300/15 text-purple-100',
    cta: 'bg-fuchsia-300 text-slate-950 hover:bg-fuchsia-200',
    bar: 'from-purple-300 via-pink-300 to-amber-200',
    badgeBorder: 'border-purple-200 bg-purple-50 text-purple-900',
  },
  emerald: {
    gradient: 'from-emerald-950 via-teal-950 to-slate-950',
    glow: 'bg-emerald-400/25',
    accent: 'text-emerald-300',
    softBadge: 'border-emerald-300/30 bg-emerald-300/15 text-emerald-100',
    cta: 'bg-emerald-300 text-slate-950 hover:bg-emerald-200',
    bar: 'from-emerald-300 via-teal-300 to-cyan-200',
    badgeBorder: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  },
  amber: {
    gradient: 'from-amber-950 via-orange-950 to-stone-950',
    glow: 'bg-amber-400/25',
    accent: 'text-amber-300',
    softBadge: 'border-amber-300/30 bg-amber-300/15 text-amber-100',
    cta: 'bg-amber-300 text-slate-950 hover:bg-amber-200',
    bar: 'from-amber-300 via-yellow-300 to-orange-200',
    badgeBorder: 'border-amber-200 bg-amber-50 text-amber-900',
  },
  rose: {
    gradient: 'from-rose-950 via-pink-950 to-slate-950',
    glow: 'bg-rose-400/25',
    accent: 'text-rose-300',
    softBadge: 'border-rose-300/30 bg-rose-300/15 text-rose-100',
    cta: 'bg-rose-300 text-slate-950 hover:bg-rose-200',
    bar: 'from-rose-300 via-pink-300 to-amber-200',
    badgeBorder: 'border-rose-200 bg-rose-50 text-rose-900',
  },
};

export interface SkillIndexHeroProps {
  tone: PortalTone;
  icon: ComponentType<{ className?: string }>;
  axisBadge: string;
  countBadge: string;
  extraBadge?: string;
  titleAr: string;
  titleEn: string;
  description: string;
  primaryAction?: { to: string; label: string; isExternal?: boolean };
  studentName?: string;
  progress?: {
    completed: number;
    total: number;
    percent: number;
    points: number;
    itemSingular?: string;
    availableLabel?: string;
    completedLabel?: string;
  };
  rightPanel?: ReactNode;
  children?: ReactNode;
}

export function SkillIndexHero({
  tone,
  icon: Icon,
  axisBadge,
  countBadge,
  extraBadge,
  titleAr,
  titleEn,
  description,
  primaryAction,
  studentName,
  progress,
  rightPanel,
  children,
}: SkillIndexHeroProps) {
  const styles = heroThemeStyles[tone];

  return (
    <section
      className={`animate-page-enter relative overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br p-5 text-white shadow-xl shadow-slate-950/20 sm:p-8 lg:p-10 ${styles.gradient}`}
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full blur-3xl ${styles.glow}`}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -right-20 h-80 w-80 rounded-full border-[32px] border-white/[0.045]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/70 to-transparent"
      />

      <div className="relative z-10 grid gap-7 lg:grid-cols-[1.35fr_0.65fr] lg:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] font-black text-white backdrop-blur-md sm:text-xs">
              <Icon className={`h-3.5 w-3.5 shrink-0 ${styles.accent}`} />
              <span>{axisBadge}</span>
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-black sm:text-xs ${styles.softBadge}`}
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span>{countBadge}</span>
            </span>
            {extraBadge && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] font-black text-white/90 sm:text-xs">
                <Layers3 className="h-3.5 w-3.5 shrink-0" />
                <span>{extraBadge}</span>
              </span>
            )}
            {studentName && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] font-black text-white/95 backdrop-blur-md sm:text-xs">
                <BadgeCheck className={`h-3.5 w-3.5 shrink-0 ${styles.accent}`} />
                <span>أهلاً {studentName}</span>
              </span>
            )}
          </div>

          <h1 className="mt-4 text-balance text-2xl font-black leading-tight sm:text-4xl lg:text-5xl">
            {titleAr}{' '}
            <span className={`font-extrabold ${styles.accent}`} dir="ltr">
              {titleEn}
            </span>
          </h1>
          <p className="mt-3 max-w-2xl text-xs font-semibold leading-7 text-white/80 sm:text-sm sm:leading-8">
            {description}
          </p>

          {primaryAction && (
            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              {primaryAction.isExternal ? (
                <a
                  href={primaryAction.to}
                  className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-black shadow-md shadow-slate-950/20 transition ${styles.cta}`}
                >
                  <span>{primaryAction.label}</span>
                  <ArrowLeft className="h-4 w-4 shrink-0" />
                </a>
              ) : (
                <Link
                  to={primaryAction.to}
                  className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-black shadow-md shadow-slate-950/20 transition ${styles.cta}`}
                >
                  <span>{primaryAction.label}</span>
                  <ArrowLeft className="h-4 w-4 shrink-0" />
                </Link>
              )}
            </div>
          )}

          {children}
        </div>

        {rightPanel ? (
          rightPanel
        ) : progress ? (
          <div className="rounded-3xl border border-white/15 bg-white/10 p-4 shadow-lg shadow-slate-950/10 backdrop-blur-xl sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className={`text-[10px] font-black tracking-wide ${styles.accent}`}>
                  تقدّمكِ في المحور
                </p>
                <p className="mt-1 text-2xl font-black tabular-nums">
                  {progress.completed}
                  <span className="text-sm font-bold text-white/55"> / {progress.total}</span>
                </p>
              </div>
              <span
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 ${styles.accent}`}
              >
                <Trophy className="h-6 w-6 shrink-0" />
              </span>
            </div>

            <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-white/15">
              <div
                className={`h-full rounded-full bg-gradient-to-r transition-all duration-700 ${styles.bar}`}
                style={{ width: `${progress.percent}%` }}
              />
            </div>

            <div className="mt-2 flex items-center justify-between text-[10px] font-bold text-white/70">
              <span className="tabular-nums">{progress.percent}% مكتمل</span>
              <span className="tabular-nums">نقاط المحور: {formatPoints(progress.points)}</span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <span className="rounded-xl border border-white/10 bg-white/[0.07] px-3 py-2 text-center">
                <span className="block text-sm font-black tabular-nums text-white">
                  {progress.total}
                </span>
                <span className="block text-[9px] font-bold text-white/55">
                  {progress.availableLabel ?? progress.itemSingular ?? 'متاح'}
                </span>
              </span>
              <span className="rounded-xl border border-white/10 bg-white/[0.07] px-3 py-2 text-center">
                <span className="block text-sm font-black tabular-nums text-white">
                  {progress.completed}
                </span>
                <span className="block text-[9px] font-bold text-white/55">
                  {progress.completedLabel ?? 'منجز بنجاح'}
                </span>
              </span>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}

export interface ActivityPageShellProps {
  backTo: string;
  backLabel: string;
  positionLabel: string;
  eyebrow: string;
  titleAr: string;
  titleEn: string;
  description?: string;
  tone: PortalTone;
  icon: ComponentType<{ className?: string }>;
  metaChips?: Array<{ label: string; icon?: ComponentType<{ className?: string }> }>;
  infoCardTitle?: string;
  infoCardItems?: string[];
  headerAction?: ReactNode;
  nextActivity?: { to: string; label: string };
  children: ReactNode;
}

export function ActivityPageShell({
  backTo,
  backLabel,
  positionLabel,
  eyebrow,
  titleAr,
  titleEn,
  description,
  tone,
  icon: Icon,
  metaChips = [],
  infoCardTitle,
  infoCardItems = [],
  headerAction,
  nextActivity,
  children,
}: ActivityPageShellProps) {
  const styles = heroThemeStyles[tone];

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip bg-slate-50/50" dir="rtl">
      <PublicBackdrop />
      <PortalNav />

      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 pb-20 pt-6 sm:px-6 sm:pt-8">
        <header className="mb-5 flex flex-wrap items-center justify-between gap-2.5">
          <Link
            to={backTo}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white/90 px-3.5 py-2 text-xs font-bold text-slate-700 shadow-xs backdrop-blur-sm transition-all hover:bg-slate-50 sm:text-sm"
          >
            <ChevronRight className="h-4 w-4 shrink-0" />
            <span>{backLabel}</span>
          </Link>
          <span
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-black shadow-2xs sm:text-xs ${styles.badgeBorder}`}
          >
            <BadgeCheck className="h-3.5 w-3.5 shrink-0" />
            <span>{positionLabel}</span>
          </span>
        </header>

        <section
          className={`animate-page-enter relative overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br p-5 text-white shadow-xl shadow-slate-950/15 sm:p-8 lg:p-10 ${styles.gradient}`}
        >
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full blur-3xl ${styles.glow}`}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 -right-20 h-80 w-80 rounded-full border-[32px] border-white/[0.035]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/70 to-transparent"
          />

          <div className="relative z-10 grid gap-7 lg:grid-cols-[1.38fr_0.62fr] lg:items-start">
            <div>
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-black text-white backdrop-blur-md sm:text-xs">
                  <Sparkles className={`h-3.5 w-3.5 shrink-0 ${styles.accent}`} />
                  <span>{eyebrow}</span>
                </span>
                <span
                  className={`rounded-full border px-3 py-1 text-[11px] font-bold sm:text-xs ${styles.softBadge}`}
                  dir="ltr"
                >
                  {titleEn}
                </span>
              </div>

              <h1 className="text-balance text-2xl font-black leading-tight sm:text-4xl">
                {titleAr}
              </h1>
              {description && (
                <p className="mt-3 max-w-2xl text-sm font-semibold leading-7 text-white/80 sm:text-base sm:leading-8">
                  {description}
                </p>
              )}

              {(metaChips.length > 0 || headerAction) && (
                <div className="mt-5 flex flex-wrap items-center gap-2.5 text-[11px] font-bold sm:text-xs">
                  {metaChips.map((chip) => {
                    const ChipIcon = chip.icon ?? Clock3;
                    return (
                      <span
                        key={chip.label}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-2 backdrop-blur-md"
                      >
                        <ChipIcon className={`h-3.5 w-3.5 shrink-0 ${styles.accent}`} />
                        <span>{chip.label}</span>
                      </span>
                    );
                  })}
                  {headerAction}
                </div>
              )}
            </div>

            <div className="rounded-3xl border border-white/15 bg-white/10 p-4 shadow-lg shadow-slate-950/10 backdrop-blur-xl sm:p-5">
              <div className="mb-3 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/15 text-white">
                <Icon className="h-6 w-6 shrink-0" />
              </div>
              <h2 className="text-sm font-black text-white sm:text-base">
                {infoCardTitle ?? 'إرشادات النشاط'}
              </h2>
              <ul className="mt-2.5 space-y-2">
                {(infoCardItems.length > 0
                  ? infoCardItems
                  : [
                      'اقرئي التعليمات بتركيز قبل البدء في الحل.',
                      'تُسجَّل النقاط والأوسمة تلقائياً في ملفكِ عند الإتمام.',
                    ]
                ).map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2 text-[11px] font-semibold leading-5 text-white/80 sm:text-xs"
                  >
                    <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-300`} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <div className="mt-8 space-y-8 sm:mt-10 sm:space-y-10">{children}</div>

        <section className="mt-10 border-t border-slate-200/80 pt-7">
          <div className="flex flex-col gap-4 rounded-2xl border border-amber-200/70 bg-gradient-to-l from-white via-amber-50/40 to-violet-50/30 p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-700">
                <GraduationCap className="h-5 w-5 shrink-0" />
              </span>
              <div>
                <p className="text-sm font-black text-slate-950">
                  إشراف تعليمي: {TEACHER_OFFICIAL_NAME}
                </p>
                <p className="mt-1 text-[11px] font-semibold leading-5 text-slate-600 sm:text-xs">
                  محتوى معتمد في بوابة English Spark — إدارة تعليم جازان • متوسطة وثانوية الجرادية.
                </p>
              </div>
            </div>

            {nextActivity && (
              <Link
                to={nextActivity.to}
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-violet-700 px-5 py-2.5 text-xs font-black text-white shadow-md shadow-violet-700/20 transition hover:bg-violet-800 sm:w-auto"
              >
                <span>{nextActivity.label}</span>
                <ArrowLeft className="h-4 w-4 shrink-0" />
              </Link>
            )}
          </div>
        </section>
      </main>

      <PortalFooter />
    </div>
  );
}

export interface ActivitySectionHeadingProps {
  icon: ComponentType<{ className?: string }>;
  title: string;
  description?: string;
  badge?: string;
  tone?: PortalTone;
}

export function ActivitySectionHeading({
  icon: Icon,
  title,
  description,
  badge,
  tone = 'violet',
}: ActivitySectionHeadingProps) {
  const styles = heroThemeStyles[tone];

  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex items-start gap-3">
        <span
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border ${styles.badgeBorder}`}
        >
          <Icon className="h-5 w-5 shrink-0" />
        </span>
        <div>
          <h2 className="text-lg font-black text-slate-950 sm:text-2xl">{title}</h2>
          {description && (
            <p className="mt-1 max-w-2xl text-xs font-semibold leading-6 text-slate-600 sm:text-sm">
              {description}
            </p>
          )}
        </div>
      </div>

      {badge && (
        <span
          className={`inline-flex w-fit items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-black ${styles.badgeBorder}`}
        >
          <BadgeCheck className="h-3.5 w-3.5 shrink-0" />
          <span>{badge}</span>
        </span>
      )}
    </div>
  );
}
