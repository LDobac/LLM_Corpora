import { describe, expect, it } from 'vitest';
import {
  createDeveloperCheatButtonLayout,
  DEVELOPER_CHEAT_BUTTON_MARGIN,
  DEVELOPER_CHEAT_TIME_SPEEDS,
} from './DeveloperCheatPresentation';

describe('developer cheat button', () => {
  it('anchors the button to the bottom-right corner', () => {
    const layout = createDeveloperCheatButtonLayout(1280, 720);

    expect(layout.x + layout.width / 2).toBe(1280 - DEVELOPER_CHEAT_BUTTON_MARGIN);
    expect(layout.y + layout.height / 2).toBe(720 - DEVELOPER_CHEAT_BUTTON_MARGIN);
  });

  it('offers the requested fast-forward speeds in ascending order', () => {
    expect(DEVELOPER_CHEAT_TIME_SPEEDS).toEqual([10, 20, 30]);
  });
});
