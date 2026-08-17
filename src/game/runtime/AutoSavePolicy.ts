import { GAME_HOURS_PER_DAY } from '../domain/GameTime';

export const AUTO_SAVE_POLICY = {
  debounceMilliseconds: 1_000,
  gameHourInterval: GAME_HOURS_PER_DAY,
} as const;
