import { MANAGEMENT_VIEWPORT_BOTTOM, MANAGEMENT_VIEWPORT_TOP } from './ManagementLayout';

const MANAGEMENT_VIEWPORT_LEFT = 930;

export function capturesManagementWheel(pointer: { readonly x: number; readonly y: number }): boolean {
  return pointer.x >= MANAGEMENT_VIEWPORT_LEFT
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

export function enablesOfficeObjectSelection(placementActive: boolean): boolean {
  return !placementActive;
}
