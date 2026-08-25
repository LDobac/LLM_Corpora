import type { GameContent } from '../content/GameContent';
import { INITIAL_GAME_CONTENT } from '../content/InitialGameContent';
import { createCashState, type CashState } from './Cash';
import { createGeneralCustomerState, type GeneralCustomerState } from './CustomerOperations';
import { createFacilityManagementState, type FacilityManagementState } from './Facilities';
import { createServerOperationsState, type ServerOperationsState } from './ServerOperations';
import { createInitialGameTime, type GameTimeState } from './GameTime';
import { createModelGraphState, type ModelGraphState } from './ModelGraph';
import { createPromotionCampaignState, type PromotionCampaignState } from './PromotionCampaign';
import { createCompanyContractState, type CompanyContractState } from './CompanyContracts';
import { createEconomyState, type EconomyState } from './Economy';
import { DEFAULT_PLAYER_SETTINGS, type PlayerSettings } from './PlayerSettings';
import { createResearchState, type ResearchState } from './Research';
import { createWorkforceState, type WorkforceState } from './Workforce';
import type { TutorialState } from './Tutorial';
import { createDemandEventState, type DemandEventState } from './DemandEvents';
import { createCustomerSocialReviewState, type CustomerSocialReviewState } from './CustomerSocialReviews';

export type GameStatus = 'active' | 'bankruptcy-pending' | 'ending' | 'completed' | 'bankrupt';
export type GameEndReason = 'singularity' | 'bankruptcy';

export interface PersonState {
  readonly id: string;
  readonly role: 'founder';
}

export interface EquipmentState {
  readonly id: string;
  readonly type: 'personal-pc';
  readonly facilityId: string;
  readonly sellable: false;
}

export type { TutorialState, TutorialStep } from './Tutorial';

/**
 * Canonical serializable game state. Subsequent domain slices add their own
 * state here rather than coupling Phaser objects or content definitions to it.
 */
export interface GameState {
  readonly status: GameStatus;
  readonly endReason: GameEndReason | null;
  readonly cash: CashState;
  readonly facilities: FacilityManagementState;
  readonly servers: ServerOperationsState;
  readonly research: ResearchState;
  readonly modelGraph: ModelGraphState;
  readonly customers: GeneralCustomerState;
  readonly demandEvents: DemandEventState;
  readonly customerSocialReviews: CustomerSocialReviewState;
  readonly promotionCampaign: PromotionCampaignState;
  readonly companyContracts: CompanyContractState;
  readonly economy: EconomyState;
  readonly workforce: WorkforceState;
  readonly people: readonly PersonState[];
  readonly equipment: readonly EquipmentState[];
  readonly tutorial: TutorialState;
  readonly time: GameTimeState;
}

export function createInitialGameState(
  playerSettings: PlayerSettings = DEFAULT_PLAYER_SETTINGS,
  random: () => number = Math.random,
  content: GameContent = INITIAL_GAME_CONTENT,
): GameState {
  const setup = content.setup;
  return {
    status: 'active',
    endReason: null,
    cash: createCashState(setup.startingCash),
    facilities: {
      ...createFacilityManagementState(setup.startingFacilityDefinitionId),
      facilities: [{
        id: setup.startingFacilityDefinitionId,
        definitionId: setup.startingFacilityDefinitionId,
        placedItems: setup.startingPlacedItems.map(({ facilityId: _facilityId, ...item }) => ({
          ...item,
          origin: { ...item.origin },
        })),
      }],
    },
    servers: createServerOperationsState(),
    research: createResearchState(),
    modelGraph: createModelGraphState(),
    customers: createGeneralCustomerState(content.customerCatalog),
    demandEvents: createDemandEventState(content.demandEventCatalog),
    customerSocialReviews: createCustomerSocialReviewState(),
    promotionCampaign: createPromotionCampaignState(),
    companyContracts: createCompanyContractState(content.companyContractCatalog),
    economy: createEconomyState(),
    workforce: createWorkforceState(
      content.workforceCatalog,
      random,
      playerSettings.tutorialCompleted ? [] : [content.tutorial.researcherRank],
    ),
    people: [{ ...setup.founder }],
    equipment: setup.startingEquipment.map((equipment) => ({ ...equipment })),
    tutorial: playerSettings.tutorialCompleted
      ? { status: 'not-shown' }
      : { status: 'pending' },
    time: createInitialGameTime(),
  };
}
