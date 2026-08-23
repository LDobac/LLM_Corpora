/** Keeps at most one scheduled render while retaining its newest input. */
export class LatestFrameRenderRequest<T> {
  private latest: T | undefined;
  private pending = false;

  push(value: T): boolean {
    this.latest = value;
    if (this.pending) return false;
    this.pending = true;
    return true;
  }

  consume(): T | undefined {
    if (!this.pending) return undefined;
    const latest = this.latest;
    this.latest = undefined;
    this.pending = false;
    return latest;
  }

  cancel(): boolean {
    const wasPending = this.pending;
    this.latest = undefined;
    this.pending = false;
    return wasPending;
  }
}
