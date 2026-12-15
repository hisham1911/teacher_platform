import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import StudentProfilePage from './student-profile-page';
import { saveStudentIdentity } from '../../data/api-client/student-identity-client';
import { recordActivityCompletion } from '../../data/api-client/activity-rewards-client';
import { studentResultsClient } from '../../data/api-client/guestbook-client';

describe('StudentProfilePage (/profile)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('allows creating a profile with preparatory/secondary grades only and generates ESP key + PIN', async () => {
    render(
      <MemoryRouter>
        <StudentProfilePage />
      </MemoryRouter>,
    );

    const gradeSelect = screen.getByLabelText('الصف الدراسي');
    const optionsText = Array.from(gradeSelect.querySelectorAll('option')).map(
      (opt) => opt.textContent ?? '',
    );
    expect(optionsText.some((text) => text.includes('الابتدائي'))).toBe(false);
    expect(optionsText).toContain('الصف الأول متوسط');
    expect(optionsText).toContain('المرحلة الثانوية — ثالث ثانوي');

    fireEvent.change(screen.getByLabelText('اسم الطالبة'), {
      target: { value: 'شهد عبدالله' },
    });
    fireEvent.change(gradeSelect, { target: { value: 'الصف الثالث متوسط' } });
    fireEvent.click(screen.getByRole('button', { name: /إنشاء ملفي وحفظ إنجازاتي/i }));

    expect(screen.getByRole('heading', { name: 'شهد عبدالله' })).toBeInTheDocument();
    expect(screen.getAllByText(/ESP-[A-Z0-9]{4}-[A-Z2-9]{4}/).length).toBeGreaterThanOrEqual(1);
    await waitFor(() => {
      expect(screen.getByText('إحصائياتكِ في المسابقات')).toBeInTheDocument();
    });
  });

  it('displays points, medals, skill-axis progress, badge gallery, streak, and inline hide confirmation', async () => {
    saveStudentIdentity(
      { name: 'سارة خالد', grade: 'المرحلة الثانوية — أول ثانوي' },
      { syncCloud: false },
    );
    recordActivityCompletion({
      axis: 'grammar',
      activitySlug: 'present-simple',
      activityTitle: 'المضارع البسيط',
      score: 4,
      total: 4,
      percentage: 100,
      points: 100,
    });
    recordActivityCompletion({
      axis: 'reading',
      activitySlug: 'reading-1',
      activityTitle: 'نص القراءة الأول',
      score: 4,
      total: 5,
      percentage: 80,
      points: 80,
    });

    render(
      <MemoryRouter>
        <StudentProfilePage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'سارة خالد' })).toBeInTheDocument();
    expect(screen.getByText(/المجموع 180 نقطة/)).toBeInTheDocument();
    expect(screen.getByText('الأوسمة المكتسبة')).toBeInTheDocument();
    expect(screen.getByText('معرض الأوسمة والإنجازات')).toBeInTheDocument();
    expect(screen.getAllByText(/3 من 10 أوسمة مكتسبة/)).toHaveLength(2);
    expect(screen.getByText(/عضو منذ/)?.textContent).not.toMatch(/[\u0660-\u0669]/);
    await waitFor(() => {
      expect(document.querySelector('[data-challenge-stats="speed"]')).toHaveTextContent(
        '0 محاولات',
      );
    });

    // Inline two-step hide confirmation (no window.confirm)
    fireEvent.click(screen.getByRole('button', { name: /إخفاء الملف من هذا الجهاز/i }));
    expect(screen.getByText(/هل أنتِ متأكدة؟/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /نعم، إخفاء الملف/i }));
    expect(screen.getByRole('heading', { name: /مرحباً بكِ في ملف الطالبة/i })).toBeInTheDocument();
  });

  it('displays per-challenge competition stats and out-of-top-10 rank consistent with competition points breakdown', async () => {
    const identity = saveStudentIdentity(
      { name: 'نورة خالد', grade: 'الصف الثاني متوسط' },
      { syncCloud: false },
    );
    recordActivityCompletion({
      axis: 'competitions',
      activitySlug: 'speed',
      activityTitle: 'تحدي السرعة 60 ثانية',
      score: 11,
      total: 20,
      percentage: 55,
      points: 55,
      studentName: identity.name,
      studentGrade: identity.grade,
    });

    for (let idx = 0; idx < 11; idx += 1) {
      await studentResultsClient.recordResult({
        studentName: `متنافسة ${idx + 1}`,
        studentKey: `ESP-R${String(idx).padStart(3, '0')}-AAAA`,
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
      score: 11,
      totalQuestions: 20,
    });

    render(
      <MemoryRouter>
        <StudentProfilePage />
      </MemoryRouter>,
    );

    expect(screen.getByText(/المجموع 55 نقطة/)).toBeInTheDocument();
    expect(screen.getByText('إحصائياتكِ في المسابقات')).toBeInTheDocument();

    await waitFor(() => {
      const speedRow = document.querySelector('[data-challenge-stats="speed"]');
      expect(speedRow).toHaveTextContent('11 pts');
      expect(speedRow).toHaveTextContent('محاولة واحدة');
      expect(speedRow).toHaveTextContent('#12 من 12');
      expect(speedRow).toHaveTextContent('+55 نقطة');
    });
  });
});
