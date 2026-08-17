import { describe, expect, it } from 'vitest';
import {
  createTimeControlLayout,
  TIME_CONTROL_GAP,
  TIME_CONTROL_RIGHT_MARGIN,
  TIME_CONTROL_SURFACE_PADDING,
  TIME_CONTROL_TOP_MARGIN,
  TIME_CONTROL_Y,
  shouldHandleTimeToggleShortcut,
  TIME_CONTROL_WIDTH_SCALE,
  TIME_SPEED_BUTTON_HEIGHT,
  TIME_SPEED_BUTTON_WIDTH,
  TIME_STOP_BUTTON_HEIGHT,
  TIME_STOP_BUTTON_ICON,
  TIME_STOP_BUTTON_WIDTH,
} from './TimeControlPresentation';

describe('time controls', () => {
  it('uses two vertical blocks for the pause button', () => {
    expect(TIME_STOP_BUTTON_ICON).toBe('❚❚');
  });

  it('renders the time controls at the requested compact sizes', () => {
    expect(TIME_CONTROL_WIDTH_SCALE).toBe(0.7);
    expect(TIME_STOP_BUTTON_WIDTH).toBeCloseTo(42 * TIME_CONTROL_WIDTH_SCALE);
    expect(TIME_SPEED_BUTTON_WIDTH).toBeCloseTo(44 * TIME_CONTROL_WIDTH_SCALE);
    expect(TIME_STOP_BUTTON_HEIGHT).toBeCloseTo(34 * 0.7);
    expect(TIME_SPEED_BUTTON_HEIGHT).toBeCloseTo(34 * 0.7);
    expect(TIME_CONTROL_GAP).toBe(4);
    expect(TIME_CONTROL_SURFACE_PADDING).toBe(12);
  });

  it('places the detached controls 12 pixels below the top bar', () => {
    const layout = createTimeControlLayout(1280);

    expect(TIME_CONTROL_TOP_MARGIN).toBe(12);
    expect(TIME_CONTROL_Y).toBeCloseTo(105.9);
    expect(layout.surface.y - layout.surface.height / 2).toBeCloseTo(70 + TIME_CONTROL_TOP_MARGIN);
  });

  it('right-aligns the controls with four-pixel gaps', () => {
    const layout = createTimeControlLayout(1280);
    const speedLeftEdges = layout.speedButtonXs.map((x) => x - TIME_SPEED_BUTTON_WIDTH / 2);
    const speedRightEdges = layout.speedButtonXs.map((x) => x + TIME_SPEED_BUTTON_WIDTH / 2);
    const stopRightEdge = layout.stopButtonX + TIME_STOP_BUTTON_WIDTH / 2;

    expect(TIME_CONTROL_RIGHT_MARGIN).toBe(10);
    expect(layout.surface.right).toBeCloseTo(1270);
    expect(speedRightEdges[2]).toBeCloseTo(
      layout.surface.right - TIME_CONTROL_SURFACE_PADDING,
    );
    expect(speedLeftEdges[0] - stopRightEdge).toBeCloseTo(TIME_CONTROL_GAP);
    expect(speedLeftEdges[1] - speedRightEdges[0]).toBeCloseTo(TIME_CONTROL_GAP);
    expect(speedLeftEdges[2] - speedRightEdges[1]).toBeCloseTo(TIME_CONTROL_GAP);
    expect(layout.surface.left).toBeCloseTo(
      layout.stopButtonX - TIME_STOP_BUTTON_WIDTH / 2 - TIME_CONTROL_SURFACE_PADDING,
    );
    expect(layout.surface.height).toBeCloseTo(
      TIME_SPEED_BUTTON_HEIGHT + TIME_CONTROL_SURFACE_PADDING * 2,
    );
  });

  it('handles one spacebar transition per physical press', () => {
    expect(shouldHandleTimeToggleShortcut({ repeat: false })).toBe(true);
    expect(shouldHandleTimeToggleShortcut({ repeat: true })).toBe(false);
  });
});
