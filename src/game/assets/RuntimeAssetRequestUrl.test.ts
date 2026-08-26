import { describe, expect, it } from 'vitest';
import { resolveRuntimeAssetRequestUrl } from './RuntimeAssetRequestUrl';

const CANONICAL_RUNTIME_URL = '/assets/runtime/ui/startup-splash.webp?revision=r02#image';

describe('runtime asset request URL', () => {
  it('keeps root deployments on the site root', () => {
    expect(resolveRuntimeAssetRequestUrl(CANONICAL_RUNTIME_URL, '/'))
      .toBe('/assets/runtime/ui/startup-splash.webp?revision=r02#image');
  });

  it('resolves relative deployments from the game document directory', () => {
    const requestUrl = resolveRuntimeAssetRequestUrl(CANONICAL_RUNTIME_URL, './');

    expect(requestUrl).toBe('./assets/runtime/ui/startup-splash.webp?revision=r02#image');
    expect(new URL(requestUrl, 'https://jaehee.dev/games/LLM_Corpora/').href)
      .toBe('https://jaehee.dev/games/LLM_Corpora/assets/runtime/ui/startup-splash.webp?revision=r02#image');
  });

  it('supports an explicit Vite subpath base with or without a trailing slash', () => {
    expect(resolveRuntimeAssetRequestUrl(CANONICAL_RUNTIME_URL, '/games/LLM_Corpora/'))
      .toBe('/games/LLM_Corpora/assets/runtime/ui/startup-splash.webp?revision=r02#image');
    expect(resolveRuntimeAssetRequestUrl(CANONICAL_RUNTIME_URL, '/games/LLM_Corpora'))
      .toBe('/games/LLM_Corpora/assets/runtime/ui/startup-splash.webp?revision=r02#image');
  });

  it.each([
    'blob:https://jaehee.dev/runtime-audio',
    'data:image/webp;base64,UklGRg==',
    'https://cdn.example.com/assets/runtime/image.webp',
    '//cdn.example.com/assets/runtime/image.webp',
    '/assets/site/logo.webp',
    './assets/runtime/already-relative.webp',
  ])('leaves non-canonical request URL unchanged: %s', (url) => {
    expect(resolveRuntimeAssetRequestUrl(url, './')).toBe(url);
  });
});
