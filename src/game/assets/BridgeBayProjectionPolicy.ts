import type { PlacedInventoryItemState } from '../domain/Facilities';
import type { ResearcherState } from '../domain/Workforce';

export interface BridgeBayProjectionCapabilities {
  readonly furnitureLayersAvailable: boolean;
  readonly externalActorLayerAvailable: boolean;
  readonly staticWorkStateAvailable: boolean;
  readonly runtimeBodyIncludesCharacter: boolean;
}

export interface BridgeBayProjectionPolicyInput {
  readonly seat: Pick<PlacedInventoryItemState, 'itemId'>;
  readonly researchers: readonly Pick<ResearcherState, 'id' | 'assignment'>[];
  readonly capabilities: BridgeBayProjectionCapabilities;
}

export interface BridgeBayProjectionPolicy {
  readonly includeFurnitureLayers: true;
  readonly externalActorLayers: readonly {
    readonly researcherId: string;
    readonly state: 'static-work' | 'deferred';
  }[];
  readonly suppressLegacyResearcherMarker: boolean;
  readonly interactionAnimation: 'deferred';
}

export function createBridgeBayProjectionPolicy(input: BridgeBayProjectionPolicyInput): BridgeBayProjectionPolicy {
  if (input.capabilities.runtimeBodyIncludesCharacter) {
    throw new Error('A runtime body with a baked character cannot be used for seat projection.');
  }
  if (!input.capabilities.furnitureLayersAvailable) {
    throw new Error('Seat projection requires furniture layers.');
  }

  const assignedResearchers = input.researchers.filter(
    (researcher) => researcher.assignment?.seatItemId === input.seat.itemId,
  );
  if (assignedResearchers.length > 1) {
    throw new Error('A seat cannot project more than one researcher.');
  }

  const assignedResearcher = assignedResearchers[0];
  if (assignedResearcher === undefined) {
    return {
      includeFurnitureLayers: true,
      externalActorLayers: [],
      suppressLegacyResearcherMarker: false,
      interactionAnimation: 'deferred',
    };
  }
  if (!input.capabilities.externalActorLayerAvailable) {
    return {
      includeFurnitureLayers: true,
      externalActorLayers: [],
      suppressLegacyResearcherMarker: false,
      interactionAnimation: 'deferred',
    };
  }

  return {
    includeFurnitureLayers: true,
    externalActorLayers: [{
      researcherId: assignedResearcher.id,
      state: input.capabilities.staticWorkStateAvailable ? 'static-work' : 'deferred',
    }],
    suppressLegacyResearcherMarker: true,
    interactionAnimation: 'deferred',
  };
}
