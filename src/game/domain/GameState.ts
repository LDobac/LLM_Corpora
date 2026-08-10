import type { SaveData } from './SaveData';

export function createInitialGameState(): SaveData {
  return {
    money: 0,
    placedItems: [],
  };
}
