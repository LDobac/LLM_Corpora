import type { PlayerSettings } from '../domain/PlayerSettings';
import type { SavedGame } from '../domain/SavedGame';
import type { SaveSlotId } from '../domain/SaveSlots';
import type { SaveData } from '../domain/SaveData';

export type PlayerSettingsUpdater = (settings: PlayerSettings) => PlayerSettings;

export interface SaveRepository {
  loadSlot(slotId: SaveSlotId): Promise<SavedGame | null>;
  saveSlot(slotId: SaveSlotId, data: SaveData, lastSavedAt: number): Promise<void>;
  deleteSlot(slotId: SaveSlotId): Promise<void>;
  /** Deletes every save slot and restores player-wide settings to their defaults. */
  resetAllProgress(): Promise<void>;
  loadPlayerSettings(): Promise<PlayerSettings>;
  savePlayerSettings(settings: PlayerSettings): Promise<void>;
  updatePlayerSettings(updater: PlayerSettingsUpdater): Promise<PlayerSettings>;
}
