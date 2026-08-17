import { describe, expect, it } from 'vitest';
import { shouldHandleTimeToggleShortcut, TIME_STOP_BUTTON_ICON } from './TimeControlPresentation';

describe('time controls', () => {
  it('uses a stop symbol for the stop button', () => {
    expect(TIME_STOP_BUTTON_ICON).toBe('■');
  });

  it('handles one spacebar transition per physical press', () => {
    expect(shouldHandleTimeToggleShortcut({ repeat: false })).toBe(true);
    expect(shouldHandleTimeToggleShortcut({ repeat: true })).toBe(false);
  });
});
