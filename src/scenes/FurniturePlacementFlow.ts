import type { InventoryItemKind } from '../game/domain/Facilities';
import type { ManagementTab } from '../ui/OverlayUiPresentation';

export const FURNITURE_PLACEMENT_COMPLETED_EVENT = 'furniture-placement-completed';

export interface FurniturePlacementCompletion {
  readonly mode: 'purchase' | 'move';
  readonly itemId: string;
}

export interface FurniturePlacementWorkspaceRestore {
  readonly completion: FurniturePlacementCompletion;
  readonly managementScroll: number;
}

export function createFurniturePlacementItemId(input: {
  readonly definitionId: string;
  readonly startSequence: number;
  readonly usedItemIds: readonly string[];
}): { readonly itemId: string; readonly nextSequence: number } {
  const usedItemIds = new Set(input.usedItemIds);
  let nextSequence = Number.isSafeInteger(input.startSequence) && input.startSequence > 0
    ? input.startSequence
    : 1;
  let itemId = `${input.definitionId}-${nextSequence++}`;
  while (usedItemIds.has(itemId)) itemId = `${input.definitionId}-${nextSequence++}`;
  return { itemId, nextSequence };
}

export function createFurniturePlacementCompletion(input: {
  readonly accepted: boolean;
  readonly itemKind: InventoryItemKind | undefined;
  readonly mode: FurniturePlacementCompletion['mode'];
  readonly itemId: string;
}): FurniturePlacementCompletion | null {
  return input.accepted && input.itemKind === 'furniture'
    ? { mode: input.mode, itemId: input.itemId }
    : null;
}

export function createFurniturePlacementWorkspaceRestore(input: {
  readonly workspaceOpen: boolean;
  readonly tab: ManagementTab;
  readonly managementScroll: number;
  readonly itemKind: InventoryItemKind | undefined;
  readonly mode: FurniturePlacementCompletion['mode'];
  readonly itemId: string;
}): FurniturePlacementWorkspaceRestore | null {
  return input.workspaceOpen && input.tab === 'facility' && input.itemKind === 'furniture'
    ? {
        completion: { mode: input.mode, itemId: input.itemId },
        managementScroll: input.managementScroll,
      }
    : null;
}

export function getFurniturePlacementCompletionTransition(input: {
  readonly restore: FurniturePlacementWorkspaceRestore | null;
  readonly completion: FurniturePlacementCompletion;
}) {
  if (input.restore === null
    || input.restore.completion.mode !== input.completion.mode
    || input.restore.completion.itemId !== input.completion.itemId) return null;
  return {
    open: true,
    tab: 'facility',
    managementScroll: input.restore.managementScroll,
  } as const;
}
