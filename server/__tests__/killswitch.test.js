import { describe, it, expect, beforeEach } from 'vitest';
import { createRequire } from 'node:module';
import { api, db, authCookie, clearFirestore, seedUser } from './helpers.js';

const require = createRequire(import.meta.url);
const { isKillswitchOn, resetKillswitchCache } = require('../killswitch');

beforeEach(async () => {
  await clearFirestore();
  resetKillswitchCache();
});

describe('killswitch', () => {
  it('lets requests through when the flag document does not exist', async () => {
    const res = await api().get('/api/');
    expect(res.status).toBe(200);
  });

  it('returns 503 when enabled is true', async () => {
    await db.collection('config').doc('killswitch').set({ enabled: true });
    const res = await api().get('/api/');
    expect(res.status).toBe(503);
    expect(res.body.message).toBe('Service temporarily unavailable');
  });

  it('lets requests through when enabled is false', async () => {
    await db.collection('config').doc('killswitch').set({ enabled: false });
    expect((await api().get('/api/')).status).toBe(200);
  });

  it('blocks authenticated endpoints too', async () => {
    await seedUser('alice');
    await db.collection('config').doc('killswitch').set({ enabled: true });
    const res = await api().get('/api/my-posts').set('Cookie', authCookie('alice'));
    expect(res.status).toBe(503);
  });

  it('caches the flag for 10 seconds, then re-reads it', async () => {
    const t0 = 1_000_000;
    await db.collection('config').doc('killswitch').set({ enabled: true });
    expect(await isKillswitchOn(t0)).toBe(true);
    await db.collection('config').doc('killswitch').set({ enabled: false });
    expect(await isKillswitchOn(t0 + 5_000)).toBe(true); // キャッシュ中
    expect(await isKillswitchOn(t0 + 11_000)).toBe(false); // 期限切れで再読込
  });
});

describe('Cache-Control', () => {
  it('marks api responses as private and no-store', async () => {
    const res = await api().get('/api/');
    expect(res.headers['cache-control']).toBe('private, no-store');
  });

  it('also marks the 503 response', async () => {
    await db.collection('config').doc('killswitch').set({ enabled: true });
    const res = await api().get('/api/');
    expect(res.headers['cache-control']).toBe('private, no-store');
  });
});
