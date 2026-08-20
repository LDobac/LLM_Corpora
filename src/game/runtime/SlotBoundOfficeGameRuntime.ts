import type { GameState } from '../domain/GameState';
import type { SaveSlotId } from '../domain/SaveSlots';
import type { SaveRepository } from '../persistence/SaveRepository';
import { createOfficeGameRuntime, type OfficeGameRuntime } from './OfficeGameRuntime';

export function createSlotBoundOfficeGameRuntime(options: {
  readonly repository: SaveRepository;
  readonly slotId: SaveSlotId;
  readonly initialState: GameState;
  readonly random?: () => number;
  readonly now?: () => number;
  readonly developmentCheatsEnabled?: boolean;
}): OfficeGameRuntime {
  const now = options.now ?? Date.now;
  const persistence = {
    save: (state: GameState) => options.repository.saveSlot(options.slotId, state, now()),
  };
  return createOfficeGameRuntime({
    initialState: options.initialState,
    random: options.random,
    now,
    developmentCheatsEnabled: options.developmentCheatsEnabled,
    autoSavePersistence: persistence,
    endStatePersistence: persistence,
    developmentProgressReset: options.repository,
  });
}
