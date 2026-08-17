import { describe, expect, it } from 'vitest';
import { applyRuntimeBootConfiguration } from './RuntimeBootConfiguration';
import { RUNTIME_ASSET_DEV_FALLBACK_KEY, RUNTIME_ASSET_RESOLUTION_KEY, SAVE_REPOSITORY_KEY } from './runtime/RegistryKeys';

describe('runtime preBoot configuration', () => {
  it('defaults new game boots to the 2x runtime asset tier', () => {
    const values = new Map<string, unknown>();
    applyRuntimeBootConfiguration(
      { set: (key, value) => values.set(key, value) },
      { marker: 'save-repository' },
      {},
    );

    expect(values.get(RUNTIME_ASSET_RESOLUTION_KEY)).toBe('2x');
  });

  it('publishes an explicit 1x override before BootScene reads the registry', () => {
    const values = new Map<string, unknown>();
    const repository = { marker: 'save-repository' };
    applyRuntimeBootConfiguration({ set: (key, value) => values.set(key, value) }, repository, {
      assetResolution: '1x',
      explicitDevelopmentAssetFallback: true,
    });
    expect(values.get(SAVE_REPOSITORY_KEY)).toBe(repository);
    expect(values.get(RUNTIME_ASSET_RESOLUTION_KEY)).toBe('1x');
    expect(values.get(RUNTIME_ASSET_DEV_FALLBACK_KEY)).toBe(true);
  });
});
