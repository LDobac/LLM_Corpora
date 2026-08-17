export interface OfficeSceneRunResources {
  readonly selectionListeners: { dispose(): void };
  readonly unsubscribe?: () => void;
  readonly endingTargets: { clear(): void };
  readonly input: { enabled: boolean };
}

/** Releases only Scene-run resources that are still valid during Phaser shutdown. */
export function disposeOfficeSceneRun(resources: OfficeSceneRunResources): void {
  resources.selectionListeners.dispose();
  resources.unsubscribe?.();
  resources.endingTargets.clear();
  resources.input.enabled = true;
}
