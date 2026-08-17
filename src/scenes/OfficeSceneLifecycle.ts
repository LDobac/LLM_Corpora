export interface OfficeSceneRunResources {
  readonly selectionListeners: { dispose(): void };
  readonly unsubscribe?: () => void;
  readonly endingTargets: { clear(): void };
  readonly input: { enabled: boolean };
}

export interface OfficeProjectionIdentity {
  readonly facilities: object;
  readonly researchers: object;
  readonly installedServers: object;
}

export function shouldRebuildOfficeProjection(
  previous: OfficeProjectionIdentity | undefined,
  current: OfficeProjectionIdentity,
): boolean {
  return previous === undefined
    || previous.facilities !== current.facilities
    || previous.researchers !== current.researchers
    || previous.installedServers !== current.installedServers;
}

/** Releases only Scene-run resources that are still valid during Phaser shutdown. */
export function disposeOfficeSceneRun(resources: OfficeSceneRunResources): void {
  resources.selectionListeners.dispose();
  resources.unsubscribe?.();
  resources.endingTargets.clear();
  resources.input.enabled = true;
}
