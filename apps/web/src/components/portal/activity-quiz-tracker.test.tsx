import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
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

    const { container } = render(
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
    expect(screen.getByText('تألّق رائع يا ليان محمد!')).toBeInTheDocument();

    const printableCard = container.querySelector('#spark-achievement-card-print');
    expect(printableCard).not.toBeNull();
    const card = within(printableCard as HTMLElement);
    expect(card.getByText(/بطاقة إنجاز وتميّز/i)).toBeInTheDocument();
    expect(card.getByText('ليان محمد')).toBeInTheDocument();
    expect(card.getByText('1 / 1')).toBeInTheDocument();
    expect(card.getByText('100%')).toBeInTheDocument();
    expect(card.getByText(/ميدالية ذهبية/i)).toBeInTheDocument();
    expect(card.getByText('+100 نقطة')).toBeInTheDocument();
    expect(card.getByText('معلمات اللغة الإنجليزية')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /طباعة البطاقة/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /مشاركة عبر واتساب/i })).toHaveAttribute(
      'href',
      expect.stringContaining('https://wa.me/?text='),
    );

    const rewards = getRewardsByStudent(identity.name, identity.studentKey);
    expect(rewards).toHaveLength(1);
    expect(rewards[0]?.points).toBe(100);
    expect(rewards[0]?.medal).toBe('gold');
  });

  it('warns before starting and prompts for name and grade when no profile exists yet', () => {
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

    expect(
      screen.getByText(/تنبيه: نقاطكِ وتقدّمكِ لن تُحفظ بدون ملف طالبة/i),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /goes/i }));
    expect(
      screen.getByText(/أنتِ تتدربين بدون ملف طالبة — لن تُحفظ نتيجتكِ/i),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /عرض النتيجة النهائية/i }));

    expect(screen.getByText(/النتيجة غير محفوظة بعد/i)).toBeInTheDocument();
    expect(screen.getByText(/أحسنتِ! احفظي نقاطكِ في ملف الطالبة الآن حتى لا تضيع/i)).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText(/مثال: سارة بنت خالد/i), {
      target: { value: 'جود القحطاني' },
    });
    fireEvent.click(screen.getByRole('button', { name: /حفظ النقاط في ملفي/i }));

    expect(screen.getByText(/تم تسجيل الإنجاز في القراءة Reading/i)).toBeInTheDocument();
    expect(screen.getByText(/بطاقة إنجاز وتميّز/i)).toBeInTheDocument();
    expect(screen.getByText('جود القحطاني')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /طباعة البطاقة/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /مشاركة عبر واتساب/i })).toBeInTheDocument();
    const rewards = getRewardsByStudent('جود القحطاني');
    expect(rewards).toHaveLength(1);
    expect(rewards[0]?.axis).toBe('reading');
  });
});
