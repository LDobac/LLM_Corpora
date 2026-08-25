import { MANAGEMENT_VIEWPORT_BOTTOM, MANAGEMENT_VIEWPORT_TOP } from './ManagementLayout';
import { isRotatableEquipmentKind, type FurnitureOrientation, type InventoryItemKind } from '../game/domain/Facilities';

const MANAGEMENT_VIEWPORT_LEFT = 40;
const MANAGEMENT_VIEWPORT_RIGHT = 1240;

export const OFFICE_CAMERA_GESTURE_CONFIG = Object.freeze({
  dragStartDistance: 6,
});

export interface OfficeCameraGesture {
  readonly pointerId: number;
  readonly downTime: number;
  readonly startX: number;
  readonly startY: number;
  readonly lastX: number;
  readonly lastY: number;
  readonly dragged: boolean;
}

export function beginOfficeCameraGesture(pointer: {
  readonly id: number;
  readonly downTime: number;
  readonly x: number;
  readonly y: number;
}): OfficeCameraGesture {
  return {
    pointerId: pointer.id,
    downTime: pointer.downTime,
    startX: pointer.x,
    startY: pointer.y,
    lastX: pointer.x,
    lastY: pointer.y,
    dragged: false,
  };
}

export function canClaimOfficePointer(
  activeGesture: OfficeCameraGesture | null,
  pointer: { readonly id: number; readonly downTime: number },
): boolean {
  return activeGesture === null
    || (activeGesture.pointerId === pointer.id && pointer.downTime > activeGesture.downTime);
}

export function moveOfficeCameraGesture(
  gesture: OfficeCameraGesture,
  pointer: {
    readonly id: number;
    readonly downTime: number;
    readonly x: number;
    readonly y: number;
    readonly primaryDown: boolean;
  },
): { readonly gesture: OfficeCameraGesture | null; readonly panDelta: { readonly x: number; readonly y: number } | null } {
  if (pointer.id !== gesture.pointerId || !pointer.primaryDown) return { gesture, panDelta: null };
  if (pointer.downTime !== gesture.downTime) return { gesture: null, panDelta: null };
  const distanceFromStart = Math.hypot(pointer.x - gesture.startX, pointer.y - gesture.startY);
  if (!gesture.dragged && distanceFromStart < OFFICE_CAMERA_GESTURE_CONFIG.dragStartDistance) {
    return { gesture, panDelta: null };
  }
  return {
    gesture: {
      ...gesture,
      lastX: pointer.x,
      lastY: pointer.y,
      dragged: true,
    },
    panDelta: {
      x: pointer.x - gesture.lastX,
      y: pointer.y - gesture.lastY,
    },
  };
}

export function isOfficeWorldClick(
  gesture: OfficeCameraGesture | null,
  pointer: {
    readonly id: number;
    readonly downTime: number;
    readonly button: number;
    readonly wasCanceled: boolean;
  },
): boolean {
  return gesture !== null
    && pointer.button === 0
    && !pointer.wasCanceled
    && gesture.pointerId === pointer.id
    && gesture.downTime === pointer.downTime
    && !gesture.dragged;
}

export interface OfficePendingPlacement<TOrigin> {
  readonly pointerId: number;
  readonly downTime: number;
  readonly origin: TOrigin;
}

export function completeOfficePointerGesture<TOrigin>(input: {
  readonly gesture: OfficeCameraGesture | null;
  readonly pendingPlacement: OfficePendingPlacement<TOrigin> | null;
  readonly pointer: { readonly id: number; readonly downTime: number };
  readonly allowWorldAction: boolean;
}): {
  readonly gesture: OfficeCameraGesture | null;
  readonly pendingPlacement: OfficePendingPlacement<TOrigin> | null;
  readonly placementOrigin: TOrigin | null;
} {
  if (input.gesture?.pointerId !== input.pointer.id) {
    const releasedPending = input.pendingPlacement?.pointerId === input.pointer.id
      && input.pendingPlacement.downTime === input.pointer.downTime;
    return {
      gesture: input.gesture,
      pendingPlacement: releasedPending ? null : input.pendingPlacement,
      placementOrigin: null,
    };
  }
  if (input.pointer.downTime < input.gesture.downTime) {
    return {
      gesture: input.gesture,
      pendingPlacement: input.pendingPlacement,
      placementOrigin: null,
    };
  }
  if (input.gesture.downTime !== input.pointer.downTime) {
    return {
      gesture: null,
      pendingPlacement: input.pendingPlacement?.pointerId === input.pointer.id
        && input.pendingPlacement.downTime <= input.pointer.downTime
        ? null
        : input.pendingPlacement,
      placementOrigin: null,
    };
  }
  const pendingPlacement = input.pendingPlacement?.pointerId === input.pointer.id
    && input.pendingPlacement.downTime === input.pointer.downTime
    ? input.pendingPlacement
    : null;
  return {
    gesture: null,
    pendingPlacement: input.pendingPlacement?.pointerId === input.pointer.id
      && input.pendingPlacement.downTime <= input.pointer.downTime
      ? null
      : input.pendingPlacement,
    placementOrigin: input.allowWorldAction && pendingPlacement !== null && !input.gesture.dragged
      ? pendingPlacement.origin
      : null,
  };
}

export function capturesManagementWheel(pointer: { readonly x: number; readonly y: number }): boolean {
  return pointer.x >= MANAGEMENT_VIEWPORT_LEFT
    && pointer.x <= MANAGEMENT_VIEWPORT_RIGHT
    && pointer.y >= MANAGEMENT_VIEWPORT_TOP
    && pointer.y <= MANAGEMENT_VIEWPORT_BOTTOM;
}

export function captureManagementWheel(
  input: { stopPropagation(): unknown },
  pointer: { readonly x: number; readonly y: number },
): boolean {
  if (!capturesManagementWheel(pointer)) return false;
  input.stopPropagation();
  return true;
}

export function captureWheelInBounds(
  input: { stopPropagation(): unknown },
  pointer: { readonly x: number; readonly y: number },
  bounds: { readonly x: number; readonly y: number; readonly width: number; readonly height: number },
): boolean {
  const inside = pointer.x >= bounds.x
    && pointer.x <= bounds.x + bounds.width
    && pointer.y >= bounds.y
    && pointer.y <= bounds.y + bounds.height;
  if (!inside) return false;
  input.stopPropagation();
  return true;
}

export interface OfficeWorldInputPolicy {
  readonly objectSelectionEnabled: boolean;
  readonly seatedCharacterHoverEnabled: boolean;
  readonly placementSurfaceEnabled: boolean;
}

const OFFICE_WORLD_INPUT_POLICY = Object.freeze({
  browse: Object.freeze<OfficeWorldInputPolicy>({
    objectSelectionEnabled: true,
    seatedCharacterHoverEnabled: true,
    placementSurfaceEnabled: false,
  }),
  placement: Object.freeze<OfficeWorldInputPolicy>({
    objectSelectionEnabled: false,
    seatedCharacterHoverEnabled: false,
    placementSurfaceEnabled: true,
  }),
});

export function createOfficeWorldInputPolicy(placementActive: boolean): OfficeWorldInputPolicy {
  return placementActive ? OFFICE_WORLD_INPUT_POLICY.placement : OFFICE_WORLD_INPUT_POLICY.browse;
}

export function enablesOfficeObjectSelection(placementActive: boolean): boolean {
  return createOfficeWorldInputPolicy(placementActive).objectSelectionEnabled;
}

export function bindOfficeObjectInput<TPointer extends {
  readonly id: number;
  readonly downTime: number;
  readonly button: number;
  readonly wasCanceled: boolean;
}>(
  target: { on(event: string, handler: (pointer: TPointer) => void): unknown },
  onPrimaryRelease: (pointer: TPointer) => void,
  onContextClick: (pointer: TPointer) => void,
): void {
  let secondaryPress: { readonly pointerId: number; readonly downTime: number } | null = null;
  target.on('pointerdown', (pointer) => {
    if (pointer.button !== 2) return;
    secondaryPress = { pointerId: pointer.id, downTime: pointer.downTime };
  });
  target.on('pointerup', (pointer) => {
    if (pointer.button === 0) {
      onPrimaryRelease(pointer);
      return;
    }
    if (pointer.button !== 2) return;
    const matches = secondaryPress?.pointerId === pointer.id
      && secondaryPress.downTime === pointer.downTime
      && !pointer.wasCanceled;
    secondaryPress = null;
    if (matches) onContextClick(pointer);
  });
}

export function nextFurniturePlacementOrientation(
  current: FurnitureOrientation,
  input: {
    readonly mode: 'purchase' | 'move';
    readonly itemKind: InventoryItemKind;
    readonly repeated: boolean;
  },
): FurnitureOrientation {
  if (!isRotatableEquipmentKind(input.itemKind) || input.repeated) return current;
  return current === 'o000' ? 'o090' : 'o000';
}

export function bindPlacementTileInput(
  target: { on(event: string, handler: (pointer: { readonly id: number; readonly downTime: number; readonly button: number }) => void): unknown },
  onHover: () => void,
  onPlaceCandidate: (pointer: { readonly id: number; readonly downTime: number; readonly button: number }) => void,
): void {
  target.on('pointerover', () => onHover());
  target.on('pointerdown', (pointer) => {
    if (pointer.button === 0) onPlaceCandidate(pointer);
  });
}
