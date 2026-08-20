import { describe, expect, it } from 'vitest';
import {
  beginOfficeCameraGesture,
  bindPlacementTileInput,
  captureManagementWheel,
  captureWheelInBounds,
  capturesManagementWheel,
  enablesOfficeObjectSelection,
  isOfficeWorldClick,
  moveOfficeCameraGesture,
  nextFurniturePlacementOrientation,
} from './SceneInputPolicy';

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

  it('queues placement on pointerdown after hover reconstruction', () => {
    const handlers = new Map<string, (pointer: { readonly id: number }) => void>();
    let hovers = 0;
    let placementPointerId: number | null = null;
    bindPlacementTileInput({ on: (event, handler) => { handlers.set(event, handler); } }, () => { hovers += 1; }, (pointer) => { placementPointerId = pointer.id; });
    handlers.get('pointerover')?.({ id: 5 });
    handlers.get('pointerdown')?.({ id: 5 });
    expect(hovers).toBe(1);
    expect(placementPointerId).toBe(5);
    expect(handlers.has('pointerup')).toBe(false);
  });

  it('keeps a short left-pointer gesture available for world selection or placement', () => {
    const gesture = beginOfficeCameraGesture({ id: 3, x: 100, y: 200 });
    const moved = moveOfficeCameraGesture(gesture, { id: 3, x: 104, y: 203, primaryDown: true });

    expect(moved.panDelta).toBeNull();
    expect(moved.gesture.dragged).toBe(false);
    expect(isOfficeWorldClick(moved.gesture, 3)).toBe(true);
  });

  it('turns left-pointer movement past the threshold into camera panning and suppresses the click', () => {
    const gesture = beginOfficeCameraGesture({ id: 7, x: 100, y: 200 });
    const started = moveOfficeCameraGesture(gesture, { id: 7, x: 106, y: 204, primaryDown: true });
    const continued = moveOfficeCameraGesture(started.gesture, { id: 7, x: 111, y: 201, primaryDown: true });

    expect(started.panDelta).toEqual({ x: 6, y: 4 });
    expect(continued.panDelta).toEqual({ x: 5, y: -3 });
    expect(continued.gesture.dragged).toBe(true);
    expect(isOfficeWorldClick(continued.gesture, 7)).toBe(false);
  });

  it('ignores movement from another pointer while a camera gesture is active', () => {
    const gesture = beginOfficeCameraGesture({ id: 2, x: 10, y: 20 });

    expect(moveOfficeCameraGesture(gesture, { id: 9, x: 40, y: 50, primaryDown: true }))
      .toEqual({ gesture, panDelta: null });
    expect(isOfficeWorldClick(gesture, 9)).toBe(false);
  });

  it('toggles furniture and server-rack placement o000 and o090 on non-repeated R presses only', () => {
    expect(nextFurniturePlacementOrientation('o000', { mode: 'purchase', itemKind: 'furniture', repeated: false })).toBe('o090');
    expect(nextFurniturePlacementOrientation('o090', { mode: 'purchase', itemKind: 'furniture', repeated: false })).toBe('o000');
    expect(nextFurniturePlacementOrientation('o000', { mode: 'purchase', itemKind: 'furniture', repeated: true })).toBe('o000');
    expect(nextFurniturePlacementOrientation('o000', { mode: 'move', itemKind: 'furniture', repeated: false })).toBe('o090');
    expect(nextFurniturePlacementOrientation('o000', { mode: 'purchase', itemKind: 'server-rack', repeated: false })).toBe('o090');
    expect(nextFurniturePlacementOrientation('o090', { mode: 'move', itemKind: 'server-rack', repeated: false })).toBe('o000');
  });
});
