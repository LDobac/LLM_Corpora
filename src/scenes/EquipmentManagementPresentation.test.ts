import { describe, expect, it } from 'vitest';
import { createEquipmentManagementActions } from './EquipmentManagementPresentation';

describe('equipment management presentation', () => {
  it('hides move and recover actions for fixed fixtures while explaining the lock', () => {
    expect(createEquipmentManagementActions({ canMove: false, canRemove: false })).toEqual({
      showMove: false,
      showRemove: false,
      statusLabel: '고정 설비 · 이동/회수 불가',
    });
  });

  it('keeps both actions for player-managed equipment', () => {
    expect(createEquipmentManagementActions({ canMove: true, canRemove: true })).toEqual({
      showMove: true,
      showRemove: true,
      statusLabel: null,
    });
  });
});
