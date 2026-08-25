import { describe, expect, it } from 'vitest';
import {
  createFurnitureMovePlacementStart,
  createFurniturePlacementHoverUpdate,
  createFurniturePlacementCompletion,
  createFurniturePlacementItemId,
  createFurniturePlacementWorkspaceRestore,
  getFurniturePlacementCompletionTransition,
  reconcileFurniturePlacementWithPlacedItems,
} from './FurniturePlacementFlow';

describe('right-click furniture movement flow', () => {
  it('starts movement at the furniture current origin and orientation', () => {
    const origin = { x: 3, y: 2 };

    expect(createFurnitureMovePlacementStart({
      itemId: 'sofa-1',
      definitionId: 'office-sofa',
      kind: 'furniture',
      canMove: true,
      orientation: 'o090',
      origin,
    })).toEqual({
      mode: 'move',
      itemId: 'sofa-1',
      definitionId: 'office-sofa',
      orientation: 'o090',
      candidateOrigin: { x: 3, y: 2 },
    });
  });

  it('starts movement for a player-managed server rack at its current transform', () => {
    expect(createFurnitureMovePlacementStart({
      itemId: 'rack-1',
      definitionId: 'basic-rack',
      kind: 'server-rack',
      canMove: true,
      orientation: 'o090',
      origin: { x: 4, y: 1 },
    })).toEqual({
      mode: 'move',
      itemId: 'rack-1',
      definitionId: 'basic-rack',
      orientation: 'o090',
      candidateOrigin: { x: 4, y: 1 },
    });
  });

  it('does not start movement for fixed furniture or fixed server racks', () => {
    const base = {
      itemId: 'fixture-1',
      definitionId: 'fixture',
      orientation: 'o000' as const,
      origin: { x: 0, y: 0 },
    };

    expect(createFurnitureMovePlacementStart({ ...base, kind: 'furniture', canMove: false })).toBeNull();
    expect(createFurnitureMovePlacementStart({ ...base, kind: 'server-rack', canMove: false })).toBeNull();
  });

  it('moves an active move candidate to every newly hovered tile', () => {
    expect(createFurniturePlacementHoverUpdate({
      mode: 'move',
      candidateOrigin: { x: 3, y: 2 },
    }, { x: 5, y: 4 })).toEqual({
      candidateOrigin: { x: 5, y: 4 },
      hoveredTile: { x: 5, y: 4 },
    });
  });

  it('keeps purchase hover live only until a candidate is selected', () => {
    expect(createFurniturePlacementHoverUpdate({
      mode: 'purchase',
      candidateOrigin: null,
    }, { x: 5, y: 4 })).toEqual({
      candidateOrigin: null,
      hoveredTile: { x: 5, y: 4 },
    });
    expect(createFurniturePlacementHoverUpdate({
      mode: 'purchase',
      candidateOrigin: { x: 3, y: 2 },
    }, { x: 5, y: 4 })).toBeNull();
  });

  it('clears a move selection after its source item is sold while preserving purchases and existing items', () => {
    const move = {
      mode: 'move' as const,
      itemId: 'sofa-1',
      definitionId: 'office-sofa',
      orientation: 'o000' as const,
      candidateOrigin: { x: 1, y: 1 },
    };
    const purchase = { ...move, mode: 'purchase' as const, itemId: 'sofa-2' };

    expect(reconcileFurniturePlacementWithPlacedItems(move, ['sofa-1'])).toBe(move);
    expect(reconcileFurniturePlacementWithPlacedItems(move, [])).toBeNull();
    expect(reconcileFurniturePlacementWithPlacedItems(purchase, [])).toBe(purchase);
  });
});

describe('furniture placement completion flow', () => {
  it('skips item ids already present in a loaded save', () => {
    expect(createFurniturePlacementItemId({
      definitionId: 'research-seat',
      startSequence: 1,
      usedItemIds: ['research-seat-1', 'research-seat-2', 'rack-1'],
    })).toEqual({
      itemId: 'research-seat-3',
      nextSequence: 4,
    });
  });

  it('reports the placed equipment identity after furniture or rack placement succeeds', () => {
    expect(createFurniturePlacementCompletion({
      accepted: true,
      itemKind: 'furniture',
      mode: 'purchase',
      itemId: 'seat-1',
      definitionId: 'research-seat',
      facilityId: 'home',
    })).toEqual({
      mode: 'purchase',
      itemKind: 'furniture',
      itemId: 'seat-1',
      definitionId: 'research-seat',
      facilityId: 'home',
    });
    expect(createFurniturePlacementCompletion({
      accepted: true,
      itemKind: 'furniture',
      mode: 'move',
      itemId: 'sofa-1',
      definitionId: 'office-sofa',
      facilityId: 'starter-office-1',
    })).toEqual({
      mode: 'move',
      itemKind: 'furniture',
      itemId: 'sofa-1',
      definitionId: 'office-sofa',
      facilityId: 'starter-office-1',
    });
    expect(createFurniturePlacementCompletion({
      accepted: true,
      itemKind: 'server-rack',
      mode: 'purchase',
      itemId: 'rack-1',
      definitionId: 'basic-rack',
      facilityId: 'home',
    })).toEqual({
      mode: 'purchase',
      itemKind: 'server-rack',
      itemId: 'rack-1',
      definitionId: 'basic-rack',
      facilityId: 'home',
    });
    expect(createFurniturePlacementCompletion({
      accepted: false,
      itemKind: 'furniture',
      mode: 'purchase',
      itemId: 'seat-1',
      definitionId: 'research-seat',
      facilityId: 'home',
    })).toBeNull();
    expect(createFurniturePlacementCompletion({
      accepted: true,
      itemKind: 'server',
      mode: 'purchase',
      itemId: 'server-1',
      definitionId: 'server-v1',
      facilityId: 'home',
    })).toBeNull();
  });

  it('restores the facility workspace from the placement-start snapshot', () => {
    const restore = createFurniturePlacementWorkspaceRestore({
      workspaceOpen: true,
      tab: 'facility',
      managementScroll: 288,
      itemKind: 'furniture',
      mode: 'purchase',
      itemId: 'seat-1',
    });

    expect(restore).toEqual({
      completion: { mode: 'purchase', itemId: 'seat-1' },
      managementScroll: 288,
    });
    expect(getFurniturePlacementCompletionTransition({
      restore,
      completion: {
        mode: 'purchase',
        itemKind: 'furniture',
        itemId: 'seat-1',
        definitionId: 'research-seat',
        facilityId: 'home',
      },
    })).toEqual({
      open: true,
      tab: 'facility',
      managementScroll: 288,
    });
  });

  it('does not restore another workspace, a rack placement, or a different placement', () => {
    expect(createFurniturePlacementWorkspaceRestore({
      workspaceOpen: true,
      tab: 'research',
      managementScroll: 144,
      itemKind: 'furniture',
      mode: 'purchase',
      itemId: 'seat-1',
    })).toBeNull();
    expect(createFurniturePlacementWorkspaceRestore({
      workspaceOpen: true,
      tab: 'facility',
      managementScroll: 144,
      itemKind: 'server-rack',
      mode: 'purchase',
      itemId: 'rack-1',
    })).toBeNull();
    expect(getFurniturePlacementCompletionTransition({
      restore: {
        completion: { mode: 'purchase', itemId: 'seat-1' },
        managementScroll: 288,
      },
      completion: {
        mode: 'move',
        itemKind: 'furniture',
        itemId: 'seat-1',
        definitionId: 'research-seat',
        facilityId: 'home',
      },
    })).toBeNull();
  });

  it('suppresses workspace restoration for the tutorial research-seat placement', () => {
    expect(createFurniturePlacementWorkspaceRestore({
      workspaceOpen: true,
      tab: 'facility',
      managementScroll: 288,
      itemKind: 'furniture',
      mode: 'purchase',
      itemId: 'seat-1',
      restoreOnCompletion: false,
    })).toBeNull();
  });
});
