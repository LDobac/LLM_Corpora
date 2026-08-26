import { brotliCompressSync, gzipSync } from 'node:zlib';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { resolve, relative, sep } from 'node:path';

const repoRoot = resolve(import.meta.dirname, '..', '..');
const distRoot = resolve(repoRoot, 'dist');
const MIB = 1024 * 1024;
const budgets = Object.freeze({
  files: 160,
  totalBytes: 18 * MIB,
  runtimeBytes: 14 * MIB,
  javascriptBytes: 2.6 * MIB,
  javascriptGzipBytes: 750 * 1024,
  javascriptBrotliBytes: 600 * 1024,
  largestJavascriptChunkBytes: 1.6 * MIB,
});
const forbiddenRuntimePaths = [
  /(?:^|\/)facility-tile-atlas\/r(?:0[1-9]|10)(?:\/|$)/,
  /(?:^|\/)character\/appearance-pool\/r0[12](?:\/|$)/,
  /(?:^|\/)monitor-meta\/r01(?:\/|$)/,
  /(?:^|\/)startup-splash\/r01(?:\/|$)/,
  /(?:^|\/)tutorial-ai-tutor\/r01(?:\/|$)/,
  /(?:^|\/)audio\/third-party\/singularity\/oga-2023-06-23\/(?!runtime-r02(?:\/|$))/,
  /(?:^|\/)audio\/third-party\/uisfx\/v0\.4\.0\/upstream-manifest\.json$/,
  /(?:^|\/)tutorial-ai-tutor\/r01(?:\/|$)/,
  /(?:^|\/)audio\/third-party\/singularity\/oga-2023-06-23\/(?!runtime-r02(?:\/|$))/,
  /(?:^|\/)audio\/third-party\/uisfx\/v0\.4\.0\/upstream-manifest\.json$/,
  /(?:^|\/)equipment\/compact-rack\/c3-b-r01p02(?:\/|$)/,
  /(?:^|\/)equipment\/personal-pc-desk\/r01(?:\/|$)/,
  /(?:^|\/)assets\/runtime\/(?:furniture|equipment|visual-production)(?:\/|$)/,
  /(?:^|\/)assets\/runtime\/character\/(?!appearance-pool\/r03(?:\/|$))/,
  /technical-validation/i,
  /review/i,
  /(?:^|[._/-])(?:dummy|placeholder|draft|temp|tmp|backup)(?:[._/-]|$)/i,
  /\.(?:blend|otf|psd|wav)$/i,
];

const files = walk(distRoot).map((absolutePath) => ({
  absolutePath,
  path: relative(distRoot, absolutePath).split(sep).join('/'),
  bytes: statSync(absolutePath).size,
}));
const javascript = files.filter(({ path }) => path.endsWith('.js'));
const runtime = files.filter(({ path }) => path.startsWith('assets/runtime/'));
const javascriptBuffers = javascript.map(({ absolutePath }) => readFileSync(absolutePath));
const totals = {
  files: files.length,
  totalBytes: sum(files.map(({ bytes }) => bytes)),
  runtimeFiles: runtime.length,
  runtimeBytes: sum(runtime.map(({ bytes }) => bytes)),
  javascriptFiles: javascript.length,
  javascriptBytes: sum(javascript.map(({ bytes }) => bytes)),
  javascriptGzipBytes: sum(javascriptBuffers.map((buffer) => gzipSync(buffer, { level: 9 }).byteLength)),
  javascriptBrotliBytes: sum(javascriptBuffers.map((buffer) => brotliCompressSync(buffer).byteLength)),
  largestJavascriptChunkBytes: Math.max(0, ...javascript.map(({ bytes }) => bytes)),
};
const violations = [];
for (const [name, maximum] of Object.entries(budgets)) {
  if (totals[name] > maximum) violations.push(`${name}: ${totals[name]} > ${maximum}`);
}
const sourceMaps = files.filter(({ path }) => path.endsWith('.map')).map(({ path }) => path);
if (sourceMaps.length > 0) violations.push(`source maps are forbidden: ${sourceMaps.join(', ')}`);
const forbidden = runtime
  .filter(({ path }) => forbiddenRuntimePaths.some((pattern) => pattern.test(path)))
  .map(({ path }) => path);
if (forbidden.length > 0) violations.push(`non-production runtime files: ${forbidden.join(', ')}`);
const forbiddenBundleMarkers = ['source-authority:'];
const forbiddenMarkerHits = javascript.flatMap(({ absolutePath, path }) => {
  const source = readFileSync(absolutePath, 'utf8');
  return forbiddenBundleMarkers
    .filter((marker) => source.includes(marker))
    .map((marker) => `${path}: ${marker}`);
});
if (forbiddenMarkerHits.length > 0) {
  violations.push(`legacy runtime bootstrap markers in JavaScript: ${forbiddenMarkerHits.join(', ')}`);
}

console.log(JSON.stringify({ budgets, totals }, null, 2));
if (violations.length > 0) {
  throw new Error(`Build output budget failed:\n- ${violations.join('\n- ')}`);
}

function walk(directory) {
  return readdirSync(directory, { withFileTypes: true })
    .flatMap((entry) => {
      const path = resolve(directory, entry.name);
      return entry.isDirectory() ? walk(path) : [path];
    });
}

function sum(values) {
  return values.reduce((total, value) => total + value, 0);
}
