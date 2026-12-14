import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import TeacherAdminPage from './teacher-admin-page';
import { loginTeacher, logoutTeacher } from '../../data/api-client/guestbook-client';
import { saveStudentIdentity } from '../../data/api-client/student-identity-client';
import { recordActivityCompletion } from '../../data/api-client/activity-rewards-client';
import { getTeacherPinnedMessage } from '../../data/api-client/teacher-pinned-client';

describe('TeacherAdminPage (بوابة إشراف معلمات اللغة الإنجليزية)', () => {
  beforeEach(() => {
    localStorage.clear();
    logoutTeacher();
    vi.clearAllMocks();
  });

  it('renders login screen when teacher is not authenticated', () => {
    render(
      <MemoryRouter>
        <TeacherAdminPage />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: /لوحة معلمات اللغة الإنجليزية/i })).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/maryam/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /تسجيل الدخول إلى اللوحة/i })).toBeInTheDocument();
  });

  it('shows error on invalid credentials and unlocks on valid credentials', async () => {
    render(
      <MemoryRouter>
        <TeacherAdminPage />
      </MemoryRouter>
    );

    const userInput = screen.getByPlaceholderText(/maryam/i);
    const passInput = screen.getByPlaceholderText(/••••••••/i);
    const submitBtn = screen.getByRole('button', { name: /تسجيل الدخول إلى اللوحة/i });

    // Invalid password
    fireEvent.change(userInput, { target: { value: 'maryam' } });
    fireEvent.change(passInput, { target: { value: 'wrong123' } });
    fireEvent.click(submitBtn);

    expect(screen.getByText(/اسم المستخدم أو كلمة المرور غير صحيحة/i)).toBeInTheDocument();

    // Valid password
    fireEvent.change(passInput, { target: { value: 'maryam2026' } });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/أهلاً بكم: معلمات اللغة الإنجليزية/i)).toBeInTheDocument();
      expect(screen.getByText(/إجمالي الأسئلة/i)).toBeInTheDocument();
    });
  });

  it('renders dashboard directly if already logged in and logs out cleanly', async () => {
    loginTeacher('maryam', 'maryam2026');

    render(
      <MemoryRouter>
        <TeacherAdminPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/أهلاً بكم: معلمات اللغة الإنجليزية/i)).toBeInTheDocument();
    });

    // Check stats are rendered
    expect(screen.getAllByText(/بانتظار الإجابة/i)[0]).toBeInTheDocument();
    expect(screen.getAllByText(/سجل الزوار/i)[0]).toBeInTheDocument();

    // Logout
    const logoutBtn = screen.getByRole('button', { name: /تسجيل الخروج/i });
    fireEvent.click(logoutBtn);

    expect(screen.getByRole('heading', { name: /لوحة معلمات اللغة الإنجليزية/i })).toBeInTheDocument();
  });

  it('shows unified Students & Progress tab with ESP key, points, expandable details, rename and inline delete', async () => {
    const identity = saveStudentIdentity(
      { name: 'شهد عبدالله', grade: 'الصف الثالث متوسط' },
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
    loginTeacher('maryam', 'maryam2026');

    render(
      <MemoryRouter>
        <TeacherAdminPage />
      </MemoryRouter>,
    );

    const studentsTab = await screen.findByRole('button', {
      name: /الطالبات والتقدّم والنتائج/i,
    });
    fireEvent.click(studentsTab);

    expect((await screen.findAllByText('شهد عبدالله')).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(identity.studentKey)).toBeInTheDocument();
    expect(screen.getByText('100 نقطة')).toBeInTheDocument();

    // Expand details
    fireEvent.click(screen.getByRole('button', { name: /التفاصيل/i }));
    expect(screen.getAllByText('المضارع البسيط').length).toBeGreaterThanOrEqual(1);

    // Rename student inline
    fireEvent.click(screen.getByRole('button', { name: 'تعديل اسم الطالبة' }));
    fireEvent.change(screen.getByLabelText('اسم الطالبة الجديد'), {
      target: { value: 'شهد محمد' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'حفظ الاسم' }));
    expect((await screen.findAllByText('شهد محمد')).length).toBeGreaterThanOrEqual(1);

    // Inline two-step delete
    fireEvent.click(screen.getByRole('button', { name: 'حذف سجل الطالبة' }));
    fireEvent.click(screen.getByRole('button', { name: 'تأكيد الحذف' }));
    await waitFor(() => {
      expect(screen.queryByText('شهد محمد')).not.toBeInTheDocument();
    });
  });

  it('allows teacher to save and clear the motivational pinned message', async () => {
    loginTeacher('maryam', 'maryam2026');

    render(
      <MemoryRouter>
        <TeacherAdminPage />
      </MemoryRouter>,
    );

    fireEvent.click(
      await screen.findByRole('button', { name: /الرسالة التحفيزية/i }),
    );

    const input = screen.getByLabelText(/نص الرسالة التحفيزية/i);
    fireEvent.change(input, {
      target: { value: 'أحسنتنّ يا بطلات English Spark!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /حفظ ونشر الرسالة/i }));

    await waitFor(() => {
      expect(getTeacherPinnedMessage().pinnedMessage).toBe(
        'أحسنتنّ يا بطلات English Spark!',
      );
    });

    fireEvent.click(screen.getByRole('button', { name: /مسح الرسالة/i }));
    await waitFor(() => {
      expect(getTeacherPinnedMessage().pinnedMessage).toBe('');
    });
  });
});
