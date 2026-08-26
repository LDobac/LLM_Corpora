import { describe, expect, it, vi } from 'vitest';
import {
  createRuntimeAssetResidency,
  mergeRuntimeAssetResidency,
  releaseRuntimeAssetResidency,
  verifyAndReleaseRuntimeCacheEntry,
} from './RuntimeIntegrityCacheLifecycle';

describe('RuntimeIntegrityCacheLifecycle', () => {
  it('returns a verified cache value and removes the transient entry immediately', async () => {
    const remove = vi.fn();
    const verify = vi.fn(async (value: string) => expect(value).toBe('manifest'));
    const value = await verifyAndReleaseRuntimeCacheEntry(
      { get: () => 'manifest', remove },
      'manifest-key',
      'runtime manifest',
      verify,
    );

    expect(value).toBe('manifest');
    expect(verify).toHaveBeenCalledOnce();
    expect(remove).toHaveBeenCalledWith('manifest-key');
  });

  it('also removes bytes when verification rejects and reports missing entries clearly', async () => {
    const remove = vi.fn();
    await expect(verifyAndReleaseRuntimeCacheEntry(
      { get: () => new ArrayBuffer(1), remove },
      'image-bytes',
      'character atlas',
      async () => { throw new Error('sha mismatch'); },
    )).rejects.toThrow('sha mismatch');
    expect(remove).toHaveBeenCalledWith('image-bytes');

    await expect(verifyAndReleaseRuntimeCacheEntry(
      { get: () => undefined, remove },
      'missing',
      'facility atlas',
      async () => undefined,
    )).rejects.toThrow(/missing.*facility atlas/i);
  });

  it('merges same-resolution stage ownership with stable deduplication', () => {
    const title = createRuntimeAssetResidency({
      resolution: '1x',
      textureKeys: ['monitor-close', 'monitor-close'],
      registryKeys: ['monitor-package'],
      binaryCacheKeys: ['monitor-bytes'],
      textCacheKeys: ['monitor-manifest'],
    });
    const game = createRuntimeAssetResidency({
      resolution: '1x',
      textureKeys: ['monitor-close', 'facility-atlas'],
      registryKeys: ['facility-package'],
    });

    expect(mergeRuntimeAssetResidency(title, game)).toEqual({
      resolution: '1x',
      textureKeys: ['monitor-close', 'facility-atlas'],
      registryKeys: ['monitor-package', 'facility-package'],
      binaryCacheKeys: ['monitor-bytes'],
      textCacheKeys: ['monitor-manifest'],
    });
    expect(() => mergeRuntimeAssetResidency(title, createRuntimeAssetResidency({
      resolution: '2x', textureKeys: [], registryKeys: [],
    }))).toThrow(/resolution/i);
  });

  it('removes animations before textures and clears every owned registry/cache entry', () => {
    const calls: string[] = [];
    const released = releaseRuntimeAssetResidency(createRuntimeAssetResidency({
      resolution: '2x',
      textureKeys: ['atlas-a', 'atlas-b'],
      registryKeys: ['package-a'],
      binaryCacheKeys: ['bytes-a'],
      textCacheKeys: ['manifest-a'],
    }), {
      getAnimationKeysForTexture: (key) => key === 'atlas-a' ? ['walk', 'shared'] : ['shared'],
      removeAnimation: (key) => calls.push(`animation:${key}`),
      removeTexture: (key) => calls.push(`texture:${key}`),
      removeRegistry: (key) => calls.push(`registry:${key}`),
      removeBinaryCache: (key) => calls.push(`binary:${key}`),
      removeTextCache: (key) => calls.push(`text:${key}`),
    });

    expect(released.animationKeys).toEqual(['walk', 'shared']);
    expect(calls).toEqual([
      'animation:walk',
      'animation:shared',
      'texture:atlas-a',
      'texture:atlas-b',
      'registry:package-a',
      'binary:bytes-a',
      'text:manifest-a',
    ]);
  });
});
