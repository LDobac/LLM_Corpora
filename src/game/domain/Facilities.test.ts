import { describe, expect, it } from 'vitest';
import { CashChangeReason, createCashState } from './Cash';
import { createCostCatalog } from './CostCatalog';
import {
  contractFacility,
  createFacilityCatalog,
  createFacilityManagementState,
  getPlaceableInventoryItemDefinition,
  getValidFacilityPlacementOrigins,
  getValidFacilityPlacementOriginsForDefinition,
  getMinimumEuclideanTileDistanceSquared,
  getOrientedFootprint,
  isWithinEuclideanTileRange,
  movePlacedInventoryItem,
  purchaseAndPlaceEquipment,
  removePlacedInventoryItem,
  placeInventoryItem,
  purchaseInventoryItem,
  sellInventoryItem,
  sellPlacedEquipment,
  type FacilityManagementState,
} from './Facilities';
import { createServerOperationsState } from './ServerOperations';
import { createInitialGameState } from './GameState';
import * as facilityDomain from './Facilities';

const DATE = { year: 2026, month: 1, day: 3, weekday: 'saturday' } as const;
const costs = createCostCatalog([
  { contentId: 'facility/office', amount: 500 },
  { contentId: 'equipment/server-rack', amount: 400 },
  { contentId: 'equipment/research-seat', amount: 200 },
]);
const catalog = createFacilityCatalog({
  facilities: [
    {
      id: 'home',
      visualKey: 'home',
      monthlyRent: 0,
      floorTiles: [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 0, y: 1 },
      ],
    },
    {
      id: 'office',
      visualKey: 'office',
      contractCostContentId: 'facility/office',
      monthlyRent: 100,
      floorTiles: [{ x: 0, y: 0 }],
    },
  ],
  inventoryItems: [
    {
      id: 'server-rack',
      kind: 'server-rack',
      visualKey: 'server-rack',
      purchaseCostContentId: 'equipment/server-rack',
      resaleValue: 200,
      footprint: { width: 1, height: 1 },
    },
    {
      id: 'wide-rack',
      kind: 'server-rack',
      visualKey: 'wide-rack',
      purchaseCostContentId: 'equipment/server-rack',
      resaleValue: 200,
      footprint: { width: 2, height: 1 },
    },
    {
      id: 'research-seat',
      kind: 'furniture',
      visualKey: 'research-seat',
      purchaseCostContentId: 'equipment/research-seat',
      resaleValue: 100,
      footprint: { width: 1, height: 1 },
      workforceEffect: { type: 'research-seat' },
    },
    { id: 'personal-pc', kind: 'server', visualKey: 'personal-pc' },
  ],
}, costs);

it('does not expose a facility release domain command', () => {
  expect(facilityDomain).not.toHaveProperty('releaseFacility');
});

describe('facility management', () => {
  it('measures the minimum Euclidean distance between occupied tile centers', () => {
    const left = { origin: { x: 0, y: 0 }, footprint: { width: 2, height: 1 } };
    const diagonal = { origin: { x: 3, y: 2 }, footprint: { width: 1, height: 1 } };
    const outside = { origin: { x: 4, y: 1 }, footprint: { width: 1, height: 1 } };

    expect(getMinimumEuclideanTileDistanceSquared(left, diagonal)).toBe(8);
    expect(isWithinEuclideanTileRange(left, diagonal, 3)).toBe(true);
    expect(isWithinEuclideanTileRange(left, outside, 3)).toBe(false);
  });

  it('requires explicit footprint and render data at the placeable projection boundary', () => {
    const lightweightCatalog = createFacilityCatalog({
      facilities: [{ id: 'home', visualKey: 'home', monthlyRent: 0, floorTiles: [{ x: 0, y: 0 }] }],
      inventoryItems: [
        { id: 'valid-desk', kind: 'furniture', visualKey: 'valid', footprint: { width: 1, height: 1 }, render: { color: 0x123456, height: 12 } },
        { id: 'missing-render', kind: 'furniture', visualKey: 'missing-render', footprint: { width: 1, height: 1 } },
        { id: 'not-placeable', kind: 'server', visualKey: 'server' },
      ],
    }, createCostCatalog([]));

    expect(getPlaceableInventoryItemDefinition(lightweightCatalog, 'valid-desk')).toMatchObject({
      footprint: { width: 1, height: 1 },
      render: { color: 0x123456, height: 12 },
    });
    expect(() => getPlaceableInventoryItemDefinition(lightweightCatalog, 'missing-render'))
      .toThrow("Missing render data for placeable item 'missing-render'.");
    expect(() => getPlaceableInventoryItemDefinition(lightweightCatalog, 'not-placeable'))
      .toThrow("Inventory item 'not-placeable' is not placeable.");
    expect(() => getPlaceableInventoryItemDefinition(lightweightCatalog, 'missing-definition'))
      .toThrow("Unknown inventory item definition 'missing-definition'.");
  });

  it('charges for furniture or a rack only when its valid placement is confirmed', () => {
    const state = createFacilityManagementState('home');
    const cash = createCashState(1_500);

    const invalid = purchaseAndPlaceEquipment(state, cash, costs, catalog, {
      itemId: 'rack-1',
      definitionId: 'server-rack',
      facilityId: 'home',
      origin: { x: 9, y: 9 },
      date: DATE,
    });
    expect(invalid).toEqual({ status: 'rejected', reason: 'invalid-placement', state, cash });

    const placed = purchaseAndPlaceEquipment(state, cash, costs, catalog, {
      itemId: 'rack-1',
      definitionId: 'server-rack',
      facilityId: 'home',
      origin: { x: 1, y: 0 },
      date: DATE,
    });
    expect(placed).toMatchObject({
      status: 'success',
      cash: { current: 1_100 },
      state: {
        inventory: [],
        facilities: [{
          id: 'home',
          placedItems: [{
            itemId: 'rack-1',
            definitionId: 'server-rack',
            origin: { x: 1, y: 0 },
            orientation: 'o000',
            placementPolicy: 'player-managed',
          }],
        }],
      },
    });
  });

  it('moves player-managed equipment to a different contracted facility without using inventory', () => {
    const state = {
      facilities: [
        { id: 'home', definitionId: 'home', placedItems: [{ itemId: 'rack-1', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const, placementPolicy: 'player-managed' as const }] },
        { id: 'office-1', definitionId: 'office', placedItems: [] },
      ],
      inventory: [],
    };

    expect(movePlacedInventoryItem(state, catalog, {
      itemId: 'rack-1', facilityId: 'office-1', origin: { x: 0, y: 0 },
    })).toEqual({
      status: 'success',
      state: {
        facilities: [
          { id: 'home', definitionId: 'home', placedItems: [] },
          { id: 'office-1', definitionId: 'office', placedItems: [{ itemId: 'rack-1', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000', placementPolicy: 'player-managed' }] },
        ],
        inventory: [],
      },
    });
  });

  it('sells placed furniture or racks directly at resale value without creating inventory', () => {
    const workforce = createInitialGameState(undefined, () => 0).workforce;
    const state = {
      facilities: [{ id: 'home', definitionId: 'home', placedItems: [{ itemId: 'rack-1', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const, placementPolicy: 'player-managed' as const }] }],
      inventory: [],
    };

    const sold = sellPlacedEquipment(
      state,
      createCashState(1_000),
      createServerOperationsState(),
      workforce,
      catalog,
      { itemId: 'rack-1', date: DATE },
    );
    expect(sold).toMatchObject({
      status: 'success',
      state: { inventory: [], facilities: [{ placedItems: [] }] },
      cash: { current: 1_200 },
      workforce,
    });
  });

  it('blocks removing or selling an occupied research desk while preserving workforce and cash', () => {
    const initialWorkforce = createInitialGameState(undefined, () => 0).workforce;
    const workforce = {
      ...initialWorkforce,
      researchers: [{
        id: 'researcher-1',
        displayName: '테스트 연구원',
        appearanceProfileId: 'researcher-seo-yuna',
        rank: 1 as const,
        researchPower: 1,
        monthlySalary: 100,
        assignment: { seatItemId: 'seat-1' },
      }],
    };
    const state = {
      facilities: [{
        id: 'home',
        definitionId: 'home',
        placedItems: [{
          itemId: 'seat-1',
          definitionId: 'research-seat',
          origin: { x: 0, y: 0 },
          orientation: 'o000' as const,
          placementPolicy: 'player-managed' as const,
        }],
      }],
      inventory: [],
    };
    const cash = createCashState(1_000);

    expect(removePlacedInventoryItem(state, createServerOperationsState(), workforce, catalog, {
      facilityId: 'home', itemId: 'seat-1',
    })).toEqual(expect.objectContaining({
      status: 'rejected', reason: 'research-seat-occupied', state, workforce,
    }));
    expect(sellPlacedEquipment(state, cash, createServerOperationsState(), workforce, catalog, {
      itemId: 'seat-1', date: DATE,
    })).toEqual(expect.objectContaining({
      status: 'rejected', reason: 'research-seat-occupied', state, cash, workforce,
    }));
  });
  it('derives all valid placement origins in one domain query without changing placement rules', () => {
    const state = {
      facilities: [{
        id: 'home',
        definitionId: 'home',
        placedItems: [{
          itemId: 'placed-rack',
          definitionId: 'server-rack',
          origin: { x: 0, y: 1 },
          orientation: 'o000' as const,
          placementPolicy: 'player-managed' as const,
        }],
      }],
      inventory: [{ id: 'wide-rack-1', definitionId: 'wide-rack' }],
    };

    expect(getValidFacilityPlacementOrigins(state, catalog, {
      facilityId: 'home', itemId: 'wide-rack-1', orientation: 'o000',
    })).toEqual([{ x: 0, y: 0 }]);
    expect(getValidFacilityPlacementOrigins(state, catalog, {
      facilityId: 'home', itemId: 'wide-rack-1', orientation: 'o090',
    })).toEqual([]);
    expect(getValidFacilityPlacementOrigins(state, catalog, {
      facilityId: 'home', itemId: 'placed-rack', orientation: 'o000',
    })).toEqual(expect.arrayContaining([{ x: 0, y: 1 }, { x: 0, y: 0 }, { x: 1, y: 0 }]));
  });

  it('fails fast when persisted placed state omits its placement policy', () => {
    const malformedState = {
      facilities: [{
        id: 'home',
        definitionId: 'home',
        placedItems: [{
          itemId: 'rack-1',
          definitionId: 'server-rack',
          origin: { x: 0, y: 0 },
          orientation: 'o000',
        }],
      }],
      inventory: [],
    } as unknown as FacilityManagementState;
    const workforce = createInitialGameState(undefined, () => 0).workforce;

    expect(() => movePlacedInventoryItem(malformedState, catalog, {
      itemId: 'rack-1', facilityId: 'home', origin: { x: 1, y: 0 },
    })).toThrow("Invalid placement policy for placed item 'rack-1'.");
    expect(() => removePlacedInventoryItem(
      malformedState,
      createServerOperationsState(),
      workforce,
      catalog,
      { facilityId: 'home', itemId: 'rack-1' },
    )).toThrow("Invalid placement policy for placed item 'rack-1'.");
    expect(() => sellPlacedEquipment(
      malformedState,
      createCashState(1_000),
      createServerOperationsState(),
      workforce,
      catalog,
      { itemId: 'rack-1', date: DATE },
    )).toThrow("Invalid placement policy for placed item 'rack-1'.");
    expect(() => getValidFacilityPlacementOrigins(malformedState, catalog, {
      facilityId: 'home', itemId: 'rack-1',
    })).toThrow("Invalid placement policy for placed item 'rack-1'.");
  });

  it('fails fast when occupied placed state references an unknown or non-placeable definition', () => {
    const unknownDefinitionState: FacilityManagementState = {
      facilities: [{
        id: 'home',
        definitionId: 'home',
        placedItems: [{
          itemId: 'ghost-1',
          definitionId: 'missing-definition',
          origin: { x: 0, y: 0 },
          orientation: 'o000',
          placementPolicy: 'player-managed',
        }],
      }],
      inventory: [{ id: 'rack-1', definitionId: 'server-rack' }],
    };
    const nonPlaceableDefinitionState: FacilityManagementState = {
      facilities: [{
        id: 'home',
        definitionId: 'home',
        placedItems: [{
          itemId: 'pc-1',
          definitionId: 'personal-pc',
          origin: { x: 0, y: 0 },
          orientation: 'o000',
          placementPolicy: 'fixed',
        }],
      }],
      inventory: [{ id: 'rack-1', definitionId: 'server-rack' }],
    };

    const expectUnknownPlacedDefinition = (operation: () => unknown): void => {
      expect(operation).toThrow("Unknown inventory item definition 'missing-definition' for placed item 'ghost-1'.");
    };
    expectUnknownPlacedDefinition(() => getValidFacilityPlacementOrigins(unknownDefinitionState, catalog, {
      facilityId: 'home', itemId: 'rack-1',
    }));
    expectUnknownPlacedDefinition(() => getValidFacilityPlacementOriginsForDefinition(unknownDefinitionState, catalog, {
      facilityId: 'home', definitionId: 'server-rack',
    }));
    expectUnknownPlacedDefinition(() => placeInventoryItem(unknownDefinitionState, catalog, {
      itemId: 'rack-1', facilityId: 'home', origin: { x: 9, y: 9 },
    }));

    expect(() => getValidFacilityPlacementOriginsForDefinition(nonPlaceableDefinitionState, catalog, {
      facilityId: 'home', definitionId: 'server-rack',
    })).toThrow("Non-placeable inventory item definition 'personal-pc' for placed item 'pc-1'.");
  });

  it('fails fast when a persisted inventory item references an unknown definition', () => {
    const malformedState: FacilityManagementState = {
      facilities: [{ id: 'home', definitionId: 'home', placedItems: [] }],
      inventory: [{ id: 'orphan-1', definitionId: 'missing-definition' }],
    };
    const expectedMessage = "Unknown inventory item definition 'missing-definition' for inventory item 'orphan-1'.";

    expect(() => placeInventoryItem(malformedState, catalog, {
      itemId: 'orphan-1', facilityId: 'home', origin: { x: 0, y: 0 },
    })).toThrow(expectedMessage);
    expect(() => getValidFacilityPlacementOrigins(malformedState, catalog, {
      facilityId: 'home', itemId: 'orphan-1',
    })).toThrow(expectedMessage);
    expect(() => sellInventoryItem(malformedState, createCashState(1_000), catalog, {
      itemId: 'orphan-1', date: DATE,
    })).toThrow(expectedMessage);
  });

  it('keeps a known non-placeable inventory item as a normal rejected command', () => {
    const state: FacilityManagementState = {
      facilities: [{ id: 'home', definitionId: 'home', placedItems: [] }],
      inventory: [{ id: 'pc-1', definitionId: 'personal-pc' }],
    };

    expect(placeInventoryItem(state, catalog, {
      itemId: 'pc-1', facilityId: 'home', origin: { x: 0, y: 0 },
    })).toEqual({ status: 'rejected', reason: 'item-not-placeable', state });
    expect(getValidFacilityPlacementOrigins(state, catalog, {
      facilityId: 'home', itemId: 'pc-1',
    })).toEqual([]);
  });

  it('fails fast when remove, move, or sale reaches a corrupted persisted facility state', () => {
    const workforce = createInitialGameState(undefined, () => 0).workforce;
    const operations = createServerOperationsState();
    const missingItemDefinitionState: FacilityManagementState = {
      facilities: [{
        id: 'home',
        definitionId: 'home',
        placedItems: [{
          itemId: 'orphan-1',
          definitionId: 'missing-definition',
          origin: { x: 0, y: 0 },
          orientation: 'o000',
          placementPolicy: 'player-managed',
        }],
      }],
      inventory: [],
    };
    const missingFacilityDefinitionState: FacilityManagementState = {
      facilities: [{
        id: 'orphan-facility',
        definitionId: 'missing-facility',
        placedItems: [{
          itemId: 'rack-1',
          definitionId: 'server-rack',
          origin: { x: 0, y: 0 },
          orientation: 'o000',
          placementPolicy: 'player-managed',
        }],
      }],
      inventory: [],
    };

    expect(() => removePlacedInventoryItem(
      missingItemDefinitionState,
      operations,
      workforce,
      catalog,
      { facilityId: 'home', itemId: 'orphan-1' },
    )).toThrow("Unknown inventory item definition 'missing-definition' for placed item 'orphan-1'.");
    const expectedFacilityMessage = "Unknown facility definition 'missing-facility' for facility 'orphan-facility'.";
    expect(() => movePlacedInventoryItem(missingFacilityDefinitionState, catalog, {
      itemId: 'rack-1', facilityId: 'orphan-facility', origin: { x: 0, y: 0 },
    })).toThrow(expectedFacilityMessage);
    expect(() => sellPlacedEquipment(
      missingFacilityDefinitionState,
      createCashState(1_000),
      operations,
      workforce,
      catalog,
      { itemId: 'rack-1', date: DATE },
    )).toThrow(expectedFacilityMessage);
  });

  it('keeps simple unknown command targets as rejected results', () => {
    const state = createFacilityManagementState('home');
    const operations = createServerOperationsState();
    const workforce = createInitialGameState(undefined, () => 0).workforce;
    const cash = createCashState(1_000);

    expect(movePlacedInventoryItem(state, catalog, {
      itemId: 'missing-item', facilityId: 'home', origin: { x: 0, y: 0 },
    })).toEqual({ status: 'rejected', reason: 'unknown-placed-item', state });
    expect(removePlacedInventoryItem(state, operations, workforce, catalog, {
      facilityId: 'home', itemId: 'missing-item',
    })).toEqual({ status: 'rejected', reason: 'unknown-placed-item', state, operations, workforce });
    expect(sellPlacedEquipment(state, cash, operations, workforce, catalog, {
      itemId: 'missing-item', date: DATE,
    })).toEqual({ status: 'rejected', reason: 'item-not-sellable', state, cash, operations, workforce });
  });

  it('rotates every furniture footprint between o000 and o090 and persists the selected orientation', () => {
    const rotationCatalog = createFacilityCatalog({
      facilities: [{
        id: 'strip', visualKey: 'strip', monthlyRent: 0,
        floorTiles: [{ x: 0, y: 0 }, { x: 0, y: 1 }],
      }],
      inventoryItems: [{ id: 'desk', kind: 'furniture', visualKey: 'desk', footprint: { width: 2, height: 1 } }],
    }, createCostCatalog([]));
    const state = {
      facilities: [{ id: 'strip', definitionId: 'strip', placedItems: [] }],
      inventory: [{ id: 'desk-1', definitionId: 'desk' }],
    };

    expect(getOrientedFootprint({ width: 2, height: 1 }, 'o000')).toEqual({ width: 2, height: 1 });
    expect(getOrientedFootprint({ width: 2, height: 1 }, 'o090')).toEqual({ width: 1, height: 2 });
    expect(placeInventoryItem(state, rotationCatalog, {
      itemId: 'desk-1', facilityId: 'strip', origin: { x: 0, y: 0 }, orientation: 'o000',
    })).toEqual(expect.objectContaining({ status: 'rejected', reason: 'invalid-placement' }));
    const rotated = placeInventoryItem(state, rotationCatalog, {
      itemId: 'desk-1', facilityId: 'strip', origin: { x: 0, y: 0 }, orientation: 'o090',
    });
    expect(rotated).toEqual(expect.objectContaining({
      status: 'success',
      state: expect.objectContaining({ facilities: [expect.objectContaining({
        placedItems: [{ itemId: 'desk-1', definitionId: 'desk', origin: { x: 0, y: 0 }, orientation: 'o090', placementPolicy: 'player-managed' }],
      })] }),
    }));
    if (rotated.status !== 'success') throw new Error('test setup failed');
    expect(movePlacedInventoryItem(rotated.state, rotationCatalog, {
      itemId: 'desk-1', facilityId: 'strip', origin: { x: 0, y: 0 },
    })).toEqual(expect.objectContaining({
      status: 'success',
      state: expect.objectContaining({ facilities: [expect.objectContaining({
        placedItems: [expect.objectContaining({ orientation: 'o090' })],
      })] }),
    }));
  });

  it('rotates server-rack footprints and persists the selected orientation', () => {
    const state = {
      facilities: [{ id: 'home', definitionId: 'home', placedItems: [] }],
      inventory: [{ id: 'rack-1', definitionId: 'wide-rack' }],
    };

    expect(placeInventoryItem(state, catalog, {
      itemId: 'rack-1', facilityId: 'home', origin: { x: 0, y: 0 }, orientation: 'o090',
    })).toEqual(expect.objectContaining({
      status: 'success',
      state: expect.objectContaining({ facilities: [expect.objectContaining({
        placedItems: [expect.objectContaining({ itemId: 'rack-1', orientation: 'o090' })],
      })] }),
    }));
  });
  it('contracts different facility types cumulatively but rejects a duplicate type', () => {
    const state = createFacilityManagementState('home');
    const first = contractFacility(state, createCashState(1_500), costs, catalog, {
      facilityId: 'office-1',
      facilityDefinitionId: 'office',
      date: DATE,
    });

    expect(first).toMatchObject({
      status: 'success',
      cash: { current: 1_000 },
      state: {
        facilities: [
          expect.objectContaining({ definitionId: 'home' }),
          expect.objectContaining({ definitionId: 'office' }),
        ],
      },
    });
    expect(
      contractFacility(first.state, first.cash, costs, catalog, {
        facilityId: 'office-2',
        facilityDefinitionId: 'office',
        date: DATE,
      }),
    ).toEqual(expect.objectContaining({ status: 'rejected', reason: 'facility-already-contracted' }));
  });

  it('materializes facility fixed-fixture templates without charging when an item id already exists', () => {
    const fixtureCosts = createCostCatalog([{ contentId: 'facility/lab', amount: 500 }]);
    const fixtureCatalog = createFacilityCatalog({
      facilities: [
        { id: 'home', visualKey: 'home', monthlyRent: 0, floorTiles: [{ x: 0, y: 0 }] },
        {
          id: 'lab',
          visualKey: 'lab',
          monthlyRent: 100,
          contractCostContentId: 'facility/lab',
          floorTiles: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }],
          fixedFixtures: [
            { itemId: 'lab-hvac', definitionId: 'hvac', origin: { x: 0, y: 0 }, orientation: 'o000' },
            { itemId: 'lab-vent', definitionId: 'vent', origin: { x: 2, y: 0 }, orientation: 'o000' },
          ],
        },
      ],
      inventoryItems: [
        { id: 'hvac', kind: 'furniture', visualKey: 'hvac', footprint: { width: 2, height: 1 }, render: { color: 0xe8eef2, height: 36 } },
        { id: 'vent', kind: 'furniture', visualKey: 'vent', footprint: { width: 1, height: 1 }, render: { color: 0xc7d2d8, height: 12 } },
      ],
    }, fixtureCosts);
    const state = createFacilityManagementState('home');
    const cash = createCashState(1_500);

    expect(contractFacility(state, cash, fixtureCosts, fixtureCatalog, {
      facilityId: 'lab-1', facilityDefinitionId: 'lab', date: DATE,
    })).toEqual({
      status: 'success',
      cash: expect.objectContaining({ current: 1_000 }),
      state: {
        facilities: [
          { id: 'home', definitionId: 'home', placedItems: [] },
          {
            id: 'lab-1',
            definitionId: 'lab',
            placedItems: [
              { itemId: 'lab-hvac', definitionId: 'hvac', origin: { x: 0, y: 0 }, orientation: 'o000', placementPolicy: 'fixed' },
              { itemId: 'lab-vent', definitionId: 'vent', origin: { x: 2, y: 0 }, orientation: 'o000', placementPolicy: 'fixed' },
            ],
          },
        ],
        inventory: [],
      },
    });

    const collisionState = { ...state, inventory: [{ id: 'lab-vent', definitionId: 'vent' }] };
    expect(contractFacility(collisionState, cash, fixtureCosts, fixtureCatalog, {
      facilityId: 'lab-2', facilityDefinitionId: 'lab', date: DATE,
    })).toEqual({ status: 'rejected', reason: 'inventory-item-id-already-used', state: collisionState, cash });
  });

  it('fails fast for invalid, overlapping, or duplicate facility fixed-fixture templates', () => {
    const fixtureCosts = createCostCatalog([{ contentId: 'facility/lab', amount: 500 }]);
    const validItems = [
      { id: 'fixture', kind: 'furniture' as const, visualKey: 'fixture', footprint: { width: 2, height: 1 }, render: { color: 0xffffff, height: 12 } },
      { id: 'server', kind: 'server' as const, visualKey: 'server' },
      { id: 'non-placeable', kind: 'furniture' as const, visualKey: 'non-placeable', footprint: { width: 1, height: 1 } },
    ];
    const facility = (fixedFixtures: readonly {
      readonly itemId: string;
      readonly definitionId: string;
      readonly origin: { readonly x: number; readonly y: number };
      readonly orientation: 'o000' | 'o090';
    }[]) => ({
      id: 'lab', visualKey: 'lab', monthlyRent: 100, contractCostContentId: 'facility/lab',
      floorTiles: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }], fixedFixtures,
    });
    const create = (fixedFixtures: Parameters<typeof facility>[0], facilities = [facility(fixedFixtures)]) => () => createFacilityCatalog({
      facilities,
      inventoryItems: validItems,
    }, fixtureCosts);

    expect(create([{ itemId: 'unknown', definitionId: 'missing', origin: { x: 0, y: 0 }, orientation: 'o000' }]))
      .toThrow("Unknown fixed fixture definition 'missing' for facility 'lab'");
    expect(create([{ itemId: 'server', definitionId: 'server', origin: { x: 0, y: 0 }, orientation: 'o000' }]))
      .toThrow("Invalid fixed fixture definition 'server' for facility 'lab'");
    expect(create([{ itemId: 'non-placeable', definitionId: 'non-placeable', origin: { x: 0, y: 0 }, orientation: 'o000' }]))
      .toThrow("Invalid fixed fixture definition 'non-placeable' for facility 'lab'");
    expect(create([{ itemId: 'outside', definitionId: 'fixture', origin: { x: 2, y: 0 }, orientation: 'o000' }]))
      .toThrow("Invalid fixed fixture placement 'outside' for facility 'lab'");
    expect(create([
      { itemId: 'left', definitionId: 'fixture', origin: { x: 0, y: 0 }, orientation: 'o000' },
      { itemId: 'right', definitionId: 'fixture', origin: { x: 1, y: 0 }, orientation: 'o000' },
    ])).toThrow("Overlapping fixed fixture 'right' for facility 'lab'");
    expect(create([
      { itemId: 'duplicate', definitionId: 'fixture', origin: { x: 0, y: 0 }, orientation: 'o000' },
      { itemId: 'duplicate', definitionId: 'fixture', origin: { x: 2, y: 0 }, orientation: 'o090' },
    ])).toThrow("Duplicate fixed fixture item id 'duplicate'");
    expect(create(
      [{ itemId: 'duplicate', definitionId: 'fixture', origin: { x: 0, y: 0 }, orientation: 'o000' }],
      [
        facility([{ itemId: 'duplicate', definitionId: 'fixture', origin: { x: 0, y: 0 }, orientation: 'o000' }]),
        { ...facility([{ itemId: 'duplicate', definitionId: 'fixture', origin: { x: 1, y: 0 }, orientation: 'o000' }]), id: 'lab-2' },
      ],
    )).toThrow("Duplicate fixed fixture item id 'duplicate'");
  });

  it('rejects invalid facility and item definitions at the catalog boundary', () => {
    expect(() =>
      createFacilityCatalog(
        {
          facilities: [{
            id: 'broken-gradient',
            visualKey: 'broken-gradient',
            monthlyRent: 0,
            floorTiles: [{ x: 0, y: 0 }],
            backgroundGradient: {
              topLeft: 0x112233,
              topRight: 0x223344,
              bottomLeft: 0x334455,
              bottomRight: 0x1000000,
            },
          }],
          inventoryItems: [],
        },
        costs,
      ),
    ).toThrow("Invalid background gradient for facility 'broken-gradient'");
    expect(() =>
      createFacilityCatalog(
        {
          facilities: [{ id: 'broken', visualKey: 'broken', monthlyRent: -1, floorTiles: [] }],
          inventoryItems: [],
        },
        costs,
      ),
    ).toThrow('Invalid monthly rent');
    expect(() =>
      createFacilityCatalog(
        {
          facilities: [{ id: 'home', visualKey: 'home', monthlyRent: 0, floorTiles: [{ x: 0, y: 0 }] }],
          inventoryItems: [{ id: 'broken-rack', kind: 'server-rack', visualKey: 'rack', footprint: { width: 0, height: 1 } }],
        },
        costs,
      ),
    ).toThrow('Invalid footprint');
    expect(() =>
      createFacilityCatalog(
        {
          facilities: [{ id: 'home', visualKey: 'home', monthlyRent: 0, floorTiles: [{ x: 0, y: 0 }] }],
          inventoryItems: [
            { id: 'bad-sale', kind: 'server-rack', visualKey: 'rack', purchaseCostContentId: 'equipment/server-rack', resaleValue: 0 },
          ],
        },
        costs,
      ),
    ).toThrow('Invalid resale value');
    for (const resaleValue of [400, 401]) {
      expect(() =>
        createFacilityCatalog(
          {
            facilities: [{ id: 'home', visualKey: 'home', monthlyRent: 0, floorTiles: [{ x: 0, y: 0 }] }],
            inventoryItems: [{ id: 'bad-sale', kind: 'server-rack', visualKey: 'rack', purchaseCostContentId: 'equipment/server-rack', resaleValue }],
          },
          costs,
        ),
      ).toThrow('Invalid resale value');
    }
    expect(() => createFacilityCatalog({
      facilities: [{ id: 'home', visualKey: 'home', monthlyRent: 0, floorTiles: [{ x: 0, y: 0 }] }],
      inventoryItems: [{ id: 'bad-workstation', kind: 'server', visualKey: 'server', fixtureRole: 'founder-workstation' }],
    }, costs)).toThrow("Invalid fixture role for item 'bad-workstation'");
    expect(() => createFacilityCatalog({
      facilities: [{ id: 'home', visualKey: 'home', monthlyRent: 0, floorTiles: [{ x: 0, y: 0 }] }],
      inventoryItems: [{
        id: 'legacy-distance',
        kind: 'furniture',
        visualKey: 'legacy-distance',
        footprint: { width: 1, height: 1 },
        workforceEffect: { type: 'research-bonus', distance: 'manhattan', rangeTiles: 1, researchPowerBonus: 1 },
      }],
    } as unknown as Parameters<typeof createFacilityCatalog>[0], costs)).toThrow("Invalid workforce bonus for item 'legacy-distance'");

    for (const serverCapacityPercentBonus of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => createFacilityCatalog({
        facilities: [{
          id: 'bad-server-capacity-bonus',
          visualKey: 'bad-server-capacity-bonus',
          monthlyRent: 0,
          floorTiles: [{ x: 0, y: 0 }],
          serverCapacityPercentBonus,
        }],
        inventoryItems: [],
      }, costs)).toThrow("Invalid server capacity percentage bonus for facility 'bad-server-capacity-bonus'");
    }
  });

  it('copies and freezes a valid facility server capacity percentage bonus', () => {
    const facility = {
      id: 'data-center',
      visualKey: 'data-center',
      monthlyRent: 0,
      floorTiles: [{ x: 0, y: 0 }],
      serverCapacityPercentBonus: 10,
    };
    const bonusCatalog = createFacilityCatalog({ facilities: [facility], inventoryItems: [] }, costs);

    facility.serverCapacityPercentBonus = 99;

    expect(bonusCatalog.facilitiesById['data-center']?.serverCapacityPercentBonus).toBe(10);
    expect(Object.isFrozen(bonusCatalog.facilitiesById['data-center'])).toBe(true);
  });

  it('accepts the semantic space starfield effect and deeply freezes fixed fixtures', () => {
    const fixedFixtures = [{ itemId: 'column-1', definitionId: 'column', origin: { x: 0, y: 0 }, orientation: 'o000' as const }];
    const ambientCatalog = createFacilityCatalog({
      facilities: [{
        id: 'space', visualKey: 'space', monthlyRent: 0, ambientEffect: 'space-starfield',
        floorTiles: [{ x: 0, y: 0 }], fixedFixtures,
      }],
      inventoryItems: [{ id: 'column', kind: 'furniture', visualKey: 'column', footprint: { width: 1, height: 1 }, render: { color: 0xffffff, height: 40 } }],
    }, createCostCatalog([]));

    fixedFixtures[0]!.origin.x = 99;

    expect(ambientCatalog.facilitiesById.space).toMatchObject({
      ambientEffect: 'space-starfield',
      fixedFixtures: [{ itemId: 'column-1', origin: { x: 0, y: 0 }, orientation: 'o000' }],
    });
    expect(Object.isFrozen(ambientCatalog.facilitiesById.space?.fixedFixtures)).toBe(true);
    expect(Object.isFrozen(ambientCatalog.facilitiesById.space?.fixedFixtures?.[0])).toBe(true);
    expect(Object.isFrozen(ambientCatalog.facilitiesById.space?.fixedFixtures?.[0]?.origin)).toBe(true);
  });

  it('copies and freezes nested map data so later input mutation cannot change placement rules', () => {
    const floorTile = { x: 0, y: 0 };
    const backgroundGradient = {
      topLeft: 0x112233,
      topRight: 0x223344,
      bottomLeft: 0x334455,
      bottomRight: 0x445566,
    };
    const footprint = { width: 1, height: 1 };
    const workforceEffect = { type: 'research-bonus' as const, distance: 'euclidean' as const, rangeTiles: 1, researchPowerBonus: 1 };
    const mutableCatalog = createFacilityCatalog(
      {
        facilities: [{ id: 'home', visualKey: 'home', monthlyRent: 0, floorTiles: [floorTile], backgroundGradient }],
        inventoryItems: [
          { id: 'rack', kind: 'server-rack', visualKey: 'rack', footprint },
          { id: 'bonus', kind: 'furniture', visualKey: 'bonus', footprint, workforceEffect },
        ],
      },
      costs,
    );
    floorTile.x = 99;
    backgroundGradient.topLeft = 0xffffff;
    footprint.width = 0;
    workforceEffect.rangeTiles = 99;

    expect(mutableCatalog.facilitiesById.home?.floorTiles).toEqual([{ x: 0, y: 0 }]);
    expect(mutableCatalog.facilitiesById.home?.backgroundGradient).toEqual({
      topLeft: 0x112233,
      topRight: 0x223344,
      bottomLeft: 0x334455,
      bottomRight: 0x445566,
    });
    expect(Object.isFrozen(mutableCatalog.facilitiesById.home?.backgroundGradient)).toBe(true);
    expect(mutableCatalog.inventoryItemsById.rack?.footprint).toEqual({ width: 1, height: 1 });
    expect(mutableCatalog.inventoryItemsById.bonus?.workforceEffect).toEqual({ type: 'research-bonus', distance: 'euclidean', rangeTiles: 1, researchPowerBonus: 1 });
    expect(
      placeInventoryItem(
        { facilities: [{ id: 'home', definitionId: 'home', placedItems: [] }], inventory: [{ id: 'rack-1', definitionId: 'rack' }] },
        mutableCatalog,
        { itemId: 'rack-1', facilityId: 'home', origin: { x: 0, y: 0 } },
      ),
    ).toEqual(expect.objectContaining({ status: 'success' }));
  });

  it('buys inventory, rejects overlapping placement, and moves or removes placed items', () => {
    const purchased = purchaseInventoryItem(
      createFacilityManagementState('home'),
      createCashState(1_500),
      costs,
      catalog,
      { itemId: 'rack-1', definitionId: 'server-rack', date: DATE },
    );
    const placed = placeInventoryItem(purchased.state, catalog, {
      itemId: 'rack-1',
      facilityId: 'home',
      origin: { x: 0, y: 0 },
    });

    const secondPurchase = purchaseInventoryItem(placed.state, purchased.cash, costs, catalog, {
      itemId: 'rack-2',
      definitionId: 'server-rack',
      date: DATE,
    });

    expect(placed).toEqual(expect.objectContaining({ status: 'success', state: expect.objectContaining({ inventory: [] }) }));
    expect(
      placeInventoryItem(secondPurchase.state, catalog, {
        itemId: 'rack-2',
        facilityId: 'home',
        origin: { x: 0, y: 0 },
      }),
    ).toEqual(expect.objectContaining({ status: 'rejected', reason: 'invalid-placement' }));
    const moved = movePlacedInventoryItem(secondPurchase.state, catalog, {
      itemId: 'rack-1',
      facilityId: 'home',
      origin: { x: 1, y: 0 },
    });
    const removed = removePlacedInventoryItem(moved.state, createServerOperationsState(), createInitialGameState().workforce, catalog, {
      itemId: 'rack-1',
      facilityId: 'home',
    });

    expect(moved).toEqual(expect.objectContaining({ status: 'success' }));
    expect(removed).toEqual(
      expect.objectContaining({
        status: 'success',
        state: expect.objectContaining({ inventory: expect.arrayContaining([{ id: 'rack-1', definitionId: 'server-rack' }]) }),
      }),
    );
  });

  it('rejects moving or removing fixed starter fixtures while purchased items remain player-managed', () => {
    const workforce = createInitialGameState().workforce;
    const fixedState = {
      facilities: [{
        id: 'home',
        definitionId: 'home',
        placedItems: [{
          itemId: 'fixed-rack',
          definitionId: 'server-rack',
          origin: { x: 0, y: 0 },
          orientation: 'o000' as const,
          placementPolicy: 'fixed' as const,
        }],
      }],
      inventory: [],
    };

    expect(movePlacedInventoryItem(fixedState, catalog, {
      itemId: 'fixed-rack', facilityId: 'home', origin: { x: 1, y: 0 },
    })).toEqual({ status: 'rejected', reason: 'fixed-item-cannot-be-moved', state: fixedState });
    expect(removePlacedInventoryItem(fixedState, createServerOperationsState(), workforce, catalog, {
      itemId: 'fixed-rack', facilityId: 'home',
    })).toEqual(expect.objectContaining({ status: 'rejected', reason: 'fixed-item-cannot-be-removed', state: fixedState }));

    const purchased = purchaseInventoryItem(
      createFacilityManagementState('home'), createCashState(1_500), costs, catalog,
      { itemId: 'purchased-rack', definitionId: 'server-rack', date: DATE },
    );
    const placed = placeInventoryItem(purchased.state, catalog, {
      itemId: 'purchased-rack', facilityId: 'home', origin: { x: 0, y: 0 },
    });

    expect(placed.status).toBe('success');
    expect(placed.state.facilities[0]?.placedItems[0]?.placementPolicy).toBe('player-managed');
    expect(movePlacedInventoryItem(placed.state, catalog, {
      itemId: 'purchased-rack', facilityId: 'home', origin: { x: 1, y: 0 },
    }).status).toBe('success');
  });

  it('leaves cash and state unchanged when a contract or purchase cannot pay its full cost', () => {
    const state = createFacilityManagementState('home');
    const cash = createCashState(399);

    const contract = contractFacility(state, cash, costs, catalog, {
      facilityId: 'office-1',
      facilityDefinitionId: 'office',
      date: DATE,
    });
    const purchase = purchaseInventoryItem(state, cash, costs, catalog, {
      itemId: 'rack-1',
      definitionId: 'server-rack',
      date: DATE,
    });

    expect(contract).toEqual({ status: 'rejected', reason: 'insufficient-cash', state, cash });
    expect(purchase).toEqual({ status: 'rejected', reason: 'insufficient-cash', state, cash });
  });

  it('rejects a command that supplies a cost catalog different from the catalog used to validate resale values', () => {
    const state = createFacilityManagementState('home');
    const cash = createCashState(1_500);
    const changedCosts = createCostCatalog([
      { contentId: 'facility/office', amount: 500 },
      { contentId: 'equipment/server-rack', amount: 100 },
    ]);

    expect(
      purchaseInventoryItem(state, cash, changedCosts, catalog, {
        itemId: 'rack-1', definitionId: 'server-rack', date: DATE,
      }),
    ).toEqual({ status: 'rejected', reason: 'cost-catalog-mismatch', state, cash });
  });

  it('keeps facilities independent, rejects out-of-bounds placement, and serializes their placement state', () => {
    const state = {
      facilities: [
        { id: 'home', definitionId: 'home', placedItems: [{ itemId: 'rack-home', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const, placementPolicy: 'player-managed' as const }] },
        { id: 'office-1', definitionId: 'office', placedItems: [] },
      ],
      inventory: [{ id: 'rack-office', definitionId: 'server-rack' }],
    };
    const placedInOffice = placeInventoryItem(state, catalog, {
      itemId: 'rack-office',
      facilityId: 'office-1',
      origin: { x: 0, y: 0 },
    });
    const outside = placeInventoryItem(
      { ...state, inventory: [{ id: 'rack-outside', definitionId: 'server-rack' }] },
      catalog,
      { itemId: 'rack-outside', facilityId: 'home', origin: { x: 2, y: 2 } },
    );

    expect(placedInOffice).toEqual(expect.objectContaining({ status: 'success' }));
    expect(outside).toEqual(expect.objectContaining({ status: 'rejected', reason: 'invalid-placement' }));
    expect(JSON.parse(JSON.stringify(placedInOffice.state))).toEqual(placedInOffice.state);
  });

  it('uses each item definition footprint when checking occupied tiles', () => {
    const state = {
      facilities: [{ id: 'home', definitionId: 'home', placedItems: [] }],
      inventory: [
        { id: 'wide-1', definitionId: 'wide-rack' },
        { id: 'rack-1', definitionId: 'server-rack' },
      ],
    };
    const widePlaced = placeInventoryItem(state, catalog, {
      itemId: 'wide-1', facilityId: 'home', origin: { x: 0, y: 0 },
    });

    expect(
      placeInventoryItem(widePlaced.state, catalog, {
        itemId: 'rack-1', facilityId: 'home', origin: { x: 1, y: 0 },
      }),
    ).toEqual(expect.objectContaining({ status: 'rejected', reason: 'invalid-placement' }));
  });

  it('sells only inventory equipment at its data-defined resale value', () => {
    const result = sellInventoryItem(
      {
        facilities: [{ id: 'home', definitionId: 'home', placedItems: [] }],
        inventory: [{ id: 'rack-1', definitionId: 'server-rack' }],
      },
      createCashState(1_000),
      catalog,
      { itemId: 'rack-1', date: DATE },
    );

    expect(result).toEqual({
      status: 'success',
      state: { facilities: [{ id: 'home', definitionId: 'home', placedItems: [] }], inventory: [] },
      cash: expect.objectContaining({
        current: 1_200,
        history: [expect.objectContaining({ reason: CashChangeReason.EquipmentSale, amount: 200 })],
      }),
    });
  });

  it('rejects sale of the starting personal PC because it has no resale definition', () => {
    const state = {
      facilities: [{ id: 'home', definitionId: 'home', placedItems: [] }],
      inventory: [{ id: 'personal-pc', definitionId: 'personal-pc' }],
    };

    expect(sellInventoryItem(state, createCashState(1_000), catalog, { itemId: 'personal-pc', date: DATE })).toEqual(
      expect.objectContaining({ status: 'rejected', reason: 'item-not-sellable' }),
    );
  });

  it('rejects selling installed equipment until it has been returned to inventory', () => {
    const state = {
      facilities: [{ id: 'home', definitionId: 'home', placedItems: [{ itemId: 'rack-1', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const, placementPolicy: 'player-managed' as const }] }],
      inventory: [],
    };

    expect(sellInventoryItem(state, createCashState(1_000), catalog, { itemId: 'rack-1', date: DATE })).toEqual(
      expect.objectContaining({ status: 'rejected', reason: 'item-not-sellable' }),
    );
  });
});
