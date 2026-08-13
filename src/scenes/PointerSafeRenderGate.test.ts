import { describe, expect, it } from 'vitest';
import { PointerSafeRenderGate } from './PointerSafeRenderGate';

describe('PointerSafeRenderGate', () => {
  it('defers a requested rebuild until the active primary pointer is released', () => {
    const gate = new PointerSafeRenderGate();

    expect(gate.request(true)).toBe(false);
    expect(gate.release()).toBe(true);
    expect(gate.release()).toBe(false);
  });

  it('allows immediate rebuilds while the primary pointer is up', () => {
    const gate = new PointerSafeRenderGate();

    expect(gate.request(false)).toBe(true);
    expect(gate.release()).toBe(false);
  });
});
