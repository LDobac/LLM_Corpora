import { describe, expect, it } from 'vitest';
import viteConfig, { resolveBasePath } from '../../vite.config';

describe('Vite server configuration', () => {
  it('fails when the development port is already occupied', () => {
    expect(viteConfig).toMatchObject({
      server: {
        strictPort: true,
      },
    });
  });

  it('uses a portable base by default and accepts the deployment base from the host build', () => {
    expect(resolveBasePath({})).toBe('./');
    expect(resolveBasePath({ LLM_CORPORA_BASE_PATH: '/games/LLM_Corpora/' }))
      .toBe('/games/LLM_Corpora/');
  });
});
