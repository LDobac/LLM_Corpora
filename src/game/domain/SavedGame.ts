import type { SaveData } from './SaveData';

/** A serializable slot payload, including the time its latest state was saved. */
export interface SavedGame {
  readonly state: SaveData;
  readonly lastSavedAt: number;
}
