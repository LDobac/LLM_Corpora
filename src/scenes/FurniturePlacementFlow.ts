import type {
  FurnitureOrientation,
  InventoryItemKind,
  TileCoordinate,
} from '../game/domain/Facilities';
import type { ManagementTab } from '../ui/OverlayUiPresentation';

export const FURNITURE_PLACEMENT_COMPLETED_EVENT = 'furniture-placement-completed';

export interface FurniturePlacementIdentity {
  readonly mode: 'purchase' | 'move';
  readonly itemId: string;
}

export interface FurniturePlacementCompletion extends FurniturePlacementIdentity {
  readonly itemKind: 'furniture' | 'server-rack';
  readonly definitionId: string;
  readonly facilityId: string;
}

export interface FurniturePlacementWorkspaceRestore {
  readonly completion: FurniturePlacementIdentity;
  readonly managementScroll: number;
}

export interface FurnitureMovePlacementStart {
  readonly mode: 'move';
  readonly itemId: string;
  readonly definitionId: string;
  readonly orientation: FurnitureOrientation;
  readonly candidateOrigin: TileCoordinate;
}

export function createFurniturePlacementHoverUpdate(
  placement: {
    readonly mode: 'purchase' | 'move';
    readonly candidateOrigin: TileCoordinate | null;
  },
  hoveredTile: TileCoordinate,
): {
  readonly candidateOrigin: TileCoordinate | null;
  readonly hoveredTile: TileCoordinate;
} | null {
  if (placement.mode === 'purchase' && placement.candidateOrigin !== null) return null;
  return {
    candidateOrigin: placement.mode === 'move' ? { ...hoveredTile } : null,
    hoveredTile: { ...hoveredTile },
  };
}

export function createFurnitureMovePlacementStart(input: {
  readonly itemId: string;
  readonly definitionId: string;
  readonly kind: InventoryItemKind;
  readonly canMove: boolean;
  readonly orientation: FurnitureOrientation;
  readonly origin: TileCoordinate;
}): FurnitureMovePlacementStart | null {
  if ((input.kind !== 'furniture' && input.kind !== 'server-rack') || !input.canMove) return null;
  return {
    mode: 'move',
    itemId: input.itemId,
    definitionId: input.definitionId,
    orientation: input.orientation,
    candidateOrigin: { ...input.origin },
  };
}

export function reconcileFurniturePlacementWithPlacedItems<
  TPlacement extends { readonly mode: 'purchase' | 'move'; readonly itemId: string },
>(placement: TPlacement | null, placedItemIds: readonly string[]): TPlacement | null {
  if (placement === null || placement.mode === 'purchase') return placement;
  return placedItemIds.includes(placement.itemId) ? placement : null;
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
  readonly definitionId: string;
  readonly facilityId: string;
}): FurniturePlacementCompletion | null {
  if (!input.accepted || (input.itemKind !== 'furniture' && input.itemKind !== 'server-rack')) return null;
  return {
    mode: input.mode,
    itemId: input.itemId,
    itemKind: input.itemKind,
    definitionId: input.definitionId,
    facilityId: input.facilityId,
  };
}

export function createFurniturePlacementWorkspaceRestore(input: {
  readonly workspaceOpen: boolean;
  readonly tab: ManagementTab;
  readonly managementScroll: number;
  readonly itemKind: InventoryItemKind | undefined;
  readonly mode: FurniturePlacementCompletion['mode'];
  readonly itemId: string;
  readonly restoreOnCompletion?: boolean;
}): FurniturePlacementWorkspaceRestore | null {
  return input.restoreOnCompletion !== false
    && input.workspaceOpen
    && input.tab === 'facility'
    && input.itemKind === 'furniture'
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
