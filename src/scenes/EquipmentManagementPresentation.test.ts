import { describe, expect, it } from 'vitest';
import { createEquipmentManagementActions } from './EquipmentManagementPresentation';

describe('equipment management presentation', () => {
  it('hides move and sale actions for fixed fixtures while explaining the lock', () => {
    expect(createEquipmentManagementActions({ canMove: false, canSell: false })).toEqual({
      showMove: false,
      showSell: false,
      statusLabel: '고정 설비 · 이동/판매 불가',
    });
  });

  it('keeps move and direct sale actions for player-managed equipment', () => {
    expect(createEquipmentManagementActions({ canMove: true, canSell: true })).toEqual({
      showMove: true,
      showSell: true,
      statusLabel: null,
    });
  });
});
