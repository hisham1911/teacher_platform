import { render, screen, waitFor } from '@testing-library/react';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { router } from './router';

async function renderRoute(initialPath: string) {
  const memoryRouter = createMemoryRouter(router.routes, { initialEntries: [initialPath] });
  render(<RouterProvider router={memoryRouter} />);
  await waitFor(() => expect(screen.queryByText(/جارٍ التحميل/i)).not.toBeInTheDocument());
}

async function expectHeading(expected: string | RegExp) {
  await waitFor(
    () => {
      const headings = screen.getAllByRole('heading');
      const texts = headings.map((heading) => heading.textContent ?? '');
      const matches =
        expected instanceof RegExp
          ? texts.some((text) => expected.test(text))
          : texts.some((text) => text.includes(expected));
      expect(matches, `Expected heading matching ${expected}, got: [${texts.join(' | ')}]`).toBe(true);
    },
    { timeout: 4000 },
  );
}

describe('router — English Spark portal routes', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('[]', { status: 200 })));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('يعرض الصفحة الرئيسية لبوابة English Spark على /', async () => {
    await renderRoute('/');
    await expectHeading(/تعلّمي الإنجليزية/);
    expect(screen.getAllByRole('link', { name: /المسابقات/ })[0]!).toHaveAttribute('href', '/competitions');
    expect(screen.getAllByRole('link', { name: /ابدئي بالقواعد والتمارين/ })[0]!).toHaveAttribute('href', '/grammar');
    expect(screen.getAllByRole('link', { name: /الكتابة/ })[0]!).toHaveAttribute('href', '/writing');
    expect(screen.getByText(/سلسلة أيام المواظبة/)).toBeInTheDocument();
    expect(screen.getAllByText(/مهمة اليوم/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/خريطة إنجاز English Spark/)).toBeInTheDocument();
    expect(document.querySelector('[data-gateway-card="competitions"]')).toHaveAttribute('href', '/competitions');
    expect(screen.getByRole('button', { name: /إنشاء ملفي وحفظ إنجازاتي/ })).toBeInTheDocument();
  }, 15000);

  it('يعرض صفحة ملف الطالبة على /profile دون طلب كود من المعلمة', async () => {
    await renderRoute('/profile');
    await expectHeading(/مرحباً بكِ في ملف الطالبة/);
    expect(screen.getByRole('button', { name: /إنشاء ملفي وحفظ إنجازاتي/ })).toBeInTheDocument();
  });

  it('يعرض صفحات القواعد والقراءة والاستماع والكتابة والمحادثة والمسابقات', async () => {
    await renderRoute('/grammar');
    await expectHeading(/القواعد/);
    await renderRoute('/reading');
    await expectHeading(/القراءة/);
    await renderRoute('/listening');
    await expectHeading(/الاستماع/);
    await renderRoute('/writing');
    await expectHeading(/الكتابة/);
    await renderRoute('/speaking');
    await expectHeading(/المحادثة والنطق/);
    await renderRoute('/competitions');
    await expectHeading(/مسابقات/);
  }, 15000);

  it('يعرض صفحات الخصوصية والشروط العامة', async () => {
    await renderRoute('/privacy');
    await expectHeading('سياسة الخصوصية');
    await renderRoute('/terms');
    await expectHeading('شروط الاستخدام');
  });

  it('يعرض صفحة خطأ مفهومة للمسار غير الموجود', async () => {
    await renderRoute('/missing-page');
    await expectHeading('الصفحة غير موجودة');
  });
});
