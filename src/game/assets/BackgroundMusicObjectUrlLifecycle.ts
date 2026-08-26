export interface BackgroundMusicObjectUrlEventSource {
  on(event: string, listener: () => void): unknown;
  off(event: string, listener: () => void): unknown;
}

export interface BackgroundMusicObjectUrlLease {
  readonly retainedForHtml5Audio: boolean;
  release(): boolean;
}

export interface BackgroundMusicObjectUrlLifecycleOptions {
  readonly objectUrl: string;
  readonly html5Audio: boolean;
  readonly audioCacheEntry: unknown;
  readonly gameEvents: BackgroundMusicObjectUrlEventSource;
  readonly requestHtml5AudioUnlock: () => void;
  readonly revokeObjectUrl: (objectUrl: string) => void;
}

const GAME_DESTROY_EVENT = 'destroy';

export function retainBackgroundMusicObjectUrlForAudioCache(
  options: BackgroundMusicObjectUrlLifecycleOptions,
): BackgroundMusicObjectUrlLease {
  const retainedForHtml5Audio = options.html5Audio;
  let released = false;
  const release = (): boolean => {
    if (released) return false;
    released = true;
    options.gameEvents.off(GAME_DESTROY_EVENT, release);
    options.revokeObjectUrl(options.objectUrl);
    return true;
  };
  const lease = Object.freeze({ retainedForHtml5Audio, release });

  if (!retainedForHtml5Audio) {
    release();
    return lease;
  }

  options.gameEvents.on(GAME_DESTROY_EVENT, release);
  if (hasTouchLockedHtml5AudioTag(options.audioCacheEntry)) {
    try {
      options.requestHtml5AudioUnlock();
    } catch (error) {
      release();
      throw error;
    }
  }
  return lease;
}

function hasTouchLockedHtml5AudioTag(audioCacheEntry: unknown): boolean {
  if (!Array.isArray(audioCacheEntry)) return false;
  return audioCacheEntry.some((entry) => {
    if (typeof entry !== 'object' || entry === null || !('dataset' in entry)) return false;
    const dataset = entry.dataset;
    return typeof dataset === 'object'
      && dataset !== null
      && 'locked' in dataset
      && dataset.locked === 'true';
  });
}
