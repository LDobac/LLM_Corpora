import type { CashState } from './Cash';
import {
  purchaseInventoryItem,
  removePlacedInventoryItem,
  sellInventoryItem,
  type FacilityCatalog,
  type FacilityManagementState,
} from './Facilities';
import type { GameDate } from './GameTime';
import type { WorkforceState } from './Workforce';
import type { ResearchPermanentBonuses } from './Research';

export interface ServerRackDefinition {
  readonly definitionId: string;
  readonly totalU: number;
}

export interface ServerDefinition {
  readonly definitionId: string;
  readonly requiredU: number;
  readonly capacityPerDay: number;
  readonly monthlyElectricity: number;
}

export interface ServerCatalog {
  /** The exact equipment/cost catalog cross-validated when this catalog was created. */
  readonly facilityCatalog: FacilityCatalog;
  readonly personalPcCapacityPerDay: number;
  readonly racksByDefinitionId: Readonly<Record<string, ServerRackDefinition>>;
  readonly serversByDefinitionId: Readonly<Record<string, ServerDefinition>>;
}

export interface InstalledServerState {
  readonly serverItemId: string;
  readonly definitionId: string;
  readonly rackItemId: string;
  /** 1-based first occupied rack unit. */
  readonly startU: number;
}

export interface ServerOperationsState {
  readonly installedServers: readonly InstalledServerState[];
}

export type ServerOperationResult =
  | { readonly status: 'success'; readonly facilities: FacilityManagementState; readonly operations: ServerOperationsState }
  | { readonly status: 'rejected'; readonly reason: string; readonly facilities: FacilityManagementState; readonly operations: ServerOperationsState };

export type ServerRackRemovalResult =
  | { readonly status: 'success'; readonly facilities: FacilityManagementState; readonly operations: ServerOperationsState; readonly workforce: WorkforceState }
  | { readonly status: 'rejected'; readonly reason: string; readonly facilities: FacilityManagementState; readonly operations: ServerOperationsState; readonly workforce: WorkforceState };

export type ServerPurchaseResult =
  | {
      readonly status: 'success';
      readonly facilities: FacilityManagementState;
      readonly cash: CashState;
    }
  | {
      readonly status: 'rejected';
      readonly reason: string;
      readonly facilities: FacilityManagementState;
      readonly cash: CashState;
    };

export type ServerSaleResult =
  | {
      readonly status: 'success';
      readonly facilities: FacilityManagementState;
      readonly cash: CashState;
      readonly operations: ServerOperationsState;
    }
  | {
      readonly status: 'rejected';
      readonly reason: string;
      readonly facilities: FacilityManagementState;
      readonly cash: CashState;
      readonly operations: ServerOperationsState;
    };

export function createServerCatalog(input: {
  readonly personalPcCapacityPerDay: number;
  readonly racks: readonly ServerRackDefinition[];
  readonly servers: readonly ServerDefinition[];
}, facilityCatalog: FacilityCatalog): ServerCatalog {
  validatePositive(input.personalPcCapacityPerDay, 'personal PC capacity');
  for (const rack of input.racks) {
    validatePositiveInteger(rack.totalU, `rack '${rack.definitionId}' U`);
    const itemDefinition = facilityCatalog.inventoryItemsById[rack.definitionId];
    if (itemDefinition?.kind !== 'server-rack' || itemDefinition.purchaseCostContentId === undefined) {
      throw new Error(`Server rack '${rack.definitionId}' is not a purchasable server-rack inventory definition.`);
    }
  }
  for (const server of input.servers) {
    validatePositiveInteger(server.requiredU, `server '${server.definitionId}' required U`);
    validatePositive(server.capacityPerDay, `server '${server.definitionId}' capacity`);
    if (!Number.isFinite(server.monthlyElectricity) || server.monthlyElectricity < 0) throw new Error(`Invalid server '${server.definitionId}' electricity.`);
    const itemDefinition = facilityCatalog.inventoryItemsById[server.definitionId];
    if (itemDefinition?.kind !== 'server' || itemDefinition.purchaseCostContentId === undefined) {
      throw new Error(`Server '${server.definitionId}' is not a purchasable server inventory definition.`);
    }
  }
  return Object.freeze({
    facilityCatalog,
    personalPcCapacityPerDay: input.personalPcCapacityPerDay,
    racksByDefinitionId: toByDefinitionId(input.racks),
    serversByDefinitionId: toByDefinitionId(input.servers),
  });
}

export function createServerOperationsState(): ServerOperationsState {
  return { installedServers: [] };
}

/**
 * Validates the persisted relationship between installed servers, placed racks,
 * and the catalogs that define their physical rack-unit intervals.
 */
export function assertValidServerOperationsState(
  facilities: FacilityManagementState,
  operations: ServerOperationsState,
  catalog: ServerCatalog,
): void {
  const seenServerItemIds = new Set<string>();
  const occupiedIntervalsByRack = new Map<string, Array<{
    readonly serverItemId: string;
    readonly startU: number;
    readonly endU: number;
  }>>();

  for (const installed of operations.installedServers) {
    if (seenServerItemIds.has(installed.serverItemId)) {
      throw new Error(`Duplicate installed server item '${installed.serverItemId}'.`);
    }
    seenServerItemIds.add(installed.serverItemId);
    if (facilities.inventory.some((item) => item.id === installed.serverItemId)) {
      throw new Error(`Installed server item '${installed.serverItemId}' is also present in inventory.`);
    }

    const serverDefinition = getInstalledServerDefinition(catalog, installed.definitionId);
    const serverEquipmentDefinition = catalog.facilityCatalog.inventoryItemsById[installed.definitionId];
    if (serverEquipmentDefinition?.kind !== 'server') {
      throw new Error(`Installed server '${installed.serverItemId}' is not catalogued server equipment.`);
    }
    if (!Number.isInteger(serverDefinition.requiredU) || serverDefinition.requiredU <= 0) {
      throw new Error(`Invalid installed server '${installed.serverItemId}' required U.`);
    }

    const rackMatches = facilities.facilities.flatMap((facility) =>
      facility.placedItems.filter((item) => item.itemId === installed.rackItemId));
    if (rackMatches.length === 0) {
      throw new Error(`Unknown installed server rack '${installed.rackItemId}'.`);
    }
    if (rackMatches.length > 1) {
      throw new Error(`Duplicate placed server rack item '${installed.rackItemId}'.`);
    }
    const rack = rackMatches[0]!;
    const rackEquipmentDefinition = catalog.facilityCatalog.inventoryItemsById[rack.definitionId];
    const rackDefinition = catalog.racksByDefinitionId[rack.definitionId];
    if (rackEquipmentDefinition?.kind !== 'server-rack' || rackDefinition === undefined) {
      throw new Error(`Placed item '${installed.rackItemId}' is not a catalogued server rack.`);
    }
    if (!Number.isInteger(rackDefinition.totalU) || rackDefinition.totalU <= 0) {
      throw new Error(`Invalid installed server rack '${installed.rackItemId}' total U.`);
    }

    const endU = installed.startU + serverDefinition.requiredU - 1;
    if (!Number.isInteger(installed.startU) || installed.startU < 1 || endU > rackDefinition.totalU) {
      throw new Error(`Invalid installed server '${installed.serverItemId}' U interval.`);
    }
    const occupiedIntervals = occupiedIntervalsByRack.get(installed.rackItemId) ?? [];
    const overlap = occupiedIntervals.find((interval) =>
      installed.startU <= interval.endU && interval.startU <= endU);
    if (overlap !== undefined) {
      throw new Error(`Installed servers '${overlap.serverItemId}' and '${installed.serverItemId}' overlap rack U.`);
    }
    occupiedIntervals.push({ serverItemId: installed.serverItemId, startU: installed.startU, endU });
    occupiedIntervalsByRack.set(installed.rackItemId, occupiedIntervals);
  }
}

export function installServerInRack(
  facilities: FacilityManagementState,
  operations: ServerOperationsState,
  catalog: ServerCatalog,
  command: { readonly serverItemId: string; readonly rackItemId: string; readonly startU: number },
): ServerOperationResult {
  assertValidServerOperationsState(facilities, operations, catalog);
  const serverItem = facilities.inventory.find((item) => item.id === command.serverItemId);
  const rack = findPlacedItem(facilities, command.rackItemId);
  const server = serverItem === undefined ? undefined : getLooseServerDefinition(catalog, serverItem);
  const rackDefinition = rack === undefined ? undefined : getCommandRackDefinition(catalog, rack);
  if (serverItem === undefined || server === undefined) return reject(facilities, operations, 'server-not-in-inventory');
  if (rack === undefined || rackDefinition === undefined) return reject(facilities, operations, 'rack-not-placed');
  if (operations.installedServers.some((item) => item.serverItemId === serverItem.id)) return reject(facilities, operations, 'server-already-installed');
  const placementRejection = getRackPlacementRejection(
    operations,
    catalog,
    rack.itemId,
    rackDefinition.totalU,
    server.requiredU,
    command.startU,
  );
  if (placementRejection !== null) return reject(facilities, operations, placementRejection);
  return {
    status: 'success',
    facilities: { ...facilities, inventory: facilities.inventory.filter((item) => item.id !== serverItem.id) },
    operations: {
      installedServers: [...operations.installedServers, {
        serverItemId: serverItem.id,
        definitionId: serverItem.definitionId,
        rackItemId: rack.itemId,
        startU: command.startU,
      }],
    },
  };
}

export function removeServerFromRack(
  facilities: FacilityManagementState,
  operations: ServerOperationsState,
  catalog: ServerCatalog,
  command: { readonly serverItemId: string },
): ServerOperationResult {
  assertValidServerOperationsState(facilities, operations, catalog);
  const installed = operations.installedServers.find((item) => item.serverItemId === command.serverItemId);
  if (installed === undefined || catalog.serversByDefinitionId[installed.definitionId] === undefined) return reject(facilities, operations, 'server-not-installed');
  return {
    status: 'success',
    facilities: { ...facilities, inventory: [...facilities.inventory, { id: installed.serverItemId, definitionId: installed.definitionId }] },
    operations: { installedServers: operations.installedServers.filter((item) => item.serverItemId !== installed.serverItemId) },
  };
}

/** Moves a server directly between racks so it never becomes loose inventory mid-command. */
export function moveServerBetweenRacks(
  facilities: FacilityManagementState,
  operations: ServerOperationsState,
  catalog: ServerCatalog,
  command: { readonly serverItemId: string; readonly rackItemId: string; readonly startU: number },
): ServerOperationResult {
  assertValidServerOperationsState(facilities, operations, catalog);
  const installed = operations.installedServers.find((item) => item.serverItemId === command.serverItemId);
  const server = installed === undefined ? undefined : catalog.serversByDefinitionId[installed.definitionId];
  if (installed === undefined || server === undefined) return reject(facilities, operations, 'server-not-installed');
  const rack = findPlacedItem(facilities, command.rackItemId);
  const rackDefinition = rack === undefined ? undefined : getCommandRackDefinition(catalog, rack);
  if (rack === undefined || rackDefinition === undefined) return reject(facilities, operations, 'rack-not-placed');
  if (installed.rackItemId === rack.itemId && installed.startU === command.startU) return reject(facilities, operations, 'same-server-slot');
  const placementRejection = getRackPlacementRejection(
    operations,
    catalog,
    rack.itemId,
    rackDefinition.totalU,
    server.requiredU,
    command.startU,
    installed.serverItemId,
  );
  if (placementRejection !== null) return reject(facilities, operations, placementRejection);
  return {
    status: 'success',
    facilities,
    operations: {
      installedServers: operations.installedServers.map((item) => item.serverItemId === installed.serverItemId
        ? { ...item, rackItemId: rack.itemId, startU: command.startU }
        : item),
    },
  };
}

/** Sells a loose or installed server as one domain command. */
export function sellServer(
  facilities: FacilityManagementState,
  cash: CashState,
  operations: ServerOperationsState,
  facilityCatalog: FacilityCatalog,
  serverCatalog: ServerCatalog,
  command: { readonly serverItemId: string; readonly date: GameDate },
): ServerSaleResult {
  const rejectSale = (reason: string): ServerSaleResult => ({ status: 'rejected', reason, facilities, cash, operations });
  assertValidServerOperationsState(facilities, operations, serverCatalog);
  if (facilityCatalog !== serverCatalog.facilityCatalog) return rejectSale('facility-catalog-mismatch');

  const loose = facilities.inventory.find((item) => item.id === command.serverItemId);
  const installed = operations.installedServers.find((item) => item.serverItemId === command.serverItemId);
  const definitionId = loose?.definitionId ?? installed?.definitionId;
  if (definitionId === undefined || serverCatalog.serversByDefinitionId[definitionId] === undefined
    || facilityCatalog.inventoryItemsById[definitionId]?.kind !== 'server') {
    return rejectSale('server-not-owned');
  }

  const saleFacilities = installed === undefined
    ? facilities
    : { ...facilities, inventory: [...facilities.inventory, { id: installed.serverItemId, definitionId: installed.definitionId }] };
  const saleOperations = installed === undefined
    ? operations
    : { installedServers: operations.installedServers.filter((item) => item.serverItemId !== installed.serverItemId) };
  const result = sellInventoryItem(saleFacilities, cash, facilityCatalog, { itemId: command.serverItemId, date: command.date });
  return result.status === 'success'
    ? { status: 'success', facilities: result.state, cash: result.cash, operations: saleOperations }
    : rejectSale(result.reason);
}

export function getCompanyServerCapacityPerDay(
  facilities: FacilityManagementState,
  operations: ServerOperationsState,
  catalog: ServerCatalog,
  bonuses: Pick<ResearchPermanentBonuses, 'serverCapacityPerDayFlat' | 'serverCapacityPercent'> = { serverCapacityPerDayFlat: 0, serverCapacityPercent: 0 },
): number {
  assertValidServerOperationsState(facilities, operations, catalog);
  validateNonNegative(bonuses.serverCapacityPerDayFlat, 'server capacity flat bonus');
  validateNonNegative(bonuses.serverCapacityPercent, 'server capacity percentage bonus');
  const hardwareCapacity = catalog.personalPcCapacityPerDay
    + operations.installedServers.reduce(
      (total, item) => total + getInstalledServerDefinition(catalog, item.definitionId).capacityPerDay,
      0,
    );
  return hardwareCapacity * (1 + bonuses.serverCapacityPercent / 100) + bonuses.serverCapacityPerDayFlat;
}

export function getInstalledServerMonthlyElectricity(
  facilities: FacilityManagementState,
  operations: ServerOperationsState,
  catalog: ServerCatalog,
): number {
  assertValidServerOperationsState(facilities, operations, catalog);
  return operations.installedServers.reduce(
    (total, item) => total + getInstalledServerDefinition(catalog, item.definitionId).monthlyElectricity,
    0,
  );
}

/** Reports the U capacity of a specific placed rack for the placement display. */
export function getRackCapacity(
  facilities: FacilityManagementState,
  operations: ServerOperationsState,
  catalog: ServerCatalog,
  rackItemId: string,
): { readonly totalU: number; readonly usedU: number; readonly remainingU: number } {
  assertValidServerOperationsState(facilities, operations, catalog);
  const rack = findPlacedItem(facilities, rackItemId);
  const rackDefinition = rack === undefined ? undefined : catalog.racksByDefinitionId[rack.definitionId];
  if (rackDefinition === undefined) throw new Error(`Unknown placed server rack '${rackItemId}'.`);
  const usedU = operations.installedServers
    .filter((item) => item.rackItemId === rackItemId)
    .reduce((total, item) => total + getInstalledServerDefinition(catalog, item.definitionId).requiredU, 0);
  return { totalU: rackDefinition.totalU, usedU, remainingU: rackDefinition.totalU - usedU };
}

/** Keeps contracted demand distinct from the capacity available to general customers. */
export function getServerCapacityBreakdown(
  facilities: FacilityManagementState,
  operations: ServerOperationsState,
  catalog: ServerCatalog,
  reservedForContracts: number,
  bonuses: Pick<ResearchPermanentBonuses, 'serverCapacityPerDayFlat' | 'serverCapacityPercent'> = { serverCapacityPerDayFlat: 0, serverCapacityPercent: 0 },
): {
  readonly total: number;
  readonly reservedForContracts: number;
  readonly availableForGeneralCustomers: number;
  readonly contractCapacityShortfall: number;
} {
  if (!Number.isFinite(reservedForContracts) || reservedForContracts < 0) {
    throw new Error('Reserved contract capacity must be a non-negative finite number.');
  }
  const total = getCompanyServerCapacityPerDay(facilities, operations, catalog, bonuses);
  return {
    total,
    reservedForContracts,
    availableForGeneralCustomers: Math.max(0, total - reservedForContracts),
    contractCapacityShortfall: Math.max(0, reservedForContracts - total),
  };
}

function validateNonNegative(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0) throw new Error(`Invalid ${label}.`);
}

/** Purchases only a server definition declared by the server catalog, using the facility catalog's central cost catalog. */
export function purchaseServer(
  facilities: FacilityManagementState,
  cash: CashState,
  facilityCatalog: FacilityCatalog,
  serverCatalog: ServerCatalog,
  command: { readonly itemId: string; readonly definitionId: string; readonly date: GameDate },
): ServerPurchaseResult {
  if (facilityCatalog !== serverCatalog.facilityCatalog) {
    return { status: 'rejected', reason: 'facility-catalog-mismatch', facilities, cash };
  }
  if (serverCatalog.serversByDefinitionId[command.definitionId] === undefined) {
    return { status: 'rejected', reason: 'unknown-server-definition', facilities, cash };
  }
  if (facilityCatalog.inventoryItemsById[command.definitionId]?.kind !== 'server') {
    return { status: 'rejected', reason: 'server-facility-definition-mismatch', facilities, cash };
  }
  const result = purchaseInventoryItem(facilities, cash, facilityCatalog.costs, facilityCatalog, command);
  return result.status === 'success'
    ? { status: 'success', facilities: result.state, cash: result.cash }
    : { status: 'rejected', reason: result.reason, facilities: result.state, cash: result.cash };
}

/** Purchases a catalogued server rack through the same central cost boundary as servers. */
export function purchaseServerRack(
  facilities: FacilityManagementState,
  cash: CashState,
  facilityCatalog: FacilityCatalog,
  serverCatalog: ServerCatalog,
  command: { readonly itemId: string; readonly definitionId: string; readonly date: GameDate },
): ServerPurchaseResult {
  if (facilityCatalog !== serverCatalog.facilityCatalog) {
    return { status: 'rejected', reason: 'facility-catalog-mismatch', facilities, cash };
  }
  if (serverCatalog.racksByDefinitionId[command.definitionId] === undefined || facilityCatalog.inventoryItemsById[command.definitionId]?.kind !== 'server-rack') {
    return { status: 'rejected', reason: 'unknown-server-rack-definition', facilities, cash };
  }
  const result = purchaseInventoryItem(facilities, cash, facilityCatalog.costs, facilityCatalog, command);
  return result.status === 'success'
    ? { status: 'success', facilities: result.state, cash: result.cash }
    : { status: 'rejected', reason: result.reason, facilities: result.state, cash: result.cash };
}

/** Prevents orphaned installed servers by requiring them to be removed before their rack. */
export function removeServerRack(
  facilities: FacilityManagementState,
  operations: ServerOperationsState,
  workforce: WorkforceState,
  serverCatalog: ServerCatalog,
  command: { readonly facilityId: string; readonly itemId: string },
): ServerRackRemovalResult {
  assertValidServerOperationsState(facilities, operations, serverCatalog);
  const result = removePlacedInventoryItem(facilities, operations, workforce, serverCatalog.facilityCatalog, command);
  if (result.status === 'success') {
    return { status: 'success', facilities: result.state, operations: result.operations, workforce: result.workforce };
  }
  if ('reason' in result) {
    return { status: 'rejected', reason: result.reason, facilities: result.state, operations: result.operations, workforce: result.workforce };
  }
  throw new Error('Removing a placed inventory item cannot require confirmation.');
}

function findPlacedItem(facilities: FacilityManagementState, itemId: string): { itemId: string; definitionId: string } | undefined {
  for (const facility of facilities.facilities) {
    const item = facility.placedItems.find((candidate) => candidate.itemId === itemId);
    if (item !== undefined) return item;
  }
  return undefined;
}

function toByDefinitionId<T extends { readonly definitionId: string }>(definitions: readonly T[]): Readonly<Record<string, T>> {
  const result: Record<string, T> = {};
  for (const definition of definitions) {
    if (definition.definitionId in result) throw new Error(`Duplicate server definition '${definition.definitionId}'.`);
    result[definition.definitionId] = Object.freeze({ ...definition });
  }
  return Object.freeze(result);
}

function validatePositive(value: number, label: string): void {
  if (!Number.isFinite(value) || value <= 0) throw new Error(`Invalid ${label}.`);
}

function validatePositiveInteger(value: number, label: string): void {
  if (!Number.isInteger(value) || value <= 0) throw new Error(`Invalid ${label}.`);
}

function getRackPlacementRejection(
  operations: ServerOperationsState,
  catalog: ServerCatalog,
  rackItemId: string,
  rackTotalU: number,
  requiredU: number,
  startU: number,
  ignoredServerItemId?: string,
): 'invalid-rack-u-range' | 'rack-u-overlap' | null {
  const endU = startU + requiredU - 1;
  if (!Number.isInteger(startU) || startU < 1 || endU > rackTotalU) return 'invalid-rack-u-range';

  const overlapsExistingServer = operations.installedServers.some((installed) => {
    if (installed.rackItemId !== rackItemId || installed.serverItemId === ignoredServerItemId) return false;
    const installedRequiredU = getInstalledServerDefinition(catalog, installed.definitionId).requiredU;
    const installedEndU = installed.startU + installedRequiredU - 1;
    return startU <= installedEndU && installed.startU <= endU;
  });
  return overlapsExistingServer ? 'rack-u-overlap' : null;
}

function getInstalledServerDefinition(catalog: ServerCatalog, definitionId: string): ServerDefinition {
  const definition = catalog.serversByDefinitionId[definitionId];
  if (definition === undefined) throw new Error(`Unknown installed server definition '${definitionId}'.`);
  return definition;
}

function getLooseServerDefinition(
  catalog: ServerCatalog,
  item: { readonly id: string; readonly definitionId: string },
): ServerDefinition | undefined {
  const equipmentDefinition = catalog.facilityCatalog.inventoryItemsById[item.definitionId];
  if (equipmentDefinition === undefined) {
    throw new Error(`Unknown inventory item definition '${item.definitionId}' for inventory item '${item.id}'.`);
  }
  if (equipmentDefinition.kind !== 'server') return undefined;

  const serverDefinition = catalog.serversByDefinitionId[item.definitionId];
  if (serverDefinition === undefined) {
    throw new Error(`Unknown server definition '${item.definitionId}' for inventory item '${item.id}'.`);
  }
  return serverDefinition;
}

function getCommandRackDefinition(
  catalog: ServerCatalog,
  item: { readonly itemId: string; readonly definitionId: string },
): ServerRackDefinition | undefined {
  const equipmentDefinition = catalog.facilityCatalog.inventoryItemsById[item.definitionId];
  if (equipmentDefinition === undefined) {
    throw new Error(`Unknown inventory item definition '${item.definitionId}' for placed item '${item.itemId}'.`);
  }
  if (equipmentDefinition.kind !== 'server-rack') return undefined;

  const rackDefinition = catalog.racksByDefinitionId[item.definitionId];
  if (rackDefinition === undefined) {
    throw new Error(`Unknown server rack definition '${item.definitionId}' for placed item '${item.itemId}'.`);
  }
  return rackDefinition;
}

function reject(facilities: FacilityManagementState, operations: ServerOperationsState, reason: string): ServerOperationResult {
  return { status: 'rejected', reason, facilities, operations };
}
