import { describe, expect, it } from 'vitest';
import { LatestFrameRenderRequest } from './LatestFrameRenderRequest';

describe('LatestFrameRenderRequest', () => {
  it('coalesces same-frame refreshes and consumes only the latest display model', () => {
    const request = new LatestFrameRenderRequest<{ readonly hour: number }>();

    expect(request.push({ hour: 9 })).toBe(true);
    expect(request.push({ hour: 10 })).toBe(false);
    expect(request.consume()).toEqual({ hour: 10 });
    expect(request.consume()).toBeUndefined();
  });

  it('can schedule a later frame after consuming or cancelling the current request', () => {
    const request = new LatestFrameRenderRequest<number>();

    request.push(1);
    expect(request.consume()).toBe(1);
    expect(request.push(2)).toBe(true);
    expect(request.cancel()).toBe(true);
    expect(request.consume()).toBeUndefined();
    expect(request.push(3)).toBe(true);
  });
});
