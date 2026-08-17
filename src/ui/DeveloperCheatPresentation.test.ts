import { describe, expect, it } from 'vitest';
import {
  createDeveloperCheatButtonLayout,
  DEVELOPER_CHEAT_BUTTON_MARGIN,
} from './DeveloperCheatPresentation';

describe('developer cheat button', () => {
  it('anchors the button to the bottom-right corner', () => {
    const layout = createDeveloperCheatButtonLayout(1280, 720);

    expect(layout.x + layout.width / 2).toBe(1280 - DEVELOPER_CHEAT_BUTTON_MARGIN);
    expect(layout.y + layout.height / 2).toBe(720 - DEVELOPER_CHEAT_BUTTON_MARGIN);
  });
});
