import { DEVELOPER_RUNNING_GAME_SPEEDS } from '../game/domain/GameTime';

export const DEVELOPER_CHEAT_BUTTON_WIDTH = 64;
export const DEVELOPER_CHEAT_BUTTON_HEIGHT = 24;
export const DEVELOPER_CHEAT_BUTTON_MARGIN = 20;
export const DEVELOPER_CHEAT_TIME_SPEEDS = DEVELOPER_RUNNING_GAME_SPEEDS;

export interface DeveloperCheatButtonLayout {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export function createDeveloperCheatButtonLayout(
  canvasWidth: number,
  canvasHeight: number,
): DeveloperCheatButtonLayout {
  return {
    x: canvasWidth - DEVELOPER_CHEAT_BUTTON_MARGIN - DEVELOPER_CHEAT_BUTTON_WIDTH / 2,
    y: canvasHeight - DEVELOPER_CHEAT_BUTTON_MARGIN - DEVELOPER_CHEAT_BUTTON_HEIGHT / 2,
    width: DEVELOPER_CHEAT_BUTTON_WIDTH,
    height: DEVELOPER_CHEAT_BUTTON_HEIGHT,
  };
}
