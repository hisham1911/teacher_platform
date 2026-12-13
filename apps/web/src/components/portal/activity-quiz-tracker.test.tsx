import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { ActivityQuizTracker } from './activity-quiz-tracker';
import { saveStudentIdentity } from '../../data/api-client/student-identity-client';
import { getRewardsByStudent } from '../../data/api-client/activity-rewards-client';
import type { QuizQuestion } from '../../data/content/types';

const sampleQuestions: QuizQuestion[] = [
  {
    id: 'q1',
    prompt: 'She ___ to school every day.',
    options: [
      { text: 'goes', isCorrect: true },
      { text: 'go', isCorrect: false },
    ],
  },
];

describe('ActivityQuizTracker', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('automatically records points and gold medal when a student profile exists', () => {
    const identity = saveStudentIdentity(
      { name: 'ليان محمد', grade: 'الصف الأول متوسط' },
      { syncCloud: false },
    );

    render(
      <MemoryRouter>
        <ActivityQuizTracker
          activitySlug="present-simple"
          activityTitle="المضارع البسيط"
          axis="grammar"
          questions={sampleQuestions}
        />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: /goes/i }));
    fireEvent.click(screen.getByRole('button', { name: /عرض النتيجة النهائية/i }));

    expect(screen.getByText(/تم تسجيل الإنجاز في القواعد Grammar/i)).toBeInTheDocument();
    expect(screen.getByText(/وسام ذهبي/i)).toBeInTheDocument();
    expect(screen.getByText(/\+100 نقطة/)).toBeInTheDocument();

    const rewards = getRewardsByStudent(identity.name, identity.studentKey);
    expect(rewards).toHaveLength(1);
    expect(rewards[0]?.points).toBe(100);
    expect(rewards[0]?.medal).toBe('gold');
  });

  it('prompts for name and preparatory/secondary grade when no profile exists yet', () => {
    render(
      <MemoryRouter>
        <ActivityQuizTracker
          activitySlug="reading-1"
          activityTitle="نص القراءة الأول"
          axis="reading"
          questions={sampleQuestions}
        />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: /goes/i }));
    fireEvent.click(screen.getByRole('button', { name: /عرض النتيجة النهائية/i }));

    expect(screen.getByText(/أحسنتِ! احفظي نقاطكِ في ملف الطالبة/i)).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText(/مثال: سارة بنت خالد/i), {
      target: { value: 'جود القحطاني' },
    });
    fireEvent.click(screen.getByRole('button', { name: /حفظ النقاط في ملفي/i }));

    expect(screen.getByText(/تم تسجيل الإنجاز في القراءة Reading/i)).toBeInTheDocument();
    const rewards = getRewardsByStudent('جود القحطاني');
    expect(rewards).toHaveLength(1);
    expect(rewards[0]?.axis).toBe('reading');
  });
});
