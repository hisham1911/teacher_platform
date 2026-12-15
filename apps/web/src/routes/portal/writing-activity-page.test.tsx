import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import WritingActivityPage from './writing-activity-page';
import {
  getStudentIdentity,
  saveStudentIdentity,
} from '../../data/api-client/student-identity-client';
import { getRewardsByStudent } from '../../data/api-client/activity-rewards-client';

function renderParagraphPrompt() {
  return render(
    <MemoryRouter initialEntries={['/writing/paragraph-morning-routine']}>
      <Routes>
        <Route path="/writing/:promptSlug" element={<WritingActivityPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('WritingActivityPage achievement card integration', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('displays achievement card with score out of 100 and 80 points for a saved student profile', () => {
    saveStudentIdentity(
      { name: 'هند العتيبي', grade: 'الصف الثالث متوسط' },
      { syncCloud: false },
    );

    const { container } = renderParagraphPrompt();

    fireEvent.change(screen.getByLabelText(/اكتب إجابتك باللغة الإنجليزية/i), {
      target: { value: 'I wake up early and eat breakfast every morning' },
    });
    fireEvent.click(screen.getByRole('button', { name: /تحقق من الإجابة وعرض النموذج/i }));

    const card = within(container.querySelector('#spark-achievement-card-print') as HTMLElement);
    expect(card.getByText('بطاقة إنجاز وتميّز')).toBeInTheDocument();
    expect(card.getByText('هند العتيبي')).toBeInTheDocument();
    expect(card.getByText('80 / 100')).toBeInTheDocument();
    expect(card.getByText('80%')).toBeInTheDocument();
    expect(card.getByText('+80 نقطة')).toBeInTheDocument();
    expect(card.getByText('معلمات اللغة الإنجليزية')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /طباعة البطاقة/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /مشاركة عبر واتساب/i })).toHaveAttribute(
      'href',
      expect.stringContaining('https://wa.me/?text='),
    );
  });

  it('creates a profile on submission when none exists and then renders the writing achievement card', () => {
    const { container } = renderParagraphPrompt();

    fireEvent.change(screen.getByLabelText(/اكتب إجابتك باللغة الإنجليزية/i), {
      target: { value: 'I wake up at six and pray Fajr then go to school' },
    });
    fireEvent.click(screen.getByRole('button', { name: /تحقق من الإجابة وعرض النموذج/i }));

    expect(screen.getByText(/احفظي نقاط هذا التدريب \(80 نقطة\)/i)).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText(/مثال: سارة بنت خالد/i), {
      target: { value: 'ندى العمري' },
    });
    fireEvent.click(screen.getByRole('button', { name: /حفظ في ملفي/i }));

    const createdIdentity = getStudentIdentity();
    expect(createdIdentity?.name).toBe('ندى العمري');
    const card = within(container.querySelector('#spark-achievement-card-print') as HTMLElement);
    expect(card.getByText('بطاقة إنجاز وتميّز')).toBeInTheDocument();
    expect(card.getByText('ندى العمري')).toBeInTheDocument();
    expect(card.getByText('80 / 100')).toBeInTheDocument();
    expect(card.getByText('+80 نقطة')).toBeInTheDocument();

    const rewards = getRewardsByStudent('ندى العمري', createdIdentity?.studentKey);
    expect(rewards).toHaveLength(1);
    expect(rewards[0]?.score).toBe(80);
    expect(rewards[0]?.total).toBe(100);
    expect(rewards[0]?.points).toBe(80);
  });

  it('uses one answer box for word-builder prompts, Arabic placeholders, single instruction, and no-profile warning', () => {
    render(
      <MemoryRouter initialEntries={['/writing/order-sentence-museum']}>
        <Routes>
          <Route path="/writing/:promptSlug" element={<WritingActivityPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(
      screen.getByText(/تنبيه: نقاطكِ وتقدّمكِ لن تُحفظ بدون ملف طالبة/i),
    ).toBeInTheDocument();

    // Instruction appears only once
    expect(
      screen.getAllByText('رتب الكلمات التالية لتكوين جملة إنجليزية صحيحة في زمن الماضي البسيط.'),
    ).toHaveLength(1);

    // No duplicate answer box or English placeholder
    expect(screen.queryByText(/Build your sentence above/i)).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText(/Type your/i)).not.toBeInTheDocument();

    // Masculine teacher wording preserved (LEAVE AS IS Point 4)
    expect(
      screen.getByText(/منطقة الإجابة — اضغط على أي كلمة لإزالتها وإعادتها للقائمة:/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /تحقق من الإجابة وعرض النموذج/i }),
    ).toBeInTheDocument();
  });
});
