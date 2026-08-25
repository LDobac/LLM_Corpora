import { describe, expect, it } from 'vitest';
import { UI_LAYER_DEPTH } from './UiLayerDepth';

describe('UI layer depth', () => {
  it('keeps the unlock popup above ordinary overlays while leaving the completion notice visible above it', () => {
    expect(UI_LAYER_DEPTH.modelBlockUnlockPopup).toBeGreaterThan(UI_LAYER_DEPTH.actionAlert);
    expect(UI_LAYER_DEPTH.modelBlockUnlockPopup).toBeGreaterThan(UI_LAYER_DEPTH.contextualOverlay);
    expect(UI_LAYER_DEPTH.researchCompletionNotification).toBeGreaterThan(UI_LAYER_DEPTH.modelBlockUnlockPopup);
    expect(UI_LAYER_DEPTH.researchCompletionNotification).toBeGreaterThan(UI_LAYER_DEPTH.actionAlert);
    expect(UI_LAYER_DEPTH.researchCompletionNotification).toBeGreaterThan(UI_LAYER_DEPTH.contextualOverlay);
    expect(UI_LAYER_DEPTH.fixedCostWarningNotification).toBeGreaterThan(UI_LAYER_DEPTH.researchCompletionNotification);
  });
});
