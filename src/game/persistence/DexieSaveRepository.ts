import Dexie, { type EntityTable } from 'dexie';
import type { PlayerSettings } from '../domain/PlayerSettings';
import { DEFAULT_PLAYER_SETTINGS } from '../domain/PlayerSettings';
import type { SavedGame } from '../domain/SavedGame';
import { assertSaveSlotId, type SaveSlotId } from '../domain/SaveSlots';
import type { SaveData } from '../domain/SaveData';
import type { PlayerSettingsUpdater, SaveRepository } from './SaveRepository';

/** Separate player-wide audio channels make prior development settings incompatible. */
export const SAVE_DATABASE_NAME = 'office-tycoon-v36';

interface SaveSlotRecord {
  id: SaveSlotId;
  savedGame: SavedGame;
}

interface PlayerSettingsRecord {
  id: 'player-settings';
  settings: PlayerSettings;
}

class OfficeTycoonDatabase extends Dexie {
  readonly slots!: EntityTable<SaveSlotRecord, 'id'>;
  readonly playerSettings!: EntityTable<PlayerSettingsRecord, 'id'>;

  constructor() {
    super(SAVE_DATABASE_NAME);
    this.version(1).stores({ slots: 'id', playerSettings: 'id' });
  }
}

export class DexieSaveRepository implements SaveRepository {
  private readonly database = new OfficeTycoonDatabase();

  async loadSlot(slotId: SaveSlotId): Promise<SavedGame | null> {
    assertSaveSlotId(slotId);
    const record = await this.database.slots.get(slotId);
    return record?.savedGame ?? null;
  }

  async saveSlot(slotId: SaveSlotId, data: SaveData, lastSavedAt: number): Promise<void> {
    assertSaveSlotId(slotId);
    await this.database.slots.put({
      id: slotId,
      savedGame: { state: data, lastSavedAt },
    });
  }

  async deleteSlot(slotId: SaveSlotId): Promise<void> {
    assertSaveSlotId(slotId);
    await this.database.slots.delete(slotId);
  }

  async resetAllProgress(): Promise<void> {
    await this.database.transaction(
      'rw',
      this.database.slots,
      this.database.playerSettings,
      async () => {
        await this.database.slots.clear();
        await this.database.playerSettings.clear();
      },
    );
  }

  async loadPlayerSettings(): Promise<PlayerSettings> {
    const record = await this.database.playerSettings.get('player-settings');
    return record?.settings ?? DEFAULT_PLAYER_SETTINGS;
  }

  async savePlayerSettings(settings: PlayerSettings): Promise<void> {
    await this.database.playerSettings.put({ id: 'player-settings', settings });
  }

  async updatePlayerSettings(updater: PlayerSettingsUpdater): Promise<PlayerSettings> {
    return this.database.transaction('rw', this.database.playerSettings, async () => {
      const record = await this.database.playerSettings.get('player-settings');
      const settings = updater(record?.settings ?? DEFAULT_PLAYER_SETTINGS);
      await this.database.playerSettings.put({ id: 'player-settings', settings });
      return settings;
    });
  }
}
