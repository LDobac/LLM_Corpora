import { describe, expect, it } from 'vitest';
import {
  createServerCatalog,
  createServerOperationsState,
  getCompanyServerCapacityPerDay,
  getRackCapacity,
  getServerCapacityBreakdown,
  getInstalledServerMonthlyElectricity,
  installServerInRack,
  moveServerBetweenRacks,
  purchaseServer,
  purchaseServerRack,
  releaseFacilityWithServers,
  removeServerRack,
  removeServerFromRack,
  sellServer,
} from './ServerOperations';
import { createCashState } from './Cash';
import { createCostCatalog } from './CostCatalog';
import { createFacilityCatalog } from './Facilities';
import { createInitialGameState } from './GameState';

const costs = createCostCatalog([
  { contentId: 'equipment/server-rack', amount: 400 },
  { contentId: 'server/beginner', amount: 900 },
]);
const facilityCatalog = createFacilityCatalog(
  {
    facilities: [
      { id: 'home', visualKey: 'home', releasable: false, monthlyRent: 0, floorTiles: [{ x: 0, y: 0 }] },
      { id: 'office', visualKey: 'office', releasable: true, monthlyRent: 0, floorTiles: [{ x: 0, y: 0 }] },
    ],
    inventoryItems: [
      { id: 'server-rack', kind: 'server-rack', visualKey: 'rack', purchaseCostContentId: 'equipment/server-rack', resaleValue: 200, footprint: { width: 1, height: 1 } },
      { id: 'beginner-server', kind: 'server', visualKey: 'server', purchaseCostContentId: 'server/beginner', resaleValue: 450 },
    ],
  },
  costs,
);
const catalog = createServerCatalog({
  personalPcCapacityPerDay: 15,
  racks: [{ definitionId: 'server-rack', totalU: 12 }],
  servers: [{ definitionId: 'beginner-server', requiredU: 4, capacityPerDay: 30, monthlyElectricity: 60 }],
}, facilityCatalog);

describe('server operations', () => {
  it('installs inventory servers only into placed racks with enough U and aggregates company capacity', () => {
    const state = {
      facilities: [
        { id: 'home', definitionId: 'home', placedItems: [{ itemId: 'rack-home', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const }] },
        { id: 'office', definitionId: 'office', placedItems: [{ itemId: 'rack-office', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const }] },
      ],
      inventory: [
        { id: 'server-1', definitionId: 'beginner-server' },
        { id: 'server-2', definitionId: 'beginner-server' },
      ],
    };
    const initial = createServerOperationsState();
    const first = installServerInRack(state, initial, catalog, { serverItemId: 'server-1', rackItemId: 'rack-home' });
    const second = installServerInRack(first.facilities, first.operations, catalog, { serverItemId: 'server-2', rackItemId: 'rack-office' });

    expect(second).toEqual(expect.objectContaining({ status: 'success' }));
    expect(getCompanyServerCapacityPerDay(second.operations, catalog)).toBe(75);
    expect(getInstalledServerMonthlyElectricity(second.operations, catalog)).toBe(120);
    expect(getRackCapacity(second.facilities, second.operations, catalog, 'rack-home')).toEqual({ totalU: 12, usedU: 4, remainingU: 8 });
  });

  it('rejects installation when the rack does not have enough remaining U without changing state', () => {
    const facilities = {
      facilities: [{ id: 'home', definitionId: 'home', placedItems: [{ itemId: 'rack-1', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const }] }],
      inventory: [{ id: 'server-1', definitionId: 'beginner-server' }],
    };
    const operations = {
      installedServers: [
        { serverItemId: 'installed-1', definitionId: 'beginner-server', rackItemId: 'rack-1' },
        { serverItemId: 'installed-2', definitionId: 'beginner-server', rackItemId: 'rack-1' },
        { serverItemId: 'installed-3', definitionId: 'beginner-server', rackItemId: 'rack-1' },
      ],
    };
    const result = installServerInRack(facilities, operations, catalog, { serverItemId: 'server-1', rackItemId: 'rack-1' });

    expect(result).toEqual({ status: 'rejected', reason: 'insufficient-rack-u', facilities, operations });
  });

  it('rejects installation into an inventory rack and restores a removed rack U total', () => {
    const facilities = { facilities: [{ id: 'home', definitionId: 'home', placedItems: [{ itemId: 'rack-1', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const }] }], inventory: [{ id: 'server-1', definitionId: 'beginner-server' }] };
    const operations = { installedServers: [{ serverItemId: 'server-2', definitionId: 'beginner-server', rackItemId: 'rack-1' }] };

    expect(installServerInRack(facilities, operations, catalog, { serverItemId: 'server-1', rackItemId: 'missing-rack' }))
      .toEqual({ status: 'rejected', reason: 'rack-not-placed', facilities, operations });
    const removed = removeServerFromRack(facilities, operations, catalog, { serverItemId: 'server-2' });
    expect(getRackCapacity(removed.facilities, removed.operations, catalog, 'rack-1')).toEqual({ totalU: 12, usedU: 0, remainingU: 12 });
  });

  it('returns removed servers to inventory and excludes inventory servers from capacity and electricity', () => {
    const facilities = {
      facilities: [{ id: 'home', definitionId: 'home', placedItems: [{ itemId: 'rack-1', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const }] }],
      inventory: [],
    };
    const operations = { installedServers: [{ serverItemId: 'server-1', definitionId: 'beginner-server', rackItemId: 'rack-1' }] };
    const result = removeServerFromRack(facilities, operations, catalog, { serverItemId: 'server-1' });

    expect(result).toEqual(expect.objectContaining({ status: 'success' }));
    expect(getCompanyServerCapacityPerDay(result.operations, catalog)).toBe(15);
    expect(getInstalledServerMonthlyElectricity(result.operations, catalog)).toBe(0);
  });

  it('moves an installed server atomically between placed racks with enough remaining U', () => {
    const facilities = {
      facilities: [{
        id: 'home',
        definitionId: 'home',
        placedItems: [
          { itemId: 'rack-1', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const },
          { itemId: 'rack-2', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const },
        ],
      }],
      inventory: [],
    };
    const operations = { installedServers: [{ serverItemId: 'server-1', definitionId: 'beginner-server', rackItemId: 'rack-1' }] };

    const result = moveServerBetweenRacks(facilities, operations, catalog, { serverItemId: 'server-1', rackItemId: 'rack-2' });

    expect(result).toEqual(expect.objectContaining({
      status: 'success',
      facilities,
      operations: { installedServers: [{ serverItemId: 'server-1', definitionId: 'beginner-server', rackItemId: 'rack-2' }] },
    }));
    expect(result.facilities.inventory).toEqual([]);
  });

  it('rejects a server move when the destination rack lacks U without changing either state', () => {
    const facilities = {
      facilities: [{
        id: 'home',
        definitionId: 'home',
        placedItems: [
          { itemId: 'rack-1', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const },
          { itemId: 'rack-2', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const },
        ],
      }],
      inventory: [],
    };
    const operations = {
      installedServers: [
        { serverItemId: 'server-1', definitionId: 'beginner-server', rackItemId: 'rack-1' },
        { serverItemId: 'server-2', definitionId: 'beginner-server', rackItemId: 'rack-2' },
        { serverItemId: 'server-3', definitionId: 'beginner-server', rackItemId: 'rack-2' },
        { serverItemId: 'server-4', definitionId: 'beginner-server', rackItemId: 'rack-2' },
      ],
    };

    expect(moveServerBetweenRacks(facilities, operations, catalog, { serverItemId: 'server-1', rackItemId: 'rack-2' }))
      .toEqual({ status: 'rejected', reason: 'insufficient-rack-u', facilities, operations });
  });

  it('sells an installed server directly without leaving an inventory intermediate state', () => {
    const facilities = {
      facilities: [{ id: 'home', definitionId: 'home', placedItems: [{ itemId: 'rack-1', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const }] }],
      inventory: [],
    };
    const operations = { installedServers: [{ serverItemId: 'server-1', definitionId: 'beginner-server', rackItemId: 'rack-1' }] };

    const result = sellServer(facilities, createCashState(100), operations, facilityCatalog, catalog, {
      serverItemId: 'server-1',
      date: { year: 2026, month: 1, day: 3, weekday: 'saturday' },
    });

    expect(result).toEqual(expect.objectContaining({
      status: 'success',
      facilities: expect.objectContaining({ inventory: [] }),
      operations: { installedServers: [] },
      cash: expect.objectContaining({ current: 550 }),
    }));
  });

  it('purchases a server into company inventory only when it can pay the full central cost', () => {
    const facilities = { facilities: [{ id: 'home', definitionId: 'home', placedItems: [] }], inventory: [] };
    const success = purchaseServer(facilities, createCashState(1_500), facilityCatalog, catalog, {
      itemId: 'server-1', definitionId: 'beginner-server', date: { year: 2026, month: 1, day: 3, weekday: 'saturday' },
    });
    const failure = purchaseServer(facilities, createCashState(899), facilityCatalog, catalog, {
      itemId: 'server-1', definitionId: 'beginner-server', date: { year: 2026, month: 1, day: 3, weekday: 'saturday' },
    });

    expect(success).toEqual(expect.objectContaining({ status: 'success', cash: expect.objectContaining({ current: 600 }), facilities: expect.objectContaining({ inventory: [{ id: 'server-1', definitionId: 'beginner-server' }] }) }));
    expect(failure).toEqual(expect.objectContaining({ status: 'rejected', reason: 'insufficient-cash', facilities, cash: createCashState(899) }));
  });

  it('purchases a catalogued rack only when it can pay its central cost', () => {
    const facilities = { facilities: [{ id: 'home', definitionId: 'home', placedItems: [] }], inventory: [] };
    const command = { itemId: 'rack-1', definitionId: 'server-rack', date: { year: 2026, month: 1, day: 3, weekday: 'saturday' } } as const;

    expect(purchaseServerRack(facilities, createCashState(400), facilityCatalog, catalog, command))
      .toEqual(expect.objectContaining({ status: 'success', cash: expect.objectContaining({ current: 0 }), facilities: expect.objectContaining({ inventory: [{ id: 'rack-1', definitionId: 'server-rack' }] }) }));
    expect(purchaseServerRack(facilities, createCashState(399), facilityCatalog, catalog, command))
      .toEqual({ status: 'rejected', reason: 'insufficient-cash', facilities, cash: createCashState(399) });
  });

  it('separates contract-reserved capacity from general customer capacity', () => {
    const operations = { installedServers: [{ serverItemId: 'server-1', definitionId: 'beginner-server', rackItemId: 'rack-1' }] };

    expect(getServerCapacityBreakdown(operations, catalog, 20)).toEqual({ total: 45, reservedForContracts: 20, availableForGeneralCustomers: 25, contractCapacityShortfall: 0 });
    expect(getServerCapacityBreakdown(operations, catalog, 46)).toEqual({ total: 45, reservedForContracts: 46, availableForGeneralCustomers: 0, contractCapacityShortfall: 1 });
  });

  it('applies additive percentage rewards to hardware capacity before additive flat rewards', () => {
    const operations = { installedServers: [{ serverItemId: 'server-1', definitionId: 'beginner-server', rackItemId: 'rack-1' }] };
    const bonuses = { serverCapacityPerDayFlat: 5, serverCapacityPercent: 20 };

    expect(getCompanyServerCapacityPerDay(operations, catalog, bonuses)).toBe(59);
    expect(getServerCapacityBreakdown(operations, catalog, 20, bonuses)).toEqual({
      total: 59,
      reservedForContracts: 20,
      availableForGeneralCustomers: 39,
      contractCapacityShortfall: 0,
    });
  });

  it('requires servers and racks to be cleared before releasing a facility', () => {
    const facilities = {
      facilities: [
        { id: 'home', definitionId: 'home', placedItems: [] },
        { id: 'office', definitionId: 'office', placedItems: [{ itemId: 'rack-office', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const }] },
      ],
      inventory: [],
    };
    const operations = { installedServers: [{ serverItemId: 'server-1', definitionId: 'beginner-server', rackItemId: 'rack-office' }] };
    const result = releaseFacilityWithServers(facilities, operations, createInitialGameState().workforce, facilityCatalog, { facilityId: 'office', confirmed: true });

    expect(result).toEqual(expect.objectContaining({ status: 'rejected', reason: 'facility-has-placed-equipment', facilities, operations }));
    expect(getCompanyServerCapacityPerDay(result.operations, catalog)).toBe(45);
    expect(getInstalledServerMonthlyElectricity(result.operations, catalog)).toBe(60);
  });

  it('does not let a rack be removed while it still contains installed servers', () => {
    const facilities = {
      facilities: [{ id: 'home', definitionId: 'home', placedItems: [{ itemId: 'rack-1', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const }] }],
      inventory: [],
    };
    const operations = { installedServers: [{ serverItemId: 'server-1', definitionId: 'beginner-server', rackItemId: 'rack-1' }] };

    expect(removeServerRack(facilities, operations, createInitialGameState().workforce, { facilityId: 'home', itemId: 'rack-1' }))
      .toEqual(expect.objectContaining({ status: 'rejected', reason: 'rack-has-installed-servers', facilities, operations }));
  });

  it('rejects a server catalog whose equipment definitions do not match the facility catalog', () => {
    const mismatchedFacilityCatalog = createFacilityCatalog({
      facilities: [{ id: 'home', visualKey: 'home', releasable: false, monthlyRent: 0, floorTiles: [{ x: 0, y: 0 }] }],
      inventoryItems: [
        { id: 'server-rack', kind: 'server-rack', visualKey: 'rack', purchaseCostContentId: 'equipment/server-rack', resaleValue: 200, footprint: { width: 1, height: 1 } },
        { id: 'beginner-server', kind: 'furniture', visualKey: 'chair', purchaseCostContentId: 'server/beginner' },
      ],
    }, costs);

    expect(() => createServerCatalog({
      personalPcCapacityPerDay: 15,
      racks: [{ definitionId: 'server-rack', totalU: 12 }],
      servers: [{ definitionId: 'beginner-server', requiredU: 4, capacityPerDay: 30, monthlyElectricity: 60 }],
    }, mismatchedFacilityCatalog)).toThrow('not a purchasable server');

    const rackWithoutPurchaseCost = createFacilityCatalog({
      facilities: [{ id: 'home', visualKey: 'home', releasable: false, monthlyRent: 0, floorTiles: [{ x: 0, y: 0 }] }],
      inventoryItems: [
        { id: 'server-rack', kind: 'server-rack', visualKey: 'rack', footprint: { width: 1, height: 1 } },
        { id: 'beginner-server', kind: 'server', visualKey: 'server', purchaseCostContentId: 'server/beginner' },
      ],
    }, costs);
    expect(() => createServerCatalog({
      personalPcCapacityPerDay: 15,
      racks: [{ definitionId: 'server-rack', totalU: 12 }],
      servers: [{ definitionId: 'beginner-server', requiredU: 4, capacityPerDay: 30, monthlyElectricity: 60 }],
    }, rackWithoutPurchaseCost)).toThrow('not a purchasable server-rack');
  });

  it('rejects purchases using a facility catalog other than the catalog validated by the server catalog', () => {
    const facilities = { facilities: [{ id: 'home', definitionId: 'home', placedItems: [] }], inventory: [] };
    const alternativeCatalog = createFacilityCatalog(
      {
        facilities: [{ id: 'home', visualKey: 'home', releasable: false, monthlyRent: 0, floorTiles: [{ x: 0, y: 0 }] }],
        inventoryItems: [
          { id: 'server-rack', kind: 'server-rack', visualKey: 'rack', purchaseCostContentId: 'equipment/server-rack', resaleValue: 100, footprint: { width: 1, height: 1 } },
          { id: 'beginner-server', kind: 'server', visualKey: 'server', purchaseCostContentId: 'server/beginner', resaleValue: 100 },
        ],
      },
      costs,
    );

    expect(purchaseServer(facilities, createCashState(1_500), alternativeCatalog, catalog, {
      itemId: 'server-1', definitionId: 'beginner-server', date: { year: 2026, month: 1, day: 3, weekday: 'saturday' },
    })).toEqual(expect.objectContaining({ status: 'rejected', reason: 'facility-catalog-mismatch' }));
  });
});
