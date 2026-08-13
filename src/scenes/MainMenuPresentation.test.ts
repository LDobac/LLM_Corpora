import { describe, expect, it } from 'vitest';
import { getSaveSlotLabel, isSaveSlotSelectable } from './MainMenuPresentation';

describe('main menu presentation', () => {
  it('labels all fixed save slots and exposes only resumable states as selectable', () => {
    expect(getSaveSlotLabel({ id: 'slot-1', status: 'empty' })).toBe('세이브 파일 1 · 새 게임');
    expect(getSaveSlotLabel({ id: 'slot-2', status: 'active', lastSavedAt: 100 })).toBe('세이브 파일 2 · 진행 중');
    expect(getSaveSlotLabel({ id: 'slot-3', status: 'ending', lastSavedAt: 100 })).toBe('세이브 파일 3 · 엔딩 연출 중');
    expect(isSaveSlotSelectable({ id: 'slot-1', status: 'completed' })).toBe(false);
    expect(isSaveSlotSelectable({ id: 'slot-2', status: 'bankrupt' })).toBe(false);
    expect(isSaveSlotSelectable({ id: 'slot-3', status: 'active' })).toBe(true);
  });
});
