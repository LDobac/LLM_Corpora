import { describe, expect, it } from 'vitest';
import { bindPlacementTileInput, captureManagementWheel, captureWheelInBounds, capturesManagementWheel, enablesOfficeObjectSelection, nextFurniturePlacementOrientation } from './SceneInputPolicy';

describe('scene input priority', () => {
  it('captures wheel input only inside the management content viewport', () => {
    expect(capturesManagementWheel({ x: 1000, y: 400 })).toBe(true);
    expect(capturesManagementWheel({ x: 80, y: 400 })).toBe(true);
    expect(capturesManagementWheel({ x: 20, y: 400 })).toBe(false);
    expect(capturesManagementWheel({ x: 1000, y: 180 })).toBe(false);
    expect(capturesManagementWheel({ x: 1000, y: 700 })).toBe(false);
  });

  it('stops lower scenes only after the management viewport captures the wheel', () => {
    let stops = 0;
    const input = { stopPropagation: () => { stops += 1; } };

    expect(captureManagementWheel(input, { x: 1000, y: 400 })).toBe(true);
    expect(stops).toBe(1);
    expect(captureManagementWheel(input, { x: 20, y: 400 })).toBe(false);
    expect(stops).toBe(1);
  });

  it('captures research wheel input only inside its tree canvas', () => {
    let stops = 0;
    const input = { stopPropagation: () => { stops += 1; } };
    const bounds = { x: 52, y: 146, width: 866, height: 480 };

    expect(captureWheelInBounds(input, { x: 200, y: 300 }, bounds)).toBe(true);
    expect(stops).toBe(1);
    expect(captureWheelInBounds(input, { x: 1000, y: 300 }, bounds)).toBe(false);
    expect(captureWheelInBounds(input, { x: 200, y: 100 }, bounds)).toBe(false);
    expect(stops).toBe(1);
  });

  it('gives floor tiles priority over object selection during placement', () => {
    expect(enablesOfficeObjectSelection(false)).toBe(true);
    expect(enablesOfficeObjectSelection(true)).toBe(false);
  });

  it('commits placement on one pointerdown after hover reconstruction', () => {
    const handlers = new Map<string, () => void>();
    let hovers = 0;
    let placements = 0;
    bindPlacementTileInput({ on: (event, handler) => { handlers.set(event, handler); } }, () => { hovers += 1; }, () => { placements += 1; });
    handlers.get('pointerover')?.();
    handlers.get('pointerdown')?.();
    expect(hovers).toBe(1);
    expect(placements).toBe(1);
    expect(handlers.has('pointerup')).toBe(false);
  });

  it('toggles furniture placement o000 and o090 on non-repeated R presses only', () => {
    expect(nextFurniturePlacementOrientation('o000', { mode: 'place', itemKind: 'furniture', repeated: false })).toBe('o090');
    expect(nextFurniturePlacementOrientation('o090', { mode: 'place', itemKind: 'furniture', repeated: false })).toBe('o000');
    expect(nextFurniturePlacementOrientation('o000', { mode: 'place', itemKind: 'furniture', repeated: true })).toBe('o000');
    expect(nextFurniturePlacementOrientation('o000', { mode: 'move', itemKind: 'furniture', repeated: false })).toBe('o000');
    expect(nextFurniturePlacementOrientation('o000', { mode: 'place', itemKind: 'server-rack', repeated: false })).toBe('o000');
  });
});
