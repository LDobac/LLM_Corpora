import { describe, expect, it, vi } from 'vitest';
import { retainBackgroundMusicObjectUrlForAudioCache } from './BackgroundMusicObjectUrlLifecycle';

class TestEventEmitter {
  private readonly listeners = new Map<string, Set<() => void>>();

  on(event: string, listener: () => void): void {
    const listeners = this.listeners.get(event) ?? new Set<() => void>();
    listeners.add(listener);
    this.listeners.set(event, listeners);
  }

  off(event: string, listener: () => void): void {
    this.listeners.get(event)?.delete(listener);
  }

  emit(event: string): void {
    for (const listener of [...(this.listeners.get(event) ?? [])]) listener();
  }

  listenerCount(event: string): number {
    return this.listeners.get(event)?.size ?? 0;
  }
}

describe('background music object URL lifecycle', () => {
  it('retains a touch-locked HTML5Audio Blob for the game and requests Phaser unlock', () => {
    const gameEvents = new TestEventEmitter();
    const revokeObjectUrl = vi.fn();
    const requestHtml5AudioUnlock = vi.fn();

    const lease = retainBackgroundMusicObjectUrlForAudioCache({
      objectUrl: 'blob:bgm',
      html5Audio: true,
      audioCacheEntry: [{ dataset: { locked: 'true' } }],
      gameEvents,
      requestHtml5AudioUnlock,
      revokeObjectUrl,
    });

    expect(lease.retainedForHtml5Audio).toBe(true);
    expect(requestHtml5AudioUnlock).toHaveBeenCalledTimes(1);
    expect(revokeObjectUrl).not.toHaveBeenCalled();
    expect(gameEvents.listenerCount('destroy')).toBe(1);

    gameEvents.emit('destroy');

    expect(revokeObjectUrl).toHaveBeenCalledOnce();
    expect(revokeObjectUrl).toHaveBeenCalledWith('blob:bgm');
    expect(gameEvents.listenerCount('destroy')).toBe(0);
    expect(lease.release()).toBe(false);
  });

  it('allows explicit HTML5Audio unload before game destroy without double revocation', () => {
    const gameEvents = new TestEventEmitter();
    const revokeObjectUrl = vi.fn();

    const lease = retainBackgroundMusicObjectUrlForAudioCache({
      objectUrl: 'blob:bgm',
      html5Audio: true,
      audioCacheEntry: [{ dataset: { locked: 'false' } }],
      gameEvents,
      requestHtml5AudioUnlock: vi.fn(),
      revokeObjectUrl,
    });

    expect(lease.release()).toBe(true);
    gameEvents.emit('destroy');

    expect(revokeObjectUrl).toHaveBeenCalledOnce();
    expect(lease.release()).toBe(false);
  });

  it('revokes WebAudio immediately after decode but retains ready HTML5Audio tags', () => {
    const webAudioRevoke = vi.fn();
    const webAudioGameEvents = new TestEventEmitter();
    const webAudioLease = retainBackgroundMusicObjectUrlForAudioCache({
      objectUrl: 'blob:web-audio',
      html5Audio: false,
      audioCacheEntry: { decodedAudioBuffer: true },
      gameEvents: webAudioGameEvents,
      requestHtml5AudioUnlock: vi.fn(),
      revokeObjectUrl: webAudioRevoke,
    });
    expect(webAudioLease.retainedForHtml5Audio).toBe(false);
    expect(webAudioRevoke).toHaveBeenCalledOnce();
    expect(webAudioGameEvents.listenerCount('destroy')).toBe(0);

    const html5Revoke = vi.fn();
    const html5GameEvents = new TestEventEmitter();
    const requestHtml5AudioUnlock = vi.fn();
    const html5Lease = retainBackgroundMusicObjectUrlForAudioCache({
      objectUrl: 'blob:html5-audio',
      html5Audio: true,
      audioCacheEntry: [{ dataset: { locked: 'false' } }],
      gameEvents: html5GameEvents,
      requestHtml5AudioUnlock,
      revokeObjectUrl: html5Revoke,
    });
    expect(html5Lease.retainedForHtml5Audio).toBe(true);
    expect(html5Revoke).not.toHaveBeenCalled();
    expect(requestHtml5AudioUnlock).not.toHaveBeenCalled();
    html5GameEvents.emit('destroy');
    expect(html5Revoke).toHaveBeenCalledOnce();
  });
});
