import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { PortalNav } from './portal-nav';
import { saveStudentIdentity } from '../../data/api-client/student-identity-client';

describe('PortalNav profile icon behavior', () => {
  beforeEach(() => {
    localStorage.clear();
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
});
