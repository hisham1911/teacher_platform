/**
 * Deterministic student badges computed from English Spark activity completions and streak.
 */
import type { ComponentType } from 'react';
import {
  Award,
  BookOpen,
  BookText,
  Compass,
  Crown,
  Flame,
  Headphones,
  PenLine,
  Timer,
} from 'lucide-react';
import { SaudiEmblemIcon } from '../../components/portal/saudi-emblem-icon';
import type { ActivityRewardRecord } from '../../data/api-client/activity-rewards-client';
import type { StudentQuizResultRecord } from '../../data/api-client/guestbook-client';
import {
  formatCompletedGrammar,
  formatCompletedListening,
  formatCompletedReading,
  formatCompletedWriting,
  formatConsecutiveDays,
  formatPerfectTimes,
} from '../../lib/arabic-format';
import { dedupeStudentRewards } from './spark-points';

export interface StudentBadgeItem {
  id: string;
  title: string;
  description: string;
  category: string;
  icon: ComponentType<{ className?: string }>;
  color: string;
  unlocked: boolean;
  progressText: string;
}

export function computeStudentBadges({
  rewards,
  results,
  streak,
}: {
  rewards: ActivityRewardRecord[];
  results: StudentQuizResultRecord[];
  streak: number;
}): StudentBadgeItem[] {
  const uniqueRewards = dedupeStudentRewards(rewards);
  const grammarCount = uniqueRewards.filter((r) => r.axis === 'grammar').length;
  const readingCount = uniqueRewards.filter((r) => r.axis === 'reading').length;
  const listeningCount = uniqueRewards.filter((r) => r.axis === 'listening').length;
  const writingCount = uniqueRewards.filter((r) => r.axis === 'writing').length;
  const perfectCount = uniqueRewards.filter((r) => r.percentage === 100).length;

  const hasCompetition = (slug: string, category: StudentQuizResultRecord['category']) =>
    uniqueRewards.some((r) => r.axis === 'competitions' && r.activitySlug === slug) ||
    results.some((r) => r.category === category);

  const millionDone = hasCompetition('million', 'million');
  const speedDone = hasCompetition('speed', 'speed');
  const placementDone = hasCompetition('placement', 'placement');
  const nationalDone = hasCompetition('national-journey', 'competition');

  return [
    {
      id: 'badge-grammar',
      title: 'وسام إتقان القواعد',
      description: 'إتمام اختبار قاعدة نحوية واحدة على الأقل في قسم القواعد.',
      category: 'القواعد Grammar',
      icon: BookOpen,
      color: 'from-violet-600 to-indigo-700',
      unlocked: grammarCount >= 1,
      progressText: grammarCount >= 1 ? formatCompletedGrammar(grammarCount) : 'ابدئي قاعدة نحوية',
    },
    {
      id: 'badge-reading',
      title: 'وسام مستكشفة القراءة',
      description: 'قراءة نص إنجليزي والإجابة عن أسئلة الفهم والاستيعاب.',
      category: 'القراءة Reading',
      icon: BookText,
      color: 'from-sky-500 to-blue-700',
      unlocked: readingCount >= 1,
      progressText: readingCount >= 1 ? formatCompletedReading(readingCount) : 'اقرئي نصاً تفاعلياً',
    },
    {
      id: 'badge-listening',
      title: 'وسام مهارة الاستماع',
      description: 'إتمام نشاط استماع وفهم سمعي بنجاح.',
      category: 'الاستماع Listening',
      icon: Headphones,
      color: 'from-purple-600 to-fuchsia-600',
      unlocked: listeningCount >= 1,
      progressText: listeningCount >= 1 ? formatCompletedListening(listeningCount) : 'جرّبي نشاط استماع',
    },
    {
      id: 'badge-writing',
      title: 'وسام كاتبة الإنجليزية',
      description: 'إنجاز تدريب في ترتيب الجمل أو التصحيح أو كتابة الفقرة.',
      category: 'الكتابة Writing',
      icon: PenLine,
      color: 'from-emerald-600 to-teal-700',
      unlocked: writingCount >= 1,
      progressText: writingCount >= 1 ? formatCompletedWriting(writingCount) : 'اكتبي تدريبكِ الأول',
    },
    {
      id: 'badge-million',
      title: 'وسام تحدي Spark',
      description: 'خوض تحدي Spark التصاعدي وتسجيل النتيجة في ملفكِ.',
      category: 'المسابقات',
      icon: Crown,
      color: 'from-amber-500 to-amber-700',
      unlocked: millionDone,
      progressText: millionDone ? 'مُنجز بفخر ✦' : 'خوضي تحدي Spark',
    },
    {
      id: 'badge-speed',
      title: 'وسام تحدي السرعة',
      description: 'إتمام تحدي الـ 60 ثانية لسرعة البديهة في اللغة الإنجليزية.',
      category: 'المسابقات',
      icon: Timer,
      color: 'from-rose-500 to-pink-600',
      unlocked: speedDone,
      progressText: speedDone ? 'سرعة وإتقان ⚡' : 'جرّبي تحدي السرعة',
    },
    {
      id: 'badge-placement',
      title: 'وسام تحديد المستوى',
      description: 'إكمال اختبار تحديد المستوى والتشخيص اللغوي (CEFR).',
      category: 'التشخيص',
      icon: Compass,
      color: 'from-indigo-600 to-violet-700',
      unlocked: placementDone,
      progressText: placementDone ? 'تم التشخيص ✓' : 'اكتشفي مستواكِ',
    },
    {
      id: 'badge-national',
      title: 'وسام سفيرة الوطن',
      description: 'إتمام رحلة مبادرة «في القلب وطن وقيادة» بالإنجليزية.',
      category: 'المبادرات',
      icon: SaudiEmblemIcon,
      color: 'from-emerald-700 to-emerald-900',
      unlocked: nationalDone,
      progressText: nationalDone ? 'سفيرة الوطن 🇸🇦' : 'ابدئي رحلة المجد',
    },
    {
      id: 'badge-perfect',
      title: 'وسام العلامة الكاملة',
      description: 'تحقيق نسبة 100% في أي اختبار أو تدريب لغوي.',
      category: 'التميّز',
      icon: Award,
      color: 'from-violet-700 to-purple-800',
      unlocked: perfectCount > 0,
      progressText: perfectCount > 0 ? formatPerfectTimes(perfectCount) : 'اسعي لـ 100%',
    },
    {
      id: 'badge-streak',
      title: 'وسام المواظبة اليومية',
      description: 'الاستمرار في التعلّم والتقدّم ليومين متتاليين أو أكثر.',
      category: 'المواظبة',
      icon: Flame,
      color: 'from-orange-500 to-rose-600',
      unlocked: streak >= 2,
      progressText: streak >= 2 ? `${formatConsecutiveDays(streak)} 🔥` : 'تواصلي ليومين متتاليين',
    },
  ];
}
