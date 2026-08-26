import { describe, expect, it, vi } from 'vitest';
import {
  BootGameBundleEntryGate,
  resolveBootAssetLoadingPolicy,
} from './BootAssetLoadingPolicy';

describe('BootAssetLoadingPolicy', () => {
  it('keeps the first boot limited to the startup and title bundles', () => {
    expect(resolveBootAssetLoadingPolicy()).toEqual({
      phase: 'title',
      loadStartupSplash: true,
      loadTitleBundle: true,
      loadGameBundle: false,
      loadEndingBundle: false,
      continuation: 'main-menu',
      failClosed: true,
    });
  });

  it('uses BootScene as a fail-closed game-bundle overlay after slot selection', () => {
    const onReady = vi.fn();
    const onFailure = vi.fn();
    expect(resolveBootAssetLoadingPolicy({ phase: 'game-bundle', onReady, onFailure })).toEqual({
      phase: 'game-bundle',
      loadStartupSplash: false,
      loadTitleBundle: false,
      loadGameBundle: true,
      loadEndingBundle: false,
      continuation: 'callback',
      failClosed: true,
      onReady,
      onFailure,
    });
  });

  it('rejects malformed overlay requests instead of guessing a continuation', () => {
    expect(() => resolveBootAssetLoadingPolicy({ phase: 'game-bundle' })).toThrow(/onReady/i);
    expect(() => resolveBootAssetLoadingPolicy({ phase: 'unknown' })).toThrow(/phase/i);
  });

  it('admits one slot-to-bundle request and never enters after failure', () => {
    const gate = new BootGameBundleEntryGate();
    expect(gate.state).toBe('idle');
    expect(gate.beginSelection()).toBe(true);
    expect(gate.beginSelection()).toBe(false);
    expect(gate.beginBundleLoad()).toBe(true);
    expect(gate.beginBundleLoad()).toBe(false);
    expect(gate.fail()).toBe(true);
    expect(gate.complete()).toBe(false);
    expect(gate.state).toBe('failed');
  });

  it('allows a rejected save selection to return to idle but completes a bundle only once', () => {
    const gate = new BootGameBundleEntryGate();
    expect(gate.beginSelection()).toBe(true);
    expect(gate.cancelSelection()).toBe(true);
    expect(gate.state).toBe('idle');
    expect(gate.beginSelection()).toBe(true);
    expect(gate.beginBundleLoad()).toBe(true);
    expect(gate.complete()).toBe(true);
    expect(gate.complete()).toBe(false);
    expect(gate.state).toBe('ready');
  });
});
