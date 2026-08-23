import type { InventoryItemKind, TileCoordinate } from '../game/domain/Facilities';

export const FURNITURE_PLACEMENT_COLORS = Object.freeze({
  valid: Object.freeze({
    tint: 0x41c989,
    overlayFill: 0x41c989,
    overlayStroke: 0xa7f3c5,
  }),
  invalid: Object.freeze({
    tint: 0xd85262,
    overlayFill: 0xd85262,
    overlayStroke: 0xffb1bc,
  }),
});

export const FURNITURE_PLACEMENT_CONTROL_LAYOUT = Object.freeze({
  buttonDiameter: 32,
  buttonGap: 8,
  gapAboveFurniture: 16,
  iconSize: 16,
  backgroundColor: 0xffffff,
  borderColor: 0xd8e1e8,
});

export type FurniturePlacementAction = 'rotate' | 'cancel' | 'confirm';
export type FurnitureContextAction = 'rotate' | 'sell' | 'move';

export interface FurnitureContextActionPresentation {
  readonly action: FurnitureContextAction;
  readonly enabled: boolean;
}

export const FURNITURE_PLACEMENT_ACTION_COLORS: Readonly<Record<FurniturePlacementAction, number>> = Object.freeze({
  rotate: 0x3b82f6,
  cancel: 0xdc3545,
  confirm: 0x2f9f68,
});

export const FURNITURE_CONTEXT_ACTION_COLORS: Readonly<Record<FurnitureContextAction, number>> = Object.freeze({
  rotate: FURNITURE_PLACEMENT_ACTION_COLORS.rotate,
  sell: FURNITURE_PLACEMENT_ACTION_COLORS.cancel,
  move: FURNITURE_PLACEMENT_ACTION_COLORS.confirm,
});

export function getFurniturePreviewVisibleTop(input: {
  readonly worldAnchorY: number;
  readonly pixelAuthoritativeOriginY1x: number;
  readonly visibleBoundsY1x: number;
}): number {
  return input.worldAnchorY + input.visibleBoundsY1x - input.pixelAuthoritativeOriginY1x;
}

export function createFurniturePlacementControlLayout(input: {
  readonly centerX: number;
  readonly furnitureTop: number;
  readonly worldToScreenScale: number;
  readonly actions: readonly FurniturePlacementAction[];
}) {
  return createFurnitureControlLayout({
    ...input,
    actions: input.actions.map((action) => ({ action, enabled: true })),
    colors: FURNITURE_PLACEMENT_ACTION_COLORS,
  });
}

export function createFurnitureContextControlLayout(input: {
  readonly centerX: number;
  readonly furnitureTop: number;
  readonly worldToScreenScale: number;
  readonly actions: readonly FurnitureContextActionPresentation[];
}) {
  return createFurnitureControlLayout({
    ...input,
    colors: FURNITURE_CONTEXT_ACTION_COLORS,
  });
}

function createFurnitureControlLayout<TAction extends string>(input: {
  readonly centerX: number;
  readonly furnitureTop: number;
  readonly worldToScreenScale: number;
  readonly actions: readonly { readonly action: TAction; readonly enabled: boolean }[];
  readonly colors: Readonly<Record<TAction, number>>;
}) {
  const radius = FURNITURE_PLACEMENT_CONTROL_LAYOUT.buttonDiameter / 2;
  const gapInWorldPixels = FURNITURE_PLACEMENT_CONTROL_LAYOUT.gapAboveFurniture / input.worldToScreenScale;
  const centerY = input.furnitureTop - gapInWorldPixels - radius;
  const pitch = FURNITURE_PLACEMENT_CONTROL_LAYOUT.buttonDiameter + FURNITURE_PLACEMENT_CONTROL_LAYOUT.buttonGap;
  const firstX = input.centerX - ((input.actions.length - 1) * pitch) / 2;
  return {
    centerY,
    buttons: input.actions.map(({ action, enabled }, index) => ({
      action,
      enabled,
      icon: action,
      iconColor: input.colors[action],
      x: firstX + index * pitch,
      y: centerY,
      radius,
      backgroundColor: FURNITURE_PLACEMENT_CONTROL_LAYOUT.backgroundColor,
    })),
  };
}

export function createFurnitureContextPresentation(input: {
  readonly kind: InventoryItemKind;
  readonly canMove: boolean;
  readonly canSell: boolean;
  readonly canRotate: boolean;
  readonly sellBlocked: boolean;
}): { readonly actions: readonly FurnitureContextActionPresentation[] } | null {
  if (input.kind !== 'furniture' || !input.canMove) return null;
  return {
    actions: [
      { action: 'rotate', enabled: input.canRotate },
      { action: 'sell', enabled: input.canSell && !input.sellBlocked },
      { action: 'move', enabled: input.canMove },
    ],
  };
}

export function placementClickBehavior(input: {
  readonly mode: 'purchase' | 'move';
  readonly itemKind: InventoryItemKind;
}): 'select-candidate' | 'commit' {
  return input.itemKind === 'furniture' || input.itemKind === 'server-rack' ? 'select-candidate' : 'commit';
}

export function createFurniturePlacementPresentation(input: {
  readonly origin: TileCoordinate;
  readonly validOrigins: readonly TileCoordinate[];
  readonly candidateSelected: boolean;
  readonly canRotate: boolean;
}): {
  readonly canPlace: boolean;
  readonly tint: number;
  readonly overlayFill: number;
  readonly overlayStroke: number;
  readonly actions: readonly FurniturePlacementAction[];
} {
  const canPlace = input.validOrigins.some((origin) => origin.x === input.origin.x && origin.y === input.origin.y);
  const colors = canPlace ? FURNITURE_PLACEMENT_COLORS.valid : FURNITURE_PLACEMENT_COLORS.invalid;
  return {
    canPlace,
    ...colors,
    actions: input.candidateSelected
      ? canPlace
        ? input.canRotate ? ['rotate', 'cancel', 'confirm'] : ['cancel', 'confirm']
        : input.canRotate ? ['rotate', 'cancel'] : ['cancel']
      : [],
  };
}
