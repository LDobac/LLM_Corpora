import {
  INITIAL_GAME_CONTENT,
  INITIAL_COMPANY_CONTRACT_CATALOG,
  INITIAL_CUSTOMER_SOCIAL_REVIEW_CATALOG,
  INITIAL_FACILITY_CATALOG,
  INITIAL_GENERAL_CUSTOMER_CATALOG,
  INITIAL_DEMAND_EVENT_CATALOG,
  INITIAL_LOAN_CATALOG,
  INITIAL_MODEL_BLOCK_CATALOG,
  INITIAL_MODEL_OPERATIONS_CATALOG,
  INITIAL_PROMOTION_CAMPAIGN_CATALOG,
  INITIAL_RESEARCH_CATALOG,
  INITIAL_SERVER_CATALOG,
  INITIAL_WORKFORCE_CATALOG,
} from '../content/InitialGameContent';
import { GAME_TEXT } from '../content/GameText';
import {
  getCurrentGameDateTime,
  executeGameTimeCommand,
  isFirstFriday,
  type DeveloperRunningGameSpeed,
  type StandardRunningGameSpeed,
} from '../domain/GameTime';
import { CashChangeReason, getDailyCashSummaries, recordCashIncome } from '../domain/Cash';
import { createGameController, type CommandResult, type GameController } from '../domain/GameController';
import { createInitialGameState, type GameState } from '../domain/GameState';
import { executeGameSimulationCommand, getGameResearchProgressDisplay } from '../domain/GameSimulation';
import { contractFacility, DEFAULT_FURNITURE_ORIENTATION, getOrientedFootprint, getPlaceableInventoryItemDefinition, getValidFacilityPlacementOrigins, getValidFacilityPlacementOriginsForDefinition, isRotatableEquipmentKind, movePlacedInventoryItem, placeInventoryItem, purchaseAndPlaceEquipment, purchaseInventoryItem, removePlacedInventoryItem, sellInventoryItem, sellPlacedEquipment, type FacilityAmbientEffect, type FacilityBackgroundGradient, type FacilityManagementState, type FacilitySelectorIconId, type FurnitureOrientation, type InventoryItemKind, type InventoryItemRenderDefinition, type PlacementPolicy, type TileCoordinate, type WorkforceEffectDefinition } from '../domain/Facilities';
import { getCompanyServerCapacityPerDay, getRackCapacity, installServerInRack, moveServerBetweenRacks, purchaseAndInstallServer, removeServerFromRack, sellServer } from '../domain/ServerOperations';
import { dismissResearcherAtSeat, hireResearcherAtSeat, rerollRecruitmentCandidates, getResearcherHiringCapacity, getTotalResearchPower, getWorkforceResearchPowerBreakdown } from '../domain/Workforce';
import { completeActiveResearchImmediately, completeAllResearchExceptImmediately, completeResearchImmediately, getResearchEndingDefinition, getResearchStartConfirmationDisplay, getResearchTreeDisplay, startResearch } from '../domain/Research';
import { addModelSubBlock, applyEditingModel, connectModelSubBlock, getMaximumResearchModelPerformance, getModelGraphDisplay, getServiceModelPerformance, moveModelSubBlock, placeModelBlock, removeModelBlock, removeModelSubBlock, type ModelCanvasPosition } from '../domain/ModelGraph';
import { cancelPromotionCampaign, getCampaignPromotionBonus, getPromotionCampaignDailyCost, startPromotionCampaign } from '../domain/PromotionCampaign';
import { executeCompanyContractGuardedAction, getCompanyContractReservation, startCompanyContract } from '../domain/CompanyContracts';
import { getEconomyDisplay, getMonthlyUpkeep, getProjectedLoanMaturityInterest, getProjectedLoanScheduledInterest, LOAN_INTEREST_CURRENCY_UNIT, repayLoan, takeLoan, type LoanProductId } from '../domain/Economy';
import {
  finalizeGameBankruptcy,
  getBankruptcyRecoveryLoanProductIds,
  recoverGameFromBankruptcy,
  startDeveloperBankruptcyCrisis,
} from '../domain/Bankruptcy';
import { completeGameEnding, startSingularityEnding } from '../domain/GameCompletion';
import { getGeneralCustomerDisplay, getGeneralCustomerServerDemandPerDay } from '../domain/CustomerOperations';
import { AUTO_SAVE_POLICY } from './AutoSavePolicy';
import { createResearchRewardLabel, createResearchRewardPresentation, createResearchTreeRewardLabels, type ResearchRewardPresentation, type ResearchTreeDisplayItemWithRewards } from './ResearchRewardPresentation';
import { advanceTutorialAfterAcceptedCommand, beginTutorial, canDispatchDuringTutorial, completeTutorial, skipTutorial } from '../domain/Tutorial';
import { getCurrentDemandMultiplier, getPublicDemandEventHistoryDisplay } from '../domain/DemandEvents';
import { DEFAULT_PLAYER_SETTINGS, type PlayerSettings } from '../domain/PlayerSettings';
import {
  advancePromotionTutorial,
  completePromotionTutorial,
  startPromotionTutorial,
  type PromotionTutorialState,
} from '../domain/PromotionTutorial';
import {
  advanceFinanceTabTutorial,
  completeFinanceTabTutorial,
  startFinanceTabTutorial,
  type FinanceTabTutorialId,
  type FinanceTabTutorialsState,
} from '../domain/FinanceTabTutorial';

export type OfficeGameCommand =
  | { readonly type: 'time/pause' }
  | { readonly type: 'time/toggle-pause' }
  | { readonly type: 'time/set-speed'; readonly speed: StandardRunningGameSpeed }
  | { readonly type: 'simulation/advance-real-time'; readonly elapsedRealMilliseconds: number }
  | { readonly type: 'tutorial/start' }
  | { readonly type: 'tutorial/skip' }
  | { readonly type: 'tutorial/acknowledge-server-shortage' }
  | { readonly type: 'tutorial/acknowledge-researcher-need' }
  | { readonly type: 'tutorial/start-research-seat-placement' }
  | { readonly type: 'tutorial/open-office-overview' }
  | { readonly type: 'tutorial/finish' }
  | { readonly type: 'facility/contract'; readonly facilityDefinitionId: string; readonly facilityId: string }
  | { readonly type: 'facility/purchase-item'; readonly definitionId: string; readonly itemId: string }
  | { readonly type: 'facility/purchase-and-place-item'; readonly definitionId: string; readonly itemId: string; readonly facilityId: string; readonly origin: TileCoordinate; readonly orientation?: FurnitureOrientation }
  | { readonly type: 'facility/place-item'; readonly facilityId: string; readonly itemId: string; readonly origin: TileCoordinate; readonly orientation?: FurnitureOrientation }
  | { readonly type: 'facility/move-item'; readonly facilityId: string; readonly itemId: string; readonly origin: TileCoordinate; readonly orientation?: FurnitureOrientation; readonly confirmed?: boolean }
  | { readonly type: 'facility/remove-item'; readonly facilityId: string; readonly itemId: string; readonly confirmed?: boolean }
  | { readonly type: 'facility/sell-item'; readonly itemId: string }
  | { readonly type: 'facility/sell-placed-item'; readonly itemId: string; readonly confirmed?: boolean; readonly saleConfirmationAccepted?: boolean }
  | { readonly type: 'server/purchase-and-install'; readonly definitionId: string; readonly serverItemId: string; readonly rackItemId: string; readonly startU: number; readonly confirmed?: boolean }
  | { readonly type: 'server/install'; readonly serverItemId: string; readonly rackItemId: string; readonly startU: number; readonly confirmed?: boolean }
  | { readonly type: 'server/remove'; readonly serverItemId: string; readonly confirmed?: boolean }
  | { readonly type: 'server/move'; readonly serverItemId: string; readonly rackItemId: string; readonly startU: number; readonly confirmed?: boolean }
  | { readonly type: 'server/sell'; readonly serverItemId: string; readonly confirmed?: boolean }
  | { readonly type: 'workforce/reroll' }
  | { readonly type: 'workforce/hire-at-seat'; readonly candidateId: string; readonly researcherId: string; readonly seatItemId: string }
  | { readonly type: 'workforce/dismiss-at-seat'; readonly researcherId: string; readonly seatItemId: string; readonly confirmed?: boolean }
  | { readonly type: 'research/start'; readonly researchId: string; readonly confirmed?: boolean }
  | { readonly type: 'model/place-block'; readonly blockId: string; readonly slotId: string }
  | { readonly type: 'model/remove-block'; readonly slotId: string; readonly confirmed?: boolean }
  | { readonly type: 'model/add-sub-block'; readonly nodeId: string; readonly blockId: string; readonly position: ModelCanvasPosition }
  | { readonly type: 'model/move-sub-block'; readonly nodeId: string; readonly position: ModelCanvasPosition }
  | { readonly type: 'model/connect-sub-block'; readonly nodeId: string; readonly mainSlotId: string; readonly portId: string }
  | { readonly type: 'model/remove-sub-block'; readonly nodeId: string }
  | { readonly type: 'model/apply'; readonly confirmed?: boolean }
  | { readonly type: 'campaign/start'; readonly campaignId: string }
  | { readonly type: 'campaign/cancel' }
  | { readonly type: 'contract/start'; readonly contractId: string }
  | { readonly type: 'loan/take'; readonly productId: LoanProductId }
  | { readonly type: 'loan/repay'; readonly productId: LoanProductId }
  | { readonly type: 'bankruptcy/recover-with-loan'; readonly productId: LoanProductId }
  | { readonly type: 'bankruptcy/finalize' }
  | { readonly type: 'ending/complete' }
  | { readonly type: 'cheat/set-speed'; readonly speed: DeveloperRunningGameSpeed }
  | { readonly type: 'cheat/add-cash'; readonly amount: number }
  | { readonly type: 'cheat/complete-active-research' }
  | { readonly type: 'cheat/unlock-all-research' }
  | { readonly type: 'cheat/trigger-bankruptcy' }
  | { readonly type: 'cheat/activate-ending' };

export type PromotionTutorialCommand =
  | { readonly type: 'promotion-tutorial/start' }
  | { readonly type: 'promotion-tutorial/advance' }
  | { readonly type: 'promotion-tutorial/skip' };

export type FinanceTabTutorialCommand = {
  readonly type: 'finance-tab-tutorial/start' | 'finance-tab-tutorial/advance' | 'finance-tab-tutorial/skip';
  readonly tutorial: FinanceTabTutorialId;
};

export type FinanceTabTutorialDisplayState = Pick<FinanceTabTutorialsState, 'loans'>;

export interface OfficeGameDisplayModel {
  readonly status: GameState['status'];
  readonly ending: {
    readonly reason: 'singularity';
    readonly research: { readonly researchId: string; readonly researchLabel: string };
  } | null;
  readonly cash: number;
  readonly financeHistory: ReturnType<typeof getDailyCashSummaries>;
  readonly dateTime: ReturnType<typeof getCurrentGameDateTime>;
  readonly speed: GameState['time']['speed'];
  readonly elapsedGameHours: number;
  readonly tutorial: GameState['tutorial'];
  readonly tutorialDefinition: typeof INITIAL_GAME_CONTENT.tutorial;
  readonly tutorialContent: {
    readonly basicResearchLabel: string;
    readonly serverLabel: string;
    readonly researchSeatLabel: string;
    readonly researcherRank: number;
  };
  readonly promotionTutorial: PromotionTutorialState;
  readonly financeTabTutorials: FinanceTabTutorialDisplayState;
  readonly facilities: readonly {
    readonly id: string;
    readonly definitionId: string;
    readonly label: string;
    readonly visualKey: string;
    readonly selectorIcon: FacilitySelectorIconId;
    readonly backgroundGradient: FacilityBackgroundGradient;
    readonly ambientEffect?: FacilityAmbientEffect;
    readonly floorTiles: readonly TileCoordinate[];
    readonly placedItems: readonly {
      readonly itemId: string;
      readonly definitionId: string;
      readonly label: string;
      readonly kind: InventoryItemKind;
      readonly visualKey: string;
      readonly render: InventoryItemRenderDefinition;
      readonly workforceEffect?: WorkforceEffectDefinition;
      readonly fixtureRole?: 'founder-workstation';
      readonly placementPolicy: PlacementPolicy;
      readonly canMove: boolean;
      readonly canRemove: boolean;
      readonly canSell: boolean;
      readonly origin: TileCoordinate;
      readonly orientation: FurnitureOrientation;
      readonly footprint: { readonly width: number; readonly height: number };
    }[];
    readonly validPlacementOriginsByItemId: Readonly<Record<string, readonly TileCoordinate[]>>;
    readonly validPlacementOriginsByItemIdAndOrientation: Readonly<Record<string, Readonly<Record<FurnitureOrientation, readonly TileCoordinate[]>>>>;
    readonly validPlacementOriginsByDefinitionIdAndOrientation: Readonly<Record<string, Readonly<Record<FurnitureOrientation, readonly TileCoordinate[]>>>>;
  }[];
  readonly facilityTemplates: readonly {
    readonly id: string;
    readonly label: string;
    readonly visualKey: string;
    readonly selectorIcon: FacilitySelectorIconId;
    readonly backgroundGradient: FacilityBackgroundGradient;
    readonly monthlyRent: number;
    readonly contractCost: number;
    readonly serverCapacityPercentBonus: number;
  }[];
  readonly inventory: readonly { readonly id: string; readonly definitionId: string; readonly label: string; readonly kind: InventoryItemKind; readonly visualKey: string; readonly render?: InventoryItemRenderDefinition; readonly workforceEffect?: WorkforceEffectDefinition; readonly footprint?: { readonly width: number; readonly height: number } }[];
  readonly purchasableItems: readonly { readonly definitionId: string; readonly label: string; readonly kind: InventoryItemKind; readonly visualKey: string; readonly render: InventoryItemRenderDefinition; readonly workforceEffect?: WorkforceEffectDefinition; readonly footprint: { readonly width: number; readonly height: number }; readonly cost: number; readonly rackTotalU?: number; readonly rackMonthlyElectricityDiscountPercent?: number }[];
  readonly server: {
    readonly totalCapacityPerDay: number;
    readonly reservedCapacityPerDay: number;
    readonly availableToGeneralCustomersPerDay: number;
    readonly generalCustomerDemandPerDay: number;
    readonly personalPcCapacityPerDay: number;
    readonly installed: readonly { readonly serverItemId: string; readonly rackItemId: string; readonly definitionId: string; readonly startU: number }[];
    readonly racks: readonly { readonly itemId: string; readonly definitionId: string; readonly facilityId: string; readonly totalU: number; readonly installationBayCapacityU: number; readonly usedU: number; readonly remainingU: number; readonly monthlyElectricityDiscountPercent: number }[];
    readonly rackTemplates: readonly { readonly definitionId: string; readonly label: string; readonly totalU: number; readonly installationBayCapacityU: number; readonly monthlyElectricityDiscountPercent: number; readonly cost: number; readonly footprint: { readonly width: number; readonly height: number } }[];
    readonly serverTemplates: readonly { readonly definitionId: string; readonly label: string; readonly visualKey: string; readonly requiredU: number; readonly capacityPerDay: number; readonly monthlyElectricity: number; readonly cost: number }[];
  };
  readonly workforce: { readonly founderResearchPower: number; readonly founderDisplayName: string; readonly founderAppearanceProfileId: string; readonly totalResearchPower: number; readonly nearbyFurnitureBoostedResearcherIds: readonly string[]; readonly hiringCapacity: number; readonly researchers: GameState['workforce']['researchers']; readonly candidates: GameState['workforce']['recruitment']['candidates']; readonly nextRerollAtElapsedGameHours: number };
  readonly research: { readonly tree: readonly ResearchTreeDisplayItemWithRewards[]; readonly progress: ReturnType<typeof getGameResearchProgressDisplay>; readonly confirmation: (ReturnType<typeof getResearchStartConfirmationDisplay> & { readonly rewardPresentations: readonly ResearchRewardPresentation[] }) | null; readonly availableResearchPower: number };
  readonly model: ReturnType<typeof getModelGraphDisplay> & { readonly maximumPerformance: ReturnType<typeof getMaximumResearchModelPerformance> };
  readonly customers: ReturnType<typeof getGeneralCustomerDisplay>;
  readonly customerHistory: GameState['customers']['history'];
  readonly customerDemandHistory: GameState['customers']['hourlyDemandHistory'];
  readonly customerSocialReviews: GameState['customerSocialReviews']['history'];
  readonly demandEvents: {
    readonly currentDemandMultiplier: number;
    readonly active: GameState['demandEvents']['activePublicEvent'];
    readonly history: ReturnType<typeof getPublicDemandEventHistoryDisplay>;
  };
  readonly campaign: { readonly active: GameState['promotionCampaign']['activeCampaign']; readonly bonus: number; readonly templates: readonly (typeof INITIAL_PROMOTION_CAMPAIGN_CATALOG.campaigns[number] & { readonly weeklyCost: number; readonly dailyCost: number })[] };
  readonly economy: ReturnType<typeof getEconomyDisplay> & { readonly loanTemplates: typeof INITIAL_LOAN_CATALOG.products };
  readonly bankruptcyRecoveryLoanProductIds: readonly LoanProductId[];
  readonly loanMaturityRisks: readonly { readonly date: ReturnType<typeof getCurrentGameDateTime>; readonly requiredCash: number; readonly shortfall: number }[];
  readonly pendingConfirmation: OfficeGameCommand | null;
  readonly confirmationDetails: readonly string[];
  readonly developmentCheatsEnabled: boolean;
}

export interface OfficeGameRuntime {
  dispatch(command: OfficeGameCommand): CommandResult;
  dispatchPromotionTutorial(command: PromotionTutorialCommand): CommandResult;
  dispatchFinanceTabTutorial(command: FinanceTabTutorialCommand): CommandResult;
  getDisplayModel(): OfficeGameDisplayModel;
  subscribe(listener: () => void): () => void;
  subscribeCommandResults(listener: (event: OfficeGameCommandResultEvent) => void): () => void;
  confirmPending(): CommandResult | null;
  cancelPending(): void;
  /** Cancels an autosave that has not started; used by the confirmed no-save title transition. */
  discardPendingAutoSave(): void;
  /** Persists an ending/completed snapshot without exposing canonical state to the scene. */
  persistEndState(): Promise<void>;
  /** Runs the named completion command and resolves only after its completed snapshot is durable. */
  completeEndingAndPersist(): Promise<CommandResult>;
  /** Finalizes a pending bankruptcy and resolves only after the bankrupt snapshot is durable. */
  finalizeBankruptcyAndPersist(): Promise<CommandResult>;
  /** Development-only destructive reset used to replay the first-entry tutorial. */
  resetAllProgressForTutorialReplay(): Promise<CommandResult>;
}

export interface OfficeGameCommandResultEvent {
  readonly command: OfficeGameCommand;
  readonly result: CommandResult;
}

export interface OfficeGameStatePersistence {
  save(state: GameState): Promise<void>;
}

export interface OfficeGameProgressReset {
  resetAllProgress(): Promise<void>;
}

export interface OfficeGamePlayerSettingsPersistence {
  save(settings: PlayerSettings): Promise<void>;
}

export function createOfficeGameRuntime(options: {
  readonly initialState?: GameState;
  readonly random?: () => number;
  readonly now?: () => number;
  readonly developmentCheatsEnabled?: boolean;
  readonly initialPlayerSettings?: PlayerSettings;
  readonly playerSettingsPersistence?: OfficeGamePlayerSettingsPersistence;
  readonly autoSavePersistence?: OfficeGameStatePersistence;
  readonly endStatePersistence?: OfficeGameStatePersistence;
  readonly developmentProgressReset?: OfficeGameProgressReset;
} = {}): OfficeGameRuntime {
  const random = options.random ?? Math.random;
  const listeners = new Set<() => void>();
  const commandResultListeners = new Set<(event: OfficeGameCommandResultEvent) => void>();
  let pendingConfirmation: OfficeGameCommand | null = null;
  let simulationNotification = { visibleChange: false, becameInactive: false };
  let canonicalState = options.initialState ?? createInitialGameState(undefined, random);
  let playerSettings = options.initialPlayerSettings ?? DEFAULT_PLAYER_SETTINGS;
  let persistenceQueue: Promise<void> = Promise.resolve();
  let playerSettingsPersistenceQueue: Promise<void> = Promise.resolve();
  let autoSaveTimer: ReturnType<typeof setTimeout> | undefined;
  let autoSaveGeneration = 0;
  let developmentResetInProgress = false;
  let pendingTerminalSave: {
    readonly snapshot: GameState;
    readonly persistence: OfficeGameStatePersistence;
    readonly promise: Promise<void>;
  } | undefined;
  let durableTerminalSave: {
    readonly snapshot: GameState;
    readonly persistence: OfficeGameStatePersistence;
  } | undefined;
  const controller = createGameController<GameState, OfficeGameCommand>(
    canonicalState,
    createHandlers(options.developmentCheatsEnabled === true, (notification) => { simulationNotification = notification; }),
    { clock: { now: options.now ?? Date.now }, random: { next: random } },
    (state) => toDisplayModel(
      state,
      pendingConfirmation,
      options.developmentCheatsEnabled === true,
      playerSettings,
    ),
    {
      canDispatchWhileInactive: (state, command) => (
        state.status === 'ending' && command.type === 'ending/complete'
      ) || (
        state.status === 'bankruptcy-pending'
        && (command.type === 'bankruptcy/recover-with-loan' || command.type === 'bankruptcy/finalize')
      ),
      onStateCommitted: (state) => { canonicalState = state; },
      getDispatchRejectionReason: (state, command) => (
        state.status === 'bankruptcy-pending'
          || canDispatchDuringTutorial(state, command, INITIAL_GAME_CONTENT.tutorial)
          ? null
          : 'tutorial-input-blocked'
      ),
      transformAcceptedState: (previousState, nextState, command) => advanceTutorialAfterAcceptedCommand(
        previousState,
        nextState,
        command,
        INITIAL_GAME_CONTENT.tutorial,
        INITIAL_GAME_CONTENT,
      ),
    },
  );

  const enqueuePersistence = (
    persistence: OfficeGameStatePersistence,
    snapshot: GameState,
    shouldRun: () => boolean = () => true,
  ): Promise<void> => {
    const save = persistenceQueue.then(async () => {
      if (shouldRun()) await persistence.save(snapshot);
    });
    persistenceQueue = save.catch(() => undefined);
    return save;
  };

  const cancelDebouncedAutoSave = (): void => {
    if (autoSaveTimer === undefined) return;
    clearTimeout(autoSaveTimer);
    autoSaveTimer = undefined;
  };

  const enqueueAutoSave = (snapshot: GameState): void => {
    const persistence = options.autoSavePersistence;
    if (persistence === undefined) return;
    const generation = autoSaveGeneration;
    void enqueuePersistence(persistence, snapshot, () => generation === autoSaveGeneration).catch(() => undefined);
  };

  const requestDebouncedAutoSave = (): void => {
    if (options.autoSavePersistence === undefined) return;
    cancelDebouncedAutoSave();
    autoSaveTimer = setTimeout(() => {
      autoSaveTimer = undefined;
      enqueueAutoSave(canonicalState);
    }, AUTO_SAVE_POLICY.debounceMilliseconds);
  };

  const requestImmediateTerminalSave = (
    snapshot: GameState,
    persistence: OfficeGameStatePersistence,
  ): Promise<void> => {
    if (durableTerminalSave?.snapshot === snapshot && durableTerminalSave.persistence === persistence) {
      return Promise.resolve();
    }
    if (pendingTerminalSave?.snapshot === snapshot && pendingTerminalSave.persistence === persistence) {
      return pendingTerminalSave.promise;
    }
    const promise = enqueuePersistence(persistence, snapshot);
    pendingTerminalSave = { snapshot, persistence, promise };
    void promise.then(
      () => {
        durableTerminalSave = { snapshot, persistence };
        if (pendingTerminalSave?.promise === promise) pendingTerminalSave = undefined;
      },
      () => {
        if (pendingTerminalSave?.promise === promise) pendingTerminalSave = undefined;
      },
    );
    return promise;
  };

  const requestAutoSaveAfterAcceptedCommand = (
    command: OfficeGameCommand,
    previousElapsedGameHours: number,
    tutorialChanged: boolean,
  ): void => {
    const persistence = options.autoSavePersistence;
    if (persistence === undefined || command.type === 'ending/complete') return;
    if (canonicalState.status === 'ending' || canonicalState.status === 'bankruptcy-pending' || canonicalState.status === 'bankrupt') {
      cancelDebouncedAutoSave();
      void requestImmediateTerminalSave(canonicalState, persistence).catch(() => undefined);
      return;
    }
    if (command.type === 'simulation/advance-real-time') {
      if (tutorialChanged) {
        requestDebouncedAutoSave();
        return;
      }
      const previousInterval = Math.floor(previousElapsedGameHours / AUTO_SAVE_POLICY.gameHourInterval);
      const currentInterval = Math.floor(canonicalState.time.elapsedGameHours / AUTO_SAVE_POLICY.gameHourInterval);
      if (currentInterval > previousInterval) {
        cancelDebouncedAutoSave();
        enqueueAutoSave(canonicalState);
      }
      return;
    }
    requestDebouncedAutoSave();
  };

  const dispatch = (command: OfficeGameCommand): CommandResult => {
    if (developmentResetInProgress) {
      const result = { accepted: false as const, reason: 'developer-reset-in-progress' };
      notifyCommandResultListeners(commandResultListeners, { command, result });
      return result;
    }
    const previousElapsedGameHours = canonicalState.time.elapsedGameHours;
    const previousTutorial = canonicalState.tutorial;
    if (command.type === 'simulation/advance-real-time') simulationNotification = { visibleChange: false, becameInactive: false };
    const result = controller.dispatch(command);
    const tutorialChanged = previousTutorial !== canonicalState.tutorial;
    if (result.accepted) requestAutoSaveAfterAcceptedCommand(command, previousElapsedGameHours, tutorialChanged);
    if (!result.accepted && result.reason === 'confirmation-required') pendingConfirmation = command;
    if ((result.accepted && canonicalState.status !== 'active') || simulationNotification.becameInactive) pendingConfirmation = null;
    const acceptedVisibleSimulationChange = result.accepted
      && command.type === 'simulation/advance-real-time'
      && simulationNotification.visibleChange;
    if ((result.accepted && command.type !== 'simulation/advance-real-time')
      || acceptedVisibleSimulationChange
      || tutorialChanged
      || (!result.accepted && result.reason === 'confirmation-required')) notify(listeners);
    notifyCommandResultListeners(commandResultListeners, { command, result });
    return result;
  };

  const dispatchPromotionTutorial = (command: PromotionTutorialCommand): CommandResult => {
    const previous = playerSettings.promotionTutorial;
    const next = command.type === 'promotion-tutorial/start'
      ? startPromotionTutorial(previous)
      : command.type === 'promotion-tutorial/advance'
        ? advancePromotionTutorial(previous)
        : completePromotionTutorial(previous);
    if (next === previous) return { accepted: false, reason: 'promotion-tutorial-command-unavailable' };
    playerSettings = { ...playerSettings, promotionTutorial: next };
    persistPlayerSettings();
    notify(listeners);
    return { accepted: true };
  };

  const dispatchFinanceTabTutorial = (command: FinanceTabTutorialCommand): CommandResult => {
    const previous = playerSettings.financeTabTutorials;
    const next = command.type === 'finance-tab-tutorial/start'
      ? startFinanceTabTutorial(previous, command.tutorial)
      : command.type === 'finance-tab-tutorial/advance'
        ? advanceFinanceTabTutorial(previous, command.tutorial)
        : completeFinanceTabTutorial(previous, command.tutorial);
    if (next === previous) return { accepted: false, reason: 'finance-tab-tutorial-command-unavailable' };
    playerSettings = { ...playerSettings, financeTabTutorials: next };
    persistPlayerSettings();
    notify(listeners);
    return { accepted: true };
  };

  function persistPlayerSettings(): void {
    const persistence = options.playerSettingsPersistence;
    if (persistence === undefined) return;
    const snapshot = playerSettings;
    const save = playerSettingsPersistenceQueue.then(() => persistence.save(snapshot));
    playerSettingsPersistenceQueue = save.catch(() => undefined);
    void save.catch(() => undefined);
  }

  const persistEndState = (): Promise<void> => {
    if ((canonicalState.status !== 'ending' && canonicalState.status !== 'completed') || canonicalState.endReason !== 'singularity') {
      return Promise.reject(new Error(`Cannot persist non-ending game state '${canonicalState.status}'.`));
    }
    if (options.endStatePersistence === undefined) {
      return Promise.reject(new Error('End-state persistence is not configured.'));
    }
    return requestImmediateTerminalSave(canonicalState, options.endStatePersistence);
  };

  const persistFinalBankruptcyState = (): Promise<void> => {
    if (canonicalState.status !== 'bankrupt' || canonicalState.endReason !== 'bankruptcy') {
      return Promise.reject(new Error(`Cannot persist non-bankrupt game state '${canonicalState.status}'.`));
    }
    if (options.endStatePersistence === undefined) {
      return Promise.reject(new Error('End-state persistence is not configured.'));
    }
    return requestImmediateTerminalSave(canonicalState, options.endStatePersistence);
  };

  const finalizeBankruptcyAndPersist = async (): Promise<CommandResult> => {
    if (canonicalState.status !== 'bankrupt' || canonicalState.endReason !== 'bankruptcy') {
      const result = dispatch({ type: 'bankruptcy/finalize' });
      if (!result.accepted) return result;
    }
    await persistFinalBankruptcyState();
    return { accepted: true };
  };

  const resetAllProgressForTutorialReplay = async (): Promise<CommandResult> => {
    if (options.developmentCheatsEnabled !== true) {
      return { accepted: false, reason: 'development-cheats-disabled' };
    }
    if (options.developmentProgressReset === undefined) {
      return { accepted: false, reason: 'development-progress-reset-unavailable' };
    }
    if (developmentResetInProgress) {
      return { accepted: false, reason: 'developer-reset-in-progress' };
    }

    developmentResetInProgress = true;
    cancelDebouncedAutoSave();
    autoSaveGeneration += 1;
    const reset = persistenceQueue.then(() => options.developmentProgressReset?.resetAllProgress());
    persistenceQueue = reset.then(() => undefined, () => undefined);
    try {
      await reset;
      playerSettings = DEFAULT_PLAYER_SETTINGS;
      return { accepted: true };
    } catch {
      developmentResetInProgress = false;
      return { accepted: false, reason: 'development-progress-reset-failed' };
    }
  };

  return {
    dispatch,
    dispatchPromotionTutorial,
    dispatchFinanceTabTutorial,
    getDisplayModel: () => toDisplayModelFromController(
      controller,
      pendingConfirmation,
      options.developmentCheatsEnabled === true,
      playerSettings,
    ),
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    subscribeCommandResults(listener) {
      commandResultListeners.add(listener);
      return () => commandResultListeners.delete(listener);
    },
    confirmPending() {
      if (pendingConfirmation === null) return null;
      const command = isPlacedEquipmentSaleCommand(canonicalState, pendingConfirmation)
        && pendingConfirmation.saleConfirmationAccepted !== true
        ? { ...pendingConfirmation, confirmed: false, saleConfirmationAccepted: true } as OfficeGameCommand
        : { ...pendingConfirmation, confirmed: true } as OfficeGameCommand;
      const previousElapsedGameHours = canonicalState.time.elapsedGameHours;
      const previousTutorial = canonicalState.tutorial;
      const result = controller.dispatch(command);
      if (result.accepted) {
        pendingConfirmation = null;
        requestAutoSaveAfterAcceptedCommand(command, previousElapsedGameHours, previousTutorial !== canonicalState.tutorial);
      } else if (result.reason === 'confirmation-required') {
        pendingConfirmation = command;
      }
      notify(listeners);
      notifyCommandResultListeners(commandResultListeners, { command, result });
      return result;
    },
    cancelPending() { pendingConfirmation = null; notify(listeners); },
    discardPendingAutoSave() {
      cancelDebouncedAutoSave();
      autoSaveGeneration += 1;
    },
    persistEndState,
    finalizeBankruptcyAndPersist,
    resetAllProgressForTutorialReplay,
    async completeEndingAndPersist() {
      const result = dispatch({ type: 'ending/complete' });
      if (!result.accepted) return result;
      await persistEndState();
      return result;
    },
  };
}

function createHandlers(
  developmentCheatsEnabled: boolean,
  onSimulation: (notification: { readonly visibleChange: boolean; readonly becameInactive: boolean }) => void,
) {
  return {
    'tutorial/start': (state: GameState) => accept(beginTutorial(state, INITIAL_GAME_CONTENT.tutorial, INITIAL_GAME_CONTENT)),
    'tutorial/skip': (state: GameState) => accept(skipTutorial(state)),
    'tutorial/acknowledge-server-shortage': (state: GameState) => accept(state),
    'tutorial/acknowledge-researcher-need': (state: GameState) => accept(state),
    'tutorial/start-research-seat-placement': (state: GameState) => accept(state),
    'tutorial/open-office-overview': (state: GameState) => accept(state),
    'tutorial/finish': (state: GameState) => accept(completeTutorial(state)),
    'time/pause': (state: GameState) => accept({ ...state, time: executeGameTimeCommand(state.time, { type: 'time/pause' }) }),
    'time/toggle-pause': (state: GameState) => accept({ ...state, time: executeGameTimeCommand(state.time, { type: 'time/toggle-pause' }) }),
    'time/set-speed': (state: GameState, command: Extract<OfficeGameCommand, { type: 'time/set-speed' }>) => accept({ ...state, time: executeGameTimeCommand(state.time, command) }),
    'simulation/advance-real-time': (state: GameState, command: Extract<OfficeGameCommand, { type: 'simulation/advance-real-time' }>) => {
      const result = executeGameSimulationCommand(state, simulationCatalogs, { ...command, reservedForContracts: 0 });
      onSimulation({ visibleChange: result.events.length > 0 || result.state.status !== state.status, becameInactive: result.state.status !== 'active' });
      return accept(result.state);
    },
    'facility/contract': (state: GameState, command: Extract<OfficeGameCommand, { type: 'facility/contract' }>) => {
      const result = contractFacility(state.facilities, state.cash, INITIAL_FACILITY_CATALOG.costs, INITIAL_FACILITY_CATALOG, { ...command, date: dateOf(state) });
      return result.status === 'success' ? accept({ ...state, facilities: result.state, cash: result.cash }) : reject(result.reason);
    },
    'facility/purchase-item': (state: GameState, command: Extract<OfficeGameCommand, { type: 'facility/purchase-item' }>) => {
      if (INITIAL_FACILITY_CATALOG.inventoryItemsById[command.definitionId]?.kind !== 'server') return reject('only-servers-use-inventory');
      const result = purchaseInventoryItem(state.facilities, state.cash, INITIAL_FACILITY_CATALOG.costs, INITIAL_FACILITY_CATALOG, { ...command, date: dateOf(state) });
      return result.status === 'success' ? accept({ ...state, facilities: result.state, cash: result.cash }) : reject(result.reason);
    },
    'facility/purchase-and-place-item': (state: GameState, command: Extract<OfficeGameCommand, { type: 'facility/purchase-and-place-item' }>) => {
      const result = purchaseAndPlaceEquipment(state.facilities, state.cash, INITIAL_FACILITY_CATALOG.costs, INITIAL_FACILITY_CATALOG, { ...command, date: dateOf(state) });
      return result.status === 'success' ? accept({ ...state, facilities: result.state, cash: result.cash }) : reject(result.reason);
    },
    'facility/place-item': (state: GameState, command: Extract<OfficeGameCommand, { type: 'facility/place-item' }>) => resultToState(state, placeInventoryItem(state.facilities, INITIAL_FACILITY_CATALOG, command)),
    'facility/move-item': (state: GameState, command: Extract<OfficeGameCommand, { type: 'facility/move-item' }>) => {
      const result = movePlacedInventoryItem(state.facilities, INITIAL_FACILITY_CATALOG, command);
      return result.status === 'success' ? guardContract(state, { ...state, facilities: result.state }, command.confirmed === true) : reject('reason' in result ? result.reason : 'confirmation-required');
    },
    'facility/remove-item': (state: GameState, command: Extract<OfficeGameCommand, { type: 'facility/remove-item' }>) => {
      const result = removePlacedInventoryItem(state.facilities, state.servers, state.workforce, INITIAL_FACILITY_CATALOG, command);
      if (result.status !== 'success') return reject('reason' in result ? result.reason : 'confirmation-required');
      return guardContract(state, { ...state, facilities: result.state, servers: result.operations, workforce: result.workforce }, command.confirmed === true);
    },
    'facility/sell-item': (state: GameState, command: Extract<OfficeGameCommand, { type: 'facility/sell-item' }>) => {
      const inventoryItem = state.facilities.inventory.find((item) => item.id === command.itemId);
      if (inventoryItem === undefined || INITIAL_FACILITY_CATALOG.inventoryItemsById[inventoryItem.definitionId]?.kind !== 'server') return reject('only-servers-use-inventory');
      const result = sellInventoryItem(state.facilities, state.cash, INITIAL_FACILITY_CATALOG, { ...command, date: dateOf(state) });
      return result.status === 'success' ? accept({ ...state, facilities: result.state, cash: result.cash }) : reject(result.reason);
    },
    'facility/sell-placed-item': (state: GameState, command: Extract<OfficeGameCommand, { type: 'facility/sell-placed-item' }>) => {
      const result = sellPlacedEquipment(state.facilities, state.cash, state.servers, state.workforce, INITIAL_FACILITY_CATALOG, { ...command, date: dateOf(state) });
      if (result.status !== 'success') return reject(result.reason);
      if (isPlacedEquipmentSaleCommand(state, command) && command.saleConfirmationAccepted !== true) {
        return reject('confirmation-required');
      }
      return guardContract(state, { ...state, facilities: result.state, cash: result.cash, servers: result.operations, workforce: result.workforce }, command.confirmed === true);
    },
    'server/purchase-and-install': (state: GameState, command: Extract<OfficeGameCommand, { type: 'server/purchase-and-install' }>) => {
      const result = purchaseAndInstallServer(
        state.facilities,
        state.cash,
        state.servers,
        INITIAL_FACILITY_CATALOG,
        INITIAL_SERVER_CATALOG,
        { ...command, date: dateOf(state) },
      );
      return result.status === 'success'
        ? guardContract(state, {
            ...state,
            facilities: result.facilities,
            cash: result.cash,
            servers: result.operations,
          }, command.confirmed === true)
        : reject(result.reason);
    },
    'server/install': (state: GameState, command: Extract<OfficeGameCommand, { type: 'server/install' }>) => {
      const result = installServerInRack(state.facilities, state.servers, INITIAL_SERVER_CATALOG, command);
      return result.status === 'success' ? guardContract(state, { ...state, facilities: result.facilities, servers: result.operations }, command.confirmed === true) : reject(result.reason);
    },
    'server/remove': (state: GameState, command: Extract<OfficeGameCommand, { type: 'server/remove' }>) => {
      const result = removeServerFromRack(state.facilities, state.servers, INITIAL_SERVER_CATALOG, command);
      return result.status === 'success' ? guardContract(state, { ...state, facilities: result.facilities, servers: result.operations }, command.confirmed === true) : reject(result.reason);
    },
    'server/move': (state: GameState, command: Extract<OfficeGameCommand, { type: 'server/move' }>) => {
      const result = moveServerBetweenRacks(state.facilities, state.servers, INITIAL_SERVER_CATALOG, command);
      return result.status === 'success' ? guardContract(state, { ...state, facilities: result.facilities, servers: result.operations }, command.confirmed === true) : reject(result.reason);
    },
    'server/sell': (state: GameState, command: Extract<OfficeGameCommand, { type: 'server/sell' }>) => {
      const result = sellServer(state.facilities, state.cash, state.servers, INITIAL_FACILITY_CATALOG, INITIAL_SERVER_CATALOG, { ...command, date: dateOf(state) });
      return result.status === 'success'
        ? guardContract(state, { ...state, facilities: result.facilities, cash: result.cash, servers: result.operations }, command.confirmed === true)
        : reject(result.reason);
    },
    'workforce/reroll': (state: GameState, _command: Extract<OfficeGameCommand, { type: 'workforce/reroll' }>, dependencies: { readonly random: { next(): number } }) => resultToState(state, rerollRecruitmentCandidates(
      state.workforce,
      INITIAL_WORKFORCE_CATALOG,
      state.time.elapsedGameHours,
      dependencies.random.next,
      state.tutorial.status === 'pending' || state.tutorial.status === 'active'
        ? [INITIAL_GAME_CONTENT.tutorial.researcherRank]
        : [],
    )),
    'workforce/dismiss-at-seat': (state: GameState, command: Extract<OfficeGameCommand, { type: 'workforce/dismiss-at-seat' }>) => {
      const result = dismissResearcherAtSeat(state.workforce, state.facilities, INITIAL_FACILITY_CATALOG, { ...command, confirmed: command.confirmed === true });
      if (result.status === 'confirmation-required') return reject('confirmation-required');
      return result.status === 'success'
        ? guardContract(state, { ...state, workforce: result.state }, command.confirmed === true)
        : reject(result.reason);
    },
    'workforce/hire-at-seat': (state: GameState, command: Extract<OfficeGameCommand, { type: 'workforce/hire-at-seat' }>, dependencies: { readonly random: { next(): number } }) => {
      const result = hireResearcherAtSeat(state.workforce, state.cash, INITIAL_WORKFORCE_CATALOG, state.facilities, INITIAL_FACILITY_CATALOG, { ...command, date: dateOf(state) }, dependencies.random.next);
      return result.status === 'success'
        ? guardContract(state, { ...state, workforce: result.state, cash: result.cash }, true)
        : reject(result.reason);
    },
    'research/start': (state: GameState, command: Extract<OfficeGameCommand, { type: 'research/start' }>) => {
      const result = startResearch(state.research, state.cash, INITIAL_RESEARCH_CATALOG, { ...command, date: dateOf(state) });
      return result.status === 'success' ? accept({ ...state, research: result.state, cash: result.cash }) : result.status === 'confirmation-required' ? reject('confirmation-required') : reject(result.reason);
    },
    'model/place-block': (state: GameState, command: Extract<OfficeGameCommand, { type: 'model/place-block' }>) => resultToState(state, placeModelBlock(state.modelGraph, state.research, INITIAL_MODEL_BLOCK_CATALOG, command)),
    'model/remove-block': (state: GameState, command: Extract<OfficeGameCommand, { type: 'model/remove-block' }>) => resultToState(state, removeModelBlock(state.modelGraph, INITIAL_MODEL_BLOCK_CATALOG, command)),
    'model/add-sub-block': (state: GameState, command: Extract<OfficeGameCommand, { type: 'model/add-sub-block' }>) => resultToState(state, addModelSubBlock(state.modelGraph, state.research, INITIAL_MODEL_BLOCK_CATALOG, command)),
    'model/move-sub-block': (state: GameState, command: Extract<OfficeGameCommand, { type: 'model/move-sub-block' }>) => resultToState(state, moveModelSubBlock(state.modelGraph, INITIAL_MODEL_BLOCK_CATALOG, command)),
    'model/connect-sub-block': (state: GameState, command: Extract<OfficeGameCommand, { type: 'model/connect-sub-block' }>) => resultToState(state, connectModelSubBlock(state.modelGraph, state.research, INITIAL_MODEL_BLOCK_CATALOG, command)),
    'model/remove-sub-block': (state: GameState, command: Extract<OfficeGameCommand, { type: 'model/remove-sub-block' }>) => resultToState(state, removeModelSubBlock(state.modelGraph, INITIAL_MODEL_BLOCK_CATALOG, command)),
    'model/apply': (state: GameState, command: Extract<OfficeGameCommand, { type: 'model/apply' }>) => {
      const result = applyEditingModel(state.modelGraph, state.research, INITIAL_MODEL_BLOCK_CATALOG);
      return result.status === 'success' ? guardContract(state, { ...state, modelGraph: result.state }, command.confirmed === true) : reject('reason' in result ? result.reason : 'confirmation-required');
    },
    'campaign/start': (state: GameState, command: Extract<OfficeGameCommand, { type: 'campaign/start' }>) => {
      const result = startPromotionCampaign(state.promotionCampaign, state.cash, INITIAL_PROMOTION_CAMPAIGN_CATALOG, { ...command, date: dateOf(state) });
      return result.status === 'success' ? accept({ ...state, promotionCampaign: result.state, cash: result.cash }) : reject(result.reason);
    },
    'campaign/cancel': (state: GameState) => {
      const result = cancelPromotionCampaign(state.promotionCampaign);
      return result.status === 'success' ? accept({ ...state, promotionCampaign: result.state }) : reject(result.reason);
    },
    'contract/start': (state: GameState, command: Extract<OfficeGameCommand, { type: 'contract/start' }>) => {
      const result = startCompanyContract(state.companyContracts, state.cash, INITIAL_COMPANY_CONTRACT_CATALOG, contractContext(state), command);
      return result.status === 'success' ? accept({ ...state, companyContracts: result.state, cash: result.cash }) : reject(result.reason);
    },
    'loan/take': (state: GameState, command: Extract<OfficeGameCommand, { type: 'loan/take' }>) => loanResultToState(state, takeLoan(state.economy, state.cash, INITIAL_LOAN_CATALOG, { ...command, date: dateOf(state) })),
    'loan/repay': (state: GameState, command: Extract<OfficeGameCommand, { type: 'loan/repay' }>) => loanResultToState(state, repayLoan(state.economy, state.cash, INITIAL_LOAN_CATALOG, { ...command, date: dateOf(state) })),
    'bankruptcy/recover-with-loan': (state: GameState, command: Extract<OfficeGameCommand, { type: 'bankruptcy/recover-with-loan' }>) => {
      const result = recoverGameFromBankruptcy(state, INITIAL_LOAN_CATALOG, command.productId);
      return result.status === 'success' ? accept(result.state) : reject(result.reason);
    },
    'bankruptcy/finalize': (state: GameState) => {
      const result = finalizeGameBankruptcy(state);
      return result.status === 'success' ? accept(result.state) : reject(result.reason);
    },
    'ending/complete': (state: GameState) => {
      const result = completeGameEnding(state);
      return result.status === 'success' ? accept(result.state) : reject(result.reason);
    },
    'cheat/set-speed': (state: GameState, command: Extract<OfficeGameCommand, { type: 'cheat/set-speed' }>) => {
      if (!developmentCheatsEnabled) return reject('development-cheats-disabled');
      return accept({
        ...state,
        time: executeGameTimeCommand(state.time, { type: 'time/set-speed', speed: command.speed }),
      });
    },
    'cheat/add-cash': (state: GameState, command: Extract<OfficeGameCommand, { type: 'cheat/add-cash' }>) => {
      if (!developmentCheatsEnabled) return reject('development-cheats-disabled');
      if (!Number.isFinite(command.amount) || command.amount <= 0) return reject('invalid-cheat-cash-amount');
      return accept({ ...state, cash: recordCashIncome(state.cash, { date: dateOf(state), amount: command.amount, reason: CashChangeReason.DeveloperCheat, contentId: DEVELOPER_CHEAT_CASH_LEDGER_CONTENT_ID }) });
    },
    'cheat/complete-active-research': (state: GameState) => {
      if (!developmentCheatsEnabled) return reject('development-cheats-disabled');
      const result = completeActiveResearchImmediately(state.research, INITIAL_RESEARCH_CATALOG);
      if (result.status === 'rejected') return reject(result.reason);
      const completedState = { ...state, research: result.state };
      return accept(result.researchId === SINGULARITY_ENDING_RESEARCH.id ? startSingularityEnding(completedState) : completedState);
    },
    'cheat/unlock-all-research': (state: GameState) => {
      if (!developmentCheatsEnabled) return reject('development-cheats-disabled');
      return accept({
        ...state,
        research: completeAllResearchExceptImmediately(
          state.research,
          INITIAL_RESEARCH_CATALOG,
          [SINGULARITY_ENDING_RESEARCH.id],
        ),
      });
    },
    'cheat/trigger-bankruptcy': (state: GameState) => {
      if (!developmentCheatsEnabled) return reject('development-cheats-disabled');
      const result = startDeveloperBankruptcyCrisis(state);
      return result.status === 'success' ? accept(result.state) : reject(result.reason);
    },
    'cheat/activate-ending': (state: GameState) => {
      if (!developmentCheatsEnabled) return reject('development-cheats-disabled');
      const result = completeResearchImmediately(state.research, INITIAL_RESEARCH_CATALOG, SINGULARITY_ENDING_RESEARCH.id);
      if (result.status === 'rejected') return reject(result.reason);
      return accept(startSingularityEnding({ ...state, research: result.state }));
    },
  } as const;
}

const simulationCatalogs = {
  researchCatalog: INITIAL_RESEARCH_CATALOG,
  facilityCatalog: INITIAL_FACILITY_CATALOG,
  workforceCatalog: INITIAL_WORKFORCE_CATALOG,
  serverCatalog: INITIAL_SERVER_CATALOG,
  loanCatalog: INITIAL_LOAN_CATALOG,
  customerCatalog: INITIAL_GENERAL_CUSTOMER_CATALOG,
  customerSocialReviewCatalog: INITIAL_CUSTOMER_SOCIAL_REVIEW_CATALOG,
  demandEventCatalog: INITIAL_DEMAND_EVENT_CATALOG,
  modelBlockCatalog: INITIAL_MODEL_BLOCK_CATALOG,
  modelOperationsCatalog: INITIAL_MODEL_OPERATIONS_CATALOG,
  promotionCampaignCatalog: INITIAL_PROMOTION_CAMPAIGN_CATALOG,
  companyContractCatalog: INITIAL_COMPANY_CONTRACT_CATALOG,
};

const TUTORIAL_CONTENT_PRESENTATION = Object.freeze({
  basicResearchLabel: INITIAL_RESEARCH_CATALOG.definitionsById[
    INITIAL_GAME_CONTENT.tutorial.basicResearchId
  ]!.label,
  serverLabel: INITIAL_FACILITY_CATALOG.inventoryItemsById[
    INITIAL_GAME_CONTENT.tutorial.serverDefinitionId
  ]!.label!,
  researchSeatLabel: INITIAL_FACILITY_CATALOG.inventoryItemsById[
    INITIAL_GAME_CONTENT.tutorial.researchSeatDefinitionId
  ]!.label!,
  researcherRank: INITIAL_WORKFORCE_CATALOG.ranksByRank[
    INITIAL_GAME_CONTENT.tutorial.researcherRank
  ]!.rank,
});

const DEVELOPER_CHEAT_CASH_LEDGER_CONTENT_ID = 'add-cash';

const SINGULARITY_ENDING_RESEARCH = (() => {
  const definition = getResearchEndingDefinition(INITIAL_RESEARCH_CATALOG, 'singularity');
  if (definition === null) {
    throw new Error("Initial content is missing the 'singularity' research completion effect.");
  }
  return definition;
})();

const MAXIMUM_RESEARCH_MODEL_PERFORMANCE = getMaximumResearchModelPerformance(
  INITIAL_MODEL_BLOCK_CATALOG,
  INITIAL_RESEARCH_CATALOG,
  INITIAL_MODEL_OPERATIONS_CATALOG,
);

function toFinanceTabTutorialDisplayState(
  state: FinanceTabTutorialsState,
): FinanceTabTutorialDisplayState {
  return { loans: state.loans };
}

function toDisplayModelFromController(
  controller: GameController<OfficeGameCommand>,
  pendingConfirmation: OfficeGameCommand | null,
  developmentCheatsEnabled: boolean,
  playerSettings: PlayerSettings,
): OfficeGameDisplayModel {
  return {
    ...(controller.getDisplayModel() as OfficeGameDisplayModel),
    pendingConfirmation,
    developmentCheatsEnabled,
    promotionTutorial: playerSettings.promotionTutorial,
    financeTabTutorials: toFinanceTabTutorialDisplayState(playerSettings.financeTabTutorials),
  };
}

function toDisplayModel(
  state: GameState,
  pendingConfirmation: OfficeGameCommand | null,
  developmentCheatsEnabled = false,
  playerSettings: PlayerSettings = DEFAULT_PLAYER_SETTINGS,
): OfficeGameDisplayModel {
  const racks = state.facilities.facilities.flatMap((facility) => facility.placedItems
    .filter((item) => INITIAL_FACILITY_CATALOG.inventoryItemsById[item.definitionId]?.kind === 'server-rack')
    .map((item) => {
      const rackDefinition = INITIAL_SERVER_CATALOG.racksByDefinitionId[item.definitionId]!;
      return {
        itemId: item.itemId,
        definitionId: item.definitionId,
        facilityId: facility.id,
        ...getRackCapacity(state.facilities, state.servers, INITIAL_SERVER_CATALOG, item.itemId),
        installationBayCapacityU: rackDefinition.installationBayCapacityU ?? rackDefinition.totalU,
        monthlyElectricityDiscountPercent: rackDefinition.monthlyElectricityDiscountPercent ?? 0,
      };
    }));
  const researchPowerBreakdown = getWorkforceResearchPowerBreakdown(
    state.workforce,
    state.facilities,
    INITIAL_FACILITY_CATALOG,
    INITIAL_WORKFORCE_CATALOG.researchPowerPolicy,
    state.research.permanentBonuses.researchPowerFlat,
  );
  const power = researchPowerBreakdown.totalResearchPower;
  const contractReservation = getCompanyContractReservation(state.companyContracts, INITIAL_COMPANY_CONTRACT_CATALOG);
  const reservedResearchPower = contractReservation.researchPower;
  const totalServerCapacityPerDay = getCompanyServerCapacityPerDay(
    state.facilities,
    state.servers,
    INITIAL_SERVER_CATALOG,
    state.research.permanentBonuses,
  );
  const serviceModelPerformance = getServiceModelPerformance(state.modelGraph, INITIAL_MODEL_BLOCK_CATALOG);
  const dateTime = getCurrentGameDateTime(state.time);
  const currentDemandMultiplier = getCurrentDemandMultiplier(
    state.demandEvents,
    INITIAL_DEMAND_EVENT_CATALOG,
    dateTime.hour,
  );
  return {
    status: state.status,
    ending: state.endReason === 'singularity'
      ? {
          reason: 'singularity',
          research: {
            researchId: SINGULARITY_ENDING_RESEARCH.id,
            researchLabel: SINGULARITY_ENDING_RESEARCH.label,
          },
        }
      : null,
    cash: state.cash.current,
    financeHistory: getDailyCashSummaries(state.cash, dateOf(state)),
    dateTime,
    speed: state.time.speed,
    elapsedGameHours: state.time.elapsedGameHours,
    tutorial: state.tutorial,
    tutorialDefinition: INITIAL_GAME_CONTENT.tutorial,
    tutorialContent: TUTORIAL_CONTENT_PRESENTATION,
    promotionTutorial: playerSettings.promotionTutorial,
    financeTabTutorials: toFinanceTabTutorialDisplayState(playerSettings.financeTabTutorials),
    facilities: getFacilityDisplayProjection(state.facilities),
    facilityTemplates: Object.values(INITIAL_FACILITY_CATALOG.facilitiesById).flatMap((definition) => {
      if (definition.contractCostContentId === undefined
        || state.facilities.facilities.some((facility) => facility.definitionId === definition.id)) return [];
      return [{
        id: definition.id,
        label: definition.label!,
        visualKey: definition.visualKey,
        selectorIcon: definition.selectorIcon!,
        backgroundGradient: definition.backgroundGradient!,
        monthlyRent: definition.monthlyRent,
        contractCost: INITIAL_FACILITY_CATALOG.costs.amountsByContentId[definition.contractCostContentId]!,
        serverCapacityPercentBonus: definition.serverCapacityPercentBonus ?? 0,
      }];
    }),
    inventory: state.facilities.inventory.flatMap((item) => {
      const definition = INITIAL_FACILITY_CATALOG.inventoryItemsById[item.definitionId];
      if (definition === undefined) {
        throw new Error(`Unknown inventory item definition '${item.definitionId}'.`);
      }
      if (definition.kind !== 'server') return [];
      return [{ ...item, label: definition.label!, kind: definition.kind, visualKey: definition.visualKey, ...(definition.render === undefined ? {} : { render: definition.render }), ...(definition.workforceEffect === undefined ? {} : { workforceEffect: definition.workforceEffect }), ...(definition.footprint === undefined ? {} : { footprint: definition.footprint }) }];
    }),
    purchasableItems: Object.values(INITIAL_FACILITY_CATALOG.inventoryItemsById).flatMap((definition) => {
      if (definition.purchaseCostContentId === undefined || definition.kind === 'server') return [];
      const placeableDefinition = getPlaceableInventoryItemDefinition(INITIAL_FACILITY_CATALOG, definition.id);
      const rackDefinition = INITIAL_SERVER_CATALOG.racksByDefinitionId[placeableDefinition.id];
      return [{
        definitionId: placeableDefinition.id,
        label: placeableDefinition.label!,
        kind: placeableDefinition.kind,
        visualKey: placeableDefinition.visualKey,
        render: placeableDefinition.render,
        ...(placeableDefinition.workforceEffect === undefined ? {} : { workforceEffect: placeableDefinition.workforceEffect }),
        ...(rackDefinition === undefined ? {} : {
          rackTotalU: rackDefinition.totalU,
          rackMonthlyElectricityDiscountPercent: rackDefinition.monthlyElectricityDiscountPercent ?? 0,
        }),
        footprint: placeableDefinition.footprint,
        cost: INITIAL_FACILITY_CATALOG.costs.amountsByContentId[definition.purchaseCostContentId]!,
      }];
    }),
    server: {
      totalCapacityPerDay: totalServerCapacityPerDay,
      reservedCapacityPerDay: contractReservation.serverCapacityPerDay,
      availableToGeneralCustomersPerDay: Math.max(0, totalServerCapacityPerDay - contractReservation.serverCapacityPerDay),
      generalCustomerDemandPerDay: getGeneralCustomerServerDemandPerDay(
        state.customers,
        INITIAL_GENERAL_CUSTOMER_CATALOG,
        INITIAL_MODEL_OPERATIONS_CATALOG,
        serviceModelPerformance,
        currentDemandMultiplier,
      ),
      personalPcCapacityPerDay: INITIAL_SERVER_CATALOG.personalPcCapacityPerDay,
      installed: state.servers.installedServers,
      racks,
      rackTemplates: Object.values(INITIAL_SERVER_CATALOG.racksByDefinitionId).map((rack) => {
        const item = INITIAL_FACILITY_CATALOG.inventoryItemsById[rack.definitionId]!;
        return {
          ...rack,
          installationBayCapacityU: rack.installationBayCapacityU ?? rack.totalU,
          monthlyElectricityDiscountPercent: rack.monthlyElectricityDiscountPercent ?? 0,
          label: item.label!,
          cost: INITIAL_FACILITY_CATALOG.costs.amountsByContentId[item.purchaseCostContentId!]!,
          footprint: item.footprint!,
        };
      }),
      serverTemplates: Object.values(INITIAL_SERVER_CATALOG.serversByDefinitionId).map((server) => {
        const item = INITIAL_FACILITY_CATALOG.inventoryItemsById[server.definitionId]!;
        return { ...server, label: item.label!, visualKey: item.visualKey, cost: INITIAL_FACILITY_CATALOG.costs.amountsByContentId[item.purchaseCostContentId!]! };
      }),
    },
    workforce: { founderResearchPower: state.workforce.founder.researchPower, founderDisplayName: state.workforce.founder.displayName, founderAppearanceProfileId: state.workforce.founder.appearanceProfileId, totalResearchPower: power, nearbyFurnitureBoostedResearcherIds: researchPowerBreakdown.researchers.filter((researcher) => researcher.nearbyFurnitureBonus > 0).map((researcher) => researcher.researcherId), hiringCapacity: getResearcherHiringCapacity(state.facilities, INITIAL_FACILITY_CATALOG), researchers: state.workforce.researchers, candidates: state.workforce.recruitment.candidates, nextRerollAtElapsedGameHours: state.workforce.recruitment.nextRerollAtElapsedGameHours },
    research: {
      tree: createResearchTreeRewardLabels(getResearchTreeDisplay(state.research, INITIAL_RESEARCH_CATALOG), INITIAL_MODEL_BLOCK_CATALOG),
      progress: getGameResearchProgressDisplay(state, simulationCatalogs),
      confirmation: (() => {
        if (pendingConfirmation?.type !== 'research/start') return null;
        const confirmation = getResearchStartConfirmationDisplay(state.research, INITIAL_RESEARCH_CATALOG, pendingConfirmation.researchId, power, reservedResearchPower);
        return confirmation === null ? null : {
          ...confirmation,
          rewardPresentations: confirmation.rewards.map((reward) => createResearchRewardPresentation(reward, INITIAL_MODEL_BLOCK_CATALOG, confirmation.researchLabel)),
        };
      })(),
      availableResearchPower: Math.max(0, power - reservedResearchPower),
    },
    model: {
      ...getModelGraphDisplay(state.modelGraph, state.research, INITIAL_MODEL_BLOCK_CATALOG, INITIAL_MODEL_OPERATIONS_CATALOG),
      maximumPerformance: MAXIMUM_RESEARCH_MODEL_PERFORMANCE,
    },
    customers: getGeneralCustomerDisplay(
      state.customers,
      INITIAL_GENERAL_CUSTOMER_CATALOG,
      getCampaignPromotionBonus(state.promotionCampaign, INITIAL_PROMOTION_CAMPAIGN_CATALOG),
    ),
    customerHistory: state.customers.history,
    customerDemandHistory: state.customers.hourlyDemandHistory,
    customerSocialReviews: state.customerSocialReviews.history,
    demandEvents: {
      currentDemandMultiplier,
      active: state.demandEvents.activePublicEvent,
      history: getPublicDemandEventHistoryDisplay(state.demandEvents, INITIAL_DEMAND_EVENT_CATALOG),
    },
    campaign: {
      active: state.promotionCampaign.activeCampaign,
      bonus: getCampaignPromotionBonus(state.promotionCampaign, INITIAL_PROMOTION_CAMPAIGN_CATALOG),
      templates: INITIAL_PROMOTION_CAMPAIGN_CATALOG.campaigns.map((campaign) => ({
        ...campaign,
        weeklyCost: INITIAL_PROMOTION_CAMPAIGN_CATALOG.costs.amountsByContentId[campaign.costContentId]!,
        dailyCost: getPromotionCampaignDailyCost(campaign, INITIAL_PROMOTION_CAMPAIGN_CATALOG),
      })),
    },
    economy: {
      ...getEconomyDisplay(state.economy, INITIAL_LOAN_CATALOG, { time: state.time, monthlyUpkeep: getMonthlyUpkeep(state.facilities, state.servers, state.workforce, INITIAL_FACILITY_CATALOG, INITIAL_SERVER_CATALOG) }),
      loanTemplates: INITIAL_LOAN_CATALOG.products,
    },
    bankruptcyRecoveryLoanProductIds: getBankruptcyRecoveryLoanProductIds(state, INITIAL_LOAN_CATALOG),
    loanMaturityRisks: getLoanMaturityRisks(state),
    pendingConfirmation,
    confirmationDetails: getConfirmationDetails(state, pendingConfirmation),
    developmentCheatsEnabled,
  };
}

const facilityDisplayProjectionCache = new WeakMap<FacilityManagementState, OfficeGameDisplayModel['facilities']>();

function getFacilityDisplayProjection(facilities: FacilityManagementState): OfficeGameDisplayModel['facilities'] {
  const cached = facilityDisplayProjectionCache.get(facilities);
  if (cached !== undefined) return cached;

  const projection: OfficeGameDisplayModel['facilities'] = facilities.facilities.map((facility) => {
    const definition = INITIAL_FACILITY_CATALOG.facilitiesById[facility.definitionId]!;
    const placeableItemIds = facilities.facilities.flatMap((candidate) => candidate.placedItems)
      .filter((item) => INITIAL_FACILITY_CATALOG.inventoryItemsById[item.definitionId]?.footprint !== undefined)
      .map((item) => item.itemId);
    const validPlacementOriginsByItemIdAndOrientation = Object.fromEntries(placeableItemIds.map((itemId) => {
      const inventoryItem = facilities.inventory.find((item) => item.id === itemId);
      const placedItem = facilities.facilities.flatMap((candidate) => candidate.placedItems).find((item) => item.itemId === itemId);
      const itemDefinition = INITIAL_FACILITY_CATALOG.inventoryItemsById[(inventoryItem ?? placedItem)!.definitionId]!;
      const validFor = (orientation: FurnitureOrientation) => !isRotatableEquipmentKind(itemDefinition.kind) && orientation === 'o090'
        ? []
        : getValidFacilityPlacementOrigins(facilities, INITIAL_FACILITY_CATALOG, { facilityId: facility.id, itemId, orientation });
      return [itemId, { o000: validFor('o000'), o090: validFor('o090') }];
    }));
    const validPlacementOriginsByItemId = Object.fromEntries(placeableItemIds.map((itemId) => {
      const current = facilities.facilities.flatMap((candidate) => candidate.placedItems).find((item) => item.itemId === itemId)?.orientation ?? DEFAULT_FURNITURE_ORIENTATION;
      return [itemId, validPlacementOriginsByItemIdAndOrientation[itemId]![current]];
    }));
    const placeableDefinitions = Object.values(INITIAL_FACILITY_CATALOG.inventoryItemsById)
      .filter((item) => item.kind !== 'server' && item.purchaseCostContentId !== undefined && item.footprint !== undefined);
    const validPlacementOriginsByDefinitionIdAndOrientation = Object.fromEntries(placeableDefinitions.map((item) => [item.id, {
      o000: getValidFacilityPlacementOriginsForDefinition(facilities, INITIAL_FACILITY_CATALOG, { facilityId: facility.id, definitionId: item.id, orientation: 'o000' }),
      o090: isRotatableEquipmentKind(item.kind)
        ? getValidFacilityPlacementOriginsForDefinition(facilities, INITIAL_FACILITY_CATALOG, { facilityId: facility.id, definitionId: item.id, orientation: 'o090' })
        : [],
    }]));
    return {
      id: facility.id,
      definitionId: facility.definitionId,
      label: definition.label!,
      visualKey: definition.visualKey,
      selectorIcon: definition.selectorIcon!,
      backgroundGradient: definition.backgroundGradient!,
      ...(definition.ambientEffect === undefined ? {} : { ambientEffect: definition.ambientEffect }),
      floorTiles: definition.floorTiles,
      validPlacementOriginsByItemId,
      validPlacementOriginsByItemIdAndOrientation,
      validPlacementOriginsByDefinitionIdAndOrientation,
      placedItems: facility.placedItems.map((item) => {
        const itemDefinition = getPlaceableInventoryItemDefinition(INITIAL_FACILITY_CATALOG, item.definitionId);
        if (item.placementPolicy === undefined) {
          throw new Error(`Missing placement policy for placed item '${item.itemId}'.`);
        }
        const placementPolicy = item.placementPolicy;
        return {
          ...item,
          label: itemDefinition.label!,
          kind: itemDefinition.kind,
          visualKey: itemDefinition.visualKey,
          render: itemDefinition.render,
          footprint: getOrientedFootprint(itemDefinition.footprint, item.orientation),
          placementPolicy,
          canMove: placementPolicy === 'player-managed',
          canRemove: placementPolicy === 'player-managed',
          canSell: placementPolicy === 'player-managed',
          ...(itemDefinition.workforceEffect === undefined ? {} : { workforceEffect: itemDefinition.workforceEffect }),
          ...(itemDefinition.fixtureRole === undefined ? {} : { fixtureRole: itemDefinition.fixtureRole }),
        };
      }),
    };
  });
  facilityDisplayProjectionCache.set(facilities, projection);
  return projection;
}

function getLoanMaturityRisks(state: GameState): OfficeGameDisplayModel['loanMaturityRisks'] {
  const upkeep = getEconomyDisplay(state.economy, INITIAL_LOAN_CATALOG, { time: state.time, monthlyUpkeep: getMonthlyUpkeep(state.facilities, state.servers, state.workforce, INITIAL_FACILITY_CATALOG, INITIAL_SERVER_CATALOG) }).nextMonthlyUpkeep;
  const groups = new Map<string, { date: typeof upkeep.date; principal: number; interest: number }>();
  for (const loan of state.economy.activeLoans) {
    const product = INITIAL_LOAN_CATALOG.productsById[loan.productId];
    const key = `${loan.maturityDate.year}-${loan.maturityDate.month}-${loan.maturityDate.day}`;
    const prior = groups.get(key) ?? { date: loan.maturityDate, principal: 0, interest: 0 };
    groups.set(key, {
      date: loan.maturityDate,
      principal: prior.principal + loan.principal,
      interest: roundEconomyCurrency(prior.interest + getProjectedLoanMaturityInterest(loan, product)),
    });
  }
  return [...groups.values()].map((group) => {
    const includesMonthlyUpkeep = isFirstFriday(group.date);
    const interestDue = includesMonthlyUpkeep
      ? state.economy.activeLoans.reduce((total, loan) => {
          const product = INITIAL_LOAN_CATALOG.productsById[loan.productId];
          return roundEconomyCurrency(total + getProjectedLoanScheduledInterest(loan, product, group.date));
        }, 0)
      : group.interest;
    const requiredCash = roundEconomyCurrency(group.principal + interestDue + (includesMonthlyUpkeep ? upkeep.amount.total : 0));
    return { date: { ...group.date, hour: 0 }, requiredCash, shortfall: Math.max(0, roundEconomyCurrency(requiredCash - state.cash.current)) };
  }).filter((risk) => risk.shortfall > 0);
}

function roundEconomyCurrency(value: number): number {
  const currencyScale = 1 / LOAN_INTEREST_CURRENCY_UNIT;
  return Math.round((value + Number.EPSILON) * currencyScale) / currencyScale;
}

function getConfirmationDetails(state: GameState, command: OfficeGameCommand | null): readonly string[] {
  if (command === null) return [];
  if (isPlacedEquipmentSaleCommand(state, command) && command.saleConfirmationAccepted !== true) {
    const definition = getPlacedItemDefinition(state, command.itemId)!;
    return [
      GAME_TEXT.workspace.furnitureSaleConfirmation.target(definition.label!),
      GAME_TEXT.workspace.furnitureSaleConfirmation.price(definition.resaleValue!),
    ];
  }
  if (command.type === 'research/start') {
    const details = getResearchStartConfirmationDisplay(state.research, INITIAL_RESEARCH_CATALOG, command.researchId, getTotalResearchPower(
      state.workforce,
      state.facilities,
      INITIAL_FACILITY_CATALOG,
      INITIAL_WORKFORCE_CATALOG.researchPowerPolicy,
      state.research.permanentBonuses.researchPowerFlat,
    ), getCompanyContractReservation(state.companyContracts, INITIAL_COMPANY_CONTRACT_CATALOG).researchPower);
    if (details === null) return [];
    const metrics = [
      GAME_TEXT.research.confirmationCost(details.cost),
      GAME_TEXT.research.confirmationRequirement(details.requiredResearchPoints),
      GAME_TEXT.research.confirmationCompletionTime(details.estimatedGameHours),
    ];
    return details.hideRewardsInUi === true
      ? metrics
      : [...metrics, GAME_TEXT.research.confirmationEffect(details.rewards.map((reward) => createResearchRewardLabel(reward, INITIAL_MODEL_BLOCK_CATALOG, details.researchLabel)).join(', '))];
  }
  return command.type === 'workforce/dismiss-at-seat'
    ? [GAME_TEXT.workspace.dismissResearcherWarning]
    : [GAME_TEXT.workspace.genericActionImpactWarning];
}

function isPlacedEquipmentSaleCommand(
  state: GameState,
  command: OfficeGameCommand,
): command is Extract<OfficeGameCommand, { readonly type: 'facility/sell-placed-item' }> {
  if (command.type !== 'facility/sell-placed-item') return false;
  const kind = getPlacedItemDefinition(state, command.itemId)?.kind;
  return kind === 'furniture' || kind === 'server-rack';
}

function getPlacedItemDefinition(state: GameState, itemId: string) {
  const item = state.facilities.facilities
    .flatMap((facility) => facility.placedItems)
    .find((candidate) => candidate.itemId === itemId);
  return item === undefined ? undefined : INITIAL_FACILITY_CATALOG.inventoryItemsById[item.definitionId];
}

function guardContract(before: GameState, after: GameState, confirmed: boolean) {
  const guarded = executeCompanyContractGuardedAction(before.companyContracts, after.cash, INITIAL_COMPANY_CONTRACT_CATALOG, { action: after, contextAfterAction: contractContext(after) }, { confirmed });
  if (guarded.status === 'confirmation-required') return reject('confirmation-required');
  const customers = guarded.trustChange === 0 ? after.customers : { ...after.customers, trust: Math.max(0, after.customers.trust + guarded.trustChange) };
  return accept({ ...guarded.action, companyContracts: guarded.state, cash: guarded.cash, customers });
}

function contractContext(state: GameState) {
  return {
    totalServerCapacityPerDay: getCompanyServerCapacityPerDay(
      state.facilities,
      state.servers,
      INITIAL_SERVER_CATALOG,
      state.research.permanentBonuses,
    ),
    totalResearchPower: getTotalResearchPower(
      state.workforce,
      state.facilities,
      INITIAL_FACILITY_CATALOG,
      INITIAL_WORKFORCE_CATALOG.researchPowerPolicy,
      state.research.permanentBonuses.researchPowerFlat,
    ),
    trust: state.customers.trust,
    serviceModel: getServiceModelPerformance(state.modelGraph, INITIAL_MODEL_BLOCK_CATALOG),
  };
}

function resultToState(state: GameState, result: { readonly status: string; readonly state: unknown; readonly reason?: string }) {
  return result.status === 'success' ? accept({ ...state, ...(isFacilityState(result.state) ? { facilities: result.state } : isWorkforceState(result.state) ? { workforce: result.state } : { modelGraph: result.state as GameState['modelGraph'] }) }) : reject(result.reason ?? 'command-rejected');
}

function loanResultToState(state: GameState, result: ReturnType<typeof takeLoan>) {
  return result.status === 'success' ? accept({ ...state, economy: result.state, cash: result.cash }) : reject(result.reason);
}

function isFacilityState(value: unknown): value is GameState['facilities'] { return typeof value === 'object' && value !== null && 'facilities' in value && 'inventory' in value; }
function isWorkforceState(value: unknown): value is GameState['workforce'] { return typeof value === 'object' && value !== null && 'researchers' in value && 'recruitment' in value; }
function dateOf(state: GameState) { const { hour: _hour, ...date } = getCurrentGameDateTime(state.time); return date; }
function accept(state: GameState) { return { accepted: true as const, state }; }
function reject(reason: string) { return { accepted: false as const, reason }; }
function notify(listeners: ReadonlySet<() => void>) { for (const listener of listeners) listener(); }

function notifyCommandResultListeners(
  listeners: ReadonlySet<(event: OfficeGameCommandResultEvent) => void>,
  event: OfficeGameCommandResultEvent,
): void {
  for (const listener of listeners) listener(event);
}
