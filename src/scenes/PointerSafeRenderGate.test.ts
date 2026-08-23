import { describe, expect, it } from 'vitest';
import { PointerSafeRenderGate } from './PointerSafeRenderGate';

describe('PointerSafeRenderGate', () => {
  it('requests passive UI refreshes while deferring one destructive rebuild until release', () => {
    const gate = new PointerSafeRenderGate();

    expect(gate.request(true)).toBe('refresh-passive');
    expect(gate.request(true)).toBe('refresh-passive');
    expect(gate.release()).toBe(true);
    expect(gate.release()).toBe(false);
  });

  it('allows immediate rebuilds while the primary pointer is up', () => {
    const gate = new PointerSafeRenderGate();

    expect(gate.request(false)).toBe('rebuild');
    expect(gate.release()).toBe(false);
  });

  it('keeps the queued rebuild while another primary pointer remains down', () => {
    const gate = new PointerSafeRenderGate();

    expect(gate.request(true)).toBe('refresh-passive');
    expect(gate.release(true)).toBe(false);
    expect(gate.release(false)).toBe(true);
  });
});
