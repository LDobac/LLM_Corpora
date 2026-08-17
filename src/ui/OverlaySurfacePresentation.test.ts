import { describe, expect, it } from 'vitest';
import { getOverlaySurfacePresentation } from './OverlaySurfacePresentation';

describe('overlay surface presentation', () => {
  it('uses one white-theme surface family for both common chrome and open workspaces', () => {
    expect(getOverlaySurfacePresentation('chrome')).toEqual({
      fill: 0xf5f8fb,
      border: 0xdce5ee,
      alpha: 0.95,
      borderAlpha: 0.86,
      shadowAlpha: 0.18,
    });
    expect(getOverlaySurfacePresentation('workspace')).toEqual({
      fill: 0xf5f8fb,
      border: 0xdce5ee,
      alpha: 0.95,
      borderAlpha: 0.86,
      shadowAlpha: 0.18,
    });
  });
});
