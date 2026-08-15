/**
 * Tracks listeners whose emitter survives a Phaser Scene shutdown.
 * The same lifecycle instance can be reused when the Scene starts again.
 */
export class SceneListenerLifecycle {
  private readonly cleanupCallbacks: Array<() => void> = [];

  bind(subscribe: () => void, unsubscribe: () => void): void {
    subscribe();
    this.cleanupCallbacks.push(unsubscribe);
  }

  dispose(): void {
    for (const cleanup of this.cleanupCallbacks.splice(0)) cleanup();
  }
}
