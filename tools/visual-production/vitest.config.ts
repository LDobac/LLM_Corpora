import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tools/visual-production/**/*.test.ts'],
  },
});
