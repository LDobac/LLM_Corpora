import type { CompanyContractCatalog } from '../domain/CompanyContracts';
import type { CostCatalog } from '../domain/CostCatalog';
import type { GeneralCustomerCatalog } from '../domain/CustomerOperations';
import type { DemandEventCatalog } from '../domain/DemandEvents';
import { getOrientedFootprint, isRotatableEquipmentKind, type FacilityCatalog, type FurnitureOrientation, type PlacementPolicy, type TileCoordinate } from '../domain/Facilities';
import type { LoanCatalog } from '../domain/Economy';
import type { ModelBlockCatalog, ModelBlockDefinition } from '../domain/ModelGraph';
import type { ModelOperationsCatalog } from '../domain/ModelOperations';
import type { PromotionCampaignCatalog } from '../domain/PromotionCampaign';
import type { ResearchCatalog } from '../domain/Research';
import type { ServerCatalog } from '../domain/ServerOperations';
import type { WorkforceCatalog } from '../domain/Workforce';
import type { TutorialDefinition } from '../domain/Tutorial';

export interface InitialGameSetupDefinition {
  readonly startingCash: number;
  readonly startingFacilityDefinitionId: string;
  readonly founder: { readonly id: string; readonly role: 'founder' };
  readonly startingEquipment: readonly {
    readonly id: string;
    readonly type: 'personal-pc';
    readonly facilityId: string;
    readonly sellable: false;
  }[];
  readonly startingPlacedItems: readonly {
    readonly itemId: string;
    readonly definitionId: string;
    readonly facilityId: string;
    readonly origin: TileCoordinate;
    readonly orientation: FurnitureOrientation;
    readonly placementPolicy: PlacementPolicy;
  }[];
}

export interface GameContent {
  readonly setup: InitialGameSetupDefinition;
  readonly costCatalog: CostCatalog;
  readonly customerCatalog: GeneralCustomerCatalog;
  readonly demandEventCatalog: DemandEventCatalog;
  readonly promotionCampaignCatalog: PromotionCampaignCatalog;
  readonly companyContractCatalog: CompanyContractCatalog;
  readonly loanCatalog: LoanCatalog;
  readonly workforceCatalog: WorkforceCatalog;
  readonly modelBlockCatalog: ModelBlockCatalog;
  readonly modelOperationsCatalog: ModelOperationsCatalog;
  readonly researchCatalog: ResearchCatalog;
  readonly facilityCatalog: FacilityCatalog;
  readonly serverCatalog: ServerCatalog;
  readonly tutorial: TutorialDefinition;
}

/**
 * Joins every independently testable domain catalog at one startup boundary.
 * This is also where cross-catalog content references fail fast, before a game
 * can start with a silently unreachable unlock or enhancement.
 */
export function createGameContent(input: GameContent): GameContent {
  validateSetup(input.setup, input.facilityCatalog);
  validateSharedCatalogs(input);
  validatePresentation(input.facilityCatalog);
  validateResearchModelReferences(input.researchCatalog, input.modelBlockCatalog);
  validateTutorialReferences(input);
  validateDemandEventReferences(input);

  return Object.freeze({
    ...input,
    setup: Object.freeze({
      ...input.setup,
      founder: Object.freeze({ ...input.setup.founder }),
      startingEquipment: Object.freeze(input.setup.startingEquipment.map((equipment) => Object.freeze({ ...equipment }))),
      startingPlacedItems: Object.freeze(input.setup.startingPlacedItems.map((item) => Object.freeze({
        ...item,
        origin: Object.freeze({ ...item.origin }),
      }))),
    }),
    tutorial: Object.freeze({
      ...input.tutorial,
      starterModelPlacements: Object.freeze(input.tutorial.starterModelPlacements.map((placement) => Object.freeze({ ...placement }))),
    }),
  });
}

function validateDemandEventReferences(content: GameContent): void {
  const appearanceProfileIds = new Set(content.workforceCatalog.researcherAppearanceProfiles.map((profile) => profile.id));
  for (const event of content.demandEventCatalog.publicEvents) {
    if (!appearanceProfileIds.has(event.socialPost.appearanceProfileId)) {
      throw new Error(`Unknown demand event appearance '${event.id}:${event.socialPost.appearanceProfileId}'.`);
    }
  }
}

function validateTutorialReferences(content: GameContent): void {
  const tutorial = content.tutorial;
  const tutorialResearch = content.researchCatalog.definitionsById[tutorial.basicResearchId];
  if (tutorialResearch === undefined) {
    throw new Error(`Unknown tutorial research '${tutorial.basicResearchId}'.`);
  }
  for (const placement of tutorial.starterModelPlacements) {
    const slot = content.modelBlockCatalog.slotsById[placement.slotId];
    const block = content.modelBlockCatalog.blocksById[placement.blockId];
    if (slot === undefined || block?.kind !== 'main' || !block.compatibleSlotIds.includes(slot.id)) {
      throw new Error(`Invalid tutorial model placement '${placement.slotId}:${placement.blockId}'.`);
    }
    if (!tutorialResearch.rewards.some((reward) => reward.type === 'unlock-content' && reward.contentId === block.contentId)) {
      throw new Error(`Tutorial research does not unlock model block '${placement.blockId}'.`);
    }
  }
  if (content.serverCatalog.serversByDefinitionId[tutorial.serverDefinitionId] === undefined
    || content.facilityCatalog.inventoryItemsById[tutorial.serverDefinitionId]?.kind !== 'server') {
    throw new Error(`Unknown tutorial server '${tutorial.serverDefinitionId}'.`);
  }
  if (content.serverCatalog.racksByDefinitionId[tutorial.starterRackDefinitionId] === undefined) {
    throw new Error(`Unknown tutorial starter rack '${tutorial.starterRackDefinitionId}'.`);
  }
  const seat = content.facilityCatalog.inventoryItemsById[tutorial.researchSeatDefinitionId];
  if (seat?.workforceEffect?.type !== 'research-seat') {
    throw new Error(`Unknown tutorial research seat '${tutorial.researchSeatDefinitionId}'.`);
  }
  if (content.workforceCatalog.ranksByRank[tutorial.researcherRank] === undefined) {
    throw new Error(`Unknown tutorial researcher rank '${tutorial.researcherRank}'.`);
  }
}

function validatePresentation(facilities: FacilityCatalog): void {
  for (const facility of Object.values(facilities.facilitiesById)) {
    if (facility.label === undefined) throw new Error(`Missing label for facility '${facility.id}'.`);
    if (facility.selectorIcon === undefined) throw new Error(`Missing selector icon for facility '${facility.id}'.`);
    if (facility.backgroundGradient === undefined) throw new Error(`Missing background gradient for facility '${facility.id}'.`);
  }
  for (const item of Object.values(facilities.inventoryItemsById)) {
    if (item.label === undefined) throw new Error(`Missing label for item '${item.id}'.`);
    if (item.footprint !== undefined && item.render === undefined) throw new Error(`Missing render data for placeable item '${item.id}'.`);
  }
}

function validateSetup(setup: InitialGameSetupDefinition, facilities: FacilityCatalog): void {
  if (!Number.isFinite(setup.startingCash) || setup.startingCash < 0) throw new Error('Invalid starting cash.');
  if (facilities.facilitiesById[setup.startingFacilityDefinitionId] === undefined) {
    throw new Error(`Unknown starting facility '${setup.startingFacilityDefinitionId}'.`);
  }
  if (setup.founder.id.trim() === '') throw new Error('Invalid founder definition.');
  const equipmentIds = new Set<string>();
  for (const equipment of setup.startingEquipment) {
    if (equipment.id.trim() === '' || equipmentIds.has(equipment.id)) throw new Error(`Invalid starting equipment '${equipment.id}'.`);
    if (equipment.facilityId !== setup.startingFacilityDefinitionId) throw new Error(`Starting equipment '${equipment.id}' is outside the starting facility.`);
    equipmentIds.add(equipment.id);
  }
  validateStartingPlacedItems(setup, facilities);
}

function validateStartingPlacedItems(setup: InitialGameSetupDefinition, facilities: FacilityCatalog): void {
  const facility = facilities.facilitiesById[setup.startingFacilityDefinitionId]!;
  const floorTiles = new Set(facility.floorTiles.map((tile) => `${tile.x},${tile.y}`));
  const occupiedTiles = new Set<string>();
  const itemIds = new Set<string>();

  for (const item of setup.startingPlacedItems) {
    if (item.itemId.trim() === '' || itemIds.has(item.itemId)) throw new Error(`Invalid starting placed item '${item.itemId}'.`);
    itemIds.add(item.itemId);
    if (item.facilityId !== setup.startingFacilityDefinitionId) {
      throw new Error(`Starting placed item '${item.itemId}' is outside the starting facility.`);
    }
    const definition = facilities.inventoryItemsById[item.definitionId];
    if (definition === undefined) throw new Error(`Unknown starting placed item '${item.definitionId}'.`);
    if (definition.footprint === undefined) throw new Error(`Starting item '${item.itemId}' is not placeable.`);
    if (item.orientation !== 'o000' && item.orientation !== 'o090') {
      throw new Error(`Invalid orientation for starting item '${item.itemId}'.`);
    }
    if (item.placementPolicy !== 'fixed' && item.placementPolicy !== 'player-managed') {
      throw new Error(`Invalid placement policy for starting item '${item.itemId}'.`);
    }
    if (item.orientation !== 'o000' && !isRotatableEquipmentKind(definition.kind)) {
      throw new Error(`Starting item '${item.itemId}' is not rotatable.`);
    }
    if (item.placementPolicy === 'fixed' && facility.releasable) {
      throw new Error(`Fixed starting item '${item.itemId}' requires a non-releasable facility.`);
    }

    const footprint = getOrientedFootprint(definition.footprint, item.orientation);
    const itemTiles: string[] = [];
    for (let y = item.origin.y; y < item.origin.y + footprint.height; y += 1) {
      for (let x = item.origin.x; x < item.origin.x + footprint.width; x += 1) itemTiles.push(`${x},${y}`);
    }
    if (itemTiles.some((tile) => !floorTiles.has(tile))) {
      throw new Error(`Invalid placement for starting item '${item.itemId}'.`);
    }
    if (itemTiles.some((tile) => occupiedTiles.has(tile))) {
      throw new Error(`Overlapping starting item '${item.itemId}'.`);
    }
    for (const tile of itemTiles) occupiedTiles.add(tile);
  }

  const founderWorkstations = setup.startingPlacedItems.filter((item) => (
    facilities.inventoryItemsById[item.definitionId]?.fixtureRole === 'founder-workstation'
  ));
  if (founderWorkstations.length !== 1) {
    throw new Error('Starting layout must contain exactly one founder workstation.');
  }
  const founderWorkstation = founderWorkstations[0]!;
  if (founderWorkstation.placementPolicy !== 'fixed') {
    throw new Error('The founder workstation must be a fixed starting fixture.');
  }
  if (founderWorkstation.orientation !== 'o000') {
    throw new Error('The founder workstation must use canonical o000 orientation.');
  }
}

function validateSharedCatalogs(content: GameContent): void {
  if (content.facilityCatalog.costs !== content.costCatalog
    || content.researchCatalog.costs !== content.costCatalog
    || content.promotionCampaignCatalog.costs !== content.costCatalog
    || content.workforceCatalog.costs !== content.costCatalog) {
    throw new Error('Game content catalogs must share one cost catalog.');
  }
  if (content.serverCatalog.facilityCatalog !== content.facilityCatalog) {
    throw new Error('Game content server and facility catalogs must be linked.');
  }
}

function validateResearchModelReferences(research: ResearchCatalog, models: ModelBlockCatalog): void {
  const blocksByContentId = new Map<string, ModelBlockDefinition>(
    Object.values(models.blocksById).map((block) => [block.contentId, block]),
  );
  for (const definition of Object.values(research.definitionsById)) {
    for (const reward of definition.rewards) {
      if (reward.type !== 'unlock-content' && reward.type !== 'enhance-content') continue;
      const block = blocksByContentId.get(reward.contentId);
      if (block === undefined && (reward.type === 'enhance-content' || reward.contentId.startsWith('model-block/'))) throw new Error(`Unknown model content reward '${reward.contentId}'.`);
      if (block === undefined) continue;
      if (reward.type === 'enhance-content' && block.enhancementStatsById?.[reward.enhancementId] === undefined) {
        throw new Error(`Unknown model enhancement '${reward.contentId}:${reward.enhancementId}'.`);
      }
    }
  }
}
