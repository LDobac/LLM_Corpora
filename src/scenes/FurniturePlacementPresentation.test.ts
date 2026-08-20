import { describe, expect, it } from 'vitest';
import {
  FURNITURE_PLACEMENT_ACTION_COLORS,
  FURNITURE_PLACEMENT_CONTROL_LAYOUT,
  FURNITURE_PLACEMENT_COLORS,
  createFurniturePlacementControlLayout,
  getFurniturePreviewVisibleTop,
  createFurniturePlacementPresentation,
  placementClickBehavior,
} from './FurniturePlacementPresentation';

describe('furniture placement confirmation presentation', () => {
  it('keeps furniture and rack purchase or movement as a candidate until explicit confirmation', () => {
    expect(placementClickBehavior({ mode: 'purchase', itemKind: 'furniture' })).toBe('select-candidate');
    expect(placementClickBehavior({ mode: 'move', itemKind: 'furniture' })).toBe('select-candidate');
    expect(placementClickBehavior({ mode: 'purchase', itemKind: 'server-rack' })).toBe('select-candidate');
  });

  it('shows a green furniture and overlay with rotate, cancel, and confirm for a valid candidate', () => {
    expect(createFurniturePlacementPresentation({
      origin: { x: 2, y: 3 },
      validOrigins: [{ x: 2, y: 3 }],
      candidateSelected: true,
      canRotate: true,
    })).toEqual({
      canPlace: true,
      tint: FURNITURE_PLACEMENT_COLORS.valid.tint,
      overlayFill: FURNITURE_PLACEMENT_COLORS.valid.overlayFill,
      overlayStroke: FURNITURE_PLACEMENT_COLORS.valid.overlayStroke,
      actions: ['rotate', 'cancel', 'confirm'],
    });
  });

  it('places circular white icon buttons exactly 16 pixels above the furniture preview', () => {
    const layout = createFurniturePlacementControlLayout({
      centerX: 200,
      furnitureTop: 100,
      worldToScreenScale: 1,
      actions: ['rotate', 'cancel', 'confirm'],
    });

    expect(FURNITURE_PLACEMENT_CONTROL_LAYOUT).toMatchObject({
      buttonDiameter: 32,
      gapAboveFurniture: 16,
      backgroundColor: 0xffffff,
    });
    expect(layout.buttons.map((button) => button.action)).toEqual(['rotate', 'cancel', 'confirm']);
    expect(layout.buttons.map((button) => button.x)).toEqual([160, 200, 240]);
    expect(layout.centerY + FURNITURE_PLACEMENT_CONTROL_LAYOUT.buttonDiameter / 2).toBe(84);
    expect(100 - (layout.centerY + FURNITURE_PLACEMENT_CONTROL_LAYOUT.buttonDiameter / 2)).toBe(16);
  });

  it('anchors controls to the first visible furniture pixel instead of transparent texture padding', () => {
    const visibleTop = getFurniturePreviewVisibleTop({
      worldAnchorY: 430,
      pixelAuthoritativeOriginY1x: 128,
      visibleBoundsY1x: 68,
    });
    const layout = createFurniturePlacementControlLayout({
      centerX: 700,
      furnitureTop: visibleTop,
      worldToScreenScale: 1,
      actions: ['rotate', 'cancel', 'confirm'],
    });

    expect(visibleTop).toBe(370);
    expect(layout.centerY + FURNITURE_PLACEMENT_CONTROL_LAYOUT.buttonDiameter / 2).toBe(354);
  });

  it('keeps the visible furniture-to-button gap at 16 screen pixels when the office camera is zoomed', () => {
    const worldToScreenScale = 1.5;
    const layout = createFurniturePlacementControlLayout({
      centerX: 700,
      furnitureTop: 370,
      worldToScreenScale,
      actions: ['rotate', 'cancel', 'confirm'],
    });
    const buttonBottom = layout.centerY + FURNITURE_PLACEMENT_CONTROL_LAYOUT.buttonDiameter / 2;

    expect((370 - buttonBottom) * worldToScreenScale).toBeCloseTo(16);
  });

  it('uses blue rotation, red cancel, and green confirm icons without text labels', () => {
    expect(FURNITURE_PLACEMENT_ACTION_COLORS).toEqual({
      rotate: 0x3b82f6,
      cancel: 0xdc3545,
      confirm: 0x2f9f68,
    });
    expect(createFurniturePlacementControlLayout({
      centerX: 0,
      furnitureTop: 0,
      worldToScreenScale: 1,
      actions: ['rotate', 'cancel', 'confirm'],
    }).buttons).toEqual([
      expect.objectContaining({ action: 'rotate', icon: 'rotate', iconColor: 0x3b82f6 }),
      expect.objectContaining({ action: 'cancel', icon: 'cancel', iconColor: 0xdc3545 }),
      expect.objectContaining({ action: 'confirm', icon: 'confirm', iconColor: 0x2f9f68 }),
    ]);
  });

  it('shows red without a confirm action when the candidate cannot be installed', () => {
    expect(createFurniturePlacementPresentation({
      origin: { x: 4, y: 4 },
      validOrigins: [{ x: 2, y: 3 }],
      candidateSelected: true,
      canRotate: true,
    })).toEqual({
      canPlace: false,
      tint: FURNITURE_PLACEMENT_COLORS.invalid.tint,
      overlayFill: FURNITURE_PLACEMENT_COLORS.invalid.overlayFill,
      overlayStroke: FURNITURE_PLACEMENT_COLORS.invalid.overlayStroke,
      actions: ['rotate', 'cancel'],
    });
  });

  it('re-evaluates the same selected origin after rotation changes the valid origin set', () => {
    const beforeRotation = createFurniturePlacementPresentation({
      origin: { x: 1, y: 2 },
      validOrigins: [{ x: 1, y: 2 }],
      candidateSelected: true,
      canRotate: true,
    });
    const afterRotation = createFurniturePlacementPresentation({
      origin: { x: 1, y: 2 },
      validOrigins: [{ x: 0, y: 0 }],
      candidateSelected: true,
      canRotate: true,
    });

    expect(beforeRotation.canPlace).toBe(true);
    expect(beforeRotation.actions).toContain('confirm');
    expect(afterRotation.canPlace).toBe(false);
    expect(afterRotation.actions).toEqual(['rotate', 'cancel']);
  });

  it('colors an invalid hover preview red without showing confirmation controls', () => {
    expect(createFurniturePlacementPresentation({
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

  it('shows rotation for racks and hides only confirmation when placement is invalid', () => {
    expect(createFurniturePlacementPresentation({
      origin: { x: 1, y: 1 },
      validOrigins: [{ x: 1, y: 1 }],
      candidateSelected: true,
      canRotate: true,
    }).actions).toEqual(['rotate', 'cancel', 'confirm']);
    expect(createFurniturePlacementPresentation({
      origin: { x: 2, y: 2 },
      validOrigins: [],
      candidateSelected: true,
      canRotate: true,
    }).actions).toEqual(['rotate', 'cancel']);
  });
});
