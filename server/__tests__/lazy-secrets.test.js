import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import path from 'node:path';

describe('secrets are not read at load time', () => {
  it('loads app.js without DEEPL_API_KEY and JWT_SECRET', () => {
    // Cloud Functions では、デプロイ時のコード解析の段階でシークレットが空になる
    const env = { ...process.env };
    delete env.DEEPL_API_KEY;
    delete env.JWT_SECRET;
    const result = spawnSync(process.execPath, ['-e', "require('./app'); console.log('loaded')"], {
      cwd: path.resolve(import.meta.dirname, '..'),
      env,
      encoding: 'utf8'
    });
    expect(result.stderr).toBe('');
    expect(result.stdout.trim()).toBe('loaded');
    expect(result.status).toBe(0);
  });
});
