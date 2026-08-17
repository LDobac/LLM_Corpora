export interface EquipmentManagementActions {
  readonly showMove: boolean;
  readonly showRemove: boolean;
  readonly statusLabel: string | null;
}

export function createEquipmentManagementActions(input: {
  readonly canMove: boolean;
  readonly canRemove: boolean;
}): EquipmentManagementActions {
  const fixed = !input.canMove && !input.canRemove;
  return {
    showMove: input.canMove,
    showRemove: input.canRemove,
    statusLabel: fixed ? '고정 설비 · 이동/회수 불가' : null,
  };
}
