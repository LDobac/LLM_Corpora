import type { PlayerSettings } from '../domain/PlayerSettings';
import { DEFAULT_PLAYER_SETTINGS } from '../domain/PlayerSettings';
import type { SavedGame } from '../domain/SavedGame';
import { assertSaveSlotId, type SaveSlotId } from '../domain/SaveSlots';
import type { SaveData } from '../domain/SaveData';
import type { PlayerSettingsUpdater, SaveRepository } from '../persistence/SaveRepository';

export class InMemorySaveRepository implements SaveRepository {
  private readonly slots = new Map<SaveSlotId, SavedGame>();
  private settings: PlayerSettings = { ...DEFAULT_PLAYER_SETTINGS };

  async loadSlot(slotId: SaveSlotId): Promise<SavedGame | null> {
    assertSaveSlotId(slotId);
    return this.clone(this.slots.get(slotId) ?? null);
  }

  async saveSlot(slotId: SaveSlotId, data: SaveData, lastSavedAt: number): Promise<void> {
    assertSaveSlotId(slotId);
    this.slots.set(slotId, this.clone({ state: data, lastSavedAt }));
  }

  async deleteSlot(slotId: SaveSlotId): Promise<void> {
    assertSaveSlotId(slotId);
    this.slots.delete(slotId);
  }

  async resetAllProgress(): Promise<void> {
    this.slots.clear();
    this.settings = { ...DEFAULT_PLAYER_SETTINGS };
  }

  async loadPlayerSettings(): Promise<PlayerSettings> {
    return { ...this.settings };
  }

  async savePlayerSettings(settings: PlayerSettings): Promise<void> {
    this.settings = { ...settings };
  }

  async updatePlayerSettings(updater: PlayerSettingsUpdater): Promise<PlayerSettings> {
    const updated = this.clone(updater(this.clone(this.settings)));
    this.settings = updated;
    return this.clone(updated);
  }

  private clone<Value>(value: Value): Value {
    return JSON.parse(JSON.stringify(value)) as Value;
  }
}
