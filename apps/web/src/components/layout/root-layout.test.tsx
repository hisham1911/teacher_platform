import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { PublicBackdrop, RootLayout } from './root-layout';

describe('RootLayout', () => {
  it('renders English Spark portal content inside an RTL container without SaaS navigation', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <RootLayout>
          <div>محتوى English Spark</div>
        </RootLayout>
      </MemoryRouter>,
    );

    const content = screen.getByText('محتوى English Spark');
    expect(content).toBeInTheDocument();
    expect(content.closest('[dir="rtl"]')).not.toBeNull();
    expect(screen.queryByText('English Spark Studio')).not.toBeInTheDocument();
  });

  it('renders decorative PublicBackdrop as aria-hidden', () => {
    const { container } = render(<PublicBackdrop />);
    const backdrop = container.firstElementChild;
    expect(backdrop).toHaveAttribute('aria-hidden', 'true');
  });
});
