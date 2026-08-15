import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tools/monitor-meta/**/*.test.ts'],
  },
});
