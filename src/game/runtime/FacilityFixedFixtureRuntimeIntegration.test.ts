import { describe, expect, it } from 'vitest';
import { INITIAL_GAME_CONTENT } from '../content/InitialGameContent';
import { createCashState } from '../domain/Cash';
import { createInitialGameState } from '../domain/GameState';
import { createOfficeGameRuntime } from './OfficeGameRuntime';

describe('facility fixed-fixture runtime integration', () => {
  it('materializes and protects the initial data-center and ocean fixtures through runtime commands', () => {
    const startingCash = 100_000;
    const runtime = createOfficeGameRuntime({
      initialState: { ...createInitialGameState(), cash: createCashState(startingCash) },
      random: () => 0,
    });
    const contractedFacilities = [
      { definitionId: 'data-center', facilityId: 'data-center-owned', expectedFixtureCount: 6 },
      { definitionId: 'ocean-facility', facilityId: 'ocean-facility-owned', expectedFixtureCount: 4 },
    ] as const;

    for (const facility of contractedFacilities) {
      expect(runtime.dispatch({
        type: 'facility/contract',
        facilityDefinitionId: facility.definitionId,
        facilityId: facility.facilityId,
      })).toEqual({ accepted: true });
    }

    for (const facility of contractedFacilities) {
      const definition = INITIAL_GAME_CONTENT.facilityCatalog.facilitiesById[facility.definitionId]!;
      const expectedFixtures = definition.fixedFixtures!;
      const display = runtime.getDisplayModel().facilities.find((candidate) => candidate.id === facility.facilityId)!;

      expect(expectedFixtures).toHaveLength(facility.expectedFixtureCount);
      expect(display.placedItems).toHaveLength(facility.expectedFixtureCount);
      expect(display.placedItems).toEqual(expectedFixtures.map((fixture) => expect.objectContaining({
        ...fixture,
        placementPolicy: 'fixed',
        canMove: false,
        canRemove: false,
        canSell: false,
      })));

      const fixture = expectedFixtures[0]!;
      expect(runtime.dispatch({
        type: 'facility/purchase-and-place-item',
        definitionId: 'coffee-machine',
        itemId: `blocked-coffee-${facility.definitionId}`,
        facilityId: facility.facilityId,
        origin: fixture.origin,
      })).toEqual({ accepted: false, reason: 'invalid-placement' });
      expect(runtime.dispatch({
        type: 'facility/move-item',
        facilityId: facility.facilityId,
        itemId: fixture.itemId,
        origin: { x: fixture.origin.x + 1, y: fixture.origin.y + 1 },
      })).toEqual({ accepted: false, reason: 'fixed-item-cannot-be-moved' });
      expect(runtime.dispatch({
        type: 'facility/remove-item',
        facilityId: facility.facilityId,
        itemId: fixture.itemId,
      })).toEqual({ accepted: false, reason: 'fixed-item-cannot-be-removed' });
      expect(runtime.dispatch({
        type: 'facility/sell-placed-item',
        itemId: fixture.itemId,
      })).toEqual(expect.objectContaining({ accepted: false }));
    }

    for (const facility of contractedFacilities) {
      expect(runtime.getDisplayModel().facilities
        .find((candidate) => candidate.id === facility.facilityId)?.placedItems)
        .toHaveLength(facility.expectedFixtureCount);
    }
  });
});
