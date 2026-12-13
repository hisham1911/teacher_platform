import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import StudentProfilePage from './student-profile-page';
import { saveStudentIdentity } from '../../data/api-client/student-identity-client';
import { recordActivityCompletion } from '../../data/api-client/activity-rewards-client';

describe('StudentProfilePage (/profile)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('allows creating a profile with preparatory/secondary grades only and generates ESP key + PIN', () => {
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
  });

  it('displays points, medals, skill-axis progress, badge gallery, streak, and inline hide confirmation', () => {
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
    expect(screen.getByText('أوسمة ذهبية')).toBeInTheDocument();
    expect(screen.getByText('أوسمة فضية')).toBeInTheDocument();
    expect(screen.getByText('معرض الأوسمة والإنجازات')).toBeInTheDocument();
    expect(screen.getByText(/3 من 10 أوسمة مكتسبة/)).toBeInTheDocument();

    // Inline two-step hide confirmation (no window.confirm)
    fireEvent.click(screen.getByRole('button', { name: /إخفاء الملف من هذا الجهاز/i }));
    expect(screen.getByText(/هل أنتِ متأكدة؟/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /نعم، إخفاء الملف/i }));
    expect(screen.getByRole('heading', { name: /مرحباً بكِ في ملف الطالبة/i })).toBeInTheDocument();
  });
});
