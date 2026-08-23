import { describe, expect, it } from 'vitest';
import {
  assertValidServerOperationsState,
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
  removeServerRack,
  removeServerFromRack,
  sellServer,
} from './ServerOperations';
import { createCashState } from './Cash';
import { createCostCatalog } from './CostCatalog';
import { createFacilityCatalog } from './Facilities';
import { createInitialGameState } from './GameState';
import * as serverOperationsDomain from './ServerOperations';

const costs = createCostCatalog([
  { contentId: 'equipment/server-rack', amount: 400 },
  { contentId: 'server/beginner', amount: 900 },
]);
const facilityCatalog = createFacilityCatalog(
  {
    facilities: [
      { id: 'home', visualKey: 'home', monthlyRent: 0, floorTiles: [{ x: 0, y: 0 }] },
      { id: 'office', visualKey: 'office', monthlyRent: 0, floorTiles: [{ x: 0, y: 0 }] },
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

it('does not expose a facility release server wrapper', () => {
  expect(serverOperationsDomain).not.toHaveProperty('releaseFacilityWithServers');
});

describe('server operations', () => {
  it('installs inventory servers only into placed racks with enough U and aggregates company capacity', () => {
    const state = {
      facilities: [
        { id: 'home', definitionId: 'home', placedItems: [{ itemId: 'rack-home', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const, placementPolicy: 'player-managed' as const }] },
        { id: 'office', definitionId: 'office', placedItems: [{ itemId: 'rack-office', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const, placementPolicy: 'player-managed' as const }] },
      ],
      inventory: [
        { id: 'server-1', definitionId: 'beginner-server' },
        { id: 'server-2', definitionId: 'beginner-server' },
      ],
    };
    const initial = createServerOperationsState();
    const first = installServerInRack(state, initial, catalog, { serverItemId: 'server-1', rackItemId: 'rack-home', startU: 1 });
    const second = installServerInRack(first.facilities, first.operations, catalog, { serverItemId: 'server-2', rackItemId: 'rack-office', startU: 5 });

    expect(second).toEqual(expect.objectContaining({ status: 'success' }));
    expect(getCompanyServerCapacityPerDay(second.facilities, second.operations, catalog)).toBe(75);
    expect(getInstalledServerMonthlyElectricity(second.facilities, second.operations, catalog)).toBe(120);
    expect(getRackCapacity(second.facilities, second.operations, catalog, 'rack-home')).toEqual({ totalU: 12, usedU: 4, remainingU: 8 });
    expect(second.operations.installedServers).toEqual([
      { serverItemId: 'server-1', definitionId: 'beginner-server', rackItemId: 'rack-home', startU: 1 },
      { serverItemId: 'server-2', definitionId: 'beginner-server', rackItemId: 'rack-office', startU: 5 },
    ]);
  });

  it('rejects non-integer or out-of-range U intervals without changing state', () => {
    const facilities = {
      facilities: [{ id: 'home', definitionId: 'home', placedItems: [{ itemId: 'rack-1', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const, placementPolicy: 'player-managed' as const }] }],
      inventory: [{ id: 'server-1', definitionId: 'beginner-server' }],
    };
    const operations = createServerOperationsState();

    for (const startU of [0, 1.5, 10]) {
      expect(installServerInRack(facilities, operations, catalog, { serverItemId: 'server-1', rackItemId: 'rack-1', startU }))
        .toEqual({ status: 'rejected', reason: 'invalid-rack-u-range', facilities, operations });
    }
  });

  it('rejects an overlapping U interval even when the rack has enough U in total', () => {
    const facilities = {
      facilities: [{ id: 'home', definitionId: 'home', placedItems: [{ itemId: 'rack-1', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const, placementPolicy: 'player-managed' as const }] }],
      inventory: [{ id: 'server-2', definitionId: 'beginner-server' }],
    };
    const operations = {
      installedServers: [{ serverItemId: 'server-1', definitionId: 'beginner-server', rackItemId: 'rack-1', startU: 5 }],
    };

    expect(installServerInRack(facilities, operations, catalog, { serverItemId: 'server-2', rackItemId: 'rack-1', startU: 7 }))
      .toEqual({ status: 'rejected', reason: 'rack-u-overlap', facilities, operations });
  });

  it('reuses an exact U gap after its installed server is removed', () => {
    const facilities = {
      facilities: [{ id: 'home', definitionId: 'home', placedItems: [{ itemId: 'rack-1', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const, placementPolicy: 'player-managed' as const }] }],
      inventory: [{ id: 'server-3', definitionId: 'beginner-server' }],
    };
    const operations = {
      installedServers: [
        { serverItemId: 'server-1', definitionId: 'beginner-server', rackItemId: 'rack-1', startU: 1 },
        { serverItemId: 'server-2', definitionId: 'beginner-server', rackItemId: 'rack-1', startU: 9 },
      ],
    };
    const removed = removeServerFromRack(facilities, operations, catalog, { serverItemId: 'server-1' });
    const installed = installServerInRack(removed.facilities, removed.operations, catalog, {
      serverItemId: 'server-3', rackItemId: 'rack-1', startU: 1,
    });

    expect(installed).toEqual(expect.objectContaining({
      status: 'success',
      operations: { installedServers: [
        { serverItemId: 'server-2', definitionId: 'beginner-server', rackItemId: 'rack-1', startU: 9 },
        { serverItemId: 'server-3', definitionId: 'beginner-server', rackItemId: 'rack-1', startU: 1 },
      ] },
    }));
  });

  it('rejects installation into an inventory rack and restores a removed rack U total', () => {
    const facilities = { facilities: [{ id: 'home', definitionId: 'home', placedItems: [{ itemId: 'rack-1', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const, placementPolicy: 'player-managed' as const }] }], inventory: [{ id: 'server-1', definitionId: 'beginner-server' }] };
    const operations = { installedServers: [{ serverItemId: 'server-2', definitionId: 'beginner-server', rackItemId: 'rack-1', startU: 1 }] };

    expect(installServerInRack(facilities, operations, catalog, { serverItemId: 'server-1', rackItemId: 'missing-rack', startU: 1 }))
      .toEqual({ status: 'rejected', reason: 'rack-not-placed', facilities, operations });
    const removed = removeServerFromRack(facilities, operations, catalog, { serverItemId: 'server-2' });
    expect(getRackCapacity(removed.facilities, removed.operations, catalog, 'rack-1')).toEqual({ totalU: 12, usedU: 0, remainingU: 12 });
  });

  it('keeps unknown command target ids as ordinary rejections when persisted state is valid', () => {
    const facilities = {
      facilities: [{ id: 'home', definitionId: 'home', placedItems: [{ itemId: 'rack-1', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const, placementPolicy: 'player-managed' as const }] }],
      inventory: [],
    };
    const operations = createServerOperationsState();
    const date = { year: 2026, month: 1, day: 3, weekday: 'saturday' as const };

    expect(installServerInRack(facilities, operations, catalog, { serverItemId: 'missing', rackItemId: 'rack-1', startU: 1 }))
      .toEqual({ status: 'rejected', reason: 'server-not-in-inventory', facilities, operations });
    expect(removeServerFromRack(facilities, operations, catalog, { serverItemId: 'missing' }))
      .toEqual({ status: 'rejected', reason: 'server-not-installed', facilities, operations });
    expect(moveServerBetweenRacks(facilities, operations, catalog, { serverItemId: 'missing', rackItemId: 'rack-1', startU: 1 }))
      .toEqual({ status: 'rejected', reason: 'server-not-installed', facilities, operations });
    expect(sellServer(facilities, createCashState(100), operations, facilityCatalog, catalog, { serverItemId: 'missing', date }))
      .toEqual({ status: 'rejected', reason: 'server-not-owned', facilities, cash: createCashState(100), operations });
  });

  it('fails fast when existing install targets reference definitions outside the facility catalog', () => {
    const operations = createServerOperationsState();
    const serverReferenceFacilities = {
      facilities: [{ id: 'home', definitionId: 'home', placedItems: [{ itemId: 'rack-1', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const, placementPolicy: 'player-managed' as const }] }],
      inventory: [{ id: 'server-1', definitionId: 'missing-server-definition' }],
    };
    expect(() => installServerInRack(serverReferenceFacilities, operations, catalog, {
      serverItemId: 'server-1', rackItemId: 'rack-1', startU: 1,
    })).toThrow("Unknown inventory item definition 'missing-server-definition' for inventory item 'server-1'.");

    const rackReferenceFacilities = {
      facilities: [{ id: 'home', definitionId: 'home', placedItems: [{ itemId: 'rack-broken', definitionId: 'missing-rack-definition', origin: { x: 0, y: 0 }, orientation: 'o000' as const, placementPolicy: 'player-managed' as const }] }],
      inventory: [{ id: 'server-1', definitionId: 'beginner-server' }],
    };
    expect(() => installServerInRack(rackReferenceFacilities, operations, catalog, {
      serverItemId: 'server-1', rackItemId: 'rack-broken', startU: 1,
    })).toThrow("Unknown inventory item definition 'missing-rack-definition' for placed item 'rack-broken'.");
  });

  it('fails fast when existing command targets have the right facility role but no server-catalog entry', () => {
    const expandedFacilityCatalog = createFacilityCatalog({
      facilities: [{ id: 'home', visualKey: 'home', monthlyRent: 0, floorTiles: [{ x: 0, y: 0 }, { x: 1, y: 0 }] }],
      inventoryItems: [
        { id: 'server-rack', kind: 'server-rack', visualKey: 'rack', purchaseCostContentId: 'equipment/server-rack', footprint: { width: 1, height: 1 } },
        { id: 'uncatalogued-rack', kind: 'server-rack', visualKey: 'rack', purchaseCostContentId: 'equipment/server-rack', footprint: { width: 1, height: 1 } },
        { id: 'beginner-server', kind: 'server', visualKey: 'server', purchaseCostContentId: 'server/beginner' },
        { id: 'uncatalogued-server', kind: 'server', visualKey: 'server', purchaseCostContentId: 'server/beginner' },
      ],
    }, costs);
    const restrictedCatalog = createServerCatalog({
      personalPcCapacityPerDay: 15,
      racks: [{ definitionId: 'server-rack', totalU: 12 }],
      servers: [{ definitionId: 'beginner-server', requiredU: 4, capacityPerDay: 30, monthlyElectricity: 60 }],
    }, expandedFacilityCatalog);
    const operations = createServerOperationsState();
    const serverFacilities = {
      facilities: [{ id: 'home', definitionId: 'home', placedItems: [{ itemId: 'rack-1', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const, placementPolicy: 'player-managed' as const }] }],
      inventory: [{ id: 'server-1', definitionId: 'uncatalogued-server' }],
    };
    expect(() => installServerInRack(serverFacilities, operations, restrictedCatalog, {
      serverItemId: 'server-1', rackItemId: 'rack-1', startU: 1,
    })).toThrow("Unknown server definition 'uncatalogued-server' for inventory item 'server-1'.");

    const rackFacilities = {
      facilities: [{ id: 'home', definitionId: 'home', placedItems: [
        { itemId: 'rack-1', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const, placementPolicy: 'player-managed' as const },
        { itemId: 'rack-broken', definitionId: 'uncatalogued-rack', origin: { x: 1, y: 0 }, orientation: 'o000' as const, placementPolicy: 'player-managed' as const },
      ] }],
      inventory: [],
    };
    const installed = { installedServers: [{ serverItemId: 'server-1', definitionId: 'beginner-server', rackItemId: 'rack-1', startU: 1 }] };
    expect(() => moveServerBetweenRacks(rackFacilities, installed, restrictedCatalog, {
      serverItemId: 'server-1', rackItemId: 'rack-broken', startU: 1,
    })).toThrow("Unknown server rack definition 'uncatalogued-rack' for placed item 'rack-broken'.");
  });

  it('returns removed servers to inventory and excludes inventory servers from capacity and electricity', () => {
    const facilities = {
      facilities: [{ id: 'home', definitionId: 'home', placedItems: [{ itemId: 'rack-1', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const, placementPolicy: 'player-managed' as const }] }],
      inventory: [],
    };
    const operations = { installedServers: [{ serverItemId: 'server-1', definitionId: 'beginner-server', rackItemId: 'rack-1', startU: 1 }] };
    const result = removeServerFromRack(facilities, operations, catalog, { serverItemId: 'server-1' });

    expect(result).toEqual(expect.objectContaining({ status: 'success' }));
    expect(getCompanyServerCapacityPerDay(result.facilities, result.operations, catalog)).toBe(15);
    expect(getInstalledServerMonthlyElectricity(result.facilities, result.operations, catalog)).toBe(0);
  });

  it('fails fast when installed state references a server definition outside the catalog', () => {
    const facilities = {
      facilities: [{
        id: 'home',
        definitionId: 'home',
        placedItems: [{
          itemId: 'rack-1',
          definitionId: 'server-rack',
          origin: { x: 0, y: 0 },
          orientation: 'o000' as const,
          placementPolicy: 'player-managed' as const,
        }],
      }],
      inventory: [],
    };
    const operations = {
      installedServers: [{
        serverItemId: 'orphan-server',
        definitionId: 'missing-server-definition',
        rackItemId: 'rack-1',
        startU: 1,
      }],
    };
    const expectedMessage = "Unknown installed server definition 'missing-server-definition'.";

    expect(() => getCompanyServerCapacityPerDay(facilities, operations, catalog)).toThrow(expectedMessage);
    expect(() => getInstalledServerMonthlyElectricity(facilities, operations, catalog)).toThrow(expectedMessage);
    expect(() => getRackCapacity(facilities, operations, catalog, 'rack-1')).toThrow(expectedMessage);
  });

  it('fails fast when persisted installed servers reference invalid racks or U intervals', () => {
    const facilities = {
      facilities: [{
        id: 'home',
        definitionId: 'home',
        placedItems: [
          { itemId: 'rack-1', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const, placementPolicy: 'player-managed' as const },
          { itemId: 'not-a-rack', definitionId: 'beginner-server', origin: { x: 1, y: 0 }, orientation: 'o000' as const, placementPolicy: 'player-managed' as const },
        ],
      }],
      inventory: [],
    };
    const installed = (rackItemId: string, startU: number) => ({
      installedServers: [{ serverItemId: 'server-1', definitionId: 'beginner-server', rackItemId, startU }],
    });

    const orphanedRackState = installed('missing-rack', 1);
    expect(() => assertValidServerOperationsState(facilities, orphanedRackState, catalog))
      .toThrow("Unknown installed server rack 'missing-rack'.");
    expect(() => getCompanyServerCapacityPerDay(facilities, orphanedRackState, catalog))
      .toThrow("Unknown installed server rack 'missing-rack'.");
    expect(() => getInstalledServerMonthlyElectricity(facilities, orphanedRackState, catalog))
      .toThrow("Unknown installed server rack 'missing-rack'.");
    expect(() => assertValidServerOperationsState(facilities, installed('not-a-rack', 1), catalog))
      .toThrow("Placed item 'not-a-rack' is not a catalogued server rack.");
    expect(() => assertValidServerOperationsState(facilities, installed('rack-1', 0), catalog))
      .toThrow("Invalid installed server 'server-1' U interval.");
    expect(() => assertValidServerOperationsState(facilities, installed('rack-1', 10), catalog))
      .toThrow("Invalid installed server 'server-1' U interval.");
  });

  it('fails fast when persisted installed servers duplicate ownership or overlap rack U', () => {
    const facilities = {
      facilities: [{
        id: 'home',
        definitionId: 'home',
        placedItems: [{ itemId: 'rack-1', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const, placementPolicy: 'player-managed' as const }],
      }],
      inventory: [],
    };

    expect(() => assertValidServerOperationsState(facilities, {
      installedServers: [
        { serverItemId: 'server-1', definitionId: 'beginner-server', rackItemId: 'rack-1', startU: 1 },
        { serverItemId: 'server-1', definitionId: 'beginner-server', rackItemId: 'rack-1', startU: 5 },
      ],
    }, catalog)).toThrow("Duplicate installed server item 'server-1'.");

    const overlappingState = {
      installedServers: [
        { serverItemId: 'server-1', definitionId: 'beginner-server', rackItemId: 'rack-1', startU: 1 },
        { serverItemId: 'server-2', definitionId: 'beginner-server', rackItemId: 'rack-1', startU: 4 },
      ],
    };
    expect(() => assertValidServerOperationsState(facilities, overlappingState, catalog))
      .toThrow("Installed servers 'server-1' and 'server-2' overlap rack U.");
    expect(() => getRackCapacity(facilities, overlappingState, catalog, 'rack-1'))
      .toThrow("Installed servers 'server-1' and 'server-2' overlap rack U.");
    expect(() => installServerInRack(facilities, overlappingState, catalog, {
      serverItemId: 'missing-server', rackItemId: 'missing-rack', startU: 1,
    })).toThrow("Installed servers 'server-1' and 'server-2' overlap rack U.");

    expect(() => assertValidServerOperationsState({
      ...facilities,
      inventory: [{ id: 'server-1', definitionId: 'beginner-server' }],
    }, {
      installedServers: [{ serverItemId: 'server-1', definitionId: 'beginner-server', rackItemId: 'rack-1', startU: 1 }],
    }, catalog)).toThrow("Installed server item 'server-1' is also present in inventory.");
  });

  it('moves an installed server atomically between placed racks with enough remaining U', () => {
    const facilities = {
      facilities: [{
        id: 'home',
        definitionId: 'home',
        placedItems: [
          { itemId: 'rack-1', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const, placementPolicy: 'player-managed' as const },
          { itemId: 'rack-2', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const, placementPolicy: 'player-managed' as const },
        ],
      }],
      inventory: [],
    };
    const operations = { installedServers: [{ serverItemId: 'server-1', definitionId: 'beginner-server', rackItemId: 'rack-1', startU: 1 }] };

    const result = moveServerBetweenRacks(facilities, operations, catalog, { serverItemId: 'server-1', rackItemId: 'rack-2', startU: 5 });

    expect(result).toEqual(expect.objectContaining({
      status: 'success',
      facilities,
      operations: { installedServers: [{ serverItemId: 'server-1', definitionId: 'beginner-server', rackItemId: 'rack-2', startU: 5 }] },
    }));
    expect(result.facilities.inventory).toEqual([]);
  });

  it('rejects an overlapping server move atomically without changing either state', () => {
    const facilities = {
      facilities: [{
        id: 'home',
        definitionId: 'home',
        placedItems: [
          { itemId: 'rack-1', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const, placementPolicy: 'player-managed' as const },
          { itemId: 'rack-2', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const, placementPolicy: 'player-managed' as const },
        ],
      }],
      inventory: [],
    };
    const operations = {
      installedServers: [
        { serverItemId: 'server-1', definitionId: 'beginner-server', rackItemId: 'rack-1', startU: 1 },
        { serverItemId: 'server-2', definitionId: 'beginner-server', rackItemId: 'rack-2', startU: 5 },
      ],
    };

    expect(moveServerBetweenRacks(facilities, operations, catalog, { serverItemId: 'server-1', rackItemId: 'rack-2', startU: 7 }))
      .toEqual({ status: 'rejected', reason: 'rack-u-overlap', facilities, operations });
    expect(moveServerBetweenRacks(facilities, operations, catalog, { serverItemId: 'server-1', rackItemId: 'rack-2', startU: 10 }))
      .toEqual({ status: 'rejected', reason: 'invalid-rack-u-range', facilities, operations });
  });

  it('repositions a server within the same rack while excluding its old interval from collision checks', () => {
    const facilities = {
      facilities: [{ id: 'home', definitionId: 'home', placedItems: [{ itemId: 'rack-1', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const, placementPolicy: 'player-managed' as const }] }],
      inventory: [],
    };
    const operations = {
      installedServers: [
        { serverItemId: 'server-1', definitionId: 'beginner-server', rackItemId: 'rack-1', startU: 1 },
        { serverItemId: 'server-2', definitionId: 'beginner-server', rackItemId: 'rack-1', startU: 9 },
      ],
    };

    expect(moveServerBetweenRacks(facilities, operations, catalog, { serverItemId: 'server-1', rackItemId: 'rack-1', startU: 5 }))
      .toEqual(expect.objectContaining({
        status: 'success',
        operations: { installedServers: [
          { serverItemId: 'server-1', definitionId: 'beginner-server', rackItemId: 'rack-1', startU: 5 },
          { serverItemId: 'server-2', definitionId: 'beginner-server', rackItemId: 'rack-1', startU: 9 },
        ] },
      }));
    expect(moveServerBetweenRacks(facilities, operations, catalog, { serverItemId: 'server-1', rackItemId: 'rack-1', startU: 1 }))
      .toEqual({ status: 'rejected', reason: 'same-server-slot', facilities, operations });
  });

  it('sells an installed server directly without leaving an inventory intermediate state', () => {
    const facilities = {
      facilities: [{ id: 'home', definitionId: 'home', placedItems: [{ itemId: 'rack-1', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const, placementPolicy: 'player-managed' as const }] }],
      inventory: [],
    };
    const operations = { installedServers: [{ serverItemId: 'server-1', definitionId: 'beginner-server', rackItemId: 'rack-1', startU: 1 }] };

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
    const operations = { installedServers: [{ serverItemId: 'server-1', definitionId: 'beginner-server', rackItemId: 'rack-1', startU: 1 }] };

    const facilities = { facilities: [{ id: 'home', definitionId: 'home', placedItems: [{ itemId: 'rack-1', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const, placementPolicy: 'player-managed' as const }] }], inventory: [] };

    expect(getServerCapacityBreakdown(facilities, operations, catalog, 20)).toEqual({ total: 45, reservedForContracts: 20, availableForGeneralCustomers: 25, contractCapacityShortfall: 0 });
    expect(getServerCapacityBreakdown(facilities, operations, catalog, 46)).toEqual({ total: 45, reservedForContracts: 46, availableForGeneralCustomers: 0, contractCapacityShortfall: 1 });
  });

  it('applies additive percentage rewards to hardware capacity before additive flat rewards', () => {
    const operations = { installedServers: [{ serverItemId: 'server-1', definitionId: 'beginner-server', rackItemId: 'rack-1', startU: 1 }] };
    const bonuses = { serverCapacityPerDayFlat: 5, serverCapacityPercent: 20 };
    const facilities = { facilities: [{ id: 'home', definitionId: 'home', placedItems: [{ itemId: 'rack-1', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const, placementPolicy: 'player-managed' as const }] }], inventory: [] };

    expect(getCompanyServerCapacityPerDay(facilities, operations, catalog, bonuses)).toBe(59);
    expect(getServerCapacityBreakdown(facilities, operations, catalog, 20, bonuses)).toEqual({
      total: 59,
      reservedForContracts: 20,
      availableForGeneralCustomers: 39,
      contractCapacityShortfall: 0,
    });
  });

  it('does not let a rack be removed while it still contains installed servers', () => {
    const facilities = {
      facilities: [{ id: 'home', definitionId: 'home', placedItems: [{ itemId: 'rack-1', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const, placementPolicy: 'player-managed' as const }] }],
      inventory: [],
    };
    const operations = { installedServers: [{ serverItemId: 'server-1', definitionId: 'beginner-server', rackItemId: 'rack-1', startU: 1 }] };

    expect(removeServerRack(facilities, operations, createInitialGameState().workforce, catalog, { facilityId: 'home', itemId: 'rack-1' }))
      .toEqual(expect.objectContaining({ status: 'rejected', reason: 'rack-has-installed-servers', facilities, operations }));
  });

  it('rejects a server catalog whose equipment definitions do not match the facility catalog', () => {
    const mismatchedFacilityCatalog = createFacilityCatalog({
      facilities: [{ id: 'home', visualKey: 'home', monthlyRent: 0, floorTiles: [{ x: 0, y: 0 }] }],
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
      facilities: [{ id: 'home', visualKey: 'home', monthlyRent: 0, floorTiles: [{ x: 0, y: 0 }] }],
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
        facilities: [{ id: 'home', visualKey: 'home', monthlyRent: 0, floorTiles: [{ x: 0, y: 0 }] }],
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
