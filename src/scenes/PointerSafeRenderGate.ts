/**
 * Prevents a display-tree rebuild from deleting the Game Object that owns an
 * in-flight primary-pointer gesture. Passive UI can still refresh while the
 * queued destructive rebuild waits for release.
 */
export type PointerSafeRenderAction = 'rebuild' | 'refresh-passive';

export class PointerSafeRenderGate {
  private pending = false;

  request(primaryPointerDown: boolean): PointerSafeRenderAction {
    if (primaryPointerDown) {
      this.pending = true;
      return 'refresh-passive';
    }
    this.pending = false;
    return 'rebuild';
  }

  release(primaryPointerStillDown = false): boolean {
    if (primaryPointerStillDown) return false;
    const shouldRender = this.pending;
    this.pending = false;
    return shouldRender;
  }
}
