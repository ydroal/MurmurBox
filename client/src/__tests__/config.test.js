import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

describe('API_BASE_URL', () => {
  beforeEach(() => {
    vi.resetModules();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('is fixed to /api in a production build, whatever VITE_APP_API_ENDPOINT is', async () => {
    vi.stubEnv('PROD', true);
    vi.stubEnv('VITE_APP_API_ENDPOINT', 'http://localhost:3000/api');
    const { API_BASE_URL } = await import('@/config');
    expect(API_BASE_URL).toBe('/api');
  });

  it('uses VITE_APP_API_ENDPOINT in development', async () => {
    vi.stubEnv('PROD', false);
    vi.stubEnv('VITE_APP_API_ENDPOINT', 'http://localhost:3000/api');
    const { API_BASE_URL } = await import('@/config');
    expect(API_BASE_URL).toBe('http://localhost:3000/api');
  });
});
