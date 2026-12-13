import '@testing-library/jest-dom/vitest';
import { beforeEach, vi } from 'vitest';

if (typeof window !== 'undefined') {
  window.scrollTo = vi.fn();
}

// Keep unit/component tests strictly isolated from any real Supabase project in .env.local
beforeEach(() => {
  vi.stubEnv('VITE_SUPABASE_URL', '');
  vi.stubEnv('VITE_SUPABASE_ANON_KEY', '');
});
