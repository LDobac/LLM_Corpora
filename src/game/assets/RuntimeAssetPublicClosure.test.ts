import { describe, expect, it } from 'vitest';

const RUNTIME_URL_PREFIX = '/assets/runtime/';
const RUNTIME_FILE_SUFFIXES = Object.freeze([
  '.json',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.avif',
  '.svg',
  '.ogg',
  '.mp3',
  '.wav',
  '.m4a',
  '.mp4',
  '.webm',
  '.bin',
  '.wasm',
] as const);
const RUNTIME_URL_PATTERN = /\/assets\/runtime\/[A-Za-z0-9._~!$&()+,;=:@%/-]+/g;
const QUOTED_RUNTIME_URL_PATTERN = /(['"])(\/assets\/runtime\/[^'"\r\n]+)\1/g;

const productionSourceByModulePath = import.meta.glob('../../**/*.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Readonly<Record<string, string>>;
const productionRuntimeAssetModulesByPath = import.meta.glob(['./*.ts', '!./*.test.ts', '!./*.spec.ts'], {
  eager: true,
}) as Readonly<Record<string, Readonly<Record<string, unknown>>>>;
const publicRuntimeModulesByPath = import.meta.glob('../../../public/assets/runtime/**/*');
const publicRuntimeJsonByPath = import.meta.glob('../../../public/assets/runtime/**/*.json', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Readonly<Record<string, string>>;

describe('public runtime asset closure', () => {
  it('contains exactly the files reachable from production runtime URLs', () => {
    const publicUrls = new Set(Object.keys(publicRuntimeModulesByPath).map(modulePathToRuntimeUrl));
    const jsonTextByPublicUrl = new Map(Object.entries(publicRuntimeJsonByPath).map(([modulePath, text]) => (
      [modulePathToRuntimeUrl(modulePath), text] as const
    )));
    const seeds = collectProductionRuntimeSeeds(
      productionSourceByModulePath,
      productionRuntimeAssetModulesByPath,
      publicUrls,
    );
    const closure = collectRuntimeClosure(seeds, jsonTextByPublicUrl, publicUrls);
    const missing = [...closure].filter((publicUrl) => !publicUrls.has(publicUrl)).sort();
    const unexpected = [...publicUrls].filter((publicUrl) => !closure.has(publicUrl)).sort();

    expect(
      missing.length + unexpected.length,
      formatClosureMismatch(missing, unexpected),
    ).toBe(0);
  });

  it('ships no local authoring paths or review-only runtime artifacts', () => {
    const forbiddenPaths = [...Object.keys(publicRuntimeModulesByPath)]
      .map(modulePathToRuntimeUrl)
      .filter((publicUrl) => /(?:review|technical-validation|dummy|placeholder|draft|backup|temp|tmp)/i.test(publicUrl));
    const localPathJson = [...jsonTextByPublicUrlEntries()]
      .filter(([, text]) => /(?:[A-Za-z]:\\\\|\.\.\\?\/LLM_Corpora_Docs)/.test(text))
      .map(([publicUrl]) => publicUrl);

    expect(forbiddenPaths, `Review/dummy artifacts leaked into public runtime:\n${forbiddenPaths.join('\n')}`).toEqual([]);
    expect(localPathJson, `Local authoring paths leaked into public runtime JSON:\n${localPathJson.join('\n')}`).toEqual([]);
  });
});

function jsonTextByPublicUrlEntries(): readonly (readonly [string, string])[] {
  return Object.entries(publicRuntimeJsonByPath).map(([modulePath, text]) => (
    [modulePathToRuntimeUrl(modulePath), text] as const
  ));
}

function collectProductionRuntimeSeeds(
  sourceByModulePath: Readonly<Record<string, string>>,
  runtimeAssetModulesByPath: Readonly<Record<string, Readonly<Record<string, unknown>>>>,
  publicUrls: ReadonlySet<string>,
): ReadonlySet<string> {
  const seeds = new Set<string>();

  for (const [modulePath, source] of Object.entries(sourceByModulePath)) {
    if (!isProductionSourceModule(modulePath)) continue;
    for (const publicUrl of extractRuntimeFileUrls(source, publicUrls)) seeds.add(publicUrl);
    for (const prefix of extractStaticRuntimeDirectoryPrefixes(source, publicUrls)) {
      for (const publicUrl of publicUrls) {
        if (publicUrl.startsWith(`${prefix}/`)) seeds.add(publicUrl);
      }
    }
  }
  for (const moduleExports of Object.values(runtimeAssetModulesByPath)) {
    for (const publicUrl of extractRuntimeUrlsFromValues(moduleExports, publicUrls)) seeds.add(publicUrl);
  }

  return seeds;
}

function extractStaticRuntimeDirectoryPrefixes(
  source: string,
  publicUrls: ReadonlySet<string>,
): readonly string[] {
  return [...source.matchAll(QUOTED_RUNTIME_URL_PATTERN)]
    .map((match) => normalizeRuntimeUrl(match[2] ?? ''))
    .map((publicUrl) => publicUrl.replace(/\/$/, ''))
    .filter((publicUrl) => publicUrl !== RUNTIME_URL_PREFIX.replace(/\/$/, ''))
    .filter((publicUrl) => !isRuntimeFileUrl(publicUrl, publicUrls));
}

function collectRuntimeClosure(
  seeds: ReadonlySet<string>,
  jsonTextByPublicUrl: ReadonlyMap<string, string>,
  publicUrls: ReadonlySet<string>,
): ReadonlySet<string> {
  const closure = new Set<string>();
  const pending = [...seeds];

  while (pending.length > 0) {
    const publicUrl = pending.pop();
    if (publicUrl === undefined || closure.has(publicUrl)) continue;
    closure.add(publicUrl);
    if (!publicUrl.toLowerCase().endsWith('.json')) continue;

    const text = jsonTextByPublicUrl.get(publicUrl);
    if (text === undefined) continue;

    let document: unknown;
    try {
      document = JSON.parse(text) as unknown;
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      throw new Error(`Failed to parse public runtime JSON '${publicUrl}': ${reason}`);
    }

    for (const referencedUrl of extractRuntimeUrlsFromJson(document, publicUrls)) {
      if (!closure.has(referencedUrl)) pending.push(referencedUrl);
    }
  }

  return closure;
}

function extractRuntimeUrlsFromJson(
  document: unknown,
  publicUrls: ReadonlySet<string>,
): ReadonlySet<string> {
  return extractRuntimeUrlsFromValues(document, publicUrls);
}

function extractRuntimeUrlsFromValues(
  root: unknown,
  publicUrls: ReadonlySet<string>,
): ReadonlySet<string> {
  const urls = new Set<string>();
  const pending: unknown[] = [root];
  const visited = new WeakSet<object>();

  while (pending.length > 0) {
    const value = pending.pop();
    if (typeof value === 'string') {
      for (const publicUrl of extractRuntimeFileUrls(value, publicUrls)) urls.add(publicUrl);
      continue;
    }
    if (Array.isArray(value)) {
      if (visited.has(value)) continue;
      visited.add(value);
      pending.push(...value);
      continue;
    }
    if (value !== null && typeof value === 'object') {
      if (visited.has(value)) continue;
      visited.add(value);
      pending.push(...Object.values(value));
    }
  }

  return urls;
}

function extractRuntimeFileUrls(text: string, publicUrls: ReadonlySet<string>): readonly string[] {
  return [...text.matchAll(RUNTIME_URL_PATTERN)]
    .map(([match]) => normalizeRuntimeUrl(match))
    .filter((publicUrl) => isRuntimeFileUrl(publicUrl, publicUrls));
}

function isRuntimeFileUrl(publicUrl: string, publicUrls: ReadonlySet<string>): boolean {
  const lowerCaseUrl = publicUrl.toLowerCase();
  return publicUrls.has(publicUrl) || RUNTIME_FILE_SUFFIXES.some((suffix) => lowerCaseUrl.endsWith(suffix));
}

function isProductionSourceModule(modulePath: string): boolean {
  const normalizedPath = normalizeModulePath(modulePath);
  return !normalizedPath.endsWith('.test.ts')
    && !normalizedPath.endsWith('.spec.ts')
    && !normalizedPath.startsWith('../../test/');
}

function modulePathToRuntimeUrl(modulePath: string): string {
  const normalizedPath = normalizeModulePath(modulePath);
  const marker = '/public/assets/runtime/';
  const markerIndex = normalizedPath.indexOf(marker);
  if (markerIndex < 0) throw new Error(`Cannot map public runtime module path '${modulePath}'.`);
  return normalizeRuntimeUrl(`${RUNTIME_URL_PREFIX}${normalizedPath.slice(markerIndex + marker.length)}`);
}

function normalizeModulePath(modulePath: string): string {
  return modulePath.replaceAll('\\', '/').replace(/[?#].*$/, '');
}

function normalizeRuntimeUrl(publicUrl: string): string {
  const normalizedUrl = publicUrl.replaceAll('\\', '/').replace(/[?#].*$/, '');
  if (!normalizedUrl.startsWith(RUNTIME_URL_PREFIX)) {
    throw new Error(`Expected an absolute public runtime URL, received '${publicUrl}'.`);
  }
  return normalizedUrl;
}

function formatClosureMismatch(missing: readonly string[], unexpected: readonly string[]): string {
  return [
    'public/assets/runtime must be the exact transitive closure of production runtime URLs.',
    formatPathList('Missing referenced files', missing),
    formatPathList('Unreachable public files', unexpected),
  ].join('\n');
}

function formatPathList(label: string, paths: readonly string[]): string {
  const DISPLAY_LIMIT = 100;
  const visible = paths.slice(0, DISPLAY_LIMIT);
  const omitted = paths.length - visible.length;
  return [
    `${label} (${paths.length}):`,
    ...(visible.length === 0 ? ['  (none)'] : visible.map((path) => `  ${path}`)),
    ...(omitted > 0 ? [`  ... ${omitted} more`] : []),
  ].join('\n');
}
