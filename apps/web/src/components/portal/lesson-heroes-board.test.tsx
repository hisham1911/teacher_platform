import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { LessonHeroesBoard } from './lesson-heroes-board';
import { REWARDS_STORAGE_KEY } from '../../data/api-client/student-progress-client';
import { saveStudentIdentity } from '../../data/api-client/student-identity-client';
import type { ActivityRewardRecord } from '../../data/api-client/activity-rewards-client';

function seedRewards(rewards: ActivityRewardRecord[]) {
  localStorage.setItem(REWARDS_STORAGE_KEY, JSON.stringify(rewards));
}

describe('LessonHeroesBoard (لوحة شرف بطلات English Spark)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders clean empty state when no achievements exist', async () => {
    render(<LessonHeroesBoard />);

    expect(screen.getByText(/لوحة شرف بطلات English Spark/)).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText(/لوحة الشرف بانتظار أول إنجاز/)).toBeInTheDocument();
    });
  });

  it('renders ranked registered students, excludes local: keys, and highlights current student', async () => {
    const me = saveStudentIdentity({
      name: 'نورة محمد الشهراني',
      grade: 'الصف الثاني متوسط',
      studentKey: 'ESP-NOUR-1111',
      pin: '1234',
    });

    seedRewards([
      {
        id: 'rw-noura-1',
        studentKey: me.studentKey,
        studentName: me.name,
        axis: 'grammar',
        activitySlug: 'present-simple',
        activityTitle: 'المضارع البسيط',
        points: 100,
        score: 4,
        total: 4,
        percentage: 100,
        medal: 'gold',
        completedAt: '2026-12-15T10:00:00.000Z',
      },
      {
        id: 'rw-noura-2',
        studentKey: me.studentKey,
        studentName: me.name,
        axis: 'writing',
        activitySlug: 'paragraph-morning-routine',
        activityTitle: 'كتابة فقرة',
        points: 80,
        score: 80,
        total: 100,
        percentage: 80,
        medal: 'silver',
        completedAt: '2026-12-15T10:05:00.000Z',
      },
      {
        id: 'rw-sara-1',
        studentKey: 'ESP-SARA-2222',
        studentName: 'سارة خالد القحطاني',
        axis: 'grammar',
        activitySlug: 'present-simple',
        activityTitle: 'المضارع البسيط',
        points: 90,
        score: 9,
        total: 10,
        percentage: 90,
        medal: 'gold',
        completedAt: '2026-12-15T09:00:00.000Z',
      },
      {
        id: 'rw-local-1',
        studentKey: 'local:anonymous',
        studentName: 'طالبة محلية',
        axis: 'grammar',
        activitySlug: 'present-simple',
        activityTitle: 'المضارع البسيط',
        points: 100,
        score: 4,
        total: 4,
        percentage: 100,
        medal: 'gold',
        completedAt: '2026-12-15T08:00:00.000Z',
      },
    ]);

    render(<LessonHeroesBoard />);

    await waitFor(() => {
      expect(screen.getByText(/نورة محمد الشهراني/)).toBeInTheDocument();
      expect(screen.getByText(/سارة خالد القحطاني/)).toBeInTheDocument();
    });

    expect(screen.queryByText(/طالبة محلية/)).not.toBeInTheDocument();
    expect(screen.getByText('180 نقطة')).toBeInTheDocument();
    expect(screen.getByText('90 نقطة')).toBeInTheDocument();
    expect(screen.getByText('أنتِ')).toBeInTheDocument();
  });

  it('refreshes leaderboard entries when clicking تحديث', async () => {
    render(<LessonHeroesBoard />);

    await waitFor(() => {
      expect(screen.getByText(/لوحة الشرف بانتظار أول إنجاز/)).toBeInTheDocument();
    });

    seedRewards([
      {
        id: 'rw-reem-1',
        studentKey: 'ESP-REEM-3333',
        studentName: 'ريم عبد العزيز السالم',
        axis: 'reading',
        activitySlug: 'my-daily-routine',
        activityTitle: 'روتيني اليومي',
        points: 100,
        score: 5,
        total: 5,
        percentage: 100,
        medal: 'gold',
        completedAt: '2026-12-15T11:00:00.000Z',
      },
    ]);

    fireEvent.click(screen.getByRole('button', { name: /تحديث/ }));

    await waitFor(() => {
      expect(screen.getByText(/ريم عبد العزيز السالم/)).toBeInTheDocument();
    });
  });
});
