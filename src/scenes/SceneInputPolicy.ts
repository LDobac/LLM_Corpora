import { MANAGEMENT_VIEWPORT_BOTTOM, MANAGEMENT_VIEWPORT_TOP } from './ManagementLayout';
import type { FurnitureOrientation, InventoryItemKind } from '../game/domain/Facilities';

const MANAGEMENT_VIEWPORT_LEFT = 40;
const MANAGEMENT_VIEWPORT_RIGHT = 1240;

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
    readonly mode: 'place' | 'move';
    readonly itemKind: InventoryItemKind;
    readonly repeated: boolean;
  },
): FurnitureOrientation {
  if (input.mode !== 'place' || input.itemKind !== 'furniture' || input.repeated) return current;
  return current === 'o000' ? 'o090' : 'o000';
}

export function bindPlacementTileInput(
  target: { on(event: string, handler: () => void): unknown },
  onHover: () => void,
  onPlace: () => void,
): void {
  target.on('pointerover', onHover);
  target.on('pointerdown', onPlace);
}
