import type { PlayerSettings } from '../domain/PlayerSettings';
import type { SavedGame } from '../domain/SavedGame';
import { assertSaveSlotId, type SaveSlotId } from '../domain/SaveSlots';
import type { SaveData } from '../domain/SaveData';
import type { SaveRepository } from '../persistence/SaveRepository';

export class InMemorySaveRepository implements SaveRepository {
  private readonly slots = new Map<SaveSlotId, SavedGame>();
  private settings: PlayerSettings = { tutorialCompleted: false };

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

  async loadPlayerSettings(): Promise<PlayerSettings> {
    return { ...this.settings };
  }

  async savePlayerSettings(settings: PlayerSettings): Promise<void> {
    this.settings = { ...settings };
  }

  private clone<Value>(value: Value): Value {
    return JSON.parse(JSON.stringify(value)) as Value;
  }
}
