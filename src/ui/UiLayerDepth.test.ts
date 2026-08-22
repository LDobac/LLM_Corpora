import { describe, expect, it } from 'vitest';
import { UI_LAYER_DEPTH } from './UiLayerDepth';

describe('UI layer depth', () => {
  it('keeps research completion notifications above every other transient UI layer', () => {
    expect(UI_LAYER_DEPTH.researchCompletionNotification).toBeGreaterThan(UI_LAYER_DEPTH.actionAlert);
    expect(UI_LAYER_DEPTH.researchCompletionNotification).toBeGreaterThan(UI_LAYER_DEPTH.contextualOverlay);
  });
});
