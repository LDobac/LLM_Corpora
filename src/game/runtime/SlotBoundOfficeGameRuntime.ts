import type { GameState } from '../domain/GameState';
import type { SaveSlotId } from '../domain/SaveSlots';
import type { SaveRepository } from '../persistence/SaveRepository';
import { createOfficeGameRuntime, type OfficeGameRuntime } from './OfficeGameRuntime';
import { DEFAULT_PLAYER_SETTINGS, type PlayerSettings } from '../domain/PlayerSettings';

export function createSlotBoundOfficeGameRuntime(options: {
  readonly repository: SaveRepository;
  readonly slotId: SaveSlotId;
  readonly initialState: GameState;
  readonly random?: () => number;
  readonly now?: () => number;
  readonly developmentCheatsEnabled?: boolean;
  readonly initialPlayerSettings?: PlayerSettings;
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
    initialPlayerSettings: options.initialPlayerSettings ?? DEFAULT_PLAYER_SETTINGS,
    playerSettingsPersistence: {
      save: (settings) => options.repository.updatePlayerSettings((latest) => ({
        ...settings,
        masterVolume: latest.masterVolume,
        bgmVolume: latest.bgmVolume,
        sfxVolume: latest.sfxVolume,
      })).then(() => undefined),
    },
    autoSavePersistence: persistence,
    endStatePersistence: persistence,
    developmentProgressReset: options.repository,
  });
}
