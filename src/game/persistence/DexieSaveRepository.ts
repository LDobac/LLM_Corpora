import Dexie, { type EntityTable } from 'dexie';
import type { SaveData } from '../domain/SaveData';
import type { SaveRepository } from './SaveRepository';

interface SaveRecord {
  id: 'current';
  data: SaveData;
}

class OfficeTycoonDatabase extends Dexie {
  readonly saves!: EntityTable<SaveRecord, 'id'>;

  constructor() {
    super('office-tycoon');
    this.version(1).stores({ saves: 'id' });
  }
}

export class DexieSaveRepository implements SaveRepository {
  private readonly database = new OfficeTycoonDatabase();

  async load(): Promise<SaveData | null> {
    const record = await this.database.saves.get('current');
    return record?.data ?? null;
  }

  async save(data: SaveData): Promise<void> {
    await this.database.saves.put({ id: 'current', data });
  }

  async clear(): Promise<void> {
    await this.database.saves.delete('current');
  }
}
