import { describe, expect, it, vi } from 'vitest';
import {
  EndingAssetLoaderBatchLifecycle,
  EndingPresentationPreparation,
  createEndingAssetStagingPlan,
  type CancellableEndingAssetFile,
} from './EndingAssetPreparationLifecycle';

describe('ending asset preparation lifecycle', () => {
  it('retries asset preparation without persisting the already-durable ending snapshot again', async () => {
    const persist = vi.fn(async () => undefined);
    const prepareAssets = vi.fn()
      .mockRejectedValueOnce(new Error('asset integrity rejected'))
      .mockResolvedValueOnce(undefined);
    const preparation = new EndingPresentationPreparation();

    await expect(preparation.prepare(persist, prepareAssets)).resolves.toMatchObject({
      status: 'failed',
      phase: 'assets',
    });
    await expect(preparation.prepare(persist, prepareAssets)).resolves.toEqual({ status: 'ready' });

    expect(persist).toHaveBeenCalledOnce();
    expect(prepareAssets).toHaveBeenCalledTimes(2);
  });

  it('retries persistence when the ending snapshot itself was not saved', async () => {
    const persist = vi.fn()
      .mockRejectedValueOnce(new Error('storage unavailable'))
      .mockResolvedValueOnce(undefined);
    const prepareAssets = vi.fn(async () => undefined);
    const preparation = new EndingPresentationPreparation();

    await expect(preparation.prepare(persist, prepareAssets)).resolves.toMatchObject({
      status: 'failed',
      phase: 'persistence',
    });
    await expect(preparation.prepare(persist, prepareAssets)).resolves.toEqual({ status: 'ready' });

    expect(persist).toHaveBeenCalledTimes(2);
    expect(prepareAssets).toHaveBeenCalledOnce();
  });

  it('uses immutable generation-specific staging keys while preserving validation metadata', () => {
    const plan = {
      images: [{
        viewId: 'monitor-mid' as const,
        state: 'live' as const,
        resolution: '1x' as const,
        key: 'monitor-mid-live',
        url: '/monitor-mid.webp',
        sha256: 'A'.repeat(64),
        binaryKey: 'monitor-mid-live::integrity-image',
        dimensions: [1280, 720] as const,
        displayScale: 1 as const,
      }],
    };

    const first = createEndingAssetStagingPlan(plan, 1);
    const second = createEndingAssetStagingPlan(plan, 2);

    expect(first.images[0]).toEqual({
      ...plan.images[0],
      key: 'monitor-mid-live::ending-stage-1',
      binaryKey: 'monitor-mid-live::integrity-image::ending-stage-1',
    });
    expect(second.images[0]?.key).toBe('monitor-mid-live::ending-stage-2');
    expect(plan.images[0]?.key).toBe('monitor-mid-live');
  });

  it('aborts tracked Phaser files and blocks late cache insertion after cancellation', () => {
    const abort = vi.fn();
    const resetXHR = vi.fn();
    const addOriginalToCache = vi.fn();
    const removeAttribute = vi.fn();
    const file: CancellableEndingAssetFile = {
      key: 'monitor-mid-live::ending-stage-1',
      type: 'image',
      xhrLoader: { abort },
      resetXHR,
      addToCache: addOriginalToCache,
      data: {
        onload: vi.fn(),
        onerror: vi.fn(),
        src: 'blob:ending-image',
        removeAttribute,
      },
    };
    const discard = vi.fn();
    const revokeObjectUrl = vi.fn();
    const lifecycle = new EndingAssetLoaderBatchLifecycle({
      owns: (candidate) => candidate.key.endsWith('ending-stage-1'),
      discard,
      revokeObjectUrl,
    });

    expect(lifecycle.track(file)).toBe(true);
    file.addToCache();
    expect(addOriginalToCache).toHaveBeenCalledOnce();

    expect(lifecycle.cancel()).toBe(true);
    expect(resetXHR).toHaveBeenCalledOnce();
    expect(abort).toHaveBeenCalledOnce();
    expect(file.data).toMatchObject({ onload: null, onerror: null });
    expect(revokeObjectUrl).toHaveBeenCalledWith('blob:ending-image');
    expect(removeAttribute).toHaveBeenCalledWith('src');
    expect(discard).toHaveBeenCalledWith(file);

    file.addToCache();
    expect(addOriginalToCache).toHaveBeenCalledOnce();
    expect(discard).toHaveBeenCalledTimes(2);
    expect(lifecycle.cancel()).toBe(false);
  });

  it('does not capture unrelated files from another loader batch', () => {
    const file: CancellableEndingAssetFile = {
      key: 'unrelated',
      type: 'binary',
      xhrLoader: null,
      resetXHR: vi.fn(),
      addToCache: vi.fn(),
      data: undefined,
    };
    const lifecycle = new EndingAssetLoaderBatchLifecycle({
      owns: () => false,
      discard: vi.fn(),
      revokeObjectUrl: vi.fn(),
    });

    expect(lifecycle.track(file)).toBe(false);
    lifecycle.cancel();
    expect(file.resetXHR).not.toHaveBeenCalled();
  });

  it('lets a cancelled generation discard only its own late staging key', () => {
    const basePlan = {
      images: [{
        viewId: 'room-wide' as const,
        state: 'black' as const,
        resolution: '1x' as const,
        key: 'room-wide-black',
        url: '/room-wide-black.webp',
        sha256: 'B'.repeat(64),
        binaryKey: 'room-wide-black::integrity-image',
        dimensions: [1280, 720] as const,
        displayScale: 1 as const,
      }],
    };
    const staleKey = createEndingAssetStagingPlan(basePlan, 3).images[0]!.key;
    const currentKey = createEndingAssetStagingPlan(basePlan, 4).images[0]!.key;
    const cache = new Set([staleKey, currentKey]);
    const staleFile: CancellableEndingAssetFile = {
      key: staleKey,
      type: 'image',
      xhrLoader: null,
      resetXHR: vi.fn(),
      addToCache: vi.fn(),
      data: undefined,
    };
    const lifecycle = new EndingAssetLoaderBatchLifecycle({
      owns: (file) => file.key === staleKey,
      discard: (file) => { cache.delete(file.key); },
      revokeObjectUrl: vi.fn(),
    });

    lifecycle.track(staleFile);
    lifecycle.cancel();
    staleFile.addToCache();

    expect(cache.has(staleKey)).toBe(false);
    expect(cache.has(currentKey)).toBe(true);
  });
});
