import { describe, expect, it } from 'vitest';
import {
  createBridgeBayProjectionPolicy,
  type BridgeBayProjectionCapabilities,
} from './BridgeBayProjectionPolicy';

const completeCapabilities: BridgeBayProjectionCapabilities = {
  furnitureLayersAvailable: true,
  externalActorLayerAvailable: true,
  staticWorkStateAvailable: true,
  runtimeBodyIncludesCharacter: false,
};

describe('Bridge Bay projection policy', () => {
  it('projects an empty seat as furniture only without a character', () => {
    const projection = createBridgeBayProjectionPolicy({
      seat: { itemId: 'seat-1' },
      researchers: [researcher('unassigned', null), researcher('other-seat', 'seat-2')],
      capabilities: completeCapabilities,
    });

    expect(projection).toEqual({
      includeFurnitureLayers: true,
      externalActorLayers: [],
      suppressLegacyResearcherMarker: false,
      interactionAnimation: 'deferred',
    });
  });

  it('projects exactly one external actor for the researcher assigned to the seat', () => {
    const projection = createBridgeBayProjectionPolicy({
      seat: { itemId: 'seat-1' },
      researchers: [
        researcher('unassigned', null),
        researcher('assigned', 'seat-1'),
        researcher('other-seat', 'seat-2'),
      ],
      capabilities: completeCapabilities,
    });

    expect(projection).toEqual({
      includeFurnitureLayers: true,
      externalActorLayers: [{ researcherId: 'assigned', state: 'static-work' }],
      suppressLegacyResearcherMarker: true,
      interactionAnimation: 'deferred',
    });
  });

  it('defers actor state selection until a static work capability is actually available', () => {
    const projection = createBridgeBayProjectionPolicy({
      seat: { itemId: 'seat-1' },
      researchers: [researcher('assigned', 'seat-1')],
      capabilities: { ...completeCapabilities, staticWorkStateAvailable: false },
    });

    expect(projection.externalActorLayers).toEqual([{ researcherId: 'assigned', state: 'deferred' }]);
    expect(projection.interactionAnimation).toBe('deferred');
  });

  it('keeps the separate legacy actor when the accepted package has no runtime-supported character state', () => {
    const projection = createBridgeBayProjectionPolicy({
      seat: { itemId: 'seat-1' },
      researchers: [researcher('assigned', 'seat-1')],
      capabilities: { ...completeCapabilities, externalActorLayerAvailable: false, staticWorkStateAvailable: false },
    });

    expect(projection.externalActorLayers).toEqual([]);
    expect(projection.suppressLegacyResearcherMarker).toBe(false);
    expect(projection.interactionAnimation).toBe('deferred');
  });

  it('rejects a full composite or any runtime body with a baked character', () => {
    expect(() => createBridgeBayProjectionPolicy({
      seat: { itemId: 'seat-1' },
      researchers: [],
      capabilities: { ...completeCapabilities, runtimeBodyIncludesCharacter: true },
    })).toThrow(/baked character/i);
  });

  it('rejects invalid duplicate assignments instead of duplicating a character', () => {
    expect(() => createBridgeBayProjectionPolicy({
      seat: { itemId: 'seat-1' },
      researchers: [researcher('first', 'seat-1'), researcher('second', 'seat-1')],
      capabilities: completeCapabilities,
    })).toThrow(/more than one researcher/i);
  });
});

function researcher(id: string, seatItemId: string | null) {
  return {
    id,
    assignment: seatItemId === null ? null : { seatItemId },
  };
}
