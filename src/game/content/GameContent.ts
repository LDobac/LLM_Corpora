import type { CompanyContractCatalog } from '../domain/CompanyContracts';
import type { CostCatalog } from '../domain/CostCatalog';
import type { GeneralCustomerCatalog } from '../domain/CustomerOperations';
import type { FacilityCatalog } from '../domain/Facilities';
import type { LoanCatalog } from '../domain/Economy';
import type { ModelBlockCatalog, ModelBlockDefinition } from '../domain/ModelGraph';
import type { PromotionCampaignCatalog } from '../domain/PromotionCampaign';
import type { ResearchCatalog } from '../domain/Research';
import type { ServerCatalog } from '../domain/ServerOperations';
import type { WorkforceCatalog } from '../domain/Workforce';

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
}

export interface GameContent {
  readonly setup: InitialGameSetupDefinition;
  readonly costCatalog: CostCatalog;
  readonly customerCatalog: GeneralCustomerCatalog;
  readonly promotionCampaignCatalog: PromotionCampaignCatalog;
  readonly companyContractCatalog: CompanyContractCatalog;
  readonly loanCatalog: LoanCatalog;
  readonly workforceCatalog: WorkforceCatalog;
  readonly modelBlockCatalog: ModelBlockCatalog;
  readonly researchCatalog: ResearchCatalog;
  readonly facilityCatalog: FacilityCatalog;
  readonly serverCatalog: ServerCatalog;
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

  return Object.freeze({
    ...input,
    setup: Object.freeze({
      ...input.setup,
      founder: Object.freeze({ ...input.setup.founder }),
      startingEquipment: Object.freeze(input.setup.startingEquipment.map((equipment) => Object.freeze({ ...equipment }))),
    }),
  });
}

function validatePresentation(facilities: FacilityCatalog): void {
  for (const facility of Object.values(facilities.facilitiesById)) {
    if (facility.label === undefined) throw new Error(`Missing label for facility '${facility.id}'.`);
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
