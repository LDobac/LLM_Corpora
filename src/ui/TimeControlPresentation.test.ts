import { describe, expect, it } from 'vitest';
import { LEFT_RAIL_WIDTH } from './OverlayUiPresentation';
import {
  createTimeControlLayout,
  TIME_CONTROL_GAP,
  TIME_CONTROL_SURFACE_PADDING,
  TIME_CONTROL_TOP_MARGIN,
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

  it('places the detached controls in the upper gap of the left rail', () => {
    const layout = createTimeControlLayout({
      statusBarBottom: 70,
      leftRail: { x: 10, y: 218, width: LEFT_RAIL_WIDTH },
    });

    expect(TIME_CONTROL_TOP_MARGIN).toBe(12);
    expect(layout.surface).toMatchObject({ left: 10, top: 82, width: 50 });
    expect(layout.surface.bottom).toBeLessThan(218);
  });

  it('stacks pause and speed buttons vertically on one center line', () => {
    const layout = createTimeControlLayout({
      statusBarBottom: 70,
      leftRail: { x: 10, y: 218, width: LEFT_RAIL_WIDTH },
    });
    const buttons = [layout.stopButton, ...layout.speedButtons];

    expect(buttons.map(({ x }) => x)).toEqual([35, 35, 35, 35]);
    const expectedSteps = [
      TIME_STOP_BUTTON_HEIGHT / 2 + TIME_CONTROL_GAP + TIME_SPEED_BUTTON_HEIGHT / 2,
      TIME_SPEED_BUTTON_HEIGHT + TIME_CONTROL_GAP,
      TIME_SPEED_BUTTON_HEIGHT + TIME_CONTROL_GAP,
    ];
    buttons.slice(1).forEach((button, index) => {
      expect(button.y - buttons[index]!.y).toBeCloseTo(expectedSteps[index]!);
    });
    expect(layout.surface.height).toBeCloseTo(
      TIME_STOP_BUTTON_HEIGHT
      + TIME_SPEED_BUTTON_HEIGHT * 3
      + TIME_CONTROL_GAP * 3
      + TIME_CONTROL_SURFACE_PADDING * 2,
    );
  });

  it('handles one spacebar transition per physical press', () => {
    expect(shouldHandleTimeToggleShortcut({ repeat: false })).toBe(true);
    expect(shouldHandleTimeToggleShortcut({ repeat: true })).toBe(false);
  });
});
