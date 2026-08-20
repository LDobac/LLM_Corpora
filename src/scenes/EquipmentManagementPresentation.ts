export interface EquipmentManagementActions {
  readonly showMove: boolean;
  readonly showSell: boolean;
  readonly statusLabel: string | null;
}

export function createEquipmentManagementActions(input: {
  readonly canMove: boolean;
  readonly canSell: boolean;
}): EquipmentManagementActions {
  const fixed = !input.canMove && !input.canSell;
  return {
    showMove: input.canMove,
    showSell: input.canSell,
    statusLabel: fixed ? '고정 설비 · 이동/판매 불가' : null,
  };
}
