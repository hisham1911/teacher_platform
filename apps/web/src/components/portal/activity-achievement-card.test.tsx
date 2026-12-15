import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { formatArabicLongDate } from '../../lib/arabic-format';
import { ActivityAchievementCard } from './activity-achievement-card';

describe('ActivityAchievementCard', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders celebration band, landscape printable certificate, Arabic date, teacher name, print button, and WhatsApp share link', () => {
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => undefined);

    const { container } = render(
      <MemoryRouter>
        <ActivityAchievementCard
          studentName="ريم فهد"
          studentGrade="الصف الثاني متوسط"
          activityTitle="المضارع البسيط"
          axis="grammar"
          score={4}
          total={4}
          percentage={100}
          points={100}
          medal="gold"
          completedAt="2026-12-14T10:00:00.000Z"
        />
      </MemoryRouter>,
    );

    // Celebration band above the certificate
    expect(screen.getByText('تألّق رائع يا ريم فهد!')).toBeInTheDocument();
    expect(screen.getByText(/تم تسجيل الإنجاز في القواعد Grammar/i)).toBeInTheDocument();

    // Printable landscape certificate
    const printableCard = container.querySelector('#spark-achievement-card-print');
    expect(printableCard).not.toBeNull();
    expect(printableCard).toHaveAttribute('dir', 'rtl');

    const card = within(printableCard as HTMLElement);
    expect(card.getByRole('img', { name: 'English Spark Official Logo' })).toBeInTheDocument();
    expect(card.getByText('بطاقة إنجاز وتميّز')).toBeInTheDocument();
    expect(card.getByText('ريم فهد')).toBeInTheDocument();
    expect(card.getByText(/الصف الثاني متوسط/)).toBeInTheDocument();
    expect(card.getByText(/«المضارع البسيط»/)).toBeInTheDocument();
    expect(card.getByText('القواعد Grammar')).toBeInTheDocument();
    expect(card.getByText('4 / 4')).toBeInTheDocument();
    expect(card.getByText('100%')).toBeInTheDocument();
    expect(card.getByText('+100 نقطة')).toBeInTheDocument();
    expect(card.getByText('ميدالية ذهبية')).toBeInTheDocument();
    expect(card.getByText('معلمات اللغة الإنجليزية')).toBeInTheDocument();

    const expectedDate = formatArabicLongDate('2026-12-14T10:00:00.000Z');
    expect(card.getByText(expectedDate)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /طباعة البطاقة/i }));
    expect(printSpy).toHaveBeenCalledTimes(1);

    const waLink = screen.getByRole('link', { name: /مشاركة عبر واتساب/i });
    const href = waLink.getAttribute('href') ?? '';
    expect(href.startsWith('https://wa.me/?text=')).toBe(true);
    const decoded = decodeURIComponent(href.replace('https://wa.me/?text=', ''));
    expect(decoded).toContain('ريم فهد');
    expect(decoded).toContain('المضارع البسيط');
    expect(decoded).toContain('معلمات اللغة الإنجليزية');
  });

  it('displays writing score out of 100 and points cleanly inside the certificate', () => {
    const { container } = render(
      <MemoryRouter>
        <ActivityAchievementCard
          studentName="سارة خالد"
          activityTitle="كتابة فقرة: روتيني الصباحي"
          axis="writing"
          score={80}
          total={100}
          percentage={80}
          points={80}
          medal="silver"
          completedAt="2026-12-14T10:00:00.000Z"
        />
      </MemoryRouter>,
    );

    const card = within(container.querySelector('#spark-achievement-card-print') as HTMLElement);
    expect(card.getByText('80 / 100')).toBeInTheDocument();
    expect(card.getByText('80%')).toBeInTheDocument();
    expect(card.getByText('+80 نقطة')).toBeInTheDocument();
    expect(card.getByText('الكتابة Writing')).toBeInTheDocument();
    expect(card.getByText('ميدالية فضية')).toBeInTheDocument();
  });
});
