import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tools/personal-pc-desk/**/*.test.ts'],
  },
});
