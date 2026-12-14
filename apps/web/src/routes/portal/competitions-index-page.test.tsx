import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import CompetitionsIndexPage from './competitions-index-page';
import { saveStudentIdentity } from '../../data/api-client/student-identity-client';
import { recordActivityCompletion } from '../../data/api-client/activity-rewards-client';
import { studentResultsClient } from '../../data/api-client/guestbook-client';

describe('CompetitionsIndexPage (/competitions)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('shows per-card stats, competition points matching profile, out-of-top-10 rank, and own-row highlight', async () => {
    const identity = saveStudentIdentity(
      { name: 'هند السعيد', grade: 'الصف الثالث متوسط' },
      { syncCloud: false },
    );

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

    for (let idx = 0; idx < 11; idx += 1) {
      await studentResultsClient.recordResult({
        studentName: `طالبة ${idx + 1}`,
        studentKey: `ESP-TOP${idx}-AAAA`,
        studentGrade: 'الصف الثاني متوسط',
        category: 'million',
        activityTitle: 'تحدي المليون Spark',
        score: 15 - Math.floor(idx / 3),
        totalQuestions: 15,
      });
    }

    await studentResultsClient.recordResult({
      studentName: identity.name,
      studentKey: identity.studentKey,
      studentGrade: identity.grade,
      category: 'million',
      activityTitle: 'تحدي المليون Spark',
      score: 2,
      totalQuestions: 15,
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
    await studentResultsClient.recordResult({
      studentName: identity.name,
      studentKey: identity.studentKey,
      studentGrade: identity.grade,
      category: 'speed',
      activityTitle: 'تحدي السرعة Spark',
      score: 12,
      totalQuestions: 20,
    });

    render(
      <MemoryRouter>
        <CompetitionsIndexPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      // Total competition points: 40 + 60 = 100
      expect(screen.getByText('100 نقطة')).toBeInTheDocument();
      // Outside top 10 pinned rank in the live leaderboard
      expect(screen.getByText('موقعكِ الحالي في الترتيب')).toBeInTheDocument();
      expect(screen.getByText('المركز #12 من 12')).toBeInTheDocument();
      expect(screen.getByText('أنتِ')).toBeInTheDocument();
    });

    // Per-card stats strip on the Million card
    const millionCardStats = document.querySelector('[data-comp-card-stats="million"]');
    expect(millionCardStats).toHaveTextContent('Lv.4');
    expect(millionCardStats).toHaveTextContent('محاولتان');
    expect(millionCardStats).toHaveTextContent('#12 من 12');

    // Stats panel challenge row for Million
    const millionPanelRow = document.querySelector('[data-challenge-stats="million"]');
    expect(millionPanelRow).toHaveTextContent('Lv.4');
    expect(millionPanelRow).toHaveTextContent('محاولتان');
    expect(millionPanelRow).toHaveTextContent('#12 من 12');
    expect(millionPanelRow).toHaveTextContent('+40 نقطة');
  });
});
