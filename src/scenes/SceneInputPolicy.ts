import { MANAGEMENT_VIEWPORT_BOTTOM, MANAGEMENT_VIEWPORT_TOP } from './ManagementLayout';
import { isRotatableEquipmentKind, type FurnitureOrientation, type InventoryItemKind } from '../game/domain/Facilities';

const MANAGEMENT_VIEWPORT_LEFT = 40;
const MANAGEMENT_VIEWPORT_RIGHT = 1240;

export const OFFICE_CAMERA_GESTURE_CONFIG = Object.freeze({
  dragStartDistance: 6,
});

export interface OfficeCameraGesture {
  readonly pointerId: number;
  readonly startX: number;
  readonly startY: number;
  readonly lastX: number;
  readonly lastY: number;
  readonly dragged: boolean;
}

export function beginOfficeCameraGesture(pointer: {
  readonly id: number;
  readonly x: number;
  readonly y: number;
}): OfficeCameraGesture {
  return {
    pointerId: pointer.id,
    startX: pointer.x,
    startY: pointer.y,
    lastX: pointer.x,
    lastY: pointer.y,
    dragged: false,
  };
}

export function moveOfficeCameraGesture(
  gesture: OfficeCameraGesture,
  pointer: {
    readonly id: number;
    readonly x: number;
    readonly y: number;
    readonly primaryDown: boolean;
  },
): { readonly gesture: OfficeCameraGesture; readonly panDelta: { readonly x: number; readonly y: number } | null } {
  if (pointer.id !== gesture.pointerId || !pointer.primaryDown) return { gesture, panDelta: null };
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

export function isOfficeWorldClick(gesture: OfficeCameraGesture | null, pointerId: number): boolean {
  return gesture !== null && gesture.pointerId === pointerId && !gesture.dragged;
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

export function enablesOfficeObjectSelection(placementActive: boolean): boolean {
  return !placementActive;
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
  target: { on(event: string, handler: (pointer: { readonly id: number }) => void): unknown },
  onHover: () => void,
  onPlaceCandidate: (pointer: { readonly id: number }) => void,
): void {
  target.on('pointerover', () => onHover());
  target.on('pointerdown', onPlaceCandidate);
}
