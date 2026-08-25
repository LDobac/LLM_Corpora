import { CashChangeReason, attemptContentExpense, recordCashIncome, type CashState } from './Cash';
import { getContentCost, type CostCatalog } from './CostCatalog';
import type { GameDate } from './GameTime';
import type { ServerOperationsState } from './ServerOperations';
import type { WorkforceState } from './Workforce';

export interface TileCoordinate {
  readonly x: number;
  readonly y: number;
}

export interface TileFootprint {
  readonly width: number;
  readonly height: number;
}

/** Four-corner color field used to theme the empty space around a facility. */
export interface FacilityBackgroundGradient {
  readonly topLeft: number;
  readonly topRight: number;
  readonly bottomLeft: number;
  readonly bottomRight: number;
}

/** Semantic, data-defined glyph used by the in-world facility selector. */
export type FacilitySelectorIconId =
  | 'home-office'
  | 'city-office'
  | 'expanding-office'
  | 'data-center'
  | 'ocean-research'
  | 'space-compute';

/** Optional facility-authored ambient presentation capability. */
export type FacilityAmbientEffect = 'window-morning-light' | 'space-starfield';

/** A catalog-authored blocking fixture materialized when its facility is contracted. */
export interface FacilityFixedFixtureDefinition {
  readonly itemId: string;
  readonly definitionId: string;
  readonly origin: TileCoordinate;
  readonly orientation: FurnitureOrientation;
}

export interface FacilityDefinition {
  readonly id: string;
  /** UI label. Legacy/test fixtures may omit it and display the stable id. */
  readonly label?: string;
  readonly visualKey: string;
  /** Production content requires this; lightweight rule-test fixtures may omit it. */
  readonly selectorIcon?: FacilitySelectorIconId;
  /** Production content requires this; lightweight rule-test fixtures may omit it. */
  readonly backgroundGradient?: FacilityBackgroundGradient;
  /** Scene effects are selected by this semantic capability, never by facility ids or visual keys. */
  readonly ambientEffect?: FacilityAmbientEffect;
  readonly monthlyRent: number;
  /** Percentage applied only to servers installed in racks placed in this facility. */
  readonly serverCapacityPercentBonus?: number;
  readonly floorTiles: readonly TileCoordinate[];
  readonly fixedFixtures?: readonly FacilityFixedFixtureDefinition[];
  readonly contractCostContentId?: string;
}

export type InventoryItemKind = 'server' | 'server-rack' | 'furniture';
export type FurnitureOrientation = 'o000' | 'o090';
export type PlacementPolicy = 'fixed' | 'player-managed';
export type FixtureRole = 'founder-workstation';
export const DEFAULT_FURNITURE_ORIENTATION: FurnitureOrientation = 'o000';

export function isRotatableEquipmentKind(kind: InventoryItemKind): boolean {
  return kind === 'furniture' || kind === 'server-rack';
}

export interface InventoryItemRenderDefinition {
  /** Explicit development-fallback top-face color, encoded as 0xRRGGBB. */
  readonly color: number;
  /** Explicit development-fallback prism height in logical Phaser pixels. */
  readonly height: number;
}

export type WorkforceEffectDefinition =
  | { readonly type: 'research-seat' }
  | {
      readonly type: 'research-bonus';
      readonly rangeTiles: number;
      readonly researchPowerBonus: number;
      readonly distance: 'euclidean';
    };

export interface InventoryItemDefinition {
  readonly id: string;
  /** UI label. Legacy/test fixtures may omit it and display the stable id. */
  readonly label?: string;
  readonly kind: InventoryItemKind;
  readonly visualKey: string;
  readonly render?: InventoryItemRenderDefinition;
  readonly purchaseCostContentId?: string;
  readonly resaleValue?: number;
  readonly footprint?: TileFootprint;
  readonly workforceEffect?: WorkforceEffectDefinition;
  /** Optional semantic role consumed by projections without branching on a content id. */
  readonly fixtureRole?: FixtureRole;
}

export type PlaceableInventoryItemDefinition = InventoryItemDefinition & {
  readonly footprint: TileFootprint;
  readonly render: InventoryItemRenderDefinition;
};

export interface FacilityCatalogInput {
  readonly facilities: readonly FacilityDefinition[];
  readonly inventoryItems: readonly InventoryItemDefinition[];
}

export interface FacilityCatalog {
  readonly costs: CostCatalog;
  readonly facilitiesById: Readonly<Record<string, FacilityDefinition>>;
  readonly inventoryItemsById: Readonly<Record<string, InventoryItemDefinition>>;
}

export interface InventoryItemState {
  readonly id: string;
  readonly definitionId: string;
}

export interface PlacedInventoryItemState {
  readonly itemId: string;
  readonly definitionId: string;
  readonly origin: TileCoordinate;
  readonly orientation: FurnitureOrientation;
  readonly placementPolicy: PlacementPolicy;
}

export interface FacilityState {
  readonly id: string;
  readonly definitionId: string;
  readonly placedItems: readonly PlacedInventoryItemState[];
}

export interface FacilityManagementState {
  readonly facilities: readonly FacilityState[];
  readonly inventory: readonly InventoryItemState[];
}

export interface ContractFacilityCommand {
  readonly facilityId: string;
  readonly facilityDefinitionId: string;
  readonly date: GameDate;
}

export interface PurchaseInventoryItemCommand {
  readonly itemId: string;
  readonly definitionId: string;
  readonly date: GameDate;
}

export interface PlaceInventoryItemCommand {
  readonly itemId: string;
  readonly facilityId: string;
  readonly origin: TileCoordinate;
  readonly orientation?: FurnitureOrientation;
}

export interface PurchaseAndPlaceEquipmentCommand extends PlaceInventoryItemCommand {
  readonly definitionId: string;
  readonly date: GameDate;
}

export type MovePlacedInventoryItemCommand = PlaceInventoryItemCommand;

export function getOrientedFootprint(
  footprint: TileFootprint,
  orientation: FurnitureOrientation,
): TileFootprint {
  return orientation === 'o000'
    ? footprint
    : { width: footprint.height, height: footprint.width };
}

export interface TileFootprintPlacement {
  readonly origin: TileCoordinate;
  readonly footprint: TileFootprint;
}

export function getMinimumEuclideanTileDistanceSquared(
  left: TileFootprintPlacement,
  right: TileFootprintPlacement,
): number {
  let minimumDistanceSquared = Number.POSITIVE_INFINITY;
  for (let leftY = left.origin.y; leftY < left.origin.y + left.footprint.height; leftY += 1) {
    for (let leftX = left.origin.x; leftX < left.origin.x + left.footprint.width; leftX += 1) {
      for (let rightY = right.origin.y; rightY < right.origin.y + right.footprint.height; rightY += 1) {
        for (let rightX = right.origin.x; rightX < right.origin.x + right.footprint.width; rightX += 1) {
          const deltaX = leftX - rightX;
          const deltaY = leftY - rightY;
          minimumDistanceSquared = Math.min(minimumDistanceSquared, deltaX * deltaX + deltaY * deltaY);
        }
      }
    }
  }
  return minimumDistanceSquared;
}

export function isWithinEuclideanTileRange(
  left: TileFootprintPlacement,
  right: TileFootprintPlacement,
  rangeTiles: number,
): boolean {
  return getMinimumEuclideanTileDistanceSquared(left, right) <= rangeTiles * rangeTiles;
}

export type FacilityCashCommandResult =
  | { readonly status: 'success'; readonly state: FacilityManagementState; readonly cash: CashState }
  | {
      readonly status: 'rejected';
      readonly reason: string;
      readonly state: FacilityManagementState;
      readonly cash: CashState;
    };

export type FacilityCommandResult =
  | { readonly status: 'success'; readonly state: FacilityManagementState }
  | { readonly status: 'rejected'; readonly reason: string; readonly state: FacilityManagementState };

export type FacilityServerCommandResult =
  | { readonly status: 'success'; readonly state: FacilityManagementState; readonly operations: ServerOperationsState; readonly workforce: WorkforceState }
  | { readonly status: 'rejected'; readonly reason: string; readonly state: FacilityManagementState; readonly operations: ServerOperationsState; readonly workforce: WorkforceState };

export type FacilityEquipmentSaleResult =
  | { readonly status: 'success'; readonly state: FacilityManagementState; readonly cash: CashState; readonly operations: ServerOperationsState; readonly workforce: WorkforceState }
  | { readonly status: 'rejected'; readonly reason: string; readonly state: FacilityManagementState; readonly cash: CashState; readonly operations: ServerOperationsState; readonly workforce: WorkforceState };

export function createFacilityCatalog(input: FacilityCatalogInput, costs: CostCatalog): FacilityCatalog {
  for (const definition of input.facilities) {
    if (definition.label?.trim() === '' || definition.visualKey.trim() === '') throw new Error(`Invalid facility presentation '${definition.id}'.`);
    if (definition.ambientEffect !== undefined
      && definition.ambientEffect !== 'window-morning-light'
      && definition.ambientEffect !== 'space-starfield') throw new Error(`Invalid facility ambient effect '${definition.id}'.`);
    if (definition.backgroundGradient !== undefined) validateBackgroundGradient(definition.backgroundGradient, definition.id);
    if (!Number.isFinite(definition.monthlyRent) || definition.monthlyRent < 0) {
      throw new Error(`Invalid monthly rent for facility '${definition.id}'.`);
    }
    if (definition.serverCapacityPercentBonus !== undefined && (
      !Number.isFinite(definition.serverCapacityPercentBonus) || definition.serverCapacityPercentBonus < 0
    )) {
      throw new Error(`Invalid server capacity percentage bonus for facility '${definition.id}'.`);
    }
    validateTiles(definition.floorTiles, `facility '${definition.id}'`);
    if (definition.contractCostContentId !== undefined && getContentCost(costs, definition.contractCostContentId) === undefined) {
      throw new Error(`Missing contract cost for facility '${definition.id}'.`);
    }
  }
  for (const definition of input.inventoryItems) {
    if (definition.label?.trim() === '' || definition.visualKey.trim() === '') throw new Error(`Invalid item presentation '${definition.id}'.`);
    if (definition.footprint !== undefined) {
      validateFootprint(definition.footprint, `item '${definition.id}'`);
    }
    if (definition.render !== undefined && (!Number.isInteger(definition.render.color) || definition.render.color < 0 || definition.render.color > 0xffffff || !Number.isFinite(definition.render.height) || definition.render.height <= 0)) throw new Error(`Invalid render data for item '${definition.id}'.`);
    if (definition.resaleValue !== undefined && definition.purchaseCostContentId === undefined) {
      throw new Error(`Missing purchase cost for sellable item '${definition.id}'.`);
    }
    if (definition.purchaseCostContentId !== undefined) {
      const cost = getContentCost(costs, definition.purchaseCostContentId);
      if (cost === undefined) {
        throw new Error(`Missing purchase cost for item '${definition.id}'.`);
      }
      if (definition.resaleValue !== undefined && (!Number.isFinite(definition.resaleValue) || definition.resaleValue <= 0 || definition.resaleValue >= cost)) {
        throw new Error(`Invalid resale value for item '${definition.id}'.`);
      }
    }
    validateWorkforceEffect(definition);
    if (definition.fixtureRole !== undefined && (definition.kind !== 'furniture' || definition.footprint === undefined)) {
      throw new Error(`Invalid fixture role for item '${definition.id}'.`);
    }
  }
  validateFixedFixtures(input);
  return Object.freeze({
    costs,
    facilitiesById: createDefinitionsById(
      input.facilities.map((definition) => ({
        ...definition,
        ...(definition.backgroundGradient === undefined
          ? {}
          : { backgroundGradient: Object.freeze({ ...definition.backgroundGradient }) }),
        floorTiles: Object.freeze(definition.floorTiles.map((tile) => Object.freeze({ ...tile }))),
        ...(definition.fixedFixtures === undefined
          ? {}
          : {
              fixedFixtures: Object.freeze(definition.fixedFixtures.map((fixture) => Object.freeze({
                ...fixture,
                origin: Object.freeze({ ...fixture.origin }),
              }))),
            }),
      })),
    ),
    inventoryItemsById: createDefinitionsById(
      input.inventoryItems.map((definition) => ({
        ...definition,
        ...(definition.footprint === undefined
          ? {}
          : { footprint: Object.freeze({ ...definition.footprint }) }),
        ...(definition.render === undefined
          ? {}
          : { render: Object.freeze({ ...definition.render }) }),
        ...(definition.workforceEffect === undefined
          ? {}
          : { workforceEffect: Object.freeze({ ...definition.workforceEffect }) }),
      })),
    ),
  });
}

export function createFacilityManagementState(homeDefinitionId: string): FacilityManagementState {
  return {
    facilities: [{ id: homeDefinitionId, definitionId: homeDefinitionId, placedItems: [] }],
    inventory: [],
  };
}

export function contractFacility(
  state: FacilityManagementState,
  cash: CashState,
  costs: CostCatalog,
  catalog: FacilityCatalog,
  command: ContractFacilityCommand,
): FacilityCashCommandResult {
  const definition = catalog.facilitiesById[command.facilityDefinitionId];
  if (costs !== catalog.costs) {
    return rejectCashCommand(state, cash, 'cost-catalog-mismatch');
  }
  if (definition === undefined) {
    return rejectCashCommand(state, cash, 'unknown-facility');
  }
  if (state.facilities.some((facility) => facility.definitionId === definition.id)) {
    return rejectCashCommand(state, cash, 'facility-already-contracted');
  }
  if (state.facilities.some((facility) => facility.id === command.facilityId)) {
    return rejectCashCommand(state, cash, 'facility-id-already-used');
  }
  if (definition.contractCostContentId === undefined) {
    return rejectCashCommand(state, cash, 'facility-not-contractable');
  }
  if ((definition.fixedFixtures ?? []).some((fixture) => hasInventoryItem(state, fixture.itemId))) {
    return rejectCashCommand(state, cash, 'inventory-item-id-already-used');
  }

  const expense = attemptContentExpense(cash, costs, {
    date: command.date,
    reason: CashChangeReason.FacilityContract,
    contentId: definition.contractCostContentId,
  });
  if (expense.status === 'rejected') {
    return { ...expense, state };
  }

  return {
    status: 'success',
    cash: expense.cash,
    state: {
      ...state,
      facilities: [
        ...state.facilities,
        {
          id: command.facilityId,
          definitionId: definition.id,
          placedItems: (definition.fixedFixtures ?? []).map((fixture) => ({
            itemId: fixture.itemId,
            definitionId: fixture.definitionId,
            origin: { ...fixture.origin },
            orientation: fixture.orientation,
            placementPolicy: 'fixed',
          })),
        },
      ],
    },
  };
}

export function purchaseInventoryItem(
  state: FacilityManagementState,
  cash: CashState,
  costs: CostCatalog,
  catalog: FacilityCatalog,
  command: PurchaseInventoryItemCommand,
): FacilityCashCommandResult {
  const definition = catalog.inventoryItemsById[command.definitionId];
  if (costs !== catalog.costs) {
    return rejectCashCommand(state, cash, 'cost-catalog-mismatch');
  }
  if (definition === undefined || definition.purchaseCostContentId === undefined) {
    return rejectCashCommand(state, cash, 'unknown-purchasable-item');
  }
  if (hasInventoryItem(state, command.itemId)) {
    return rejectCashCommand(state, cash, 'inventory-item-id-already-used');
  }

  const expense = attemptContentExpense(cash, costs, {
    date: command.date,
    reason: CashChangeReason.Purchase,
    contentId: definition.purchaseCostContentId,
  });
  if (expense.status === 'rejected') {
    return { ...expense, state };
  }

  return {
    status: 'success',
    cash: expense.cash,
    state: {
      ...state,
      inventory: [...state.inventory, { id: command.itemId, definitionId: definition.id }],
    },
  };
}

/** Narrows a catalog entry for render projections and rejects incomplete content instead of inventing defaults. */
export function getPlaceableInventoryItemDefinition(
  catalog: FacilityCatalog,
  definitionId: string,
): PlaceableInventoryItemDefinition {
  const definition = catalog.inventoryItemsById[definitionId];
  if (definition === undefined) throw new Error(`Unknown inventory item definition '${definitionId}'.`);
  if (definition.footprint === undefined) throw new Error(`Inventory item '${definitionId}' is not placeable.`);
  if (definition.render === undefined) throw new Error(`Missing render data for placeable item '${definitionId}'.`);
  return definition as PlaceableInventoryItemDefinition;
}

/** Atomically creates and pays for furniture or a rack after its final placement is valid. */
export function purchaseAndPlaceEquipment(
  state: FacilityManagementState,
  cash: CashState,
  costs: CostCatalog,
  catalog: FacilityCatalog,
  command: PurchaseAndPlaceEquipmentCommand,
): FacilityCashCommandResult {
  const definition = catalog.inventoryItemsById[command.definitionId];
  const facility = state.facilities.find((candidate) => candidate.id === command.facilityId);
  if (costs !== catalog.costs) return rejectCashCommand(state, cash, 'cost-catalog-mismatch');
  if (definition === undefined || definition.purchaseCostContentId === undefined) return rejectCashCommand(state, cash, 'unknown-purchasable-item');
  if (definition.kind === 'server' || definition.footprint === undefined) return rejectCashCommand(state, cash, 'item-not-placeable-equipment');
  if (hasInventoryItem(state, command.itemId)) return rejectCashCommand(state, cash, 'inventory-item-id-already-used');
  if (facility === undefined) return rejectCashCommand(state, cash, 'unknown-facility');
  const facilityDefinition = getFacilityDefinitionForState(catalog, facility);

  const orientation = command.orientation ?? DEFAULT_FURNITURE_ORIENTATION;
  if (orientation !== DEFAULT_FURNITURE_ORIENTATION && !isRotatableEquipmentKind(definition.kind)) return rejectCashCommand(state, cash, 'item-not-rotatable');
  if (!canOccupy(facility, facilityDefinition, catalog, getOrientedFootprint(definition.footprint, orientation), command.origin)) {
    return rejectCashCommand(state, cash, 'invalid-placement');
  }

  const expense = attemptContentExpense(cash, costs, {
    date: command.date,
    reason: CashChangeReason.Purchase,
    contentId: definition.purchaseCostContentId,
  });
  if (expense.status === 'rejected') return { ...expense, state };

  return {
    status: 'success',
    cash: expense.cash,
    state: {
      ...state,
      facilities: state.facilities.map((candidate) => candidate.id === facility.id
        ? {
            ...candidate,
            placedItems: [...candidate.placedItems, {
              itemId: command.itemId,
              definitionId: definition.id,
              origin: command.origin,
              orientation,
              placementPolicy: 'player-managed',
            }],
          }
        : candidate),
    },
  };
}

export function placeInventoryItem(
  state: FacilityManagementState,
  catalog: FacilityCatalog,
  command: PlaceInventoryItemCommand,
): FacilityCommandResult {
  const item = state.inventory.find((candidate) => candidate.id === command.itemId);
  if (item === undefined) {
    return rejectCommand(state, 'item-not-in-inventory');
  }
  const facility = state.facilities.find((candidate) => candidate.id === command.facilityId);
  if (facility === undefined) {
    return rejectCommand(state, 'unknown-facility');
  }
  const facilityDefinition = getFacilityDefinitionForState(catalog, facility);
  const definition = getRequiredInventoryItemDefinition(catalog, item, `inventory item '${item.id}'`);
  if (definition.footprint === undefined) {
    return rejectCommand(state, 'item-not-placeable');
  }
  const orientation = command.orientation ?? DEFAULT_FURNITURE_ORIENTATION;
  if (orientation !== DEFAULT_FURNITURE_ORIENTATION && !isRotatableEquipmentKind(definition.kind)) {
    return rejectCommand(state, 'item-not-rotatable');
  }
  const footprint = getOrientedFootprint(definition.footprint, orientation);
  if (!canOccupy(facility, facilityDefinition, catalog, footprint, command.origin)) {
    return rejectCommand(state, 'invalid-placement');
  }

  return {
    status: 'success',
    state: {
      facilities: state.facilities.map((candidate) =>
        candidate.id === facility.id
          ? {
              ...candidate,
              placedItems: [
                ...candidate.placedItems,
                { itemId: item.id, definitionId: item.definitionId, origin: command.origin, orientation, placementPolicy: 'player-managed' },
              ],
            }
          : candidate,
      ),
      inventory: state.inventory.filter((candidate) => candidate.id !== item.id),
    },
  };
}

export function movePlacedInventoryItem(
  state: FacilityManagementState,
  catalog: FacilityCatalog,
  command: MovePlacedInventoryItemCommand,
): FacilityCommandResult {
  const targetFacility = state.facilities.find((candidate) => candidate.id === command.facilityId);
  const sourceFacility = state.facilities.find((candidate) => candidate.placedItems.some((item) => item.itemId === command.itemId));
  const placedItem = sourceFacility?.placedItems.find((candidate) => candidate.itemId === command.itemId);
  if (targetFacility === undefined || sourceFacility === undefined || placedItem === undefined) {
    return rejectCommand(state, 'unknown-placed-item');
  }
  getFacilityDefinitionForState(catalog, sourceFacility);
  const definition = getPlacedInventoryItemDefinition(catalog, placedItem);
  const facilityDefinition = getFacilityDefinitionForState(catalog, targetFacility);
  if (placedItem.placementPolicy === 'fixed') {
    return rejectCommand(state, 'fixed-item-cannot-be-moved');
  }
  const orientation = command.orientation ?? placedItem.orientation;
  if (orientation !== DEFAULT_FURNITURE_ORIENTATION && !isRotatableEquipmentKind(definition.kind)) {
    return rejectCommand(state, 'item-not-rotatable');
  }
  const targetWithoutMovingItem = {
    ...targetFacility,
    placedItems: targetFacility.placedItems.filter((candidate) => candidate.itemId !== placedItem.itemId),
  };
  if (!canOccupy(targetWithoutMovingItem, facilityDefinition, catalog, getOrientedFootprint(definition.footprint, orientation), command.origin)) {
    return rejectCommand(state, 'invalid-placement');
  }

  return {
    status: 'success',
    state: {
      ...state,
      facilities: state.facilities.map((candidate) => {
        if (candidate.id === sourceFacility.id && candidate.id === targetFacility.id) {
          return { ...candidate, placedItems: candidate.placedItems.map((item) => item.itemId === placedItem.itemId ? { ...item, origin: command.origin, orientation } : item) };
        }
        if (candidate.id === sourceFacility.id) {
          return { ...candidate, placedItems: candidate.placedItems.filter((item) => item.itemId !== placedItem.itemId) };
        }
        if (candidate.id === targetFacility.id) {
          return { ...candidate, placedItems: [...candidate.placedItems, { ...placedItem, origin: command.origin, orientation }] };
        }
        return candidate;
      }),
    },
  };
}

export function isFacilityPlacementValid(
  state: FacilityManagementState,
  catalog: FacilityCatalog,
  command: PlaceInventoryItemCommand,
): boolean {
  if (state.inventory.some((item) => item.id === command.itemId)) {
    return placeInventoryItem(state, catalog, command).status === 'success';
  }
  return movePlacedInventoryItem(state, catalog, {
    itemId: command.itemId,
    facilityId: command.facilityId,
    origin: command.origin,
  }).status === 'success';
}

export function getValidFacilityPlacementOrigins(
  state: FacilityManagementState,
  catalog: FacilityCatalog,
  command: Omit<PlaceInventoryItemCommand, 'origin'>,
): readonly TileCoordinate[] {
  const facility = state.facilities.find((candidate) => candidate.id === command.facilityId);
  if (facility === undefined) return [];

  const inventoryItem = state.inventory.find((candidate) => candidate.id === command.itemId);
  const sourceFacility = inventoryItem === undefined
    ? state.facilities.find((candidate) => candidate.placedItems.some((item) => item.itemId === command.itemId))
    : undefined;
  const placedItem = sourceFacility?.placedItems.find((candidate) => candidate.itemId === command.itemId);
  if (inventoryItem === undefined && placedItem === undefined) return [];

  const facilityDefinition = getFacilityDefinitionForState(catalog, facility);
  if (sourceFacility !== undefined) getFacilityDefinitionForState(catalog, sourceFacility);
  const itemDefinition = inventoryItem === undefined
    ? getPlacedInventoryItemDefinition(catalog, placedItem!)
    : getRequiredInventoryItemDefinition(catalog, inventoryItem, `inventory item '${inventoryItem.id}'`);
  if (itemDefinition.footprint === undefined || placedItem?.placementPolicy === 'fixed') return [];

  const orientation = command.orientation ?? placedItem?.orientation ?? DEFAULT_FURNITURE_ORIENTATION;
  if (inventoryItem !== undefined && orientation !== DEFAULT_FURNITURE_ORIENTATION && !isRotatableEquipmentKind(itemDefinition.kind)) return [];

  const footprint = getOrientedFootprint(itemDefinition.footprint, orientation);
  const allowedTiles = new Set(facilityDefinition.floorTiles.map(tileKey));
  const occupied = new Set(getOccupiedTileKeys(facility, catalog, placedItem?.itemId));

  return facilityDefinition.floorTiles.filter((origin) => occupiedTiles(footprint, origin).every(
    (tile) => allowedTiles.has(tileKey(tile)) && !occupied.has(tileKey(tile)),
  ));
}

/** Lists valid preview origins before a furniture or rack instance exists. */
export function getValidFacilityPlacementOriginsForDefinition(
  state: FacilityManagementState,
  catalog: FacilityCatalog,
  command: { readonly facilityId: string; readonly definitionId: string; readonly orientation?: FurnitureOrientation },
): readonly TileCoordinate[] {
  const facility = state.facilities.find((candidate) => candidate.id === command.facilityId);
  const itemDefinition = catalog.inventoryItemsById[command.definitionId];
  if (facility === undefined || itemDefinition?.footprint === undefined || itemDefinition.kind === 'server') return [];
  const facilityDefinition = getFacilityDefinitionForState(catalog, facility);
  const orientation = command.orientation ?? DEFAULT_FURNITURE_ORIENTATION;
  if (orientation !== DEFAULT_FURNITURE_ORIENTATION && !isRotatableEquipmentKind(itemDefinition.kind)) return [];
  const footprint = getOrientedFootprint(itemDefinition.footprint, orientation);
  const allowedTiles = new Set(facilityDefinition.floorTiles.map(tileKey));
  const occupied = new Set(getOccupiedTileKeys(facility, catalog));
  return facilityDefinition.floorTiles.filter((origin) => occupiedTiles(footprint, origin).every(
    (tile) => allowedTiles.has(tileKey(tile)) && !occupied.has(tileKey(tile)),
  ));
}

export function removePlacedInventoryItem(
  state: FacilityManagementState,
  operations: ServerOperationsState,
  workforce: WorkforceState,
  catalog: FacilityCatalog,
  command: { readonly facilityId: string; readonly itemId: string },
): FacilityServerCommandResult {
  const facility = state.facilities.find((candidate) => candidate.id === command.facilityId);
  const placedItem = facility?.placedItems.find((candidate) => candidate.itemId === command.itemId);
  if (facility === undefined || placedItem === undefined) {
    return rejectServerCommand(state, operations, workforce, 'unknown-placed-item');
  }
  getFacilityDefinitionForState(catalog, facility);
  getPlacedInventoryItemDefinition(catalog, placedItem);
  if (placedItem.placementPolicy === 'fixed') {
    return rejectServerCommand(state, operations, workforce, 'fixed-item-cannot-be-removed');
  }
  if (operations.installedServers.some((server) => server.rackItemId === command.itemId)) {
    return rejectServerCommand(state, operations, workforce, 'rack-has-installed-servers');
  }
  if (workforce.researchers.some((researcher) => researcher.assignment?.seatItemId === placedItem.itemId)) {
    return rejectServerCommand(state, operations, workforce, 'research-seat-occupied');
  }

  return {
    status: 'success',
    state: {
      facilities: state.facilities.map((candidate) =>
        candidate.id === facility.id
          ? {
              ...candidate,
              placedItems: candidate.placedItems.filter((item) => item.itemId !== placedItem.itemId),
            }
          : candidate,
      ),
      inventory: [
        ...state.inventory,
        { id: placedItem.itemId, definitionId: placedItem.definitionId },
      ],
    },
    operations,
    workforce,
  };
}

export function sellInventoryItem(
  state: FacilityManagementState,
  cash: CashState,
  catalog: FacilityCatalog,
  command: { readonly itemId: string; readonly date: GameDate },
): FacilityCashCommandResult {
  const item = state.inventory.find((candidate) => candidate.id === command.itemId);
  if (item === undefined) {
    return rejectCashCommand(state, cash, 'item-not-sellable');
  }
  const definition = getRequiredInventoryItemDefinition(catalog, item, `inventory item '${item.id}'`);
  if (definition.resaleValue === undefined) {
    return rejectCashCommand(state, cash, 'item-not-sellable');
  }

  return {
    status: 'success',
    state: { ...state, inventory: state.inventory.filter((candidate) => candidate.id !== item.id) },
    cash: recordCashIncome(cash, {
      date: command.date,
      amount: definition.resaleValue,
      reason: CashChangeReason.EquipmentSale,
      contentId: definition.id,
    }),
  };
}

/** Sells player-managed placed furniture or racks directly; servers keep using company inventory. */
export function sellPlacedEquipment(
  state: FacilityManagementState,
  cash: CashState,
  operations: ServerOperationsState,
  workforce: WorkforceState,
  catalog: FacilityCatalog,
  command: { readonly itemId: string; readonly date: GameDate },
): FacilityEquipmentSaleResult {
  const facility = state.facilities.find((candidate) => candidate.placedItems.some((item) => item.itemId === command.itemId));
  const item = facility?.placedItems.find((candidate) => candidate.itemId === command.itemId);
  const reject = (reason: string): FacilityEquipmentSaleResult => ({ status: 'rejected', reason, state, cash, operations, workforce });
  if (facility === undefined || item === undefined) return reject('item-not-sellable');
  getFacilityDefinitionForState(catalog, facility);
  const definition = getPlacedInventoryItemDefinition(catalog, item);
  if (definition.kind === 'server' || definition.resaleValue === undefined) return reject('item-not-sellable');
  if (item.placementPolicy === 'fixed') return reject('fixed-item-cannot-be-sold');
  if (operations.installedServers.some((server) => server.rackItemId === item.itemId)) return reject('rack-has-installed-servers');
  if (workforce.researchers.some((researcher) => researcher.assignment?.seatItemId === item.itemId)) return reject('research-seat-occupied');

  return {
    status: 'success',
    state: {
      ...state,
      facilities: state.facilities.map((candidate) => candidate.id === facility.id
        ? { ...candidate, placedItems: candidate.placedItems.filter((placed) => placed.itemId !== item.itemId) }
        : candidate),
    },
    cash: recordCashIncome(cash, {
      date: command.date,
      amount: definition.resaleValue,
      reason: CashChangeReason.EquipmentSale,
      contentId: definition.id,
    }),
    operations,
    workforce,
  };
}

function createDefinitionsById<T extends { readonly id: string }>(
  definitions: readonly T[],
): Readonly<Record<string, T>> {
  const byId: Record<string, T> = {};
  for (const definition of definitions) {
    if (definition.id in byId) {
      throw new Error(`Duplicate definition '${definition.id}'.`);
    }
    byId[definition.id] = Object.freeze({ ...definition });
  }
  return Object.freeze(byId);
}

function hasInventoryItem(state: FacilityManagementState, itemId: string): boolean {
  return state.inventory.some((item) => item.id === itemId) || state.facilities.some((facility) =>
    facility.placedItems.some((item) => item.itemId === itemId),
  );
}

function canOccupy(
  facility: FacilityState,
  definition: FacilityDefinition,
  catalog: FacilityCatalog,
  footprint: TileFootprint,
  origin: TileCoordinate,
): boolean {
  const requestedTiles = occupiedTiles(footprint, origin);
  const allowedTiles = new Set(definition.floorTiles.map(tileKey));
  const occupied = new Set(getOccupiedTileKeys(facility, catalog));
  if (requestedTiles.some((tile) => !allowedTiles.has(tileKey(tile)))) {
    return false;
  }
  return requestedTiles.every((tile) => !occupied.has(tileKey(tile)));
}

type PlacedInventoryItemDefinition = InventoryItemDefinition & {
  readonly footprint: TileFootprint;
};

function getFacilityDefinitionForState(
  catalog: FacilityCatalog,
  facility: FacilityState,
): FacilityDefinition {
  const definition = catalog.facilitiesById[facility.definitionId];
  if (definition === undefined) {
    throw new Error(`Unknown facility definition '${facility.definitionId}' for facility '${facility.id}'.`);
  }
  return definition;
}

function assertValidPlacedInventoryItemState(item: PlacedInventoryItemState): void {
  if (item.placementPolicy !== 'fixed' && item.placementPolicy !== 'player-managed') {
    throw new Error(`Invalid placement policy for placed item '${item.itemId}'.`);
  }
  if (item.orientation !== 'o000' && item.orientation !== 'o090') {
    throw new Error(`Invalid orientation for placed item '${item.itemId}'.`);
  }
}

function getPlacedInventoryItemDefinition(
  catalog: FacilityCatalog,
  item: PlacedInventoryItemState,
): PlacedInventoryItemDefinition {
  assertValidPlacedInventoryItemState(item);
  const definition = getRequiredInventoryItemDefinition(catalog, item, `placed item '${item.itemId}'`);
  if (definition.footprint === undefined) {
    throw new Error(`Non-placeable inventory item definition '${item.definitionId}' for placed item '${item.itemId}'.`);
  }
  return definition as PlacedInventoryItemDefinition;
}

function getRequiredInventoryItemDefinition(
  catalog: FacilityCatalog,
  item: { readonly definitionId: string },
  referenceLabel: string,
): InventoryItemDefinition {
  const definition = catalog.inventoryItemsById[item.definitionId];
  if (definition === undefined) {
    throw new Error(`Unknown inventory item definition '${item.definitionId}' for ${referenceLabel}.`);
  }
  return definition;
}

function getOccupiedTileKeys(
  facility: FacilityState,
  catalog: FacilityCatalog,
  excludedItemId?: string,
): readonly string[] {
  return facility.placedItems.flatMap((placed) => {
    if (placed.itemId === excludedItemId) return [];
    const definition = getPlacedInventoryItemDefinition(catalog, placed);
    return occupiedTiles(
      getOrientedFootprint(definition.footprint, placed.orientation),
      placed.origin,
    ).map(tileKey);
  });
}

function occupiedTiles(footprint: TileFootprint, origin: TileCoordinate): TileCoordinate[] {
  return Array.from({ length: footprint.width * footprint.height }, (_, index) => ({
    x: origin.x + (index % footprint.width),
    y: origin.y + Math.floor(index / footprint.width),
  }));
}

function tileKey(tile: TileCoordinate): string {
  return `${tile.x},${tile.y}`;
}

function validateTiles(tiles: readonly TileCoordinate[], label: string): void {
  if (tiles.length === 0 || tiles.some((tile) => !Number.isInteger(tile.x) || !Number.isInteger(tile.y))) {
    throw new Error(`Invalid floor tiles for ${label}.`);
  }
  if (new Set(tiles.map(tileKey)).size !== tiles.length) {
    throw new Error(`Duplicate floor tiles for ${label}.`);
  }
}

function validateBackgroundGradient(gradient: FacilityBackgroundGradient, facilityId: string): void {
  const colors = [gradient.topLeft, gradient.topRight, gradient.bottomLeft, gradient.bottomRight];
  if (colors.some((color) => !Number.isInteger(color) || color < 0 || color > 0xffffff)) {
    throw new Error(`Invalid background gradient for facility '${facilityId}'.`);
  }
}

function validateFootprint(footprint: TileFootprint, label: string): void {
  if (!Number.isInteger(footprint.width) || !Number.isInteger(footprint.height) || footprint.width <= 0 || footprint.height <= 0) {
    throw new Error(`Invalid footprint for ${label}.`);
  }
}

function validateWorkforceEffect(definition: InventoryItemDefinition): void {
  const effect = definition.workforceEffect;
  if (effect === undefined) return;
  if (definition.kind !== 'furniture' || definition.footprint === undefined) {
    throw new Error(`Workforce effect item '${definition.id}' must be placeable furniture.`);
  }
  if (effect.type === 'research-bonus' && (
    effect.distance !== 'euclidean' ||
    !Number.isInteger(effect.rangeTiles) || effect.rangeTiles < 0 ||
    !Number.isFinite(effect.researchPowerBonus) || effect.researchPowerBonus <= 0
  )) {
    throw new Error(`Invalid workforce bonus for item '${definition.id}'.`);
  }
}

function validateFixedFixtures(input: FacilityCatalogInput): void {
  const itemsById = new Map(input.inventoryItems.map((definition) => [definition.id, definition] as const));
  const fixtureItemIds = new Set<string>();

  for (const facility of input.facilities) {
    const floorTiles = new Set(facility.floorTiles.map(tileKey));
    const occupied = new Set<string>();
    for (const fixture of facility.fixedFixtures ?? []) {
      if (fixture.itemId.trim() === '' || fixtureItemIds.has(fixture.itemId)) {
        throw new Error(`Duplicate fixed fixture item id '${fixture.itemId}'.`);
      }
      fixtureItemIds.add(fixture.itemId);
      const definition = itemsById.get(fixture.definitionId);
      if (definition === undefined) {
        throw new Error(`Unknown fixed fixture definition '${fixture.definitionId}' for facility '${facility.id}'.`);
      }
      if ((definition.kind !== 'furniture' && definition.kind !== 'server-rack')
        || definition.footprint === undefined
        || definition.render === undefined) {
        throw new Error(`Invalid fixed fixture definition '${fixture.definitionId}' for facility '${facility.id}'.`);
      }
      if (fixture.orientation !== 'o000' && fixture.orientation !== 'o090') {
        throw new Error(`Invalid fixed fixture orientation '${fixture.itemId}' for facility '${facility.id}'.`);
      }
      const fixtureTiles = occupiedTiles(getOrientedFootprint(definition.footprint, fixture.orientation), fixture.origin);
      if (fixtureTiles.some((tile) => !floorTiles.has(tileKey(tile)))) {
        throw new Error(`Invalid fixed fixture placement '${fixture.itemId}' for facility '${facility.id}'.`);
      }
      if (fixtureTiles.some((tile) => occupied.has(tileKey(tile)))) {
        throw new Error(`Overlapping fixed fixture '${fixture.itemId}' for facility '${facility.id}'.`);
      }
      for (const tile of fixtureTiles) occupied.add(tileKey(tile));
    }
  }
}

function rejectCashCommand(
  state: FacilityManagementState,
  cash: CashState,
  reason: string,
): FacilityCashCommandResult {
  return { status: 'rejected', reason, state, cash };
}

function rejectCommand(state: FacilityManagementState, reason: string): FacilityCommandResult {
  return { status: 'rejected', reason, state };
}

function rejectServerCommand(
  state: FacilityManagementState,
  operations: ServerOperationsState,
  workforce: WorkforceState,
  reason: string,
): FacilityServerCommandResult {
  return { status: 'rejected', reason, state, operations, workforce };
}
