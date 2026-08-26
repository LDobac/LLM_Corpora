import { defineConfig } from 'vitest/config';

interface BasePathEnvironment {
  readonly LLM_CORPORA_BASE_PATH?: string;
}

export function resolveBasePath(environment: BasePathEnvironment): string {
  const configuredBasePath = environment.LLM_CORPORA_BASE_PATH?.trim();
  return configuredBasePath === undefined || configuredBasePath.length === 0
    ? './'
    : configuredBasePath;
}

export default defineConfig({
  base: resolveBasePath(process.env),
  server: {
    strictPort: true,
  },
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    modulePreload: { polyfill: false },
    minify: 'esbuild',
    cssMinify: 'esbuild',
    sourcemap: false,
    reportCompressedSize: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalizedId = id.replaceAll('\\', '/');
          if (normalizedId.includes('/node_modules/phaser/')) return 'vendor-phaser';
          if (normalizedId.includes('/node_modules/dexie/')) return 'vendor-dexie';
          return undefined;
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    setupFiles: ['./src/test/setup.ts'],
  },
});
