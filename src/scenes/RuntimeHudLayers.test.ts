import { describe, expect, it, vi } from 'vitest';
import { RuntimeHudLayers } from './RuntimeHudLayers';

describe('RuntimeHudLayers', () => {
  it('keeps the interactive HUD root while replacing only passive visuals', () => {
    const destroyRoot = vi.fn();
    const interactiveRoot = { id: 'interactive-controls' };
    const firstVisualRoot = { id: '09:00' };
    const nextVisualRoot = { id: '10:00' };
    const layers = new RuntimeHudLayers(interactiveRoot, destroyRoot);

    layers.replaceVisual(firstVisualRoot);
    layers.replaceVisual(nextVisualRoot);

    expect(layers.interactiveRoot).toBe(interactiveRoot);
    expect(layers.visualRoot).toBe(nextVisualRoot);
    expect(destroyRoot).toHaveBeenCalledOnce();
    expect(destroyRoot).toHaveBeenCalledWith(firstVisualRoot);
    expect(destroyRoot).not.toHaveBeenCalledWith(interactiveRoot);
  });
});
