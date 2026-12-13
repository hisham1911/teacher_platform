import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { ChampionsLeaderboard } from './champions-leaderboard';
import { studentResultsClient } from '../../data/api-client/guestbook-client';

describe('ChampionsLeaderboard component', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('renders clean empty state when no competition attempts have been recorded', async () => {
    render(<ChampionsLeaderboard showTabs={true} category="all" />);

    await waitFor(() => {
      expect(screen.getByText(/لا توجد محاولات مسجلة في هذا التحدي بعد/i)).toBeInTheDocument();
    });
  });

  it('renders leaderboard title and default tab with recorded results', async () => {
    await studentResultsClient.recordResult({
      studentName: 'سارة علي حكمي',
      studentGrade: 'الصف الثاني متوسط',
      category: 'million',
      activityTitle: 'تحدي المليون Spark',
      score: 15,
      totalQuestions: 15,
    });

    render(<ChampionsLeaderboard showTabs={true} category="all" />);

    expect(screen.getByText(/لوحة شرف المتصدرين/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /أبطال تحدي المليون/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /أبطال تحدي السرعة/i })).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getAllByText(/سارة علي حكمي/i)[0]).toBeInTheDocument();
    });
  });

  it('switches between million and speed tabs', async () => {
    await studentResultsClient.recordResult({
      studentName: 'أثير حسن عريشي',
      studentGrade: 'الصف الثاني متوسط',
      category: 'speed',
      activityTitle: 'تحدي السرعة Spark',
      score: 22,
      totalQuestions: 22,
    });

    render(<ChampionsLeaderboard showTabs={true} category="all" />);

    const speedTab = screen.getByRole('button', { name: /أبطال تحدي السرعة/i });
    fireEvent.click(speedTab);

    await waitFor(() => {
      expect(screen.getAllByText(/أثير حسن عريشي/i)[0]).toBeInTheDocument();
    });
  });

  it('displays podium medal for first place', async () => {
    await studentResultsClient.recordResult({
      studentName: 'سارة علي حكمي',
      studentGrade: 'الصف الثاني متوسط',
      category: 'million',
      activityTitle: 'تحدي المليون Spark',
      score: 15,
      totalQuestions: 15,
    });

    render(<ChampionsLeaderboard category="million" showTabs={false} />);

    await waitFor(() => {
      expect(screen.getByText('🥇')).toBeInTheDocument();
      expect(screen.getByText(/بطل الصدارة 👑/i)).toBeInTheDocument();
    });
  });
});
