import type { MonitorMetaEndingPreloadPlan } from '../game/assets/MonitorMetaPackage';

export type EndingPreparationResult = Readonly<{ status: 'ready' }> | Readonly<{
  status: 'failed';
  phase: 'persistence' | 'assets';
  error: unknown;
}>;

/** Remembers that the replayable ending snapshot is durable across asset-only retries. */
export class EndingPresentationPreparation {
  private endingSnapshotPersisted = false;

  async prepare(
    persistEndingSnapshot: () => Promise<void>,
    prepareEndingAssets: () => Promise<void>,
  ): Promise<EndingPreparationResult> {
    if (!this.endingSnapshotPersisted) {
      try {
        await persistEndingSnapshot();
        this.endingSnapshotPersisted = true;
      } catch (error) {
        return { status: 'failed', phase: 'persistence', error };
      }
    }

    try {
      await prepareEndingAssets();
      return { status: 'ready' };
    } catch (error) {
      return { status: 'failed', phase: 'assets', error };
    }
  }
}

/** Uses per-attempt keys so a cancelled Phaser File can never overwrite a newer ending load. */
export function createEndingAssetStagingPlan(
  plan: MonitorMetaEndingPreloadPlan,
  generation: number,
): MonitorMetaEndingPreloadPlan {
  if (!Number.isSafeInteger(generation) || generation <= 0) {
    throw new Error('Ending asset staging generation must be a positive safe integer.');
  }
  const suffix = `::ending-stage-${generation}`;
  return Object.freeze({
    images: Object.freeze(plan.images.map((image) => Object.freeze({
      ...image,
      key: `${image.key}${suffix}`,
      binaryKey: `${image.binaryKey}${suffix}`,
    }))),
  });
}

export interface CancellableEndingAssetFile {
  readonly key: string;
  readonly type: string;
  readonly xhrLoader: Pick<XMLHttpRequest, 'abort'> | null;
  data: unknown;
  resetXHR(): void;
  addToCache(): void;
}

export interface EndingAssetLoaderBatchLifecycleOptions {
  readonly owns: (file: CancellableEndingAssetFile) => boolean;
  readonly discard: (file: CancellableEndingAssetFile) => void;
  readonly revokeObjectUrl: (objectUrl: string) => void;
}

/** Aborts owned files and quarantines their late addToCache callback after Scene shutdown. */
export class EndingAssetLoaderBatchLifecycle {
  private readonly files = new Set<CancellableEndingAssetFile>();
  private cancelled = false;

  constructor(private readonly options: EndingAssetLoaderBatchLifecycleOptions) {}

  track(file: CancellableEndingAssetFile): boolean {
    if (!this.options.owns(file)) return false;
    const addToCache = file.addToCache.bind(file);
    file.addToCache = () => {
      if (this.cancelled) {
        this.options.discard(file);
        return;
      }
      addToCache();
    };
    this.files.add(file);
    if (this.cancelled) this.quarantine(file);
    return true;
  }

  finish(): void {
    this.files.clear();
  }

  cancel(): boolean {
    if (this.cancelled) return false;
    this.cancelled = true;
    for (const file of this.files) this.quarantine(file);
    this.files.clear();
    return true;
  }

  private quarantine(file: CancellableEndingAssetFile): void {
    const xhrLoader = file.xhrLoader;
    safely(() => file.resetXHR());
    safely(() => xhrLoader?.abort());
    detachPendingImage(file.data, this.options.revokeObjectUrl);
    safely(() => this.options.discard(file));
  }
}

function detachPendingImage(data: unknown, revokeObjectUrl: (objectUrl: string) => void): void {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) return;
  const image = data as Record<string, unknown>;
  if ('onload' in image) image.onload = null;
  if ('onerror' in image) image.onerror = null;
  const source = image.src;
  if (typeof source !== 'string') return;
  if (source.startsWith('blob:')) safely(() => revokeObjectUrl(source));
  const removeAttribute = image.removeAttribute;
  if (typeof removeAttribute === 'function') safely(() => removeAttribute.call(data, 'src'));
  else image.src = '';
}

function safely(action: () => void): void {
  try {
    action();
  } catch {
    // Cancellation must continue across every tracked File even if one browser handle is already closed.
  }
}
