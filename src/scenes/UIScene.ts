import Phaser from 'phaser';
import { GAME_TEXT } from '../game/content/GameText';
import type { ParsedBridgeBayRuntimePackage } from '../game/assets/BridgeBayRuntimePackage';
import type { RuntimeAssetResolution } from '../game/assets/RuntimeAssetContract';
import {
  FACILITY_TILE_ATLAS_PACKAGE_REGISTRY_KEY,
  type FacilityTileAtlasPackage,
} from '../game/assets/FacilityTileAtlasPackage';
import {
  STANDALONE_RUNTIME_PACKAGE_REGISTRY_KEY,
  type ParsedStandaloneRuntimePackages,
} from '../game/assets/StandaloneRuntimePackages';
import {
  PERSONAL_PC_DESK_PACKAGE_REGISTRY_KEY,
  type PersonalPcDeskPackage,
} from '../game/assets/PersonalPcDeskPackage';
import {
  VISUAL_PRODUCTION_PACKAGE_REGISTRY_KEY,
  type VisualProductionPackage,
} from '../game/assets/VisualProductionPackage';
import { OFFICE_GAME_RUNTIME_KEY, RESEARCH_SEAT_RUNTIME_PACKAGE_KEY, RUNTIME_ASSET_RESOLUTION_KEY } from '../game/runtime/RegistryKeys';
import { GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../game/config';
import type { OfficeGameDisplayModel, OfficeGameRuntime } from '../game/runtime/OfficeGameRuntime';
import { isTutorialPassiveWaitStep } from '../game/domain/Tutorial';
import { Button } from '../ui/Button';
import { CustomerSocialActivityFeedback, CustomerSocialFeedLauncher, CustomerSocialFeedPanel } from '../ui/CustomerSocialFeed';
import {
  createCustomerSocialActivityFeedback,
  createCustomerSocialActivitySnapshot,
  getCustomerSocialActivitySwayEndX,
  type CustomerSocialActivityFeedbackPresentation,
  type CustomerSocialActivitySnapshot,
} from '../ui/CustomerSocialActivityPresentation';
import {
  createDeveloperCheatButtonLayout,
  DEVELOPER_CHEAT_TIME_SPEEDS,
  DEVELOPER_FULL_RESET_COPY,
  getNextDeveloperFullResetState,
  type DeveloperFullResetState,
} from '../ui/DeveloperCheatPresentation';
import {
  createCustomerSocialControlsVisibility,
  createCustomerSocialFeedHistory,
  createCustomerSocialFeedPresentation,
  getNextCustomerSocialFeedState,
  shouldCloseCustomerSocialFeedFromEmptyPointer,
  type CustomerSocialFeedState,
} from '../ui/CustomerSocialFeedPresentation';
import { DockButton } from '../ui/DockButton';
import { FacilitySelectorButton } from '../ui/FacilitySelectorButton';
import { createFacilitySelectorPresentation } from '../ui/FacilitySelectorPresentation';
import {
  createStatusBarPresentation,
  createStatusBarInputFromDisplayModel,
  BOTTOM_DOCK_BUTTON_LAYOUT,
  BOTTOM_MENU_ITEMS,
  CASH_STATUS_DETAILS_BOUNDS,
  CUSTOMER_STATUS_DETAILS_BOUNDS,
  CUSTOMER_SERVER_USAGE_BAR_LAYOUT,
  getBottomDockSurfaceLayout,
  getOverlayChromeLayout,
  getManagementTabForOfficeSelection,
  getPrimaryMenuForManagementTab,
  getWorkspaceTransition,
  getWorkspaceLayoutForMenu,
  isBottomDockMenu,
  LEFT_RAIL_BUTTON_LAYOUT,
  LEFT_MENU_ITEMS,
  MODEL_STATUS_BAR_GRAPH_LAYOUT,
  STATUS_BAR_CUSTOMER_BASE_BOUNDS,
  STATUS_BAR_CASH_BASE_BOUNDS,
  STATUS_BAR_METRIC_ICON_X,
  STATUS_BAR_METRIC_LAYOUT,
  STATUS_BAR_SETTINGS_BUTTON_LAYOUT,
  WORKSPACE_BACKDROP_ALPHA,
  type ManagementTab,
} from '../ui/OverlayUiPresentation';
import {
  createCalendarOverlayPresentation,
  moveCalendarMonth,
  toggleCalendarOverlay,
  type CalendarEventKind,
  type CalendarMonth,
} from '../ui/CalendarOverlayPresentation';
import { createCashDeltaPresentation, type CashDeltaTone } from '../ui/CashDeltaPresentation';
import {
  createCashStatusInteractionState,
  createCashStatusPresentation,
  getCashStatusPointerTargets,
  isCashStatusDetailsVisible,
  updateCashStatusInteractionState,
  type CashStatusInteractionState,
} from '../ui/CashStatusPresentation';
import {
  createResearchWorkforceMetricPresentation,
  createResearchWorkforceMetricState,
  getResearchWorkforceMetricPointerTargets,
  updateResearchWorkforceMetricState,
  type ResearchWorkforceMetricState,
} from '../ui/ResearchWorkforceMetricPresentation';
import {
  createModelStatusInteractionState,
  getModelStatusPointerTargets,
  isModelStatusDetailsVisible,
  type ModelStatusInteractionState,
} from '../ui/ModelStatusPresentation';
import {
  createCustomerStatusInteractionState,
  createCustomerStatusPresentation,
  getCustomerStatusPointerTargets,
  isCustomerStatusDetailsVisible,
  updateCustomerStatusInteractionState,
  type CustomerStatusInteractionState,
} from '../ui/CustomerStatusPresentation';
import {
  CUSTOMER_DEMAND_SERIES_COLORS,
  createCustomerDemandTooltipPresentation,
  type CustomerDemandChartPresentation,
  type CustomerDemandSeries,
} from '../ui/CustomerDemandChartPresentation';
import { OverlaySurface } from '../ui/OverlaySurface';
import { createFinanceHistoryPresentation, type FinanceHistoryPresentation } from '../ui/FinanceHistoryPresentation';
import {
  getCompactWorkspaceBounds,
  getCompactWorkspaceContentLayout,
  RESEARCH_INSPECTOR_WIDTH,
  getWorkspaceBodySurfaceGeometry,
} from '../ui/CompactWorkspaceLayout';
import { ResearchNodeButton } from '../ui/ResearchNodeButton';
import {
  RESEARCH_CANVAS_ZOOM,
  RESEARCH_WORKSPACE_HEADER,
  createResearchInspectorPresentation,
  createResearchTreeLayout,
  getResearchCanvasZoomAfterWheel,
  getCenteredResearchCanvasPan,
  moveResearchCanvasPan,
  zoomResearchCanvasAtPoint,
  type ResearchCanvasPan,
} from '../ui/ResearchOverlayPresentation';
import {
  FINANCE_WORKSPACE_TABS,
  createFacilityLeaseLines,
  createRecruitmentCandidateStatLines,
  getFacilityTemplateAction,
  getSystemWorkspaceMeta,
  getWorkforceRerollAction,
} from '../ui/SystemWorkspacePresentation';
import {
  createFacilityWorkspaceLayout,
  createStaffWorkspaceLayout,
  getStaffResearcherActionLayout,
  getSystemWorkspaceContentGrid,
  getSystemWorkspaceHeaderLayout,
  getSystemWorkspaceInnerLayout,
} from '../ui/SystemWorkspaceLayout';
import { navigateToResearcherOffice } from '../ui/ResearcherOfficeNavigation';
import {
  createResearcherSeatAssignmentPresentation,
  sortResearchersForStaffWorkspace,
} from '../ui/ResearcherSeatAssignmentPresentation';
import { createServerRackManagementPresentation } from '../ui/ServerRackManagementPresentation';
import { createUiIcon } from '../ui/UiIcon';
import {
  createTimeControlLayout,
  shouldHandleTimeToggleShortcut,
  TIME_SPEED_BUTTON_HEIGHT,
  TIME_SPEED_BUTTON_WIDTH,
  TIME_STOP_BUTTON_HEIGHT,
  TIME_STOP_BUTTON_ICON,
  TIME_STOP_BUTTON_WIDTH,
} from '../ui/TimeControlPresentation';
import { UI_THEME } from '../ui/UiTheme';
import { UI_LAYER_DEPTH } from '../ui/UiLayerDepth';
import { WorkspaceActionButton } from '../ui/WorkspaceActionButton';
import { getClippedLocalRectangle, type ViewportRectangle } from '../ui/ViewportClipping';
import {
  createSingularityResearchCompletionNotificationPresentation,
  getResearchCompletionNotificationLayout,
  resolveCompletedResearchNotification,
  type ActiveResearchNotificationSource,
  type ResearchCompletionNotificationPresentation,
} from '../ui/ResearchCompletionNotificationPresentation';
import { createActionConfirmationLayout } from '../ui/ActionConfirmationLayout';
import {
  PAUSE_MENU_LAYOUT,
  createPauseMenuSession,
  getEscapeAction,
  returnToMainMenuWithoutSaving,
  shouldHandleEscapeShortcut,
  type PauseMenuState,
} from '../ui/PauseMenuPresentation';
import {
  MAIN_MENU_EXIT_CONFIRMATION,
  PAUSE_MENU_HEADER,
  TERMINAL_STATE_HEADER,
  getActionConfirmationHeader,
  getCalendarOverlayHeader,
} from '../ui/ConciseUiCopyPresentation';
import {
  MANAGEMENT_SCROLL_STEP,
  getManagementScrollIndicator,
  getManagementScrollLimit,
  doesManagementControlIntersectViewport,
} from './ManagementLayout';
import { captureWheelInBounds } from './SceneInputPolicy';
import {
  MONITOR_META_PACKAGE_REGISTRY_KEY,
  type MonitorMetaPackage,
} from '../game/assets/MonitorMetaPackage';
import {
  ENDING_PRESENTATION_TIMING,
  createEndingFacilityVisitOrder,
  createEndingMonitorAssetPlan,
  createEndingMonitorSequencePresentation,
  shouldCompleteEndingAt,
  shouldStartEndingPresentation,
  type EndingMonitorAssetFrame,
  type EndingSequencePresentation,
} from './EndingPresentation';
import {
  completeEndingBeforeTitle,
  EndingFlowRunIdentity,
  persistEndingBeforePresentation,
  retryCompletedEndingBeforeTitle,
  type EndingFlowRunToken,
} from './EndingPersistenceFlow';
import {
  MONITOR_ENTRY_FADE_EASE,
  MONITOR_STATIC_REFRESH_MS,
  createMonitorScanlinePresentation,
  createMonitorStaticSequence,
  type MonitorStaticSequence,
  type InGameEntryTransitionData,
} from './MonitorPresentation';
import { OFFICE_FOCUS_RESEARCHER_EVENT, type OfficeScene } from './OfficeScene';
import { PointerSafeRenderGate } from './PointerSafeRenderGate';
import { SceneListenerLifecycle } from './SceneListenerLifecycle';
import { disposeUiSceneTransitionTween } from './UISceneLifecycle';
import { FACILITY_MOVE_TRANSITION, FacilityTransitionController, contractFacilityAndSelect } from './FacilityTransition';
import { EndingFacilitySequenceController } from './EndingFacilitySequence';
import { RESEARCH_EFFECT_FONT_SIZE } from './ResearchPresentation';
import { createEquipmentManagementActions } from './EquipmentManagementPresentation';
import {
  createCharacterCardPreview,
  createEquipmentCardPreview,
  createFacilityCardPreview,
  type UiAssetPreview,
  type UiAssetPreviewPackages,
} from './UiAssetPreviewPresentation';
import {
  CHARACTER_APPEARANCE_RESEARCH_SEAT_REGISTRY_KEY,
  type CharacterAppearanceResearchSeatPackage,
} from '../game/assets/CharacterAppearanceResearchSeatPackage';
import {
  CHARACTER_THUMBNAIL_PACKAGE_REGISTRY_KEY,
  resolveCharacterThumbnail,
  type CharacterThumbnailPackage,
} from '../game/assets/CharacterThumbnailPackage';
import {
  SEATED_CHARACTER_HOVER_CLEAR_EVENT,
  SEATED_CHARACTER_HOVER_EVENT,
  SEATED_CHARACTER_HOVER_LAYOUT,
  createSeatedCharacterHoverPresentation,
  type SeatedCharacterHoverEventPayload,
} from './SeatedCharacterHoverPresentation';
import { snapLogicalCoordinateToRenderPixel } from '../game/RuntimeRenderQuality';
import {
  applyTextRenderQuality,
  configureSceneLogicalViewport,
  getLogicalPointerPosition,
  getSceneRenderQuality,
} from './SceneRenderQuality';
import { configureLogicalViewportLayer } from './LogicalViewportLayer';
import {
  createTutorialBlockers,
  createTutorialCustomerGrowthTarget,
  createTutorialOverlayPresentation,
  getTutorialSpotlightPulse,
  TUTORIAL_SPOTLIGHT_PADDING,
  TUTORIAL_SPOTLIGHT_PULSE,
  type TutorialRectangle,
  type TutorialTargetKey,
} from '../ui/TutorialOverlayPresentation';
import {
  createPromotionTutorialPresentation,
  getPromotionTutorialCommandForTabEntry,
} from '../ui/PromotionTutorialPresentation';
import {
  createFinanceTabTutorialPresentation,
  getFinanceTabTutorialCommandForTabEntry,
  isFinanceTabTutorialActive,
} from '../ui/FinanceTabTutorialPresentation';
import { getCalendarOverlayLayout } from './CalendarOverlayLayout';
import { createLoanWorkspacePresentation, getLoanWorkspaceContentHeight } from '../ui/LoanWorkspacePresentation';
import {
  createModelApplyAlertPresentation,
  createModelStatTooltipPresentation,
  MODEL_GRAPH_CANVAS_RADIUS,
  MODEL_GRAPH_GRID_SIZE,
  MODEL_GRAPH_SUB_BLOCK_SIZE,
  MODEL_GRAPH_WORLD,
  createModelGraphCableGeometry,
  createModelGraphWorkspaceLayout,
  filterMainBlocksForSlot,
  filterSubBlocksForLibrary,
  getModelGraphCanvasClip,
  getModelGraphLibraryCardHitArea,
  getModelGraphLibraryClip,
  getModelGraphLibrarySubtitle,
  getModelGraphLibrarySelectionAfterCanvasGesture,
  getModelApplyAlertLayout,
  getModelStatDeltaPresentation,
  getModelStatTooltipLayout,
  isModelGraphCanvasClick,
  isPointInsideModelGraphRectangle,
  modelGraphPointToScreen,
  moveModelGraphPan,
  screenToModelGraphPoint,
  type ModelGraphPan,
  type ModelGraphRectangle,
  type ModelStatKey,
} from '../ui/ModelGraphWorkspacePresentation';

export const SIMULATION_PULSE_MILLISECONDS = 250;

const DATE_CONTROL_BOUNDS = { x: 10, y: 10, width: 168, height: 60 } as const;
const STATUS_BAR_MODEL_BASE_BOUNDS = { ...STATUS_BAR_METRIC_LAYOUT.model, y: 10, height: 60 } as const;
const MODEL_STATUS_DETAILS_BOUNDS = { x: 190, y: 78, width: 380, height: 208 } as const;
const RESEARCH_WORKFORCE_BASE_BOUNDS = { ...STATUS_BAR_METRIC_LAYOUT['research-workforce'], y: 10, height: 60 } as const;
const RESEARCHER_POPOVER_BOUNDS = { x: 1065, y: 76, width: 158, height: 62 } as const;
const CALENDAR_OVERLAY_LAYOUT = { x: 88, y: 78, width: 330, height: 348 } as const;

const CALENDAR_EVENT_COLOR: Readonly<Record<CalendarEventKind, number>> = {
  'monthly-upkeep': UI_THEME.color.warning,
  'loan-interest': UI_THEME.color.primary600,
  'loan-maturity': UI_THEME.color.danger,
  'public-demand-event': UI_THEME.color.accentCyan,
};

const CASH_DELTA_COLOR: Readonly<Record<CashDeltaTone, string>> = {
  positive: UI_THEME.text.positive,
  negative: UI_THEME.text.danger,
  neutral: UI_THEME.text.muted,
};

interface OfficeSelection {
  readonly label: string;
  readonly facilityId: string;
  readonly itemId?: string;
  readonly researcherId?: string;
}

interface ResearchCanvasDrag {
  readonly pointerId: number;
  readonly lastX: number;
  readonly lastY: number;
}

interface ModelCanvasDrag extends ResearchCanvasDrag {
  readonly startX: number;
  readonly startY: number;
  readonly moved: boolean;
}

interface ModelConnectionDrag {
  readonly pointerId: number;
  readonly nodeId: string;
  readonly currentX: number;
  readonly currentY: number;
}

interface ModelPortHitTarget {
  readonly mainSlotId: string;
  readonly portId: string;
  readonly x: number;
  readonly y: number;
  readonly compatibleBlockIds: readonly string[];
}

export class UIScene extends Phaser.Scene {
  private runtime!: OfficeGameRuntime;
  private root?: Phaser.GameObjects.Container;
  private activeFacilityId: string | null = null;
  private tab: ManagementTab = 'overview';
  private workspaceOpen = false;
  private calendarOpen = false;
  private calendarMonth: CalendarMonth | null = null;
  private modelStatusInteractionState: ModelStatusInteractionState = createModelStatusInteractionState();
  private cashStatusInteractionState: CashStatusInteractionState = createCashStatusInteractionState();
  private researchWorkforceMetricState: ResearchWorkforceMetricState = createResearchWorkforceMetricState();
  private customerStatusInteractionState: CustomerStatusInteractionState = createCustomerStatusInteractionState();
  private selectedResearchId: string | null = null;
  private researchPan: ResearchCanvasPan = { x: 0, y: 0 };
  private researchZoom: number = RESEARCH_CANVAS_ZOOM.default;
  private researchPanInitialized = false;
  private researchCanvasLayoutSize = { width: 0, height: 0 };
  private researchCanvasContentSize = { width: 0, height: 0 };
  private researchCanvasDrag: ResearchCanvasDrag | null = null;
  private modelPan: ModelGraphPan = { x: 0, y: 0 };
  private modelCanvasDrag: ModelCanvasDrag | null = null;
  private modelConnectionDrag: ModelConnectionDrag | null = null;
  private modelCanvasViewport: ModelGraphRectangle | null = null;
  private modelLibraryViewport: ModelGraphRectangle | null = null;
  private modelPortHitTargets: readonly ModelPortHitTarget[] = [];
  private selectedModelMainSlotId: string | null = null;
  private modelLibraryScroll = 0;
  private selectedObjectLabel: string = GAME_TEXT.workspace.selectedObjectNone;
  private selectedItem: { readonly facilityId: string; readonly itemId: string; readonly label: string } | null = null;
  private selectedResearcherId: string | null = null;
  private researcherSeatPopupItemId: string | null = null;
  private researcherSeatPopupPage = 0;
  private serverRackPopupItemId: string | null = null;
  private serverRackPopupTab: 'installed' | 'owned' | 'purchase' | 'move' = 'installed';
  private serverRackPopupPage = 0;
  private movingServerItemId: string | null = null;
  private nextGeneratedId = 1;
  private managementScroll = 0;
  private managementContent?: Phaser.GameObjects.Container;
  private customerSocialFeedState: CustomerSocialFeedState = 'closed';
  private customerSocialFeedScrollOffset = 0;
  private customerSocialActivitySnapshot: CustomerSocialActivitySnapshot | null = null;
  private readonly customerSocialActivityEffects = new Set<CustomerSocialActivityFeedback>();
  private cheatPanelOpen = false;
  private developerFullResetState: DeveloperFullResetState = 'idle';
  private pauseMenu: PauseMenuState = 'closed';
  private resumeOnPauseMenuClose = false;
  private unsubscribe?: () => void;
  private lastRenderedStatus: OfficeGameDisplayModel['status'] | null = null;
  private readonly renderGate = new PointerSafeRenderGate();
  private simulationPulseTimer?: Phaser.Time.TimerEvent;
  private tutorialStartTimer?: Phaser.Time.TimerEvent;
  private readonly tutorialTargets = new Map<TutorialTargetKey, TutorialRectangle>();
  private readonly tutorialSpotlightOutlines = new Set<Phaser.GameObjects.Graphics>();
  private readonly tutorialSpotlightPulse = { ...getTutorialSpotlightPulse(0) };
  private tutorialSpotlightPulseActive = false;
  private endingStaticTimer?: Phaser.Time.TimerEvent;
  private endingUiExitRoot?: Phaser.GameObjects.Container;
  private researchCompletionNotificationRoot?: Phaser.GameObjects.Container;
  private researchCompletionProgressBar?: Phaser.GameObjects.Rectangle;
  private modelApplyAlertRoot?: Phaser.GameObjects.Container;
  private lastActiveResearchNotificationSource: ActiveResearchNotificationSource | null = null;
  private readonly endingStaticSequences: MonitorStaticSequence[] = [];
  private readonly endingTimers: Phaser.Time.TimerEvent[] = [];
  private endingActive = false;
  private endingPreparationActive = false;
  private endingCompletionDispatched = false;
  private endingFadeOutActive = false;
  private endingFacilitySequence?: EndingFacilitySequenceController;
  private readonly endingFlowRuns = new EndingFlowRunIdentity();
  private endingFlowRunToken: EndingFlowRunToken = 0;
  private readonly officeSelectionListenerLifecycle = new SceneListenerLifecycle();
  private seatedCharacterHoverRoot?: Phaser.GameObjects.Container;
  private entryFadeInDurationMs = 0;
  private facilityTransition?: FacilityTransitionController;

  constructor() { super(SCENE_KEYS.ui); }

  init(data: InGameEntryTransitionData = {}): void {
    this.root = undefined;
    this.lastRenderedStatus = null;
    this.pauseMenu = 'closed';
    this.calendarOpen = false;
    this.calendarMonth = null;
    this.modelStatusInteractionState = createModelStatusInteractionState();
    this.cashStatusInteractionState = createCashStatusInteractionState();
    this.researchWorkforceMetricState = createResearchWorkforceMetricState();
    this.customerStatusInteractionState = createCustomerStatusInteractionState();
    this.customerSocialFeedState = 'closed';
    this.customerSocialFeedScrollOffset = 0;
    this.customerSocialActivitySnapshot = null;
    this.customerSocialActivityEffects.clear();
    this.cheatPanelOpen = false;
    this.developerFullResetState = 'idle';
    this.researchPan = { x: 0, y: 0 };
    this.researchZoom = RESEARCH_CANVAS_ZOOM.default;
    this.researchPanInitialized = false;
    this.researchCanvasLayoutSize = { width: 0, height: 0 };
    this.researchCanvasContentSize = { width: 0, height: 0 };
    this.researchCanvasDrag = null;
    this.modelPan = { x: 0, y: 0 };
    this.modelCanvasDrag = null;
    this.modelConnectionDrag = null;
    this.modelCanvasViewport = null;
    this.modelLibraryViewport = null;
    this.modelPortHitTargets = [];
    this.selectedModelMainSlotId = null;
    this.modelLibraryScroll = 0;
    this.researcherSeatPopupItemId = null;
    this.researcherSeatPopupPage = 0;
    this.serverRackPopupItemId = null;
    this.serverRackPopupTab = 'installed';
    this.serverRackPopupPage = 0;
    this.movingServerItemId = null;
    this.resumeOnPauseMenuClose = false;
    this.simulationPulseTimer = undefined;
    this.tutorialStartTimer = undefined;
    this.tutorialTargets.clear();
    this.tutorialSpotlightOutlines.clear();
    this.tutorialSpotlightPulse.scale = TUTORIAL_SPOTLIGHT_PULSE.minScale;
    this.tutorialSpotlightPulse.alpha = TUTORIAL_SPOTLIGHT_PULSE.minAlpha;
    this.tutorialSpotlightPulseActive = false;
    this.endingStaticTimer = undefined;
    this.endingUiExitRoot = undefined;
    this.researchCompletionNotificationRoot = undefined;
    this.researchCompletionProgressBar = undefined;
    this.modelApplyAlertRoot = undefined;
    this.lastActiveResearchNotificationSource = null;
    this.endingStaticSequences.length = 0;
    this.endingTimers.length = 0;
    this.endingActive = false;
    this.endingPreparationActive = false;
    this.endingCompletionDispatched = false;
    this.endingFadeOutActive = false;
    this.endingFacilitySequence = undefined;
    this.endingFlowRunToken = this.endingFlowRuns.beginRun();
    this.seatedCharacterHoverRoot = undefined;
    this.entryFadeInDurationMs = data.entryFadeInDurationMs ?? 0;
    this.facilityTransition = undefined;
  }

  create(): void {
    this.runtime = this.registry.get(OFFICE_GAME_RUNTIME_KEY) as OfficeGameRuntime;
    this.customerSocialActivitySnapshot = createCustomerSocialActivitySnapshot(this.runtime.getDisplayModel().customers);
    configureSceneLogicalViewport(this);
    const entryFadeActive = this.entryFadeInDurationMs > 0;
    this.input.enabled = !entryFadeActive;
    this.cameras.main.setAlpha(entryFadeActive ? 0 : 1);
    const office = this.scene.get(SCENE_KEYS.office) as OfficeScene;
    this.facilityTransition = new FacilityTransitionController({
      setInputEnabled: (enabled) => {
        this.input.enabled = enabled;
        office.input.enabled = enabled;
      },
      fadeOut: (durationMs, complete) => {
        this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, complete);
        office.cameras.main.fadeOut(durationMs, 0, 0, 0);
        this.cameras.main.fadeOut(durationMs, 0, 0, 0);
      },
      swapFacility: (facilityId) => {
        this.activeFacilityId = facilityId;
        this.managementScroll = 0;
        office.events.emit('facility-select', facilityId);
        this.render(true);
      },
      fadeIn: (durationMs, complete) => {
        this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_IN_COMPLETE, complete);
        office.cameras.main.fadeIn(durationMs, 0, 0, 0);
        this.cameras.main.fadeIn(durationMs, 0, 0, 0);
      },
    });
    this.officeSelectionListenerLifecycle.bind(
      () => office.events.on('office-selection', this.handleOfficeSelection),
      () => office.events.off('office-selection', this.handleOfficeSelection),
    );
    this.officeSelectionListenerLifecycle.bind(
      () => office.events.on(SEATED_CHARACTER_HOVER_EVENT, this.handleSeatedCharacterHover),
      () => office.events.off(SEATED_CHARACTER_HOVER_EVENT, this.handleSeatedCharacterHover),
    );
    this.officeSelectionListenerLifecycle.bind(
      () => office.events.on(SEATED_CHARACTER_HOVER_CLEAR_EVENT, this.clearSeatedCharacterHover),
      () => office.events.off(SEATED_CHARACTER_HOVER_CLEAR_EVENT, this.clearSeatedCharacterHover),
    );
    this.lastActiveResearchNotificationSource = this.getActiveResearchNotificationSource(this.runtime.getDisplayModel());
    this.unsubscribe = this.runtime.subscribe(() => this.handleRuntimeNotification());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.dispose());
    this.input.keyboard?.on('keydown-ESC', this.handleEscape, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.input.keyboard?.off('keydown-ESC', this.handleEscape, this));
    this.input.keyboard?.addCapture('SPACE');
    this.input.keyboard?.on('keydown-SPACE', this.handleTimeToggle, this);
    this.input.on('pointerup', () => {
      if (this.renderGate.release()) this.render();
    });
    this.input.on('pointerdown', this.handleCustomerSocialFeedEmptyPointerDown, this);
    this.input.on('pointermove', this.handleResearchCanvasPointerMove, this);
    this.input.on('pointermove', this.handleModelCanvasPointerMove, this);
    this.input.on('pointermove', this.handleModelStatusPointerMove, this);
    this.input.on('pointermove', this.handleCashStatusPointerMove, this);
    this.input.on('pointermove', this.handleResearchWorkforcePointerMove, this);
    this.input.on('pointermove', this.handleCustomerStatusPointerMove, this);
    this.input.on('pointerup', this.handleResearchCanvasPointerUp, this);
    this.input.on('pointerup', this.handleModelCanvasPointerUp, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.off('pointermove', this.handleResearchCanvasPointerMove, this);
      this.input.off('pointermove', this.handleModelCanvasPointerMove, this);
      this.input.off('pointermove', this.handleModelStatusPointerMove, this);
      this.input.off('pointermove', this.handleCashStatusPointerMove, this);
      this.input.off('pointermove', this.handleResearchWorkforcePointerMove, this);
      this.input.off('pointermove', this.handleCustomerStatusPointerMove, this);
      this.input.off('pointerup', this.handleResearchCanvasPointerUp, this);
      this.input.off('pointerup', this.handleModelCanvasPointerUp, this);
      this.input.off('pointerdown', this.handleCustomerSocialFeedEmptyPointerDown, this);
    });
    this.input.on('wheel', (pointer: Phaser.Input.Pointer, _objects: unknown, _dx: number, dy: number) => {
      if (!this.workspaceOpen) return;
      const logicalPointer = getLogicalPointerPosition(pointer, this.cameras.main);
      if (this.tab === 'research') {
        const viewport = this.getResearchTreeViewport();
        if (!captureWheelInBounds(this.input, logicalPointer, viewport)) return;
        const layout = createResearchTreeLayout(this.runtime.getDisplayModel().research.tree, viewport);
        this.ensureResearchCanvasPan(layout, viewport);
        const nextZoom = getResearchCanvasZoomAfterWheel(this.researchZoom, dy);
        if (nextZoom === this.researchZoom) return;
        this.researchPan = zoomResearchCanvasAtPoint(
          this.researchPan,
          this.researchZoom,
          nextZoom,
          { x: logicalPointer.x - viewport.x, y: logicalPointer.y - viewport.y },
          this.researchCanvasLayoutSize,
          viewport,
        );
        this.researchZoom = nextZoom;
        this.researchCanvasContentSize = {
          width: this.researchCanvasLayoutSize.width * this.researchZoom,
          height: this.researchCanvasLayoutSize.height * this.researchZoom,
        };
        this.render();
        return;
      }
      if (this.tab === 'model') {
        const library = this.modelLibraryViewport;
        if (library === null || !captureWheelInBounds(this.input, logicalPointer, library)) return;
        const subBlockCount = filterSubBlocksForLibrary(this.runtime.getDisplayModel().model.availableBlocks).length;
        const visibleHeight = Math.max(0, library.height - 82);
        const contentHeight = subBlockCount * 62;
        this.modelLibraryScroll = Phaser.Math.Clamp(this.modelLibraryScroll + Math.sign(dy) * 54, 0, Math.max(0, contentHeight - visibleHeight));
        this.render();
        return;
      }
      const activeLayout = this.getActiveWorkspaceLayout();
      if (!captureWheelInBounds(this.input, logicalPointer, {
        x: activeLayout.workspace.x,
        y: activeLayout.viewport.top,
        width: activeLayout.workspace.width,
        height: activeLayout.viewport.height,
      })) return;
      const view = this.runtime.getDisplayModel();
      this.managementScroll = Phaser.Math.Clamp(
        this.managementScroll + Math.sign(dy) * MANAGEMENT_SCROLL_STEP,
        0,
        getManagementScrollLimit(this.managementContentHeight(view), activeLayout.viewport.height),
      );
      this.render();
    });
    this.render();
    if (entryFadeActive) {
      this.tweens.add({
        targets: this.cameras.main,
        alpha: 1,
        duration: this.entryFadeInDurationMs,
        ease: MONITOR_ENTRY_FADE_EASE,
        onComplete: () => {
          this.input.enabled = true;
          this.startSimulationPulse();
        },
      });
    } else {
      this.startSimulationPulse();
    }
  }

  private startSimulationPulse(): void {
    if (this.simulationPulseTimer !== undefined) return;
    this.simulationPulseTimer = this.time.addEvent({
      delay: SIMULATION_PULSE_MILLISECONDS,
      loop: true,
      callback: () => {
        if (!this.endingActive) this.runtime.dispatch({ type: 'simulation/advance-real-time', elapsedRealMilliseconds: SIMULATION_PULSE_MILLISECONDS });
      },
    });
    this.scheduleTutorialStart();
  }

  private scheduleTutorialStart(): void {
    if (this.tutorialStartTimer !== undefined || this.runtime.getDisplayModel().tutorial.status !== 'pending') return;
    this.tutorialStartTimer = this.time.delayedCall(
      this.runtime.getDisplayModel().tutorialDefinition.startDelayMilliseconds,
      () => {
        this.tutorialStartTimer = undefined;
        this.runtime.dispatch({ type: 'tutorial/start' });
      },
    );
  }

  private render(force = false): void {
    const view = this.runtime.getDisplayModel();
    const tutorialGuidanceActive = (view.tutorial.status === 'active'
      && !isTutorialPassiveWaitStep(view.tutorial.step))
      || (view.promotionTutorial.status === 'active' && this.workspaceOpen && this.tab === 'campaign')
      || (this.workspaceOpen && isFinanceTabTutorialActive(this.tab, view.financeTabTutorials));
    if (this.workspaceOpen || this.researcherSeatPopupItemId !== null || this.serverRackPopupItemId !== null || this.pauseMenu !== 'closed' || view.pendingConfirmation !== null) {
      this.clearSeatedCharacterHover();
    }
    const shouldStartEnding = shouldStartEndingPresentation(this.lastRenderedStatus, view.status);
    if (view.status === 'ending') {
      this.lastRenderedStatus = view.status;
      if (shouldStartEnding && !this.endingActive && !this.endingPreparationActive) this.prepareEndingPresentation();
      return;
    }
    if (this.endingActive) return;
    if (!force && !this.renderGate.request(this.input.activePointer.primaryDown)) return;
    this.alignTutorialWorkspace(view);
    this.lastRenderedStatus = view.status;
    this.tutorialSpotlightOutlines.clear();
    this.root?.destroy(true);
    this.tutorialTargets.clear();
    if (!tutorialGuidanceActive) this.stopTutorialSpotlightPulse();
    const root = configureLogicalViewportLayer(this.add.container(0, 0));
    this.root = root;
    if (view.status === 'completed') return;
    if (view.status === 'bankrupt') {
      this.renderTerminalState(root);
      this.applyRootTextQuality(root);
      return;
    }
    if (!view.facilities.some((facility) => facility.id === this.activeFacilityId)) this.activeFacilityId = view.facilities[0]?.id ?? null;
    // This selector intentionally renders before Workspace surfaces so open panels occlude it.
    this.renderFacilitySelector(root, view);
    if (this.workspaceOpen) {
      if (this.tab === 'research') this.renderResearchWorkspace(root, view);
      else this.renderSystemWorkspace(root, view);
    }
    this.renderTopBar(root, view);
    this.renderTimeControls(root, view);
    this.renderLeftRail(root);
    this.renderBottomDock(root);
    const customerSocialControls = createCustomerSocialControlsVisibility({
      workspaceOpen: this.workspaceOpen,
      tutorialGuidanceActive,
      developmentCheatsEnabled: view.developmentCheatsEnabled,
    });
    if (customerSocialControls.customerSocialFeed) this.renderCustomerSocialFeed(root);
    if (!customerSocialControls.customerSocialFeed || this.pauseMenu !== 'closed' || view.pendingConfirmation !== null) {
      this.clearCustomerSocialActivityEffects();
    }
    if (customerSocialControls.developerCheats) this.renderCheatMenu(root, view);
    if (this.researcherSeatPopupItemId !== null) this.renderResearcherSeatAssignmentPopup(root, view);
    if (this.serverRackPopupItemId !== null) this.renderServerRackManagementPopup(root, view);
    if (view.pendingConfirmation !== null) this.renderConfirmation(root, view);
    if (this.pauseMenu !== 'closed') this.renderPauseMenu(root);
    this.renderTutorialOverlay(root, view);
    this.renderPromotionTutorialOverlay(root, view);
    this.renderFinanceTabTutorialOverlay(root, view);
    this.applyRootTextQuality(root);
    this.raiseCustomerSocialActivityEffects();
  }

  private handleRuntimeNotification(): void {
    const view = this.runtime.getDisplayModel();
    const nextCustomerSocialActivitySnapshot = createCustomerSocialActivitySnapshot(view.customers);
    const activityFeedback = createCustomerSocialActivityFeedback(
      this.customerSocialActivitySnapshot,
      nextCustomerSocialActivitySnapshot,
      createCustomerSocialFeedPresentation(GAME_WIDTH, GAME_HEIGHT).launcher,
    );
    this.customerSocialActivitySnapshot = nextCustomerSocialActivitySnapshot;
    const tutorialGuidanceActive = (view.tutorial.status === 'active'
      && !isTutorialPassiveWaitStep(view.tutorial.step))
      || (view.promotionTutorial.status === 'active' && this.workspaceOpen && this.tab === 'campaign')
      || (this.workspaceOpen && isFinanceTabTutorialActive(this.tab, view.financeTabTutorials));
    const notification = resolveCompletedResearchNotification(
      this.lastActiveResearchNotificationSource,
      view.research.tree,
    );
    this.lastActiveResearchNotificationSource = this.getActiveResearchNotificationSource(view);
    if (notification?.kind === 'standard' && view.status === 'active' && !tutorialGuidanceActive) {
      this.showResearchCompletionNotification(notification);
    }
    if (tutorialGuidanceActive) {
      this.pauseMenu = 'closed';
      this.calendarOpen = false;
      this.customerSocialFeedState = 'closed';
      this.customerSocialFeedScrollOffset = 0;
      this.cheatPanelOpen = false;
      this.developerFullResetState = 'idle';
      this.clearSeatedCharacterHover();
      if (view.tutorial.status === 'active' && view.tutorial.step === 'start-basic-research') {
        this.selectedResearchId = view.tutorialDefinition.basicResearchId;
      }
    }
    this.render();
    const customerSocialControls = createCustomerSocialControlsVisibility({
      workspaceOpen: this.workspaceOpen,
      tutorialGuidanceActive,
      developmentCheatsEnabled: view.developmentCheatsEnabled,
    });
    if (
      view.status === 'active'
      && customerSocialControls.customerSocialFeed
      && this.pauseMenu === 'closed'
      && view.pendingConfirmation === null
    ) {
      activityFeedback.forEach((presentation) => this.showCustomerSocialActivityFeedback(presentation));
    }
  }

  private getActiveResearchNotificationSource(view: OfficeGameDisplayModel): ActiveResearchNotificationSource | null {
    return view.research.progress === null
      ? null
      : {
          researchId: view.research.progress.researchId,
          researchLabel: view.research.progress.researchLabel,
        };
  }

  private showResearchCompletionNotification(notification: ResearchCompletionNotificationPresentation): void {
    this.clearResearchCompletionNotification();
    const layout = getResearchCompletionNotificationLayout(GAME_WIDTH, notification.kind);
    const root = configureLogicalViewportLayer(
      this.add.container(layout.centerX, layout.top + layout.height / 2),
    ).setDepth(layout.depth);
    this.researchCompletionNotificationRoot = root;
    root.add(new OverlaySurface(this, 0, 0, layout.width, layout.height));

    const progressBar = this.add.rectangle(
      -layout.width / 2,
      -layout.height / 2 + 2,
      layout.width,
      4,
      notification.kind === 'singularity' ? UI_THEME.color.accentCyan : UI_THEME.color.primary600,
      1,
    ).setOrigin(0, 0.5);
    this.researchCompletionProgressBar = progressBar;
    root.add(progressBar);

    const textLeft = -layout.width / 2 + 24;
    root.add(this.add.text(textLeft, -layout.height / 2 + 18, notification.title, {
      fontFamily: 'system-ui, sans-serif',
      fontSize: notification.kind === 'singularity' ? '18px' : '15px',
      color: UI_THEME.text.strong,
      fontStyle: 'bold',
    }));
    root.add(this.add.text(textLeft, -layout.height / 2 + (notification.kind === 'singularity' ? 52 : 45), notification.message, {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '12px',
      color: UI_THEME.text.body,
    }));
    if (notification.dismissible) {
      root.add(new Button(this, layout.width / 2 - 25, -layout.height / 2 + 25, {
        label: '×',
        onClick: () => this.clearResearchCompletionNotification(),
        appearance: 'light',
        width: 32,
        height: 32,
        surfaceVisible: false,
      }));
    }
    this.applyRootTextQuality(root);
    this.tweens.add({
      targets: progressBar,
      scaleX: 0,
      duration: notification.durationMs,
      ease: 'Linear',
      onComplete: () => {
        if (this.researchCompletionProgressBar === progressBar) this.clearResearchCompletionNotification();
      },
    });
  }

  private clearResearchCompletionNotification(): void {
    if (this.researchCompletionProgressBar !== undefined) {
      this.tweens.killTweensOf(this.researchCompletionProgressBar);
      this.researchCompletionProgressBar = undefined;
    }
    this.researchCompletionNotificationRoot?.destroy(true);
    this.researchCompletionNotificationRoot = undefined;
  }

  private showModelApplyDisabledAlert(
    reason: NonNullable<OfficeGameDisplayModel['model']['apply']['disabledReason']>,
    anchorX: number,
    statusBarTop: number,
  ): void {
    this.clearModelApplyAlert();
    const presentation = createModelApplyAlertPresentation(reason);
    const layout = getModelApplyAlertLayout(anchorX, statusBarTop, GAME_WIDTH);
    const root = configureLogicalViewportLayer(
      this.add.container(layout.centerX, layout.centerY),
    ).setDepth(UI_LAYER_DEPTH.actionAlert);
    this.modelApplyAlertRoot = root;
    const surface = this.add.graphics();
    surface.fillStyle(0xf8eee2, 0.98).fillRoundedRect(
      -layout.width / 2,
      -layout.height / 2,
      layout.width,
      layout.height,
      10,
    );
    surface.lineStyle(1, UI_THEME.color.warning, 1).strokeRoundedRect(
      -layout.width / 2,
      -layout.height / 2,
      layout.width,
      layout.height,
      10,
    );
    root.add(surface);
    root.add(this.add.text(-layout.width / 2 + 16, -15, presentation.title, {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '11px',
      color: UI_THEME.text.strong,
      fontStyle: 'bold',
    }));
    root.add(this.add.text(-layout.width / 2 + 16, 3, presentation.message, {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '10px',
      color: UI_THEME.text.body,
    }));
    this.applyRootTextQuality(root);
    this.tweens.add({
      targets: root,
      alpha: 0,
      delay: presentation.holdMs,
      duration: presentation.fadeMs,
      ease: 'Sine.easeOut',
      onComplete: () => {
        if (this.modelApplyAlertRoot === root) this.clearModelApplyAlert();
      },
    });
  }

  private clearModelApplyAlert(): void {
    if (this.modelApplyAlertRoot !== undefined) this.tweens.killTweensOf(this.modelApplyAlertRoot);
    this.modelApplyAlertRoot?.destroy(true);
    this.modelApplyAlertRoot = undefined;
  }

  private beginEndingPresentation(): void {
    this.endingActive = true;
    this.input.enabled = false;
    this.simulationPulseTimer?.remove(false);
    this.simulationPulseTimer = undefined;
    this.tutorialStartTimer?.remove(false);
    this.tutorialStartTimer = undefined;
    this.tutorialTargets.clear();
    this.stopTutorialSpotlightPulse();
    const office = this.scene.get(SCENE_KEYS.office) as OfficeScene;
    this.facilityTransition?.cancel(false);
    office.cameras.main.resetFX();
    this.cameras.main.resetFX();
    const uiExitRoot = this.root;
    this.endingUiExitRoot = uiExitRoot;
    const root = configureLogicalViewportLayer(this.add.container(0, 0));
    this.root = root;
    const display = this.runtime.getDisplayModel();
    const facilityVisitOrder = createEndingFacilityVisitOrder(
      this.activeFacilityId,
      display.facilities.map((facility) => facility.id),
    );
    this.endingFacilitySequence = new EndingFacilitySequenceController({
      getCurrentTargets: () => office.getEndingTargetSources(),
      playPeople: (presentation) => office.playEndingTargetSequence(presentation),
      wait: (durationMs, complete) => this.scheduleEndingCallback(durationMs, complete),
      transitionTo: (facilityId, removedPersonIds, complete) => {
        this.transitionEndingFacility(office, facilityId, removedPersonIds, complete);
      },
      complete: () => this.renderEndingMonitor(root, createEndingMonitorSequencePresentation()),
    });
    if (!this.endingFacilitySequence.start(
      facilityVisitOrder,
      ENDING_PRESENTATION_TIMING.peopleStartDelayMs,
      ENDING_PRESENTATION_TIMING.peopleGoneHoldDurationMs,
    )) {
      throw new Error('Singularity ending requires at least one facility visit.');
    }
    const endingResearch = this.runtime.getDisplayModel().ending?.research;
    if (endingResearch === undefined) throw new Error('Singularity ending presentation requires its research display model.');
    this.showResearchCompletionNotification(createSingularityResearchCompletionNotificationPresentation(endingResearch));
    if (uiExitRoot !== undefined) {
      this.tweens.add({
        targets: uiExitRoot,
        alpha: 0,
        duration: ENDING_PRESENTATION_TIMING.uiExitDurationMs,
        ease: 'Sine.easeIn',
        onComplete: () => {
          if (uiExitRoot.active) uiExitRoot.destroy(true);
          if (this.endingUiExitRoot === uiExitRoot) this.endingUiExitRoot = undefined;
        },
      });
    }
  }

  private transitionEndingFacility(
    office: OfficeScene,
    facilityId: string,
    removedPersonIds: ReadonlySet<string>,
    complete: () => void,
  ): void {
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.activeFacilityId = facilityId;
      if (!office.showEndingFacility(facilityId, removedPersonIds)) {
        throw new Error(`Could not render ending facility '${facilityId}'.`);
      }
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_IN_COMPLETE, complete);
      office.cameras.main.fadeIn(FACILITY_MOVE_TRANSITION.fadeInMs, 0, 0, 0);
      this.cameras.main.fadeIn(FACILITY_MOVE_TRANSITION.fadeInMs, 0, 0, 0);
    });
    office.cameras.main.fadeOut(FACILITY_MOVE_TRANSITION.fadeOutMs, 0, 0, 0);
    this.cameras.main.fadeOut(FACILITY_MOVE_TRANSITION.fadeOutMs, 0, 0, 0);
  }

  private prepareEndingPresentation(): void {
    if (this.endingPreparationActive || this.endingActive) return;
    const runToken = this.endingFlowRunToken;
    if (!this.endingFlowRuns.isCurrent(runToken)) return;
    this.endingPreparationActive = true;
    this.input.enabled = false;
    this.simulationPulseTimer?.remove(false);
    this.simulationPulseTimer = undefined;
    void persistEndingBeforePresentation(this.runtime, () => {
      this.endingFlowRuns.runIfCurrent(runToken, () => this.beginEndingPresentation());
    }).catch(() => {
      this.endingFlowRuns.runIfCurrent(runToken, () => this.renderEndingPersistenceFailure('ending', runToken));
    }).finally(() => {
      this.endingFlowRuns.runIfCurrent(runToken, () => { this.endingPreparationActive = false; });
    });
  }

  private renderEndingMonitor(
    root: Phaser.GameObjects.Container,
    presentation: EndingSequencePresentation,
  ): void {
    const resolution = this.runtimeAssetResolution();
    const runtimePackage = this.registry.get(MONITOR_META_PACKAGE_REGISTRY_KEY) as MonitorMetaPackage | undefined;
    if (runtimePackage === undefined) throw new Error('Required monitor-meta runtime package was not registered.');
    const assetPlan = createEndingMonitorAssetPlan(runtimePackage, resolution);
    const close = this.createEndingLiveMonitorLayer(assetPlan.staticFade.to, 0x51a9_17e3).setAlpha(0);
    const mid = this.createEndingLiveMonitorLayer(assetPlan.monitorReveal.to, 0xb74d_28a1).setAlpha(0);
    const wide = this.createEndingLiveMonitorLayer(assetPlan.roomReveal.to, 0x2cf6_9d85).setAlpha(0);
    const wideBlack = this.createEndingMonitorBitmapLayer(assetPlan.powerOff.to).setAlpha(0);
    root.add([close, mid, wide, wideBlack]);
    const drawStatic = () => {
      close.emit('ending-static-draw');
      mid.emit('ending-static-draw');
      wide.emit('ending-static-draw');
    };
    drawStatic();
    this.endingStaticTimer = this.time.addEvent({ delay: MONITOR_STATIC_REFRESH_MS, loop: true, callback: drawStatic });
    this.tweens.add({
      targets: close,
      alpha: 1,
      delay: presentation.timeline.staticFade.startMs,
      duration: presentation.timeline.staticFade.durationMs,
      ease: 'Sine.easeIn',
    });
    this.scheduleEndingCallback(presentation.timeline.monitorReveal.startMs, () => {
      this.tweens.add({
        targets: close,
        alpha: 0,
        duration: presentation.timeline.monitorReveal.durationMs,
        ease: 'Sine.easeInOut',
      });
      this.tweens.add({
        targets: mid,
        alpha: 1,
        duration: presentation.timeline.monitorReveal.durationMs,
        ease: 'Sine.easeInOut',
      });
    });
    this.scheduleEndingCallback(presentation.timeline.roomReveal.startMs, () => {
      this.tweens.add({
        targets: mid,
        alpha: 0,
        duration: presentation.timeline.roomReveal.durationMs,
        ease: 'Sine.easeInOut',
      });
      this.tweens.add({
        targets: wide,
        alpha: 1,
        duration: presentation.timeline.roomReveal.durationMs,
        ease: 'Sine.easeInOut',
      });
    });
    this.scheduleEndingCallback(presentation.timeline.powerOff.startMs, () => {
      this.stopEndingStatic();
      close.setVisible(false);
      mid.setVisible(false);
      wide.setVisible(false);
      wideBlack.setAlpha(1);
    });
    this.scheduleEndingCallback(presentation.timeline.completionAtMs, () => {
      if (this.endingCompletionDispatched || !shouldCompleteEndingAt(presentation.timeline.totalDurationMs, presentation)) return;
      const runToken = this.endingFlowRunToken;
      if (!this.endingFlowRuns.isCurrent(runToken)) return;
      this.endingCompletionDispatched = true;
      void completeEndingBeforeTitle(this.runtime, () => {
        this.endingFlowRuns.runIfCurrent(runToken, () => this.playEndingTitleStaticFadeIn(runToken));
      }).then((result) => {
        this.endingFlowRuns.runIfCurrent(runToken, () => {
          if (!result.accepted) this.endingCompletionDispatched = false;
        });
      }).catch(() => {
        this.endingFlowRuns.runIfCurrent(runToken, () => {
          this.endingCompletionDispatched = false;
          this.renderEndingPersistenceFailure('completed', runToken);
        });
      });
    });
  }

  private renderEndingPersistenceFailure(phase: 'ending' | 'completed', runToken: EndingFlowRunToken): void {
    if (!this.endingFlowRuns.isCurrent(runToken)) return;
    this.input.enabled = true;
    this.root?.destroy(true);
    const root = configureLogicalViewportLayer(this.add.container(0, 0));
    this.root = root;
    root.add(this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x020407, 0.98).setInteractive());
    root.add(this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 38, GAME_TEXT.workspace.saveFailedTitle, {
      fontFamily: 'system-ui, sans-serif', fontSize: '28px', color: '#ffbdc6', fontStyle: 'bold', align: 'center',
    }).setOrigin(0.5));
    root.add(this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 4, GAME_TEXT.workspace.saveFailedDescription, {
      fontFamily: 'system-ui, sans-serif', fontSize: '14px', color: '#b7cae0', align: 'center',
    }).setOrigin(0.5));
    root.add(new Button(this, GAME_WIDTH / 2, GAME_HEIGHT / 2 + 66, {
      label: GAME_TEXT.workspace.retrySave,
      width: 220,
      height: 40,
      tone: 'accent',
      onClick: () => {
        if (!this.endingFlowRuns.isCurrent(runToken)) return;
        if (phase === 'ending') {
          this.prepareEndingPresentation();
          return;
        }
        this.input.enabled = false;
        void retryCompletedEndingBeforeTitle(this.runtime, () => {
          this.endingFlowRuns.runIfCurrent(runToken, () => this.playEndingTitleStaticFadeIn(runToken));
        }).catch(() => {
          this.endingFlowRuns.runIfCurrent(runToken, () => this.renderEndingPersistenceFailure('completed', runToken));
        });
      },
    }));
    this.applyRootTextQuality(root);
  }

  private playEndingTitleStaticFadeIn(runToken: EndingFlowRunToken): void {
    if (!this.endingFlowRuns.isCurrent(runToken) || this.endingFadeOutActive) return;
    this.endingFadeOutActive = true;
    this.input.enabled = false;
    const staticLayer = configureLogicalViewportLayer(this.add.container(0, 0)).setAlpha(0);
    staticLayer.add(this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x071018, 0.96));
    const staticGraphics = this.add.graphics().setBlendMode(Phaser.BlendModes.ADD);
    staticLayer.add(staticGraphics);
    const sequence = createMonitorStaticSequence(0xe1d1_5eed);
    this.endingStaticSequences.push(sequence);
    const screen = { x: 0, y: 0, width: GAME_WIDTH, height: GAME_HEIGHT };
    const drawStatic = () => {
      if (!staticGraphics.active) return;
      const frame = sequence.next(screen);
      if (frame === null) return;
      staticGraphics.clear();
      staticGraphics.fillStyle(0x9ed7e4, 0.14 + frame.flickerAlpha * 4);
      staticGraphics.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
      for (const segment of frame.segments) {
        staticGraphics.fillStyle(segment.tone === 'cool' ? 0x50c7e8 : 0xe7f6f8, Math.min(0.78, segment.alpha * 3.8));
        staticGraphics.fillRect(segment.x, segment.y, segment.width, segment.height);
      }
    };
    drawStatic();
    this.endingStaticTimer = this.time.addEvent({ delay: MONITOR_STATIC_REFRESH_MS, loop: true, callback: drawStatic });
    this.root?.add(staticLayer);
    this.tweens.add({
      targets: staticLayer,
      alpha: 1,
      duration: ENDING_PRESENTATION_TIMING.titleStaticFadeInDurationMs,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        this.endingFlowRuns.runIfCurrent(runToken, () => this.returnToTitle(runToken));
      },
    });
  }

  private returnToTitle(runToken: EndingFlowRunToken): void {
    if (!this.endingFlowRuns.isCurrent(runToken)) return;
    this.scene.stop(SCENE_KEYS.office);
    this.scene.start(SCENE_KEYS.mainMenu, {
      endingStaticCarryOver: true,
    });
  }

  private createEndingMonitorBitmapLayer(frame: EndingMonitorAssetFrame): Phaser.GameObjects.Container {
    if (!this.textures.exists(frame.textureKey)) {
      throw new Error(`Required ending monitor texture '${frame.textureKey}' was not preloaded.`);
    }
    return this.add.container(0, 0, [
      this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x020407, 1),
      this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, frame.textureKey).setScale(frame.displayScale),
    ]);
  }

  private createEndingLiveMonitorLayer(frame: EndingMonitorAssetFrame, seed: number): Phaser.GameObjects.Container {
    const layer = this.createEndingMonitorBitmapLayer(frame);
    const screen = frame.screenRect1x;
    const signal = this.add.graphics();
    signal.fillStyle(0x030b11, 0.78);
    signal.fillRect(screen.x, screen.y, screen.width, screen.height);
    signal.fillStyle(0x163647, 0.24);
    signal.fillRect(screen.x + 1, screen.y + 1, screen.width - 2, screen.height - 2);
    layer.add(signal);
    const staticGraphics = this.add.graphics().setBlendMode(Phaser.BlendModes.ADD);
    layer.add(staticGraphics);
    const scanlines = this.add.graphics();
    scanlines.lineStyle(1, 0x071018, 0.46);
    for (const y of createMonitorScanlinePresentation(screen)) {
      scanlines.lineBetween(screen.x + 1, y, screen.x + screen.width - 1, y);
    }
    layer.add(scanlines);
    const sequence = createMonitorStaticSequence(seed);
    this.endingStaticSequences.push(sequence);
    layer.on('ending-static-draw', () => {
      if (!staticGraphics.active) return;
      const staticFrame = sequence.next(screen);
      if (staticFrame === null) return;
      staticGraphics.clear();
      staticGraphics.fillStyle(0xa9e4ef, 0.2 + staticFrame.flickerAlpha * 4);
      staticGraphics.fillRect(screen.x + 1, screen.y + 1, screen.width - 2, screen.height - 2);
      for (const segment of staticFrame.segments) {
        staticGraphics.fillStyle(segment.tone === 'cool' ? 0x54cbe9 : 0xeaf8fa, Math.min(0.72, segment.alpha * 3.4));
        staticGraphics.fillRect(segment.x, segment.y, segment.width, segment.height);
      }
    });
    return layer;
  }

  private scheduleEndingCallback(atMs: number, callback: () => void): void {
    if (atMs === 0) {
      callback();
      return;
    }
    this.endingTimers.push(this.time.delayedCall(atMs, callback));
  }

  private stopEndingStatic(): void {
    for (const sequence of this.endingStaticSequences) sequence.stop();
    this.endingStaticSequences.length = 0;
    this.endingStaticTimer?.remove(false);
    this.endingStaticTimer = undefined;
  }

  private readonly handleOfficeSelection = (selection: OfficeSelection): void => {
    this.selectedObjectLabel = selection.label;
    this.selectedItem = selection.itemId === undefined ? null : { facilityId: selection.facilityId, itemId: selection.itemId, label: selection.label };
    this.selectedResearcherId = selection.researcherId ?? null;
    const view = this.runtime.getDisplayModel();
    const item = selection.itemId === undefined ? undefined : view.facilities.flatMap((facility) => facility.placedItems).find((candidate) => candidate.itemId === selection.itemId);
    if (item?.workforceEffect?.type === 'research-seat') {
      this.serverRackPopupItemId = null;
      this.researcherSeatPopupItemId = item.itemId;
      this.researcherSeatPopupPage = 0;
      this.workspaceOpen = false;
      this.managementScroll = 0;
      this.render();
      return;
    }
    if (item?.kind === 'server-rack') {
      this.researcherSeatPopupItemId = null;
      this.serverRackPopupItemId = item.itemId;
      this.serverRackPopupTab = view.tutorial.status === 'active' && view.tutorial.step === 'purchase-server'
        ? 'purchase'
        : view.tutorial.status === 'active' && view.tutorial.step === 'install-server'
          ? 'owned'
          : 'installed';
      this.serverRackPopupPage = 0;
      this.movingServerItemId = null;
      this.workspaceOpen = false;
      this.managementScroll = 0;
      this.render();
      return;
    }
    this.researcherSeatPopupItemId = null;
    this.serverRackPopupItemId = null;
    this.tab = getManagementTabForOfficeSelection(this.tab, {
      ...(selection.researcherId === undefined ? {} : { researcherId: selection.researcherId }),
      ...(item === undefined ? {} : { item: { kind: item.kind, workforceEffectType: item.workforceEffect?.type } }),
    });
    this.workspaceOpen = true;
    this.managementScroll = 0;
    this.render();
  };

  private readonly handleSeatedCharacterHover = (payload: SeatedCharacterHoverEventPayload): void => {
    const thumbnails = this.registry.get(CHARACTER_THUMBNAIL_PACKAGE_REGISTRY_KEY) as CharacterThumbnailPackage | undefined;
    if (thumbnails === undefined) return;
    let thumbnail;
    try {
      thumbnail = resolveCharacterThumbnail(thumbnails, payload.source.appearanceProfileId);
    } catch {
      this.clearSeatedCharacterHover();
      return;
    }
    const presentation = createSeatedCharacterHoverPresentation({
      source: payload.source,
      thumbnailTextureKey: thumbnail.textureKey,
      characterAnchor: payload.characterAnchor,
      viewport: { width: GAME_WIDTH, height: GAME_HEIGHT },
    });
    this.seatedCharacterHoverRoot?.destroy(true);
    const root = configureLogicalViewportLayer(this.add.container(0, 0)).setDepth(UI_LAYER_DEPTH.contextualOverlay);
    this.seatedCharacterHoverRoot = root;
    const { panel } = presentation;
    const panelGraphics = this.add.graphics();
    panelGraphics.fillStyle(UI_THEME.color.chrome950, 0.97).fillRoundedRect(panel.x, panel.y, panel.width, panel.height, 12);
    panelGraphics.lineStyle(1, UI_THEME.color.primary600, 0.9).strokeRoundedRect(panel.x, panel.y, panel.width, panel.height, 12);
    root.add(panelGraphics);
    const thumbnailCenterX = panel.x + 16 + SEATED_CHARACTER_HOVER_LAYOUT.thumbnailSize / 2;
    const thumbnailCenterY = panel.y + panel.height / 2;
    const thumbnailFrame = this.add.graphics();
    thumbnailFrame.fillStyle(UI_THEME.color.surface100, 1).fillRoundedRect(
      thumbnailCenterX - SEATED_CHARACTER_HOVER_LAYOUT.thumbnailSize / 2,
      thumbnailCenterY - SEATED_CHARACTER_HOVER_LAYOUT.thumbnailSize / 2,
      SEATED_CHARACTER_HOVER_LAYOUT.thumbnailSize,
      SEATED_CHARACTER_HOVER_LAYOUT.thumbnailSize,
      9,
    );
    root.add(thumbnailFrame);
    root.add(this.add.image(thumbnailCenterX, thumbnailCenterY, presentation.thumbnailTextureKey)
      .setDisplaySize(SEATED_CHARACTER_HOVER_LAYOUT.thumbnailSize - 4, SEATED_CHARACTER_HOVER_LAYOUT.thumbnailSize - 4));
    const textX = panel.x + 16 + SEATED_CHARACTER_HOVER_LAYOUT.thumbnailSize + 14;
    root.add(this.add.text(textX, panel.y + 17, presentation.displayName, {
      fontFamily: 'system-ui, sans-serif', fontSize: '16px', color: '#f2f7fa', fontStyle: 'bold',
    }));
    root.add(this.add.text(textX, panel.y + 43, presentation.roleLabel, {
      fontFamily: 'system-ui, sans-serif', fontSize: '11px', color: '#9fb6c2',
    }));
    root.add(this.add.text(textX, panel.y + 67, presentation.statLines.join('\n'), {
      fontFamily: 'system-ui, sans-serif', fontSize: '11px', color: '#cddae0', lineSpacing: 4,
    }));
    this.applyRootTextQuality(root);
  };

  private readonly clearSeatedCharacterHover = (): void => {
    this.seatedCharacterHoverRoot?.destroy(true);
    this.seatedCharacterHoverRoot = undefined;
  };

  private dispose(): void {
    this.endingFacilitySequence?.cancel();
    this.endingFacilitySequence = undefined;
    this.facilityTransition?.cancel();
    this.facilityTransition = undefined;
    disposeUiSceneTransitionTween(this.endingUiExitRoot, (target) => this.tweens.killTweensOf(target));
    this.endingFlowRuns.invalidate(this.endingFlowRunToken);
    this.officeSelectionListenerLifecycle.dispose();
    this.clearSeatedCharacterHover();
    this.clearCustomerSocialActivityEffects();
    this.clearResearchCompletionNotification();
    this.clearModelApplyAlert();
    this.stopTutorialSpotlightPulse();
    this.unsubscribe?.();
    this.unsubscribe = undefined;
    this.simulationPulseTimer?.remove(false);
    this.simulationPulseTimer = undefined;
    this.stopEndingStatic();
    for (const timer of this.endingTimers) timer.remove(false);
    this.endingTimers.length = 0;
    this.root = undefined;
    this.endingUiExitRoot = undefined;
    this.lastActiveResearchNotificationSource = null;
    this.endingActive = false;
    this.endingPreparationActive = false;
    this.endingCompletionDispatched = false;
    this.endingFadeOutActive = false;
    this.input.enabled = true;
    this.input.keyboard?.off('keydown-SPACE', this.handleTimeToggle, this);
    this.input.keyboard?.removeCapture('SPACE');
  }

  private handleTimeToggle(event: KeyboardEvent): void {
    const view = this.runtime.getDisplayModel();
    if (this.workspaceOpen && (
      (this.tab === 'campaign' && view.promotionTutorial.status === 'active')
      || isFinanceTabTutorialActive(this.tab, view.financeTabTutorials)
    )) return;
    if (this.pauseMenu === 'closed' && shouldHandleTimeToggleShortcut(event)) this.runtime.dispatch({ type: 'time/toggle-pause' });
  }

  private registerTutorialTarget(
    key: TutorialTargetKey,
    root: Phaser.GameObjects.Container,
    bounds: TutorialRectangle,
  ): void {
    this.tutorialTargets.set(key, {
      x: root.x + bounds.x,
      y: root.y + bounds.y,
      width: bounds.width,
      height: bounds.height,
    });
  }

  private alignTutorialWorkspace(view: OfficeGameDisplayModel): void {
    if (view.tutorial.status !== 'active') return;
    if (view.tutorial.step === 'resume-basic-research') {
      this.workspaceOpen = true;
      this.tab = 'research';
      this.selectedResearchId = view.tutorialDefinition.basicResearchId;
    }
    if (view.tutorial.step === 'assign-researcher' && this.researcherSeatPopupItemId === null) {
      this.workspaceOpen = false;
    }
    if (view.tutorial.step === 'purchase-server' || view.tutorial.step === 'install-server') {
      this.workspaceOpen = false;
      if (this.serverRackPopupItemId !== null) this.serverRackPopupTab = view.tutorial.step === 'purchase-server' ? 'purchase' : 'owned';
    }
    if (!this.workspaceOpen) return;
    if (view.tutorial.step === 'start-research-seat-placement' && this.tab === 'facility') {
      const layout = createFacilityWorkspaceLayout({
        facilityTemplateCount: view.facilityTemplates.length,
        releasableFacilityCount: view.facilities.filter((facility) => facility.releasable).length,
        hasSelectedItem: this.selectedItem !== null,
        purchasableItemCount: view.purchasableItems.length,
      });
      this.managementScroll = Math.max(0, layout.purchaseCardsTop - 90);
    }
  }

  private renderTutorialOverlay(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel): void {
    if (view.tutorial.status !== 'active') return;
    const nextModelPlacement = view.tutorialDefinition.starterModelPlacements.find((placement) => (
      !view.model.editing.slots.some((slot) => slot.id === placement.slotId && slot.blockId === placement.blockId)
    )) ?? null;
    const presentation = createTutorialOverlayPresentation({
      state: view.tutorial,
      workspaceOpen: this.workspaceOpen,
      tab: this.tab,
      pendingConfirmationType: view.pendingConfirmation?.type ?? null,
      selectedModelMainSlotId: this.selectedModelMainSlotId,
      nextModelPlacement,
      serverDefinitionId: view.tutorialDefinition.serverDefinitionId,
      researchSeatDefinitionId: view.tutorialDefinition.researchSeatDefinitionId,
      researcherSeatPopupOpen: this.researcherSeatPopupItemId !== null,
      serverRackPopupOpen: this.serverRackPopupItemId !== null,
    });
    if (presentation === null) return;
    if (presentation.targetKey === 'world:placement' || presentation.targetKey === 'world:research-seat' || presentation.targetKey === 'world:server-rack') {
      this.tutorialTargets.set(presentation.targetKey, { x: 88, y: 82, width: GAME_WIDTH - 98, height: GAME_HEIGHT - 168 });
    }
    const target = presentation.targetKey === null ? null : this.tutorialTargets.get(presentation.targetKey) ?? null;
    const focusTargets = presentation.focusTargetKeys.flatMap((key) => {
      const bounds = this.tutorialTargets.get(key);
      return bounds === undefined ? [] : [{ key, bounds }];
    });
    const spotlightTargets = [
      ...(target === null ? [] : [target]),
      ...focusTargets.map(({ bounds }) => bounds),
    ];
    const consumePointer = (...args: unknown[]): void => {
      const event = args.at(-1) as { stopPropagation?: () => void } | undefined;
      event?.stopPropagation?.();
    };
    for (const blocker of createTutorialBlockers(
      { width: GAME_WIDTH, height: GAME_HEIGHT },
      spotlightTargets,
      TUTORIAL_SPOTLIGHT_PADDING,
    )) {
      const surface = this.add.rectangle(
        blocker.x + blocker.width / 2,
        blocker.y + blocker.height / 2,
        blocker.width,
        blocker.height,
        0x07111c,
        0.58,
      ).setInteractive();
      surface.on('pointerdown', consumePointer);
      surface.on('pointerup', consumePointer);
      surface.on('wheel', consumePointer);
      root.add(surface);
    }
    for (const { bounds } of focusTargets) {
      const focusInputBlocker = this.add.rectangle(
        bounds.x + bounds.width / 2,
        bounds.y + bounds.height / 2,
        bounds.width + TUTORIAL_SPOTLIGHT_PADDING * 2,
        bounds.height + TUTORIAL_SPOTLIGHT_PADDING * 2,
        0x000000,
        0.001,
      ).setInteractive();
      focusInputBlocker.on('pointerdown', consumePointer);
      focusInputBlocker.on('pointerup', consumePointer);
      focusInputBlocker.on('wheel', consumePointer);
      root.add(focusInputBlocker);
    }
    this.startTutorialSpotlightPulse();
    for (const spotlight of spotlightTargets) this.addTutorialSpotlight(root, spotlight);

    const panelWidth = 620;
    const panelHeight = 112;
    const panelX = GAME_WIDTH / 2;
    const panelY = target !== null && target.y + target.height / 2 > GAME_HEIGHT / 2 ? 92 : GAME_HEIGHT - 76;
    root.add(new OverlaySurface(this, panelX, panelY, panelWidth, panelHeight, 'workspace'));
    root.add(this.add.rectangle(panelX, panelY, panelWidth, panelHeight, 0x000000, 0.001).setInteractive());
    root.add(this.add.text(panelX - panelWidth / 2 + 22, panelY - 37, presentation.title, {
      fontFamily: 'system-ui, sans-serif', fontSize: '17px', color: UI_THEME.text.strong, fontStyle: 'bold',
    }));
    root.add(this.add.text(panelX - panelWidth / 2 + 22, panelY - 9, presentation.instruction, {
      fontFamily: 'system-ui, sans-serif', fontSize: '11px', color: UI_THEME.text.body, wordWrap: { width: panelWidth - 205 }, lineSpacing: 3,
    }));
    if (presentation.finish) {
      root.add(new WorkspaceActionButton(this, panelX + panelWidth / 2 - 260, panelY + 25, {
        label: GAME_TEXT.tutorial.finish,
        width: 154,
        height: 34,
        onClick: () => this.runtime.dispatch({ type: 'tutorial/finish' }),
      }));
    }
    root.add(new WorkspaceActionButton(this, panelX + panelWidth / 2 - 91, panelY + 25, {
      label: GAME_TEXT.tutorial.skip,
      width: 154,
      height: 34,
      tone: 'ghost',
      onClick: () => this.runtime.dispatch({ type: 'tutorial/skip' }),
    }));
  }

  private renderPromotionTutorialOverlay(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel): void {
    if (!this.workspaceOpen || this.tab !== 'campaign') return;
    const presentation = createPromotionTutorialPresentation(view.promotionTutorial);
    if (presentation === null) return;
    const target = this.tutorialTargets.get(presentation.targetKey) ?? null;
    const consumePointer = (...args: unknown[]): void => {
      const event = args.at(-1) as { stopPropagation?: () => void } | undefined;
      event?.stopPropagation?.();
    };
    for (const blocker of createTutorialBlockers(
      { width: GAME_WIDTH, height: GAME_HEIGHT },
      target,
      TUTORIAL_SPOTLIGHT_PADDING,
    )) {
      const surface = this.add.rectangle(
        blocker.x + blocker.width / 2,
        blocker.y + blocker.height / 2,
        blocker.width,
        blocker.height,
        0x07111c,
        0.58,
      ).setInteractive();
      surface.on('pointerdown', consumePointer);
      surface.on('pointerup', consumePointer);
      surface.on('wheel', consumePointer);
      root.add(surface);
    }
    if (target !== null) {
      const targetInputBlocker = this.add.rectangle(
        target.x + target.width / 2,
        target.y + target.height / 2,
        target.width + TUTORIAL_SPOTLIGHT_PADDING * 2,
        target.height + TUTORIAL_SPOTLIGHT_PADDING * 2,
        0x000000,
        0.001,
      ).setInteractive();
      targetInputBlocker.on('pointerdown', consumePointer);
      targetInputBlocker.on('pointerup', consumePointer);
      targetInputBlocker.on('wheel', consumePointer);
      root.add(targetInputBlocker);
      this.startTutorialSpotlightPulse();
      this.addTutorialSpotlight(root, target);
    }

    const panelWidth = 640;
    const panelHeight = 126;
    const panelX = GAME_WIDTH / 2;
    const panelY = target !== null && target.y + target.height / 2 > GAME_HEIGHT / 2 ? 106 : GAME_HEIGHT - 86;
    root.add(new OverlaySurface(this, panelX, panelY, panelWidth, panelHeight, 'workspace'));
    root.add(this.add.rectangle(panelX, panelY, panelWidth, panelHeight, 0x000000, 0.001).setInteractive());
    root.add(this.add.text(panelX - panelWidth / 2 + 22, panelY - 43, presentation.title, {
      fontFamily: 'system-ui, sans-serif', fontSize: '17px', color: UI_THEME.text.strong, fontStyle: 'bold',
    }));
    root.add(this.add.text(panelX - panelWidth / 2 + 22, panelY - 13, presentation.instruction, {
      fontFamily: 'system-ui, sans-serif', fontSize: '11px', color: UI_THEME.text.body, wordWrap: { width: panelWidth - 220 }, lineSpacing: 3,
    }));
    root.add(new WorkspaceActionButton(this, panelX + panelWidth / 2 - 260, panelY + 33, {
      label: presentation.action === 'finish' ? GAME_TEXT.promotionTutorial.finish : GAME_TEXT.promotionTutorial.next,
      width: 154,
      height: 34,
      onClick: () => this.runtime.dispatchPromotionTutorial({ type: 'promotion-tutorial/advance' }),
    }));
    root.add(new WorkspaceActionButton(this, panelX + panelWidth / 2 - 91, panelY + 33, {
      label: GAME_TEXT.promotionTutorial.skip,
      width: 154,
      height: 34,
      tone: 'ghost',
      onClick: () => this.runtime.dispatchPromotionTutorial({ type: 'promotion-tutorial/skip' }),
    }));
  }

  private renderFinanceTabTutorialOverlay(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel): void {
    if (!this.workspaceOpen) return;
    const presentation = createFinanceTabTutorialPresentation(this.tab, view.financeTabTutorials);
    if (presentation === null) return;
    const target = this.tutorialTargets.get(presentation.targetKey) ?? null;
    const consumePointer = (...args: unknown[]): void => {
      const event = args.at(-1) as { stopPropagation?: () => void } | undefined;
      event?.stopPropagation?.();
    };
    for (const blocker of createTutorialBlockers(
      { width: GAME_WIDTH, height: GAME_HEIGHT },
      target,
      TUTORIAL_SPOTLIGHT_PADDING,
    )) {
      const surface = this.add.rectangle(
        blocker.x + blocker.width / 2,
        blocker.y + blocker.height / 2,
        blocker.width,
        blocker.height,
        0x07111c,
        0.58,
      ).setInteractive();
      surface.on('pointerdown', consumePointer);
      surface.on('pointerup', consumePointer);
      surface.on('wheel', consumePointer);
      root.add(surface);
    }
    if (target !== null) {
      const targetInputBlocker = this.add.rectangle(
        target.x + target.width / 2,
        target.y + target.height / 2,
        target.width + TUTORIAL_SPOTLIGHT_PADDING * 2,
        target.height + TUTORIAL_SPOTLIGHT_PADDING * 2,
        0x000000,
        0.001,
      ).setInteractive();
      targetInputBlocker.on('pointerdown', consumePointer);
      targetInputBlocker.on('pointerup', consumePointer);
      targetInputBlocker.on('wheel', consumePointer);
      root.add(targetInputBlocker);
      this.startTutorialSpotlightPulse();
      this.addTutorialSpotlight(root, target);
    }

    const panelWidth = 640;
    const panelHeight = 126;
    const panelX = GAME_WIDTH / 2;
    const panelY = target !== null && target.y + target.height / 2 > GAME_HEIGHT / 2 ? 106 : GAME_HEIGHT - 86;
    root.add(new OverlaySurface(this, panelX, panelY, panelWidth, panelHeight, 'workspace'));
    root.add(this.add.rectangle(panelX, panelY, panelWidth, panelHeight, 0x000000, 0.001).setInteractive());
    root.add(this.add.text(panelX - panelWidth / 2 + 22, panelY - 43, presentation.title, {
      fontFamily: 'system-ui, sans-serif', fontSize: '17px', color: UI_THEME.text.strong, fontStyle: 'bold',
    }));
    root.add(this.add.text(panelX - panelWidth / 2 + 22, panelY - 13, presentation.instruction, {
      fontFamily: 'system-ui, sans-serif', fontSize: '11px', color: UI_THEME.text.body, wordWrap: { width: panelWidth - 220 }, lineSpacing: 3,
    }));
    root.add(new WorkspaceActionButton(this, panelX + panelWidth / 2 - 260, panelY + 33, {
      label: presentation.action === 'finish' ? GAME_TEXT.financeTabTutorial.finish : GAME_TEXT.financeTabTutorial.next,
      width: 154,
      height: 34,
      onClick: () => this.runtime.dispatchFinanceTabTutorial({
        type: 'finance-tab-tutorial/advance',
        tutorial: presentation.tutorial,
      }),
    }));
    root.add(new WorkspaceActionButton(this, panelX + panelWidth / 2 - 91, panelY + 33, {
      label: GAME_TEXT.financeTabTutorial.skip,
      width: 154,
      height: 34,
      tone: 'ghost',
      onClick: () => this.runtime.dispatchFinanceTabTutorial({
        type: 'finance-tab-tutorial/skip',
        tutorial: presentation.tutorial,
      }),
    }));
  }

  private startTutorialSpotlightPulse(): void {
    if (this.tutorialSpotlightPulseActive) return;
    this.tutorialSpotlightPulseActive = true;
    const initial = getTutorialSpotlightPulse(0);
    this.tutorialSpotlightPulse.scale = initial.scale;
    this.tutorialSpotlightPulse.alpha = initial.alpha;
    this.tweens.add({
      targets: this.tutorialSpotlightPulse,
      scale: TUTORIAL_SPOTLIGHT_PULSE.maxScale,
      alpha: TUTORIAL_SPOTLIGHT_PULSE.maxAlpha,
      duration: TUTORIAL_SPOTLIGHT_PULSE.cycleMilliseconds / 2,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1,
      onUpdate: () => {
        for (const outline of this.tutorialSpotlightOutlines) {
          if (outline.active) outline.setScale(this.tutorialSpotlightPulse.scale).setAlpha(this.tutorialSpotlightPulse.alpha);
        }
      },
    });
  }

  private stopTutorialSpotlightPulse(): void {
    if (this.tutorialSpotlightPulseActive) this.tweens.killTweensOf(this.tutorialSpotlightPulse);
    this.tutorialSpotlightPulseActive = false;
    this.tutorialSpotlightOutlines.clear();
  }

  private addTutorialSpotlight(root: Phaser.GameObjects.Container, target: TutorialRectangle): void {
    const outline = this.add.graphics();
    outline.lineStyle(3, UI_THEME.color.accentCyan, 1).strokeRoundedRect(
      -target.width / 2 - TUTORIAL_SPOTLIGHT_PADDING,
      -target.height / 2 - TUTORIAL_SPOTLIGHT_PADDING,
      target.width + TUTORIAL_SPOTLIGHT_PADDING * 2,
      target.height + TUTORIAL_SPOTLIGHT_PADDING * 2,
      10,
    );
    outline.setPosition(target.x + target.width / 2, target.y + target.height / 2);
    outline.setScale(this.tutorialSpotlightPulse.scale).setAlpha(this.tutorialSpotlightPulse.alpha);
    this.tutorialSpotlightOutlines.add(outline);
    root.add(outline);
  }

  private renderTerminalState(root: Phaser.GameObjects.Container): void {
    root.add(this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x07111c, 0.98).setInteractive());
    root.add(this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2, TERMINAL_STATE_HEADER.title, {
      fontFamily: 'system-ui, sans-serif', fontSize: '38px', color: '#ffbdc6', fontStyle: 'bold', align: 'center',
    }).setOrigin(0.5));
  }

  private renderTopBar(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel): void {
    const layout = getOverlayChromeLayout(GAME_WIDTH, GAME_HEIGHT).statusBar;
    root.add(new OverlaySurface(this, layout.x + layout.width / 2, layout.y + layout.height / 2, layout.width, layout.height));
    const statusInput = createStatusBarInputFromDisplayModel(view);
    const status = createStatusBarPresentation(statusInput);

    root.add(createUiIcon(this, 'calendar', 31, 40, 20, UI_THEME.color.textMuted));
    root.add(this.add.text(49, 24, status.date, { fontFamily: 'system-ui, sans-serif', fontSize: '12px', color: UI_THEME.text.muted }));
    root.add(this.add.text(49, 40, status.time, { fontFamily: 'system-ui, sans-serif', fontSize: '15px', color: UI_THEME.text.strong, fontStyle: 'bold' }));
    const dateControl = this.add.rectangle(
      DATE_CONTROL_BOUNDS.x + DATE_CONTROL_BOUNDS.width / 2,
      DATE_CONTROL_BOUNDS.y + DATE_CONTROL_BOUNDS.height / 2,
      DATE_CONTROL_BOUNDS.width,
      DATE_CONTROL_BOUNDS.height,
      0x000000,
      0.001,
    ).setInteractive({ useHandCursor: true });
    dateControl.on('pointerup', () => {
      this.calendarOpen = toggleCalendarOverlay(this.calendarOpen);
      this.calendarMonth = this.calendarOpen
        ? { year: view.dateTime.year, month: view.dateTime.month }
        : null;
      this.render();
    });
    root.add(dateControl);

    const modelIconX = STATUS_BAR_MODEL_BASE_BOUNDS.x + 12;
    root.add(createUiIcon(this, 'connected-nodes', modelIconX, 40, 19, UI_THEME.color.textMuted));
    status.model.bars.forEach((bar, index) => {
      const y = MODEL_STATUS_BAR_GRAPH_LAYOUT.firstCenterY
        + index * (MODEL_STATUS_BAR_GRAPH_LAYOUT.barHeight + MODEL_STATUS_BAR_GRAPH_LAYOUT.barGap);
      root.add(this.add.rectangle(
        MODEL_STATUS_BAR_GRAPH_LAYOUT.left + MODEL_STATUS_BAR_GRAPH_LAYOUT.width / 2,
        y,
        MODEL_STATUS_BAR_GRAPH_LAYOUT.width,
        MODEL_STATUS_BAR_GRAPH_LAYOUT.barHeight,
        UI_THEME.color.surface300,
      ));
      if (bar.ratio > 0) root.add(this.add.rectangle(
        MODEL_STATUS_BAR_GRAPH_LAYOUT.left + MODEL_STATUS_BAR_GRAPH_LAYOUT.width * bar.ratio / 2,
        y,
        MODEL_STATUS_BAR_GRAPH_LAYOUT.width * bar.ratio,
        MODEL_STATUS_BAR_GRAPH_LAYOUT.barHeight,
        bar.color,
      ));
    });
    const modelControl = this.add.rectangle(
      STATUS_BAR_MODEL_BASE_BOUNDS.x + STATUS_BAR_MODEL_BASE_BOUNDS.width / 2,
      STATUS_BAR_MODEL_BASE_BOUNDS.y + STATUS_BAR_MODEL_BASE_BOUNDS.height / 2,
      STATUS_BAR_MODEL_BASE_BOUNDS.width,
      STATUS_BAR_MODEL_BASE_BOUNDS.height,
      0x000000,
      0.001,
    ).setInteractive({ useHandCursor: true });
    modelControl.on('pointerup', () => this.openTopBarWorkspace('model'));
    root.add(modelControl);
    if (isModelStatusDetailsVisible(this.modelStatusInteractionState)) this.renderModelStatusDetails(root, status.model);

    this.renderCustomerStatus(root, statusInput, view.customerDemandHistory);

    this.renderCashStatus(root, view);
    this.renderResearchWorkforceMetric(root, statusInput);

    const settingsButton = STATUS_BAR_SETTINGS_BUTTON_LAYOUT;
    root.add(new Button(this, settingsButton.x, settingsButton.y, {
      label: '',
      onClick: () => this.openPauseMenu(),
      appearance: 'light',
      width: settingsButton.size,
      height: settingsButton.size,
      surfaceVisible: false,
    }));
    root.add(createUiIcon(this, 'settings', settingsButton.x, settingsButton.y, 22, UI_THEME.color.textMuted));

    if (this.calendarOpen) this.renderCalendarOverlay(root, view);
  }

  private renderCashStatus(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel): void {
    const presentation = createCashStatusPresentation({
      cash: view.cash,
      currentDate: view.dateTime,
      financeHistory: view.financeHistory,
      nextMonthlyUpkeep: view.economy.nextMonthlyUpkeep,
      interaction: this.cashStatusInteractionState,
    });
    const cashDelta = createCashDeltaPresentation(view.financeHistory, view.dateTime);
    const x = STATUS_BAR_METRIC_ICON_X.cash;
    root.add(createUiIcon(this, 'cash', x, 40, 19, UI_THEME.color.textMuted));
    root.add(this.add.text(x + 18, 16, presentation.base.label, {
      fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: UI_THEME.text.muted,
    }));
    root.add(this.add.text(x + 18, 29, presentation.base.value, {
      fontFamily: 'system-ui, sans-serif', fontSize: '14px', color: UI_THEME.text.strong, fontStyle: 'bold',
    }));
    root.add(this.add.text(x + 18, 48, cashDelta.text, {
      fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: CASH_DELTA_COLOR[cashDelta.tone], fontStyle: 'bold',
    }));
    const base = STATUS_BAR_CASH_BASE_BOUNDS;
    this.registerTutorialTarget('status:cash', root, base);
    const baseControl = this.add.rectangle(
      base.x + base.width / 2,
      base.y + base.height / 2,
      base.width,
      base.height,
      0x000000,
      0.001,
    ).setInteractive({ useHandCursor: true });
    baseControl.on('pointerup', () => this.openTopBarWorkspace(presentation.workspace));
    root.add(baseControl);

    if (!presentation.detailsVisible) return;
    const details = CASH_STATUS_DETAILS_BOUNDS;
    root.add(new OverlaySurface(
      this,
      details.x + details.width / 2,
      details.y + details.height / 2,
      details.width,
      details.height,
    ));
    root.add(this.add.text(details.x + 16, details.y + 12, presentation.title, {
      fontFamily: 'system-ui, sans-serif', fontSize: '14px', color: UI_THEME.text.strong, fontStyle: 'bold',
    }));
    root.add(this.add.text(
      details.x + 90,
      details.y + 14,
      `수입 ${presentation.summary.income} · 지출 ${presentation.summary.expense} · 순변동 ${presentation.summary.netChange}`,
      { fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: UI_THEME.text.muted },
    ));

    const columns = [
      { id: 'income', title: '오늘 수입', x: details.x + 16, rows: presentation.incomeRows, tone: UI_THEME.text.positive },
      { id: 'expense', title: '오늘 지출', x: details.x + 194, rows: presentation.expenseRows, tone: UI_THEME.text.danger },
      { id: 'upkeep', title: '다음 유지비', x: details.x + 372, rows: presentation.upkeep.rows, tone: UI_THEME.text.primary },
    ] as const;
    columns.forEach((column) => {
      root.add(this.add.text(column.x, details.y + 43, column.title, {
        fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: column.tone, fontStyle: 'bold',
      }));
      const rows = column.rows.length === 0
        ? [{ label: '변동 없음', value: '0 C' }]
        : column.rows;
      rows.forEach((row, index) => {
        const y = details.y + 64 + index * 16;
        root.add(this.add.text(column.x, y, row.label, {
          fontFamily: 'system-ui, sans-serif', fontSize: '9px', color: UI_THEME.text.muted,
        }));
        root.add(this.add.text(column.x + 162, y, row.value, {
          fontFamily: 'system-ui, sans-serif', fontSize: '9px', color: UI_THEME.text.strong, fontStyle: 'bold', align: 'right',
        }).setOrigin(1, 0));
      });
      if (column.id !== 'upkeep') return;
      root.add(this.add.text(column.x, details.y + details.height - 24, `${presentation.upkeep.dateLabel} · 합계`, {
        fontFamily: 'system-ui, sans-serif', fontSize: '9px', color: UI_THEME.text.muted,
      }));
      root.add(this.add.text(column.x + 162, details.y + details.height - 24, presentation.upkeep.total, {
        fontFamily: 'system-ui, sans-serif', fontSize: '9px', color: UI_THEME.text.strong, fontStyle: 'bold', align: 'right',
      }).setOrigin(1, 0));
    });
    const detailsControl = this.add.rectangle(
      details.x + details.width / 2,
      details.y + details.height / 2,
      details.width,
      details.height,
      0x000000,
      0.001,
    ).setInteractive({ useHandCursor: true });
    detailsControl.on('pointerup', () => this.openTopBarWorkspace(presentation.workspace));
    root.add(detailsControl);
  }

  private renderModelStatusDetails(
    root: Phaser.GameObjects.Container,
    model: ReturnType<typeof createStatusBarPresentation>['model'],
  ): void {
    const details = MODEL_STATUS_DETAILS_BOUNDS;
    root.add(new OverlaySurface(
      this,
      details.x + details.width / 2,
      details.y + details.height / 2,
      details.width,
      details.height,
    ));
    root.add(this.add.text(details.x + 18, details.y + 14, model.label, {
      fontFamily: 'system-ui, sans-serif', fontSize: '14px', color: UI_THEME.text.strong, fontStyle: 'bold',
    }));
    root.add(this.add.text(details.x + 18, details.y + 35, `${model.primaryLine} · ${model.secondaryLine}`, {
      fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: UI_THEME.text.muted,
    }));
    const graphLeft = details.x + 84;
    const graphWidth = 238;
    model.bars.forEach((bar, index) => {
      const y = details.y + 70 + index * 24;
      root.add(this.add.text(details.x + 18, y - 6, bar.label, {
        fontFamily: 'system-ui, sans-serif', fontSize: '11px', color: UI_THEME.text.body, fontStyle: 'bold',
      }));
      root.add(this.add.rectangle(graphLeft + graphWidth / 2, y, graphWidth, 12, UI_THEME.color.surface300));
      if (bar.ratio > 0) root.add(this.add.rectangle(graphLeft + graphWidth * bar.ratio / 2, y, graphWidth * bar.ratio, 12, bar.color));
      root.add(this.add.text(details.x + details.width - 18, y - 7, bar.value, {
        fontFamily: 'system-ui, sans-serif', fontSize: '11px', color: UI_THEME.text.strong, fontStyle: 'bold', align: 'right',
      }).setOrigin(1, 0));
    });
    const detailsControl = this.add.rectangle(
      details.x + details.width / 2,
      details.y + details.height / 2,
      details.width,
      details.height,
      0x000000,
      0.001,
    ).setInteractive({ useHandCursor: true });
    detailsControl.on('pointerup', () => this.openTopBarWorkspace('model'));
    root.add(detailsControl);
  }

  private renderTimeControls(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel): void {
    const chrome = getOverlayChromeLayout(GAME_WIDTH, GAME_HEIGHT);
    const layout = createTimeControlLayout({
      statusBarBottom: chrome.statusBar.bottom,
      leftRail: chrome.leftRail,
    });
    this.registerTutorialTarget('time-controls', root, {
      x: layout.surface.left,
      y: layout.surface.top,
      width: layout.surface.width,
      height: layout.surface.height,
    });
    root.add(new OverlaySurface(this, layout.surface.x, layout.surface.y, layout.surface.width, layout.surface.height));
    this.button(root, layout.stopButton.x, layout.stopButton.y, TIME_STOP_BUTTON_ICON, () => this.runtime.dispatch({ type: 'time/pause' }), view.speed === 0 ? 'accent' : 'normal', TIME_STOP_BUTTON_WIDTH, TIME_STOP_BUTTON_HEIGHT);
    ([1, 2, 3] as const).forEach((speed, index) => {
      const position = layout.speedButtons[index];
      this.button(root, position.x, position.y, `${speed}×`, () => this.runtime.dispatch({ type: 'time/set-speed', speed }), view.speed === speed ? 'accent' : 'normal', TIME_SPEED_BUTTON_WIDTH, TIME_SPEED_BUTTON_HEIGHT);
    });
  }

  private renderCustomerStatus(
    root: Phaser.GameObjects.Container,
    input: ReturnType<typeof createStatusBarInputFromDisplayModel>,
    hourlyDemandHistory: OfficeGameDisplayModel['customerDemandHistory'],
  ): void {
    const presentation = createCustomerStatusPresentation({
      display: input.customers,
      serverDemandPerDay: input.customerServerDemandPerDay,
      availableServerCapacityPerDay: input.availableServerCapacityPerDay,
      interaction: this.customerStatusInteractionState,
      hourlyDemandHistory,
    });
    const x = STATUS_BAR_METRIC_ICON_X.customer;
    root.add(createUiIcon(this, 'staff-group', x, 40, 19, UI_THEME.color.textMuted));
    root.add(this.add.text(x + 18, 15, presentation.customer.label, {
      fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: UI_THEME.text.muted,
    }));
    root.add(this.add.text(x + 18, 30, presentation.customer.value, {
      fontFamily: 'system-ui, sans-serif', fontSize: '12px', color: UI_THEME.text.strong, fontStyle: 'bold',
    }));
    const usageBar = CUSTOMER_SERVER_USAGE_BAR_LAYOUT;
    root.add(this.add.rectangle(
      usageBar.left + usageBar.width / 2,
      usageBar.centerY,
      usageBar.width,
      usageBar.height,
      UI_THEME.color.surface300,
    ));
    if (presentation.serverUsage.fillRatio > 0) {
      const fillWidth = usageBar.width * presentation.serverUsage.fillRatio;
      const segmentWidth = fillWidth / presentation.serverUsage.gradientColors.length;
      presentation.serverUsage.gradientColors.forEach((color, index) => {
        root.add(this.add.rectangle(
          usageBar.left + segmentWidth * (index + 0.5),
          usageBar.centerY,
          segmentWidth + 0.25,
          usageBar.height,
          color,
        ));
      });
    }
    const base = STATUS_BAR_CUSTOMER_BASE_BOUNDS;
    this.registerTutorialTarget(
      'status:customers',
      root,
      createTutorialCustomerGrowthTarget(base, usageBar),
    );
    const baseControl = this.add.rectangle(
      base.x + base.width / 2,
      base.y + base.height / 2,
      base.width,
      base.height,
      0x000000,
      0.001,
    ).setInteractive({ useHandCursor: true });
    baseControl.on('pointerup', () => {
      this.customerStatusInteractionState = updateCustomerStatusInteractionState(
        this.customerStatusInteractionState,
        { type: 'toggle-details' },
      );
      this.render();
    });
    root.add(baseControl);

    if (!presentation.details.visible) return;
    const details = CUSTOMER_STATUS_DETAILS_BOUNDS;
    root.add(new OverlaySurface(
      this,
      details.x + details.width / 2,
      details.y + details.height / 2,
      details.width,
      details.height,
    ));
    root.add(this.add.text(details.x + 16, details.y + 12, presentation.details.title, {
      fontFamily: 'system-ui, sans-serif', fontSize: '14px', color: UI_THEME.text.strong, fontStyle: 'bold',
    }));
    this.renderCustomerDemandChart(root, presentation.details.chart, presentation.details.summary, details);
  }

  private renderCustomerDemandChart(
    root: Phaser.GameObjects.Container,
    chart: CustomerDemandChartPresentation,
    summary: { readonly revenue: string; readonly trust: string; readonly overload: string },
    details: typeof CUSTOMER_STATUS_DETAILS_BOUNDS,
  ): void {
    const legendStartX = details.x + 120;
    chart.legend.forEach((item, index) => {
      const x = legendStartX + index * 92;
      const symbol = this.add.graphics();
      if (item.kind === 'line') {
        symbol.lineStyle(2, item.color, 1).lineBetween(x, details.y + 22, x + 16, details.y + 22);
        symbol.fillStyle(item.color, 1).fillCircle(x + 8, details.y + 22, 2.8);
      } else {
        symbol.fillStyle(item.color, 0.72).fillRect(x + 4, details.y + 16, 8, 12);
      }
      root.add(symbol);
      root.add(this.add.text(x + 21, details.y + 15, item.label, {
        fontFamily: 'system-ui, sans-serif', fontSize: '9px', color: UI_THEME.text.muted,
      }));
    });

    const plotLeft = details.x + 58;
    const plotRight = details.x + details.width - 18;
    const plotTop = details.y + 54;
    const plotBottom = details.y + details.height - 52;
    const plotWidth = plotRight - plotLeft;
    const plotHeight = plotBottom - plotTop;
    const graphics = this.add.graphics();
    graphics.fillStyle(UI_THEME.color.surface200, 0.72).fillRoundedRect(
      plotLeft,
      plotTop,
      plotWidth,
      plotHeight,
      8,
    );
    chart.yAxis.ticks.forEach((tick) => {
      const ratio = chart.yAxis.maximum === 0 ? 0 : tick / chart.yAxis.maximum;
      const y = plotBottom - plotHeight * ratio;
      graphics.lineStyle(1, UI_THEME.color.line, tick === 0 ? 0.55 : 0.3)
        .lineBetween(plotLeft, y, plotRight, y);
      root.add(this.add.text(plotLeft - 8, y, formatCustomerDemandAxisValue(tick), {
        fontFamily: 'system-ui, sans-serif', fontSize: '8px', color: UI_THEME.text.muted, align: 'right',
      }).setOrigin(1, 0.5));
    });
    root.add(graphics);
    root.add(this.add.text(details.x + 12, plotTop - 2, chart.yAxis.title, {
      fontFamily: 'system-ui, sans-serif', fontSize: '8px', color: UI_THEME.text.muted,
    }).setOrigin(0, 1));

    if (chart.points.length === 0) {
      root.add(this.add.text(plotLeft + plotWidth / 2, plotTop + plotHeight / 2, '시간별 수요 데이터가 아직 없습니다', {
        fontFamily: 'system-ui, sans-serif', fontSize: '11px', color: UI_THEME.text.muted,
      }).setOrigin(0.5));
      return;
    }

    const pointX = (xRatio: number) => plotLeft + 10 + (plotWidth - 20) * xRatio;
    const pointY = (valueRatio: number) => plotBottom - 4 - (plotHeight - 8) * valueRatio;
    const barWidth = Math.max(3, Math.min(8, plotWidth / chart.points.length * 0.28));
    let activeTooltip: Phaser.GameObjects.Container | null = null;
    const bindTooltip = (
      target: Phaser.GameObjects.Shape,
      point: CustomerDemandChartPresentation['points'][number],
      series: CustomerDemandSeries,
      anchorX: number,
      anchorY: number,
    ) => {
      target.setInteractive({ cursor: 'help' });
      target.on('pointerover', () => {
        activeTooltip?.destroy(true);
        activeTooltip = this.createCustomerDemandChartTooltip(root, point, series, anchorX, anchorY, details);
      });
      target.on('pointerout', () => {
        activeTooltip?.destroy(true);
        activeTooltip = null;
      });
    };

    chart.points.forEach((point) => {
      const x = pointX(point.xRatio);
      const processedHeight = Math.max(1, (plotHeight - 8) * point.processedRatio);
      const unprocessedHeight = Math.max(1, (plotHeight - 8) * point.unprocessedRatio);
      const processedBar = this.add.rectangle(
        x - barWidth * 0.6,
        plotBottom - processedHeight / 2,
        barWidth,
        processedHeight,
        CUSTOMER_DEMAND_SERIES_COLORS.processed,
        0.72,
      );
      const unprocessedBar = this.add.rectangle(
        x + barWidth * 0.6,
        plotBottom - unprocessedHeight / 2,
        barWidth,
        unprocessedHeight,
        CUSTOMER_DEMAND_SERIES_COLORS.unprocessed,
        0.72,
      );
      bindTooltip(processedBar, point, 'processed', x, plotBottom - processedHeight);
      bindTooltip(unprocessedBar, point, 'unprocessed', x, plotBottom - unprocessedHeight);
      root.add([processedBar, unprocessedBar]);
    });

    const line = this.add.graphics();
    line.lineStyle(2.2, CUSTOMER_DEMAND_SERIES_COLORS.total, 0.96);
    for (let index = 1; index < chart.points.length; index += 1) {
      const previous = chart.points[index - 1]!;
      const current = chart.points[index]!;
      line.lineBetween(pointX(previous.xRatio), pointY(previous.totalRatio), pointX(current.xRatio), pointY(current.totalRatio));
    }
    root.add(line);
    chart.points.forEach((point) => {
      const x = pointX(point.xRatio);
      const y = pointY(point.totalRatio);
      const marker = this.add.circle(x, y, 3.2, CUSTOMER_DEMAND_SERIES_COLORS.total, 1);
      const hitTarget = this.add.circle(x, y, 8, 0x000000, 0.001);
      bindTooltip(hitTarget, point, 'total', x, y);
      root.add([marker, hitTarget]);
    });

    const labelIndexes = [...new Set([0, Math.floor((chart.points.length - 1) / 2), chart.points.length - 1])];
    labelIndexes.forEach((index) => {
      const point = chart.points[index];
      if (point === undefined) return;
      root.add(this.add.text(pointX(point.xRatio), plotBottom + 8, point.xAxisLabel, {
        fontFamily: 'system-ui, sans-serif', fontSize: '8px', color: UI_THEME.text.muted,
      }).setOrigin(0.5, 0));
    });
    root.add(this.add.text(details.x + details.width - 16, details.y + details.height - 17, [
      summary.revenue,
      summary.trust,
      summary.overload,
    ].join('  ·  '), {
      fontFamily: 'system-ui, sans-serif', fontSize: '8px', color: UI_THEME.text.muted, align: 'right',
    }).setOrigin(1, 0.5));
  }

  private createCustomerDemandChartTooltip(
    root: Phaser.GameObjects.Container,
    point: CustomerDemandChartPresentation['points'][number],
    series: CustomerDemandSeries,
    anchorX: number,
    anchorY: number,
    details: typeof CUSTOMER_STATUS_DETAILS_BOUNDS,
  ): Phaser.GameObjects.Container {
    const presentation = createCustomerDemandTooltipPresentation(point, series);
    const width = 156;
    const height = 48;
    const x = Phaser.Math.Clamp(anchorX - width / 2, details.x + 8, details.x + details.width - width - 8);
    const y = Math.max(details.y + 36, anchorY - height - 8);
    const tooltip = this.add.container(0, 0).setDepth(60);
    const surface = this.add.graphics();
    surface.fillStyle(UI_THEME.color.chrome950, 0.98).fillRoundedRect(x, y, width, height, 8);
    surface.lineStyle(1, presentation.color, 0.9).strokeRoundedRect(x, y, width, height, 8);
    tooltip.add(surface);
    tooltip.add(this.add.text(x + 10, y + 7, presentation.dateTimeLabel, {
      fontFamily: 'system-ui, sans-serif', fontSize: '8px', color: UI_THEME.text.mutedDark,
    }));
    tooltip.add(this.add.text(x + 10, y + 23, presentation.seriesLabel, {
      fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: toCssColor(presentation.color), fontStyle: 'bold',
    }));
    tooltip.add(this.add.text(x + width - 10, y + 23, presentation.valueLabel, {
      fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: UI_THEME.text.onDark, fontStyle: 'bold', align: 'right',
    }).setOrigin(1, 0));
    root.add(tooltip);
    return tooltip;
  }

  private renderResearchWorkforceMetric(
    root: Phaser.GameObjects.Container,
    input: ReturnType<typeof createStatusBarInputFromDisplayModel>,
  ): void {
    const presentation = createResearchWorkforceMetricPresentation({
      totalResearchPower: input.totalResearchPower,
      researcherCount: input.researcherCount,
      hiringCapacity: input.hiringCapacity,
      interaction: this.researchWorkforceMetricState,
    });
    const x = STATUS_BAR_METRIC_ICON_X['research-workforce'];
    root.add(createUiIcon(this, presentation.base.icon, x, 40, 19, UI_THEME.color.primary600));
    root.add(this.add.text(x + 18, 23, presentation.base.label, {
      fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: UI_THEME.text.muted,
    }));
    root.add(this.add.text(x + 18, 38, presentation.base.value, {
      fontFamily: 'system-ui, sans-serif', fontSize: '14px', color: UI_THEME.text.primary, fontStyle: 'bold',
    }));
    const baseControl = this.add.rectangle(
      RESEARCH_WORKFORCE_BASE_BOUNDS.x + RESEARCH_WORKFORCE_BASE_BOUNDS.width / 2,
      RESEARCH_WORKFORCE_BASE_BOUNDS.y + RESEARCH_WORKFORCE_BASE_BOUNDS.height / 2,
      RESEARCH_WORKFORCE_BASE_BOUNDS.width,
      RESEARCH_WORKFORCE_BASE_BOUNDS.height,
      0x000000,
      0.001,
    ).setInteractive({ useHandCursor: true });
    baseControl.on('pointerup', () => this.openTopBarWorkspace(presentation.base.workspace));
    root.add(baseControl);

    if (!presentation.researcherPopover.visible) return;
    const popover = RESEARCHER_POPOVER_BOUNDS;
    root.add(new OverlaySurface(
      this,
      popover.x + popover.width / 2,
      popover.y + popover.height / 2,
      popover.width,
      popover.height,
    ));
    root.add(createUiIcon(this, presentation.researcherPopover.icon, popover.x + 24, popover.y + 31, 19, UI_THEME.color.textMuted));
    root.add(this.add.text(popover.x + 43, popover.y + 13, presentation.researcherPopover.label, {
      fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: UI_THEME.text.muted,
    }));
    root.add(this.add.text(popover.x + 43, popover.y + 31, presentation.researcherPopover.value, {
      fontFamily: 'system-ui, sans-serif', fontSize: '14px', color: UI_THEME.text.strong, fontStyle: 'bold',
    }));
    const popoverControl = this.add.rectangle(
      popover.x + popover.width / 2,
      popover.y + popover.height / 2,
      popover.width,
      popover.height,
      0x000000,
      0.001,
    ).setInteractive({ useHandCursor: true });
    popoverControl.on('pointerup', () => this.openTopBarWorkspace(presentation.researcherPopover.workspace));
    root.add(popoverControl);
  }

  private openTopBarWorkspace(workspace: ManagementTab): void {
    this.calendarOpen = false;
    this.researcherSeatPopupItemId = null;
    this.workspaceOpen = true;
    this.tab = workspace;
    this.managementScroll = 0;
    this.researchWorkforceMetricState = createResearchWorkforceMetricState();
    this.cashStatusInteractionState = createCashStatusInteractionState();
    this.render();
  }

  private renderCalendarOverlay(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel): void {
    const overlay = CALENDAR_OVERLAY_LAYOUT;
    const displayedMonth = this.calendarMonth ?? { year: view.dateTime.year, month: view.dateTime.month };
    const calendar = createCalendarOverlayPresentation({
      currentDate: view.dateTime,
      displayedMonth,
      economy: view.economy,
      financeHistory: view.financeHistory,
      loanProductsById: Object.fromEntries(view.economy.loanTemplates.map((product) => [product.id, {
        label: product.label,
        termMonths: product.termMonths,
      }])),
      publicDemandEvents: view.demandEvents.history,
    });
    const header = getCalendarOverlayHeader(calendar.titleLabel);
    const occupiedWeeks = calendar.weeks.filter((week) => week.some((cell) => cell !== null));
    const layout = getCalendarOverlayLayout(overlay, occupiedWeeks.length);
    root.add(new OverlaySurface(
      this,
      overlay.x + overlay.width / 2,
      overlay.y + overlay.height / 2,
      overlay.width,
      overlay.height,
    ));
    root.add(this.add.text(layout.titleX, layout.titleY, header.title, {
      fontFamily: 'system-ui, sans-serif', fontSize: '16px', color: UI_THEME.text.strong, fontStyle: 'bold',
    }));

    calendar.weekdayLabels.forEach((label, column) => {
      const x = layout.gridX + column * layout.cellWidth + layout.cellWidth / 2;
      root.add(this.add.text(x, layout.weekdayY, label, {
        fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: column === 0 ? UI_THEME.text.danger : UI_THEME.text.muted, fontStyle: 'bold',
      }).setOrigin(0.5));
    });

    occupiedWeeks.forEach((week, row) => {
      week.forEach((cell, column) => {
        if (cell === null) return;
        const cellX = layout.gridX + column * layout.cellWidth;
        const rowCenterY = layout.dayRowCenters[row]!;
        if (cell.isToday) {
          root.add(this.add.rectangle(
            cellX + layout.cellWidth / 2,
            rowCenterY,
            layout.dayHighlightWidth,
            layout.dayHighlightHeight,
            UI_THEME.color.primarySoft,
            1,
          ));
        }
        root.add(this.add.text(cellX + layout.cellWidth / 2, layout.dayTextY(row), String(cell.day), {
          fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: cell.isToday ? UI_THEME.text.primary : UI_THEME.text.body, fontStyle: cell.isToday ? 'bold' : 'normal',
        }).setOrigin(0.5));
        cell.events.forEach((event, eventIndex) => {
          root.add(this.add.circle(
            cellX + layout.cellWidth / 2 + (eventIndex - (cell.events.length - 1) / 2) * 7,
            layout.eventMarkerY(row),
            2.2,
            CALENDAR_EVENT_COLOR[event.kind],
            1,
          ));
        });
      });
    });

    const legend = [
      { kind: 'monthly-upkeep', label: GAME_TEXT.status.calendarMarkers.upkeep },
      { kind: 'loan-interest', label: GAME_TEXT.status.calendarMarkers.interest },
      { kind: 'loan-maturity', label: GAME_TEXT.status.calendarMarkers.maturity },
      { kind: 'public-demand-event', label: GAME_TEXT.status.calendarMarkers.publicDemandEvent },
    ] as const;
    legend.forEach((item, index) => {
      const x = layout.legendStartX + index * layout.legendItemGap;
      const y = layout.legendY;
      root.add(this.add.circle(x, y, 3, CALENDAR_EVENT_COLOR[item.kind], 1));
      root.add(this.add.text(x + 8, y, item.label, {
        fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: UI_THEME.text.body,
      }).setOrigin(0, 0.5));
    });

    root.add(new WorkspaceActionButton(this, layout.previousMonthX, layout.navigationY, {
      label: GAME_TEXT.calendar.previousMonth,
      width: 132,
      height: 28,
      tone: 'ghost',
      onClick: () => {
        this.calendarMonth = moveCalendarMonth(displayedMonth, -1);
        this.render();
      },
    }));
    root.add(new WorkspaceActionButton(this, layout.nextMonthX, layout.navigationY, {
      label: GAME_TEXT.calendar.nextMonth,
      width: 132,
      height: 28,
      tone: 'ghost',
      onClick: () => {
        this.calendarMonth = moveCalendarMonth(displayedMonth, 1);
        this.render();
      },
    }));
  }

  private renderBottomDock(root: Phaser.GameObjects.Container): void {
    const chrome = getOverlayChromeLayout(GAME_WIDTH, GAME_HEIGHT);
    const layout = chrome.bottomDock;
    const activeMenu = getPrimaryMenuForManagementTab(this.tab);
    const surface = getBottomDockSurfaceLayout(chrome, this.workspaceOpen, activeMenu);
    if (surface !== null) {
      root.add(new OverlaySurface(
        this,
        surface.x + surface.width / 2,
        surface.y + surface.height / 2,
        surface.width,
        surface.height,
        'workspace',
      ));
    }
    const { diameter, gap } = BOTTOM_DOCK_BUTTON_LAYOUT;
    const groupWidth = BOTTOM_MENU_ITEMS.length * diameter + (BOTTOM_MENU_ITEMS.length - 1) * gap;
    BOTTOM_MENU_ITEMS.forEach((item, index) => {
      const x = layout.x + (layout.width - groupWidth) / 2 + diameter * (index + 0.5) + gap * index;
      if (item.id === 'facility') {
        this.registerTutorialTarget(`menu:${item.id}`, root, {
          x: x - diameter / 2,
          y: layout.y + (layout.height - diameter) / 2,
          width: diameter,
          height: diameter,
        });
      }
      root.add(new DockButton(
        this,
        x,
        layout.y + layout.height / 2,
        diameter,
        diameter,
        item,
        this.workspaceOpen && item.id === activeMenu,
        () => this.togglePrimaryMenu(item.id),
        'icon-only-circle',
      ));
    });
  }

  private renderFacilitySelector(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel): void {
    const chrome = getOverlayChromeLayout(GAME_WIDTH, GAME_HEIGHT);
    const presentation = createFacilitySelectorPresentation(view.facilities, this.activeFacilityId, chrome.bottomDock);
    if (presentation === null) return;

    presentation.buttons.forEach((button) => {
      root.add(new FacilitySelectorButton(
        this,
        button.centerX,
        button.centerY,
        button.diameter,
        button.icon,
        button.accessibleLabel,
        button.active,
        () => this.selectFacility(button.id),
      ));
    });
  }

  private renderLeftRail(root: Phaser.GameObjects.Container): void {
    const layout = getOverlayChromeLayout(GAME_WIDTH, GAME_HEIGHT).leftRail;
    root.add(new OverlaySurface(this, layout.x + layout.width / 2, layout.y + layout.height / 2, layout.width, layout.height));
    const activeMenu = getPrimaryMenuForManagementTab(this.tab);
    LEFT_MENU_ITEMS.forEach((item, index) => {
      const centerY = layout.y + LEFT_RAIL_BUTTON_LAYOUT.topPadding + LEFT_RAIL_BUTTON_LAYOUT.buttonHeight / 2 + LEFT_RAIL_BUTTON_LAYOUT.step * index;
      if (item.id === 'research' || item.id === 'model' || item.id === 'staff') {
        this.registerTutorialTarget(`menu:${item.id}`, root, {
          x: layout.x + LEFT_RAIL_BUTTON_LAYOUT.horizontalInset,
          y: centerY - LEFT_RAIL_BUTTON_LAYOUT.buttonHeight / 2,
          width: layout.width - LEFT_RAIL_BUTTON_LAYOUT.horizontalInset * 2,
          height: LEFT_RAIL_BUTTON_LAYOUT.buttonHeight,
        });
      }
      root.add(new DockButton(
        this,
        layout.x + layout.width / 2,
        centerY,
        layout.width - LEFT_RAIL_BUTTON_LAYOUT.horizontalInset * 2,
        LEFT_RAIL_BUTTON_LAYOUT.buttonHeight,
        item,
        this.workspaceOpen && item.id === activeMenu,
        () => this.togglePrimaryMenu(item.id),
      ));
    });
  }

  private togglePrimaryMenu(menu: Parameters<typeof getWorkspaceTransition>[2]): void {
    this.researcherSeatPopupItemId = null;
    this.serverRackPopupItemId = null;
    this.movingServerItemId = null;
    const tutorial = this.runtime.getDisplayModel().tutorial;
    if (tutorial.status === 'active' && tutorial.step === 'open-office-overview' && menu === 'facility') {
      const result = this.runtime.dispatch({ type: 'tutorial/open-office-overview' });
      if (result.accepted) {
        this.workspaceOpen = true;
        this.tab = 'facility';
        this.managementScroll = 0;
        this.render();
      }
      return;
    }
    const transition = getWorkspaceTransition(getPrimaryMenuForManagementTab(this.tab), this.workspaceOpen, menu);
    this.workspaceOpen = transition.open;
    this.tab = transition.tab;
    this.managementScroll = transition.managementScroll;
    this.render();
  }

  private ensureResearchCanvasPan(
    layout: { readonly contentWidth: number; readonly contentHeight: number },
    viewport: { readonly width: number; readonly height: number },
  ): void {
    this.researchCanvasLayoutSize = { width: layout.contentWidth, height: layout.contentHeight };
    const content = {
      width: layout.contentWidth * this.researchZoom,
      height: layout.contentHeight * this.researchZoom,
    };
    this.researchCanvasContentSize = content;
    this.researchPan = this.researchPanInitialized
      ? moveResearchCanvasPan(this.researchPan, { x: 0, y: 0 }, content, viewport)
      : getCenteredResearchCanvasPan(content, viewport);
    this.researchPanInitialized = true;
  }

  private beginResearchCanvasPan(pointer: Phaser.Input.Pointer, event: { stopPropagation(): void }): void {
    if (!pointer.leftButtonDown()) return;
    event.stopPropagation();
    const logicalPointer = getLogicalPointerPosition(pointer, this.cameras.main);
    this.researchCanvasDrag = { pointerId: pointer.id, lastX: logicalPointer.x, lastY: logicalPointer.y };
    this.render(true);
  }

  private handleResearchCanvasPointerMove(pointer: Phaser.Input.Pointer): void {
    const drag = this.researchCanvasDrag;
    if (drag === null || pointer.id !== drag.pointerId || !pointer.primaryDown || !this.workspaceOpen || this.tab !== 'research') return;
    const logicalPointer = getLogicalPointerPosition(pointer, this.cameras.main);
    const delta = { x: logicalPointer.x - drag.lastX, y: logicalPointer.y - drag.lastY };
    this.researchCanvasDrag = { pointerId: drag.pointerId, lastX: logicalPointer.x, lastY: logicalPointer.y };
    if (delta.x === 0 && delta.y === 0) return;
    const viewport = this.getResearchTreeViewport();
    const nextPan = moveResearchCanvasPan(this.researchPan, delta, this.researchCanvasContentSize, viewport);
    if (nextPan.x === this.researchPan.x && nextPan.y === this.researchPan.y) return;
    this.researchPan = nextPan;
    this.render(true);
  }

  private handleResearchWorkforcePointerMove(pointer: Phaser.Input.Pointer): void {
    if (this.endingActive || this.pauseMenu !== 'closed') return;
    const logicalPointer = getLogicalPointerPosition(pointer, this.cameras.main);
    const currentPresentation = createResearchWorkforceMetricPresentation({
      totalResearchPower: 0,
      researcherCount: 0,
      hiringCapacity: 0,
      interaction: this.researchWorkforceMetricState,
    });
    const targets = getResearchWorkforceMetricPointerTargets(logicalPointer, {
      base: RESEARCH_WORKFORCE_BASE_BOUNDS,
      popover: RESEARCHER_POPOVER_BOUNDS,
    }, currentPresentation.researcherPopover.visible);
    if (
      targets.baseHovered === this.researchWorkforceMetricState.baseHovered
      && targets.researcherPopoverHovered === this.researchWorkforceMetricState.researcherPopoverHovered
    ) return;
    let next = updateResearchWorkforceMetricState(this.researchWorkforceMetricState, {
      type: targets.baseHovered ? 'hover-enter' : 'hover-leave',
      target: 'base',
    });
    next = updateResearchWorkforceMetricState(next, {
      type: targets.researcherPopoverHovered ? 'hover-enter' : 'hover-leave',
      target: 'researcher-popover',
    });
    this.researchWorkforceMetricState = next;
    this.render();
  }

  private handleModelStatusPointerMove(pointer: Phaser.Input.Pointer): void {
    if (this.endingActive || this.pauseMenu !== 'closed') return;
    const logicalPointer = getLogicalPointerPosition(pointer, this.cameras.main);
    const targets = getModelStatusPointerTargets(logicalPointer, {
      base: STATUS_BAR_MODEL_BASE_BOUNDS,
      details: MODEL_STATUS_DETAILS_BOUNDS,
    }, isModelStatusDetailsVisible(this.modelStatusInteractionState));
    if (
      targets.baseHovered === this.modelStatusInteractionState.baseHovered
      && targets.detailsHovered === this.modelStatusInteractionState.detailsHovered
    ) return;
    this.modelStatusInteractionState = targets;
    this.render();
  }

  private handleCashStatusPointerMove(pointer: Phaser.Input.Pointer): void {
    if (this.endingActive || this.pauseMenu !== 'closed') return;
    const logicalPointer = getLogicalPointerPosition(pointer, this.cameras.main);
    const targets = getCashStatusPointerTargets(logicalPointer, {
      base: STATUS_BAR_CASH_BASE_BOUNDS,
      details: CASH_STATUS_DETAILS_BOUNDS,
    }, isCashStatusDetailsVisible(this.cashStatusInteractionState));
    if (
      targets.baseHovered === this.cashStatusInteractionState.baseHovered
      && targets.detailsHovered === this.cashStatusInteractionState.detailsHovered
    ) return;
    let next = updateCashStatusInteractionState(this.cashStatusInteractionState, {
      type: targets.baseHovered ? 'hover-enter' : 'hover-leave',
      target: 'base',
    });
    next = updateCashStatusInteractionState(next, {
      type: targets.detailsHovered ? 'hover-enter' : 'hover-leave',
      target: 'details',
    });
    this.cashStatusInteractionState = next;
    this.render();
  }

  private handleCustomerStatusPointerMove(pointer: Phaser.Input.Pointer): void {
    if (this.endingActive || this.pauseMenu !== 'closed') return;
    const logicalPointer = getLogicalPointerPosition(pointer, this.cameras.main);
    const targets = getCustomerStatusPointerTargets(logicalPointer, {
      base: STATUS_BAR_CUSTOMER_BASE_BOUNDS,
      details: CUSTOMER_STATUS_DETAILS_BOUNDS,
    }, isCustomerStatusDetailsVisible(this.customerStatusInteractionState));
    if (
      targets.baseHovered === this.customerStatusInteractionState.baseHovered
      && targets.detailsHovered === this.customerStatusInteractionState.detailsHovered
    ) return;
    let next = updateCustomerStatusInteractionState(this.customerStatusInteractionState, {
      type: targets.baseHovered ? 'hover-enter' : 'hover-leave',
      target: 'base',
    });
    next = updateCustomerStatusInteractionState(next, {
      type: targets.detailsHovered ? 'hover-enter' : 'hover-leave',
      target: 'details',
    });
    this.customerStatusInteractionState = next;
    this.render();
  }

  private handleResearchCanvasPointerUp(pointer: Phaser.Input.Pointer): void {
    if (this.researchCanvasDrag?.pointerId !== pointer.id) return;
    this.researchCanvasDrag = null;
    this.render(true);
  }

  private beginModelCanvasPan(pointer: Phaser.Input.Pointer, event: { stopPropagation(): void }): void {
    if (!pointer.leftButtonDown()) return;
    event.stopPropagation();
    const logicalPointer = getLogicalPointerPosition(pointer, this.cameras.main);
    this.modelCanvasDrag = {
      pointerId: pointer.id,
      startX: logicalPointer.x,
      startY: logicalPointer.y,
      lastX: logicalPointer.x,
      lastY: logicalPointer.y,
      moved: false,
    };
    this.render(true);
  }

  private beginModelConnectionDrag(nodeId: string, pointer: Phaser.Input.Pointer, event: { stopPropagation(): void }): void {
    if (!pointer.leftButtonDown()) return;
    event.stopPropagation();
    const logicalPointer = getLogicalPointerPosition(pointer, this.cameras.main);
    this.modelConnectionDrag = { pointerId: pointer.id, nodeId, currentX: logicalPointer.x, currentY: logicalPointer.y };
    this.render(true);
  }

  private handleModelCanvasPointerMove(pointer: Phaser.Input.Pointer): void {
    if (!this.workspaceOpen || this.tab !== 'model') return;
    const logicalPointer = getLogicalPointerPosition(pointer, this.cameras.main);
    if (this.modelConnectionDrag?.pointerId === pointer.id && pointer.primaryDown) {
      if (logicalPointer.x === this.modelConnectionDrag.currentX && logicalPointer.y === this.modelConnectionDrag.currentY) return;
      this.modelConnectionDrag = { ...this.modelConnectionDrag, currentX: logicalPointer.x, currentY: logicalPointer.y };
      this.render(true);
      return;
    }
    const drag = this.modelCanvasDrag;
    if (drag === null || pointer.id !== drag.pointerId || !pointer.primaryDown || this.modelCanvasViewport === null) return;
    if (!drag.moved && isModelGraphCanvasClick(
      { x: drag.startX, y: drag.startY },
      logicalPointer,
    )) return;
    const delta = { x: logicalPointer.x - drag.lastX, y: logicalPointer.y - drag.lastY };
    this.modelCanvasDrag = { ...drag, lastX: logicalPointer.x, lastY: logicalPointer.y, moved: true };
    if (delta.x === 0 && delta.y === 0) return;
    this.modelPan = moveModelGraphPan(this.modelPan, { x: -delta.x, y: -delta.y }, MODEL_GRAPH_WORLD, this.modelCanvasViewport);
    this.render(true);
  }

  private handleModelCanvasPointerUp(pointer: Phaser.Input.Pointer): void {
    let changed = false;
    if (this.modelConnectionDrag?.pointerId === pointer.id) {
      const logicalPointer = getLogicalPointerPosition(pointer, this.cameras.main);
      const view = this.runtime.getDisplayModel();
      const node = view.model.editing.subBlocks.find((candidate) => candidate.nodeId === this.modelConnectionDrag?.nodeId);
      const target = node === undefined ? undefined : this.modelPortHitTargets.find((candidate) => {
        const distance = Phaser.Math.Distance.Between(logicalPointer.x, logicalPointer.y, candidate.x, candidate.y);
        return distance <= 18 && candidate.compatibleBlockIds.includes(node.blockId);
      });
      const nodeId = this.modelConnectionDrag.nodeId;
      this.modelConnectionDrag = null;
      if (target !== undefined) this.runtime.dispatch({ type: 'model/connect-sub-block', nodeId, mainSlotId: target.mainSlotId, portId: target.portId });
      changed = true;
    }
    if (this.modelCanvasDrag?.pointerId === pointer.id) {
      const logicalPointer = getLogicalPointerPosition(pointer, this.cameras.main);
      const drag = this.modelCanvasDrag;
      const canvasClick = !drag.moved && isModelGraphCanvasClick(
        { x: drag.startX, y: drag.startY },
        logicalPointer,
      );
      this.selectedModelMainSlotId = getModelGraphLibrarySelectionAfterCanvasGesture(
        this.selectedModelMainSlotId,
        { x: drag.startX, y: drag.startY },
        logicalPointer,
        drag.moved,
      );
      if (canvasClick) {
        this.modelLibraryScroll = 0;
      }
      this.modelCanvasDrag = null;
      changed = true;
    }
    if (changed) this.render(true);
  }

  private getResearchTreeViewport() {
    const workspace = getCompactWorkspaceBounds(
      getWorkspaceLayoutForMenu(getOverlayChromeLayout(GAME_WIDTH, GAME_HEIGHT), 'research').workspace,
    );
    const inspectorWidth = RESEARCH_INSPECTOR_WIDTH;
    const treeTop = workspace.y + 64;
    const treeWidth = workspace.width - inspectorWidth;
    const treeHeight = workspace.bottom - treeTop;
    return {
      x: workspace.x + 12,
      y: treeTop + 2,
      width: treeWidth - 24,
      height: treeHeight - 8,
    } as const;
  }

  private renderResearchWorkspace(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel): void {
    const workspace = getCompactWorkspaceBounds(
      getWorkspaceLayoutForMenu(getOverlayChromeLayout(GAME_WIDTH, GAME_HEIGHT), 'research').workspace,
    );
    const backdrop = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, UI_THEME.color.chrome950, WORKSPACE_BACKDROP_ALPHA)
      .setInteractive({ useHandCursor: false });
    backdrop.on('pointerup', () => { this.workspaceOpen = false; this.render(); });
    root.add(backdrop);
    root.add(new OverlaySurface(this, workspace.x + workspace.width / 2, workspace.y + workspace.height / 2, workspace.width, workspace.height, 'workspace'));
    root.add(this.add.rectangle(workspace.x + workspace.width / 2, workspace.y + workspace.height / 2, workspace.width, workspace.height, 0x000000, 0.001).setInteractive());

    const headerBottom = workspace.y + 64;
    const headerLine = this.add.graphics();
    headerLine.lineStyle(1, UI_THEME.color.surface300, 1).lineBetween(workspace.x, headerBottom, workspace.right, headerBottom);
    root.add(headerLine);
    const iconTile = this.add.graphics();
    iconTile.fillStyle(UI_THEME.color.primary600, 1).fillRoundedRect(workspace.x + 18, workspace.y + 13, 46, 46, 12);
    iconTile.lineStyle(1, UI_THEME.color.primary700, 1).strokeRoundedRect(workspace.x + 18, workspace.y + 13, 46, 46, 12);
    root.add(iconTile);
    root.add(createUiIcon(this, 'flask', workspace.x + 41, workspace.y + 36, 24, 0xffffff));
    root.add(this.add.text(workspace.x + 78, workspace.y + 22, RESEARCH_WORKSPACE_HEADER.title, {
      fontFamily: 'system-ui, sans-serif', fontSize: '21px', color: UI_THEME.text.strong, fontStyle: 'bold',
    }));
    root.add(new WorkspaceActionButton(this, workspace.right - 28, workspace.y + 32, {
      label: '×', width: 36, height: 36, tone: 'ghost', onClick: () => { this.workspaceOpen = false; this.render(); },
    }));

    const inspectorWidth = RESEARCH_INSPECTOR_WIDTH;
    const treeLeft = workspace.x;
    const treeTop = headerBottom;
    const treeWidth = workspace.width - inspectorWidth;
    const treeHeight = workspace.bottom - treeTop;
    const surfaces = this.add.graphics();
    surfaces.fillStyle(UI_THEME.color.surface200, 0.56).fillRoundedRect(
      treeLeft,
      treeTop,
      treeWidth,
      treeHeight,
      { tl: 0, tr: 0, br: 0, bl: UI_THEME.radius.panel },
    );
    surfaces.fillStyle(UI_THEME.color.surface100, 0.92).fillRoundedRect(
      workspace.right - inspectorWidth,
      treeTop,
      inspectorWidth,
      treeHeight,
      { tl: 0, tr: 0, br: UI_THEME.radius.panel, bl: 0 },
    );
    surfaces.lineStyle(1, UI_THEME.color.surface300, 1).lineBetween(workspace.right - inspectorWidth, treeTop, workspace.right - inspectorWidth, workspace.bottom);
    surfaces.lineStyle(1, UI_THEME.color.line, 0.14);
    for (let x = treeLeft + 14; x < treeLeft + treeWidth; x += 28) surfaces.lineBetween(x, treeTop, x, workspace.bottom);
    for (let y = treeTop + 14; y < workspace.bottom; y += 28) surfaces.lineBetween(treeLeft, y, treeLeft + treeWidth, y);
    root.add(surfaces);

    const tree = view.research.tree;
    const selected = tree.find((item) => item.id === this.selectedResearchId)
      ?? tree.find((item) => item.status === 'active')
      ?? tree.find((item) => item.status === 'available')
      ?? tree[0];
    if (selected === undefined) return;
    this.selectedResearchId = selected.id;
    const canvas = this.getResearchTreeViewport();
    const layout = createResearchTreeLayout(tree, { width: canvas.width, height: canvas.height });
    this.ensureResearchCanvasPan(layout, canvas);
    const canvasTarget = this.add.rectangle(
      canvas.x + canvas.width / 2,
      canvas.y + canvas.height / 2,
      canvas.width,
      canvas.height,
      0x000000,
      0.001,
    ).setInteractive({ cursor: this.researchCanvasDrag === null ? 'grab' : 'grabbing' });
    canvasTarget.on('pointerdown', (
      pointer: Phaser.Input.Pointer,
      _localX: number,
      _localY: number,
      event: { stopPropagation(): void },
    ) => this.beginResearchCanvasPan(pointer, event));
    root.add(canvasTarget);
    const canvasContent = this.add.container(0, 0);
    root.add(canvasContent);
    this.clipContainerToViewport(canvasContent, {
      left: canvas.x,
      right: canvas.x + canvas.width,
      top: canvas.y,
      bottom: canvas.y + canvas.height,
    });
    const treeGraphics = this.add.graphics();
    const relatedIds = new Set(layout.connections.filter((line) => line.fromId === selected.id || line.toId === selected.id).flatMap((line) => [line.fromId, line.toId]));
    const drawVerticalConnection = (x: number, fromY: number, toY: number): void => {
      if (x < canvas.x || x > canvas.x + canvas.width) return;
      const clippedTop = Math.max(canvas.y, Math.min(fromY, toY));
      const clippedBottom = Math.min(canvas.y + canvas.height, Math.max(fromY, toY));
      if (clippedTop <= clippedBottom) treeGraphics.lineBetween(x, clippedTop, x, clippedBottom);
    };
    const drawHorizontalConnection = (y: number, fromX: number, toX: number): void => {
      if (y < canvas.y || y > canvas.y + canvas.height) return;
      const clippedLeft = Math.max(canvas.x, Math.min(fromX, toX));
      const clippedRight = Math.min(canvas.x + canvas.width, Math.max(fromX, toX));
      if (clippedLeft <= clippedRight) treeGraphics.lineBetween(clippedLeft, y, clippedRight, y);
    };
    for (const guide of layout.laneGuides) {
      const x = canvas.x + guide.x * this.researchZoom - this.researchPan.x;
      const topY = canvas.y + guide.topY * this.researchZoom - this.researchPan.y;
      const bottomY = canvas.y + guide.bottomY * this.researchZoom - this.researchPan.y;
      treeGraphics.lineStyle(1.25, UI_THEME.color.primary600, 0.16);
      drawVerticalConnection(x, topY, bottomY);
    }
    for (const connection of layout.connections) {
      const emphasized = relatedIds.has(connection.fromId) && relatedIds.has(connection.toId);
      treeGraphics.lineStyle(emphasized ? 2 : 1.3, emphasized ? UI_THEME.color.primary600 : UI_THEME.color.line, emphasized ? 0.78 : 0.56);
      const fromX = canvas.x + connection.fromX * this.researchZoom - this.researchPan.x;
      const fromY = canvas.y + connection.fromY * this.researchZoom - this.researchPan.y;
      const toX = canvas.x + connection.toX * this.researchZoom - this.researchPan.x;
      const toY = canvas.y + connection.toY * this.researchZoom - this.researchPan.y;
      const midpointY = (fromY + toY) / 2;
      drawVerticalConnection(fromX, fromY, midpointY);
      drawHorizontalConnection(midpointY, fromX, toX);
      drawVerticalConnection(toX, midpointY, toY);
    }
    canvasContent.add(treeGraphics);
    const renderQuality = getSceneRenderQuality(this);
    for (const node of layout.nodes) {
      const screenX = canvas.x + node.x * this.researchZoom - this.researchPan.x;
      const screenY = canvas.y + node.y * this.researchZoom - this.researchPan.y;
      const inputArea = getClippedLocalRectangle({
        x: screenX,
        y: screenY,
        width: node.width,
        height: node.height,
        scale: this.researchZoom,
      }, {
        left: canvas.x,
        right: canvas.x + canvas.width,
        top: canvas.y,
        bottom: canvas.y + canvas.height,
      });
      if (inputArea === null) continue;
      const button = new ResearchNodeButton(this, {
        ...node,
        x: snapLogicalCoordinateToRenderPixel(screenX, renderQuality),
        y: snapLogicalCoordinateToRenderPixel(screenY, renderQuality),
      }, node.id === selected.id, () => {
        this.selectedResearchId = node.id;
        this.render();
      }, this.researchCanvasDrag === null, renderQuality.textResolution, inputArea).setScale(this.researchZoom);
      canvasContent.add(button);
    }
    this.renderResearchInspector(root, view, selected, workspace.right - inspectorWidth, treeTop, inspectorWidth, treeHeight);
  }

  private renderResearchInspector(
    root: Phaser.GameObjects.Container,
    view: OfficeGameDisplayModel,
    selected: OfficeGameDisplayModel['research']['tree'][number],
    left: number,
    top: number,
    width: number,
    height: number,
  ): void {
    const inspector = createResearchInspectorPresentation(selected, view.research.tree, {
      cash: view.cash,
      availableResearchPower: view.research.availableResearchPower,
      researchInProgress: view.research.progress !== null,
    });
    const icon = this.add.graphics();
    icon.fillStyle(UI_THEME.color.primary600, 1).fillRoundedRect(left + 20, top + 18, 52, 52, 14);
    icon.lineStyle(1, UI_THEME.color.primary700, 1).strokeRoundedRect(left + 20, top + 18, 52, 52, 14);
    root.add(icon);
    root.add(createUiIcon(this, selected.id === 'singularity' ? 'research-power' : 'flask', left + 46, top + 44, 26, 0xffffff));
    root.add(this.add.text(left + 84, top + 18, inspector.statusLabel, {
      fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: UI_THEME.text.primary, fontStyle: 'bold',
    }));
    root.add(this.add.text(left + 84, top + 36, inspector.title, {
      fontFamily: 'system-ui, sans-serif', fontSize: '18px', color: UI_THEME.text.strong, fontStyle: 'bold', wordWrap: { width: width - 105 },
    }));
    root.add(this.add.text(left + 20, top + 82, inspector.description, {
      fontFamily: 'system-ui, sans-serif', fontSize: '11px', color: UI_THEME.text.body, lineSpacing: 3, wordWrap: { width: width - 40 },
    }));
    let cursor = top + 132;
    const line = this.add.graphics();
    line.lineStyle(1, UI_THEME.color.surface300, 1).lineBetween(left + 20, cursor, left + width - 20, cursor);
    root.add(line);
    cursor += 14;
    const requirementRows = [
      [GAME_TEXT.research.cost, inspector.costLabel],
      [GAME_TEXT.research.requirement, inspector.requirementLabel],
      [GAME_TEXT.research.completionTime, inspector.estimatedTimeLabel],
    ] as const;
    for (const [label, value] of requirementRows) {
      root.add(this.add.text(left + 20, cursor, label, { fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: UI_THEME.text.muted }));
      root.add(this.add.text(left + width - 20, cursor, value, { fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: UI_THEME.text.strong, fontStyle: 'bold' }).setOrigin(1, 0));
      cursor += 19;
    }
    cursor += 5;
    root.add(this.add.text(left + 20, cursor, GAME_TEXT.research.prerequisite, { fontFamily: 'system-ui, sans-serif', fontSize: '11px', color: UI_THEME.text.strong, fontStyle: 'bold' }));
    cursor += 18;
    const prerequisites = inspector.prerequisites.length === 0 ? [{ id: '', label: GAME_TEXT.research.noPrerequisite, completed: true }] : inspector.prerequisites;
    for (const item of prerequisites.slice(0, 3)) {
      root.add(this.add.text(left + 22, cursor, `${item.completed ? '✓' : '○'} ${item.label}`, { fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: item.completed ? UI_THEME.text.primary : UI_THEME.text.muted }));
      cursor += 16;
    }
    if (inspector.showRewardSection) {
      cursor += 5;
      root.add(this.add.text(left + 20, cursor, GAME_TEXT.research.effect, { fontFamily: 'system-ui, sans-serif', fontSize: '11px', color: UI_THEME.text.strong, fontStyle: 'bold' }));
      cursor += 18;
      const rewards = inspector.rewardPresentations.length === 0
        ? [{ title: GAME_TEXT.research.noReward, statChanges: [] }]
        : inspector.rewardPresentations;
      for (const reward of rewards.slice(0, 3)) {
        const title = this.add.text(left + 22, cursor, `• ${reward.title}`, {
          fontFamily: 'system-ui, sans-serif', fontSize: `${RESEARCH_EFFECT_FONT_SIZE}px`, color: UI_THEME.text.body, wordWrap: { width: width - 44 },
        });
        root.add(title);
        cursor += title.height + 2;
        if (reward.statChanges.length > 0) {
          const directStats = reward.statChanges.map(({ label, value }) => `${label} ${value}`).join('  ·  ');
          const stats = this.add.text(left + 32, cursor, directStats, {
            fontFamily: 'system-ui, sans-serif', fontSize: `${RESEARCH_EFFECT_FONT_SIZE}px`, color: UI_THEME.text.primary, fontStyle: 'bold', wordWrap: { width: width - 54 },
          });
          root.add(stats);
          cursor += stats.height + 4;
        } else {
          cursor += 4;
        }
      }
    }
    if (view.research.progress?.researchId === selected.id) {
      const progressRatio = Phaser.Math.Clamp(view.research.progress.progress / view.research.progress.requiredResearchPoints, 0, 1);
      const progressY = top + height - 75;
      this.registerTutorialTarget('research:progress', root, {
        x: left + 20,
        y: progressY - 19,
        width: width - 40,
        height: 30,
      });
      const progressBar = this.add.graphics();
      progressBar.fillStyle(UI_THEME.color.surface300, 1).fillRoundedRect(left + 20, progressY, width - 40, 7, 4);
      progressBar.fillStyle(UI_THEME.color.accentCyan, 1).fillRoundedRect(left + 20, progressY, (width - 40) * progressRatio, 7, 4);
      root.add(progressBar);
      root.add(this.add.text(left + 20, progressY - 17, GAME_TEXT.research.progress(Math.floor(progressRatio * 100)), { fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: UI_THEME.text.primary, fontStyle: 'bold' }));
    }
    const actionBounds = { x: left + 20, y: top + height - 50, width: width - 40, height: 40 };
    this.registerTutorialTarget('research:start', root, actionBounds);
    root.add(new WorkspaceActionButton(this, left + width / 2, top + height - 30, {
      label: inspector.actionLabel,
      width: width - 40,
      height: 40,
      enabled: inspector.canStart,
      onClick: () => this.runtime.dispatch({ type: 'research/start', researchId: selected.id }),
    }));
  }

  private renderSystemWorkspace(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel): void {
    const menu = getPrimaryMenuForManagementTab(this.tab);
    const workspaceLayout = this.getActiveWorkspaceLayout();
    const { workspace, viewport } = workspaceLayout;
    const backdrop = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, UI_THEME.color.chrome950, WORKSPACE_BACKDROP_ALPHA).setInteractive();
    backdrop.on('pointerup', () => { this.workspaceOpen = false; this.render(); });
    root.add(backdrop);
    root.add(new OverlaySurface(this, workspace.x + workspace.width / 2, workspace.y + workspace.height / 2, workspace.width, workspace.height, 'workspace'));
    root.add(this.add.rectangle(workspace.x + workspace.width / 2, workspace.y + workspace.height / 2, workspace.width, workspace.height, 0x000000, 0.001).setInteractive());
    if (menu === 'research') return;
    const meta = getSystemWorkspaceMeta(menu);
    const innerLayout = getSystemWorkspaceInnerLayout(workspace);
    const headerLayout = getSystemWorkspaceHeaderLayout(menu);
    const iconTile = this.add.graphics();
    iconTile.fillStyle(UI_THEME.color.primary600, 1).fillRoundedRect(
      innerLayout.titleIconLeft,
      workspace.y + headerLayout.iconTileTopInset,
      headerLayout.iconTileSize,
      headerLayout.iconTileSize,
      headerLayout.iconTileRadius,
    );
    iconTile.lineStyle(1, UI_THEME.color.primary700, 1).strokeRoundedRect(
      innerLayout.titleIconLeft,
      workspace.y + headerLayout.iconTileTopInset,
      headerLayout.iconTileSize,
      headerLayout.iconTileSize,
      headerLayout.iconTileRadius,
    );
    root.add(iconTile);
    root.add(createUiIcon(
      this,
      meta.icon,
      innerLayout.titleIconLeft + headerLayout.iconTileSize / 2,
      workspace.y + headerLayout.iconTileTopInset + headerLayout.iconTileSize / 2,
      headerLayout.iconSize,
      0xffffff,
    ));
    root.add(this.add.text(workspace.x + headerLayout.titleLeftInset, workspace.y + headerLayout.titleTopInset, meta.title, {
      fontFamily: 'system-ui, sans-serif',
      fontSize: `${headerLayout.titleFontSize}px`,
      color: UI_THEME.text.strong,
      fontStyle: 'bold',
    }));
    root.add(new WorkspaceActionButton(this, workspace.right - 28, workspace.y + headerLayout.closeCenterTopInset, {
      label: '×',
      width: headerLayout.closeButtonSize,
      height: headerLayout.closeButtonSize,
      tone: 'ghost',
      onClick: () => { this.workspaceOpen = false; this.render(); },
    }));
    const surfaces = this.add.graphics();
    const bodySurface = getWorkspaceBodySurfaceGeometry(workspace, headerLayout.headerHeight, UI_THEME.radius.panel);
    surfaces.lineStyle(1, UI_THEME.color.surface300, 1).lineBetween(
      workspace.x,
      workspace.y + headerLayout.headerHeight,
      workspace.right,
      workspace.y + headerLayout.headerHeight,
    );
    surfaces.fillStyle(UI_THEME.color.surface200, 0.62).fillRoundedRect(
      bodySurface.x,
      bodySurface.y,
      bodySurface.width,
      bodySurface.height,
      bodySurface.radius,
    );
    if (headerLayout.showContextBand) {
      surfaces.fillStyle(UI_THEME.color.surface100, 0.94).fillRoundedRect(innerLayout.contextBand.x, workspace.y + 74, innerLayout.contextBand.width, 52, 12);
      surfaces.lineStyle(1, UI_THEME.color.surface300, 1).strokeRoundedRect(innerLayout.contextBand.x, workspace.y + 74, innerLayout.contextBand.width, 52, 12);
    }
    root.add(surfaces);
    if (headerLayout.showContextBand) {
      this.renderSystemContextBand(root, view, menu, workspace.x + 24, workspace.y + 100, workspace.width - 48);
    }
    const content = this.add.container(innerLayout.contentContainerX, 0);
    this.managementContent = content;
    root.add(content);
    this.clipContainerToViewport(content, this.getWorkspaceViewportRectangle());
    const contentY = viewport.contentStart - this.managementScroll;
    switch (this.tab) {
      case 'overview': this.overview(content, view, contentY); break;
      case 'facility': this.facility(content, view, contentY, workspace.width); break;
      case 'staff': this.staff(content, view, contentY, workspace.width); break;
      case 'model': this.model(content, view, contentY, workspace.width); break;
      case 'campaign': this.campaign(content, view, contentY, workspace.width); break;
      case 'contracts': this.contracts(content, view, contentY); break;
      case 'loans': this.loans(content, view, contentY); break;
    }
    const scrollIndicator = getManagementScrollIndicator(this.managementContentHeight(view), this.managementScroll, viewport);
    if (scrollIndicator !== null) {
      const scrollBar = this.add.graphics();
      const scrollX = workspace.right - 9;
      scrollBar.fillStyle(UI_THEME.color.surface300, 0.78).fillRoundedRect(scrollX - 2, scrollIndicator.trackTop, 4, scrollIndicator.trackHeight, 2);
      scrollBar.fillStyle(UI_THEME.color.primary600, 0.88).fillRoundedRect(scrollX - 3, scrollIndicator.thumbTop, 6, scrollIndicator.thumbHeight, 3);
      root.add(scrollBar);
    }
  }

  private renderSystemContextBand(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel, menu: Exclude<ReturnType<typeof getPrimaryMenuForManagementTab>, 'research'>, left: number, centerY: number, width: number): void {
    if (menu === 'finance') {
      const metricAreaWidth = 288;
      const tabGap = 8;
      const tabAreaWidth = width - metricAreaWidth;
      const tabWidth = (tabAreaWidth - tabGap * (FINANCE_WORKSPACE_TABS.length - 1)) / FINANCE_WORKSPACE_TABS.length;
      FINANCE_WORKSPACE_TABS.forEach((item, index) => {
        root.add(new WorkspaceActionButton(this, left + tabWidth / 2 + index * (tabWidth + tabGap), centerY, {
          label: item.label,
          width: tabWidth,
          height: 34,
          tone: this.tab === item.tab ? 'primary' : 'ghost',
          onClick: () => this.selectFinanceWorkspaceTab(item.tab),
        }));
      });
      this.workspaceMetric(root, left + width - 216, centerY, GAME_TEXT.workspace.currentCash, `${view.cash.toLocaleString()} C`, 128);
      this.workspaceMetric(root, left + width - 72, centerY, GAME_TEXT.workspace.nextUpkeep, `${view.economy.nextMonthlyUpkeep.amount.total.toLocaleString()} C`, 128);
      return;
    }
    if (menu === 'staff') {
      const rerollAction = getWorkforceRerollAction(view.elapsedGameHours, view.workforce.nextRerollAtElapsedGameHours);
      this.workspaceMetric(root, left + 80, centerY, GAME_TEXT.workspace.totalResearchPower, `${view.workforce.totalResearchPower} RP`, 146);
      this.workspaceMetric(root, left + 244, centerY, GAME_TEXT.workspace.hiringStatus, `${view.workforce.researchers.length} / ${view.workforce.hiringCapacity}`, 146);
      root.add(new WorkspaceActionButton(this, left + width - 104, centerY, {
        ...rerollAction,
        width: 190,
        height: 42,
        tone: 'ghost',
        onClick: () => this.runtime.dispatch({ type: 'workforce/reroll' }),
      }));
      return;
    }
    const activeFacility = view.facilities.find((facility) => facility.id === this.activeFacilityId);
    this.workspaceMetric(root, left + 60, centerY, GAME_TEXT.workspace.currentFacility, activeFacility?.label ?? GAME_TEXT.common.none, 110);
    this.workspaceMetric(root, left + 190, centerY, GAME_TEXT.workspace.ownedEquipment, `${view.inventory.length}개`, 110);
    this.workspaceMetric(root, left + 320, centerY, GAME_TEXT.workspace.selectedObject, this.selectedObjectLabel, 110);
    view.facilities.slice(0, 4).forEach((facility, index) => root.add(new WorkspaceActionButton(this, left + width - 350 + index * 86, centerY, { label: facility.label, width: 80, height: 34, tone: facility.id === this.activeFacilityId ? 'primary' : 'ghost', onClick: () => this.selectFacility(facility.id) })));
  }

  private selectFinanceWorkspaceTab(tab: Extract<ManagementTab, 'overview' | 'campaign' | 'contracts' | 'loans'>): void {
    this.tab = tab;
    this.managementScroll = 0;
    const tutorialCommand = getPromotionTutorialCommandForTabEntry(tab, this.runtime.getDisplayModel().promotionTutorial);
    if (tutorialCommand !== null) {
      this.runtime.dispatchPromotionTutorial(tutorialCommand);
      return;
    }
    const financeTutorialCommand = getFinanceTabTutorialCommandForTabEntry(
      tab,
      this.runtime.getDisplayModel().financeTabTutorials,
    );
    if (financeTutorialCommand !== null) {
      this.runtime.dispatchFinanceTabTutorial(financeTutorialCommand);
      return;
    }
    this.render();
  }

  private overview(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel, y: number): void {
    const activeResearch = view.research.progress?.researchLabel ?? GAME_TEXT.workspace.noActiveResearch;
    const activeCampaign = view.campaign.templates.find((item) => item.id === view.campaign.active?.campaignId)?.label ?? GAME_TEXT.workspace.noActivePromotion;
    const activeContract = view.contracts.templates.find((item) => item.id === view.contracts.active?.contractId)?.label ?? GAME_TEXT.workspace.noActiveContract;
    const finance = createFinanceHistoryPresentation(view.financeHistory);
    const layout = getCompactWorkspaceContentLayout(this.getActiveWorkspaceLayout().workspace.width);
    const chart = layout.overviewChart;
    const status = layout.overviewStatus;
    if (this.workspaceItemIntersectsViewport(y, 226)) {
      this.workspaceCard(root, chart.left, y, chart.width, 226);
      this.workspaceCard(root, status.left, y, status.width, 226);
      this.workspaceText(root, chart.left + 20, y + 16, GAME_TEXT.workspace.dailyFinanceChange, 14, UI_THEME.text.strong, chart.width - 40, 22, true);
      this.workspaceText(root, chart.left + 20, y + 39, GAME_TEXT.workspace.financeLegend, 10, UI_THEME.text.muted, chart.width - 40, 18);
      this.renderFinanceHistoryChart(root, finance, chart.left + 20, y + 66, chart.width - 40, 124);
      this.workspaceText(root, status.left + 20, y + 16, GAME_TEXT.workspace.financeStatus, 13, UI_THEME.text.primary, status.width - 40, 22, true);
      this.workspaceText(root, status.left + 20, y + 46, GAME_TEXT.workspace.financeSummary(view.cash.toLocaleString(), finance.averageAbsoluteDailyChange.toLocaleString(undefined, { maximumFractionDigits: 1 }), finance.largestAbsoluteDailyChange.toLocaleString(), view.economy.nextMonthlyUpkeep.amount.total.toLocaleString(), view.economy.nextMonthlyUpkeep.amount.facilityRent.toLocaleString(), view.economy.nextMonthlyUpkeep.amount.serverElectricity.toLocaleString(), view.economy.nextMonthlyUpkeep.amount.researcherSalaries.toLocaleString()), 10, UI_THEME.text.body, status.width - 40, 108);
      this.workspaceText(root, status.left + 20, y + 166, GAME_TEXT.workspace.operatingSummary(Math.floor(view.customers.customerCount).toLocaleString(), view.customers.revenuePerDay.toFixed(1), activeResearch, activeCampaign, activeContract, view.economy.activeLoans.length), 9, UI_THEME.text.muted, status.width - 40, 50);
    }
    const riskTop = y + 246;
    if (this.workspaceItemIntersectsViewport(riskTop, 124)) {
      this.workspaceCard(root, layout.contentLeft, riskTop, layout.contentWidth, 124, view.loanMaturityRisks.length > 0 || view.cash < view.economy.nextMonthlyUpkeep.amount.total ? 'warning' : 'normal');
      this.workspaceText(root, layout.contentLeft + 20, riskTop + 18, GAME_TEXT.workspace.financeRiskAlert, 13, view.loanMaturityRisks.length > 0 ? UI_THEME.text.danger : UI_THEME.text.primary, layout.contentWidth - 40, 22, true);
      const risks = view.loanMaturityRisks.map((risk) => GAME_TEXT.workspace.loanMaturityShortfall(`${risk.date.year}.${risk.date.month}.${risk.date.day}`, risk.shortfall.toLocaleString())).join('\n');
      const upkeepRisk = view.cash < view.economy.nextMonthlyUpkeep.amount.total ? GAME_TEXT.workspace.upkeepShortfall((view.economy.nextMonthlyUpkeep.amount.total - view.cash).toLocaleString()) : GAME_TEXT.workspace.upkeepPayable;
      this.workspaceText(root, layout.contentLeft + 20, riskTop + 50, risks === '' ? upkeepRisk : `${upkeepRisk}\n${risks}`, 12, risks === '' ? UI_THEME.text.body : UI_THEME.text.danger, layout.contentWidth - 40, 62);
    }
    this.workspaceText(root, layout.contentLeft, y + 390, GAME_TEXT.workspace.dailyCashFlow, 14, UI_THEME.text.strong, 500, 24, true);
    finance.rows.forEach((row, index) => {
      const top = y + 420 + index * 54;
      if (!this.workspaceItemIntersectsViewport(top, 42)) return;
      const left = layout.contentLeft;
      this.workspaceCard(root, left, top, layout.contentWidth, 42);
      this.workspaceText(root, left + 18, top + 12, row.dateLabel, 11, UI_THEME.text.strong, 120, 18, true);
      this.workspaceText(root, left + 166, top + 12, GAME_TEXT.workspace.income(row.incomeLabel), 9, UI_THEME.text.primary, 120, 18, true);
      this.workspaceText(root, left + 298, top + 12, GAME_TEXT.workspace.expense(row.expenseLabel), 9, UI_THEME.text.danger, 120, 18, true);
      this.workspaceText(root, left + 430, top + 12, GAME_TEXT.workspace.netChange(row.netChangeLabel), 9, row.netChangeLabel.startsWith('-') ? UI_THEME.text.danger : UI_THEME.text.primary, 130, 18, true);
      this.workspaceText(root, left + 574, top + 12, GAME_TEXT.workspace.closingBalance(row.closingBalanceLabel), 9, UI_THEME.text.strong, 160, 18, true);
    });
  }

  private renderFinanceHistoryChart(root: Phaser.GameObjects.Container, finance: FinanceHistoryPresentation, left: number, top: number, width: number, height: number): void {
    if (!this.workspaceItemIntersectsViewport(top, height)) return;
    const chart = finance.chart;
    const graphics = this.add.graphics();
    graphics.fillStyle(UI_THEME.color.surface200, 0.72).fillRoundedRect(left, top, width, height, 9);
    graphics.lineStyle(1, UI_THEME.color.line, 0.28);
    for (let row = 1; row < 4; row += 1) graphics.lineBetween(left + 10, top + height * row / 4, left + width - 10, top + height * row / 4);
    const plotLeft = left + 14;
    const plotRight = left + width - 14;
    const plotTop = top + 10;
    const plotBottom = top + height - 24;
    const plotHeight = plotBottom - plotTop;
    const zeroY = plotTop + plotHeight / 2;
    graphics.lineStyle(1, UI_THEME.color.line, 0.45).lineBetween(plotLeft, zeroY, plotRight, zeroY);
    const barWidth = Math.max(4, Math.min(18, width / Math.max(1, chart.points.length) * 0.42));
    for (const point of chart.points) {
      const x = plotLeft + (plotRight - plotLeft) * point.xRatio;
      const barHeight = Math.abs(point.changeRatio) * (plotHeight / 2 - 4);
      graphics.fillStyle(point.changeRatio < 0 ? UI_THEME.color.danger : UI_THEME.color.success, 0.24);
      graphics.fillRect(x - barWidth / 2, point.changeRatio >= 0 ? zeroY - barHeight : zeroY, barWidth, barHeight);
    }
    if (chart.points.length > 0) {
      graphics.lineStyle(2.2, UI_THEME.color.primary600, 0.96);
      for (let index = 1; index < chart.points.length; index += 1) {
        const previous = chart.points[index - 1]!;
        const current = chart.points[index]!;
        graphics.lineBetween(
          plotLeft + (plotRight - plotLeft) * previous.xRatio,
          plotBottom - plotHeight * previous.valueRatio,
          plotLeft + (plotRight - plotLeft) * current.xRatio,
          plotBottom - plotHeight * current.valueRatio,
        );
      }
      for (const point of chart.points) {
        const x = plotLeft + (plotRight - plotLeft) * point.xRatio;
        const pointY = plotBottom - plotHeight * point.valueRatio;
        graphics.fillStyle(UI_THEME.color.primary600, 1).fillCircle(x, pointY, 3.2);
      }
    }
    root.add(graphics);
    const labelIndexes = [...new Set([0, Math.floor((chart.points.length - 1) / 2), chart.points.length - 1])].filter((index) => index >= 0);
    for (const index of labelIndexes) {
      const point = chart.points[index];
      if (point === undefined) continue;
      const x = plotLeft + (plotRight - plotLeft) * point.xRatio;
      root.add(this.add.text(x, top + height - 17, point.dateLabel, { fontFamily: 'system-ui, sans-serif', fontSize: '9px', color: UI_THEME.text.muted }).setOrigin(0.5, 0));
    }
    root.add(this.add.text(left + width - 10, top + 7, `${chart.maximumValue.toLocaleString()} C`, { fontFamily: 'system-ui, sans-serif', fontSize: '9px', color: UI_THEME.text.primary }).setOrigin(1, 0));
    root.add(this.add.text(left + width - 10, top + height - 39, `${chart.minimumValue.toLocaleString()} C`, { fontFamily: 'system-ui, sans-serif', fontSize: '9px', color: UI_THEME.text.muted }).setOrigin(1, 0));
  }

  private facility(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel, y: number, workspaceWidth: number): void {
    const releasable = view.facilities.filter((facility) => facility.releasable);
    const grid = getSystemWorkspaceContentGrid(workspaceWidth, 3);
    const previewPackages = this.uiAssetPreviewPackages();
    const assetResolution = this.runtimeAssetResolution();
    const layout = createFacilityWorkspaceLayout({
      facilityTemplateCount: view.facilityTemplates.length,
      releasableFacilityCount: releasable.length,
      hasSelectedItem: this.selectedItem !== null,
      purchasableItemCount: view.purchasableItems.length,
    });
    this.workspaceText(root, 56, y + layout.facilityTitle, GAME_TEXT.workspace.facilityPortfolio, 14, UI_THEME.text.strong, 500, 24, true);
    view.facilityTemplates.forEach((template, index) => {
      const column = grid.columns[index % 3]!;
      const left = column.left;
      const top = y + layout.facilityCardsTop + Math.floor(index / 3) * 92;
      if (!this.workspaceItemIntersectsViewport(top, 76)) return;
      this.workspaceCard(root, left, top, column.width, 76);
      const preview = createFacilityCardPreview(previewPackages, template.id, assetResolution, { x: left + 8, y: top + 8, width: 76, height: 60 });
      this.workspaceAssetPreview(root, preview, { x: left + 8, y: top + 8, width: 76, height: 60 });
      const textLeft = preview === null ? left + 16 : left + 96;
      const leaseLines = createFacilityLeaseLines(template.monthlyRent, template.contractCost);
      this.workspaceText(root, textLeft, top + 9, template.label, 12, UI_THEME.text.strong, preview === null ? 184 : 134, 20, true);
      this.workspaceText(root, textLeft, top + 31, leaseLines.join('\n'), 9, UI_THEME.text.muted, preview === null ? 210 : 134, 36);
      const action = getFacilityTemplateAction(template.id, view.facilities, this.activeFacilityId);
      this.workspaceButton(root, left + column.width - 74, top + 38, action.label, () => {
        if (action.kind === 'contract') {
          const facilityId = `${template.id}-${this.nextGeneratedId++}`;
          contractFacilityAndSelect(
            this.runtime,
            template.id,
            facilityId,
            (id) => this.selectFacility(id),
            () => {
              this.workspaceOpen = false;
              this.render();
            },
          );
        }
        else this.selectFacility(action.facilityId);
      }, 'ghost', 116, 30, action.enabled);
    });
    if (layout.operatingTitle !== null && layout.operatingCardsTop !== null) {
      this.workspaceText(root, 56, y + layout.operatingTitle, GAME_TEXT.workspace.operatingFacilities, 14, UI_THEME.text.strong, 500, 24, true);
      releasable.forEach((facility, index) => {
        const column = grid.columns[index % 3]!;
        const left = column.left;
        const top = y + layout.operatingCardsTop! + Math.floor(index / 3) * 76;
        if (!this.workspaceItemIntersectsViewport(top, 60)) return;
        this.workspaceCard(root, left, top, column.width, 60);
        const preview = createFacilityCardPreview(previewPackages, facility.definitionId, assetResolution, { x: left + 7, y: top + 7, width: 46, height: 46 });
        this.workspaceAssetPreview(root, preview, { x: left + 7, y: top + 7, width: 46, height: 46 });
        this.workspaceText(root, preview === null ? left + 16 : left + 66, top + 20, facility.label, 12, UI_THEME.text.strong, preview === null ? 130 : 116, 20, true);
        this.workspaceButton(root, left + column.width - 140, top + 30, GAME_TEXT.common.view, () => this.selectFacility(facility.id), 'ghost', 80, 28);
        this.workspaceButton(root, left + column.width - 50, top + 30, GAME_TEXT.workspace.release, () => this.runtime.dispatch({ type: 'facility/release', facilityId: facility.id }), 'danger', 80, 28);
      });
    }
    if (this.selectedItem !== null && layout.selectedCardTop !== null) {
      const selectedTop = y + layout.selectedCardTop;
      if (this.workspaceItemIntersectsViewport(selectedTop, 58)) {
        this.workspaceCard(root, 56, selectedTop, grid.contentWidth, 58, 'selected');
        const selectedEquipment = view.facilities.flatMap((facility) => facility.placedItems).find((item) => item.itemId === this.selectedItem?.itemId);
        const managementActions = selectedEquipment === undefined
          ? null
          : createEquipmentManagementActions(selectedEquipment);
        const preview = selectedEquipment === undefined ? null : createEquipmentCardPreview(
          previewPackages,
          selectedEquipment.visualKey,
          assetResolution,
          { x: 64, y: selectedTop + 7, width: 46, height: 44 },
          selectedEquipment.workforceEffect?.type === 'research-seat' ? 'research-seat-empty' : 'auto',
        );
        this.workspaceAssetPreview(root, preview, { x: 64, y: selectedTop + 7, width: 46, height: 44 });
        const statusSuffix = managementActions?.statusLabel === null || managementActions?.statusLabel === undefined
          ? ''
          : ` · ${managementActions.statusLabel}`;
        this.workspaceText(root, preview === null ? 74 : 122, selectedTop + 19, GAME_TEXT.workspace.selectedEquipment(this.selectedItem.label, statusSuffix), 12, UI_THEME.text.strong, grid.contentWidth - 250, 20, true);
        if (managementActions?.showMove === true) {
          this.workspaceButton(root, 56 + grid.contentWidth - 136, selectedTop + 29, GAME_TEXT.common.move, () => this.selectMove(this.selectedItem!.itemId), 'primary', 86, 30);
        }
        if (managementActions?.showSell === true) {
          this.workspaceButton(root, 56 + grid.contentWidth - 44, selectedTop + 29, GAME_TEXT.workspace.sell, () => this.runtime.dispatch({ type: 'facility/sell-placed-item', itemId: this.selectedItem!.itemId }), 'danger', 86, 30);
        }
      }
    }
    this.workspaceText(root, 56, y + layout.purchaseTitle, GAME_TEXT.workspace.equipmentPurchase, 14, UI_THEME.text.strong, 500, 24, true);
    view.purchasableItems.forEach((item, index) => {
      const column = grid.columns[index % 3]!;
      const left = column.left;
      const top = y + layout.purchaseCardsTop + Math.floor(index / 3) * 82;
      if (!this.workspaceItemIntersectsViewport(top, 66)) return;
      this.workspaceCard(root, left, top, column.width, 66);
      const preview = createEquipmentCardPreview(
        previewPackages,
        item.definitionId,
        assetResolution,
        { x: left + 7, y: top + 7, width: 54, height: 52 },
        item.workforceEffect?.type === 'research-seat' ? 'research-seat-empty' : 'auto',
      );
      this.workspaceAssetPreview(root, preview, { x: left + 7, y: top + 7, width: 54, height: 52 });
      const textLeft = preview === null ? left + 16 : left + 72;
      this.workspaceText(root, textLeft, top + 13, item.label, 12, UI_THEME.text.strong, preview === null ? 180 : 156, 20, true);
      this.workspaceText(root, textLeft, top + 38, `${item.cost.toLocaleString()} C · ${this.inventoryKindLabel(item.kind)}`, 10, UI_THEME.text.muted, preview === null ? 190 : 156, 18);
      this.workspaceButton(root, left + column.width - 62, top + 33, GAME_TEXT.common.purchase, () => {
        const itemId = `${item.definitionId}-${this.nextGeneratedId++}`;
        if (item.kind === 'server') this.runtime.dispatch({ type: 'facility/purchase-item', definitionId: item.definitionId, itemId });
        else {
          const tutorial = this.runtime.getDisplayModel();
          if (tutorial.tutorial.status === 'active'
            && tutorial.tutorial.step === 'start-research-seat-placement'
            && item.definitionId === tutorial.tutorialDefinition.researchSeatDefinitionId) {
            if (!this.runtime.dispatch({ type: 'tutorial/start-research-seat-placement' }).accepted) return;
          }
          this.selectPurchasePlacement(item.definitionId, itemId);
        }
      }, 'ghost', 104, 30, true, `facility:purchase:${item.definitionId}`);
    });
  }

  private renderServerRackManagementPopup(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel): void {
    const rackItemId = this.serverRackPopupItemId;
    if (rackItemId === null) return;
    const rackEquipment = view.facilities
      .flatMap((facility) => facility.placedItems)
      .find((item) => item.itemId === rackItemId && item.kind === 'server-rack');
    const presentation = createServerRackManagementPresentation({
      rackItemId,
      racks: view.server.racks,
      installed: view.server.installed,
      inventory: view.inventory,
      serverTemplates: view.server.serverTemplates,
    });
    if (rackEquipment === undefined || presentation === null) {
      this.closeServerRackPopup(false);
      return;
    }

    const centerX = GAME_WIDTH / 2;
    const panelTop = 55;
    const panelWidth = 800;
    const panelHeight = 610;
    const panelLeft = centerX - panelWidth / 2;
    const contentLeft = panelLeft + 30;
    const contentWidth = panelWidth - 60;
    const close = (): void => this.closeServerRackPopup(true);
    const switchTab = (tab: 'installed' | 'owned' | 'purchase'): void => {
      this.serverRackPopupTab = tab;
      this.serverRackPopupPage = 0;
      this.movingServerItemId = null;
      this.render();
    };

    const backdrop = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x07111c, 0.56).setInteractive();
    backdrop.on('pointerup', close);
    root.add(backdrop);
    root.add(new OverlaySurface(this, centerX, panelTop + panelHeight / 2, panelWidth, panelHeight, 'workspace'));
    root.add(this.add.text(contentLeft, panelTop + 23, GAME_TEXT.workspace.serverInstallationTitle, {
      fontFamily: 'system-ui, sans-serif', fontSize: '20px', color: UI_THEME.text.strong, fontStyle: 'bold',
    }));
    root.add(this.add.text(contentLeft, panelTop + 55, `${rackEquipment.label} · ${GAME_TEXT.workspace.serverRackCapacity(presentation.rack.usedU, presentation.rack.totalU)}`, {
      fontFamily: 'system-ui, sans-serif', fontSize: '12px', color: UI_THEME.text.muted,
    }));
    root.add(new WorkspaceActionButton(this, panelLeft + panelWidth - 28, panelTop + 28, {
      label: '×', width: 36, height: 36, tone: 'ghost', onClick: close,
    }));
    let rackActionX = panelLeft + panelWidth - 68;
    if (rackEquipment.canSell) {
      root.add(new WorkspaceActionButton(this, rackActionX, panelTop + 72, {
        label: GAME_TEXT.workspace.sell, width: 72, height: 28, tone: 'danger',
        onClick: () => {
          const result = this.runtime.dispatch({ type: 'facility/sell-placed-item', itemId: rackItemId });
          if (result.accepted) close();
        },
      }));
      rackActionX -= 80;
    }
    if (rackEquipment.canMove) {
      root.add(new WorkspaceActionButton(this, rackActionX, panelTop + 72, {
        label: GAME_TEXT.common.move, width: 72, height: 28, tone: 'ghost',
        onClick: () => {
          this.closeServerRackPopup(false);
          this.selectMove(rackItemId);
        },
      }));
    }

    const tabs = [
      { id: 'installed' as const, label: GAME_TEXT.workspace.serverPopupInstalledTab },
      { id: 'owned' as const, label: GAME_TEXT.workspace.serverPopupOwnedTab },
      { id: 'purchase' as const, label: GAME_TEXT.workspace.serverPopupPurchaseTab },
    ];
    tabs.forEach((tab, index) => root.add(new WorkspaceActionButton(this, contentLeft + 68 + index * 144, panelTop + 112, {
      label: tab.label,
      width: 128,
      height: 34,
      tone: this.serverRackPopupTab === tab.id ? 'primary' : 'ghost',
      onClick: () => switchTab(tab.id),
    })));

    const templateById = Object.fromEntries(view.server.serverTemplates.map((template) => [template.definitionId, template]));
    const pageSize = 5;
    const moveDestinations = this.movingServerItemId === null
      ? []
      : presentation.moveDestinationsByServerItemId[this.movingServerItemId] ?? [];
    const itemCount = this.serverRackPopupTab === 'installed'
      ? presentation.installedServers.length
      : this.serverRackPopupTab === 'owned'
        ? presentation.ownedServers.length
        : this.serverRackPopupTab === 'purchase'
          ? presentation.purchaseOptions.length
          : moveDestinations.length;
    const maximumPage = Math.max(0, Math.ceil(itemCount / pageSize) - 1);
    this.serverRackPopupPage = Math.min(this.serverRackPopupPage, maximumPage);
    const pageStart = this.serverRackPopupPage * pageSize;
    const cardTop = panelTop + 154;

    if (this.serverRackPopupTab === 'move') {
      root.add(this.add.text(contentLeft, cardTop, GAME_TEXT.workspace.serverPopupMoveTitle, {
        fontFamily: 'system-ui, sans-serif', fontSize: '13px', color: UI_THEME.text.strong, fontStyle: 'bold',
      }));
      const destinations = moveDestinations.slice(pageStart, pageStart + pageSize);
      if (destinations.length === 0) root.add(this.add.text(contentLeft + 4, cardTop + 44, GAME_TEXT.workspace.noServerMoveDestinations, {
        fontFamily: 'system-ui, sans-serif', fontSize: '12px', color: UI_THEME.text.muted,
      }));
      destinations.forEach((destination, index) => {
        const top = cardTop + 32 + index * 70;
        this.renderServerPopupCard(root, contentLeft, top, contentWidth);
        const destinationEquipment = view.facilities.flatMap((facility) => facility.placedItems).find((item) => item.itemId === destination.itemId);
        const destinationFacility = view.facilities.find((facility) => facility.id === destination.facilityId);
        root.add(this.add.text(contentLeft + 18, top + 11, destinationEquipment?.label ?? GAME_TEXT.workspace.serverRackFallback, {
          fontFamily: 'system-ui, sans-serif', fontSize: '12px', color: UI_THEME.text.strong, fontStyle: 'bold',
        }));
        root.add(this.add.text(contentLeft + 18, top + 35, `${destinationFacility?.label ?? GAME_TEXT.workspace.facilityFallback} · ${GAME_TEXT.workspace.serverRackCapacity(destination.usedU, destination.totalU)}`, {
          fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: UI_THEME.text.muted,
        }));
        root.add(new WorkspaceActionButton(this, contentLeft + contentWidth - 55, top + 30, {
          label: destination.enabled ? GAME_TEXT.common.select : GAME_TEXT.workspace.insufficientRackCapacity,
          width: 100,
          height: 32,
          tone: destination.enabled ? 'primary' : 'ghost',
          enabled: destination.enabled,
          onClick: () => {
            if (this.movingServerItemId === null) return;
            const result = this.runtime.dispatch({ type: 'server/move', serverItemId: this.movingServerItemId, rackItemId: destination.itemId });
            if (result.accepted) {
              this.serverRackPopupTab = 'installed';
              this.serverRackPopupPage = 0;
              this.movingServerItemId = null;
              this.render();
            }
          },
        }));
      });
    } else if (this.serverRackPopupTab === 'installed') {
      const servers = presentation.installedServers.slice(pageStart, pageStart + pageSize);
      if (servers.length === 0) root.add(this.add.text(contentLeft + 4, cardTop + 34, GAME_TEXT.workspace.noInstalledServersInRack, {
        fontFamily: 'system-ui, sans-serif', fontSize: '12px', color: UI_THEME.text.muted,
      }));
      servers.forEach((server, index) => {
        const top = cardTop + index * 70;
        const template = templateById[server.definitionId];
        this.renderServerPopupCard(root, contentLeft, top, contentWidth);
        this.renderServerPopupCardCopy(root, contentLeft, top, template?.label ?? GAME_TEXT.workspace.installedServerFallback, template);
        const sellX = contentLeft + contentWidth - 43;
        const moveX = sellX - 80;
        const removeX = moveX - 80;
        root.add(new WorkspaceActionButton(this, removeX, top + 30, {
          label: GAME_TEXT.common.remove, width: 72, height: 30, tone: 'ghost',
          onClick: () => this.runtime.dispatch({ type: 'server/remove', serverItemId: server.serverItemId }),
        }));
        root.add(new WorkspaceActionButton(this, moveX, top + 30, {
          label: GAME_TEXT.common.move, width: 72, height: 30, tone: 'ghost',
          onClick: () => {
            this.movingServerItemId = server.serverItemId;
            this.serverRackPopupTab = 'move';
            this.serverRackPopupPage = 0;
            this.render();
          },
        }));
        root.add(new WorkspaceActionButton(this, sellX, top + 30, {
          label: GAME_TEXT.workspace.sell, width: 72, height: 30, tone: 'danger',
          onClick: () => this.runtime.dispatch({ type: 'server/sell', serverItemId: server.serverItemId }),
        }));
      });
    } else if (this.serverRackPopupTab === 'owned') {
      const servers = presentation.ownedServers.slice(pageStart, pageStart + pageSize);
      if (servers.length === 0) root.add(this.add.text(contentLeft + 4, cardTop + 34, GAME_TEXT.workspace.noOwnedServers, {
        fontFamily: 'system-ui, sans-serif', fontSize: '12px', color: UI_THEME.text.muted,
      }));
      servers.forEach((server, index) => {
        const top = cardTop + index * 70;
        const template = templateById[server.definitionId];
        const canInstall = template !== undefined && template.requiredU <= presentation.rack.remainingU;
        this.renderServerPopupCard(root, contentLeft, top, contentWidth);
        this.renderServerPopupCardCopy(root, contentLeft, top, server.label, template);
        const installX = contentLeft + contentWidth - 43;
        const sellX = installX - 88;
        if (server.definitionId === view.tutorialDefinition.serverDefinitionId) this.registerTutorialTarget(`server:install:${server.definitionId}`, root, {
          x: installX - 38, y: top + 14, width: 76, height: 32,
        });
        root.add(new WorkspaceActionButton(this, sellX, top + 30, {
          label: GAME_TEXT.workspace.sell, width: 76, height: 30, tone: 'danger',
          onClick: () => this.runtime.dispatch({ type: 'server/sell', serverItemId: server.id }),
        }));
        root.add(new WorkspaceActionButton(this, installX, top + 30, {
          label: canInstall ? GAME_TEXT.common.install : GAME_TEXT.workspace.insufficientRackCapacity,
          width: 76,
          height: 30,
          tone: canInstall ? 'primary' : 'ghost',
          enabled: canInstall,
          onClick: () => {
            const tutorialInstall = view.tutorial.status === 'active' && view.tutorial.step === 'install-server';
            const result = this.runtime.dispatch({ type: 'server/install', serverItemId: server.id, rackItemId });
            if (result.accepted && tutorialInstall) close();
          },
        }));
      });
    } else {
      presentation.purchaseOptions.slice(pageStart, pageStart + pageSize).forEach((server, index) => {
        const top = cardTop + index * 70;
        this.renderServerPopupCard(root, contentLeft, top, contentWidth);
        this.renderServerPopupCardCopy(root, contentLeft, top, server.label, server);
        const actionX = contentLeft + contentWidth - 48;
        if (server.definitionId === view.tutorialDefinition.serverDefinitionId) this.registerTutorialTarget(`server:purchase:${server.definitionId}`, root, {
          x: actionX - 43, y: top + 14, width: 86, height: 32,
        });
        root.add(new WorkspaceActionButton(this, actionX, top + 30, {
          label: `${server.cost.toLocaleString()} C`, width: 86, height: 32, tone: 'primary',
          enabled: view.cash >= server.cost,
          onClick: () => {
            const result = this.runtime.dispatch({ type: 'facility/purchase-item', definitionId: server.definitionId, itemId: `${server.definitionId}-${this.nextGeneratedId++}` });
            if (result.accepted) {
              this.serverRackPopupTab = 'owned';
              this.serverRackPopupPage = 0;
              this.render();
            }
          },
        }));
      });
    }

    if (maximumPage > 0) {
      const pageY = panelTop + panelHeight - 25;
      root.add(new WorkspaceActionButton(this, centerX - 88, pageY, {
        label: GAME_TEXT.common.previous, width: 92, height: 30, tone: 'ghost', enabled: this.serverRackPopupPage > 0,
        onClick: () => { this.serverRackPopupPage -= 1; this.render(); },
      }));
      root.add(this.add.text(centerX, pageY, `${this.serverRackPopupPage + 1} / ${maximumPage + 1}`, {
        fontFamily: 'system-ui, sans-serif', fontSize: '11px', color: UI_THEME.text.muted,
      }).setOrigin(0.5));
      root.add(new WorkspaceActionButton(this, centerX + 88, pageY, {
        label: GAME_TEXT.common.next, width: 92, height: 30, tone: 'ghost', enabled: this.serverRackPopupPage < maximumPage,
        onClick: () => { this.serverRackPopupPage += 1; this.render(); },
      }));
    }
  }

  private renderServerPopupCard(root: Phaser.GameObjects.Container, left: number, top: number, width: number): void {
    const card = this.add.graphics();
    card.fillStyle(UI_THEME.color.surface100, 0.98).fillRoundedRect(left, top, width, 60, 10);
    card.lineStyle(1, UI_THEME.color.surface300, 1).strokeRoundedRect(left, top, width, 60, 10);
    root.add(card);
  }

  private renderServerPopupCardCopy(
    root: Phaser.GameObjects.Container,
    left: number,
    top: number,
    label: string,
    template: { readonly requiredU: number; readonly capacityPerDay: number; readonly monthlyElectricity: number } | undefined,
  ): void {
    root.add(this.add.text(left + 18, top + 9, label, {
      fontFamily: 'system-ui, sans-serif', fontSize: '12px', color: UI_THEME.text.strong, fontStyle: 'bold',
    }));
    if (template !== undefined) root.add(this.add.text(left + 18, top + 34, `${template.requiredU}U · +${template.capacityPerDay.toLocaleString()}/일 · 전력 ${template.monthlyElectricity.toLocaleString()} C/월`, {
      fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: UI_THEME.text.muted,
    }));
  }

  private closeServerRackPopup(render: boolean): void {
    this.serverRackPopupItemId = null;
    this.serverRackPopupTab = 'installed';
    this.serverRackPopupPage = 0;
    this.movingServerItemId = null;
    if (render) this.render();
  }

  private renderResearcherSeatAssignmentPopup(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel): void {
    const seatItemId = this.researcherSeatPopupItemId;
    if (seatItemId === null) return;
    const seat = view.facilities
      .flatMap((facility) => facility.placedItems)
      .find((item) => item.itemId === seatItemId && item.workforceEffect?.type === 'research-seat');
    if (seat === undefined) {
      this.researcherSeatPopupItemId = null;
      this.researcherSeatPopupPage = 0;
      return;
    }

    const presentation = createResearcherSeatAssignmentPresentation(seatItemId, view.workforce.researchers);
    const centerX = GAME_WIDTH / 2;
    const panelTop = 70;
    const panelWidth = 680;
    const panelHeight = 580;
    const panelLeft = centerX - panelWidth / 2;
    const contentLeft = panelLeft + 30;
    const contentWidth = panelWidth - 60;
    const close = (): void => {
      this.researcherSeatPopupItemId = null;
      this.researcherSeatPopupPage = 0;
      this.render();
    };

    const backdrop = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x07111c, 0.56)
      .setInteractive();
    backdrop.on('pointerup', close);
    root.add(backdrop);
    root.add(new OverlaySurface(this, centerX, panelTop + panelHeight / 2, panelWidth, panelHeight, 'workspace'));
    root.add(this.add.text(contentLeft, panelTop + 25, GAME_TEXT.workspace.researcherSeatAssignmentTitle, {
      fontFamily: 'system-ui, sans-serif', fontSize: '20px', color: UI_THEME.text.strong, fontStyle: 'bold',
    }));
    root.add(this.add.text(contentLeft, panelTop + 57, seat.label, {
      fontFamily: 'system-ui, sans-serif', fontSize: '12px', color: UI_THEME.text.muted,
    }));
    root.add(new WorkspaceActionButton(this, panelLeft + panelWidth - 28, panelTop + 28, {
      label: '×', width: 36, height: 36, tone: 'ghost', onClick: close,
    }));

    root.add(this.add.text(contentLeft, panelTop + 91, GAME_TEXT.workspace.currentSeatOccupant, {
      fontFamily: 'system-ui, sans-serif', fontSize: '13px', color: UI_THEME.text.strong, fontStyle: 'bold',
    }));
    const occupantTop = panelTop + 116;
    const occupantCard = this.add.graphics();
    occupantCard.fillStyle(UI_THEME.color.surface100, 0.98).fillRoundedRect(contentLeft, occupantTop, contentWidth, 78, 12);
    occupantCard.lineStyle(1, UI_THEME.color.surface300, 1).strokeRoundedRect(contentLeft, occupantTop, contentWidth, 78, 12);
    root.add(occupantCard);
    if (presentation.occupant === null) {
      root.add(this.add.text(contentLeft + 18, occupantTop + 28, GAME_TEXT.workspace.noSeatOccupant, {
        fontFamily: 'system-ui, sans-serif', fontSize: '12px', color: UI_THEME.text.muted,
      }));
    } else {
      const occupant = presentation.occupant;
      const previewBounds = { x: contentLeft + 9, y: occupantTop + 8, width: 62, height: 62 } as const;
      const preview = createCharacterCardPreview(
        this.uiAssetPreviewPackages(),
        this.runtimeAssetResolution(),
        'researcher-assigned',
        occupant.appearanceProfileId ?? occupant.id,
        previewBounds,
      );
      this.workspaceAssetPreview(root, preview, previewBounds);
      root.add(this.add.text(contentLeft + 84, occupantTop + 14, occupant.displayName ?? GAME_TEXT.workspace.researcher('—'), {
        fontFamily: 'system-ui, sans-serif', fontSize: '13px', color: UI_THEME.text.strong, fontStyle: 'bold',
      }));
      root.add(this.add.text(contentLeft + 84, occupantTop + 40, GAME_TEXT.workspace.researcherDetails(
        occupant.rank,
        occupant.researchPower,
        occupant.monthlySalary.toLocaleString(),
        true,
      ), {
        fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: UI_THEME.text.muted,
      }));
      root.add(new WorkspaceActionButton(this, contentLeft + contentWidth - 55, occupantTop + 39, {
        label: GAME_TEXT.workspace.unassignSeat,
        width: 94,
        height: 32,
        tone: 'danger',
        onClick: () => {
          const result = this.runtime.dispatch({ type: 'workforce/unassign-seat', researcherId: occupant.id });
          if (result.accepted) close();
        },
      }));
    }

    root.add(this.add.text(contentLeft, panelTop + 218, GAME_TEXT.workspace.unassignedResearchers, {
      fontFamily: 'system-ui, sans-serif', fontSize: '13px', color: UI_THEME.text.strong, fontStyle: 'bold',
    }));
    const pageSize = 4;
    const maximumPage = Math.max(0, Math.ceil(presentation.candidates.length / pageSize) - 1);
    this.researcherSeatPopupPage = Math.min(this.researcherSeatPopupPage, maximumPage);
    const pageCandidates = presentation.candidates.slice(
      this.researcherSeatPopupPage * pageSize,
      (this.researcherSeatPopupPage + 1) * pageSize,
    );
    if (pageCandidates.length === 0) {
      root.add(this.add.text(contentLeft + 4, panelTop + 258, GAME_TEXT.workspace.noUnassignedResearchers, {
        fontFamily: 'system-ui, sans-serif', fontSize: '12px', color: UI_THEME.text.muted,
      }));
    }
    pageCandidates.forEach((researcher, index) => {
      const cardTop = panelTop + 250 + index * 66;
      const card = this.add.graphics();
      card.fillStyle(UI_THEME.color.surface100, 0.98).fillRoundedRect(contentLeft, cardTop, contentWidth, 58, 10);
      card.lineStyle(1, UI_THEME.color.surface300, 1).strokeRoundedRect(contentLeft, cardTop, contentWidth, 58, 10);
      root.add(card);
      const previewBounds = { x: contentLeft + 7, y: cardTop + 5, width: 48, height: 48 } as const;
      const preview = createCharacterCardPreview(
        this.uiAssetPreviewPackages(),
        this.runtimeAssetResolution(),
        'researcher-unassigned',
        researcher.appearanceProfileId ?? researcher.id,
        previewBounds,
      );
      this.workspaceAssetPreview(root, preview, previewBounds);
      root.add(this.add.text(contentLeft + 68, cardTop + 8, researcher.displayName ?? GAME_TEXT.workspace.researcher('—'), {
        fontFamily: 'system-ui, sans-serif', fontSize: '12px', color: UI_THEME.text.strong, fontStyle: 'bold',
      }));
      root.add(this.add.text(contentLeft + 68, cardTop + 31, GAME_TEXT.workspace.researcherDetails(
        researcher.rank,
        researcher.researchPower,
        researcher.monthlySalary.toLocaleString(),
        false,
      ).split('\n')[0]!, {
        fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: UI_THEME.text.muted,
      }));
      const actionX = contentLeft + contentWidth - 51;
      const actionLabel = presentation.occupant === null ? GAME_TEXT.workspace.assignSeat : GAME_TEXT.workspace.replaceSeat;
      if (researcher.rank === view.tutorialDefinition.researcherRank) {
        this.registerTutorialTarget('workforce:assign', root, {
          x: actionX - 43,
          y: cardTop + 13,
          width: 86,
          height: 32,
        });
      }
      root.add(new WorkspaceActionButton(this, actionX, cardTop + 29, {
        label: actionLabel,
        width: 86,
        height: 32,
        tone: 'primary',
        onClick: () => {
          const result = this.runtime.dispatch({ type: 'workforce/assign-seat', researcherId: researcher.id, seatItemId });
          if (result.accepted) close();
        },
      }));
    });

    if (maximumPage > 0) {
      const pageY = panelTop + panelHeight - 28;
      root.add(new WorkspaceActionButton(this, centerX - 88, pageY, {
        label: GAME_TEXT.common.previous,
        width: 92,
        height: 30,
        tone: 'ghost',
        enabled: this.researcherSeatPopupPage > 0,
        onClick: () => { this.researcherSeatPopupPage -= 1; this.render(); },
      }));
      root.add(this.add.text(centerX, pageY, `${this.researcherSeatPopupPage + 1} / ${maximumPage + 1}`, {
        fontFamily: 'system-ui, sans-serif', fontSize: '11px', color: UI_THEME.text.muted,
      }).setOrigin(0.5));
      root.add(new WorkspaceActionButton(this, centerX + 88, pageY, {
        label: GAME_TEXT.common.next,
        width: 92,
        height: 30,
        tone: 'ghost',
        enabled: this.researcherSeatPopupPage < maximumPage,
        onClick: () => { this.researcherSeatPopupPage += 1; this.render(); },
      }));
    }
  }

  private staff(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel, y: number, workspaceWidth: number): void {
    const layout = createStaffWorkspaceLayout({
      candidateCount: view.workforce.candidates.length,
      researcherCount: view.workforce.researchers.length,
    });
    const candidateGrid = getSystemWorkspaceContentGrid(workspaceWidth, layout.candidateColumnCount, layout.candidateColumnGap);
    const researcherGrid = getSystemWorkspaceContentGrid(workspaceWidth, 1);
    const previewPackages = this.uiAssetPreviewPackages();
    const assetResolution = this.runtimeAssetResolution();
    this.workspaceText(root, 56, y, '모집 후보', 14, UI_THEME.text.strong, 500, 24, true);
    if (view.workforce.candidates.length === 0) this.workspaceText(root, 56, y + layout.candidateCardsTop + 12, '현재 모집 후보가 없습니다. 후보 다시 찾기를 이용하세요.', 12, UI_THEME.text.muted, 700, 24);
    view.workforce.candidates.forEach((candidate, index) => {
      const column = candidateGrid.columns[index % layout.candidateColumnCount]!;
      const left = column.left;
      const top = y + layout.candidateCardsTop + Math.floor(index / layout.candidateColumnCount) * layout.candidateRowPitch;
      if (!this.workspaceItemIntersectsViewport(top, layout.candidateCardHeight)) return;
      this.workspaceCard(root, left, top, column.width, layout.candidateCardHeight);
      const previewBounds = { x: left + 8, y: top + 10, width: 64, height: 68 } as const;
      const preview = createCharacterCardPreview(previewPackages, assetResolution, 'candidate', candidate.appearanceProfileId, previewBounds);
      this.workspaceAssetPreview(root, preview, previewBounds);
      const textLeft = preview === null ? left + 16 : left + 82;
      this.workspaceText(root, textLeft, top + 12, candidate.displayName, 12, UI_THEME.text.strong, column.width - (textLeft - left) - 104, 20, true);
      this.workspaceText(root, textLeft, top + 40, createRecruitmentCandidateStatLines(candidate).join('\n'), 10, UI_THEME.text.muted, column.width - (textLeft - left) - 12, 36);
      this.workspaceButton(root, left + column.width - 48, top + 25, '채용', () => this.runtime.dispatch({ type: 'workforce/hire', candidateId: candidate.id, researcherId: `researcher-${this.nextGeneratedId++}` }), 'primary', 78, 28, view.workforce.researchers.length < view.workforce.hiringCapacity, candidate.rank === view.tutorialDefinition.researcherRank ? 'workforce:hire' : undefined);
    });
    this.workspaceText(root, 56, y + layout.researcherTitle, '현재 연구원', 14, UI_THEME.text.strong, 500, 24, true);
    if (view.workforce.researchers.length === 0) this.workspaceText(root, 56, y + layout.researcherCardsTop + 12, '아직 고용한 연구원이 없습니다.', 12, UI_THEME.text.muted, 700, 24);
    sortResearchersForStaffWorkspace(view.workforce.researchers).forEach((researcher, index) => {
      const column = researcherGrid.columns[0]!;
      const left = column.left;
      const top = y + layout.researcherCardsTop + index * layout.researcherRowPitch;
      if (!this.workspaceItemIntersectsViewport(top, 82)) return;
      const selected = researcher.id === this.selectedResearcherId;
      this.workspaceCard(root, left, top, column.width, 82, selected ? 'selected' : 'normal');
      const preview = createCharacterCardPreview(previewPackages, assetResolution, researcher.assignment === null ? 'researcher-unassigned' : 'researcher-assigned', researcher.appearanceProfileId ?? researcher.id, { x: left + 8, y: top + 7, width: 70, height: 68 });
      this.workspaceAssetPreview(root, preview, { x: left + 8, y: top + 7, width: 70, height: 68 });
      const textLeft = preview === null ? left + 16 : left + 90;
      const actions = getStaffResearcherActionLayout(left, column.width);
      const firstActionLeft = researcher.assignment === null
        ? actions.dismiss.centerX - actions.dismiss.width / 2
        : actions.move.centerX - actions.move.width / 2;
      const researcherTextWidth = firstActionLeft - textLeft - 12;
      this.workspaceText(root, textLeft, top + 13, researcher.displayName ?? `연구원 ${String(index + 1).padStart(2, '0')}`, 12, UI_THEME.text.strong, researcherTextWidth, 20, true);
      this.workspaceText(root, textLeft, top + 38, GAME_TEXT.workspace.researcherDetails(researcher.rank, researcher.researchPower, researcher.monthlySalary.toLocaleString(), researcher.assignment !== null), 10, UI_THEME.text.muted, researcherTextWidth, 38);
      if (researcher.assignment !== null) {
        this.workspaceButton(root, actions.move.centerX, top + 41, GAME_TEXT.common.move, () => this.focusResearcherInOffice(researcher.id), 'ghost', actions.move.width, 30);
      }
      this.workspaceButton(root, actions.dismiss.centerX, top + 41, '해고', () => this.runtime.dispatch({ type: 'workforce/dismiss', researcherId: researcher.id }), 'danger', actions.dismiss.width, 30);
    });
  }

  private model(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel, y: number, workspaceWidth: number): void {
    const viewport = this.getActiveWorkspaceLayout().viewport;
    const bounds = { x: 56, y, width: workspaceWidth - 36, height: Math.max(260, viewport.bottom - y) };
    const layout = createModelGraphWorkspaceLayout(bounds);
    const rootOffsetX = root.x;
    const canvasClip = getModelGraphCanvasClip(layout.canvas, rootOffsetX);
    this.modelCanvasViewport = {
      x: canvasClip.left,
      y: canvasClip.top,
      width: canvasClip.right - canvasClip.left,
      height: canvasClip.bottom - canvasClip.top,
    };
    this.modelLibraryViewport = { ...layout.library, x: layout.library.x + rootOffsetX };
    this.modelPortHitTargets = [];

    const canvasSurface = this.add.graphics();
    canvasSurface.fillStyle(0x080b12, 1).fillRoundedRect(
      layout.canvas.x,
      layout.canvas.y,
      layout.canvas.width,
      layout.canvas.height,
      MODEL_GRAPH_CANVAS_RADIUS,
    );
    root.add(canvasSurface);

    const canvasTarget = this.add.rectangle(
      layout.canvas.x + layout.canvas.width / 2,
      layout.canvas.y + layout.canvas.height / 2,
      layout.canvas.width,
      layout.canvas.height,
      0x000000,
      0.001,
    ).setInteractive({ cursor: this.modelCanvasDrag === null ? 'grab' : 'grabbing' });
    canvasTarget.on('pointerdown', (pointer: Phaser.Input.Pointer, _x: number, _y: number, event: { stopPropagation(): void }) => this.beginModelCanvasPan(pointer, event));
    root.add(canvasTarget);

    const clippedCanvas = this.add.container(0, 0);
    root.add(clippedCanvas);
    this.clipContainerToViewport(clippedCanvas, canvasClip, canvasClip.radius);

    const grid = this.add.graphics();
    grid.lineStyle(1, 0x1a2230, 0.72);
    const gridOffsetX = this.modelPan.x % MODEL_GRAPH_GRID_SIZE;
    const gridOffsetY = this.modelPan.y % MODEL_GRAPH_GRID_SIZE;
    for (let gridX = layout.canvas.x - gridOffsetX; gridX <= layout.canvas.x + layout.canvas.width; gridX += MODEL_GRAPH_GRID_SIZE) {
      grid.lineBetween(gridX, layout.canvas.y, gridX, layout.canvas.y + layout.canvas.height);
    }
    for (let gridY = layout.canvas.y - gridOffsetY; gridY <= layout.canvas.y + layout.canvas.height; gridY += MODEL_GRAPH_GRID_SIZE) {
      grid.lineBetween(layout.canvas.x, gridY, layout.canvas.x + layout.canvas.width, gridY);
    }
    clippedCanvas.add(grid);

    const graph = this.add.container(0, 0);
    clippedCanvas.add(graph);

    const mainLayoutsBySlot = new Map<string, typeof layout.mainNodes[number]>(layout.mainNodes.map((node) => [node.slotId, node]));
    const mainScreenBySlot = new Map<string, { x: number; y: number }>(layout.mainNodes.map((node) => [node.slotId, modelGraphPointToScreen(node, this.modelPan, layout.canvas)]));
    const portScreenById = new Map<string, { x: number; y: number }>();
    const subBlockScreenByNodeId = new Map<string, { x: number; y: number }>(
      view.model.editing.subBlocks.map((node) => [
        node.nodeId,
        modelGraphPointToScreen(node.position, this.modelPan, layout.canvas),
      ]),
    );
    view.model.editing.ports.forEach((port) => {
      const mainLayout = mainLayoutsBySlot.get(port.mainSlotId as typeof layout.mainNodes[number]['slotId']);
      const worldPort = mainLayout?.ports.find((candidate) => candidate.side === port.side);
      if (worldPort === undefined) return;
      const screen = modelGraphPointToScreen(worldPort, this.modelPan, layout.canvas);
      portScreenById.set(port.id, screen);
      this.modelPortHitTargets = [...this.modelPortHitTargets, {
        mainSlotId: port.mainSlotId,
        portId: port.portId,
        x: screen.x + rootOffsetX,
        y: screen.y,
        compatibleBlockIds: port.compatibleBlockIds,
      }];
    });

    const connectionGraphics = this.add.graphics();
    const drawCable = (fromX: number, fromY: number, toX: number, toY: number, color: number, alpha = 0.9, width = 3): void => {
      const geometry = createModelGraphCableGeometry(
        { x: fromX, y: fromY },
        { x: toX, y: toY },
      );
      connectionGraphics.lineStyle(width, color, alpha);
      const curve = new Phaser.Curves.CubicBezier(
        new Phaser.Math.Vector2(geometry.from.x, geometry.from.y),
        new Phaser.Math.Vector2(geometry.fromControl.x, geometry.fromControl.y),
        new Phaser.Math.Vector2(geometry.toControl.x, geometry.toControl.y),
        new Phaser.Math.Vector2(geometry.to.x, geometry.to.y),
      );
      connectionGraphics.strokePoints(curve.getPoints(24), false, false);
    };
    const redrawConnections = (): void => {
      connectionGraphics.clear();
      view.model.editing.connections.forEach((connection) => {
        if (connection.kind === 'main') {
          const fromLayout = mainLayoutsBySlot.get(connection.fromId as typeof layout.mainNodes[number]['slotId']);
          const toLayout = mainLayoutsBySlot.get(connection.toId as typeof layout.mainNodes[number]['slotId']);
          const from = mainScreenBySlot.get(connection.fromId);
          const to = mainScreenBySlot.get(connection.toId);
          if (fromLayout !== undefined && toLayout !== undefined && from !== undefined && to !== undefined) drawCable(from.x + fromLayout.width / 2, from.y, to.x - toLayout.width / 2, to.y, 0x48b9df, 0.86, 4);
          return;
        }
        const from = subBlockScreenByNodeId.get(connection.fromId);
        const target = portScreenById.get(connection.toId);
        if (from === undefined || target === undefined) return;
        drawCable(from.x + MODEL_GRAPH_SUB_BLOCK_SIZE.width / 2, from.y, target.x, target.y, 0xa88cff, 0.86, 3);
      });
      if (this.modelConnectionDrag !== null) {
        const from = subBlockScreenByNodeId.get(this.modelConnectionDrag.nodeId);
        if (from !== undefined) {
          drawCable(from.x + MODEL_GRAPH_SUB_BLOCK_SIZE.width / 2, from.y, this.modelConnectionDrag.currentX - rootOffsetX, this.modelConnectionDrag.currentY, 0xf4c768, 0.95, 3);
        }
      }
    };
    redrawConnections();
    graph.add(connectionGraphics);

    layout.mainNodes.forEach((nodeLayout) => {
      const slot = view.model.editing.slots.find((candidate) => candidate.id === nodeLayout.slotId);
      if (slot === undefined) return;
      const block = slot.blockId === null ? undefined : view.model.availableBlocks.find((candidate) => candidate.id === slot.blockId);
      const screen = mainScreenBySlot.get(nodeLayout.slotId)!;
      this.registerTutorialTarget(`model:slot:${nodeLayout.slotId}`, root, {
        x: screen.x - nodeLayout.width / 2,
        y: screen.y - nodeLayout.height / 2,
        width: nodeLayout.width,
        height: nodeLayout.height,
      });
      const left = screen.x - nodeLayout.width / 2;
      const top = screen.y - nodeLayout.height / 2;
      const accent = nodeLayout.slotId === 'input-representation' ? 0x1fb6a6 : nodeLayout.slotId === 'core-architecture' ? 0x7957d5 : 0x258bc7;
      const shape = this.add.graphics();
      shape.fillStyle(0x000000, 0.42).fillRoundedRect(left + 5, top + 7, nodeLayout.width, nodeLayout.height, 16);
      if (block === undefined) {
        shape.fillStyle(0x080c14, 1).fillRoundedRect(left, top, nodeLayout.width, nodeLayout.height, 16);
        shape.lineStyle(2, 0x253347, 1).strokeRoundedRect(left, top, nodeLayout.width, nodeLayout.height, 16);
        shape.lineStyle(1, 0x020407, 0.9).strokeRoundedRect(left + 5, top + 5, nodeLayout.width - 10, nodeLayout.height - 10, 12);
      } else {
        shape.fillStyle(0x121925, 1).fillRoundedRect(left, top, nodeLayout.width, nodeLayout.height, 16);
        shape.fillStyle(accent, 0.95).fillRoundedRect(left, top, nodeLayout.width, 34, { tl: 16, tr: 16, bl: 0, br: 0 });
        shape.lineStyle(2, accent, 0.95).strokeRoundedRect(left, top, nodeLayout.width, nodeLayout.height, 16);
      }
      graph.add(shape);
      graph.add(this.add.text(left + 14, top + 10, slot.label, { fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: block === undefined ? '#708096' : '#eef8ff', fontStyle: 'bold' }));
      graph.add(this.add.text(left + 14, top + (block === undefined ? 43 : 47), block?.label ?? '+  블록 자리 선택', { fontFamily: 'system-ui, sans-serif', fontSize: block === undefined ? '12px' : nodeLayout.slotId === 'core-architecture' ? '15px' : '13px', color: block === undefined ? '#8392a8' : '#ffffff', fontStyle: 'bold', wordWrap: { width: nodeLayout.width - 28 } }));
      if (block !== undefined) graph.add(this.add.text(left + 14, top + nodeLayout.height - 31, `품 ${block.stats.quality}  환 ${block.stats.hallucinationRate}  속 ${block.stats.generationSpeed}  문 ${block.stats.contextWindow}`, { fontFamily: 'system-ui, sans-serif', fontSize: '8px', color: '#93a3b8' }));

      const selectionTarget = this.add.rectangle(screen.x, screen.y, nodeLayout.width, nodeLayout.height, 0x000000, 0.001).setInteractive({ cursor: 'pointer' });
      selectionTarget.on('pointerup', (pointer: Phaser.Input.Pointer, _x: number, _y: number, event: { stopPropagation(): void }) => {
        event.stopPropagation();
        if (this.modelConnectionDrag !== null) {
          this.handleModelCanvasPointerUp(pointer);
          return;
        }
        this.selectedModelMainSlotId = slot.id;
        this.modelLibraryScroll = 0;
        this.render();
      });
      graph.add(selectionTarget);
      if (block !== undefined) {
        graph.add(this.add.text(left + nodeLayout.width - 20, top + 8, '×', { fontFamily: 'system-ui, sans-serif', fontSize: '15px', color: '#ffffff', fontStyle: 'bold' }).setOrigin(0.5, 0));
        const removeTarget = this.add.rectangle(left + nodeLayout.width - 18, top + 17, 26, 26, 0x000000, 0.001).setInteractive({ cursor: 'pointer' });
        removeTarget.on('pointerup', (_pointer: Phaser.Input.Pointer, _x: number, _y: number, event: { stopPropagation(): void }) => {
          event.stopPropagation();
          this.runtime.dispatch({ type: 'model/remove-block', slotId: slot.id });
        });
        graph.add(removeTarget);
      }
    });

    const portGraphics = this.add.graphics();
    view.model.editing.ports.forEach((port) => {
      const screen = portScreenById.get(port.id);
      if (screen === undefined) return;
      const dragNode = this.modelConnectionDrag === null ? undefined : view.model.editing.subBlocks.find((candidate) => candidate.nodeId === this.modelConnectionDrag?.nodeId);
      const compatible = dragNode !== undefined && port.compatibleBlockIds.includes(dragNode.blockId);
      portGraphics.fillStyle(port.connectedNodeId === null ? 0x101722 : 0x9a7eea, 1).fillCircle(screen.x, screen.y, 9);
      portGraphics.lineStyle(compatible ? 4 : 2, compatible ? 0xf4c768 : 0xd4e2ef, compatible ? 1 : 0.88).strokeCircle(screen.x, screen.y, compatible ? 13 : 9);
    });
    graph.add(portGraphics);

    view.model.editing.subBlocks.forEach((node) => {
      const block = view.model.availableBlocks.find((candidate) => candidate.id === node.blockId);
      if (block === undefined) return;
      const screen = subBlockScreenByNodeId.get(node.nodeId)!;
      const nodeRoot = this.add.container(screen.x, screen.y);
      const shape = this.add.graphics();
      const accent = block.kind === 'auxiliary' ? 0x1fbf98 : 0x8e6de6;
      shape.fillStyle(0x000000, 0.4).fillRoundedRect(-MODEL_GRAPH_SUB_BLOCK_SIZE.width / 2 + 4, -MODEL_GRAPH_SUB_BLOCK_SIZE.height / 2 + 6, MODEL_GRAPH_SUB_BLOCK_SIZE.width, MODEL_GRAPH_SUB_BLOCK_SIZE.height, 14);
      shape.fillStyle(0x121a24, 1).fillRoundedRect(-MODEL_GRAPH_SUB_BLOCK_SIZE.width / 2, -MODEL_GRAPH_SUB_BLOCK_SIZE.height / 2, MODEL_GRAPH_SUB_BLOCK_SIZE.width, MODEL_GRAPH_SUB_BLOCK_SIZE.height, 14);
      shape.fillStyle(accent, 0.94).fillRoundedRect(-MODEL_GRAPH_SUB_BLOCK_SIZE.width / 2, -MODEL_GRAPH_SUB_BLOCK_SIZE.height / 2, MODEL_GRAPH_SUB_BLOCK_SIZE.width, 25, { tl: 14, tr: 14, bl: 0, br: 0 });
      shape.lineStyle(1.5, accent, 0.95).strokeRoundedRect(-MODEL_GRAPH_SUB_BLOCK_SIZE.width / 2, -MODEL_GRAPH_SUB_BLOCK_SIZE.height / 2, MODEL_GRAPH_SUB_BLOCK_SIZE.width, MODEL_GRAPH_SUB_BLOCK_SIZE.height, 14);
      nodeRoot.add(shape);
      nodeRoot.add(this.add.text(-MODEL_GRAPH_SUB_BLOCK_SIZE.width / 2 + 11, -MODEL_GRAPH_SUB_BLOCK_SIZE.height / 2 + 6, block.label, { fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: '#ffffff', fontStyle: 'bold' }));
      nodeRoot.add(this.add.text(-MODEL_GRAPH_SUB_BLOCK_SIZE.width / 2 + 11, -3, `품 ${block.stats.quality} · 환 ${block.stats.hallucinationRate} · 속 ${block.stats.generationSpeed}\n문 ${block.stats.contextWindow}`, { fontFamily: 'system-ui, sans-serif', fontSize: '8px', color: '#a8b8c9', lineSpacing: 2 }));
      const dragTarget = this.add.rectangle(0, 7, MODEL_GRAPH_SUB_BLOCK_SIZE.width - 20, MODEL_GRAPH_SUB_BLOCK_SIZE.height - 20, 0x000000, 0.001).setInteractive({ cursor: 'move' });
      this.input.setDraggable(dragTarget);
      let dragOffset = { x: 0, y: 0 };
      dragTarget.on('dragstart', (pointer: Phaser.Input.Pointer) => {
        const logicalPointer = getLogicalPointerPosition(pointer, this.cameras.main);
        dragOffset = { x: nodeRoot.x - (logicalPointer.x - rootOffsetX), y: nodeRoot.y - logicalPointer.y };
      });
      dragTarget.on('drag', (pointer: Phaser.Input.Pointer) => {
        const logicalPointer = getLogicalPointerPosition(pointer, this.cameras.main);
        nodeRoot.setPosition(
          Phaser.Math.Clamp(logicalPointer.x - rootOffsetX + dragOffset.x, layout.canvas.x + MODEL_GRAPH_SUB_BLOCK_SIZE.width / 2, layout.canvas.x + layout.canvas.width - MODEL_GRAPH_SUB_BLOCK_SIZE.width / 2),
          Phaser.Math.Clamp(logicalPointer.y + dragOffset.y, layout.canvas.y + MODEL_GRAPH_SUB_BLOCK_SIZE.height / 2, layout.canvas.y + layout.canvas.height - MODEL_GRAPH_SUB_BLOCK_SIZE.height / 2),
        );
        subBlockScreenByNodeId.set(node.nodeId, { x: nodeRoot.x, y: nodeRoot.y });
        redrawConnections();
      });
      dragTarget.on('dragend', () => {
        this.runtime.dispatch({
          type: 'model/move-sub-block',
          nodeId: node.nodeId,
          position: {
            x: Phaser.Math.Clamp(nodeRoot.x - layout.canvas.x + this.modelPan.x, 0, MODEL_GRAPH_WORLD.width),
            y: Phaser.Math.Clamp(nodeRoot.y - layout.canvas.y + this.modelPan.y, 0, MODEL_GRAPH_WORLD.height),
          },
        });
      });
      nodeRoot.add(dragTarget);
      nodeRoot.add(this.add.text(MODEL_GRAPH_SUB_BLOCK_SIZE.width / 2 - 17, -MODEL_GRAPH_SUB_BLOCK_SIZE.height / 2 + 5, '×', { fontFamily: 'system-ui, sans-serif', fontSize: '13px', color: '#ffffff', fontStyle: 'bold' }).setOrigin(0.5, 0));
      const removeTarget = this.add.rectangle(MODEL_GRAPH_SUB_BLOCK_SIZE.width / 2 - 15, -MODEL_GRAPH_SUB_BLOCK_SIZE.height / 2 + 14, 24, 24, 0x000000, 0.001).setInteractive({ cursor: 'pointer' });
      removeTarget.on('pointerup', (_pointer: Phaser.Input.Pointer, _x: number, _y: number, event: { stopPropagation(): void }) => {
        event.stopPropagation();
        this.runtime.dispatch({ type: 'model/remove-sub-block', nodeId: node.nodeId });
      });
      nodeRoot.add(removeTarget);
      const connector = this.add.graphics();
      connector.fillStyle(accent, 1).fillCircle(MODEL_GRAPH_SUB_BLOCK_SIZE.width / 2, 0, 8);
      connector.lineStyle(2, 0xf3f7fb, 0.95).strokeCircle(MODEL_GRAPH_SUB_BLOCK_SIZE.width / 2, 0, 8);
      nodeRoot.add(connector);
      const connectorTarget = this.add.circle(MODEL_GRAPH_SUB_BLOCK_SIZE.width / 2, 0, 14, 0x000000, 0.001).setInteractive({ cursor: 'crosshair' });
      connectorTarget.on('pointerdown', (pointer: Phaser.Input.Pointer, _x: number, _y: number, event: { stopPropagation(): void }) => this.beginModelConnectionDrag(node.nodeId, pointer, event));
      nodeRoot.add(connectorTarget);
      graph.add(nodeRoot);
    });

    graph.add(this.add.text(layout.canvas.x + 14, layout.canvas.y + 12, '빈 공간 클릭: 서브 블록 보관함  ·  드래그: 캔버스 이동  ·  포트 드래그: 연결', { fontFamily: 'system-ui, sans-serif', fontSize: '9px', color: '#718197' }));
    const canvasBorder = this.add.graphics();
    canvasBorder.lineStyle(1, 0x263347, 1).strokeRoundedRect(
      layout.canvas.x + 0.5,
      layout.canvas.y + 0.5,
      layout.canvas.width - 1,
      layout.canvas.height - 1,
      MODEL_GRAPH_CANVAS_RADIUS,
    );
    root.add(canvasBorder);
    this.renderModelBlockLibrary(root, view, layout.library, layout.canvas);
    this.renderModelStatusBar(root, view, layout.statusBar);
  }

  private renderModelStatusBar(
    root: Phaser.GameObjects.Container,
    view: OfficeGameDisplayModel,
    statusBar: ModelGraphRectangle,
  ): void {
    const surface = this.add.graphics();
    surface.fillStyle(UI_THEME.color.surface100, 0.96).fillRoundedRect(
      statusBar.x,
      statusBar.y,
      statusBar.width,
      statusBar.height,
      12,
    );
    surface.lineStyle(1, UI_THEME.color.surface300, 1).strokeRoundedRect(
      statusBar.x,
      statusBar.y,
      statusBar.width,
      statusBar.height,
      12,
    );
    root.add(surface);
    const performance = view.model.editing.performance;
    const metrics = [
      ['quality', GAME_TEXT.research.quality, performance.quality, view.model.apply.performanceDelta.quality],
      ['hallucinationRate', GAME_TEXT.research.hallucinationRate, performance.hallucinationRate, view.model.apply.performanceDelta.hallucinationRate],
      ['generationSpeed', GAME_TEXT.research.generationSpeed, performance.generationSpeed, view.model.apply.performanceDelta.generationSpeed],
      ['contextWindow', GAME_TEXT.research.contextWindow, performance.contextWindow, view.model.apply.performanceDelta.contextWindow],
      ['serverBurden', GAME_TEXT.research.serverBurden, performance.serverBurden, view.model.apply.performanceDelta.serverBurden],
    ] as const;
    const metricWidth = 96;
    metrics.forEach(([stat, label, value, delta], index) => this.modelWorkspaceMetric(
      root,
      statusBar.x + 52 + index * metricWidth,
      statusBar.y + statusBar.height / 2,
      stat,
      label,
      value,
      delta,
      metricWidth - 8,
      view.model.apply.hasChanges,
      statusBar,
    ));
    const applyButtonX = statusBar.x + statusBar.width - 94;
    const applyButtonY = statusBar.y + statusBar.height / 2;
    const applyButtonWidth = 170;
    const applyButtonHeight = 34;
    this.registerTutorialTarget('model:apply', root, {
      x: applyButtonX - applyButtonWidth / 2,
      y: applyButtonY - applyButtonHeight / 2,
      width: applyButtonWidth,
      height: applyButtonHeight,
    });
    root.add(new WorkspaceActionButton(this, applyButtonX, applyButtonY, {
      label: GAME_TEXT.workspace.applyToService,
      width: applyButtonWidth,
      height: applyButtonHeight,
      enabled: view.model.apply.canApply,
      onClick: () => {
        this.clearModelApplyAlert();
        this.runtime.dispatch({ type: 'model/apply' });
      },
    }));
    if (!view.model.apply.canApply && view.model.apply.disabledReason !== null) {
      const disabledReason = view.model.apply.disabledReason;
      const disabledTarget = this.add.rectangle(
        applyButtonX,
        applyButtonY,
        applyButtonWidth,
        applyButtonHeight,
        0x000000,
        0.001,
      ).setInteractive({ cursor: 'not-allowed' });
      disabledTarget.on('pointerup', () => this.showModelApplyDisabledAlert(
        disabledReason,
        root.x + applyButtonX,
        statusBar.y,
      ));
      root.add(disabledTarget);
    }
  }

  private modelWorkspaceMetric(
    root: Phaser.GameObjects.Container,
    centerX: number,
    centerY: number,
    stat: ModelStatKey,
    label: string,
    value: number,
    delta: number,
    width: number,
    showDelta: boolean,
    statusBar: ModelGraphRectangle,
  ): void {
    const left = centerX - width / 2;
    root.add(this.add.text(left, centerY - 14, label, {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '9px',
      color: UI_THEME.text.muted,
    }));
    const valueText = this.add.text(left, centerY + 2, String(value), {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '12px',
      color: UI_THEME.text.strong,
      fontStyle: 'bold',
    });
    root.add(valueText);
    const hoverTarget = this.add.rectangle(centerX, centerY, width, statusBar.height - 8, 0x000000, 0.001)
      .setInteractive({ cursor: 'help' });
    let tooltip: Phaser.GameObjects.Container | null = null;
    hoverTarget.on('pointerover', () => {
      if (tooltip !== null) return;
      tooltip = this.createModelStatTooltip(root, stat, centerX, statusBar);
    });
    hoverTarget.on('pointerout', () => {
      tooltip?.destroy(true);
      tooltip = null;
    });
    root.add(hoverTarget);
    if (!showDelta) return;
    const deltaPresentation = getModelStatDeltaPresentation(delta);
    const deltaColor = deltaPresentation.tone === 'positive'
      ? UI_THEME.text.positive
      : deltaPresentation.tone === 'negative'
        ? UI_THEME.text.danger
        : UI_THEME.text.muted;
    root.add(this.add.text(left + valueText.width + 5, centerY + 3, `(${deltaPresentation.text})`, {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '9px',
      color: deltaColor,
      fontStyle: 'bold',
    }));
  }

  private createModelStatTooltip(
    root: Phaser.GameObjects.Container,
    stat: ModelStatKey,
    anchorX: number,
    statusBar: ModelGraphRectangle,
  ): Phaser.GameObjects.Container {
    const presentation = createModelStatTooltipPresentation(stat);
    const layout = getModelStatTooltipLayout(anchorX, statusBar);
    const tooltip = this.add.container(0, 0).setDepth(50);
    const surface = this.add.graphics();
    surface.fillStyle(0x0b1119, 0.98).fillRoundedRect(layout.x, layout.y, layout.width, layout.height, 10);
    surface.lineStyle(1, UI_THEME.color.surface300, 1).strokeRoundedRect(layout.x, layout.y, layout.width, layout.height, 10);
    tooltip.add(surface);
    tooltip.add(this.add.text(layout.x + 12, layout.y + 9, presentation.title, {
      fontFamily: 'system-ui, sans-serif', fontSize: '11px', color: UI_THEME.text.strong, fontStyle: 'bold',
    }));
    tooltip.add(this.add.text(layout.x + layout.width - 12, layout.y + 10, presentation.direction, {
      fontFamily: 'system-ui, sans-serif', fontSize: '9px', color: UI_THEME.text.positive, fontStyle: 'bold',
    }).setOrigin(1, 0));
    tooltip.add(this.add.text(layout.x + 12, layout.y + 32, presentation.description, {
      fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: UI_THEME.text.body,
      wordWrap: { width: layout.width - 24 },
    }));
    root.add(tooltip);
    return tooltip;
  }

  private renderModelBlockLibrary(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel, library: ModelGraphRectangle, canvas: ModelGraphRectangle): void {
    const rootOffsetX = root.x;
    const surface = this.add.graphics();
    surface.fillStyle(0x101722, 0.98).fillRoundedRect(library.x, library.y, library.width, library.height, 14);
    surface.lineStyle(1, 0x2b3a50, 1).strokeRoundedRect(library.x, library.y, library.width, library.height, 14);
    root.add(surface);
    const selectedSlot = this.selectedModelMainSlotId === null ? undefined : view.model.editing.slots.find((slot) => slot.id === this.selectedModelMainSlotId);
    const blocks = selectedSlot === undefined
      ? filterSubBlocksForLibrary(view.model.availableBlocks)
      : filterMainBlocksForSlot(view.model.availableBlocks, selectedSlot.id);
    root.add(this.add.text(library.x + 14, library.y + 13, selectedSlot === undefined ? '서브 블록 보관함' : `${selectedSlot.label} 선택`, { fontFamily: 'system-ui, sans-serif', fontSize: '13px', color: '#f4f8fb', fontStyle: 'bold' }));
    const subtitle = getModelGraphLibrarySubtitle(selectedSlot !== undefined);
    if (subtitle !== null) root.add(this.add.text(library.x + 14, library.y + 35, subtitle, { fontFamily: 'system-ui, sans-serif', fontSize: '9px', color: '#8292a8' }));
    if (selectedSlot !== undefined) {
      root.add(this.add.text(library.x + library.width - 17, library.y + 12, '×', { fontFamily: 'system-ui, sans-serif', fontSize: '15px', color: '#c9d6e2', fontStyle: 'bold' }).setOrigin(0.5, 0));
      const closeTarget = this.add.rectangle(library.x + library.width - 17, library.y + 21, 28, 28, 0x000000, 0.001).setInteractive({ cursor: 'pointer' });
      closeTarget.on('pointerup', () => { this.selectedModelMainSlotId = null; this.modelLibraryScroll = 0; this.render(); });
      root.add(closeTarget);
    }
    if (blocks.length === 0) {
      root.add(this.add.text(library.x + 14, library.y + 82, '연구를 완료하면\n블록이 표시됩니다.', { fontFamily: 'system-ui, sans-serif', fontSize: '11px', color: '#8292a8', lineSpacing: 5 }));
      return;
    }
    const libraryClip = getModelGraphLibraryClip(library, rootOffsetX);
    const libraryCards = this.add.container(0, 0);
    root.add(libraryCards);
    this.clipContainerToViewport(libraryCards, libraryClip);
    blocks.forEach((block, index) => {
      const centerY = library.y + 88 + index * 62 - this.modelLibraryScroll;
      const cardWidth = library.width - 20;
      const cardCenter = { x: library.x + library.width / 2, y: centerY };
      const hitArea = getModelGraphLibraryCardHitArea(cardCenter, cardWidth, libraryClip, rootOffsetX);
      if (hitArea === null) return;
      const card = this.add.container(cardCenter.x, cardCenter.y);
      const cardShape = this.add.graphics();
      const accent = block.kind === 'main' ? 0x4b9ec8 : block.kind === 'auxiliary' ? 0x1fbf98 : 0x8e6de6;
      cardShape.fillStyle(0x182230, 1).fillRoundedRect(-cardWidth / 2, -26, cardWidth, 52, 10);
      cardShape.lineStyle(1, accent, 0.82).strokeRoundedRect(-cardWidth / 2, -26, cardWidth, 52, 10);
      cardShape.fillStyle(accent, 0.9).fillRoundedRect(-cardWidth / 2, -26, 5, 52, { tl: 10, tr: 0, bl: 10, br: 0 });
      card.add(cardShape);
      card.add(this.add.text(-cardWidth / 2 + 13, -17, block.label, { fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: '#edf5fb', fontStyle: 'bold' }));
      card.add(this.add.text(-cardWidth / 2 + 13, 3, `품 ${block.stats.quality} · 환 ${block.stats.hallucinationRate} · 속 ${block.stats.generationSpeed} · 문 ${block.stats.contextWindow}`, { fontFamily: 'system-ui, sans-serif', fontSize: '7.5px', color: '#91a2b7' }));
      const target = this.add.rectangle(hitArea.x, hitArea.y, hitArea.width, hitArea.height, 0x000000, 0.001).setInteractive({ cursor: block.kind === 'main' ? 'pointer' : 'grab' });
      this.registerTutorialTarget(`model:block:${block.id}`, root, {
        x: cardCenter.x - cardWidth / 2,
        y: cardCenter.y - 26,
        width: cardWidth,
        height: 52,
      });
      card.add(target);
      if (block.kind === 'main' && selectedSlot !== undefined) {
        target.on('pointerup', () => this.runtime.dispatch({ type: 'model/place-block', blockId: block.id, slotId: selectedSlot.id }));
      } else if (block.kind !== 'main') {
        this.input.setDraggable(target);
        target.on('dragstart', () => {
          libraryCards.remove(card);
          root.add(card);
          card.setAlpha(0.9);
        });
        target.on('drag', (pointer: Phaser.Input.Pointer) => {
          const logicalPointer = getLogicalPointerPosition(pointer, this.cameras.main);
          card.setPosition(logicalPointer.x - rootOffsetX, logicalPointer.y);
        });
        target.on('dragend', (pointer: Phaser.Input.Pointer) => {
          const logicalPointer = getLogicalPointerPosition(pointer, this.cameras.main);
          const absoluteCanvas = { ...canvas, x: canvas.x + rootOffsetX };
          if (isPointInsideModelGraphRectangle(logicalPointer, absoluteCanvas)) {
            const existingIds = new Set(view.model.editing.subBlocks.map((node) => node.nodeId));
            let nodeId = `model-sub-${this.nextGeneratedId++}`;
            while (existingIds.has(nodeId)) nodeId = `model-sub-${this.nextGeneratedId++}`;
            const position = screenToModelGraphPoint(logicalPointer, this.modelPan, absoluteCanvas);
            this.runtime.dispatch({
              type: 'model/add-sub-block',
              nodeId,
              blockId: block.id,
              position: {
                x: Phaser.Math.Clamp(position.x, MODEL_GRAPH_SUB_BLOCK_SIZE.width / 2, MODEL_GRAPH_WORLD.width - MODEL_GRAPH_SUB_BLOCK_SIZE.width / 2),
                y: Phaser.Math.Clamp(position.y, MODEL_GRAPH_SUB_BLOCK_SIZE.height / 2, MODEL_GRAPH_WORLD.height - MODEL_GRAPH_SUB_BLOCK_SIZE.height / 2),
              },
            });
          }
          this.render(true);
        });
      }
      libraryCards.add(card);
    });
  }

  private campaign(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel, y: number, workspaceWidth: number): void {
    let cursor = y;
    const grid = getSystemWorkspaceContentGrid(workspaceWidth, 2);
    const active = view.campaign.templates.find((item) => item.id === view.campaign.active?.campaignId);
    this.registerTutorialTarget('campaign:active', root, { x: 56, y, width: grid.contentWidth, height: 62 });
    if (this.workspaceItemIntersectsViewport(cursor, 62)) {
      this.workspaceCard(root, 56, cursor, grid.contentWidth, 62, active === undefined ? 'normal' : 'selected');
      this.workspaceText(root, 74, cursor + 12, GAME_TEXT.workspace.activePromotion, 10, UI_THEME.text.muted, 160, 18);
      this.workspaceText(root, 74, cursor + 33, active?.label ?? GAME_TEXT.workspace.noPromotionInProgress, 13, UI_THEME.text.strong, 380, 22, true);
      this.workspaceText(root, 500, cursor + 22, `현재 유입 보너스 +${view.campaign.bonus}`, 12, UI_THEME.text.primary, 240, 22, true);
      this.workspaceButton(root, 56 + grid.contentWidth - 66, cursor + 31, GAME_TEXT.workspace.cancelPromotion, () => this.runtime.dispatch({ type: 'campaign/cancel' }), 'danger', 132, 32, active !== undefined);
    }
    cursor += 80;
    this.workspaceText(root, 56, cursor, GAME_TEXT.workspace.promotionCatalog, 14, UI_THEME.text.strong, 500, 24, true);
    cursor += 30;
    const catalogRows = Math.ceil(view.campaign.templates.length / 2);
    this.registerTutorialTarget('campaign:catalog', root, {
      x: 56,
      y: cursor - 30,
      width: grid.contentWidth,
      height: 30 + catalogRows * 106,
    });
    view.campaign.templates.forEach((campaign, index) => {
      const column = grid.columns[index % 2]!;
      const left = column.left;
      const top = cursor + Math.floor(index / 2) * 106;
      if (!this.workspaceItemIntersectsViewport(top, 90)) return;
      this.workspaceCard(root, left, top, column.width, 90, campaign.id === active?.id ? 'selected' : 'normal');
      this.workspaceText(root, left + 16, top + 12, campaign.label, 12, UI_THEME.text.strong, 200, 20, true);
      this.workspaceText(root, left + 16, top + 38, GAME_TEXT.workspace.promotionDetails(
        campaign.durationGameHours / 24,
        campaign.promotionBonus,
        campaign.dailyCost.toLocaleString('en-US', { maximumFractionDigits: 2 }),
      ), 10, UI_THEME.text.muted, 190, 38);
      this.workspaceButton(root, left + column.width - 58, top + 45, campaign.id === active?.id ? '진행 중' : '시작', () => this.runtime.dispatch({ type: 'campaign/start', campaignId: campaign.id }), campaign.id === active?.id ? 'ghost' : 'primary', 96, 30, active === undefined);
    });
  }

  private contracts(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel, y: number): void {
    let cursor = y;
    const layout = getCompactWorkspaceContentLayout(this.getActiveWorkspaceLayout().workspace.width);
    const active = view.contracts.templates.find((item) => item.id === view.contracts.active?.contractId);
    this.registerTutorialTarget('contracts:active', root, {
      x: layout.contentLeft,
      y: cursor,
      width: layout.contentWidth,
      height: 62,
    });
    if (this.workspaceItemIntersectsViewport(cursor, 62)) {
      const left = layout.contentLeft;
      this.workspaceCard(root, left, cursor, layout.contentWidth, 62, active === undefined ? 'normal' : 'selected');
      this.workspaceText(root, left + 18, cursor + 12, '활성 기업 계약', 10, UI_THEME.text.muted, 160, 18);
      this.workspaceText(root, left + 18, cursor + 33, active?.label ?? '진행 중인 기업 계약 없음', 13, UI_THEME.text.strong, 360, 22, true);
      if (active !== undefined) this.workspaceText(root, left + 420, cursor + 22, `성공 보상 ${active.successCashReward.toLocaleString()} C · 신뢰 +${active.successTrustBonus}`, 11, UI_THEME.text.primary, 370, 20, true);
    }
    cursor += 80;
    this.workspaceText(root, layout.contentLeft, cursor, '계약 보드', 14, UI_THEME.text.strong, 500, 24, true);
    cursor += 30;
    this.registerTutorialTarget('contracts:board', root, {
      x: layout.contentLeft,
      y: cursor - 30,
      width: layout.contentWidth,
      height: 30 + view.contracts.boardIds.length * 132,
    });
    view.contracts.boardIds.forEach((id, index) => {
      const contract = view.contracts.templates.find((candidate) => candidate.id === id);
      if (contract === undefined) return;
      const left = layout.contentLeft;
      const top = cursor + index * 132;
      if (!this.workspaceItemIntersectsViewport(top, 116)) return;
      this.workspaceCard(root, left, top, layout.contentWidth, 116);
      this.workspaceText(root, left + 16, top + 12, contract.label, 12, UI_THEME.text.strong, 310, 20, true);
      const resource = contract.resource.kind === 'server-capacity' ? `서버 용량 ${contract.resource.amount}/일` : `연구력 ${contract.resource.amount} RP`;
      this.workspaceText(root, left + 16, top + 38, `${contract.durationGameHours}시간 · ${resource} · 신뢰 ${contract.minimumTrust}\n모델: 품질 ${contract.minimumModel.quality} / 환각 ≤${contract.minimumModel.maximumHallucinationRate} / 속도 ${contract.minimumModel.generationSpeed} / 문맥 ${contract.minimumModel.contextWindow}\n보상 ${contract.successCashReward.toLocaleString()} C · 신뢰 +${contract.successTrustBonus}`, 10, UI_THEME.text.muted, layout.contentWidth - 160, 58);
      this.workspaceButton(root, left + layout.contentWidth - 68, top + 58, '수주', () => this.runtime.dispatch({ type: 'contract/start', contractId: contract.id }), 'primary', 104, 32, active === undefined);
    });
  }

  private loans(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel, y: number): void {
    const layout = getCompactWorkspaceContentLayout(this.getActiveWorkspaceLayout().workspace.width);
    this.workspaceText(root, layout.contentLeft, y, GAME_TEXT.workspace.loanProducts, 14, UI_THEME.text.strong, 500, 24, true);
    const presentation = createLoanWorkspacePresentation({
      contentTop: y + 30,
      contentLeft: layout.contentLeft,
      contentWidth: layout.contentWidth,
      products: view.economy.loanTemplates,
      activeLoans: view.economy.activeLoans,
    });
    const firstCard = presentation.cards[0];
    if (firstCard !== undefined) {
      this.registerTutorialTarget('loans:products', root, {
        x: firstCard.left,
        y: y,
        width: firstCard.width,
        height: presentation.contentBottom - y,
      });
    }
    presentation.cards.forEach((card) => {
      this.workspaceCard(root, card.left, card.top, card.width, card.height, card.active === undefined ? 'normal' : 'selected');
      this.workspaceText(root, card.left + 16, card.top + 11, card.product.label, 13, UI_THEME.text.strong, 220, 22, true);
      this.workspaceText(root, card.left + 16, card.top + 39, card.limit.label, 9, UI_THEME.text.muted, 120, 16);
      this.workspaceText(root, card.left + 16, card.top + 55, card.limit.value, 15, UI_THEME.text.strong, 132, 22, true);
      this.workspaceText(root, card.left + 166, card.top + 39, card.interest.label, 9, UI_THEME.text.muted, 100, 16);
      this.workspaceText(root, card.left + 166, card.top + 55, card.interest.value, 15, UI_THEME.text.strong, 100, 22, true);
      this.workspaceText(root, card.left + 286, card.top + 54, card.term, 10, UI_THEME.text.body, card.width - 460, 22, true);
      this.workspaceButton(root, card.left + card.width - 70, card.top + 45, card.action.label, () => this.runtime.dispatch({
        type: card.active === undefined ? 'loan/take' : 'loan/repay',
        productId: card.product.id,
      }), card.action.tone, 104, 32, card.action.enabled);
      if (card.action.supportingText !== null) {
        this.workspaceText(root, card.left + card.width - 150, card.top + 70, card.action.supportingText, 9, UI_THEME.text.primary, 148, 18, true);
      }
    });
  }

  private renderConfirmation(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel): void {
    const researchConfirmation = view.pendingConfirmation?.type === 'research/start' ? view.research.confirmation : null;
    const width = researchConfirmation === null ? 520 : 600;
    const height = researchConfirmation === null ? 280 : 380;
    const centerX = GAME_WIDTH / 2;
    const centerY = GAME_HEIGHT / 2;
    root.add(this.add.rectangle(centerX, centerY, GAME_WIDTH, GAME_HEIGHT, UI_THEME.color.chrome950, 0.32).setInteractive());
    root.add(new OverlaySurface(this, centerX, centerY, width, height, 'workspace'));
    const contractRisk = view.pendingBreaksCompanyContract;
    const confirmationHeader = getActionConfirmationHeader(contractRisk, researchConfirmation?.researchLabel);
    const confirmationLayout = createActionConfirmationLayout(centerX, centerY, width, height, contractRisk);
    const iconTile = this.add.graphics();
    iconTile.fillStyle(contractRisk ? UI_THEME.color.danger : UI_THEME.color.primary600, 1).fillRoundedRect(centerX - width / 2 + 24, centerY - height / 2 + 22, 48, 48, 12);
    root.add(iconTile);
    root.add(createUiIcon(this, contractRisk ? 'electricity' : 'research-power', centerX - width / 2 + 48, centerY - height / 2 + 46, 24, 0xffffff));
    root.add(this.add.text(centerX - width / 2 + 86, centerY - height / 2 + 22, confirmationHeader.title, {
      fontFamily: 'system-ui, sans-serif', fontSize: '18px', color: UI_THEME.text.strong, fontStyle: 'bold',
    }));
    if ('warning' in confirmationHeader) {
      root.add(this.add.text(centerX - width / 2 + 86, centerY - height / 2 + 48, confirmationHeader.warning, {
        fontFamily: 'system-ui, sans-serif', fontSize: '11px', color: UI_THEME.text.danger,
      }));
    }
    const dividerY = centerY - height / 2 + (contractRisk ? 86 : 66);
    const divider = this.add.graphics();
    divider.lineStyle(1, UI_THEME.color.surface300, 1).lineBetween(confirmationLayout.divider.startX, dividerY, confirmationLayout.divider.endX, dividerY);
    root.add(divider);
    if (researchConfirmation === null) {
      root.add(this.add.text(centerX - width / 2 + 28, dividerY + 18, view.confirmationDetails.join('\n'), {
        fontFamily: 'system-ui, sans-serif', fontSize: '11px', color: UI_THEME.text.body, lineSpacing: 5, wordWrap: { width: width - 56 },
      }));
    } else {
      const contentLeft = centerX - width / 2 + 28;
      const contentWidth = width - 56;
      const metricGap = 8;
      const metricWidth = (contentWidth - metricGap * 2) / 3;
      const metrics = [
        { label: '연구 비용', value: `${researchConfirmation.cost.toLocaleString()} C` },
        { label: '연구 요구량', value: `${researchConfirmation.requiredResearchPoints.toLocaleString()} RP` },
        { label: '완료 시간', value: researchConfirmation.estimatedGameHours === null ? '예상 —' : `예상 ${researchConfirmation.estimatedGameHours.toLocaleString()}시간` },
      ] as const;
      metrics.forEach((metric, index) => {
        const x = contentLeft + index * (metricWidth + metricGap);
        const card = this.add.graphics();
        card.fillStyle(UI_THEME.color.surface200, 1).fillRoundedRect(x, dividerY + 14, metricWidth, 52, 9);
        card.lineStyle(1, UI_THEME.color.surface300, 1).strokeRoundedRect(x, dividerY + 14, metricWidth, 52, 9);
        root.add(card);
        root.add(this.add.text(x + 12, dividerY + 22, metric.label, {
          fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: UI_THEME.text.primary, fontStyle: 'bold',
        }));
        root.add(this.add.text(x + 12, dividerY + 39, metric.value, {
          fontFamily: 'system-ui, sans-serif', fontSize: '13px', color: UI_THEME.text.strong, fontStyle: 'bold',
        }));
      });
      if (researchConfirmation.hideRewardsInUi !== true) {
        const effectsTop = dividerY + 80;
        root.add(this.add.text(contentLeft, effectsTop, '연구 효과', {
          fontFamily: 'system-ui, sans-serif', fontSize: '12px', color: UI_THEME.text.strong, fontStyle: 'bold',
        }));
        const rewards = researchConfirmation.rewardPresentations.length === 0
          ? [{ title: GAME_TEXT.research.noReward, statChanges: [] }]
          : researchConfirmation.rewardPresentations;
        rewards.slice(0, 3).forEach((reward, index) => {
          const rowTop = effectsTop + 23 + index * 45;
          root.add(this.add.text(contentLeft + 2, rowTop, `• ${reward.title}`, {
            fontFamily: 'system-ui, sans-serif', fontSize: '11px', color: UI_THEME.text.body,
          }));
          if (reward.statChanges.length === 0) return;
          const statsLabel = reward.statChanges.map(({ label, value }) => `${label} ${value}`).join('  ·  ');
          const statsText = this.add.text(contentLeft + 16, rowTop + 18, statsLabel, {
            fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: UI_THEME.text.primary, fontStyle: 'bold',
          });
          const statsBackground = this.add.graphics();
          statsBackground.fillStyle(UI_THEME.color.primarySoft, 1).fillRoundedRect(
            statsText.x - 6,
            statsText.y - 3,
            Math.min(statsText.width + 12, contentWidth - 16),
            statsText.height + 6,
            6,
          );
          root.add(statsBackground);
          root.add(statsText);
        });
      }
    }
    this.registerTutorialTarget('confirmation:confirm', root, {
      x: centerX - 212,
      y: centerY + height / 2 - 54,
      width: 200,
      height: 40,
    });
    root.add(new WorkspaceActionButton(this, centerX - 112, centerY + height / 2 - 34, {
      label: '확인', width: 200, height: 40, tone: contractRisk ? 'danger' : 'primary', onClick: () => { this.runtime.confirmPending(); },
    }));
    root.add(new WorkspaceActionButton(this, centerX + 112, centerY + height / 2 - 34, {
      label: '취소', width: 200, height: 40, tone: 'ghost', onClick: () => { this.runtime.cancelPending(); },
    }));
  }

  private renderCustomerSocialFeed(root: Phaser.GameObjects.Container): void {
    const view = this.runtime.getDisplayModel();
    const presentation = createCustomerSocialFeedPresentation(
      GAME_WIDTH,
      GAME_HEIGHT,
      createCustomerSocialFeedHistory({
        publicDemandEvents: view.demandEvents.history,
        dateTime: view.dateTime,
        serviceModelPerformance: view.model.service?.performance ?? null,
        customers: view.customers,
        customerServerDemandPerDay: view.server.generalCustomerDemandPerDay,
        availableServerCapacityPerDay: view.server.availableToGeneralCustomersPerDay,
      }),
      this.customerSocialFeedScrollOffset,
    );
    if (this.customerSocialFeedState === 'open') {
      const thumbnails = this.registry.get(CHARACTER_THUMBNAIL_PACKAGE_REGISTRY_KEY) as CharacterThumbnailPackage | undefined;
      if (thumbnails === undefined) throw new Error('Character thumbnail runtime package was not registered.');
      root.add(new CustomerSocialFeedPanel(this, presentation, {
        resolveThumbnailTextureKey: (appearanceProfileId) => (
          resolveCharacterThumbnail(thumbnails, appearanceProfileId).textureKey
        ),
        onScrollOffsetChange: (offset) => {
          this.customerSocialFeedScrollOffset = offset;
        },
      }));
    }
    root.add(new CustomerSocialFeedLauncher(this, presentation.launcher, {
      open: this.customerSocialFeedState === 'open',
      onClick: () => {
        this.customerSocialFeedState = getNextCustomerSocialFeedState(this.customerSocialFeedState, 'toggle');
        if (this.customerSocialFeedState === 'open') this.customerSocialFeedScrollOffset = 0;
        this.render();
      },
    }));
  }

  private handleCustomerSocialFeedEmptyPointerDown(
    pointer: Phaser.Input.Pointer,
    currentlyOver: readonly Phaser.GameObjects.GameObject[],
  ): void {
    if (this.customerSocialFeedState !== 'open') return;
    const logicalPointer = getLogicalPointerPosition(pointer, this.cameras.main);
    const presentation = createCustomerSocialFeedPresentation(GAME_WIDTH, GAME_HEIGHT);
    if (!shouldCloseCustomerSocialFeedFromEmptyPointer(
      this.customerSocialFeedState,
      logicalPointer,
      currentlyOver.length,
      presentation,
    )) return;
    this.input.stopPropagation();
    this.customerSocialFeedState = getNextCustomerSocialFeedState(this.customerSocialFeedState, 'close');
    this.customerSocialFeedScrollOffset = 0;
    this.render();
  }

  private showCustomerSocialActivityFeedback(
    presentation: CustomerSocialActivityFeedbackPresentation,
  ): void {
    const effect = new CustomerSocialActivityFeedback(this, presentation)
      .setScale(0.76)
      .setAlpha(presentation.startAlpha);
    this.customerSocialActivityEffects.add(effect);
    this.applyRootTextQuality(effect);
    this.children.bringToTop(effect);
    this.tweens.add({
      targets: effect,
      scaleX: 1,
      scaleY: 1,
      duration: 160,
      ease: 'Back.easeOut',
    });
    this.tweens.add({
      targets: effect,
      y: presentation.endY,
      alpha: presentation.endAlpha,
      duration: presentation.durationMs,
      ease: 'Sine.easeOut',
      onComplete: () => {
        this.customerSocialActivityEffects.delete(effect);
        effect.destroy(true);
      },
    });
    this.tweens.add({
      targets: effect,
      x: getCustomerSocialActivitySwayEndX(effect.x, Math.random()),
      duration: presentation.durationMs,
      ease: 'Sine.easeOut',
    });
  }

  private raiseCustomerSocialActivityEffects(): void {
    this.customerSocialActivityEffects.forEach((effect) => this.children.bringToTop(effect));
  }

  private clearCustomerSocialActivityEffects(): void {
    this.customerSocialActivityEffects.forEach((effect) => {
      this.tweens.killTweensOf(effect);
      effect.destroy(true);
    });
    this.customerSocialActivityEffects.clear();
  }

  private renderCheatMenu(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel): void {
    const buttonLayout = createDeveloperCheatButtonLayout(GAME_WIDTH, GAME_HEIGHT);
    this.button(
      root,
      buttonLayout.x,
      buttonLayout.y,
      'DEV',
      () => {
        this.cheatPanelOpen = !this.cheatPanelOpen;
        if (!this.cheatPanelOpen) this.developerFullResetState = 'idle';
        this.render();
      },
      'danger',
      buttonLayout.width,
      buttonLayout.height,
    );
    if (!this.cheatPanelOpen) return;

    const centerX = 176;
    const panelTop = 38;
    const panelWidth = 320;
    const panelHeight = 532;
    root.add(new OverlaySurface(this, centerX, panelTop + panelHeight / 2, panelWidth, panelHeight, 'workspace'));
    root.add(this.add.text(34, 58, GAME_TEXT.workspace.cheat.title, {
      fontFamily: 'system-ui, sans-serif', fontSize: '17px', color: UI_THEME.text.strong, fontStyle: 'bold',
    }));
    root.add(this.add.text(34, 90, GAME_TEXT.workspace.cheat.currentCash(view.cash.toLocaleString()), {
      fontFamily: 'system-ui, sans-serif', fontSize: '12px', color: UI_THEME.text.body,
    }));
    root.add(this.add.text(34, 118, GAME_TEXT.workspace.cheat.addCash, {
      fontFamily: 'system-ui, sans-serif', fontSize: '12px', color: UI_THEME.text.primary, fontStyle: 'bold',
    }));
    this.button(root, 101, 151, '+1,000 C', () => this.runtime.dispatch({ type: 'cheat/add-cash', amount: 1_000 }), 'accent', 124, 30);
    this.button(root, 247, 151, '+10,000 C', () => this.runtime.dispatch({ type: 'cheat/add-cash', amount: 10_000 }), 'accent', 144, 30);

    root.add(this.add.text(34, 184, GAME_TEXT.workspace.cheat.currentTimeSpeed(view.speed), {
      fontFamily: 'system-ui, sans-serif', fontSize: '12px', color: UI_THEME.text.primary, fontStyle: 'bold',
    }));
    DEVELOPER_CHEAT_TIME_SPEEDS.forEach((speed, index) => {
      this.button(
        root,
        75 + index * 100,
        217,
        `${speed}×`,
        () => this.runtime.dispatch({ type: 'cheat/set-speed', speed }),
        view.speed === speed ? 'accent' : 'normal',
        84,
        30,
      );
    });

    root.add(this.add.text(34, 250, GAME_TEXT.workspace.cheat.progression, {
      fontFamily: 'system-ui, sans-serif', fontSize: '12px', color: UI_THEME.text.primary, fontStyle: 'bold',
    }));
    this.button(root, centerX, 283, GAME_TEXT.workspace.cheat.completeResearch, () => this.runtime.dispatch({ type: 'cheat/complete-active-research' }), 'accent', 276, 30, view.research.progress !== null);
    this.button(root, centerX, 321, GAME_TEXT.workspace.cheat.unlockAllResearch, () => this.runtime.dispatch({ type: 'cheat/unlock-all-research' }), 'accent', 276, 30);
    this.button(root, centerX, 359, GAME_TEXT.workspace.cheat.activateEnding, () => this.runtime.dispatch({ type: 'cheat/activate-ending' }), 'danger', 276, 30);

    root.add(this.add.text(34, 394, '데이터', {
      fontFamily: 'system-ui, sans-serif', fontSize: '12px', color: UI_THEME.text.danger, fontStyle: 'bold',
    }));
    const resetLabel = this.developerFullResetState === 'failed'
      ? DEVELOPER_FULL_RESET_COPY.retry
      : DEVELOPER_FULL_RESET_COPY.action;
    this.button(root, centerX, 428, resetLabel, () => {
      this.developerFullResetState = getNextDeveloperFullResetState(this.developerFullResetState, 'request');
      this.render();
    }, 'danger', 276, 32, this.developerFullResetState !== 'resetting');
    if (this.developerFullResetState === 'failed') {
      root.add(this.add.text(centerX, 459, DEVELOPER_FULL_RESET_COPY.failed, {
        fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: UI_THEME.text.danger, align: 'center',
      }).setOrigin(0.5));
    }
    this.button(root, centerX, 526, GAME_TEXT.common.close, () => {
      this.cheatPanelOpen = false;
      this.developerFullResetState = 'idle';
      this.render();
    }, 'normal', 92, 28);

    if (this.developerFullResetState === 'confirming' || this.developerFullResetState === 'resetting') {
      this.renderDeveloperFullResetConfirmation(root);
    }
  }

  private renderDeveloperFullResetConfirmation(root: Phaser.GameObjects.Container): void {
    const resetting = this.developerFullResetState === 'resetting';
    const centerX = GAME_WIDTH / 2;
    const centerY = GAME_HEIGHT / 2;
    root.add(this.add.rectangle(centerX, centerY, GAME_WIDTH, GAME_HEIGHT, UI_THEME.color.chrome950, 0.68).setInteractive());
    root.add(new OverlaySurface(this, centerX, centerY, 580, 310, 'workspace'));
    root.add(createUiIcon(this, 'electricity', centerX, centerY - 94, 28, UI_THEME.color.danger));
    root.add(this.add.text(centerX, centerY - 52, DEVELOPER_FULL_RESET_COPY.confirmationTitle, {
      fontFamily: 'system-ui, sans-serif', fontSize: '22px', color: UI_THEME.text.strong, fontStyle: 'bold', align: 'center',
    }).setOrigin(0.5));
    root.add(this.add.text(centerX, centerY + 4, resetting ? DEVELOPER_FULL_RESET_COPY.resetting : DEVELOPER_FULL_RESET_COPY.warning, {
      fontFamily: 'system-ui, sans-serif', fontSize: '14px', color: UI_THEME.text.danger, align: 'center',
      wordWrap: { width: 500 },
    }).setOrigin(0.5));
    root.add(new WorkspaceActionButton(this, centerX - 122, centerY + 96, {
      label: resetting ? DEVELOPER_FULL_RESET_COPY.resetting : DEVELOPER_FULL_RESET_COPY.confirm,
      width: 220,
      height: 42,
      tone: 'danger',
      enabled: !resetting,
      onClick: () => this.confirmDeveloperFullReset(),
    }));
    root.add(new WorkspaceActionButton(this, centerX + 122, centerY + 96, {
      label: DEVELOPER_FULL_RESET_COPY.cancel,
      width: 220,
      height: 42,
      tone: 'ghost',
      enabled: !resetting,
      onClick: () => {
        this.developerFullResetState = getNextDeveloperFullResetState(this.developerFullResetState, 'cancel');
        this.render();
      },
    }));
  }

  private confirmDeveloperFullReset(): void {
    if (this.developerFullResetState !== 'confirming') return;
    this.developerFullResetState = getNextDeveloperFullResetState(this.developerFullResetState, 'confirm');
    this.render();
    void this.runtime.resetAllProgressForTutorialReplay().then((result) => {
      if (result.accepted) {
        this.developerFullResetState = getNextDeveloperFullResetState(this.developerFullResetState, 'succeed');
        this.leaveForMainMenu();
        return;
      }
      this.developerFullResetState = getNextDeveloperFullResetState(this.developerFullResetState, 'fail');
      this.render();
    });
  }

  private handleEscape(event: KeyboardEvent): void {
    if (!shouldHandleEscapeShortcut(event)) return;
    const display = this.runtime.getDisplayModel();
    if (this.workspaceOpen && (
      (this.tab === 'campaign' && display.promotionTutorial.status === 'active')
      || isFinanceTabTutorialActive(this.tab, display.financeTabTutorials)
    )) return;
    const tutorial = display.tutorial;
    if (tutorial.status === 'active' && !isTutorialPassiveWaitStep(tutorial.step)) return;
    if (this.researcherSeatPopupItemId !== null && display.pendingConfirmation === null && this.pauseMenu === 'closed') {
      this.researcherSeatPopupItemId = null;
      this.researcherSeatPopupPage = 0;
      this.render();
      return;
    }
    if (this.serverRackPopupItemId !== null && display.pendingConfirmation === null && this.pauseMenu === 'closed') {
      this.serverRackPopupItemId = null;
      this.serverRackPopupTab = 'installed';
      this.serverRackPopupPage = 0;
      this.movingServerItemId = null;
      this.render();
      return;
    }
    if (this.developerFullResetState === 'confirming') {
      this.developerFullResetState = getNextDeveloperFullResetState(this.developerFullResetState, 'cancel');
      this.render();
      return;
    }
    if (this.developerFullResetState === 'resetting') return;
    if (
      this.customerSocialFeedState === 'open'
      && this.runtime.getDisplayModel().pendingConfirmation === null
      && this.pauseMenu === 'closed'
    ) {
      this.customerSocialFeedState = getNextCustomerSocialFeedState(this.customerSocialFeedState, 'close');
      this.customerSocialFeedScrollOffset = 0;
      this.render();
      return;
    }
    if (
      this.calendarOpen
      && this.runtime.getDisplayModel().pendingConfirmation === null
      && this.pauseMenu === 'closed'
    ) {
      this.calendarOpen = false;
      this.render();
      return;
    }
    const action = getEscapeAction({
      pendingConfirmation: this.runtime.getDisplayModel().pendingConfirmation !== null,
      workspaceOpen: this.workspaceOpen,
      pauseMenu: this.pauseMenu,
    });
    switch (action) {
      case 'cancel-domain-confirmation':
        this.runtime.cancelPending();
        return;
      case 'close-workspace':
        this.workspaceOpen = false;
        this.render();
        return;
      case 'open-pause-menu':
        this.openPauseMenu();
        return;
      case 'close-main-menu-confirmation':
        this.pauseMenu = 'open';
        this.render();
        return;
      case 'close-pause-menu':
        this.closePauseMenu();
    }
  }

  private openPauseMenu(): void {
    const session = createPauseMenuSession(this.runtime.getDisplayModel().speed);
    this.pauseMenu = 'open';
    this.resumeOnPauseMenuClose = session.resumeOnClose;
    if (session.shouldPause) this.runtime.dispatch({ type: 'time/pause' });
    else this.render();
  }

  private closePauseMenu(): void {
    const shouldResume = this.resumeOnPauseMenuClose;
    this.pauseMenu = 'closed';
    this.resumeOnPauseMenuClose = false;
    if (shouldResume) this.runtime.dispatch({ type: 'time/toggle-pause' });
    else this.render();
  }

  private renderPauseMenu(root: Phaser.GameObjects.Container): void {
    root.add(this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, UI_THEME.color.chrome950, 0.58).setInteractive());
    if (this.pauseMenu === 'main-menu-confirmation') {
      this.renderMainMenuExitConfirmation(root);
      return;
    }

    const { width, height } = PAUSE_MENU_LAYOUT.menu;
    const centerX = GAME_WIDTH / 2;
    const centerY = GAME_HEIGHT / 2;
    root.add(new OverlaySurface(this, centerX, centerY, width, height, 'workspace'));
    root.add(createUiIcon(this, 'pause', centerX, centerY - 100, 26, UI_THEME.color.primary600));
    root.add(this.add.text(centerX, centerY - 66, PAUSE_MENU_HEADER.title, {
      fontFamily: 'system-ui, sans-serif', fontSize: '24px', color: UI_THEME.text.strong, fontStyle: 'bold', align: 'center',
    }).setOrigin(0.5));

    const info = this.add.graphics();
    info.fillStyle(UI_THEME.color.surface200, 1).fillRoundedRect(centerX - 180, centerY - 35, 360, 68, UI_THEME.radius.control);
    info.lineStyle(1, UI_THEME.color.surface300, 1).strokeRoundedRect(centerX - 180, centerY - 35, 360, 68, UI_THEME.radius.control);
    root.add(info);
    root.add(this.add.text(centerX, centerY - 19, '조작 설정', {
      fontFamily: 'system-ui, sans-serif', fontSize: '11px', color: UI_THEME.text.primary, fontStyle: 'bold', align: 'center',
    }).setOrigin(0.5));
    root.add(this.add.text(centerX, centerY + 6, 'ESC  닫기   ·   SPACE  시간 정지/재개   ·   R  배치 회전', {
      fontFamily: 'system-ui, sans-serif', fontSize: '12px', color: UI_THEME.text.body, align: 'center',
    }).setOrigin(0.5));

    root.add(new WorkspaceActionButton(this, centerX, centerY + 72, {
      label: '게임 계속하기', width: PAUSE_MENU_LAYOUT.button.width, height: PAUSE_MENU_LAYOUT.button.height, onClick: () => this.closePauseMenu(),
    }));
    root.add(new WorkspaceActionButton(this, centerX, centerY + 72 + PAUSE_MENU_LAYOUT.button.gap, {
      label: '메인 메뉴로 가기', width: PAUSE_MENU_LAYOUT.button.width, height: PAUSE_MENU_LAYOUT.button.height, tone: 'danger',
      onClick: () => { this.pauseMenu = 'main-menu-confirmation'; this.render(); },
    }));
  }

  private renderMainMenuExitConfirmation(root: Phaser.GameObjects.Container): void {
    const { width, height } = PAUSE_MENU_LAYOUT.confirmation;
    const centerX = GAME_WIDTH / 2;
    const centerY = GAME_HEIGHT / 2;
    root.add(new OverlaySurface(this, centerX, centerY, width, height, 'workspace'));
    root.add(createUiIcon(this, 'electricity', centerX, centerY - 91, 28, UI_THEME.color.danger));
    root.add(this.add.text(centerX, centerY - 53, MAIN_MENU_EXIT_CONFIRMATION.title, {
      fontFamily: 'system-ui, sans-serif', fontSize: '22px', color: UI_THEME.text.strong, fontStyle: 'bold', align: 'center',
    }).setOrigin(0.5));
    root.add(this.add.text(centerX, centerY + 2, MAIN_MENU_EXIT_CONFIRMATION.warning, {
      fontFamily: 'system-ui, sans-serif', fontSize: '14px', color: UI_THEME.text.danger, align: 'center', wordWrap: { width: width - 72 },
    }).setOrigin(0.5));
    root.add(new WorkspaceActionButton(this, centerX - 112, centerY + 91, {
      label: '메인 메뉴로 이동', width: 200, height: 42, tone: 'danger', onClick: () => this.leaveForMainMenu(),
    }));
    root.add(new WorkspaceActionButton(this, centerX + 112, centerY + 91, {
      label: '취소', width: 200, height: 42, tone: 'ghost', onClick: () => { this.pauseMenu = 'open'; this.render(); },
    }));
  }

  private leaveForMainMenu(): void {
    this.resumeOnPauseMenuClose = false;
    returnToMainMenuWithoutSaving({
      discardPendingAutoSave: () => this.runtime.discardPendingAutoSave(),
      stopOffice: () => this.scene.stop(SCENE_KEYS.office),
      startMainMenu: () => this.scene.start(SCENE_KEYS.mainMenu),
    });
  }

  private getActiveWorkspaceLayout() {
    const menu = getPrimaryMenuForManagementTab(this.tab);
    const layout = getWorkspaceLayoutForMenu(
      getOverlayChromeLayout(GAME_WIDTH, GAME_HEIGHT),
      menu,
    );
    return isBottomDockMenu(menu) || menu === 'model'
      ? layout
      : { ...layout, workspace: getCompactWorkspaceBounds(layout.workspace) };
  }

  private selectFacility(id: string): void {
    if (id === this.activeFacilityId) return;
    this.facilityTransition?.start(id);
  }
  private focusResearcherInOffice(researcherId: string): void {
    const view = this.runtime.getDisplayModel();
    const office = this.scene.get(SCENE_KEYS.office) as OfficeScene;
    navigateToResearcherOffice({
      facilities: view.facilities,
      researchers: view.workforce.researchers,
      researcherId,
      activeFacilityId: this.activeFacilityId,
      closeWorkspace: () => {
        this.workspaceOpen = false;
        this.selectedResearcherId = researcherId;
        this.render();
      },
      focusOffice: (target) => office.events.emit(OFFICE_FOCUS_RESEARCHER_EVENT, target),
      selectFacility: (facilityId) => { this.facilityTransition?.start(facilityId); },
    });
  }
  private selectPurchasePlacement(definitionId: string, itemId: string): void {
    this.workspaceOpen = false;
    this.scene.get(SCENE_KEYS.office).events.emit('placement-select', { mode: 'purchase', definitionId, itemId });
    this.render();
  }
  private selectMove(itemId: string): void {
    this.workspaceOpen = false;
    this.scene.get(SCENE_KEYS.office).events.emit('placement-select', { mode: 'move', itemId });
    this.render();
  }
  private workspaceMetric(root: Phaser.GameObjects.Container, centerX: number, centerY: number, label: string, value: string, width: number): void {
    root.add(this.add.text(centerX - width / 2, centerY - 14, label, { fontFamily: 'system-ui, sans-serif', fontSize: '9px', color: UI_THEME.text.muted }));
    root.add(this.add.text(centerX - width / 2, centerY + 2, value, { fontFamily: 'system-ui, sans-serif', fontSize: '12px', color: UI_THEME.text.strong, fontStyle: 'bold' }));
  }
  private workspaceItemIntersectsViewport(top: number, height: number): boolean {
    const viewport = this.getActiveWorkspaceLayout().viewport;
    return top + height > viewport.top && top < viewport.bottom;
  }
  private workspaceCard(root: Phaser.GameObjects.Container, left: number, top: number, width: number, height: number, tone: 'normal' | 'selected' | 'warning' = 'normal'): void {
    if (!this.workspaceItemIntersectsViewport(top, height)) return;
    const graphics = this.add.graphics();
    graphics.fillStyle(tone === 'selected' ? UI_THEME.color.primarySoft : tone === 'warning' ? 0xf8eee2 : UI_THEME.color.surface100, 0.98).fillRoundedRect(left, top, width, height, 12);
    graphics.lineStyle(1, tone === 'selected' ? UI_THEME.color.primary600 : tone === 'warning' ? UI_THEME.color.warning : UI_THEME.color.surface300, 1).strokeRoundedRect(left, top, width, height, 12);
    root.add(graphics);
  }
  private workspaceAssetPreview(
    root: Phaser.GameObjects.Container,
    preview: UiAssetPreview | null,
    bounds: { readonly x: number; readonly y: number; readonly width: number; readonly height: number },
  ): void {
    if (preview === null || preview.layers.some((layer) => !this.textures.exists(layer.textureKey))) return;
    const tile = this.add.graphics();
    tile.fillStyle(UI_THEME.color.chrome900, 0.085).fillRoundedRect(bounds.x, bounds.y, bounds.width, bounds.height, 9);
    tile.lineStyle(1, UI_THEME.color.primary600, 0.2).strokeRoundedRect(bounds.x, bounds.y, bounds.width, bounds.height, 9);
    root.add(tile);
    root.add(preview.layers.map((layer) => this.add.image(preview.x, preview.y, layer.textureKey, layer.frame).setScale(preview.scale).setAlpha(0.96)));
  }
  private workspaceText(root: Phaser.GameObjects.Container, x: number, y: number, value: string, size: number, color: string, width: number, height: number, bold = false): void {
    if (!this.workspaceItemIntersectsViewport(y, height)) return;
    root.add(this.add.text(x, y, value, { fontFamily: 'system-ui, sans-serif', fontSize: `${size}px`, color, fontStyle: bold ? 'bold' : 'normal', lineSpacing: 3, wordWrap: { width } }));
  }
  private workspaceButton(root: Phaser.GameObjects.Container, x: number, y: number, label: string, onClick: () => void, tone: 'primary' | 'ghost' | 'danger', width: number, height: number, enabled = true, tutorialTarget?: TutorialTargetKey): void {
    if (!doesManagementControlIntersectViewport(y, height, this.getActiveWorkspaceLayout().viewport)) return;
    if (tutorialTarget !== undefined) this.registerTutorialTarget(tutorialTarget, root, {
      x: x - width / 2,
      y: y - height / 2,
      width,
      height,
    });
    root.add(new WorkspaceActionButton(this, x, y, {
      label,
      onClick,
      tone,
      width,
      height,
      enabled,
      inputClip: this.getManagementContentInputClip(),
    }));
  }
  private inventoryKindLabel(kind: string): string {
    return kind === 'furniture' ? '사무 가구' : kind === 'server-rack' ? '서버 랙' : kind === 'server' ? '서버 장비' : '장비';
  }
  private uiAssetPreviewPackages(): UiAssetPreviewPackages {
    return {
      facilityTiles: (this.registry.get(FACILITY_TILE_ATLAS_PACKAGE_REGISTRY_KEY) as FacilityTileAtlasPackage | undefined) ?? null,
      visualProduction: (this.registry.get(VISUAL_PRODUCTION_PACKAGE_REGISTRY_KEY) as VisualProductionPackage | undefined) ?? null,
      researchSeat: (this.registry.get(RESEARCH_SEAT_RUNTIME_PACKAGE_KEY) as ParsedBridgeBayRuntimePackage | undefined) ?? null,
      standalone: (this.registry.get(STANDALONE_RUNTIME_PACKAGE_REGISTRY_KEY) as ParsedStandaloneRuntimePackages | undefined) ?? null,
      personalPcDesk: (this.registry.get(PERSONAL_PC_DESK_PACKAGE_REGISTRY_KEY) as PersonalPcDeskPackage | undefined) ?? null,
      researchSeatAppearances: (this.registry.get(CHARACTER_APPEARANCE_RESEARCH_SEAT_REGISTRY_KEY) as CharacterAppearanceResearchSeatPackage | undefined) ?? null,
      characterThumbnails: (this.registry.get(CHARACTER_THUMBNAIL_PACKAGE_REGISTRY_KEY) as CharacterThumbnailPackage | undefined) ?? null,
    };
  }
  private runtimeAssetResolution(): RuntimeAssetResolution {
    return this.registry.get(RUNTIME_ASSET_RESOLUTION_KEY) === '2x' ? '2x' : '1x';
  }
  private applyRootTextQuality(root: Phaser.GameObjects.Container): void {
    applyTextRenderQuality(root, getSceneRenderQuality(this));
  }
  private button(root: Phaser.GameObjects.Container, x: number, y: number, label: string, onClick: () => void, tone: 'normal' | 'accent' | 'danger', width = 100, height = 28, enabled = true): void {
    const isContentButton = root === this.managementContent;
    if (isContentButton && !doesManagementControlIntersectViewport(y, height, this.getActiveWorkspaceLayout().viewport)) return;
    root.add(new Button(this, x, y, {
      label,
      onClick,
      tone,
      appearance: 'light',
      width,
      height,
      enabled,
      inputClip: isContentButton ? this.getManagementContentInputClip() : undefined,
    }));
  }
  private getWorkspaceViewportRectangle(): ViewportRectangle {
    const { workspace, viewport } = this.getActiveWorkspaceLayout();
    return {
      left: workspace.x,
      right: workspace.right,
      top: viewport.top,
      bottom: viewport.bottom,
    };
  }
  private getManagementContentInputClip(): ViewportRectangle {
    const viewport = this.getWorkspaceViewportRectangle();
    const contentOffsetX = this.managementContent?.x ?? 0;
    return {
      ...viewport,
      left: viewport.left - contentOffsetX,
      right: viewport.right - contentOffsetX,
    };
  }
  private clipContainerToViewport(container: Phaser.GameObjects.Container, viewport: ViewportRectangle, radius = 0): void {
    const maskShape = radius > 0
      ? this.add.graphics()
        .fillStyle(0xffffff, 1)
        .fillRoundedRect(
          viewport.left,
          viewport.top,
          viewport.right - viewport.left,
          viewport.bottom - viewport.top,
          radius,
        )
      : this.add.rectangle(
        (viewport.left + viewport.right) / 2,
        (viewport.top + viewport.bottom) / 2,
        viewport.right - viewport.left,
        viewport.bottom - viewport.top,
        0xffffff,
        1,
      );
    this.children.remove(maskShape);
    container.enableFilters();
    const mask = container.filters!.external.addMask(maskShape, false, this.cameras.main);
    mask.autoUpdate = false;
  }
  private managementContentHeight(view: OfficeGameDisplayModel): number {
    switch (this.tab) {
      case 'facility': return createFacilityWorkspaceLayout({
        facilityTemplateCount: view.facilityTemplates.length,
        releasableFacilityCount: view.facilities.filter((item) => item.releasable).length,
        hasSelectedItem: this.selectedItem !== null,
        purchasableItemCount: view.purchasableItems.length,
      }).contentHeight;
      case 'staff': return createStaffWorkspaceLayout({ candidateCount: view.workforce.candidates.length, researcherCount: view.workforce.researchers.length }).contentHeight;
      case 'model': return this.getActiveWorkspaceLayout().viewport.height;
      case 'campaign': return 140 + Math.ceil(view.campaign.templates.length / 2) * 106;
      case 'contracts': return 140 + view.contracts.boardIds.length * 132;
      case 'loans': return getLoanWorkspaceContentHeight(view.economy.loanTemplates.length);
      case 'overview': return 436 + Math.max(1, view.financeHistory.length) * 54;
      default: return 328;
    }
  }
}

function formatCustomerDemandAxisValue(value: number): string {
  return value.toLocaleString('en-US', { maximumFractionDigits: value >= 100 ? 0 : 1 });
}

function toCssColor(color: number): string {
  return `#${color.toString(16).padStart(6, '0')}`;
}
