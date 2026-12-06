import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  resolve: { alias: { '@': path.resolve('./src') } },
  test: { environment: 'node', env: { USE_PGLITE: '1', SESSION_SECRET: 'test-secret-test-secret-test-secret' }, testTimeout: 60000, hookTimeout: 60000, fileParallelism: false }
});
