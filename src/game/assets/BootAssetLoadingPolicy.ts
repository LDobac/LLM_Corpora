export type BootAssetLoadingPhase = 'title' | 'game-bundle';

export interface BootGameBundleLoadingRequest {
  readonly phase: 'game-bundle';
  readonly onReady: () => void;
  readonly onFailure: (error: Error) => void;
}

export type BootAssetLoadingRequest = BootGameBundleLoadingRequest | {
  readonly phase?: 'title';
};

export type BootAssetLoadingPolicy = {
  readonly phase: 'title';
  readonly loadStartupSplash: true;
  readonly loadTitleBundle: true;
  readonly loadGameBundle: false;
  readonly loadEndingBundle: false;
  readonly continuation: 'main-menu';
  readonly failClosed: true;
} | {
  readonly phase: 'game-bundle';
  readonly loadStartupSplash: false;
  readonly loadTitleBundle: false;
  readonly loadGameBundle: true;
  readonly loadEndingBundle: false;
  readonly continuation: 'callback';
  readonly failClosed: true;
  readonly onReady: () => void;
  readonly onFailure: (error: Error) => void;
};

export function resolveBootAssetLoadingPolicy(value?: unknown): BootAssetLoadingPolicy {
  if (value === undefined || isTitleRequest(value)) {
    return {
      phase: 'title',
      loadStartupSplash: true,
      loadTitleBundle: true,
      loadGameBundle: false,
      loadEndingBundle: false,
      continuation: 'main-menu',
      failClosed: true,
    };
  }
  if (!isRecord(value) || value.phase !== 'game-bundle') {
    throw new Error("Boot asset loading phase must be 'title' or 'game-bundle'.");
  }
  if (typeof value.onReady !== 'function') {
    throw new Error('Boot game-bundle loading requires an onReady callback.');
  }
  if (typeof value.onFailure !== 'function') {
    throw new Error('Boot game-bundle loading requires an onFailure callback.');
  }
  return {
    phase: 'game-bundle',
    loadStartupSplash: false,
    loadTitleBundle: false,
    loadGameBundle: true,
    loadEndingBundle: false,
    continuation: 'callback',
    failClosed: true,
    onReady: value.onReady as () => void,
    onFailure: value.onFailure as (error: Error) => void,
  };
}

export type BootGameBundleEntryState = 'idle' | 'selecting' | 'loading' | 'ready' | 'failed';

export class BootGameBundleEntryGate {
  private currentState: BootGameBundleEntryState = 'idle';

  get state(): BootGameBundleEntryState {
    return this.currentState;
  }

  beginSelection(): boolean {
    if (this.currentState !== 'idle') return false;
    this.currentState = 'selecting';
    return true;
  }

  cancelSelection(): boolean {
    if (this.currentState !== 'selecting') return false;
    this.currentState = 'idle';
    return true;
  }

  beginBundleLoad(): boolean {
    if (this.currentState !== 'selecting') return false;
    this.currentState = 'loading';
    return true;
  }

  complete(): boolean {
    if (this.currentState !== 'loading') return false;
    this.currentState = 'ready';
    return true;
  }

  fail(): boolean {
    if (this.currentState !== 'selecting' && this.currentState !== 'loading') return false;
    this.currentState = 'failed';
    return true;
  }
}

function isTitleRequest(value: unknown): boolean {
  return isRecord(value) && (value.phase === undefined || value.phase === 'title');
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
