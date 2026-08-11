export const SAVE_SLOT_IDS = ['slot-1', 'slot-2', 'slot-3'] as const;

export type SaveSlotId = (typeof SAVE_SLOT_IDS)[number];

export function isSaveSlotId(value: string): value is SaveSlotId {
  return SAVE_SLOT_IDS.includes(value as SaveSlotId);
}

export function assertSaveSlotId(value: string): asserts value is SaveSlotId {
  if (!isSaveSlotId(value)) {
    throw new Error(`Unknown save slot: ${value}`);
  }
}
