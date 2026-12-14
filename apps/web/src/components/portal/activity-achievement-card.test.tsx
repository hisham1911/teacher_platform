import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { ActivityAchievementCard } from './activity-achievement-card';

describe('ActivityAchievementCard', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders student details, English Spark identity, Arabic date, teacher name, print button, and WhatsApp share link', () => {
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

    const printableCard = container.querySelector('#spark-achievement-card-print');
    expect(printableCard).not.toBeNull();
    expect(printableCard).toHaveAttribute('dir', 'rtl');

    expect(screen.getByText('بطاقة إنجاز وتميّز')).toBeInTheDocument();
    expect(screen.getByText('ريم فهد')).toBeInTheDocument();
    expect(screen.getByText('الصف الثاني متوسط')).toBeInTheDocument();
    expect(screen.getByText(/«المضارع البسيط»/)).toBeInTheDocument();
    expect(screen.getAllByText('القواعد Grammar').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('4 / 4')).toBeInTheDocument();
    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(screen.getByText('+100 نقطة')).toBeInTheDocument();
    expect(screen.getByText('وسام ذهبي')).toBeInTheDocument();
    expect(screen.getByText('معلمات اللغة الإنجليزية')).toBeInTheDocument();

    const expectedDate = new Intl.DateTimeFormat('ar-SA', { dateStyle: 'long' }).format(
      new Date('2026-12-14T10:00:00.000Z'),
    );
    expect(screen.getByText(expectedDate)).toBeInTheDocument();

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

  it('displays writing score out of 100 and points cleanly', () => {
    render(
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

    expect(screen.getByText('80 / 100')).toBeInTheDocument();
    expect(screen.getByText('80%')).toBeInTheDocument();
    expect(screen.getByText('+80 نقطة')).toBeInTheDocument();
    expect(screen.getAllByText('الكتابة Writing').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('وسام فضي')).toBeInTheDocument();
  });
});
