import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { StudentCompetitionStats } from './student-competition-stats';
import { saveStudentIdentity } from '../../data/api-client/student-identity-client';
import { recordActivityCompletion } from '../../data/api-client/activity-rewards-client';
import { studentResultsClient } from '../../data/api-client/guestbook-client';
import {
  buildAllCompetitionLeaderboards,
} from '../../data/api-client/competition-stats-client';

describe('StudentCompetitionStats component', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('shows compact horizontal profile bar when no student identity is stored (both card and embedded)', () => {
    const emptyBoards = buildAllCompetitionLeaderboards([], null);
    const { rerender } = render(
      <MemoryRouter>
        <StudentCompetitionStats leaderboards={emptyBoards} />
      </MemoryRouter>,
    );

    expect(screen.getByText(/أنشئي ملفكِ لتُحسب نتائجكِ وترتيبكِ/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /أنشئي ملفكِ الآن/i })).toHaveAttribute(
      'href',
      '/profile',
    );
    expect(document.querySelector('[data-competition-stats-variant="card"]')).not.toBeNull();

    rerender(
      <MemoryRouter>
        <StudentCompetitionStats leaderboards={emptyBoards} variant="embedded" />
      </MemoryRouter>,
    );

    expect(document.querySelector('[data-competition-stats-variant="embedded"]')).not.toBeNull();
    expect(document.querySelector('[data-stats-empty-bar="true"]')).not.toBeNull();
  });

  it('renders best score, attempts, out-of-top-10 rank, and consistent competition points for every challenge', async () => {
    const identity = saveStudentIdentity(
      { name: 'شهد عبدالله', grade: 'الصف الثاني متوسط' },
      { syncCloud: false },
    );

    recordActivityCompletion({
      axis: 'competitions',
      activitySlug: 'speed',
      activityTitle: 'تحدي السرعة 60 ثانية',
      score: 10,
      total: 20,
      percentage: 50,
      points: 50,
      studentName: identity.name,
      studentGrade: identity.grade,
    });

    for (let idx = 0; idx < 11; idx += 1) {
      await studentResultsClient.recordResult({
        studentName: `متسابقة ${idx + 1}`,
        studentKey: `ESP-X${String(idx).padStart(3, '0')}-AAAA`,
        studentGrade: 'الصف الثاني متوسط',
        category: 'speed',
        activityTitle: 'تحدي السرعة Spark',
        score: 25 - idx,
        totalQuestions: 25,
      });
    }

    await studentResultsClient.recordResult({
      studentName: identity.name,
      studentKey: identity.studentKey,
      studentGrade: identity.grade,
      category: 'speed',
      activityTitle: 'تحدي السرعة Spark',
      score: 6,
      totalQuestions: 20,
    });
    await studentResultsClient.recordResult({
      studentName: identity.name,
      studentKey: identity.studentKey,
      studentGrade: identity.grade,
      category: 'speed',
      activityTitle: 'تحدي السرعة Spark',
      score: 10,
      totalQuestions: 20,
    });
    await studentResultsClient.recordResult({
      studentName: identity.name,
      studentKey: identity.studentKey,
      studentGrade: identity.grade,
      category: 'placement',
      activityTitle: 'التشخيص الشامل',
      score: 18,
      totalQuestions: 20,
    });

    const all = await studentResultsClient.getAllResults({ deduplicate: false });
    const boards = buildAllCompetitionLeaderboards(all, identity);

    render(
      <MemoryRouter>
        <StudentCompetitionStats leaderboards={boards} mode="competitions" />
      </MemoryRouter>,
    );

    // 50 from speed reward + 90 from placement legacy result = 140
    expect(screen.getByText('140 نقطة')).toBeInTheDocument();

    const speedRow = document.querySelector('[data-challenge-stats="speed"]');
    expect(speedRow).toHaveTextContent('10 pts');
    expect(speedRow).toHaveTextContent('محاولتان');
    expect(speedRow).toHaveTextContent('#12 من 12');
    expect(speedRow).toHaveTextContent('+50 نقطة');

    const placementRow = document.querySelector('[data-challenge-stats="placement"]');
    expect(placementRow).toHaveTextContent('18 / 20');
    expect(placementRow).toHaveTextContent('محاولة واحدة');
    expect(placementRow).toHaveTextContent('#1 من 1');
    expect(placementRow).toHaveTextContent('+90 نقطة');
  });
});
