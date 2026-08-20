import { describe, expect, it } from 'vitest';
import { CashChangeReason, createCashState } from './Cash';
import { createCostCatalog } from './CostCatalog';
import {
  contractFacility,
  createFacilityCatalog,
  createFacilityManagementState,
  getValidFacilityPlacementOrigins,
  getOrientedFootprint,
  movePlacedInventoryItem,
  purchaseAndPlaceEquipment,
  removePlacedInventoryItem,
  placeInventoryItem,
  purchaseInventoryItem,
  releaseFacility,
  sellInventoryItem,
  sellPlacedEquipment,
} from './Facilities';
import { createServerOperationsState } from './ServerOperations';
import { createInitialGameState } from './GameState';

const DATE = { year: 2026, month: 1, day: 3, weekday: 'saturday' } as const;
const costs = createCostCatalog([
  { contentId: 'facility/office', amount: 500 },
  { contentId: 'equipment/server-rack', amount: 400 },
]);
const catalog = createFacilityCatalog({
  facilities: [
    {
      id: 'home',
      visualKey: 'home',
      releasable: false,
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
      releasable: true,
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
    { id: 'personal-pc', kind: 'server', visualKey: 'personal-pc' },
  ],
}, costs);

describe('facility management', () => {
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

  it('rotates every furniture footprint between o000 and o090 and persists the selected orientation', () => {
    const rotationCatalog = createFacilityCatalog({
      facilities: [{
        id: 'strip', visualKey: 'strip', releasable: false, monthlyRent: 0,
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

  it('allows a released facility type to be contracted again and never releases home', () => {
    const contracted = contractFacility(createFacilityManagementState('home'), createCashState(1_500), costs, catalog, {
      facilityId: 'office',
      facilityDefinitionId: 'office',
      date: DATE,
    });
    const released = releaseFacility(contracted.state, createServerOperationsState(), createInitialGameState().workforce, catalog, { facilityId: 'office', confirmed: true });

    expect(releaseFacility(released.state, released.operations, released.workforce, catalog, { facilityId: 'home', confirmed: true })).toEqual(
      expect.objectContaining({ status: 'rejected', reason: 'starting-facility-cannot-be-released' }),
    );
    expect(
      contractFacility(released.state, contracted.cash, costs, catalog, {
        facilityId: 'office-again',
        facilityDefinitionId: 'office',
        date: DATE,
      }),
    ).toEqual(expect.objectContaining({ status: 'success' }));
  });

  it('rejects invalid facility and item definitions at the catalog boundary', () => {
    expect(() =>
      createFacilityCatalog(
        {
          facilities: [{
            id: 'broken-gradient',
            visualKey: 'broken-gradient',
            releasable: false,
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
          facilities: [{ id: 'broken', visualKey: 'broken', releasable: true, monthlyRent: -1, floorTiles: [] }],
          inventoryItems: [],
        },
        costs,
      ),
    ).toThrow('Invalid monthly rent');
    expect(() =>
      createFacilityCatalog(
        {
          facilities: [{ id: 'home', visualKey: 'home', releasable: false, monthlyRent: 0, floorTiles: [{ x: 0, y: 0 }] }],
          inventoryItems: [{ id: 'broken-rack', kind: 'server-rack', visualKey: 'rack', footprint: { width: 0, height: 1 } }],
        },
        costs,
      ),
    ).toThrow('Invalid footprint');
    expect(() =>
      createFacilityCatalog(
        {
          facilities: [{ id: 'home', visualKey: 'home', releasable: false, monthlyRent: 0, floorTiles: [{ x: 0, y: 0 }] }],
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
            facilities: [{ id: 'home', visualKey: 'home', releasable: false, monthlyRent: 0, floorTiles: [{ x: 0, y: 0 }] }],
            inventoryItems: [{ id: 'bad-sale', kind: 'server-rack', visualKey: 'rack', purchaseCostContentId: 'equipment/server-rack', resaleValue }],
          },
          costs,
        ),
      ).toThrow('Invalid resale value');
    }
    expect(() => createFacilityCatalog({
      facilities: [{ id: 'home', visualKey: 'home', releasable: false, monthlyRent: 0, floorTiles: [{ x: 0, y: 0 }] }],
      inventoryItems: [{ id: 'bad-workstation', kind: 'server', visualKey: 'server', fixtureRole: 'founder-workstation' }],
    }, costs)).toThrow("Invalid fixture role for item 'bad-workstation'");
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
    const workforceEffect = { type: 'research-bonus' as const, distance: 'manhattan' as const, rangeTiles: 1, researchPowerBonus: 1 };
    const mutableCatalog = createFacilityCatalog(
      {
        facilities: [{ id: 'home', visualKey: 'home', releasable: false, monthlyRent: 0, floorTiles: [floorTile], backgroundGradient }],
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
    expect(mutableCatalog.inventoryItemsById.bonus?.workforceEffect).toEqual({ type: 'research-bonus', distance: 'manhattan', rangeTiles: 1, researchPowerBonus: 1 });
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
    const removed = removePlacedInventoryItem(moved.state, createServerOperationsState(), createInitialGameState().workforce, {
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
    expect(removePlacedInventoryItem(fixedState, createServerOperationsState(), workforce, {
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
        { id: 'home', definitionId: 'home', placedItems: [{ itemId: 'rack-home', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const }] },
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

  it('rejects releasing a facility until placed equipment has been moved or sold', () => {
    const workforce = createInitialGameState(undefined, () => 0).workforce;
    const state = {
      facilities: [
        { id: 'home', definitionId: 'home', placedItems: [] },
        {
          id: 'office-1',
          definitionId: 'office',
          placedItems: [{ itemId: 'rack-1', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const }],
        },
      ],
      inventory: [],
    };

    expect(releaseFacility(state, createServerOperationsState(), workforce, catalog, { facilityId: 'office-1', confirmed: false })).toEqual(
      expect.objectContaining({ status: 'rejected', reason: 'facility-has-placed-equipment', state }),
    );
    expect(releaseFacility(state, createServerOperationsState(), workforce, catalog, { facilityId: 'office-1', confirmed: true })).toEqual(
      expect.objectContaining({ status: 'rejected', reason: 'facility-has-placed-equipment', state }),
    );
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
      facilities: [{ id: 'home', definitionId: 'home', placedItems: [{ itemId: 'rack-1', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const }] }],
      inventory: [],
    };

    expect(sellInventoryItem(state, createCashState(1_000), catalog, { itemId: 'rack-1', date: DATE })).toEqual(
      expect.objectContaining({ status: 'rejected', reason: 'item-not-sellable' }),
    );
  });
});
