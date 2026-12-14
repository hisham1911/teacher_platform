import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { ChampionsLeaderboard } from './champions-leaderboard';
import { studentResultsClient } from '../../data/api-client/guestbook-client';
import { saveStudentIdentity } from '../../data/api-client/student-identity-client';
import { recordActivityCompletion } from '../../data/api-client/activity-rewards-client';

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
    expect(screen.getByRole('button', { name: /تحديد المستوى/i })).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getAllByText(/سارة علي حكمي/i)[0]).toBeInTheDocument();
    });
  });

  it('switches between million, speed, and placement tabs', async () => {
    await studentResultsClient.recordResult({
      studentName: 'أثير حسن عريشي',
      studentGrade: 'الصف الثاني متوسط',
      category: 'speed',
      activityTitle: 'تحدي السرعة Spark',
      score: 22,
      totalQuestions: 22,
    });
    await studentResultsClient.recordResult({
      studentName: 'مرام خالد السبيعي',
      studentGrade: 'الصف الثالث متوسط',
      category: 'placement',
      activityTitle: 'التشخيص الشامل',
      score: 18,
      totalQuestions: 20,
    });

    render(<ChampionsLeaderboard showTabs={true} category="all" />);

    fireEvent.click(screen.getByRole('button', { name: /أبطال تحدي السرعة/i }));
    await waitFor(() => {
      expect(screen.getAllByText(/أثير حسن عريشي/i)[0]).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /تحديد المستوى/i }));
    await waitFor(() => {
      expect(screen.getAllByText(/مرام خالد السبيعي/i)[0]).toBeInTheDocument();
      expect(screen.getByText('18 / 20')).toBeInTheDocument();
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

  it('highlights the current student row with أنتِ badge, shows attempts, and counts competition points consistent with profile', async () => {
    const identity = saveStudentIdentity(
      { name: 'شهد عبدالله', grade: 'الصف الثاني متوسط' },
      { syncCloud: false },
    );
    recordActivityCompletion({
      axis: 'competitions',
      activitySlug: 'speed',
      activityTitle: 'تحدي السرعة 60 ثانية',
      score: 12,
      total: 20,
      percentage: 60,
      points: 60,
      studentName: identity.name,
      studentGrade: identity.grade,
    });
    await studentResultsClient.recordResult({
      studentName: 'نورة فهد',
      studentKey: 'ESP-TOP1-AAAA',
      studentGrade: 'الصف الثالث متوسط',
      category: 'speed',
      activityTitle: 'تحدي السرعة Spark',
      score: 18,
      totalQuestions: 22,
    });
    await studentResultsClient.recordResult({
      studentName: identity.name,
      studentKey: identity.studentKey,
      studentGrade: identity.grade,
      category: 'speed',
      activityTitle: 'تحدي السرعة Spark',
      score: 7,
      totalQuestions: 15,
    });
    await studentResultsClient.recordResult({
      studentName: identity.name,
      studentKey: identity.studentKey,
      studentGrade: identity.grade,
      category: 'speed',
      activityTitle: 'تحدي السرعة Spark',
      score: 12,
      totalQuestions: 20,
    });

    render(<ChampionsLeaderboard category="speed" showTabs={false} />);

    await waitFor(() => {
      expect(screen.getByText('نقاطكِ في المسابقات: 60 نقطة')).toBeInTheDocument();
      expect(screen.getByText('#2 من 2')).toBeInTheDocument();
      expect(screen.getByText('أنتِ')).toBeInTheDocument();
      expect(screen.getAllByText('محاولتان').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('12 pts').length).toBeGreaterThanOrEqual(1);
    });

    // Only one row per student (no duplicate entries)
    expect(screen.getAllByText('شهد عبدالله')).toHaveLength(1);
  });

  it('shows the student rank and pinned row even when outside the top ten', async () => {
    const identity = saveStudentIdentity(
      { name: 'ريم القحطاني', grade: 'الصف الأول متوسط' },
      { syncCloud: false },
    );

    for (let idx = 0; idx < 11; idx += 1) {
      await studentResultsClient.recordResult({
        studentName: `متسابقة ${idx + 1}`,
        studentKey: `ESP-T${String(idx).padStart(2, '0')}0-AAAA`,
        studentGrade: 'الصف الثاني متوسط',
        category: 'million',
        activityTitle: 'تحدي المليون Spark',
        score: 15 - Math.floor(idx / 3),
        totalQuestions: 15,
      });
    }

    recordActivityCompletion({
      axis: 'competitions',
      activitySlug: 'million',
      activityTitle: 'تحدي Spark',
      score: 4,
      total: 15,
      percentage: 27,
      points: 40,
      studentName: identity.name,
      studentGrade: identity.grade,
    });
    await studentResultsClient.recordResult({
      studentName: identity.name,
      studentKey: identity.studentKey,
      studentGrade: identity.grade,
      category: 'million',
      activityTitle: 'تحدي المليون Spark',
      score: 4,
      totalQuestions: 15,
    });

    render(<ChampionsLeaderboard category="million" showTabs={false} limit={10} />);

    await waitFor(() => {
      expect(screen.getByText('موقعكِ الحالي في الترتيب')).toBeInTheDocument();
      expect(screen.getByText('المركز #12 من 12')).toBeInTheDocument();
      expect(screen.getByText('#12 من 12')).toBeInTheDocument();
    });

    const myPinnedRow = document.querySelector('[data-outside-top-limit="true"][data-current-student="true"]');
    expect(myPinnedRow).not.toBeNull();
    expect(myPinnedRow).toHaveTextContent('ريم القحطاني');
    expect(myPinnedRow).toHaveTextContent('Lv.4');
  });
});
