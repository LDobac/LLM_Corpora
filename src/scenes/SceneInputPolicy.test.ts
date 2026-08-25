import { describe, expect, it } from 'vitest';
import {
  beginOfficeCameraGesture,
  bindOfficeObjectInput,
  bindPlacementTileInput,
  captureManagementWheel,
  captureWheelInBounds,
  capturesManagementWheel,
  canClaimOfficePointer,
  completeOfficePointerGesture,
  createOfficeWorldInputPolicy,
  enablesOfficeObjectSelection,
  isOfficeWorldClick,
  moveOfficeCameraGesture,
  nextFurniturePlacementOrientation,
} from './SceneInputPolicy';

describe('scene input priority', () => {
  it('routes one matching secondary-button press to furniture rearrangement without triggering primary selection', () => {
    type Pointer = { readonly id: number; readonly downTime: number; readonly button: number; readonly wasCanceled: boolean };
    const handlers = new Map<string, (pointer: Pointer) => void>();
    const primary: Pointer[] = [];
    const rearrangement: Pointer[] = [];
    bindOfficeObjectInput(
      { on: (event, handler) => { handlers.set(event, handler); } },
      (pointer) => primary.push(pointer),
      (pointer) => rearrangement.push(pointer),
    );

    const secondary = { id: 0, downTime: 100, button: 2, wasCanceled: false } as const;
    handlers.get('pointerdown')?.(secondary);
    handlers.get('pointerup')?.(secondary);
    handlers.get('pointerup')?.(secondary);

    expect(rearrangement).toEqual([secondary]);
    expect(primary).toEqual([]);
  });

  it('rejects canceled or mismatched secondary releases while preserving primary release routing', () => {
    type Pointer = { readonly id: number; readonly downTime: number; readonly button: number; readonly wasCanceled: boolean };
    const handlers = new Map<string, (pointer: Pointer) => void>();
    const primary: Pointer[] = [];
    const rearrangement: Pointer[] = [];
    bindOfficeObjectInput(
      { on: (event, handler) => { handlers.set(event, handler); } },
      (pointer) => primary.push(pointer),
      (pointer) => rearrangement.push(pointer),
    );

    handlers.get('pointerdown')?.({ id: 1, downTime: 200, button: 2, wasCanceled: false });
    handlers.get('pointerup')?.({ id: 1, downTime: 201, button: 2, wasCanceled: false });
    handlers.get('pointerdown')?.({ id: 1, downTime: 202, button: 2, wasCanceled: false });
    handlers.get('pointerup')?.({ id: 1, downTime: 202, button: 2, wasCanceled: true });
    const left = { id: 1, downTime: 203, button: 0, wasCanceled: false } as const;
    handlers.get('pointerup')?.(left);

    expect(rearrangement).toEqual([]);
    expect(primary).toEqual([left]);
  });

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

  it('isolates placement input from placed objects and seated-character hover', () => {
    expect(createOfficeWorldInputPolicy(false)).toEqual({
      objectSelectionEnabled: true,
      seatedCharacterHoverEnabled: true,
      placementSurfaceEnabled: false,
    });
    expect(createOfficeWorldInputPolicy(true)).toEqual({
      objectSelectionEnabled: false,
      seatedCharacterHoverEnabled: false,
      placementSurfaceEnabled: true,
    });
  });

  it('queues placement on pointerdown after hover reconstruction', () => {
    const handlers = new Map<string, (pointer: { readonly id: number; readonly downTime: number; readonly button: number }) => void>();
    let hovers = 0;
    let placementPointerId: number | null = null;
    bindPlacementTileInput({ on: (event, handler) => { handlers.set(event, handler); } }, () => { hovers += 1; }, (pointer) => { placementPointerId = pointer.id; });
    handlers.get('pointerover')?.({ id: 5, downTime: 90, button: 0 });
    handlers.get('pointerdown')?.({ id: 5, downTime: 90, button: 0 });
    handlers.get('pointerdown')?.({ id: 6, downTime: 91, button: 2 });
    expect(hovers).toBe(1);
    expect(placementPointerId).toBe(5);
    expect(handlers.has('pointerup')).toBe(false);
  });

  it('keeps a short left-pointer gesture available for world selection or placement', () => {
    const pointer = { id: 3, downTime: 10, button: 0, wasCanceled: false };
    const gesture = beginOfficeCameraGesture({ ...pointer, x: 100, y: 200 });
    const moved = moveOfficeCameraGesture(gesture, { ...pointer, x: 104, y: 203, primaryDown: true });

    expect(moved.panDelta).toBeNull();
    expect(moved.gesture?.dragged).toBe(false);
    expect(isOfficeWorldClick(moved.gesture, pointer)).toBe(true);
    expect(isOfficeWorldClick(moved.gesture, { ...pointer, button: 2 })).toBe(false);
    expect(isOfficeWorldClick(moved.gesture, { ...pointer, wasCanceled: true })).toBe(false);
  });

  it('turns left-pointer movement past the threshold into camera panning and suppresses the click', () => {
    const pointer = { id: 7, downTime: 20, button: 0, wasCanceled: false };
    const gesture = beginOfficeCameraGesture({ ...pointer, x: 100, y: 200 });
    const started = moveOfficeCameraGesture(gesture, { ...pointer, x: 106, y: 204, primaryDown: true });
    expect(started.gesture).not.toBeNull();
    const continued = moveOfficeCameraGesture(started.gesture!, { ...pointer, x: 111, y: 201, primaryDown: true });

    expect(started.panDelta).toEqual({ x: 6, y: 4 });
    expect(continued.panDelta).toEqual({ x: 5, y: -3 });
    expect(continued.gesture?.dragged).toBe(true);
    expect(isOfficeWorldClick(continued.gesture, pointer)).toBe(false);
  });

  it('ignores movement from another pointer while a camera gesture is active', () => {
    const gesture = beginOfficeCameraGesture({ id: 2, downTime: 30, x: 10, y: 20 });

    expect(moveOfficeCameraGesture(gesture, { id: 9, downTime: 40, x: 40, y: 50, primaryDown: true }))
      .toEqual({ gesture, panDelta: null });
    expect(isOfficeWorldClick(gesture, { id: 9, downTime: 40, button: 0, wasCanceled: false })).toBe(false);
  });

  it('rejects a later canvas press that reuses a stale mouse pointer id', () => {
    const officePress = { id: 0, downTime: 100, x: 100, y: 200 };
    const laterCanvasPress = {
      id: 0,
      downTime: 200,
      x: 120,
      y: 210,
      primaryDown: true,
    };

    const staleGesture = beginOfficeCameraGesture(officePress);

    expect(moveOfficeCameraGesture(staleGesture, laterCanvasPress))
      .toEqual({ gesture: null, panDelta: null });
    expect(completeOfficePointerGesture({
      gesture: staleGesture,
      pendingPlacement: { pointerId: 0, downTime: 100, origin: { x: 3, y: 5 } },
      pointer: laterCanvasPress,
      allowWorldAction: true,
    })).toEqual({ gesture: null, pendingPlacement: null, placementOrigin: null });
  });

  it('keeps the first active touch as the Office gesture owner', () => {
    const firstPointer = { id: 1, downTime: 100 };
    const firstGesture = beginOfficeCameraGesture({ ...firstPointer, x: 10, y: 20 });

    expect(canClaimOfficePointer(null, firstPointer)).toBe(true);
    expect(canClaimOfficePointer(firstGesture, firstPointer)).toBe(false);
    expect(canClaimOfficePointer(firstGesture, { id: 2, downTime: 110 })).toBe(false);
    expect(canClaimOfficePointer(firstGesture, { id: 1, downTime: 120 })).toBe(true);
  });

  it('completes a short world gesture with its queued placement origin', () => {
    const pointer = { id: 4, downTime: 50 };
    const gesture = beginOfficeCameraGesture({ ...pointer, x: 100, y: 200 });

    expect(completeOfficePointerGesture({
      gesture,
      pendingPlacement: { pointerId: 4, downTime: 50, origin: { x: 3, y: 5 } },
      pointer,
      allowWorldAction: true,
    })).toEqual({
      gesture: null,
      pendingPlacement: null,
      placementOrigin: { x: 3, y: 5 },
    });
  });

  it('clears a gesture released over UI without completing its queued world action', () => {
    const pointer = { id: 4, downTime: 60 };
    const gesture = beginOfficeCameraGesture({ ...pointer, x: 100, y: 200 });

    expect(completeOfficePointerGesture({
      gesture,
      pendingPlacement: { pointerId: 4, downTime: 60, origin: { x: 3, y: 5 } },
      pointer,
      allowWorldAction: false,
    })).toEqual({
      gesture: null,
      pendingPlacement: null,
      placementOrigin: null,
    });
  });

  it('preserves another pointer gesture and suppresses placement after a drag', () => {
    const pointer = { id: 8, downTime: 70 };
    const gesture = beginOfficeCameraGesture({ ...pointer, x: 20, y: 30 });
    const dragged = moveOfficeCameraGesture(gesture, { ...pointer, x: 40, y: 50, primaryDown: true }).gesture;
    const pendingPlacement = { pointerId: 8, downTime: 70, origin: { x: 1, y: 2 } };

    expect(completeOfficePointerGesture({
      gesture: dragged,
      pendingPlacement,
      pointer: { id: 2, downTime: 80 },
      allowWorldAction: true,
    })).toEqual({ gesture: dragged, pendingPlacement, placementOrigin: null });
    expect(completeOfficePointerGesture({
      gesture: dragged,
      pendingPlacement: { pointerId: 2, downTime: 80, origin: { x: 4, y: 5 } },
      pointer: { id: 2, downTime: 80 },
      allowWorldAction: true,
    })).toEqual({ gesture: dragged, pendingPlacement: null, placementOrigin: null });
    expect(completeOfficePointerGesture({
      gesture: dragged,
      pendingPlacement,
      pointer,
      allowWorldAction: true,
    })).toEqual({ gesture: null, pendingPlacement: null, placementOrigin: null });
  });

  it('does not let a queued older release cancel a newer press that reused the pointer id', () => {
    const newerPointer = { id: 0, downTime: 200 };
    const newerGesture = beginOfficeCameraGesture({ ...newerPointer, x: 120, y: 210 });
    const newerPlacement = { pointerId: 0, downTime: 200, origin: { x: 5, y: 6 } };

    expect(completeOfficePointerGesture({
      gesture: newerGesture,
      pendingPlacement: newerPlacement,
      pointer: { id: 0, downTime: 100 },
      allowWorldAction: false,
    })).toEqual({
      gesture: newerGesture,
      pendingPlacement: newerPlacement,
      placementOrigin: null,
    });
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
