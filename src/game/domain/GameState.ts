import { INITIAL_COMPANY_CONTRACT_CATALOG, INITIAL_GENERAL_CUSTOMER_CATALOG, INITIAL_STARTING_CASH, INITIAL_WORKFORCE_CATALOG } from '../content/InitialGameContent';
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

export type GameStatus = 'active' | 'bankrupt';

export interface PersonState {
  readonly id: 'founder';
  readonly role: 'founder';
}

export interface EquipmentState {
  readonly id: 'personal-pc';
  readonly type: 'personal-pc';
  readonly facilityId: 'home';
  readonly sellable: false;
}

export type TutorialStep =
  | 'check-starting-state'
  | 'start-basic-research'
  | 'advance-time'
  | 'unlock-starting-blocks'
  | 'place-model-blocks'
  | 'apply-model'
  | 'check-first-revenue';

export type TutorialState =
  | { readonly status: 'active'; readonly step: TutorialStep }
  | { readonly status: 'skipped' | 'completed' | 'not-shown' };

/**
 * Canonical serializable game state. Subsequent domain slices add their own
 * state here rather than coupling Phaser objects or content definitions to it.
 */
export interface GameState {
  readonly status: GameStatus;
  readonly cash: CashState;
  readonly facilities: FacilityManagementState;
  readonly servers: ServerOperationsState;
  readonly research: ResearchState;
  readonly modelGraph: ModelGraphState;
  readonly customers: GeneralCustomerState;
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
): GameState {
  return {
    status: 'active',
    cash: createCashState(INITIAL_STARTING_CASH),
    facilities: createFacilityManagementState('home'),
    servers: createServerOperationsState(),
    research: createResearchState(),
    modelGraph: createModelGraphState(),
    customers: createGeneralCustomerState(INITIAL_GENERAL_CUSTOMER_CATALOG),
    promotionCampaign: createPromotionCampaignState(),
    companyContracts: createCompanyContractState(INITIAL_COMPANY_CONTRACT_CATALOG),
    economy: createEconomyState(),
    workforce: createWorkforceState(INITIAL_WORKFORCE_CATALOG, random),
    people: [{ id: 'founder', role: 'founder' }],
    equipment: [
      {
        id: 'personal-pc',
        type: 'personal-pc',
        facilityId: 'home',
        sellable: false,
      },
    ],
    tutorial: playerSettings.tutorialCompleted
      ? { status: 'not-shown' }
      : { status: 'active', step: 'check-starting-state' },
    time: createInitialGameTime(playerSettings.tutorialCompleted ? 1 : 0),
  };
}
