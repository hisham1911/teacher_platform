import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { PortalFooter, PortalNav } from './portal-nav';
import { saveStudentIdentity } from '../../data/api-client/student-identity-client';

describe('PortalNav profile icon behavior', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('hides the profile icon and pill when no student profile exists', () => {
    render(
      <MemoryRouter>
        <PortalNav />
      </MemoryRouter>,
    );

    expect(screen.queryByRole('link', { name: 'ملف الطالبة' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /ملفي/i })).not.toBeInTheDocument();
  });

  it('shows the student initial square badge in navbar and drawer when profile exists', () => {
    saveStudentIdentity(
      { name: 'سارة خالد', grade: 'الصف الثاني متوسط' },
      { syncCloud: false },
    );

    render(
      <MemoryRouter>
        <PortalNav />
      </MemoryRouter>,
    );

    const avatarLink = screen.getByRole('link', { name: 'ملف الطالبة' });
    expect(avatarLink).toHaveAttribute('href', '/profile');
    expect(avatarLink).toHaveTextContent('س');

    // Also appears in the mobile drawer when opened
    fireEvent.click(screen.getByRole('button', { name: 'فتح القائمة' }));
    expect(screen.getByRole('link', { name: /س\s*ملفي/i })).toHaveAttribute('href', '/profile');
  });

  it('marks and centers the active tab in the mobile/tablet pill strip on far-end routes', () => {
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      cb(0);
      return 1;
    });

    const scrollBySpy = vi.fn();
    Element.prototype.scrollBy = scrollBySpy as unknown as typeof Element.prototype.scrollBy;

    const { container } = render(
      <MemoryRouter initialEntries={['/guestbook']}>
        <PortalNav />
      </MemoryRouter>,
    );

    const activePill = container.querySelector<HTMLElement>('[data-active-nav-pill="true"]');
    expect(activePill).not.toBeNull();
    expect(activePill).toHaveAttribute('href', '/guestbook');
    expect(activePill).toHaveAttribute('aria-current', 'page');

    const pillStrip = activePill!.parentElement!;
    vi.spyOn(pillStrip, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      right: 390,
      width: 390,
      top: 0,
      bottom: 48,
      height: 48,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    vi.spyOn(activePill!, 'getBoundingClientRect').mockReturnValue({
      left: -180,
      right: -90,
      width: 90,
      top: 0,
      bottom: 40,
      height: 40,
      x: -180,
      y: 0,
      toJSON: () => ({}),
    });

    fireEvent(window, new Event('resize'));
    expect(scrollBySpy).toHaveBeenCalledWith({ left: -330, behavior: 'auto' });
  });

  it('keeps privacy and terms deleted while restoring teacher-admin link in student footer', () => {
    render(
      <MemoryRouter>
        <PortalNav />
        <PortalFooter />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'فتح القائمة' }));

    expect(screen.queryByRole('link', { name: /الخصوصية/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /الشروط/ })).not.toBeInTheDocument();
    const teacherLink = screen.getByRole('link', { name: 'لوحة المعلمة' });
    expect(teacherLink).toHaveAttribute('href', '/teacher-admin');
  });
});
