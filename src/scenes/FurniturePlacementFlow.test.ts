import { describe, expect, it } from 'vitest';
import {
  createFurniturePlacementCompletion,
  createFurniturePlacementItemId,
  createFurniturePlacementWorkspaceRestore,
  getFurniturePlacementCompletionTransition,
} from './FurniturePlacementFlow';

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

  it('reports completion only after a furniture placement command succeeds', () => {
    expect(createFurniturePlacementCompletion({
      accepted: true,
      itemKind: 'furniture',
      mode: 'purchase',
      itemId: 'seat-1',
    })).toEqual({ mode: 'purchase', itemId: 'seat-1' });
    expect(createFurniturePlacementCompletion({
      accepted: true,
      itemKind: 'furniture',
      mode: 'move',
      itemId: 'sofa-1',
    })).toEqual({ mode: 'move', itemId: 'sofa-1' });
    expect(createFurniturePlacementCompletion({
      accepted: false,
      itemKind: 'furniture',
      mode: 'purchase',
      itemId: 'seat-1',
    })).toBeNull();
    expect(createFurniturePlacementCompletion({
      accepted: true,
      itemKind: 'server-rack',
      mode: 'purchase',
      itemId: 'rack-1',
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
      completion: { mode: 'purchase', itemId: 'seat-1' },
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
      completion: { mode: 'move', itemId: 'seat-1' },
    })).toBeNull();
  });
});
