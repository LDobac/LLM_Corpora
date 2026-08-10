export type FurnitureType = 'desk' | 'chair' | 'computer' | 'plant';

export interface PlacedItem {
  readonly id: string;
  readonly type: FurnitureType;
  readonly x: number;
  readonly y: number;
  readonly rotation: 0 | 90 | 180 | 270;
}

export interface SaveData {
  readonly money: number;
  readonly placedItems: readonly PlacedItem[];
}
