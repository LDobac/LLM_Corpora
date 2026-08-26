import { describe, expect, it } from 'vitest';
import staticOptimizationReportRaw from '../../tools/runtime-assets/static-webp-r02.report.json?raw';
import buildVerifierSource from '../../tools/runtime-assets/verify_build_output.mjs?raw';
import config from '../../vite.config';

interface StaticOptimizationRecord {
  source: string;
  target: string;
}

interface StaticOptimizationReport {
  files: StaticOptimizationRecord[];
}

describe('production bundle optimization', () => {
  it('keeps binary assets external and splits stable dependencies into cacheable chunks', () => {
    if (typeof config === 'function') throw new Error('Vite config must be an inspectable object.');
    const output = config.build?.rollupOptions?.output;
    if (Array.isArray(output) || output === undefined) throw new Error('Vite must provide one Rollup output config.');
    const manualChunks = output.manualChunks;
    if (typeof manualChunks !== 'function') throw new Error('Vite must provide a manual chunk resolver.');

    expect(config.build).toMatchObject({
      target: 'es2022',
      assetsInlineLimit: 0,
      modulePreload: { polyfill: false },
      minify: 'esbuild',
      cssMinify: 'esbuild',
      sourcemap: false,
      reportCompressedSize: false,
    });
    expect(manualChunks('C:/repo/node_modules/phaser/dist/phaser.esm.js', {} as never)).toBe('vendor-phaser');
    expect(manualChunks('C:/repo/node_modules/dexie/dist/dexie.mjs', {} as never)).toBe('vendor-dexie');
    expect(manualChunks('C:/repo/src/main.ts', {} as never)).toBeUndefined();
  });

  it('records portable repository paths for reproducible static image optimization', () => {
    const report = JSON.parse(staticOptimizationReportRaw) as StaticOptimizationReport;

    expect(report.files).not.toHaveLength(0);
    for (const record of report.files) {
      expect(record.source).toMatch(/^public\/assets\/runtime\//);
      expect(record.target).toMatch(/^public\/assets\/runtime\//);
      expect(record.source).not.toMatch(/(?:^|\/)\.tmp(?:\/|$)|^[A-Za-z]:/);
    }
  });

  it('rejects legacy source-authority bootstraps and superseded runtime payloads in dist', () => {
    expect(buildVerifierSource).toContain("const forbiddenBundleMarkers = ['source-authority:']");
    expect(buildVerifierSource).toContain('tutorial-ai-tutor\\/r01');
    expect(buildVerifierSource).toContain('uisfx\\/v0\\.4\\.0\\/upstream-manifest');
  });

  it('rejects legacy source-authority bootstraps and superseded runtime payloads in dist', () => {
    expect(buildVerifierSource).toContain("const forbiddenBundleMarkers = ['source-authority:']");
    expect(buildVerifierSource).toContain('tutorial-ai-tutor\\/r01');
    expect(buildVerifierSource).toContain('uisfx\\/v0\\.4\\.0\\/upstream-manifest');
  });
});
