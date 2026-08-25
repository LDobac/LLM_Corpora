import { describe, expect, it } from 'vitest';
import {
  FURNITURE_PLACEMENT_ACTION_COLORS,
  FURNITURE_PLACEMENT_CONTEXT_STYLE,
  FURNITURE_PLACEMENT_CONTROL_LAYOUT,
  FURNITURE_PLACEMENT_COLORS,
  createFurniturePlacementControlLayout,
  createFurniturePlacementPresentation,
  getFurniturePreviewVisibleTop,
  placementClickBehavior,
} from './FurniturePlacementPresentation';

const purchaseInput = {
  mode: 'purchase' as const,
  itemKind: 'furniture' as const,
  canSell: false,
  sellBlocked: false,
};

const furnitureMoveInput = {
  mode: 'move' as const,
  itemKind: 'furniture' as const,
  canSell: true,
  sellBlocked: false,
};

describe('furniture placement confirmation presentation', () => {
  it('dims existing world objects without fading the floor or placement preview', () => {
    expect(FURNITURE_PLACEMENT_CONTEXT_STYLE).toEqual({
      worldObjectAlpha: 0.38,
      floorAlpha: 1,
      previewAlpha: 1,
    });
  });

  it('keeps furniture and rack purchases as a candidate until explicit confirmation', () => {
    expect(placementClickBehavior({ mode: 'purchase', itemKind: 'furniture' })).toBe('select-candidate');
    expect(placementClickBehavior({ mode: 'purchase', itemKind: 'server-rack' })).toBe('select-candidate');
  });

  it('commits furniture movement when the destination tile is left-clicked', () => {
    expect(placementClickBehavior({ mode: 'move', itemKind: 'furniture' })).toBe('commit');
  });

  it('commits server-rack movement when the destination tile is left-clicked', () => {
    expect(placementClickBehavior({ mode: 'move', itemKind: 'server-rack' })).toBe('commit');
  });

  it('shows rotate, cancel, confirm, and sell in that order while moving furniture', () => {
    expect(createFurniturePlacementPresentation({
      ...furnitureMoveInput,
      origin: { x: 2, y: 3 },
      validOrigins: [{ x: 2, y: 3 }],
      candidateSelected: true,
      canRotate: true,
    })).toEqual({
      canPlace: true,
      tint: FURNITURE_PLACEMENT_COLORS.valid.tint,
      overlayFill: FURNITURE_PLACEMENT_COLORS.valid.overlayFill,
      overlayStroke: FURNITURE_PLACEMENT_COLORS.valid.overlayStroke,
      actions: [
        { action: 'rotate', enabled: true },
        { action: 'cancel', enabled: true },
        { action: 'confirm', enabled: true },
        { action: 'sell', enabled: true },
      ],
    });
  });

  it('keeps all four move controls visible while disabling unavailable actions', () => {
    expect(createFurniturePlacementPresentation({
      ...furnitureMoveInput,
      origin: { x: 4, y: 4 },
      validOrigins: [{ x: 2, y: 3 }],
      candidateSelected: true,
      canRotate: false,
      sellBlocked: true,
    })).toMatchObject({
      canPlace: false,
      tint: FURNITURE_PLACEMENT_COLORS.invalid.tint,
      actions: [
        { action: 'rotate', enabled: false },
        { action: 'cancel', enabled: true },
        { action: 'confirm', enabled: false },
        { action: 'sell', enabled: false },
      ],
    });
  });

  it('preserves the three-button purchase menu and hides invalid purchase confirmation', () => {
    expect(createFurniturePlacementPresentation({
      ...purchaseInput,
      origin: { x: 1, y: 1 },
      validOrigins: [{ x: 1, y: 1 }],
      candidateSelected: true,
      canRotate: true,
    }).actions).toEqual([
      { action: 'rotate', enabled: true },
      { action: 'cancel', enabled: true },
      { action: 'confirm', enabled: true },
    ]);
    expect(createFurniturePlacementPresentation({
      ...purchaseInput,
      origin: { x: 2, y: 2 },
      validOrigins: [],
      candidateSelected: true,
      canRotate: true,
    }).actions).toEqual([
      { action: 'rotate', enabled: true },
      { action: 'cancel', enabled: true },
    ]);
  });

  it('shows the same four move controls for an empty server rack', () => {
    expect(createFurniturePlacementPresentation({
      mode: 'move',
      itemKind: 'server-rack',
      canSell: true,
      sellBlocked: false,
      origin: { x: 1, y: 1 },
      validOrigins: [{ x: 1, y: 1 }],
      candidateSelected: true,
      canRotate: true,
    }).actions).toEqual([
      { action: 'rotate', enabled: true },
      { action: 'cancel', enabled: true },
      { action: 'confirm', enabled: true },
      { action: 'sell', enabled: true },
    ]);
  });

  it('keeps sale visible but disabled while a server rack contains a server', () => {
    expect(createFurniturePlacementPresentation({
      mode: 'move',
      itemKind: 'server-rack',
      canSell: true,
      sellBlocked: true,
      origin: { x: 1, y: 1 },
      validOrigins: [{ x: 1, y: 1 }],
      candidateSelected: true,
      canRotate: true,
    }).actions).toEqual([
      { action: 'rotate', enabled: true },
      { action: 'cancel', enabled: true },
      { action: 'confirm', enabled: true },
      { action: 'sell', enabled: false },
    ]);
  });

  it('places four circular buttons exactly 16 pixels above the preview', () => {
    const layout = createFurniturePlacementControlLayout({
      centerX: 200,
      furnitureTop: 100,
      worldToScreenScale: 1,
      actions: [
        { action: 'rotate', enabled: true },
        { action: 'cancel', enabled: true },
        { action: 'confirm', enabled: true },
        { action: 'sell', enabled: true },
      ],
    });

    expect(FURNITURE_PLACEMENT_CONTROL_LAYOUT).toMatchObject({
      buttonDiameter: 32,
      gapAboveFurniture: 16,
      backgroundColor: 0xffffff,
    });
    expect(layout.buttons.map((button) => button.action)).toEqual(['rotate', 'cancel', 'confirm', 'sell']);
    expect(layout.buttons.map((button) => button.x)).toEqual([140, 180, 220, 260]);
    expect(100 - (layout.centerY + FURNITURE_PLACEMENT_CONTROL_LAYOUT.buttonDiameter / 2)).toBe(16);
  });

  it('uses blue rotate, red cancel and sell, and green confirm icons', () => {
    expect(FURNITURE_PLACEMENT_ACTION_COLORS).toEqual({
      rotate: 0x3b82f6,
      cancel: 0xdc3545,
      confirm: 0x2f9f68,
      sell: 0xdc3545,
    });
  });

  it('anchors controls to the first visible furniture pixel and keeps the screen gap when zoomed', () => {
    const visibleTop = getFurniturePreviewVisibleTop({
      worldAnchorY: 430,
      pixelAuthoritativeOriginY1x: 128,
      visibleBoundsY1x: 68,
    });
    const layout = createFurniturePlacementControlLayout({
      centerX: 700,
      furnitureTop: visibleTop,
      worldToScreenScale: 1.5,
      actions: [
        { action: 'rotate', enabled: true },
        { action: 'cancel', enabled: true },
        { action: 'confirm', enabled: true },
      ],
    });
    const buttonBottom = layout.centerY + layout.buttons[0]!.radius;

    expect(visibleTop).toBe(370);
    expect((visibleTop - buttonBottom) * 1.5).toBeCloseTo(16);
  });

  it.each([0.36, 1, 1.65])('keeps visual controls and a 44-pixel hit target at zoom %s', (worldToScreenScale) => {
    const layout = createFurniturePlacementControlLayout({
      centerX: 300,
      furnitureTop: 200,
      worldToScreenScale,
      actions: [
        { action: 'cancel', enabled: true },
        { action: 'confirm', enabled: true },
      ],
    });
    const [cancel, confirm] = layout.buttons;

    expect(cancel!.radius * 2 * worldToScreenScale)
      .toBeCloseTo(FURNITURE_PLACEMENT_CONTROL_LAYOUT.buttonDiameter);
    expect(cancel!.hitRadius * 2 * worldToScreenScale)
      .toBeCloseTo(FURNITURE_PLACEMENT_CONTROL_LAYOUT.hitTargetDiameter);
    expect(cancel!.iconSize * worldToScreenScale)
      .toBeCloseTo(FURNITURE_PLACEMENT_CONTROL_LAYOUT.iconSize);
    expect((confirm!.x - cancel!.x) * worldToScreenScale)
      .toBeCloseTo(
        FURNITURE_PLACEMENT_CONTROL_LAYOUT.buttonDiameter
          + FURNITURE_PLACEMENT_CONTROL_LAYOUT.buttonGap,
      );
    expect((200 - (layout.centerY + cancel!.radius)) * worldToScreenScale)
      .toBeCloseTo(FURNITURE_PLACEMENT_CONTROL_LAYOUT.gapAboveFurniture);
  });

  it('colors an invalid hover preview red without showing controls before a candidate is selected', () => {
    expect(createFurniturePlacementPresentation({
      ...purchaseInput,
      origin: { x: 9, y: 9 },
      validOrigins: [],
      candidateSelected: false,
      canRotate: true,
    })).toMatchObject({
      canPlace: false,
      tint: FURNITURE_PLACEMENT_COLORS.invalid.tint,
      actions: [],
    });
  });
});
