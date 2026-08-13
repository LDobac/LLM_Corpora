/**
 * Prevents a display-tree rebuild from deleting the Game Object that owns an
 * in-flight primary-pointer gesture. The queued rebuild is consumed on release.
 */
export class PointerSafeRenderGate {
  private pending = false;

  request(primaryPointerDown: boolean): boolean {
    if (primaryPointerDown) {
      this.pending = true;
      return false;
    }
    this.pending = false;
    return true;
  }

  release(): boolean {
    const shouldRender = this.pending;
    this.pending = false;
    return shouldRender;
  }
}
