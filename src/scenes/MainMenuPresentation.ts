import type { SaveSlotDisplayModel } from '../game/domain/SaveSlotService';

const SLOT_STATUS_LABELS: Readonly<Record<SaveSlotDisplayModel['status'], string>> = {
  empty: '새 게임',
  active: '진행 중',
  ending: '엔딩 연출 중',
  completed: '완료됨',
  bankrupt: '파산',
};

export function getSaveSlotLabel(slot: SaveSlotDisplayModel): string {
  const number = slot.id.slice('slot-'.length);
  return `세이브 파일 ${number} · ${SLOT_STATUS_LABELS[slot.status]}`;
}

export function isSaveSlotSelectable(slot: SaveSlotDisplayModel): boolean {
  return slot.status !== 'completed' && slot.status !== 'bankrupt';
}
