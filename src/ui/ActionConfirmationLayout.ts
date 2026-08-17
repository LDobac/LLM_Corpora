export interface ActionConfirmationLayout {
  readonly icon: {
    readonly left: number;
    readonly right: number;
    readonly top: number;
    readonly bottom: number;
  };
  readonly titleX: number;
  readonly divider: {
    readonly startX: number;
    readonly endX: number;
    readonly y: number;
  };
}

export function createActionConfirmationLayout(
  centerX: number,
  centerY: number,
  width: number,
  height: number,
  contractRisk: boolean,
): ActionConfirmationLayout {
  const left = centerX - width / 2;
  const top = centerY - height / 2;
  const iconLeft = left + 24;
  const iconTop = top + 22;
  const iconSize = 48;
  const titleX = left + 86;

  return {
    icon: {
      left: iconLeft,
      right: iconLeft + iconSize,
      top: iconTop,
      bottom: iconTop + iconSize,
    },
    titleX,
    divider: {
      startX: titleX,
      endX: left + width - 24,
      y: top + (contractRisk ? 86 : 66),
    },
  };
}
