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

export type FurniturePlacementAction = 'rotate' | 'cancel' | 'confirm' | 'sell';

export interface FurniturePlacementActionPresentation {
  readonly action: FurniturePlacementAction;
  readonly enabled: boolean;
}

export const FURNITURE_PLACEMENT_ACTION_COLORS: Readonly<Record<FurniturePlacementAction, number>> = Object.freeze({
  rotate: 0x3b82f6,
  cancel: 0xdc3545,
  confirm: 0x2f9f68,
  sell: 0xdc3545,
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
  readonly actions: readonly FurniturePlacementActionPresentation[];
}) {
  return createFurnitureControlLayout({
    ...input,
    colors: FURNITURE_PLACEMENT_ACTION_COLORS,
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

export function placementClickBehavior(input: {
  readonly mode: 'purchase' | 'move';
  readonly itemKind: InventoryItemKind;
}): 'select-candidate' | 'commit' {
  return input.mode === 'purchase'
    && (input.itemKind === 'furniture' || input.itemKind === 'server-rack')
    ? 'select-candidate'
    : 'commit';
}

export function createFurniturePlacementPresentation(input: {
  readonly mode: 'purchase' | 'move';
  readonly itemKind: InventoryItemKind;
  readonly origin: TileCoordinate;
  readonly validOrigins: readonly TileCoordinate[];
  readonly candidateSelected: boolean;
  readonly canRotate: boolean;
  readonly canSell: boolean;
  readonly sellBlocked: boolean;
}): {
  readonly canPlace: boolean;
  readonly tint: number;
  readonly overlayFill: number;
  readonly overlayStroke: number;
  readonly actions: readonly FurniturePlacementActionPresentation[];
} {
  const canPlace = input.validOrigins.some((origin) => origin.x === input.origin.x && origin.y === input.origin.y);
  const colors = canPlace ? FURNITURE_PLACEMENT_COLORS.valid : FURNITURE_PLACEMENT_COLORS.invalid;
  let actions: readonly FurniturePlacementActionPresentation[] = [];
  if (input.candidateSelected) {
    actions = input.mode === 'move'
      && (input.itemKind === 'furniture' || input.itemKind === 'server-rack')
      ? [
          { action: 'rotate', enabled: input.canRotate },
          { action: 'cancel', enabled: true },
          { action: 'confirm', enabled: canPlace },
          { action: 'sell', enabled: input.canSell && !input.sellBlocked },
        ]
      : [
          ...(input.canRotate ? [{ action: 'rotate' as const, enabled: true }] : []),
          { action: 'cancel', enabled: true },
          ...(canPlace ? [{ action: 'confirm' as const, enabled: true }] : []),
        ];
  }
  return {
    canPlace,
    ...colors,
    actions,
  };
}
