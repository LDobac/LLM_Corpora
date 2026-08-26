import Phaser from 'phaser';
import { GAME_TEXT } from '../game/content/GameText';
import type { ParsedBridgeBayRuntimePackage } from '../game/assets/BridgeBayRuntimePackage';
import type { RuntimeAssetResolution } from '../game/assets/RuntimeAssetContract';
import { resolveRuntimeAssetRequestUrl } from '../game/assets/RuntimeAssetRequestUrl';
import { assertSha256 } from '../game/assets/RuntimeAssetIntegrity';
import { verifyAndReleaseRuntimeCacheEntry } from '../game/assets/RuntimeIntegrityCacheLifecycle';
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
import {
  RUNTIME_ITEM_ATLAS_PACKAGE_REGISTRY_KEY,
  type RuntimeItemAtlasPackage,
} from '../game/assets/RuntimeItemAtlasPackage';
import { resolveTutorialAiTutorLogo } from '../game/assets/TutorialAiTutorLogoPackage';
import { OFFICE_GAME_RUNTIME_KEY, RESEARCH_SEAT_RUNTIME_PACKAGE_KEY, RUNTIME_ASSET_RESOLUTION_KEY } from '../game/runtime/RegistryKeys';
import { GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../game/config';
import type {
  OfficeGameCommandResultEvent,
  OfficeGameDisplayModel,
  OfficeGameRuntime,
} from '../game/runtime/OfficeGameRuntime';
import type { ResearchRewardPresentation } from '../game/runtime/ResearchRewardPresentation';
import { isTutorialPassiveWaitStep } from '../game/domain/Tutorial';
import { GAME_HOURS_PER_DAY, STANDARD_RUNNING_GAME_SPEEDS } from '../game/domain/GameTime';
import { Button } from '../ui/Button';
import { CustomerSocialActivityFeedback, CustomerSocialFeedLauncher, CustomerSocialFeedPanel } from '../ui/CustomerSocialFeed';
import {
  CUSTOMER_SOCIAL_ACTIVITY_ANIMATION,
  createCustomerSocialActivityFeedback,
  createCustomerSocialActivitySnapshot,
  getCustomerSocialActivitySwayEndX,
  type CustomerSocialActivityFeedbackPresentation,
  type CustomerSocialActivitySnapshot,
} from '../ui/CustomerSocialActivityPresentation';
import {
  createDeveloperCheatButtonLayout,
  DEVELOPER_CHEAT_CASH_PRESETS,
  DEVELOPER_CHEAT_TIME_SPEEDS,
  DEVELOPER_FULL_RESET_COPY,
  getNextDeveloperFullResetState,
  type DeveloperFullResetState,
} from '../ui/DeveloperCheatPresentation';
import {
  createCustomerSocialControlsVisibility,
  createCustomerSocialFeedHistory,
  createCustomerSocialFeedPresentation,
  getReconciledCustomerSocialFeedReadKeys,
  getNextCustomerSocialFeedState,
  hasUnreadCustomerSocialFeedPosts,
  shouldCloseCustomerSocialFeedFromEmptyPointer,
  type CustomerSocialFeedState,
} from '../ui/CustomerSocialFeedPresentation';
import { DockButton } from '../ui/DockButton';
import { FacilitySelectorButton } from '../ui/FacilitySelectorButton';
import { createFacilitySelectorPresentation } from '../ui/FacilitySelectorPresentation';
import {
  createStatusBarPresentation,
  createStatusBarInputFromDisplayModel,
  CASH_STATUS_DETAILS_BOUNDS,
  CUSTOMER_STATUS_DETAILS_BOUNDS,
  CUSTOMER_SERVER_USAGE_BAR_LAYOUT,
  getOverlayChromeLayout,
  getLeftRailMenuItemLayout,
  getLeftRailSeparatorLayouts,
  getManagementTabForOfficeSelection,
  getPrimaryMenuShortcut,
  getPrimaryMenuForManagementTab,
  getWorkspaceTransition,
  getWorkspaceLayoutForMenu,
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
  createCalendarLoanProductsById,
  createCalendarOverlayPresentation,
  moveCalendarMonth,
  toggleCalendarOverlay,
  type CalendarEventKind,
  type CalendarMonth,
} from '../ui/CalendarOverlayPresentation';
import { createCashUpkeepPresentation, getCashUpkeepWarningPulseAlpha } from '../ui/CashUpkeepPresentation';
import {
  FIXED_COST_WARNING_NOTIFICATION_MOTION,
  createFixedCostWarningSession,
  getFixedCostWarningNotificationExitDelay,
  getFixedCostWarningNotificationLayout,
  updateFixedCostWarningSession,
  type FixedCostWarningNotificationPresentation,
  type FixedCostWarningSession,
  type FixedCostWarningSnapshot,
} from '../ui/FixedCostWarningNotificationPresentation';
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
import { bindPointerClaimedAction } from '../ui/PointerClaimedAction';
import { playUiSound } from '../ui/UiSound';
import { createFinanceHistoryPresentation, type FinanceHistoryPresentation } from '../ui/FinanceHistoryPresentation';
import {
  createFinanceOverviewStatusPresentation,
  type FinanceOverviewStatusPresentation,
  type FinanceOverviewStatusTone,
} from '../ui/FinanceOverviewStatusPresentation';
import {
  createFinanceOverviewStatusLayout,
  type FinanceOverviewTextLayout,
} from '../ui/FinanceOverviewStatusLayout';
import {
  getCompactWorkspaceContentLayout,
  getFinanceHistoryRowLayout,
  getOverviewWorkspaceContentHeight,
  getResearchInspectorDetailsLayout,
  getResearchInspectorFlowLayout,
  getResearchInspectorScrollLimit,
  getResearchInspectorScrollOffsetAfterWheel,
  getWorkspaceBodySurfaceGeometry,
} from '../ui/CompactWorkspaceLayout';
import { ResearchNodeButton } from '../ui/ResearchNodeButton';
import { drawResearchEffectSymbol, getResearchEffectPalette } from '../ui/ResearchEffectVisual';
import {
  RESEARCH_CANVAS_ZOOM,
  RESEARCH_WORKSPACE_HEADER,
  createResearchInspectorPresentation,
  createResearchTreeLayout,
  getResearchConfirmationPanelHeight,
  getResearchCanvasFitZoom,
  getResearchCanvasZoomAfterWheel,
  isEndingResearchNode,
  moveResearchCanvasPan,
  resolveResearchCanvasViewPan,
  zoomResearchCanvasAtPoint,
  type ResearchCanvasPan,
} from '../ui/ResearchOverlayPresentation';
import {
  FINANCE_WORKSPACE_TABS,
  createFacilityLeaseLines,
  getSystemWorkspaceMeta,
  getWorkforceRerollAction,
} from '../ui/SystemWorkspacePresentation';
import {
  FACILITY_CONTRACT_CARD_LAYOUT,
  FACILITY_WORKSPACE_MIN_COLUMN_WIDTH,
  createCampaignWorkspaceLayout,
  createFacilityWorkspaceLayout,
  getCampaignActiveSummaryLayout,
  getResponsiveWorkspaceColumnCount,
  getSystemWorkspaceContentGrid,
  getSystemWorkspaceHeaderLayout,
  getSystemWorkspaceInnerLayout,
} from '../ui/SystemWorkspaceLayout';
import {
  createResearchDeskManagementPresentation,
  getNextAvailableResearcherId,
  getResearcherHireFailureMessage,
} from '../ui/ResearcherSeatAssignmentPresentation';
import { createResearchDeskManagementLayout } from '../ui/ResearchDeskManagementLayout';
import {
  createServerRackManagementPresentation,
  formatAvailableServerRackStartUs,
  requireServerRackCrossProjection,
} from '../ui/ServerRackManagementPresentation';
import {
  createServerRackFrontLayout,
  createServerRackInspectorContentLayout,
  createServerRackPopupChromePresentation,
  createServerRackPopupLayout,
  createServerRackRightListLayout,
  getServerRackDropCandidate,
  getServerRackDropPreviewSlots,
  getServerRackFrontViewport,
  getServerRackListScrollOffsetAfterWheel,
  getServerRackListScrollOffsetPreservingPurchaseAnchor,
  getServerRackPopupOpenOverlayState,
  type ServerRackFrontLayout,
  type ServerRackInstalledRange,
  type ServerRackRightListLayout,
} from '../ui/ServerRackManagementLayout';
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
import { bindServerRackDragInput } from './ServerRackDragInput';
import {
  createInsufficientCashAlertPresentation,
  getActionAlertLayout,
  resolveCommandResultActionAlert,
  type ActionAlertLayout,
  type ActionAlertPresentation,
} from '../ui/ActionAlertPresentation';
import {
  BANKRUPTCY_PRESENTATION_TIMING,
  createBankruptcyAnimationTimeline,
  createBankruptcyPresentation,
  getNextBankruptcyModalState,
  shouldStartBankruptcyPresentation,
  updateBankruptcyCrisisPresentationSession,
  type BankruptcyModalState,
} from '../ui/BankruptcyPresentation';
import { getClippedLocalRectangle, type ViewportRectangle } from '../ui/ViewportClipping';
import {
  RESEARCH_COMPLETION_NOTIFICATION_MOTION,
  createSingularityResearchCompletionNotificationPresentation,
  getResearchCompletionNotificationExitDelay,
  getResearchCompletionNotificationLayout,
  resolveCompletedResearchNotification,
  type ActiveResearchNotificationSource,
  type ResearchCompletionNotificationPresentation,
} from '../ui/ResearchCompletionNotificationPresentation';
import {
  getModelBlockUnlockModalLayout,
  getModelBlockUnlockPreviewLayout,
  resolveModelBlockUnlockPresentation,
  setModelBlockUnlockPresentationPage,
  type ModelBlockUnlockPresentation,
} from '../ui/ModelBlockUnlockPresentation';
import { getModelBlockGraphVisualPresentation } from '../ui/ModelBlockVisualPresentation';
import { createActionConfirmationLayout } from '../ui/ActionConfirmationLayout';
import {
  PAUSE_MENU_LAYOUT,
  createPauseMenuSession,
  getEscapeAction,
  getPauseMenuLayout,
  returnToMainMenuWithoutSaving,
  shouldHandleEscapeShortcut,
  type PauseMenuState,
} from '../ui/PauseMenuPresentation';
import {
  MAIN_MENU_EXIT_CONFIRMATION,
  PAUSE_MENU_HEADER,
  TERMINAL_STATE_HEADER,
  createActionConfirmationChromePresentation,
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
  assertMonitorMetaTextureDimensions,
  createMonitorMetaEndingPreloadPlan,
  type MonitorMetaEndingPreloadPlan,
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
  EndingAssetLoaderBatchLifecycle,
  EndingPresentationPreparation,
  createEndingAssetStagingPlan,
  type CancellableEndingAssetFile,
} from './EndingAssetPreparationLifecycle';
import {
  MONITOR_ENTRY_FADE_EASE,
  MONITOR_STATIC_REFRESH_MS,
  createMonitorScanlinePresentation,
  createMonitorStaticSequence,
  type MonitorStaticSequence,
  type InGameEntryTransitionData,
} from './MonitorPresentation';
import type { OfficeScene } from './OfficeScene';
import { resolveStarterRackTutorialTarget } from './OfficeTutorialTargetPresentation';
import { LatestFrameRenderRequest } from './LatestFrameRenderRequest';
import { PointerSafeRenderGate } from './PointerSafeRenderGate';
import { RuntimeHudLayers } from './RuntimeHudLayers';
import { SceneListenerLifecycle } from './SceneListenerLifecycle';
import { disposeUiSceneTransitionTween } from './UISceneLifecycle';
import {
  createFurniturePlacementItemId,
  createFurniturePlacementWorkspaceRestore,
  FURNITURE_PLACEMENT_COMPLETED_EVENT,
  getFurniturePlacementCompletionTransition,
  type FurniturePlacementCompletion,
  type FurniturePlacementWorkspaceRestore,
} from './FurniturePlacementFlow';
import { FACILITY_MOVE_TRANSITION, FacilityTransitionController, contractFacilityAndSelect } from './FacilityTransition';
import { EndingFacilitySequenceController } from './EndingFacilitySequence';
import { RESEARCH_EFFECT_FONT_SIZE } from './ResearchPresentation';
import {
  FACILITY_CARD_PREVIEW_THEME_STYLE,
  createCharacterCardPreview,
  createEquipmentCardPreview,
  createFacilityCardPreview,
  createServerCardPreview,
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
  getFinanceTabTutorialPanelLayout,
  isFinanceTabTutorialActive,
} from '../ui/FinanceTabTutorialPresentation';
import {
  createTutorialTutorPanelLayout,
  createTutorialTutorPresentation,
  getTutorialTutorPanelHeight,
  isTutorialTutorGuidanceActive,
  TUTORIAL_TUTOR_PANEL,
  type TutorialTutorPresentation,
} from '../ui/TutorialTutorPresentation';
import {
  createTutorialTutorTypingPresentation,
  TUTORIAL_TUTOR_TYPING,
} from '../ui/TutorialTutorTypingPresentation';
import { getCalendarOverlayLayout } from './CalendarOverlayLayout';
import { createLoanWorkspacePresentation, getLoanWorkspaceContentHeight } from '../ui/LoanWorkspacePresentation';
import {
  createModelApplyAlertPresentation,
  createModelStatTooltipPresentation,
  MODEL_GRAPH_CANVAS_RADIUS,
  MODEL_GRAPH_GRID_SIZE,
  MODEL_GRAPH_LIBRARY_CARD_HEIGHT,
  MODEL_GRAPH_LIBRARY_CARD_WIDTH,
  MODEL_GRAPH_LIBRARY_SCROLLBAR_HIT_HEIGHT,
  MODEL_GRAPH_LIBRARY_TITLE,
  MODEL_GRAPH_SUB_BLOCK_SIZE,
  MODEL_GRAPH_WORLD,
  MODEL_GRAPH_PORT_COMPATIBLE_RADIUS,
  MODEL_GRAPH_PORT_COMPATIBLE_STROKE_WIDTH,
  MODEL_GRAPH_PORT_RADIUS,
  MODEL_STAT_TOOLTIP_STYLE,
  clampModelGraphSubBlockDragPosition,
  createModelGraphCableGeometry,
  createModelGraphLibraryCardContentLayout,
  createModelGraphMainNodeContentLayout,
  createModelGraphMainNodeStatLines,
  createModelGraphSubBlockContentLayout,
  createModelGraphWorkspaceLayout,
  createModelStatusBarLayout,
  filterMainBlocksForSlot,
  filterSubBlocksForLibrary,
  getModelGraphCanvasClip,
  getModelGraphLibraryCardCenter,
  getModelGraphLibraryCardHitArea,
  getModelGraphLibraryClip,
  getModelGraphLibraryScrollAfterTrackPress,
  getModelGraphLibraryScrollIndicator,
  getModelGraphLibrarySelectionAfterCanvasGesture,
  getModelGraphLibraryScrollAfterWheel,
  getModelGraphLibraryWheelDelta,
  getModelGraphCanvasHint,
  getModelGraphCanvasHintTop,
  getModelApplyAlertLayout,
  getModelGraphSubBlockWorldPosition,
  getModelStatDeltaPresentation,
  getModelStatTooltipLayout,
  isModelGraphCanvasClick,
  isModelGraphMainBlockDropOnSelectedSlot,
  isPointInsideModelGraphRectangle,
  modelGraphPointToScreen,
  moveModelGraphPan,
  type ModelGraphMainNodeLayout,
  type ModelGraphPan,
  type ModelGraphRectangle,
  type ModelStatKey,
} from '../ui/ModelGraphWorkspacePresentation';
import {
  WorkspaceMotionController,
  applyWorkspaceMotionFollowerFrame,
  type WorkspaceMotionFollower,
  type WorkspaceMotionRun,
} from '../ui/WorkspaceMotion';

export const SIMULATION_PULSE_MILLISECONDS = 250;

const DATE_CONTROL_BOUNDS = { x: 10, y: 10, width: 168, height: 60 } as const;
const STATUS_BAR_MODEL_BASE_BOUNDS = { ...STATUS_BAR_METRIC_LAYOUT.model, y: 10, height: 60 } as const;
const MODEL_STATUS_DETAILS_BOUNDS = { x: 190, y: 78, width: 380, height: 208 } as const;
const RESEARCH_WORKFORCE_BASE_BOUNDS = { ...STATUS_BAR_METRIC_LAYOUT['research-workforce'], y: 10, height: 60 } as const;
const RESEARCH_PROGRESS_BAR_LAYOUT = {
  left: RESEARCH_WORKFORCE_BASE_BOUNDS.x + 30,
  width: RESEARCH_WORKFORCE_BASE_BOUNDS.width - 46,
  centerY: 55,
  height: 7,
} as const;
const ACTIVE_RESEARCH_TEXT_LAYOUT = {
  topY: 14,
  bottomY: 30,
  percentReservedWidth: 38,
} as const;
const CALENDAR_OVERLAY_LAYOUT = { x: 88, y: 78, width: 330, height: 348 } as const;
const OVERLAY_CHROME_LAYOUT = getOverlayChromeLayout(GAME_WIDTH, GAME_HEIGHT);
const CUSTOMER_SOCIAL_LAUNCHER_LAYOUT = createCustomerSocialFeedPresentation(GAME_WIDTH, GAME_HEIGHT).launcher;
const SERVER_RACK_POPUP_LAYOUT = createServerRackPopupLayout({
  statusBarBottom: OVERLAY_CHROME_LAYOUT.statusBar.bottom,
  leftRailRight: OVERLAY_CHROME_LAYOUT.leftRail.right,
  socialLauncherLeft: CUSTOMER_SOCIAL_LAUNCHER_LAYOUT.x - CUSTOMER_SOCIAL_LAUNCHER_LAYOUT.width / 2,
  socialLauncherTop: CUSTOMER_SOCIAL_LAUNCHER_LAYOUT.y - CUSTOMER_SOCIAL_LAUNCHER_LAYOUT.height / 2,
});

const SERVER_RACK_DROP_COLORS = {
  valid: 0x38c8f4,
  invalid: 0xbd5964,
  emptySlot: 0x162638,
  slotLine: 0x3b536a,
  installed: 0x2b6fa8,
  selected: 0x38c8f4,
} as const;

const SERVER_RACK_CARD_LAYOUT = {
  previewLeftInset: 7,
  previewTopInset: 4,
  previewWidth: 52,
  previewHeight: 52,
  contentLeftInset: 70,
  contentActionGap: 8,
  titleTopInset: 8,
  metricsTopInset: 27,
  actionRightInset: 6,
  purchaseActionWidth: 104,
  ownedActionWidth: 62,
  actionHeight: 32,
  cornerRadius: 10,
} as const;

const SERVER_RACK_INSPECTOR_HEADING_LAYOUT = {
  subtextGap: 8,
  subtextTopOffset: 3,
} as const;

const CALENDAR_EVENT_COLOR: Readonly<Record<CalendarEventKind, number>> = {
  'monthly-upkeep': UI_THEME.color.warning,
  'loan-interest': UI_THEME.color.primary600,
  'loan-maturity': UI_THEME.color.danger,
  'public-demand-event': UI_THEME.color.accentCyan,
};

interface OfficeSelection {
  readonly label: string;
  readonly facilityId: string;
  readonly itemId?: string;
  readonly researcherId?: string;
  readonly serverItemId?: string;
}

interface ResearchCanvasDrag {
  readonly pointerId: number;
  readonly downTime: number;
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
  readonly downTime: number;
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

interface PointerPressClaim {
  readonly id: number;
  readonly downTime: number;
}

interface PendingServerPurchaseAnchor {
  readonly definitionId: string;
  readonly previousLayout: ServerRackRightListLayout;
}

interface ActiveEndingMonitorPlan {
  readonly stable: MonitorMetaEndingPreloadPlan;
  readonly staging: MonitorMetaEndingPreloadPlan;
}

interface RuntimeHudVolatileInput {
  readonly condition: string;
  readonly onDisable?: () => void;
}

type ServerRackManagementView = NonNullable<ReturnType<typeof createServerRackManagementPresentation>>;
type ServerRackInstalledDisplay = ServerRackManagementView['installedServers'][number];

export class UIScene extends Phaser.Scene {
  private runtime!: OfficeGameRuntime;
  private root?: Phaser.GameObjects.Container;
  private runtimeHudRoot?: Phaser.GameObjects.Container;
  private runtimeHudTooltipRoot?: Phaser.GameObjects.Container;
  private runtimeHudLayers?: RuntimeHudLayers<Phaser.GameObjects.Container>;
  private readonly runtimeHudConditionalInputGroups = new Map<string, readonly Phaser.GameObjects.GameObject[]>();
  private readonly runtimeHudVolatileInputs = new Map<Phaser.GameObjects.GameObject, RuntimeHudVolatileInput>();
  private readonly runtimeHudInputObjects = new Set<Phaser.GameObjects.GameObject>();
  private readonly runtimeHudBoundaryReleasePointers = new Map<string, PointerPressClaim>();
  private readonly runtimeHudRefreshRequest = new LatestFrameRenderRequest<OfficeGameDisplayModel>();
  private activeFacilityId: string | null = null;
  private tab: ManagementTab = 'overview';
  private workspaceOpen = false;
  private workspaceVisualRoot?: Phaser.GameObjects.Container;
  private workspaceMotionTween?: Phaser.Tweens.Tween;
  private workspaceMotionInputBlocker?: Phaser.GameObjects.Rectangle;
  private lastRenderedWorkspaceOpen = false;
  private readonly workspaceCloseCallbacks: Array<() => void> = [];
  private readonly workspaceMotionFollowers: WorkspaceMotionFollower[] = [];
  private readonly workspaceMotion = new WorkspaceMotionController<Phaser.GameObjects.Container>((target, frame) => {
    target.setPosition(frame.x, 0).setAlpha(frame.alpha);
    this.workspaceMotionFollowers.forEach((follower) => {
      applyWorkspaceMotionFollowerFrame(follower, frame.x);
    });
  });
  private furniturePlacementWorkspaceRestore: FurniturePlacementWorkspaceRestore | null = null;
  private tutorialResearchSeatItemId: string | null = null;
  private calendarOpen = false;
  private calendarMonth: CalendarMonth | null = null;
  private modelStatusInteractionState: ModelStatusInteractionState = createModelStatusInteractionState();
  private cashStatusInteractionState: CashStatusInteractionState = createCashStatusInteractionState();
  private cashUpkeepText?: Phaser.GameObjects.Text;
  private cashUpkeepFlashing = false;
  private customerStatusInteractionState: CustomerStatusInteractionState = createCustomerStatusInteractionState();
  private selectedResearchId: string | null = null;
  private researchInspectorContentId: string | null = null;
  private researchInspectorScroll = 0;
  private researchInspectorScrollLimit = 0;
  private researchInspectorViewport: { x: number; y: number; width: number; height: number } | null = null;
  private researchInspectorBounds: { x: number; y: number; width: number; height: number } | null = null;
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
  private researcherSeatPopupItemId: string | null = null;
  private researcherSeatPopupFailure: string | null = null;
  private serverRackPopupItemId: string | null = null;
  private serverRackPopupScroll = 0;
  private selectedInstalledServerItemId: string | null = null;
  private movingServerItemId: string | null = null;
  private serverRackMoveTargetRackItemId: string | null = null;
  private pendingServerPurchaseAnchor: PendingServerPurchaseAnchor | null = null;
  private nextGeneratedId = 1;
  private managementScroll = 0;
  private managementContent?: Phaser.GameObjects.Container;
  private customerSocialFeedState: CustomerSocialFeedState = 'closed';
  private customerSocialFeedScrollOffset = 0;
  private readonly readCustomerSocialPostKeys = new Set<string>();
  private customerSocialActivitySnapshot: CustomerSocialActivitySnapshot | null = null;
  private readonly customerSocialActivityEffects = new Set<CustomerSocialActivityFeedback>();
  private cheatPanelOpen = false;
  private developerFullResetState: DeveloperFullResetState = 'idle';
  private pauseMenu: PauseMenuState = 'closed';
  private resumeOnPauseMenuClose = false;
  private unsubscribe?: () => void;
  private unsubscribeCommandResults?: () => void;
  private lastRenderedStatus: OfficeGameDisplayModel['status'] | null = null;
  private bankruptcyModalState: BankruptcyModalState = 'animating';
  private bankruptcyFinalizationState: 'idle' | 'saving' | 'failed' = 'idle';
  private bankruptcyAnimationTimer?: Phaser.Time.TimerEvent;
  private readonly bankruptcyAnimationTargets = new Set<Phaser.GameObjects.GameObject>();
  private lastBankruptcyCrisisKey: string | null = null;
  private bankruptcyGameplayInputLocked = false;
  private bankruptcyOfficeInputRestoreEnabled = true;
  private bankruptcyFinalizationRunToken = 0;
  private readonly renderGate = new PointerSafeRenderGate();
  private simulationPulseTimer?: Phaser.Time.TimerEvent;
  private tutorialStartTimer?: Phaser.Time.TimerEvent;
  private tutorialTutorTypingTimer?: Phaser.Time.TimerEvent;
  private tutorialTutorTypingText?: Phaser.GameObjects.Text;
  private tutorialTutorTypingStreamKey: string | null = null;
  private tutorialTutorTypingSourceText = '';
  private tutorialTutorTypingStartedAt = 0;
  private readonly tutorialTargets = new Map<TutorialTargetKey, TutorialRectangle>();
  private readonly tutorialSpotlightOutlines = new Set<Phaser.GameObjects.Graphics>();
  private readonly tutorialSpotlightPulse = { ...getTutorialSpotlightPulse(0) };
  private tutorialSpotlightPulseActive = false;
  private endingStaticTimer?: Phaser.Time.TimerEvent;
  private endingUiExitRoot?: Phaser.GameObjects.Container;
  private researchCompletionNotificationRoot?: Phaser.GameObjects.Container;
  private researchCompletionDismissTimer?: Phaser.Time.TimerEvent;
  private researchCompletionExitActive = false;
  private fixedCostWarningSession?: FixedCostWarningSession;
  private readonly fixedCostWarningNotificationQueue: FixedCostWarningNotificationPresentation[] = [];
  private fixedCostWarningNotificationRoot?: Phaser.GameObjects.Container;
  private fixedCostWarningDismissTimer?: Phaser.Time.TimerEvent;
  private fixedCostWarningExitActive = false;
  private modelBlockUnlockPopupRoot?: Phaser.GameObjects.Container;
  private modelBlockUnlockPresentation: ModelBlockUnlockPresentation | null = null;
  private modelBlockUnlockPageIndex = 0;
  private actionAlertRoot?: Phaser.GameObjects.Container;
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
  private endingPresentationPreparation = new EndingPresentationPreparation();
  private endingMonitorLoadGeneration = 0;
  private endingMonitorPlan?: ActiveEndingMonitorPlan;
  private cancelEndingMonitorLoader?: () => void;
  private readonly officeSelectionListenerLifecycle = new SceneListenerLifecycle();
  private seatedCharacterHoverRoot?: Phaser.GameObjects.Container;
  private entryFadeInDurationMs = 0;
  private facilityTransition?: FacilityTransitionController;

  constructor() { super(SCENE_KEYS.ui); }

  init(data: InGameEntryTransitionData = {}): void {
    this.workspaceMotionTween?.stop();
    this.workspaceMotionTween = undefined;
    this.workspaceMotion.detach();
    this.workspaceMotion.cancel();
    this.workspaceOpen = false;
    this.workspaceVisualRoot = undefined;
    this.workspaceMotionInputBlocker = undefined;
    this.workspaceMotionFollowers.length = 0;
    this.lastRenderedWorkspaceOpen = false;
    this.workspaceCloseCallbacks.length = 0;
    this.root = undefined;
    this.runtimeHudRoot = undefined;
    this.runtimeHudTooltipRoot = undefined;
    this.runtimeHudLayers = undefined;
    this.runtimeHudConditionalInputGroups.clear();
    this.runtimeHudVolatileInputs.clear();
    this.runtimeHudInputObjects.clear();
    this.runtimeHudBoundaryReleasePointers.clear();
    this.runtimeHudRefreshRequest.cancel();
    this.lastRenderedStatus = null;
    this.bankruptcyModalState = 'animating';
    this.bankruptcyFinalizationState = 'idle';
    this.bankruptcyAnimationTimer = undefined;
    this.bankruptcyAnimationTargets.clear();
    this.lastBankruptcyCrisisKey = null;
    this.bankruptcyGameplayInputLocked = false;
    this.bankruptcyOfficeInputRestoreEnabled = true;
    this.bankruptcyFinalizationRunToken += 1;
    this.pauseMenu = 'closed';
    this.furniturePlacementWorkspaceRestore = null;
    this.tutorialResearchSeatItemId = null;
    this.calendarOpen = false;
    this.calendarMonth = null;
    this.modelStatusInteractionState = createModelStatusInteractionState();
    this.cashStatusInteractionState = createCashStatusInteractionState();
    this.cashUpkeepText = undefined;
    this.cashUpkeepFlashing = false;
    this.customerStatusInteractionState = createCustomerStatusInteractionState();
    this.customerSocialFeedState = 'closed';
    this.customerSocialFeedScrollOffset = 0;
    this.readCustomerSocialPostKeys.clear();
    this.customerSocialActivitySnapshot = null;
    this.customerSocialActivityEffects.clear();
    this.cheatPanelOpen = false;
    this.developerFullResetState = 'idle';
    this.researchInspectorContentId = null;
    this.researchInspectorScroll = 0;
    this.researchInspectorScrollLimit = 0;
    this.researchInspectorViewport = null;
    this.researchInspectorBounds = null;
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
    this.researcherSeatPopupFailure = null;
    this.serverRackPopupItemId = null;
    this.serverRackPopupScroll = 0;
    this.selectedInstalledServerItemId = null;
    this.movingServerItemId = null;
    this.serverRackMoveTargetRackItemId = null;
    this.pendingServerPurchaseAnchor = null;
    this.resumeOnPauseMenuClose = false;
    this.simulationPulseTimer = undefined;
    this.tutorialStartTimer = undefined;
    this.tutorialTutorTypingTimer = undefined;
    this.tutorialTutorTypingText = undefined;
    this.tutorialTutorTypingStreamKey = null;
    this.tutorialTutorTypingSourceText = '';
    this.tutorialTutorTypingStartedAt = 0;
    this.tutorialTargets.clear();
    this.tutorialSpotlightOutlines.clear();
    this.tutorialSpotlightPulse.scale = TUTORIAL_SPOTLIGHT_PULSE.minScale;
    this.tutorialSpotlightPulse.alpha = TUTORIAL_SPOTLIGHT_PULSE.minAlpha;
    this.tutorialSpotlightPulseActive = false;
    this.endingStaticTimer = undefined;
    this.endingUiExitRoot = undefined;
    this.researchCompletionNotificationRoot = undefined;
    this.researchCompletionDismissTimer = undefined;
    this.researchCompletionExitActive = false;
    this.fixedCostWarningSession = undefined;
    this.fixedCostWarningNotificationQueue.length = 0;
    this.fixedCostWarningNotificationRoot = undefined;
    this.fixedCostWarningDismissTimer = undefined;
    this.fixedCostWarningExitActive = false;
    this.modelBlockUnlockPopupRoot = undefined;
    this.modelBlockUnlockPresentation = null;
    this.modelBlockUnlockPageIndex = 0;
    this.actionAlertRoot = undefined;
    this.lastActiveResearchNotificationSource = null;
    this.endingStaticSequences.length = 0;
    this.endingTimers.length = 0;
    this.endingActive = false;
    this.endingPreparationActive = false;
    this.endingCompletionDispatched = false;
    this.endingFadeOutActive = false;
    this.endingFacilitySequence = undefined;
    this.endingFlowRunToken = this.endingFlowRuns.beginRun();
    this.endingPresentationPreparation = new EndingPresentationPreparation();
    this.endingMonitorPlan = undefined;
    this.cancelEndingMonitorLoader = undefined;
    this.seatedCharacterHoverRoot = undefined;
    this.entryFadeInDurationMs = data.entryFadeInDurationMs ?? 0;
    this.facilityTransition = undefined;
  }

  create(): void {
    this.runtime = this.registry.get(OFFICE_GAME_RUNTIME_KEY) as OfficeGameRuntime;
    const initialView = this.runtime.getDisplayModel();
    this.customerSocialActivitySnapshot = createCustomerSocialActivitySnapshot(initialView.customers);
    this.fixedCostWarningSession = createFixedCostWarningSession(createFixedCostWarningSnapshot(initialView));
    configureSceneLogicalViewport(this);
    const entryFadeActive = this.entryFadeInDurationMs > 0;
    this.input.enabled = !entryFadeActive;
    this.cameras.main.setAlpha(entryFadeActive ? 0 : 1);
    const office = this.scene.get(SCENE_KEYS.office) as OfficeScene;
    this.facilityTransition = new FacilityTransitionController({
      setInputEnabled: (enabled) => {
        this.input.enabled = enabled;
        if (this.bankruptcyGameplayInputLocked) {
          this.bankruptcyOfficeInputRestoreEnabled = enabled;
          office.input.enabled = false;
        } else {
          office.input.enabled = enabled;
        }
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
      () => office.events.on(FURNITURE_PLACEMENT_COMPLETED_EVENT, this.handleFurniturePlacementCompleted),
      () => office.events.off(FURNITURE_PLACEMENT_COMPLETED_EVENT, this.handleFurniturePlacementCompleted),
    );
    this.officeSelectionListenerLifecycle.bind(
      () => office.events.on(SEATED_CHARACTER_HOVER_EVENT, this.handleSeatedCharacterHover),
      () => office.events.off(SEATED_CHARACTER_HOVER_EVENT, this.handleSeatedCharacterHover),
    );
    this.officeSelectionListenerLifecycle.bind(
      () => office.events.on(SEATED_CHARACTER_HOVER_CLEAR_EVENT, this.clearSeatedCharacterHover),
      () => office.events.off(SEATED_CHARACTER_HOVER_CLEAR_EVENT, this.clearSeatedCharacterHover),
    );
    this.lastActiveResearchNotificationSource = this.getActiveResearchNotificationSource(initialView);
    this.unsubscribe = this.runtime.subscribe(() => this.handleRuntimeNotification());
    this.unsubscribeCommandResults = this.runtime.subscribeCommandResults(this.handleCommandResult);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.dispose());
    this.input.keyboard?.on('keydown-ESC', this.handleEscape, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.input.keyboard?.off('keydown-ESC', this.handleEscape, this));
    this.input.keyboard?.on('keydown', this.handlePrimaryMenuShortcut, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.input.keyboard?.off('keydown', this.handlePrimaryMenuShortcut, this));
    this.input.keyboard?.addCapture('SPACE');
    this.input.keyboard?.on('keydown-SPACE', this.handleTimeToggle, this);
    this.input.on('pointerup', this.handlePointerRelease, this);
    this.input.on('pointerupoutside', this.handlePointerReleaseOutside, this);
    this.input.on('pointerdown', this.handleCustomerSocialFeedEmptyPointerDown, this);
    this.input.on('pointermove', this.handleResearchCanvasPointerMove, this);
    this.input.on('pointermove', this.handleModelCanvasPointerMove, this);
    this.input.on('pointermove', this.handleModelStatusPointerMove, this);
    this.input.on('pointermove', this.handleCashStatusPointerMove, this);
    this.input.on('pointermove', this.handleCustomerStatusPointerMove, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.off('pointermove', this.handleResearchCanvasPointerMove, this);
      this.input.off('pointermove', this.handleModelCanvasPointerMove, this);
      this.input.off('pointermove', this.handleModelStatusPointerMove, this);
      this.input.off('pointermove', this.handleCashStatusPointerMove, this);
      this.input.off('pointermove', this.handleCustomerStatusPointerMove, this);
      this.input.off('pointerup', this.handlePointerRelease, this);
      this.input.off('pointerupoutside', this.handlePointerReleaseOutside, this);
      this.input.off('pointerdown', this.handleCustomerSocialFeedEmptyPointerDown, this);
    });
    this.input.on('wheel', (pointer: Phaser.Input.Pointer, _objects: unknown, dx: number, dy: number) => {
      if (this.workspaceMotion.activeMode !== null) {
        this.input.stopPropagation();
        return;
      }
      if (this.modelBlockUnlockPresentation !== null) {
        this.input.stopPropagation();
        return;
      }
      if (this.runtime.getDisplayModel().status === 'bankruptcy-pending') {
        this.input.stopPropagation();
        return;
      }
      const logicalPointer = getLogicalPointerPosition(pointer, this.cameras.main);
      if (this.serverRackPopupItemId !== null) {
        this.input.stopPropagation();
        const viewport = SERVER_RACK_POPUP_LAYOUT.rightListViewport;
        const pointerInsideList = logicalPointer.x >= viewport.x
          && logicalPointer.x <= viewport.x + viewport.width
          && logicalPointer.y >= viewport.y
          && logicalPointer.y <= viewport.y + viewport.height;
        if (pointerInsideList) {
          const listLayout = this.createServerRackPopupRightListLayout(
            this.runtime.getDisplayModel(),
            this.serverRackPopupScroll,
          );
          if (listLayout !== null) {
            const nextScroll = getServerRackListScrollOffsetAfterWheel(
              listLayout.offset,
              dy,
              listLayout.maxOffset,
            );
            if (nextScroll !== this.serverRackPopupScroll) {
              this.serverRackPopupScroll = nextScroll;
              this.render();
            }
          }
        }
        return;
      }
      if (!this.workspaceOpen) return;
      if (this.tab === 'research') {
        const inspectorBounds = this.researchInspectorBounds;
        if (inspectorBounds !== null && captureWheelInBounds(this.input, logicalPointer, inspectorBounds)) {
          const inspectorViewport = this.researchInspectorViewport;
          const pointerInsideDetails = inspectorViewport !== null
            && logicalPointer.x >= inspectorViewport.x
            && logicalPointer.x <= inspectorViewport.x + inspectorViewport.width
            && logicalPointer.y >= inspectorViewport.y
            && logicalPointer.y <= inspectorViewport.y + inspectorViewport.height;
          if (pointerInsideDetails) {
            const nextScroll = getResearchInspectorScrollOffsetAfterWheel(
              this.researchInspectorScroll,
              dy,
              this.researchInspectorScrollLimit,
            );
            if (nextScroll !== this.researchInspectorScroll) {
              this.researchInspectorScroll = nextScroll;
              this.render();
            }
          }
          return;
        }
        const viewport = this.getResearchTreeViewport();
        if (!captureWheelInBounds(this.input, logicalPointer, viewport)) return;
        const layout = createResearchTreeLayout(this.runtime.getDisplayModel().research.tree, viewport);
        this.ensureResearchCanvasPan(layout, viewport);
        const minimumZoom = getResearchCanvasFitZoom(this.researchCanvasLayoutSize, viewport);
        const nextZoom = getResearchCanvasZoomAfterWheel(this.researchZoom, dy, minimumZoom);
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
        const model = this.runtime.getDisplayModel().model;
        const selectedSlot = this.selectedModelMainSlotId === null
          ? undefined
          : requireModelGraphProjectionReference(
              model.editing.slots.find((slot) => slot.id === this.selectedModelMainSlotId),
              `selected main slot '${this.selectedModelMainSlotId}'`,
            );
        const cardCount = selectedSlot === undefined
          ? filterSubBlocksForLibrary(model.availableBlocks).length
          : filterMainBlocksForSlot(model.availableBlocks, selectedSlot.id).length;
        const libraryWheelDelta = getModelGraphLibraryWheelDelta(dx, dy);
        this.modelLibraryScroll = getModelGraphLibraryScrollAfterWheel(
          this.modelLibraryScroll,
          libraryWheelDelta,
          library,
          cardCount,
        );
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
          this.entryFadeInDurationMs = 0;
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
        this.updateCashUpkeepPulse();
        if (!this.endingActive) this.runtime.dispatch({ type: 'simulation/advance-real-time', elapsedRealMilliseconds: SIMULATION_PULSE_MILLISECONDS });
      },
    });
    this.scheduleTutorialStart();
  }

  private updateCashUpkeepPulse(): void {
    if (!this.cashUpkeepFlashing || this.cashUpkeepText?.active !== true) return;
    this.cashUpkeepText.setAlpha(getCashUpkeepWarningPulseAlpha(this.time.now));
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

  private isBlockingTutorialGuidanceActive(view: OfficeGameDisplayModel): boolean {
    return isTutorialTutorGuidanceActive({
      gameplayActive: view.status === 'active',
      startTutorialActive: view.tutorial.status === 'active'
        && !isTutorialPassiveWaitStep(view.tutorial.step),
      promotionTutorialActive: view.promotionTutorial.status === 'active'
        && this.workspaceOpen
        && this.tab === 'campaign',
      financeTutorialActive: this.workspaceOpen
        && isFinanceTabTutorialActive(this.tab, view.financeTabTutorials),
    });
  }

  private render(force = false): void {
    const view = this.runtime.getDisplayModel();
    if (view.status !== 'active') this.clearFixedCostWarningNotifications();
    if (view.status !== 'active' && this.modelBlockUnlockPresentation !== null) {
      this.clearModelBlockUnlockPopup();
    }
    const previousStatus = this.lastRenderedStatus;
    const tutorialGuidanceActive = this.isBlockingTutorialGuidanceActive(view);
    if (tutorialGuidanceActive && isCustomerStatusDetailsVisible(this.customerStatusInteractionState)) {
      this.customerStatusInteractionState = updateCustomerStatusInteractionState(
        this.customerStatusInteractionState,
        { type: 'dismiss-details' },
      );
    }
    if (this.workspaceOpen || this.researcherSeatPopupItemId !== null || this.serverRackPopupItemId !== null || this.pauseMenu !== 'closed' || view.pendingConfirmation !== null) {
      this.clearSeatedCharacterHover();
    }
    const shouldStartEnding = shouldStartEndingPresentation(previousStatus, view.status);
    const shouldStartBankruptcy = shouldStartBankruptcyPresentation(previousStatus, view.status);
    if (view.status === 'bankruptcy-pending' || view.status === 'bankrupt') {
      this.lockOfficeGameplayInput();
    }
    if (view.status === 'bankruptcy-pending') {
      const crisis = view.economy.bankruptcy;
      if (crisis !== null) {
        if (shouldStartBankruptcy) {
          if (crisis.reason === 'monthly-upkeep') playUiSound(this, 'fixed-cost-warning');
          this.prepareBankruptcyPresentation();
        }
        const nextSession = updateBankruptcyCrisisPresentationSession({
          crisisKey: this.lastBankruptcyCrisisKey,
          modalState: this.bankruptcyModalState,
        }, crisis);
        if (nextSession.modalState !== this.bankruptcyModalState) {
          this.bankruptcyFinalizationState = 'idle';
        }
        this.bankruptcyModalState = nextSession.modalState;
        this.lastBankruptcyCrisisKey = nextSession.crisisKey;
      } else {
        this.lastBankruptcyCrisisKey = null;
      }
    } else {
      this.lastBankruptcyCrisisKey = null;
    }
    if (view.status === 'ending') {
      this.lastRenderedStatus = view.status;
      if (shouldStartEnding && !this.endingActive && !this.endingPreparationActive) this.prepareEndingPresentation();
      return;
    }
    if (this.endingActive) return;
    const renderAction = force ? 'rebuild' : this.renderGate.request(this.hasPrimaryPointerDown());
    if (renderAction === 'refresh-passive') {
      this.requestRuntimeHudRefresh(view);
      return;
    }
    this.cancelRuntimeHudRefresh();
    this.alignTutorialWorkspace(view);
    const shouldStartWorkspaceEntrance = this.workspaceOpen
      && !this.lastRenderedWorkspaceOpen
      && this.workspaceMotion.activeMode !== 'exit';
    this.lastRenderedWorkspaceOpen = this.workspaceOpen;
    this.lastRenderedStatus = view.status;
    this.clearBankruptcyAnimation();
    this.tutorialSpotlightOutlines.clear();
    this.runtimeHudRoot = undefined;
    this.runtimeHudTooltipRoot = undefined;
    this.runtimeHudLayers = undefined;
    this.runtimeHudConditionalInputGroups.clear();
    this.runtimeHudVolatileInputs.clear();
    this.runtimeHudInputObjects.clear();
    this.workspaceMotion.detach(this.workspaceVisualRoot);
    this.workspaceVisualRoot = undefined;
    this.workspaceMotionInputBlocker = undefined;
    this.workspaceMotionFollowers.length = 0;
    this.researchInspectorScrollLimit = 0;
    this.researchInspectorViewport = null;
    this.researchInspectorBounds = null;
    this.cashUpkeepText = undefined;
    this.cashUpkeepFlashing = false;
    this.tutorialTutorTypingText = undefined;
    if (!tutorialGuidanceActive) this.clearTutorialTutorTyping();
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
    if (view.status === 'bankruptcy-pending') {
      this.renderBankruptcyPresentation(root, view);
      this.applyRootTextQuality(root);
      return;
    }
    this.unlockOfficeGameplayInput();
    if (!view.facilities.some((facility) => facility.id === this.activeFacilityId)) this.activeFacilityId = view.facilities[0]?.id ?? null;
    // This selector intentionally renders before Workspace surfaces so open panels occlude it.
    this.renderFacilitySelector(root, view);
    if (this.workspaceOpen) {
      this.renderWorkspaceBackdrop(root);
      const workspaceVisualRoot = this.add.container(0, 0);
      this.workspaceVisualRoot = workspaceVisualRoot;
      root.add(workspaceVisualRoot);
      if (this.tab === 'research') this.renderResearchWorkspace(workspaceVisualRoot, view);
      else this.renderSystemWorkspace(workspaceVisualRoot, view);
      this.workspaceMotion.attach(workspaceVisualRoot);
    }
    this.renderRuntimeHud(root, view);
    this.renderLeftRail(root);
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
    if (shouldStartWorkspaceEntrance) this.startWorkspaceMotion('enter');
    else if (this.workspaceMotion.activeMode !== null) this.ensureWorkspaceMotionInputBlocker();
  }

  private handleRuntimeNotification(): void {
    const view = this.runtime.getDisplayModel();
    const fixedCostWarningSnapshot = createFixedCostWarningSnapshot(view);
    const fixedCostWarningTransition = updateFixedCostWarningSession(
      this.fixedCostWarningSession ?? createFixedCostWarningSession(fixedCostWarningSnapshot),
      fixedCostWarningSnapshot,
    );
    this.fixedCostWarningSession = fixedCostWarningTransition.session;
    if (view.status === 'active' && fixedCostWarningTransition.playSound) {
      playUiSound(this, 'fixed-cost-warning');
    }
    if (view.status === 'active' && fixedCostWarningTransition.notifications.length > 0) {
      this.enqueueFixedCostWarningNotifications(fixedCostWarningTransition.notifications);
    }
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
    const previousActiveResearch = this.lastActiveResearchNotificationSource;
    const notification = resolveCompletedResearchNotification(
      previousActiveResearch,
      view.research.tree,
    );
    const modelUnlock = resolveModelBlockUnlockPresentation(
      previousActiveResearch,
      view.research.tree,
      view.model.availableBlocks,
    );
    this.lastActiveResearchNotificationSource = this.getActiveResearchNotificationSource(view);
    if (
      notification?.kind === 'standard'
      && view.status === 'active'
      && (!tutorialGuidanceActive || modelUnlock !== null)
    ) {
      playUiSound(this, 'research-complete');
      this.showResearchCompletionNotification(notification);
    }
    if (modelUnlock !== null && view.status === 'active') {
      this.showModelBlockUnlockPopup(modelUnlock);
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
      if (view.tutorial.status === 'active' && view.tutorial.step === 'start-next-research') {
        this.selectedResearchId = view.tutorialDefinition.nextResearchId;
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

  private readonly handleCommandResult = (event: OfficeGameCommandResultEvent): void => {
    const presentation = resolveCommandResultActionAlert(event.result);
    if (presentation === null) return;
    this.showActionAlertWithWarning(presentation);
  };

  private enqueueFixedCostWarningNotifications(
    notifications: readonly FixedCostWarningNotificationPresentation[],
  ): void {
    this.fixedCostWarningNotificationQueue.push(...notifications);
    this.showNextFixedCostWarningNotification();
  }

  private showNextFixedCostWarningNotification(): void {
    if (this.fixedCostWarningNotificationRoot !== undefined) return;
    const notification = this.fixedCostWarningNotificationQueue.shift();
    if (notification === undefined) return;
    playUiSound(this, 'fixed-cost-warning');
    this.showFixedCostWarningNotification(notification);
  }

  private showFixedCostWarningNotification(notification: FixedCostWarningNotificationPresentation): void {
    const layout = getFixedCostWarningNotificationLayout(GAME_WIDTH);
    const centerY = layout.top + layout.height / 2;
    const root = configureLogicalViewportLayer(
      this.add.container(layout.centerX, centerY + FIXED_COST_WARNING_NOTIFICATION_MOTION.enterOffsetY),
    )
      .setDepth(layout.depth)
      .setScale(FIXED_COST_WARNING_NOTIFICATION_MOTION.enterScale);
    this.fixedCostWarningNotificationRoot = root;
    this.fixedCostWarningExitActive = false;
    root.add(new OverlaySurface(this, 0, 0, layout.width, layout.height));

    const accent = this.add.graphics();
    accent.fillStyle(UI_THEME.color.warning, 1).fillRoundedRect(
      -layout.width / 2 + 5,
      -layout.height / 2 + 10,
      4,
      layout.height - 20,
      2,
    );
    root.add(accent);
    const textLeft = -layout.width / 2 + 20;
    root.add(this.add.text(textLeft, -layout.height / 2 + 10, notification.title, {
      fontFamily: UI_THEME.typography.fontFamily,
      fontSize: '14px',
      color: UI_THEME.text.danger,
      fontStyle: 'bold',
    }));
    root.add(this.add.text(textLeft, -layout.height / 2 + 39, notification.message, {
      fontFamily: UI_THEME.typography.fontFamily,
      fontSize: '11px',
      color: UI_THEME.text.body,
    }));
    root.add(new Button(this, layout.width / 2 - 20, -layout.height / 2 + 20, {
      label: '×',
      onClick: () => this.startFixedCostWarningNotificationExit(root, centerY),
      appearance: 'light',
      width: 28,
      height: 28,
      surfaceVisible: false,
      soundCue: false,
    }));
    this.applyRootTextQuality(root);
    this.tweens.add({
      targets: root,
      y: centerY,
      scaleX: 1,
      scaleY: 1,
      duration: FIXED_COST_WARNING_NOTIFICATION_MOTION.enterDurationMs,
      ease: 'Cubic.easeOut',
    });
    const dismissTimer = this.time.delayedCall(
      getFixedCostWarningNotificationExitDelay(notification.durationMs),
      () => {
        if (this.fixedCostWarningDismissTimer === dismissTimer) {
          this.startFixedCostWarningNotificationExit(root, centerY);
        }
      },
    );
    this.fixedCostWarningDismissTimer = dismissTimer;
  }

  private startFixedCostWarningNotificationExit(
    root: Phaser.GameObjects.Container,
    centerY: number,
  ): void {
    if (this.fixedCostWarningNotificationRoot !== root || this.fixedCostWarningExitActive) return;
    this.fixedCostWarningExitActive = true;
    this.fixedCostWarningDismissTimer?.remove(false);
    this.fixedCostWarningDismissTimer = undefined;
    this.tweens.killTweensOf(root);
    this.tweens.add({
      targets: root,
      y: centerY + FIXED_COST_WARNING_NOTIFICATION_MOTION.exitOffsetY,
      scaleX: FIXED_COST_WARNING_NOTIFICATION_MOTION.exitScale,
      scaleY: FIXED_COST_WARNING_NOTIFICATION_MOTION.exitScale,
      duration: FIXED_COST_WARNING_NOTIFICATION_MOTION.exitDurationMs,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        if (this.fixedCostWarningNotificationRoot !== root) return;
        this.clearFixedCostWarningNotification();
        this.showNextFixedCostWarningNotification();
      },
    });
  }

  private clearFixedCostWarningNotifications(): void {
    this.fixedCostWarningNotificationQueue.length = 0;
    this.clearFixedCostWarningNotification();
  }

  private clearFixedCostWarningNotification(): void {
    this.fixedCostWarningDismissTimer?.remove(false);
    this.fixedCostWarningDismissTimer = undefined;
    if (this.fixedCostWarningNotificationRoot !== undefined) {
      this.tweens.killTweensOf(this.fixedCostWarningNotificationRoot);
    }
    this.fixedCostWarningNotificationRoot?.destroy(true);
    this.fixedCostWarningNotificationRoot = undefined;
    this.fixedCostWarningExitActive = false;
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
    const centerY = layout.top + layout.height / 2;
    const root = configureLogicalViewportLayer(
      this.add.container(layout.centerX, centerY + RESEARCH_COMPLETION_NOTIFICATION_MOTION.enterOffsetY),
    )
      .setDepth(layout.depth)
      .setScale(RESEARCH_COMPLETION_NOTIFICATION_MOTION.enterScale);
    this.researchCompletionNotificationRoot = root;
    this.researchCompletionExitActive = false;
    root.add(new OverlaySurface(this, 0, 0, layout.width, layout.height));

    const textLeft = -layout.width / 2 + 18;
    root.add(this.add.text(textLeft, -layout.height / 2 + 10, notification.title, {
      fontFamily: UI_THEME.typography.fontFamily,
      fontSize: notification.kind === 'singularity' ? '15px' : '14px',
      color: UI_THEME.text.strong,
      fontStyle: 'bold',
    }));
    root.add(this.add.text(textLeft, -layout.height / 2 + 35, notification.message, {
      fontFamily: UI_THEME.typography.fontFamily,
      fontSize: '11px',
      color: UI_THEME.text.body,
    }));
    if (notification.dismissible) {
      root.add(new Button(this, layout.width / 2 - 20, -layout.height / 2 + 20, {
        label: '×',
        onClick: () => this.startResearchCompletionNotificationExit(root, centerY),
        appearance: 'light',
        width: 28,
        height: 28,
        surfaceVisible: false,
      }));
    }
    this.applyRootTextQuality(root);
    this.tweens.add({
      targets: root,
      y: centerY,
      scaleX: 1,
      scaleY: 1,
      duration: RESEARCH_COMPLETION_NOTIFICATION_MOTION.enterDurationMs,
      ease: 'Cubic.easeOut',
    });
    const dismissTimer = this.time.delayedCall(getResearchCompletionNotificationExitDelay(notification.durationMs), () => {
      if (this.researchCompletionDismissTimer === dismissTimer) {
        this.startResearchCompletionNotificationExit(root, centerY);
      }
    });
    this.researchCompletionDismissTimer = dismissTimer;
  }

  private startResearchCompletionNotificationExit(root: Phaser.GameObjects.Container, centerY: number): void {
    if (this.researchCompletionNotificationRoot !== root || this.researchCompletionExitActive) return;
    this.researchCompletionExitActive = true;
    this.researchCompletionDismissTimer?.remove(false);
    this.researchCompletionDismissTimer = undefined;
    this.tweens.killTweensOf(root);
    this.tweens.add({
      targets: root,
      y: centerY + RESEARCH_COMPLETION_NOTIFICATION_MOTION.exitOffsetY,
      scaleX: RESEARCH_COMPLETION_NOTIFICATION_MOTION.exitScale,
      scaleY: RESEARCH_COMPLETION_NOTIFICATION_MOTION.exitScale,
      duration: RESEARCH_COMPLETION_NOTIFICATION_MOTION.exitDurationMs,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        if (this.researchCompletionNotificationRoot === root) this.clearResearchCompletionNotification();
      },
    });
  }

  private clearResearchCompletionNotification(): void {
    this.researchCompletionDismissTimer?.remove(false);
    this.researchCompletionDismissTimer = undefined;
    if (this.researchCompletionNotificationRoot !== undefined) {
      this.tweens.killTweensOf(this.researchCompletionNotificationRoot);
    }
    this.researchCompletionNotificationRoot?.destroy(true);
    this.researchCompletionNotificationRoot = undefined;
    this.researchCompletionExitActive = false;
  }

  private showModelBlockUnlockPopup(presentation: ModelBlockUnlockPresentation): void {
    this.clearModelBlockUnlockPopup();
    this.researchCanvasDrag = null;
    this.modelCanvasDrag = null;
    this.modelConnectionDrag = null;
    this.clearSeatedCharacterHover();
    this.modelBlockUnlockPresentation = presentation;
    this.modelBlockUnlockPageIndex = presentation.pageIndex;
    this.renderModelBlockUnlockPopup();
  }

  private renderModelBlockUnlockPopup(): void {
    const storedPresentation = this.modelBlockUnlockPresentation;
    if (storedPresentation === null) return;
    const presentation = setModelBlockUnlockPresentationPage(
      storedPresentation,
      this.modelBlockUnlockPageIndex,
    );
    this.modelBlockUnlockPresentation = presentation;
    this.modelBlockUnlockPageIndex = presentation.pageIndex;
    this.modelBlockUnlockPopupRoot?.destroy(true);

    const layout = getModelBlockUnlockModalLayout(GAME_WIDTH, GAME_HEIGHT);
    const root = configureLogicalViewportLayer(this.add.container(0, 0)).setDepth(layout.depth);
    this.modelBlockUnlockPopupRoot = root;
    const backdrop = this.add.rectangle(
      layout.backdrop.centerX,
      layout.backdrop.centerY,
      layout.backdrop.width,
      layout.backdrop.height,
      UI_THEME.color.chrome950,
      layout.backdrop.alpha,
    ).setInteractive();
    const stopBackdropInput = (...args: unknown[]) => {
      const event = args[args.length - 1] as { stopPropagation?: () => void } | undefined;
      event?.stopPropagation?.();
    };
    backdrop.on('pointerdown', stopBackdropInput);
    backdrop.on('pointerup', stopBackdropInput);
    backdrop.on('pointermove', stopBackdropInput);
    root.add(backdrop);
    root.add(new OverlaySurface(
      this,
      layout.panel.centerX,
      layout.panel.centerY,
      layout.panel.width,
      layout.panel.height,
      'workspace',
    ));

    root.add(this.add.text(layout.header.left, layout.header.top, presentation.title, {
      fontFamily: UI_THEME.typography.fontFamily,
      fontSize: '22px',
      color: UI_THEME.text.strong,
      fontStyle: 'bold',
    }));
    root.add(this.add.text(
      layout.header.left,
      layout.header.top + 32,
      GAME_TEXT.research.blockUnlockRewardTitle(presentation.researchLabel, presentation.pages.length),
      {
        fontFamily: UI_THEME.typography.fontFamily,
        fontSize: '11px',
        color: UI_THEME.text.muted,
      },
    ));
    const divider = this.add.graphics();
    divider.lineStyle(1, UI_THEME.color.surface300, 1).lineBetween(
      layout.header.left,
      layout.header.dividerY,
      layout.header.left + layout.header.width,
      layout.header.dividerY,
    );
    root.add(divider);
    root.add(new Button(this, layout.closeButton.centerX, layout.closeButton.centerY, {
      label: '×',
      onClick: () => this.clearModelBlockUnlockPopup(),
      appearance: 'light',
      width: layout.closeButton.size,
      height: layout.closeButton.size,
      surfaceVisible: false,
    }));

    this.renderModelBlockUnlockPreview(root, presentation, layout.preview);
    this.renderModelBlockUnlockDetails(root, presentation, layout.details);

    root.add(new WorkspaceActionButton(
      this,
      layout.navigation.previousButton.centerX,
      layout.navigation.previousButton.centerY,
      {
        label: presentation.navigation.previous.label,
        width: layout.navigation.previousButton.width,
        height: layout.navigation.previousButton.height,
        tone: 'ghost',
        enabled: presentation.navigation.previous.enabled,
        onClick: () => {
          this.modelBlockUnlockPageIndex = this.modelBlockUnlockPageIndex - 1;
          this.renderModelBlockUnlockPopup();
        },
      },
    ));
    root.add(this.add.text(
      layout.navigation.pageIndicator.centerX,
      layout.navigation.pageIndicator.centerY,
      presentation.navigation.pageLabel,
      {
        fontFamily: UI_THEME.typography.fontFamily,
        fontSize: '12px',
        color: UI_THEME.text.muted,
        fontStyle: 'bold',
      },
    ).setOrigin(0.5));
    const nextPageAvailable = presentation.navigation.next.enabled;
    root.add(new WorkspaceActionButton(
      this,
      layout.navigation.nextButton.centerX,
      layout.navigation.nextButton.centerY,
      {
        label: nextPageAvailable
          ? presentation.navigation.next.label
          : presentation.navigation.closeLabel,
        width: layout.navigation.nextButton.width,
        height: layout.navigation.nextButton.height,
        tone: 'primary',
        onClick: () => {
          if (!nextPageAvailable) {
            this.clearModelBlockUnlockPopup();
            return;
          }
          this.modelBlockUnlockPageIndex = this.modelBlockUnlockPageIndex + 1;
          this.renderModelBlockUnlockPopup();
        },
      },
    ));
    this.applyRootTextQuality(root);
  }

  private renderModelBlockUnlockPreview(
    root: Phaser.GameObjects.Container,
    presentation: ModelBlockUnlockPresentation,
    bounds: { readonly left: number; readonly top: number; readonly width: number; readonly height: number },
  ): void {
    const page = presentation.currentPage;
    const surface = this.add.graphics();
    surface.fillStyle(UI_THEME.color.surface200, 1).fillRoundedRect(
      bounds.left,
      bounds.top,
      bounds.width,
      bounds.height,
      14,
    );
    surface.lineStyle(1, UI_THEME.color.surface300, 1).strokeRoundedRect(
      bounds.left,
      bounds.top,
      bounds.width,
      bounds.height,
      14,
    );
    root.add(surface);
    root.add(this.add.text(bounds.left + 16, bounds.top + 14, GAME_TEXT.research.blockAppearance, {
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '10px', color: UI_THEME.text.muted, fontStyle: 'bold',
    }));
    const badgeWidth = page.kind === 'socket-enhancement' ? 88 : 78;
    const badge = this.add.graphics();
    badge.fillStyle(page.accent.fillColor, 1).fillRoundedRect(
      bounds.left + bounds.width - badgeWidth - 14,
      bounds.top + 10,
      badgeWidth,
      24,
      8,
    );
    badge.lineStyle(1, page.accent.borderColor, 1).strokeRoundedRect(
      bounds.left + bounds.width - badgeWidth - 14,
      bounds.top + 10,
      badgeWidth,
      24,
      8,
    );
    root.add(badge);
    root.add(this.add.text(
      bounds.left + bounds.width - badgeWidth / 2 - 14,
      bounds.top + 22,
      page.kindLabel,
      { fontFamily: UI_THEME.typography.fontFamily, fontSize: '9px', color: page.accent.textColor, fontStyle: 'bold' },
    ).setOrigin(0.5));

    const previewLayout = getModelBlockUnlockPreviewLayout(bounds, page.kind);
    const {
      left: nodeLeft,
      top: nodeTop,
      width: nodeWidth,
      height: nodeHeight,
    } = previewLayout.node;
    const node = this.add.graphics();
    node.fillStyle(0x000000, 0.2).fillRoundedRect(nodeLeft + 4, nodeTop + 6, nodeWidth, nodeHeight, 14);
    node.fillStyle(0x121a24, 1).fillRoundedRect(nodeLeft, nodeTop, nodeWidth, nodeHeight, 14);
    node.fillStyle(page.accent.borderColor, 0.94).fillRoundedRect(
      nodeLeft,
      nodeTop,
      nodeWidth,
      34,
      { tl: 14, tr: 14, bl: 0, br: 0 },
    );
    node.lineStyle(2, page.accent.borderColor, 1).strokeRoundedRect(nodeLeft, nodeTop, nodeWidth, nodeHeight, 14);
    node.fillStyle(page.accent.borderColor, 1);
    for (const connector of previewLayout.connectors) {
      node.fillCircle(connector.centerX, connector.centerY, connector.radius);
    }
    node.lineStyle(2, 0xf3f7fb, 0.96);
    for (const connector of previewLayout.connectors) {
      node.strokeCircle(connector.centerX, connector.centerY, connector.radius);
    }
    root.add(node);
    root.add(this.add.text(
      nodeLeft + 14,
      nodeTop + 9,
      page.kind === 'main' ? page.graphVisual.headerLabel : page.label,
      {
        fontFamily: UI_THEME.typography.fontFamily, fontSize: '10px', color: '#eef8ff', fontStyle: 'bold',
      },
    ));
    if (previewLayout.title !== null) {
      const title = this.add.text(previewLayout.title.left, previewLayout.title.top, page.label, {
        fontFamily: UI_THEME.typography.fontFamily,
        fontSize: '15px',
        color: '#ffffff',
        fontStyle: 'bold',
        maxLines: 2,
        wordWrap: { width: previewLayout.title.width, useAdvancedWrap: true },
      }).setFixedSize(previewLayout.title.width, 0);
      root.add(title);
    }
    const stats = this.add.text(
      previewLayout.stats.left,
      previewLayout.stats.bottom,
      GAME_TEXT.research.blockStats(page.stats),
      {
        fontFamily: UI_THEME.typography.fontFamily,
        fontSize: `${previewLayout.stats.fontSize}px`,
        color: '#b7c6d6',
        lineSpacing: previewLayout.stats.lineSpacing,
        maxLines: 2,
      },
    ).setFixedSize(previewLayout.stats.width, 0).setOrigin(0, 1);
    root.add(stats);
    root.add(this.add.text(
      previewLayout.installationRole.centerX,
      previewLayout.installationRole.centerY,
      page.installationRoleLabel,
      {
        fontFamily: UI_THEME.typography.fontFamily,
        fontSize: '10px',
        color: UI_THEME.text.primary,
        fontStyle: 'bold',
        align: 'center',
        maxLines: 1,
      },
    ).setFixedSize(
      previewLayout.installationRole.width,
      0,
    ).setOrigin(0.5));
  }

  private renderModelBlockUnlockDetails(
    root: Phaser.GameObjects.Container,
    presentation: ModelBlockUnlockPresentation,
    bounds: { readonly left: number; readonly top: number; readonly width: number; readonly height: number },
  ): void {
    const page = presentation.currentPage;
    const sectionLabelStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '10px', color: UI_THEME.text.muted, fontStyle: 'bold',
    };
    root.add(this.add.text(bounds.left, bounds.top, presentation.sectionLabels.installationRole, sectionLabelStyle));
    root.add(this.add.text(bounds.left, bounds.top + 19, page.installationRoleLabel, {
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '13px', color: UI_THEME.text.strong, fontStyle: 'bold',
    }));

    const effectsTop = bounds.top + 54;
    root.add(this.add.text(bounds.left, effectsTop, presentation.sectionLabels.baseEffects, sectionLabelStyle));
    if (page.statEffects.length === 0) {
      root.add(this.add.text(bounds.left, effectsTop + 22, GAME_TEXT.research.noDirectStatChange, {
        fontFamily: UI_THEME.typography.fontFamily, fontSize: '11px', color: UI_THEME.text.muted,
      }));
    } else {
      const gap = 8;
      const chipWidth = (bounds.width - gap * (page.statEffects.length - 1)) / page.statEffects.length;
      page.statEffects.forEach((effect, index) => {
        const left = bounds.left + index * (chipWidth + gap);
        const color = effect.tone === 'beneficial'
          ? UI_THEME.color.cashPositive
          : effect.tone === 'detrimental'
            ? UI_THEME.color.danger
            : UI_THEME.color.textMuted;
        const chip = this.add.graphics();
        chip.fillStyle(UI_THEME.color.surface200, 1).fillRoundedRect(left, effectsTop + 20, chipWidth, 48, 9);
        chip.lineStyle(1, color, 0.82).strokeRoundedRect(left, effectsTop + 20, chipWidth, 48, 9);
        root.add(chip);
        root.add(this.add.text(left + 10, effectsTop + 28, effect.label, {
          fontFamily: UI_THEME.typography.fontFamily, fontSize: '9px', color: UI_THEME.text.muted,
        }));
        root.add(this.add.text(left + 10, effectsTop + 43, effect.formattedValue, {
          fontFamily: UI_THEME.typography.fontFamily, fontSize: '15px', color: `#${color.toString(16).padStart(6, '0')}`, fontStyle: 'bold',
        }));
      });
    }

    const roleTop = bounds.top + 132;
    root.add(this.add.text(bounds.left, roleTop, presentation.sectionLabels.role, sectionLabelStyle));
    root.add(this.add.text(bounds.left, roleTop + 19, page.roleDescription, {
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '11px', color: UI_THEME.text.body,
      lineSpacing: 4, wordWrap: { width: bounds.width },
    }));
    const technicalTop = bounds.top + 202;
    root.add(this.add.text(bounds.left, technicalTop, presentation.sectionLabels.technicalDescription, sectionLabelStyle));
    root.add(this.add.text(bounds.left, technicalTop + 19, page.technicalDescription, {
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '11px', color: UI_THEME.text.body,
      lineSpacing: 4, wordWrap: { width: bounds.width },
    }));
  }

  private clearModelBlockUnlockPopup(): void {
    this.modelBlockUnlockPopupRoot?.destroy(true);
    this.modelBlockUnlockPopupRoot = undefined;
    this.modelBlockUnlockPresentation = null;
    this.modelBlockUnlockPageIndex = 0;
  }

  private showModelApplyDisabledAlert(
    reason: NonNullable<OfficeGameDisplayModel['model']['apply']['disabledReason']>,
    anchorX: number,
    statusBarTop: number,
  ): void {
    const presentation = createModelApplyAlertPresentation(reason);
    const layout = getModelApplyAlertLayout(anchorX, statusBarTop, GAME_WIDTH);
    this.showActionAlert(presentation, layout);
  }

  private showInsufficientCashAlert(): void {
    this.showActionAlertWithWarning(createInsufficientCashAlertPresentation());
  }

  private showActionAlertWithWarning(presentation: ActionAlertPresentation): void {
    playUiSound(this, 'warning');
    this.showActionAlert(
      presentation,
      getActionAlertLayout(
        GAME_WIDTH / 2,
        OVERLAY_CHROME_LAYOUT.statusBar.bottom,
        GAME_WIDTH,
        'below',
      ),
    );
  }

  private showActionAlert(
    presentation: ActionAlertPresentation,
    layout: ActionAlertLayout,
  ): void {
    this.clearActionAlert();
    const root = configureLogicalViewportLayer(
      this.add.container(layout.centerX, layout.centerY),
    ).setDepth(UI_LAYER_DEPTH.actionAlert);
    this.actionAlertRoot = root;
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
      fontFamily: UI_THEME.typography.fontFamily,
      fontSize: '11px',
      color: UI_THEME.text.strong,
      fontStyle: 'bold',
    }));
    root.add(this.add.text(-layout.width / 2 + 16, 3, presentation.message, {
      fontFamily: UI_THEME.typography.fontFamily,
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
        if (this.actionAlertRoot === root) this.clearActionAlert();
      },
    });
  }

  private clearActionAlert(): void {
    if (this.actionAlertRoot !== undefined) this.tweens.killTweensOf(this.actionAlertRoot);
    this.actionAlertRoot?.destroy(true);
    this.actionAlertRoot = undefined;
  }

  private beginEndingPresentation(): void {
    this.endingActive = true;
    this.input.enabled = false;
    this.simulationPulseTimer?.remove(false);
    this.simulationPulseTimer = undefined;
    this.tutorialStartTimer?.remove(false);
    this.tutorialStartTimer = undefined;
    this.clearTutorialTutorTyping();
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
    const founderFacility = display.facilities.find((facility) => (
      facility.placedItems.some((item) => item.fixtureRole === 'founder-workstation')
    ));
    if (founderFacility === undefined) {
      throw new Error('Singularity ending requires a facility containing the founder workstation.');
    }
    const facilityVisitOrder = createEndingFacilityVisitOrder(
      this.activeFacilityId,
      display.facilities.map((facility) => facility.id),
      founderFacility.id,
    );
    this.endingFacilitySequence = new EndingFacilitySequenceController({
      getCurrentFacilityId: () => this.activeFacilityId,
      getCurrentTargets: () => office.getEndingTargetSources(),
      playPeople: (presentation) => office.playEndingTargetSequence(presentation),
      wait: (durationMs, complete) => this.scheduleEndingCallback(durationMs, complete),
      transitionDurationMs: FACILITY_MOVE_TRANSITION.fadeOutMs + FACILITY_MOVE_TRANSITION.fadeInMs,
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
    const preparation = this.endingPresentationPreparation;
    if (!this.endingFlowRuns.isCurrent(runToken)) return;
    this.closeWorkspaceImmediately();
    this.endingPreparationActive = true;
    this.input.enabled = false;
    this.simulationPulseTimer?.remove(false);
    this.simulationPulseTimer = undefined;
    void preparation.prepare(
      () => persistEndingBeforePresentation(this.runtime, () => undefined),
      async () => {
        if (!this.endingFlowRuns.isCurrent(runToken)) {
          throw new Error('Ending asset preparation belongs to a stale UI scene run.');
        }
        await this.loadEndingMonitorAssets(runToken);
      },
    ).then((result) => {
      if (!this.endingFlowRuns.isCurrent(runToken)) return;
      if (result.status === 'ready') {
        this.beginEndingPresentation();
        return;
      }
      console.error(`Ending ${result.phase} preparation rejected before presentation (fail-closed).`, result.error);
      this.releaseEndingMonitorAssets();
      if (result.phase === 'persistence') {
        this.renderEndingPreparationFailure('persistence', runToken);
      } else {
        this.renderEndingPreparationFailure('assets', runToken);
      }
    }).finally(() => {
      this.endingFlowRuns.runIfCurrent(runToken, () => { this.endingPreparationActive = false; });
    });
  }

  private async loadEndingMonitorAssets(runToken: EndingFlowRunToken): Promise<void> {
    if (!this.endingFlowRuns.isCurrent(runToken)) return;
    const runtimePackage = this.registry.get(MONITOR_META_PACKAGE_REGISTRY_KEY) as MonitorMetaPackage | undefined;
    if (runtimePackage === undefined) throw new Error('Required monitor-meta runtime package was not registered.');
    this.releaseEndingMonitorAssets();
    const stable = createMonitorMetaEndingPreloadPlan(runtimePackage, this.runtimeAssetResolution());
    const plan: ActiveEndingMonitorPlan = {
      stable,
      staging: createEndingAssetStagingPlan(stable, ++this.endingMonitorLoadGeneration),
    };
    this.endingMonitorPlan = plan;
    try {
      await this.startEndingMonitorLoader(plan);
      if (!this.endingFlowRuns.isCurrent(runToken) || this.endingMonitorPlan !== plan) {
        throw new Error('Ending monitor loading completed for a stale scene run.');
      }
      await this.validateEndingMonitorAssets(plan.staging);
      if (!this.endingFlowRuns.isCurrent(runToken) || this.endingMonitorPlan !== plan) {
        throw new Error('Ending monitor validation completed for a stale scene run.');
      }
      this.promoteEndingMonitorAssets(plan);
    } catch (error) {
      this.releaseEndingMonitorAssets(plan);
      throw error;
    }
  }

  private startEndingMonitorLoader(plan: ActiveEndingMonitorPlan): Promise<void> {
    if (this.load.isLoading()) return Promise.reject(new Error('Ending monitor assets cannot load while another loader batch is active.'));
    return new Promise((resolve, reject) => {
      let loadError: Error | undefined;
      const ownedFiles = new Set(plan.staging.images.flatMap((image) => [
        `image:${image.key}`,
        `binary:${image.binaryKey}`,
      ]));
      const loaderLifecycle = new EndingAssetLoaderBatchLifecycle({
        owns: (file) => ownedFiles.has(`${file.type}:${file.key}`),
        discard: (file) => this.discardEndingMonitorLoaderFile(file),
        revokeObjectUrl: (objectUrl) => URL.revokeObjectURL(objectUrl),
      });
      const handleAddFile = (
        _key: string,
        _type: string,
        _loader: Phaser.Loader.LoaderPlugin,
        file: Phaser.Loader.File,
      ): void => {
        loaderLifecycle.track(file);
      };
      const cleanup = (): void => {
        this.load.off(Phaser.Loader.Events.ADD, handleAddFile);
        this.load.off(Phaser.Loader.Events.FILE_LOAD_ERROR, handleFileLoadError);
        this.load.off(Phaser.Loader.Events.COMPLETE, handleComplete);
        this.cancelEndingMonitorLoader = undefined;
      };
      const handleFileLoadError = (file: Phaser.Loader.File): void => {
        loadError ??= new Error(`Ending monitor asset '${file.key}' failed to load.`);
      };
      const handleComplete = (): void => {
        cleanup();
        loaderLifecycle.finish();
        if (loadError !== undefined) reject(loadError);
        else resolve();
      };
      this.load.on(Phaser.Loader.Events.ADD, handleAddFile);
      this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, handleFileLoadError);
      this.load.once(Phaser.Loader.Events.COMPLETE, handleComplete);
      this.cancelEndingMonitorLoader = () => {
        cleanup();
        loaderLifecycle.cancel();
        this.releaseEndingMonitorAssets(plan);
        reject(new Error('Ending monitor loading was cancelled because the UI scene shut down.'));
      };
      try {
        for (const image of plan.staging.images) {
          const requestUrl = resolveRuntimeAssetRequestUrl(image.url);
          this.load.image(image.key, requestUrl);
          this.load.binary(image.binaryKey, requestUrl);
        }
        this.load.off(Phaser.Loader.Events.ADD, handleAddFile);
        this.load.start();
      } catch (error) {
        cleanup();
        loaderLifecycle.cancel();
        this.releaseEndingMonitorAssets(plan);
        reject(error);
      }
    });
  }

  private async validateEndingMonitorAssets(plan: MonitorMetaEndingPreloadPlan): Promise<void> {
    await Promise.all(plan.images.map(async (image) => {
      await verifyAndReleaseRuntimeCacheEntry<ArrayBuffer>(
        {
          get: (key) => this.cache.binary.get(key) as ArrayBuffer | undefined,
          remove: (key) => this.cache.binary.remove(key),
        },
        image.binaryKey,
        image.key,
        (bytes) => assertSha256(bytes, image.sha256, image.key),
      );
    }));
    assertMonitorMetaTextureDimensions(plan, (textureKey) => {
      if (!this.textures.exists(textureKey)) return undefined;
      const source = this.textures.get(textureKey).getSourceImage() as HTMLImageElement;
      return [source.width, source.height];
    });
  }

  private promoteEndingMonitorAssets(plan: ActiveEndingMonitorPlan): void {
    for (let index = 0; index < plan.stable.images.length; index += 1) {
      const stable = plan.stable.images[index];
      const staging = plan.staging.images[index];
      if (stable === undefined || staging === undefined || !this.textures.exists(staging.key)) {
        throw new Error(`Ending monitor staging texture ${index} is unavailable for promotion.`);
      }
      if (this.textures.exists(stable.key)) this.textures.remove(stable.key);
      if (!this.textures.renameTexture(staging.key, stable.key)) {
        throw new Error(`Ending monitor staging texture '${staging.key}' could not be promoted to '${stable.key}'.`);
      }
    }
  }

  private discardEndingMonitorLoaderFile(file: CancellableEndingAssetFile): void {
    if ((this.sys.game as Phaser.Game & { readonly pendingDestroy?: boolean }).pendingDestroy === true) return;
    if (file.type === 'binary') {
      this.cache.binary.remove(file.key);
      return;
    }
    if (file.type === 'image' && this.textures.exists(file.key)) this.textures.remove(file.key);
  }

  private releaseEndingMonitorAssets(plan: ActiveEndingMonitorPlan | undefined = this.endingMonitorPlan): void {
    if (plan === undefined || this.endingMonitorPlan !== plan) return;
    for (const image of [...plan.staging.images, ...plan.stable.images]) {
      this.cache.binary.remove(image.binaryKey);
      if (this.textures.exists(image.key)) this.textures.remove(image.key);
    }
    this.endingMonitorPlan = undefined;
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
          this.renderEndingPreparationFailure('completed', runToken);
        });
      });
    });
  }

  private renderEndingPreparationFailure(
    phase: 'persistence' | 'assets' | 'completed',
    runToken: EndingFlowRunToken,
  ): void {
    if (!this.endingFlowRuns.isCurrent(runToken)) return;
    const assetFailure = phase === 'assets';
    this.input.enabled = true;
    this.root?.destroy(true);
    const root = configureLogicalViewportLayer(this.add.container(0, 0));
    this.root = root;
    root.add(this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x020407, 0.98).setInteractive());
    root.add(this.add.text(
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2 - 38,
      assetFailure ? GAME_TEXT.workspace.endingAssetLoadFailedTitle : GAME_TEXT.workspace.saveFailedTitle,
      {
        fontFamily: UI_THEME.typography.fontFamily, fontSize: '28px', color: '#ffbdc6', fontStyle: 'bold', align: 'center',
      },
    ).setOrigin(0.5));
    root.add(this.add.text(
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2 + 4,
      assetFailure ? GAME_TEXT.workspace.endingAssetLoadFailedDescription : GAME_TEXT.workspace.saveFailedDescription,
      {
        fontFamily: UI_THEME.typography.fontFamily, fontSize: '14px', color: '#b7cae0', align: 'center',
      },
    ).setOrigin(0.5));
    root.add(new Button(this, GAME_WIDTH / 2, GAME_HEIGHT / 2 + 66, {
      label: assetFailure ? GAME_TEXT.workspace.retryEndingAssetLoad : GAME_TEXT.workspace.retrySave,
      width: 220,
      height: 40,
      tone: 'accent',
      onClick: () => {
        if (!this.endingFlowRuns.isCurrent(runToken)) return;
        if (phase !== 'completed') {
          this.prepareEndingPresentation();
          return;
        }
        this.input.enabled = false;
        void retryCompletedEndingBeforeTitle(this.runtime, () => {
          this.endingFlowRuns.runIfCurrent(runToken, () => this.playEndingTitleStaticFadeIn(runToken));
        }).catch(() => {
          this.endingFlowRuns.runIfCurrent(runToken, () => this.renderEndingPreparationFailure('completed', runToken));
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
    this.root?.destroy(true);
    this.root = undefined;
    this.releaseEndingMonitorAssets();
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
    const view = this.runtime.getDisplayModel();
    const item = selection.itemId === undefined ? undefined : view.facilities.flatMap((facility) => facility.placedItems).find((candidate) => candidate.itemId === selection.itemId);
    if (item?.workforceEffect?.type === 'research-seat') {
      this.closeServerRackPopup(false);
      this.researcherSeatPopupItemId = item.itemId;
      this.researcherSeatPopupFailure = null;
      this.managementScroll = 0;
      this.renderAfterWorkspaceClose();
      return;
    }
    if (item?.kind === 'server-rack') {
      this.openServerRackPopup(item.itemId, selection.serverItemId);
      return;
    }
    this.researcherSeatPopupItemId = null;
    this.researcherSeatPopupFailure = null;
    this.closeServerRackPopup(false);
    this.tab = getManagementTabForOfficeSelection(this.tab, {
      ...(selection.researcherId === undefined ? {} : { researcherId: selection.researcherId }),
    });
    this.prepareWorkspaceOpen();
    this.workspaceOpen = true;
    this.managementScroll = 0;
    this.render();
  };

  private readonly handleFurniturePlacementCompleted = (completion: FurniturePlacementCompletion): void => {
    const view = this.runtime.getDisplayModel();
    if (completion.itemKind === 'server-rack' && completion.mode === 'purchase') {
      this.furniturePlacementWorkspaceRestore = null;
      this.openServerRackPopup(completion.itemId);
      return;
    }
    if (completion.itemKind === 'furniture'
      && completion.mode === 'purchase'
      && completion.definitionId === view.tutorialDefinition.researchSeatDefinitionId
      && view.tutorial.status === 'active'
      && view.tutorial.step === 'hire-researcher') {
      this.tutorialResearchSeatItemId = completion.itemId;
      this.furniturePlacementWorkspaceRestore = null;
      this.closeWorkspaceImmediately();
      this.render();
      return;
    }
    const transition = getFurniturePlacementCompletionTransition({
      restore: this.furniturePlacementWorkspaceRestore,
      completion,
    });
    if (transition === null) return;
    this.furniturePlacementWorkspaceRestore = null;
    if (transition.open) this.prepareWorkspaceOpen();
    else this.closeWorkspaceImmediately();
    this.workspaceOpen = transition.open;
    this.tab = transition.tab;
    this.managementScroll = transition.managementScroll;
    this.render();
  };

  private openServerRackPopup(itemId: string, serverItemId?: string): void {
    const view = this.runtime.getDisplayModel();
    const rack = requireServerRackProjectionReference(
      view.facilities
        .flatMap((facility) => facility.placedItems)
        .find((item) => item.itemId === itemId && item.kind === 'server-rack'),
      `server-rack popup item '${itemId}'`,
    );
    this.researcherSeatPopupItemId = null;
    this.researcherSeatPopupFailure = null;
    this.closeServerRackPopup(false);
    const overlayState = getServerRackPopupOpenOverlayState({
      socialFeedState: this.customerSocialFeedState,
      socialFeedScrollOffset: this.customerSocialFeedScrollOffset,
    });
    this.customerSocialFeedState = overlayState.socialFeedState;
    this.customerSocialFeedScrollOffset = overlayState.socialFeedScrollOffset;
    this.serverRackPopupItemId = rack.itemId;
    if (serverItemId !== undefined) {
      this.selectedInstalledServerItemId = requireServerRackProjectionReference(
        view.server.installed.find((server) => (
          server.serverItemId === serverItemId && server.rackItemId === rack.itemId
        )),
        `world-selected installed server '${serverItemId}' for rack '${rack.itemId}'`,
      ).serverItemId;
    }
    this.managementScroll = 0;
    this.renderAfterWorkspaceClose();
  }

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
    root.add(this.add.image(
      thumbnailCenterX,
      thumbnailCenterY,
      presentation.thumbnailTextureKey,
      thumbnail.frameName,
    )
      .setDisplaySize(SEATED_CHARACTER_HOVER_LAYOUT.thumbnailSize - 4, SEATED_CHARACTER_HOVER_LAYOUT.thumbnailSize - 4));
    const textX = panel.x + 16 + SEATED_CHARACTER_HOVER_LAYOUT.thumbnailSize + 14;
    root.add(this.add.text(textX, panel.y + 17, presentation.displayName, {
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '16px', color: '#f2f7fa', fontStyle: 'bold',
    }));
    root.add(this.add.text(textX, panel.y + 43, presentation.roleLabel, {
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '11px', color: '#9fb6c2',
    }));
    root.add(this.add.text(textX, panel.y + 67, presentation.statLines.join('\n'), {
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '11px', color: '#cddae0', lineSpacing: 4,
    }));
    this.applyRootTextQuality(root);
  };

  private readonly clearSeatedCharacterHover = (): void => {
    this.seatedCharacterHoverRoot?.destroy(true);
    this.seatedCharacterHoverRoot = undefined;
  };

  private dispose(): void {
    this.workspaceMotionTween?.stop();
    this.workspaceMotionTween = undefined;
    this.workspaceMotion.detach();
    this.workspaceMotion.cancel();
    this.workspaceOpen = false;
    this.workspaceVisualRoot = undefined;
    this.workspaceMotionInputBlocker = undefined;
    this.workspaceMotionFollowers.length = 0;
    this.workspaceCloseCallbacks.length = 0;
    this.bankruptcyFinalizationRunToken += 1;
    this.clearBankruptcyAnimation();
    this.unlockOfficeGameplayInput();
    this.endingFacilitySequence?.cancel();
    this.endingFacilitySequence = undefined;
    this.facilityTransition?.cancel();
    this.facilityTransition = undefined;
    disposeUiSceneTransitionTween(this.endingUiExitRoot, (target) => this.tweens.killTweensOf(target));
    this.endingFlowRuns.invalidate(this.endingFlowRunToken);
    this.cancelEndingMonitorLoader?.();
    this.cancelEndingMonitorLoader = undefined;
    if (this.endingMonitorPlan !== undefined) {
      this.root?.destroy(true);
      this.root = undefined;
      this.releaseEndingMonitorAssets();
    }
    this.officeSelectionListenerLifecycle.dispose();
    this.clearSeatedCharacterHover();
    this.clearCustomerSocialActivityEffects();
    this.clearFixedCostWarningNotifications();
    this.clearResearchCompletionNotification();
    this.clearModelBlockUnlockPopup();
    this.clearActionAlert();
    this.clearTutorialTutorTyping();
    this.stopTutorialSpotlightPulse();
    this.unsubscribe?.();
    this.unsubscribe = undefined;
    this.unsubscribeCommandResults?.();
    this.unsubscribeCommandResults = undefined;
    this.simulationPulseTimer?.remove(false);
    this.simulationPulseTimer = undefined;
    this.stopEndingStatic();
    for (const timer of this.endingTimers) timer.remove(false);
    this.endingTimers.length = 0;
    this.root = undefined;
    this.runtimeHudRoot = undefined;
    this.runtimeHudTooltipRoot = undefined;
    this.runtimeHudLayers = undefined;
    this.runtimeHudConditionalInputGroups.clear();
    this.runtimeHudVolatileInputs.clear();
    this.runtimeHudInputObjects.clear();
    this.runtimeHudBoundaryReleasePointers.clear();
    this.events.off(Phaser.Scenes.Events.POST_UPDATE, this.flushRuntimeHudBoundaryPointerReleases, this);
    this.cancelRuntimeHudRefresh();
    this.cashUpkeepText = undefined;
    this.cashUpkeepFlashing = false;
    this.fixedCostWarningSession = undefined;
    this.fixedCostWarningNotificationQueue.length = 0;
    this.endingUiExitRoot = undefined;
    this.lastActiveResearchNotificationSource = null;
    this.endingActive = false;
    this.endingPreparationActive = false;
    this.endingCompletionDispatched = false;
    this.endingFadeOutActive = false;
    this.input.enabled = true;
    this.input.keyboard?.off('keydown', this.handlePrimaryMenuShortcut, this);
    this.input.keyboard?.off('keydown-SPACE', this.handleTimeToggle, this);
    this.input.keyboard?.removeCapture('SPACE');
  }

  private handleTimeToggle(event: KeyboardEvent): void {
    if (this.modelBlockUnlockPresentation !== null) {
      event.stopPropagation();
      return;
    }
    const view = this.runtime.getDisplayModel();
    if (view.status === 'bankruptcy-pending' || view.status === 'bankrupt') return;
    if (this.workspaceOpen && (
      (this.tab === 'campaign' && view.promotionTutorial.status === 'active')
      || isFinanceTabTutorialActive(this.tab, view.financeTabTutorials)
    )) return;
    if (this.pauseMenu === 'closed' && shouldHandleTimeToggleShortcut(event)) this.runtime.dispatch({ type: 'time/toggle-pause' });
  }

  private handlePrimaryMenuShortcut(event: KeyboardEvent): void {
    if (this.modelBlockUnlockPresentation !== null) {
      event.stopPropagation();
      return;
    }
    const menu = getPrimaryMenuShortcut(event);
    if (menu === null) return;
    const view = this.runtime.getDisplayModel();
    const tutorialBlocksKeyboard = (view.tutorial.status === 'active' && !isTutorialPassiveWaitStep(view.tutorial.step))
      || view.promotionTutorial.status === 'active'
      || isFinanceTabTutorialActive(this.tab, view.financeTabTutorials);
    if (
      tutorialBlocksKeyboard
      || this.pauseMenu !== 'closed'
      || view.pendingConfirmation !== null
      || this.researcherSeatPopupItemId !== null
      || this.serverRackPopupItemId !== null
      || this.developerFullResetState !== 'idle'
      || view.status !== 'active'
    ) return;
    this.togglePrimaryMenu(menu);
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
    if (view.tutorial.step === 'start-next-research') {
      this.selectedResearchId = view.tutorialDefinition.nextResearchId;
    }
    if (view.tutorial.step === 'resume-basic-research') {
      this.prepareWorkspaceOpen();
      this.workspaceOpen = true;
      this.tab = 'research';
      this.selectedResearchId = view.tutorialDefinition.basicResearchId;
    }
    if (view.tutorial.step === 'hire-researcher' && this.researcherSeatPopupItemId === null) {
      this.closeWorkspaceImmediately();
    }
    if (view.tutorial.step === 'purchase-server' || view.tutorial.step === 'install-server') {
      this.closeWorkspaceImmediately();
    }
    if (!this.workspaceOpen) return;
    if (view.tutorial.step === 'start-research-seat-placement' && this.tab === 'facility') {
      const workspaceWidth = this.getActiveWorkspaceLayout().workspace.width;
      const columnCount = getResponsiveWorkspaceColumnCount(
        workspaceWidth,
        3,
        FACILITY_WORKSPACE_MIN_COLUMN_WIDTH,
      );
      const layout = createFacilityWorkspaceLayout({
        facilityTemplateCount: view.facilityTemplates.length,
        purchasableItemCount: view.purchasableItems.length,
        columnCount,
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
      content: view.tutorialContent,
    });
    if (presentation === null) return;
    const office = this.scene.get(SCENE_KEYS.office) as OfficeScene;
    if (presentation.interactionTargetKeys.includes('world:server-rack')) {
      this.tutorialTargets.set('world:server-rack', resolveStarterRackTutorialTarget({
        racks: view.server.racks,
        starterRackDefinitionId: view.tutorialDefinition.starterRackDefinitionId,
        getPlacedItemLogicalScreenBounds: (itemId) => office.getPlacedItemLogicalScreenBounds(itemId),
      }));
    }
    if (presentation.interactionTargetKeys.includes('world:research-seat')) {
      this.tutorialResearchSeatItemId ??= [...view.facilities]
        .flatMap((facility) => facility.placedItems)
        .reverse()
        .find((item) => (
          item.definitionId === view.tutorialDefinition.researchSeatDefinitionId
          && item.workforceEffect?.type === 'research-seat'
        ))?.itemId ?? null;
      if (this.tutorialResearchSeatItemId !== null) {
        const researchSeatBounds = office.getPlacedItemLogicalScreenBounds(this.tutorialResearchSeatItemId);
        if (researchSeatBounds !== null) this.tutorialTargets.set('world:research-seat', researchSeatBounds);
      }
    }
    for (const interactionTargetKey of presentation.interactionTargetKeys) {
      if (interactionTargetKey === 'world:placement') {
        this.tutorialTargets.set(interactionTargetKey, { x: 88, y: 82, width: GAME_WIDTH - 98, height: GAME_HEIGHT - 168 });
      }
    }
    const target = presentation.targetKey === null ? null : this.tutorialTargets.get(presentation.targetKey) ?? null;
    const interactionTargets = presentation.interactionTargetKeys.flatMap((key) => {
      const bounds = this.tutorialTargets.get(key);
      return bounds === undefined ? [] : [{ key, bounds }];
    });
    const focusTargets = presentation.focusTargetKeys.flatMap((key) => {
      const bounds = this.tutorialTargets.get(key);
      return bounds === undefined ? [] : [{ key, bounds }];
    });
    const spotlightTargets = [
      ...interactionTargets.map(({ bounds }) => bounds),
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

    const tutor = createTutorialTutorPresentation({
      channel: 'start',
      step: presentation.step,
      title: presentation.title,
      instruction: presentation.instruction,
    });
    const panelWidth = 620;
    const measurementLayout = createTutorialTutorPanelLayout({
      panelLeft: 0,
      panelTop: 0,
      panelWidth,
      instructionRightReserve: TUTORIAL_TUTOR_PANEL.instructionRightReserve,
    });
    const instruction = this.add.text(0, 0, tutor.instruction, {
      fontFamily: UI_THEME.typography.fontFamily,
      fontSize: '11px',
      color: UI_THEME.text.body,
      wordWrap: { width: measurementLayout.instruction.width, useAdvancedWrap: true },
      lineSpacing: 3,
    });
    const panelHeight = getTutorialTutorPanelHeight(instruction.height);
    const panelX = GAME_WIDTH / 2;
    const panelY = target !== null && target.y + target.height / 2 > GAME_HEIGHT / 2
      ? 20 + panelHeight / 2
      : GAME_HEIGHT - 20 - panelHeight / 2;
    const tutorLayout = createTutorialTutorPanelLayout({
      panelLeft: panelX - panelWidth / 2,
      panelTop: panelY - panelHeight / 2,
      panelWidth,
      instructionRightReserve: TUTORIAL_TUTOR_PANEL.instructionRightReserve,
    });
    instruction.setPosition(tutorLayout.instruction.left, tutorLayout.instruction.top);
    root.add(new OverlaySurface(this, panelX, panelY, panelWidth, panelHeight, 'workspace'));
    root.add(this.add.rectangle(panelX, panelY, panelWidth, panelHeight, 0x000000, 0.001).setInteractive());
    this.renderTutorialTutorHeader(root, tutor, tutorLayout);
    this.bindTutorialTutorTyping(tutor.streamKey, tutor.instruction, instruction);
    root.add(instruction);
    const actionCenterY = panelY + panelHeight / 2
      - TUTORIAL_TUTOR_PANEL.bottomInset
      - TUTORIAL_TUTOR_PANEL.actionHeight / 2;
    if (presentation.finish) {
      root.add(new WorkspaceActionButton(this, panelX + panelWidth / 2 - 260, actionCenterY, {
        label: GAME_TEXT.tutorial.finish,
        width: 154,
        height: TUTORIAL_TUTOR_PANEL.actionHeight,
        onClick: () => this.runtime.dispatch({ type: 'tutorial/finish' }),
      }));
    }
    if (presentation.nextCommandType !== null) {
      root.add(new WorkspaceActionButton(this, panelX + panelWidth / 2 - 260, actionCenterY, {
        label: GAME_TEXT.common.next,
        width: 154,
        height: TUTORIAL_TUTOR_PANEL.actionHeight,
        onClick: () => this.runtime.dispatch({ type: presentation.nextCommandType! }),
      }));
    }
    root.add(new WorkspaceActionButton(this, panelX + panelWidth / 2 - 91, actionCenterY, {
      label: GAME_TEXT.tutorial.skip,
      width: 154,
      height: TUTORIAL_TUTOR_PANEL.actionHeight,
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

    const tutor = createTutorialTutorPresentation({
      channel: 'promotion',
      step: presentation.step,
      title: presentation.title,
      instruction: presentation.instruction,
    });
    const panelWidth = 640;
    const measurementLayout = createTutorialTutorPanelLayout({
      panelLeft: 0,
      panelTop: 0,
      panelWidth,
      instructionRightReserve: TUTORIAL_TUTOR_PANEL.instructionRightReserve,
    });
    const instruction = this.add.text(0, 0, tutor.instruction, {
      fontFamily: UI_THEME.typography.fontFamily,
      fontSize: '11px',
      color: UI_THEME.text.body,
      wordWrap: { width: measurementLayout.instruction.width, useAdvancedWrap: true },
      lineSpacing: 3,
    });
    const panelHeight = getTutorialTutorPanelHeight(instruction.height);
    const panelX = GAME_WIDTH / 2;
    const panelY = target !== null && target.y + target.height / 2 > GAME_HEIGHT / 2
      ? 20 + panelHeight / 2
      : GAME_HEIGHT - 20 - panelHeight / 2;
    const tutorLayout = createTutorialTutorPanelLayout({
      panelLeft: panelX - panelWidth / 2,
      panelTop: panelY - panelHeight / 2,
      panelWidth,
      instructionRightReserve: TUTORIAL_TUTOR_PANEL.instructionRightReserve,
    });
    instruction.setPosition(tutorLayout.instruction.left, tutorLayout.instruction.top);
    root.add(new OverlaySurface(this, panelX, panelY, panelWidth, panelHeight, 'workspace'));
    root.add(this.add.rectangle(panelX, panelY, panelWidth, panelHeight, 0x000000, 0.001).setInteractive());
    this.renderTutorialTutorHeader(root, tutor, tutorLayout);
    this.bindTutorialTutorTyping(tutor.streamKey, tutor.instruction, instruction);
    root.add(instruction);
    const actionCenterY = panelY + panelHeight / 2
      - TUTORIAL_TUTOR_PANEL.bottomInset
      - TUTORIAL_TUTOR_PANEL.actionHeight / 2;
    root.add(new WorkspaceActionButton(this, panelX + panelWidth / 2 - 260, actionCenterY, {
      label: presentation.action === 'finish' ? GAME_TEXT.promotionTutorial.finish : GAME_TEXT.promotionTutorial.next,
      width: 154,
      height: TUTORIAL_TUTOR_PANEL.actionHeight,
      onClick: () => this.runtime.dispatchPromotionTutorial({ type: 'promotion-tutorial/advance' }),
    }));
    root.add(new WorkspaceActionButton(this, panelX + panelWidth / 2 - 91, actionCenterY, {
      label: GAME_TEXT.promotionTutorial.skip,
      width: 154,
      height: TUTORIAL_TUTOR_PANEL.actionHeight,
      tone: 'ghost',
      onClick: () => this.runtime.dispatchPromotionTutorial({ type: 'promotion-tutorial/skip' }),
    }));
  }

  private renderFinanceTabTutorialOverlay(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel): void {
    if (!this.workspaceOpen) return;
    const presentation = createFinanceTabTutorialPresentation(
      this.tab,
      view.financeTabTutorials,
      view.economy.loanTemplates.map((product) => product.label),
    );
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

    const tutor = createTutorialTutorPresentation({
      channel: 'finance',
      step: presentation.step,
      title: presentation.title,
      instruction: presentation.instruction,
    });
    const initialPanelLayout = getFinanceTabTutorialPanelLayout({
      viewport: { width: GAME_WIDTH, height: GAME_HEIGHT },
      target,
      instructionHeight: 0,
    });
    const instruction = this.add.text(0, 0, tutor.instruction, {
      fontFamily: UI_THEME.typography.fontFamily,
      fontSize: '11px',
      color: UI_THEME.text.body,
      wordWrap: { width: initialPanelLayout.instruction.width, useAdvancedWrap: true },
      lineSpacing: 3,
    });
    const panelLayout = getFinanceTabTutorialPanelLayout({
      viewport: { width: GAME_WIDTH, height: GAME_HEIGHT },
      target,
      instructionHeight: instruction.height,
    });
    const tutorLayout = createTutorialTutorPanelLayout({
      panelLeft: panelLayout.panel.left,
      panelTop: panelLayout.panel.top,
      panelWidth: panelLayout.panel.width,
    });
    instruction.setPosition(tutorLayout.instruction.left, tutorLayout.instruction.top);
    root.add(new OverlaySurface(
      this,
      panelLayout.panel.centerX,
      panelLayout.panel.centerY,
      panelLayout.panel.width,
      panelLayout.panel.height,
      'workspace',
    ));
    root.add(this.add.rectangle(
      panelLayout.panel.centerX,
      panelLayout.panel.centerY,
      panelLayout.panel.width,
      panelLayout.panel.height,
      0x000000,
      0.001,
    ).setInteractive());
    this.renderTutorialTutorHeader(root, tutor, tutorLayout);
    this.bindTutorialTutorTyping(tutor.streamKey, tutor.instruction, instruction);
    root.add(instruction);
    root.add(new WorkspaceActionButton(this, panelLayout.actions.primaryCenterX, panelLayout.actions.centerY, {
      label: presentation.action === 'finish' ? GAME_TEXT.financeTabTutorial.finish : GAME_TEXT.financeTabTutorial.next,
      width: panelLayout.actions.width,
      height: panelLayout.actions.height,
      onClick: () => this.runtime.dispatchFinanceTabTutorial({
        type: 'finance-tab-tutorial/advance',
        tutorial: presentation.tutorial,
      }),
    }));
    root.add(new WorkspaceActionButton(this, panelLayout.actions.secondaryCenterX, panelLayout.actions.centerY, {
      label: GAME_TEXT.financeTabTutorial.skip,
      width: panelLayout.actions.width,
      height: panelLayout.actions.height,
      tone: 'ghost',
      onClick: () => this.runtime.dispatchFinanceTabTutorial({
        type: 'finance-tab-tutorial/skip',
        tutorial: presentation.tutorial,
      }),
    }));
  }

  private renderTutorialTutorHeader(
    root: Phaser.GameObjects.Container,
    tutor: TutorialTutorPresentation,
    layout: ReturnType<typeof createTutorialTutorPanelLayout>,
  ): void {
    const logo = resolveTutorialAiTutorLogo(this.runtimeAssetResolution());
    root.add(this.add.image(layout.logo.centerX, layout.logo.centerY, logo.textureKey, logo.frameName)
      .setDisplaySize(layout.logo.size, layout.logo.size));
    root.add(this.add.text(layout.speaker.left, layout.speaker.top, tutor.speakerLabel, {
      fontFamily: UI_THEME.typography.fontFamily,
      fontSize: '9px',
      color: UI_THEME.text.primary,
      fontStyle: 'bold',
      letterSpacing: 0.8,
    }));
    root.add(this.add.text(layout.title.left, layout.title.top, tutor.title, {
      fontFamily: UI_THEME.typography.fontFamily,
      fontSize: '16px',
      color: UI_THEME.text.strong,
      fontStyle: 'bold',
    }));
  }

  private bindTutorialTutorTyping(
    streamKey: string,
    sourceText: string,
    text: Phaser.GameObjects.Text,
  ): void {
    if (
      this.tutorialTutorTypingStreamKey !== streamKey
      || this.tutorialTutorTypingSourceText !== sourceText
    ) {
      this.tutorialTutorTypingTimer?.remove(false);
      this.tutorialTutorTypingTimer = undefined;
      this.tutorialTutorTypingStreamKey = streamKey;
      this.tutorialTutorTypingSourceText = sourceText;
      this.tutorialTutorTypingStartedAt = this.time.now;
    }
    this.tutorialTutorTypingText = text;
    this.updateTutorialTutorTyping();
    if (this.tutorialTutorTypingTimer !== undefined) return;
    const current = createTutorialTutorTypingPresentation({
      sourceText,
      elapsedMilliseconds: this.time.now - this.tutorialTutorTypingStartedAt,
    });
    if (current.complete) return;
    this.tutorialTutorTypingTimer = this.time.addEvent({
      delay: TUTORIAL_TUTOR_TYPING.graphemeIntervalMilliseconds,
      loop: true,
      callback: () => this.updateTutorialTutorTyping(),
    });
  }

  private updateTutorialTutorTyping(): void {
    const text = this.tutorialTutorTypingText;
    if (
      text?.active !== true
      || this.tutorialTutorTypingStreamKey === null
    ) return;
    const presentation = createTutorialTutorTypingPresentation({
      sourceText: this.tutorialTutorTypingSourceText,
      elapsedMilliseconds: this.time.now - this.tutorialTutorTypingStartedAt,
    });
    if (text.text !== presentation.displayText) text.setText(presentation.displayText);
    if (!presentation.complete) return;
    this.tutorialTutorTypingTimer?.remove(false);
    this.tutorialTutorTypingTimer = undefined;
  }

  private clearTutorialTutorTyping(): void {
    this.tutorialTutorTypingTimer?.remove(false);
    this.tutorialTutorTypingTimer = undefined;
    this.tutorialTutorTypingText = undefined;
    this.tutorialTutorTypingStreamKey = null;
    this.tutorialTutorTypingSourceText = '';
    this.tutorialTutorTypingStartedAt = 0;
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

  private prepareBankruptcyPresentation(): void {
    this.bankruptcyModalState = 'animating';
    this.bankruptcyFinalizationState = 'idle';
    this.closeWorkspaceImmediately();
    this.calendarOpen = false;
    this.customerSocialFeedState = 'closed';
    this.customerSocialFeedScrollOffset = 0;
    this.cheatPanelOpen = false;
    this.developerFullResetState = 'idle';
    this.pauseMenu = 'closed';
    this.resumeOnPauseMenuClose = false;
    this.researcherSeatPopupItemId = null;
    this.researcherSeatPopupFailure = null;
    this.closeServerRackPopup(false);
    this.researchCanvasDrag = null;
    this.modelCanvasDrag = null;
    this.modelConnectionDrag = null;
    this.clearSeatedCharacterHover();
    this.clearCustomerSocialActivityEffects();
  }

  private renderBankruptcyPresentation(
    root: Phaser.GameObjects.Container,
    view: OfficeGameDisplayModel,
  ): void {
    const crisis = view.economy.bankruptcy;
    if (crisis === null) {
      this.renderTerminalState(root);
      return;
    }
    const presentation = createBankruptcyPresentation({
      reason: crisis.reason,
      amountDue: crisis.amountDue,
      state: this.bankruptcyModalState,
      products: view.economy.loanTemplates,
      eligibleLoanProductIds: view.bankruptcyRecoveryLoanProductIds,
      activeLoanProductIds: view.economy.activeLoans.map((loan) => loan.productId),
    });
    const { layout } = presentation;
    const animationActive = this.bankruptcyModalState === 'animating';
    const actionsEnabled = this.bankruptcyFinalizationState !== 'saving';
    const backdrop = this.add.rectangle(
      layout.backdrop.centerX,
      layout.backdrop.centerY,
      layout.backdrop.width,
      layout.backdrop.height,
      UI_THEME.color.chrome950,
      0.88,
    ).setInteractive().setAlpha(animationActive ? 0 : 1);
    root.add(backdrop);

    const panelRoot = this.add.container(layout.panel.centerX, layout.panel.centerY);
    panelRoot.add(new OverlaySurface(this, 0, 0, layout.panel.width, layout.panel.height, 'workspace'));
    root.add(panelRoot);

    if (presentation.screen === 'decision') {
      const iconTile = this.add.graphics();
      iconTile.fillStyle(UI_THEME.color.danger, 1).fillRoundedRect(
        layout.warning.icon.centerX - layout.panel.centerX - layout.warning.icon.size / 2,
        layout.warning.icon.centerY - layout.panel.centerY - layout.warning.icon.size / 2,
        layout.warning.icon.size,
        layout.warning.icon.size,
        13,
      );
      panelRoot.add(iconTile);
      panelRoot.add(createUiIcon(
        this,
        'electricity',
        layout.warning.icon.centerX - layout.panel.centerX,
        layout.warning.icon.centerY - layout.panel.centerY,
        25,
        0xffffff,
      ));
      panelRoot.add(this.add.text(
        layout.warning.title.centerX - layout.panel.centerX,
        layout.warning.title.centerY - layout.panel.centerY,
        presentation.title,
        {
          fontFamily: UI_THEME.typography.fontFamily,
          fontSize: '30px',
          color: UI_THEME.text.danger,
          fontStyle: 'bold',
          align: 'center',
          wordWrap: { width: layout.warning.title.maxWidth },
        },
      ).setOrigin(0.5));
      panelRoot.add(this.add.text(
        layout.warning.description.centerX - layout.panel.centerX,
        layout.warning.description.centerY - layout.panel.centerY,
        presentation.reasonDescription,
        {
          fontFamily: UI_THEME.typography.fontFamily,
          fontSize: '14px',
          color: UI_THEME.text.body,
          align: 'center',
          wordWrap: { width: layout.warning.description.maxWidth },
        },
      ).setOrigin(0.5));
      panelRoot.add(this.add.text(
        layout.warning.obligation.centerX - layout.panel.centerX,
        layout.warning.obligation.centerY - layout.panel.centerY,
        `${presentation.obligation.label}  ${presentation.obligation.value}`,
        {
          fontFamily: UI_THEME.typography.fontFamily,
          fontSize: '15px',
          color: UI_THEME.text.danger,
          fontStyle: 'bold',
          align: 'center',
          wordWrap: { width: layout.warning.obligation.maxWidth },
        },
      ).setOrigin(0.5));

      const decisionRoot = this.add.container(0, animationActive ? 18 : 0).setAlpha(animationActive ? 0 : 1);
      decisionRoot.add(this.add.text(
        layout.decision.prompt.centerX,
        layout.decision.prompt.centerY,
        presentation.decision.prompt,
        {
          fontFamily: UI_THEME.typography.fontFamily,
          fontSize: '17px',
          color: UI_THEME.text.strong,
          fontStyle: 'bold',
          align: 'center',
          wordWrap: { width: layout.decision.prompt.maxWidth },
        },
      ).setOrigin(0.5));
      decisionRoot.add(new WorkspaceActionButton(this, layout.decision.continueButton.centerX, layout.decision.continueButton.centerY, {
        label: presentation.decision.continueWithLoan.label,
        width: layout.decision.continueButton.width,
        height: layout.decision.continueButton.height,
        enabled: actionsEnabled && presentation.decision.continueWithLoan.enabled,
        onClick: () => {
          this.bankruptcyModalState = getNextBankruptcyModalState(this.bankruptcyModalState, 'open-loan-selection');
          this.render();
        },
      }));
      decisionRoot.add(new WorkspaceActionButton(this, layout.decision.mainMenuButton.centerX, layout.decision.mainMenuButton.centerY, {
        label: presentation.decision.leaveForMainMenu.label,
        width: layout.decision.mainMenuButton.width,
        height: layout.decision.mainMenuButton.height,
        tone: 'danger',
        enabled: actionsEnabled && presentation.decision.leaveForMainMenu.enabled,
        onClick: () => this.finalizeBankruptcyAndLeaveForMainMenu(),
      }));
      root.add(decisionRoot);

      if (animationActive) this.startBankruptcyAnimation(backdrop, panelRoot, decisionRoot);
      return;
    }

    panelRoot.add(this.add.text(
      layout.loanSelection.title.centerX - layout.panel.centerX,
      layout.loanSelection.title.centerY - layout.panel.centerY,
      presentation.loanSelection.title,
      {
        fontFamily: UI_THEME.typography.fontFamily,
        fontSize: '25px',
        color: UI_THEME.text.strong,
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: layout.loanSelection.title.maxWidth },
      },
    ).setOrigin(0.5));
    panelRoot.add(this.add.text(
      layout.loanSelection.description.centerX - layout.panel.centerX,
      layout.loanSelection.description.centerY - layout.panel.centerY,
      presentation.loanSelection.description,
      {
        fontFamily: UI_THEME.typography.fontFamily,
        fontSize: '13px',
        color: UI_THEME.text.muted,
        align: 'center',
        wordWrap: { width: layout.loanSelection.description.maxWidth },
      },
    ).setOrigin(0.5));
    panelRoot.add(this.add.text(
      layout.loanSelection.obligation.centerX - layout.panel.centerX,
      layout.loanSelection.obligation.centerY - layout.panel.centerY,
      `${presentation.obligation.label}  ${presentation.obligation.value}`,
      {
        fontFamily: UI_THEME.typography.fontFamily,
        fontSize: '12px',
        color: UI_THEME.text.danger,
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: layout.loanSelection.obligation.maxWidth },
      },
    ).setOrigin(0.5));
    presentation.loanSelection.products.forEach((product, index) => {
      const card = layout.loanSelection.card;
      const top = card.top + index * (card.height + card.gap);
      const cardGraphics = this.add.graphics();
      cardGraphics.fillStyle(UI_THEME.color.surface100, 1).fillRoundedRect(card.left, top, card.width, card.height, UI_THEME.radius.control);
      cardGraphics.lineStyle(1, UI_THEME.color.surface300, 1).strokeRoundedRect(card.left, top, card.width, card.height, UI_THEME.radius.control);
      root.add(cardGraphics);
      root.add(this.add.text(card.left + 18, top + 9, product.label, {
        fontFamily: UI_THEME.typography.fontFamily, fontSize: '15px', color: UI_THEME.text.strong, fontStyle: 'bold',
      }));
      root.add(this.add.text(
        card.left + 18,
        top + 31,
        `${product.principal.label} ${product.principal.value}  ·  ${product.interest.label} ${product.interest.value}`,
        { fontFamily: UI_THEME.typography.fontFamily, fontSize: '11px', color: UI_THEME.text.body },
      ));
      root.add(this.add.text(
        card.left + 18,
        top + 49,
        `${product.term.label} ${product.term.value}  ·  ${product.minimumRepayment.label} ${product.minimumRepayment.value}`,
        { fontFamily: UI_THEME.typography.fontFamily, fontSize: '10px', color: UI_THEME.text.muted },
      ));
      root.add(this.add.text(card.left + 18, top + 65, product.availabilityDescription, {
        fontFamily: UI_THEME.typography.fontFamily,
        fontSize: '9px',
        color: product.action.enabled ? UI_THEME.text.positive : UI_THEME.text.danger,
        fontStyle: 'bold',
      }));
      root.add(new WorkspaceActionButton(this, card.left + card.width - 92, top + card.height / 2, {
        label: product.action.label,
        width: 164,
        height: 36,
        enabled: actionsEnabled && product.action.enabled,
        onClick: () => this.runtime.dispatch({ type: 'bankruptcy/recover-with-loan', productId: product.id }),
      }));
    });
    root.add(new WorkspaceActionButton(this, layout.loanSelection.backButton.centerX, layout.loanSelection.backButton.centerY, {
      label: presentation.loanSelection.back.label,
      width: layout.loanSelection.backButton.width,
      height: layout.loanSelection.backButton.height,
      tone: 'ghost',
      enabled: actionsEnabled && presentation.loanSelection.back.enabled,
      onClick: () => {
        this.bankruptcyModalState = getNextBankruptcyModalState(this.bankruptcyModalState, 'back');
        this.render();
      },
    }));
  }

  private startBankruptcyAnimation(
    backdrop: Phaser.GameObjects.Rectangle,
    panelRoot: Phaser.GameObjects.Container,
    decisionRoot: Phaser.GameObjects.Container,
  ): void {
    const timeline = createBankruptcyAnimationTimeline();
    panelRoot.setY(panelRoot.y + 24).setScale(0.92).setAlpha(0);
    this.bankruptcyAnimationTargets.add(backdrop);
    this.bankruptcyAnimationTargets.add(panelRoot);
    this.bankruptcyAnimationTargets.add(decisionRoot);
    this.tweens.add({
      targets: backdrop,
      alpha: 1,
      duration: BANKRUPTCY_PRESENTATION_TIMING.backdropFadeInDurationMs,
      ease: 'Sine.easeOut',
    });
    this.tweens.add({
      targets: panelRoot,
      y: panelRoot.y - 24,
      scaleX: 1,
      scaleY: 1,
      alpha: 1,
      delay: BANKRUPTCY_PRESENTATION_TIMING.warningEnterDelayMs,
      duration: BANKRUPTCY_PRESENTATION_TIMING.warningEnterDurationMs,
      ease: 'Back.easeOut',
    });
    this.tweens.add({
      targets: decisionRoot,
      y: 0,
      alpha: 1,
      delay: timeline.choices.startMs,
      duration: BANKRUPTCY_PRESENTATION_TIMING.choicesEnterDurationMs,
      ease: 'Cubic.easeOut',
    });
    this.bankruptcyAnimationTimer = this.time.delayedCall(timeline.choicesEnabledAtMs, () => {
      this.bankruptcyAnimationTimer = undefined;
      if (this.runtime.getDisplayModel().status !== 'bankruptcy-pending' || this.bankruptcyModalState !== 'animating') return;
      this.bankruptcyModalState = getNextBankruptcyModalState(this.bankruptcyModalState, 'animation-complete');
      this.render();
    });
  }

  private clearBankruptcyAnimation(): void {
    this.bankruptcyAnimationTimer?.remove(false);
    this.bankruptcyAnimationTimer = undefined;
    this.bankruptcyAnimationTargets.forEach((target) => this.tweens.killTweensOf(target));
    this.bankruptcyAnimationTargets.clear();
  }

  private lockOfficeGameplayInput(): void {
    if (this.bankruptcyGameplayInputLocked) return;
    const office = this.scene.get(SCENE_KEYS.office) as OfficeScene;
    this.bankruptcyOfficeInputRestoreEnabled = this.entryFadeInDurationMs > 0 ? true : office.input.enabled;
    office.input.enabled = false;
    this.bankruptcyGameplayInputLocked = true;
  }

  private unlockOfficeGameplayInput(): void {
    if (!this.bankruptcyGameplayInputLocked) return;
    const office = this.scene.get(SCENE_KEYS.office) as OfficeScene;
    office.input.enabled = this.bankruptcyOfficeInputRestoreEnabled;
    this.bankruptcyGameplayInputLocked = false;
  }

  private finalizeBankruptcyAndLeaveForMainMenu(): void {
    if (this.bankruptcyFinalizationState === 'saving') return;
    this.bankruptcyFinalizationState = 'saving';
    const runToken = ++this.bankruptcyFinalizationRunToken;
    this.render();
    void this.runtime.finalizeBankruptcyAndPersist().then((result) => {
      if (runToken !== this.bankruptcyFinalizationRunToken) return;
      if (!result.accepted) {
        this.bankruptcyFinalizationState = 'failed';
        this.render();
        return;
      }
      this.leaveForMainMenu();
    }).catch(() => {
      if (runToken !== this.bankruptcyFinalizationRunToken) return;
      this.bankruptcyFinalizationState = 'failed';
      this.render();
    });
  }

  private renderTerminalState(root: Phaser.GameObjects.Container): void {
    root.add(this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x07111c, 0.98).setInteractive());
    if (this.bankruptcyFinalizationState === 'failed') {
      root.add(this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 52, GAME_TEXT.workspace.saveFailedTitle, {
        fontFamily: UI_THEME.typography.fontFamily, fontSize: '28px', color: '#ffbdc6', fontStyle: 'bold', align: 'center',
      }).setOrigin(0.5));
      root.add(this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 8, GAME_TEXT.workspace.saveFailedDescription, {
        fontFamily: UI_THEME.typography.fontFamily, fontSize: '14px', color: '#b7cae0', align: 'center',
      }).setOrigin(0.5));
      root.add(new WorkspaceActionButton(this, GAME_WIDTH / 2, GAME_HEIGHT / 2 + 62, {
        label: GAME_TEXT.workspace.retrySave,
        width: 220,
        height: 42,
        tone: 'danger',
        onClick: () => this.finalizeBankruptcyAndLeaveForMainMenu(),
      }));
      return;
    }
    root.add(this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2, TERMINAL_STATE_HEADER.title, {
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '38px', color: '#ffbdc6', fontStyle: 'bold', align: 'center',
    }).setOrigin(0.5));
  }

  private renderRuntimeHud(
    root: Phaser.GameObjects.Container,
    view: OfficeGameDisplayModel,
  ): void {
    const hudRoot = this.add.container(0, 0);
    const inputRoot = this.add.container(0, 0);
    const visualRoot = this.add.container(0, 0);
    const tooltipRoot = this.add.container(0, 0);
    root.add(hudRoot);
    hudRoot.add([inputRoot, visualRoot, tooltipRoot]);
    this.runtimeHudRoot = hudRoot;
    this.runtimeHudTooltipRoot = tooltipRoot;
    this.runtimeHudLayers = new RuntimeHudLayers(inputRoot, (staleVisualRoot) => staleVisualRoot.destroy(true));
    this.runtimeHudLayers.replaceVisual(visualRoot);
    this.renderTopBar(inputRoot, view, true);
    this.renderTimeControls(inputRoot, view, true);
    this.makeRuntimeHudInputOnly(inputRoot);
    this.renderRuntimeHudPassiveVisuals(visualRoot, view);
    this.syncRuntimeHudConditionalInputs();
  }

  private requestRuntimeHudRefresh(view: OfficeGameDisplayModel): void {
    if (!this.runtimeHudRefreshRequest.push(view)) return;
    this.events.once(Phaser.Scenes.Events.POST_UPDATE, this.flushRuntimeHudRefresh, this);
  }

  private flushRuntimeHudRefresh(): void {
    const view = this.runtimeHudRefreshRequest.consume();
    const layers = this.runtimeHudLayers;
    const hudRoot = this.runtimeHudRoot;
    if (view === undefined || layers === undefined || hudRoot === undefined || !layers.interactiveRoot.active) return;
    const refreshRoot = this.add.container(0, 0);
    layers.replaceVisual(refreshRoot);
    const tooltipIndex = this.runtimeHudTooltipRoot === undefined
      ? hudRoot.list.length
      : hudRoot.getIndex(this.runtimeHudTooltipRoot);
    hudRoot.addAt(refreshRoot, Math.max(0, tooltipIndex));
    this.renderRuntimeHudPassiveVisuals(refreshRoot, view);
    this.syncRuntimeHudConditionalInputs();
    this.applyRootTextQuality(refreshRoot);
  }

  private renderRuntimeHudPassiveVisuals(
    root: Phaser.GameObjects.Container,
    view: OfficeGameDisplayModel,
  ): void {
    this.renderTopBar(root, view, false);
    this.renderTimeControls(root, view, false);
  }

  private makeRuntimeHudInputOnly(root: Phaser.GameObjects.Container): void {
    for (const child of root.list) {
      if (child instanceof Phaser.GameObjects.Container) {
        this.makeRuntimeHudInputOnly(child);
      } else if (child.input === null) {
        (child as Phaser.GameObjects.GameObject & { setVisible(visible: boolean): unknown }).setVisible(false);
      } else {
        this.runtimeHudInputObjects.add(child);
        (child as Phaser.GameObjects.GameObject & { setAlpha(alpha: number): unknown }).setAlpha(0.001);
      }
    }
  }

  private rememberRuntimeHudConditionalInputs(
    key: string,
    root: Phaser.GameObjects.Container,
    firstChildIndex: number,
  ): void {
    this.runtimeHudConditionalInputGroups.set(key, root.list.slice(firstChildIndex));
  }

  private syncRuntimeHudConditionalInputs(): void {
    const visibility = new Map<string, boolean>([
      ['model-details', isModelStatusDetailsVisible(this.modelStatusInteractionState)],
      ['cash-details', isCashStatusDetailsVisible(this.cashStatusInteractionState)],
      ['customer-details', isCustomerStatusDetailsVisible(this.customerStatusInteractionState)],
      ['calendar', this.calendarOpen],
    ]);
    for (const [key, objects] of this.runtimeHudConditionalInputGroups) {
      const enabled = visibility.get(key) ?? false;
      for (const object of objects) this.setRuntimeHudInputEnabled(object, enabled);
    }
    const stableInputData = !this.hasPrimaryPointerDown();
    for (const [object, volatileInput] of this.runtimeHudVolatileInputs) {
      const enabled = stableInputData && (visibility.get(volatileInput.condition) ?? false);
      if (!enabled) volatileInput.onDisable?.();
      this.setRuntimeHudInputEnabled(object, enabled);
    }
  }

  private setRuntimeHudInputEnabled(gameObject: Phaser.GameObjects.GameObject, enabled: boolean): void {
    if (gameObject.input !== null) {
      if (enabled) this.input.enable(gameObject);
      else this.input.disable(gameObject, true);
    }
    if (!(gameObject instanceof Phaser.GameObjects.Container)) return;
    for (const child of gameObject.list) this.setRuntimeHudInputEnabled(child, enabled);
  }

  private cancelRuntimeHudRefresh(): void {
    if (!this.runtimeHudRefreshRequest.cancel()) return;
    this.events.off(Phaser.Scenes.Events.POST_UPDATE, this.flushRuntimeHudRefresh, this);
  }

  private handlePointerRelease(
    pointer: Phaser.Input.Pointer,
    currentlyOver: readonly Phaser.GameObjects.GameObject[] = [],
  ): void {
    if (pointer.button !== 0) return;
    if (this.workspaceMotion.activeMode !== null) {
      const office = this.scene.get(SCENE_KEYS.office) as OfficeScene;
      office.releasePrimaryPointerGesture(pointer, { allowWorldAction: false });
      this.input.stopPropagation();
      const claim = { id: pointer.id, downTime: pointer.downTime };
      const researchChanged = this.cancelResearchCanvasPointer(claim);
      const modelChanged = this.cancelModelCanvasPointer(claim);
      const shouldRebuild = this.renderGate.release(this.hasPrimaryPointerDown());
      if (researchChanged || modelChanged || shouldRebuild) this.render();
      return;
    }
    const hitsRuntimeHud = currentlyOver.some(
      (target) => this.runtimeHudInputObjects.has(target),
    );
    const researchOwnsPointer = this.researchCanvasDrag?.pointerId === pointer.id
      && this.researchCanvasDrag.downTime === pointer.downTime;
    const modelOwnsPointer = (
      (this.modelConnectionDrag?.pointerId === pointer.id
        && this.modelConnectionDrag.downTime === pointer.downTime)
      || (this.modelCanvasDrag?.pointerId === pointer.id
        && this.modelCanvasDrag.downTime === pointer.downTime)
    );
    if (pointer.wasCanceled || hitsRuntimeHud) {
      const office = this.scene.get(SCENE_KEYS.office) as OfficeScene;
      office.releasePrimaryPointerGesture(pointer, { allowWorldAction: false });
      this.input.stopPropagation();
      const researchChanged = this.cancelResearchCanvasPointer(pointer);
      const modelChanged = this.cancelModelCanvasPointer(pointer);
      const shouldRebuild = this.renderGate.release(this.hasPrimaryPointerDown());
      if (researchChanged || modelChanged || shouldRebuild) this.render();
      return;
    }
    if (researchOwnsPointer || modelOwnsPointer) {
      const office = this.scene.get(SCENE_KEYS.office) as OfficeScene;
      office.releasePrimaryPointerGesture(pointer, { allowWorldAction: false });
      this.input.stopPropagation();
      const researchChanged = researchOwnsPointer
        ? this.releaseResearchCanvasPointer(pointer)
        : false;
      const modelChanged = !modelOwnsPointer
        ? false
        : this.isModelCanvasPointerInside(pointer)
          ? this.releaseModelCanvasPointer(pointer)
          : this.cancelModelCanvasPointer(pointer);
      const shouldRebuild = this.renderGate.release(this.hasPrimaryPointerDown());
      if (researchChanged || modelChanged || shouldRebuild) this.render();
      return;
    }
    if (currentlyOver.length > 0) {
      const office = this.scene.get(SCENE_KEYS.office) as OfficeScene;
      office.releasePrimaryPointerGesture(pointer, { allowWorldAction: false });
      this.input.stopPropagation();
      const researchChanged = this.cancelResearchCanvasPointer(pointer);
      const modelChanged = this.cancelModelCanvasPointer(pointer);
      const shouldRebuild = this.renderGate.release(this.hasPrimaryPointerDown());
      if (researchChanged || modelChanged || shouldRebuild) this.render();
      return;
    }
    const researchChanged = this.releaseResearchCanvasPointer(pointer);
    const modelChanged = this.releaseModelCanvasPointer(pointer);
    const shouldRebuild = this.renderGate.release(this.hasPrimaryPointerDown());
    if (researchChanged || modelChanged || shouldRebuild) this.render();
  }

  private isModelCanvasPointerInside(pointer: Phaser.Input.Pointer): boolean {
    const viewport = this.modelCanvasViewport;
    if (viewport === null) return false;
    const logicalPointer = getLogicalPointerPosition(pointer, this.cameras.main);
    return logicalPointer.x >= viewport.x
      && logicalPointer.x <= viewport.x + viewport.width
      && logicalPointer.y >= viewport.y
      && logicalPointer.y <= viewport.y + viewport.height;
  }

  private handlePointerReleaseOutside(pointer: Phaser.Input.Pointer): void {
    if (pointer.button !== 0) return;
    const office = this.scene.get(SCENE_KEYS.office) as OfficeScene;
    office.releasePrimaryPointerGesture(pointer, { allowWorldAction: false });
    const researchChanged = this.cancelResearchCanvasPointer(pointer);
    const modelChanged = this.cancelModelCanvasPointer(pointer);
    const shouldRebuild = this.renderGate.release(this.hasPrimaryPointerDown());
    if (researchChanged || modelChanged || shouldRebuild) this.render();
  }

  private queueRuntimeHudBoundaryPointerRelease(pointer: Phaser.Input.Pointer): void {
    if (pointer.button !== 0) return;
    const claim = { id: pointer.id, downTime: pointer.downTime };
    const shouldSchedule = this.runtimeHudBoundaryReleasePointers.size === 0;
    this.runtimeHudBoundaryReleasePointers.set(`${claim.id}:${claim.downTime}`, claim);
    if (shouldSchedule) {
      this.events.once(
        Phaser.Scenes.Events.POST_UPDATE,
        this.flushRuntimeHudBoundaryPointerReleases,
        this,
      );
    }
  }

  private flushRuntimeHudBoundaryPointerReleases(): void {
    const claims = [...this.runtimeHudBoundaryReleasePointers.values()];
    this.runtimeHudBoundaryReleasePointers.clear();
    const office = this.scene.get(SCENE_KEYS.office) as OfficeScene;
    let canvasChanged = false;
    for (const claim of claims) {
      office.releasePrimaryPointerGesture(claim, { allowWorldAction: false });
      const researchChanged = this.cancelResearchCanvasPointer(claim);
      const modelChanged = this.cancelModelCanvasPointer(claim);
      canvasChanged = researchChanged || modelChanged || canvasChanged;
    }
    const shouldRebuild = this.renderGate.release(this.hasPrimaryPointerDown());
    if (canvasChanged || shouldRebuild) this.render();
  }

  private hasPrimaryPointerDown(): boolean {
    return this.input.manager.pointers.some((pointer) => pointer.primaryDown);
  }

  private renderTopBar(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel, interactive: boolean): void {
    const layout = getOverlayChromeLayout(GAME_WIDTH, GAME_HEIGHT).statusBar;
    root.add(new OverlaySurface(
      this,
      layout.x + layout.width / 2,
      layout.y + layout.height / 2,
      layout.width,
      layout.height,
      'chrome',
      interactive,
      interactive ? (pointer) => this.queueRuntimeHudBoundaryPointerRelease(pointer) : undefined,
    ));
    const statusInput = createStatusBarInputFromDisplayModel(view);
    const status = createStatusBarPresentation(statusInput);

    root.add(createUiIcon(this, 'calendar', 31, 40, 20, UI_THEME.color.textMuted));
    root.add(this.add.text(49, 24, status.date, { fontFamily: UI_THEME.typography.fontFamily, fontSize: '12px', color: UI_THEME.text.muted }));
    root.add(this.add.text(49, 40, status.time, { fontFamily: UI_THEME.typography.fontFamily, fontSize: '15px', color: UI_THEME.text.strong, fontStyle: 'bold' }));
    if (interactive) {
      const dateControl = this.add.rectangle(
        DATE_CONTROL_BOUNDS.x + DATE_CONTROL_BOUNDS.width / 2,
        DATE_CONTROL_BOUNDS.y + DATE_CONTROL_BOUNDS.height / 2,
        DATE_CONTROL_BOUNDS.width,
        DATE_CONTROL_BOUNDS.height,
        0x000000,
        0.001,
      ).setInteractive({ useHandCursor: true });
      bindPointerClaimedAction(dateControl, () => {
        this.calendarOpen = toggleCalendarOverlay(this.calendarOpen);
        const currentDateTime = this.runtime.getDisplayModel().dateTime;
        this.calendarMonth = this.calendarOpen
          ? { year: currentDateTime.year, month: currentDateTime.month }
          : null;
        this.render();
      }, () => { playUiSound(this, 'navigate'); });
      root.add(dateControl);
    }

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
    if (interactive) {
      const modelControl = this.add.rectangle(
        STATUS_BAR_MODEL_BASE_BOUNDS.x + STATUS_BAR_MODEL_BASE_BOUNDS.width / 2,
        STATUS_BAR_MODEL_BASE_BOUNDS.y + STATUS_BAR_MODEL_BASE_BOUNDS.height / 2,
        STATUS_BAR_MODEL_BASE_BOUNDS.width,
        STATUS_BAR_MODEL_BASE_BOUNDS.height,
        0x000000,
        0.001,
      ).setInteractive({ useHandCursor: true });
      bindPointerClaimedAction(
        modelControl,
        () => this.openTopBarWorkspace('model'),
        () => { playUiSound(this, 'navigate'); },
      );
      root.add(modelControl);
    }
    if (interactive || isModelStatusDetailsVisible(this.modelStatusInteractionState)) {
      this.renderModelStatusDetails(root, status.model, interactive);
    }

    this.renderCustomerStatus(root, statusInput, view.customerDemandHistory, interactive);

    this.renderCashStatus(root, view, interactive);
    this.renderResearchWorkforceMetric(root, statusInput, interactive);

    const settingsButton = STATUS_BAR_SETTINGS_BUTTON_LAYOUT;
    root.add(new Button(this, settingsButton.x, settingsButton.y, {
      label: '',
      onClick: () => this.openPauseMenu(),
      appearance: 'light',
      width: settingsButton.size,
      height: settingsButton.size,
      surfaceVisible: false,
      interactive,
    }));
    root.add(createUiIcon(this, 'settings', settingsButton.x, settingsButton.y, 22, UI_THEME.color.textMuted));

    if (interactive || this.calendarOpen) this.renderCalendarOverlay(root, view, interactive);
  }

  private renderCashStatus(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel, interactive: boolean): void {
    const presentation = createCashStatusPresentation({
      cash: view.cash,
      currentDate: view.dateTime,
      financeHistory: view.financeHistory,
      nextScheduledPayment: view.economy.nextScheduledPayment,
      interaction: this.cashStatusInteractionState,
    });
    const cashUpkeep = createCashUpkeepPresentation({
      cash: view.cash,
      scheduledPaymentTotal: view.economy.nextScheduledPayment.amount.total,
      daysUntilDue: view.economy.nextScheduledPayment.daysUntilDue,
      pulseElapsedMilliseconds: this.time.now,
    });
    const x = STATUS_BAR_METRIC_ICON_X.cash;
    root.add(createUiIcon(this, 'cash', x, 40, 19, UI_THEME.color.textMuted));
    root.add(this.add.text(x + 18, 16, presentation.base.label, {
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '10px', color: UI_THEME.text.muted,
    }));
    root.add(this.add.text(x + 18, 29, presentation.base.value, {
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '14px', color: UI_THEME.text.strong, fontStyle: 'bold',
    }));
    this.cashUpkeepText = this.add.text(x + 18, 48, cashUpkeep.text, {
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '10px', color: UI_THEME.text.danger, fontStyle: 'bold',
    }).setAlpha(cashUpkeep.alpha);
    this.cashUpkeepFlashing = cashUpkeep.flashing;
    root.add(this.cashUpkeepText);
    const base = STATUS_BAR_CASH_BASE_BOUNDS;
    this.registerTutorialTarget('status:cash', root, base);
    if (interactive) {
      const baseControl = this.add.rectangle(
        base.x + base.width / 2,
        base.y + base.height / 2,
        base.width,
        base.height,
        0x000000,
        0.001,
      ).setInteractive({ useHandCursor: true });
      bindPointerClaimedAction(
        baseControl,
        () => this.openTopBarWorkspace(presentation.workspace),
        () => { playUiSound(this, 'navigate'); },
      );
      root.add(baseControl);
    }

    if (!interactive && !presentation.detailsVisible) return;
    const firstDetailsChildIndex = root.list.length;
    const details = CASH_STATUS_DETAILS_BOUNDS;
    root.add(new OverlaySurface(
      this,
      details.x + details.width / 2,
      details.y + details.height / 2,
      details.width,
      details.height,
      'chrome',
      interactive,
      interactive ? (pointer) => this.queueRuntimeHudBoundaryPointerRelease(pointer) : undefined,
    ));
    root.add(this.add.text(details.x + 16, details.y + 12, presentation.title, {
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '14px', color: UI_THEME.text.strong, fontStyle: 'bold',
    }));
    root.add(this.add.text(
      details.x + 90,
      details.y + 14,
      GAME_TEXT.workspace.dailyFinanceSummary(presentation.summary.income, presentation.summary.expense, presentation.summary.netChange),
      { fontFamily: UI_THEME.typography.fontFamily, fontSize: '10px', color: UI_THEME.text.muted },
    ));

    const columns = [
      { id: 'income', title: GAME_TEXT.workspace.todayIncome, x: details.x + 16, rows: presentation.incomeRows, tone: UI_THEME.text.positive },
      { id: 'expense', title: GAME_TEXT.workspace.todayExpense, x: details.x + 194, rows: presentation.expenseRows, tone: UI_THEME.text.danger },
      { id: 'upkeep', title: GAME_TEXT.workspace.nextRegularWithdrawal, x: details.x + 372, rows: presentation.upkeep.rows, tone: UI_THEME.text.primary },
    ] as const;
    columns.forEach((column) => {
      root.add(this.add.text(column.x, details.y + 43, column.title, {
        fontFamily: UI_THEME.typography.fontFamily, fontSize: '10px', color: column.tone, fontStyle: 'bold',
      }));
      const rows = column.rows.length === 0
        ? [GAME_TEXT.workspace.noChangeRow]
        : column.rows;
      rows.forEach((row, index) => {
        const y = details.y + 64 + index * 16;
        root.add(this.add.text(column.x, y, row.label, {
          fontFamily: UI_THEME.typography.fontFamily, fontSize: '9px', color: UI_THEME.text.muted,
        }));
        root.add(this.add.text(column.x + 162, y, row.value, {
          fontFamily: UI_THEME.typography.fontFamily, fontSize: '9px', color: UI_THEME.text.strong, fontStyle: 'bold', align: 'right',
        }).setOrigin(1, 0));
      });
      if (column.id !== 'upkeep') return;
      root.add(this.add.text(column.x, details.y + details.height - 24, GAME_TEXT.workspace.upkeepTotal(presentation.upkeep.dateLabel), {
        fontFamily: UI_THEME.typography.fontFamily, fontSize: '9px', color: UI_THEME.text.muted,
      }));
      root.add(this.add.text(column.x + 162, details.y + details.height - 24, presentation.upkeep.total, {
        fontFamily: UI_THEME.typography.fontFamily, fontSize: '9px', color: UI_THEME.text.strong, fontStyle: 'bold', align: 'right',
      }).setOrigin(1, 0));
    });
    if (interactive) {
      const detailsControl = this.add.rectangle(
        details.x + details.width / 2,
        details.y + details.height / 2,
        details.width,
        details.height,
        0x000000,
        0.001,
      ).setInteractive({ useHandCursor: true });
      bindPointerClaimedAction(
        detailsControl,
        () => this.openTopBarWorkspace(presentation.workspace),
        () => { playUiSound(this, 'navigate'); },
      );
      root.add(detailsControl);
      this.rememberRuntimeHudConditionalInputs('cash-details', root, firstDetailsChildIndex);
    }
  }

  private renderModelStatusDetails(
    root: Phaser.GameObjects.Container,
    model: ReturnType<typeof createStatusBarPresentation>['model'],
    interactive: boolean,
  ): void {
    const firstDetailsChildIndex = root.list.length;
    const details = MODEL_STATUS_DETAILS_BOUNDS;
    root.add(new OverlaySurface(
      this,
      details.x + details.width / 2,
      details.y + details.height / 2,
      details.width,
      details.height,
      'chrome',
      interactive,
      interactive ? (pointer) => this.queueRuntimeHudBoundaryPointerRelease(pointer) : undefined,
    ));
    root.add(this.add.text(details.x + 18, details.y + 14, model.label, {
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '14px', color: UI_THEME.text.strong, fontStyle: 'bold',
    }));
    root.add(this.add.text(details.x + 18, details.y + 35, `${model.primaryLine} · ${model.secondaryLine}`, {
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '10px', color: UI_THEME.text.muted,
    }));
    const graphLeft = details.x + 84;
    const graphWidth = 238;
    model.bars.forEach((bar, index) => {
      const y = details.y + 70 + index * 24;
      root.add(this.add.text(details.x + 18, y - 6, bar.label, {
        fontFamily: UI_THEME.typography.fontFamily, fontSize: '11px', color: UI_THEME.text.body, fontStyle: 'bold',
      }));
      root.add(this.add.rectangle(graphLeft + graphWidth / 2, y, graphWidth, 12, UI_THEME.color.surface300));
      if (bar.ratio > 0) root.add(this.add.rectangle(graphLeft + graphWidth * bar.ratio / 2, y, graphWidth * bar.ratio, 12, bar.color));
      root.add(this.add.text(details.x + details.width - 18, y - 7, bar.value, {
        fontFamily: UI_THEME.typography.fontFamily, fontSize: '11px', color: UI_THEME.text.strong, fontStyle: 'bold', align: 'right',
      }).setOrigin(1, 0));
    });
    if (interactive) {
      const detailsControl = this.add.rectangle(
        details.x + details.width / 2,
        details.y + details.height / 2,
        details.width,
        details.height,
        0x000000,
        0.001,
      ).setInteractive({ useHandCursor: true });
      bindPointerClaimedAction(
        detailsControl,
        () => this.openTopBarWorkspace('model'),
        () => { playUiSound(this, 'navigate'); },
      );
      root.add(detailsControl);
      this.rememberRuntimeHudConditionalInputs('model-details', root, firstDetailsChildIndex);
    }
  }

  private renderTimeControls(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel, interactive: boolean): void {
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
    root.add(new OverlaySurface(
      this,
      layout.surface.x,
      layout.surface.y,
      layout.surface.width,
      layout.surface.height,
      'chrome',
      interactive,
      interactive ? (pointer) => this.queueRuntimeHudBoundaryPointerRelease(pointer) : undefined,
    ));
    this.button(root, layout.stopButton.x, layout.stopButton.y, TIME_STOP_BUTTON_ICON, () => this.runtime.dispatch({ type: 'time/pause' }), view.speed === 0 ? 'accent' : 'normal', TIME_STOP_BUTTON_WIDTH, TIME_STOP_BUTTON_HEIGHT, true, interactive);
    STANDARD_RUNNING_GAME_SPEEDS.forEach((speed, index) => {
      const position = layout.speedButtons[index];
      this.button(root, position.x, position.y, `${speed}×`, () => this.runtime.dispatch({ type: 'time/set-speed', speed }), view.speed === speed ? 'accent' : 'normal', TIME_SPEED_BUTTON_WIDTH, TIME_SPEED_BUTTON_HEIGHT, true, interactive);
    });
  }

  private renderCustomerStatus(
    root: Phaser.GameObjects.Container,
    input: ReturnType<typeof createStatusBarInputFromDisplayModel>,
    hourlyDemandHistory: OfficeGameDisplayModel['customerDemandHistory'],
    interactive: boolean,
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
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '10px', color: UI_THEME.text.muted,
    }));
    root.add(this.add.text(x + 18, 30, presentation.customer.value, {
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '12px', color: UI_THEME.text.strong, fontStyle: 'bold',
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
    this.registerTutorialTarget('status:server-usage', root, {
      x: usageBar.left,
      y: usageBar.centerY - usageBar.height / 2,
      width: usageBar.width,
      height: usageBar.height,
    });
    this.registerTutorialTarget(
      'status:customers',
      root,
      createTutorialCustomerGrowthTarget(base, usageBar),
    );
    if (interactive) {
      const baseControl = this.add.rectangle(
        base.x + base.width / 2,
        base.y + base.height / 2,
        base.width,
        base.height,
        0x000000,
        0.001,
      ).setInteractive({ useHandCursor: true });
      bindPointerClaimedAction(baseControl, () => {
        this.customerStatusInteractionState = updateCustomerStatusInteractionState(
          this.customerStatusInteractionState,
          { type: 'toggle-details' },
        );
        this.render();
      }, () => { playUiSound(this, 'navigate'); });
      root.add(baseControl);
    }

    if (!interactive && !presentation.details.visible) return;
    const firstDetailsChildIndex = root.list.length;
    const details = CUSTOMER_STATUS_DETAILS_BOUNDS;
    root.add(new OverlaySurface(
      this,
      details.x + details.width / 2,
      details.y + details.height / 2,
      details.width,
      details.height,
      'chrome',
      interactive,
      interactive ? (pointer) => this.queueRuntimeHudBoundaryPointerRelease(pointer) : undefined,
    ));
    root.add(this.add.text(details.x + 16, details.y + 12, presentation.details.title, {
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '14px', color: UI_THEME.text.strong, fontStyle: 'bold',
    }));
    this.renderCustomerDemandChart(root, presentation.details.chart, presentation.details.summary, details, interactive);
    if (interactive) {
      this.rememberRuntimeHudConditionalInputs('customer-details', root, firstDetailsChildIndex);
    }
  }

  private renderCustomerDemandChart(
    root: Phaser.GameObjects.Container,
    chart: CustomerDemandChartPresentation,
    summary: { readonly revenue: string; readonly trust: string; readonly overload: string },
    details: typeof CUSTOMER_STATUS_DETAILS_BOUNDS,
    interactive: boolean,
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
        fontFamily: UI_THEME.typography.fontFamily, fontSize: '9px', color: UI_THEME.text.muted,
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
        fontFamily: UI_THEME.typography.fontFamily, fontSize: '8px', color: UI_THEME.text.muted, align: 'right',
      }).setOrigin(1, 0.5));
    });
    root.add(graphics);
    root.add(this.add.text(details.x + 12, plotTop - 2, chart.yAxis.title, {
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '8px', color: UI_THEME.text.muted,
    }).setOrigin(0, 1));

    if (chart.points.length === 0) {
      root.add(this.add.text(plotLeft + plotWidth / 2, plotTop + plotHeight / 2, GAME_TEXT.workspace.noHourlyDemandData, {
        fontFamily: UI_THEME.typography.fontFamily, fontSize: '11px', color: UI_THEME.text.muted,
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
      if (interactive) {
        target.setInteractive({ cursor: 'help' });
        this.runtimeHudVolatileInputs.set(target, {
          condition: 'customer-details',
          onDisable: () => {
            activeTooltip?.destroy(true);
            activeTooltip = null;
          },
        });
        target.on('pointerover', () => {
          activeTooltip?.destroy(true);
          activeTooltip = this.createCustomerDemandChartTooltip(root, point, series, anchorX, anchorY, details);
        });
        target.on('pointerout', () => {
          activeTooltip?.destroy(true);
          activeTooltip = null;
        });
      }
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
        fontFamily: UI_THEME.typography.fontFamily, fontSize: '8px', color: UI_THEME.text.muted,
      }).setOrigin(0.5, 0));
    });
    root.add(this.add.text(details.x + details.width - 16, details.y + details.height - 17, [
      summary.revenue,
      summary.trust,
      summary.overload,
    ].join('  ·  '), {
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '8px', color: UI_THEME.text.muted, align: 'right',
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
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '8px', color: UI_THEME.text.mutedDark,
    }));
    tooltip.add(this.add.text(x + 10, y + 23, presentation.seriesLabel, {
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '10px', color: toCssColor(presentation.color), fontStyle: 'bold',
    }));
    tooltip.add(this.add.text(x + width - 10, y + 23, presentation.valueLabel, {
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '10px', color: UI_THEME.text.onDark, fontStyle: 'bold', align: 'right',
    }).setOrigin(1, 0));
    (this.runtimeHudTooltipRoot ?? root).add(tooltip);
    return tooltip;
  }

  private renderResearchWorkforceMetric(
    root: Phaser.GameObjects.Container,
    input: ReturnType<typeof createStatusBarInputFromDisplayModel>,
    interactive: boolean,
  ): void {
    const presentation = createResearchWorkforceMetricPresentation({
      totalResearchPower: input.totalResearchPower,
      activeResearch: input.activeResearch,
    });
    const x = STATUS_BAR_METRIC_ICON_X['research-workforce'];
    root.add(createUiIcon(this, presentation.base.icon, x, 40, 19, UI_THEME.color.primary600));
    if (presentation.progress === null) {
      root.add(this.add.text(x + 18, 23, presentation.base.topLine, {
        fontFamily: UI_THEME.typography.fontFamily, fontSize: '10px', color: UI_THEME.text.muted,
      }));
      root.add(this.add.text(x + 18, 38, presentation.base.bottomLine, {
        fontFamily: UI_THEME.typography.fontFamily, fontSize: '14px', color: UI_THEME.text.primary, fontStyle: 'bold',
      }));
    } else {
      root.add(this.add.text(x + 18, ACTIVE_RESEARCH_TEXT_LAYOUT.topY, presentation.base.topLine, {
        fontFamily: UI_THEME.typography.fontFamily,
        fontSize: '11px',
        color: UI_THEME.text.primary,
        fontStyle: 'bold',
        fixedWidth: RESEARCH_PROGRESS_BAR_LAYOUT.width - ACTIVE_RESEARCH_TEXT_LAYOUT.percentReservedWidth,
        maxLines: 1,
      }));
      root.add(this.add.text(x + 18, ACTIVE_RESEARCH_TEXT_LAYOUT.bottomY, presentation.base.bottomLine, {
        fontFamily: UI_THEME.typography.fontFamily,
        fontSize: '11px',
        color: UI_THEME.text.strong,
        fontStyle: 'bold',
        fixedWidth: RESEARCH_PROGRESS_BAR_LAYOUT.width,
        maxLines: 1,
      }));
      root.add(this.add.text(
        RESEARCH_PROGRESS_BAR_LAYOUT.left + RESEARCH_PROGRESS_BAR_LAYOUT.width,
        ACTIVE_RESEARCH_TEXT_LAYOUT.topY,
        presentation.progress.percentLabel,
        { fontFamily: UI_THEME.typography.fontFamily, fontSize: '11px', color: UI_THEME.text.muted, align: 'right' },
      ).setOrigin(1, 0));
      root.add(this.add.rectangle(
        RESEARCH_PROGRESS_BAR_LAYOUT.left + RESEARCH_PROGRESS_BAR_LAYOUT.width / 2,
        RESEARCH_PROGRESS_BAR_LAYOUT.centerY,
        RESEARCH_PROGRESS_BAR_LAYOUT.width,
        RESEARCH_PROGRESS_BAR_LAYOUT.height,
        UI_THEME.color.surface300,
      ));
      if (presentation.progress.ratio > 0) {
        const fillWidth = RESEARCH_PROGRESS_BAR_LAYOUT.width * presentation.progress.ratio;
        root.add(this.add.rectangle(
          RESEARCH_PROGRESS_BAR_LAYOUT.left + fillWidth / 2,
          RESEARCH_PROGRESS_BAR_LAYOUT.centerY,
          fillWidth,
          RESEARCH_PROGRESS_BAR_LAYOUT.height,
          UI_THEME.color.primary600,
        ));
      }
    }
    if (interactive) {
      const baseControl = this.add.rectangle(
        RESEARCH_WORKFORCE_BASE_BOUNDS.x + RESEARCH_WORKFORCE_BASE_BOUNDS.width / 2,
        RESEARCH_WORKFORCE_BASE_BOUNDS.y + RESEARCH_WORKFORCE_BASE_BOUNDS.height / 2,
        RESEARCH_WORKFORCE_BASE_BOUNDS.width,
        RESEARCH_WORKFORCE_BASE_BOUNDS.height,
        0x000000,
        0.001,
      ).setInteractive({ useHandCursor: true });
      bindPointerClaimedAction(
        baseControl,
        () => this.openTopBarWorkspace(presentation.base.workspace),
        () => { playUiSound(this, 'navigate'); },
      );
      root.add(baseControl);
    }
  }

  private openTopBarWorkspace(workspace: ManagementTab): void {
    this.calendarOpen = false;
    this.researcherSeatPopupItemId = null;
    this.researcherSeatPopupFailure = null;
    this.closeServerRackPopup(false);
    this.prepareWorkspaceOpen();
    this.workspaceOpen = true;
    this.tab = workspace;
    this.managementScroll = 0;
    this.cashStatusInteractionState = createCashStatusInteractionState();
    this.render();
  }

  private renderCalendarOverlay(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel, interactive: boolean): void {
    const firstCalendarChildIndex = root.list.length;
    const overlay = CALENDAR_OVERLAY_LAYOUT;
    const displayedMonth = this.calendarMonth ?? { year: view.dateTime.year, month: view.dateTime.month };
    const calendar = createCalendarOverlayPresentation({
      currentDate: view.dateTime,
      displayedMonth,
      economy: view.economy,
      financeHistory: view.financeHistory,
      loanProductsById: createCalendarLoanProductsById(view.economy.loanTemplates),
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
      'chrome',
      interactive,
      interactive ? (pointer) => this.queueRuntimeHudBoundaryPointerRelease(pointer) : undefined,
    ));
    root.add(this.add.text(layout.titleX, layout.titleY, header.title, {
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '16px', color: UI_THEME.text.strong, fontStyle: 'bold',
    }));

    calendar.weekdayLabels.forEach((label, column) => {
      const x = layout.gridX + column * layout.cellWidth + layout.cellWidth / 2;
      root.add(this.add.text(x, layout.weekdayY, label, {
        fontFamily: UI_THEME.typography.fontFamily, fontSize: '10px', color: column === 0 ? UI_THEME.text.danger : UI_THEME.text.muted, fontStyle: 'bold',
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
          fontFamily: UI_THEME.typography.fontFamily, fontSize: '10px', color: cell.isToday ? UI_THEME.text.primary : UI_THEME.text.body, fontStyle: cell.isToday ? 'bold' : 'normal',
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
        fontFamily: UI_THEME.typography.fontFamily, fontSize: '10px', color: UI_THEME.text.body,
      }).setOrigin(0, 0.5));
    });

    const previousMonthButton = new WorkspaceActionButton(this, layout.previousMonthX, layout.navigationY, {
      label: GAME_TEXT.calendar.previousMonth,
      width: 132,
      height: 28,
      tone: 'ghost',
      interactive,
      onClick: () => {
        const currentDateTime = this.runtime.getDisplayModel().dateTime;
        this.calendarMonth = moveCalendarMonth(
          this.calendarMonth ?? { year: currentDateTime.year, month: currentDateTime.month },
          -1,
        );
        this.render();
      },
    });
    const nextMonthButton = new WorkspaceActionButton(this, layout.nextMonthX, layout.navigationY, {
      label: GAME_TEXT.calendar.nextMonth,
      width: 132,
      height: 28,
      tone: 'ghost',
      interactive,
      onClick: () => {
        const currentDateTime = this.runtime.getDisplayModel().dateTime;
        this.calendarMonth = moveCalendarMonth(
          this.calendarMonth ?? { year: currentDateTime.year, month: currentDateTime.month },
          1,
        );
        this.render();
      },
    });
    root.add([previousMonthButton, nextMonthButton]);
    if (interactive) {
      this.runtimeHudVolatileInputs.set(previousMonthButton, { condition: 'calendar' });
      this.runtimeHudVolatileInputs.set(nextMonthButton, { condition: 'calendar' });
      this.rememberRuntimeHudConditionalInputs('calendar', root, firstCalendarChildIndex);
    }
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

  private renderWorkspaceBackdrop(root: Phaser.GameObjects.Container): void {
    const backdrop = this.add.rectangle(
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2,
      GAME_WIDTH,
      GAME_HEIGHT,
      UI_THEME.color.chrome950,
      WORKSPACE_BACKDROP_ALPHA,
    ).setInteractive({ useHandCursor: false });
    backdrop.on('pointerup', () => {
      playUiSound(this, 'navigate');
      this.requestWorkspaceClose();
    });
    root.add(backdrop);
  }

  private stopWorkspaceMotion(discardCloseCallbacks: boolean): void {
    this.workspaceMotionTween?.stop();
    this.workspaceMotionTween = undefined;
    this.workspaceMotion.detach(this.workspaceVisualRoot);
    this.workspaceMotion.cancel();
    this.clearWorkspaceMotionInputBlocker();
    this.workspaceMotionFollowers.length = 0;
    if (discardCloseCallbacks) this.workspaceCloseCallbacks.length = 0;
  }

  private closeWorkspaceImmediately(): void {
    this.stopWorkspaceMotion(true);
    this.workspaceOpen = false;
    this.lastRenderedWorkspaceOpen = false;
  }

  private prepareWorkspaceOpen(): void {
    if (this.workspaceMotion.activeMode !== 'exit') return;
    this.workspaceCloseCallbacks.length = 0;
    this.startWorkspaceMotion('enter', true);
  }

  private renderAfterWorkspaceClose(): void {
    if (this.workspaceOpen) {
      this.requestWorkspaceClose();
      return;
    }
    this.render();
  }

  private startWorkspaceMotion(mode: 'enter' | 'exit', preserveOpenness = false): void {
    this.workspaceMotionTween?.stop();
    this.cancelWorkspaceCanvasGestures();
    const run = this.workspaceMotion.begin(mode, { preserveOpenness });
    this.ensureWorkspaceMotionInputBlocker();
    this.workspaceMotionTween = this.tweens.add({
      targets: run.progress,
      value: run.to,
      duration: run.durationMs,
      ease: run.ease,
      onUpdate: () => this.workspaceMotion.update(run.token, run.progress.value),
      onComplete: () => this.completeWorkspaceMotion(run),
    });
  }

  private cancelWorkspaceCanvasGestures(): void {
    this.researchCanvasDrag = null;
    this.modelCanvasDrag = null;
    this.modelConnectionDrag = null;
  }

  private completeWorkspaceMotion(run: WorkspaceMotionRun): void {
    const result = this.workspaceMotion.complete(run.token);
    if (result === null) return;
    this.workspaceMotionTween = undefined;
    this.clearWorkspaceMotionInputBlocker();
    if (result === 'entered') return;
    this.workspaceOpen = false;
    const callbacks = this.workspaceCloseCallbacks.splice(0);
    callbacks.forEach((callback) => callback());
    this.render();
  }

  private ensureWorkspaceMotionInputBlocker(): void {
    if (this.workspaceMotionInputBlocker?.active === true || this.root === undefined) return;
    const blocker = this.add.rectangle(
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2,
      GAME_WIDTH,
      GAME_HEIGHT,
      0x000000,
      0.001,
    ).setInteractive({ useHandCursor: false });
    const stopBlockerInput = (...args: unknown[]): void => {
      const event = args.at(-1) as { stopPropagation?: () => void } | undefined;
      event?.stopPropagation?.();
    };
    blocker.on('pointerdown', stopBlockerInput);
    blocker.on('pointerup', stopBlockerInput);
    blocker.on('pointermove', stopBlockerInput);
    this.workspaceMotionInputBlocker = blocker;
    this.root.add(blocker);
  }

  private clearWorkspaceMotionInputBlocker(): void {
    this.workspaceMotionInputBlocker?.destroy();
    this.workspaceMotionInputBlocker = undefined;
  }

  private requestWorkspaceClose(afterClose?: () => void): void {
    if (afterClose !== undefined) this.workspaceCloseCallbacks.push(afterClose);
    if (!this.workspaceOpen) {
      const callbacks = this.workspaceCloseCallbacks.splice(0);
      callbacks.forEach((callback) => callback());
      return;
    }
    if (this.workspaceMotion.activeMode === 'exit') return;
    if (this.workspaceVisualRoot === undefined) {
      this.workspaceOpen = false;
      const callbacks = this.workspaceCloseCallbacks.splice(0);
      callbacks.forEach((callback) => callback());
      this.render();
      return;
    }
    this.startWorkspaceMotion('exit');
  }

  private renderLeftRail(root: Phaser.GameObjects.Container): void {
    const layout = getOverlayChromeLayout(GAME_WIDTH, GAME_HEIGHT).leftRail;
    root.add(new OverlaySurface(
      this,
      layout.x + layout.width / 2,
      layout.y + layout.height / 2,
      layout.width,
      layout.height,
      'chrome',
      true,
      (pointer) => this.queueRuntimeHudBoundaryPointerRelease(pointer),
    ));
    root.add(getLeftRailSeparatorLayouts(layout).map((separator) => this.add.rectangle(
      separator.x + separator.width / 2,
      separator.y,
      separator.width,
      separator.height,
      UI_THEME.color.surface300,
      1,
    )));
    const activeMenu = getPrimaryMenuForManagementTab(this.tab);
    LEFT_MENU_ITEMS.forEach((item, index) => {
      const menuLayout = getLeftRailMenuItemLayout(layout.y, index);
      const centerY = menuLayout.buttonCenterY;
      if (item.id === 'research' || item.id === 'model' || item.id === 'facility') {
        this.registerTutorialTarget(`menu:${item.id}`, root, {
          x: layout.x + LEFT_RAIL_BUTTON_LAYOUT.horizontalInset,
          y: menuLayout.interaction.top,
          width: layout.width - LEFT_RAIL_BUTTON_LAYOUT.horizontalInset * 2,
          height: menuLayout.interaction.height,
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
    this.researcherSeatPopupFailure = null;
    this.closeServerRackPopup(false);
    const tutorial = this.runtime.getDisplayModel().tutorial;
    if (tutorial.status === 'active' && tutorial.step === 'open-office-overview' && menu === 'facility') {
      const result = this.runtime.dispatch({ type: 'tutorial/open-office-overview' });
      if (result.accepted) {
        this.prepareWorkspaceOpen();
        this.workspaceOpen = true;
        this.tab = 'facility';
        this.managementScroll = 0;
        this.render();
      }
      return;
    }
    const transition = getWorkspaceTransition(
      getPrimaryMenuForManagementTab(this.tab),
      this.workspaceOpen && this.workspaceMotion.activeMode !== 'exit',
      menu,
    );
    if (!transition.open) {
      this.requestWorkspaceClose();
      return;
    }
    this.prepareWorkspaceOpen();
    this.workspaceOpen = true;
    this.tab = transition.tab;
    this.managementScroll = transition.managementScroll;
    this.render();
  }

  private ensureResearchCanvasPan(
    layout: {
      readonly contentWidth: number;
      readonly contentHeight: number;
      readonly nodes: readonly { readonly id: string; readonly x: number; readonly y: number }[];
    },
    viewport: { readonly width: number; readonly height: number },
    initialFocusId?: string,
  ): void {
    this.researchCanvasLayoutSize = { width: layout.contentWidth, height: layout.contentHeight };
    const fitZoom = getResearchCanvasFitZoom(this.researchCanvasLayoutSize, viewport);
    if (this.researchPanInitialized) this.researchZoom = Math.max(fitZoom, this.researchZoom);
    const content = {
      width: layout.contentWidth * this.researchZoom,
      height: layout.contentHeight * this.researchZoom,
    };
    this.researchCanvasContentSize = content;
    this.researchPan = resolveResearchCanvasViewPan(
      this.researchPanInitialized ? this.researchPan : null,
      layout.nodes.find((node) => node.id === initialFocusId),
      this.researchZoom,
      this.researchCanvasLayoutSize,
      viewport,
    );
    this.researchPanInitialized = true;
  }

  private beginResearchCanvasPan(pointer: Phaser.Input.Pointer, event: { stopPropagation(): void }): void {
    if (!pointer.leftButtonDown()) return;
    event.stopPropagation();
    this.input.stopPropagation();
    const logicalPointer = getLogicalPointerPosition(pointer, this.cameras.main);
    this.researchCanvasDrag = { pointerId: pointer.id, downTime: pointer.downTime, lastX: logicalPointer.x, lastY: logicalPointer.y };
    this.render(true);
  }

  private handleResearchCanvasPointerMove(pointer: Phaser.Input.Pointer): void {
    if (this.workspaceMotion.activeMode !== null) return;
    const drag = this.researchCanvasDrag;
    if (drag === null || pointer.id !== drag.pointerId) return;
    if (pointer.downTime !== drag.downTime) {
      this.researchCanvasDrag = null;
      return;
    }
    this.input.stopPropagation();
    if (!pointer.primaryDown || !this.workspaceOpen || this.tab !== 'research') return;
    const logicalPointer = getLogicalPointerPosition(pointer, this.cameras.main);
    const delta = { x: logicalPointer.x - drag.lastX, y: logicalPointer.y - drag.lastY };
    this.researchCanvasDrag = { ...drag, lastX: logicalPointer.x, lastY: logicalPointer.y };
    if (delta.x === 0 && delta.y === 0) return;
    const viewport = this.getResearchTreeViewport();
    const nextPan = moveResearchCanvasPan(this.researchPan, delta, this.researchCanvasContentSize, viewport);
    if (nextPan.x === this.researchPan.x && nextPan.y === this.researchPan.y) return;
    this.researchPan = nextPan;
    this.render(true);
  }

  private handleModelStatusPointerMove(pointer: Phaser.Input.Pointer): void {
    if (this.workspaceMotion.activeMode !== null || this.endingActive || this.pauseMenu !== 'closed') return;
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
    if (this.workspaceMotion.activeMode !== null || this.endingActive || this.pauseMenu !== 'closed') return;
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
    if (
      this.workspaceMotion.activeMode !== null
      || this.endingActive
      || this.pauseMenu !== 'closed'
      || this.isBlockingTutorialGuidanceActive(this.runtime.getDisplayModel())
    ) return;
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

  private releaseResearchCanvasPointer(pointer: Phaser.Input.Pointer): boolean {
    if (this.researchCanvasDrag?.pointerId !== pointer.id) return false;
    if (this.researchCanvasDrag.downTime !== pointer.downTime) {
      this.researchCanvasDrag = null;
      return false;
    }
    this.input.stopPropagation();
    this.researchCanvasDrag = null;
    return true;
  }

  private cancelResearchCanvasPointer(claim: PointerPressClaim): boolean {
    if (
      this.researchCanvasDrag?.pointerId !== claim.id
      || this.researchCanvasDrag.downTime !== claim.downTime
    ) return false;
    this.researchCanvasDrag = null;
    return true;
  }

  private beginModelCanvasPan(pointer: Phaser.Input.Pointer, event: { stopPropagation(): void }): void {
    if (!pointer.leftButtonDown()) return;
    event.stopPropagation();
    this.input.stopPropagation();
    const logicalPointer = getLogicalPointerPosition(pointer, this.cameras.main);
    this.modelCanvasDrag = {
      pointerId: pointer.id,
      downTime: pointer.downTime,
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
    this.input.stopPropagation();
    const logicalPointer = getLogicalPointerPosition(pointer, this.cameras.main);
    this.modelConnectionDrag = { pointerId: pointer.id, downTime: pointer.downTime, nodeId, currentX: logicalPointer.x, currentY: logicalPointer.y };
    this.render(true);
  }

  private handleModelCanvasPointerMove(pointer: Phaser.Input.Pointer): void {
    if (this.workspaceMotion.activeMode !== null) return;
    const connectionOwnsPointer = this.modelConnectionDrag?.pointerId === pointer.id
      && this.modelConnectionDrag.downTime === pointer.downTime;
    const canvasOwnsPointer = this.modelCanvasDrag?.pointerId === pointer.id
      && this.modelCanvasDrag.downTime === pointer.downTime;
    if (!connectionOwnsPointer && !canvasOwnsPointer) {
      if (this.modelConnectionDrag?.pointerId === pointer.id) this.modelConnectionDrag = null;
      if (this.modelCanvasDrag?.pointerId === pointer.id) this.modelCanvasDrag = null;
      return;
    }
    this.input.stopPropagation();
    if (!this.workspaceOpen || this.tab !== 'model') return;
    const logicalPointer = getLogicalPointerPosition(pointer, this.cameras.main);
    if (connectionOwnsPointer && this.modelConnectionDrag !== null && pointer.primaryDown) {
      if (logicalPointer.x === this.modelConnectionDrag.currentX && logicalPointer.y === this.modelConnectionDrag.currentY) return;
      this.modelConnectionDrag = { ...this.modelConnectionDrag, currentX: logicalPointer.x, currentY: logicalPointer.y };
      this.render(true);
      return;
    }
    const drag = this.modelCanvasDrag;
    if (!canvasOwnsPointer || drag === null || !pointer.primaryDown || this.modelCanvasViewport === null) return;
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

  private releaseModelCanvasPointer(pointer: Phaser.Input.Pointer): boolean {
    let changed = false;
    const connectionOwnsPointer = this.modelConnectionDrag?.pointerId === pointer.id
      && this.modelConnectionDrag.downTime === pointer.downTime;
    const canvasOwnsPointer = this.modelCanvasDrag?.pointerId === pointer.id
      && this.modelCanvasDrag.downTime === pointer.downTime;
    if (!connectionOwnsPointer && this.modelConnectionDrag?.pointerId === pointer.id) this.modelConnectionDrag = null;
    if (!canvasOwnsPointer && this.modelCanvasDrag?.pointerId === pointer.id) this.modelCanvasDrag = null;
    if (!connectionOwnsPointer && !canvasOwnsPointer) return false;
    this.input.stopPropagation();
    if (connectionOwnsPointer && this.modelConnectionDrag !== null) {
      const logicalPointer = getLogicalPointerPosition(pointer, this.cameras.main);
      const view = this.runtime.getDisplayModel();
      const nodeId = this.modelConnectionDrag.nodeId;
      const node = requireModelGraphProjectionReference(
        view.model.editing.subBlocks.find((candidate) => candidate.nodeId === nodeId),
        `drag source sub-block '${nodeId}'`,
      );
      const target = this.modelPortHitTargets.find((candidate) => {
        const distance = Phaser.Math.Distance.Between(logicalPointer.x, logicalPointer.y, candidate.x, candidate.y);
        return distance <= 18 && candidate.compatibleBlockIds.includes(node.blockId);
      });
      this.modelConnectionDrag = null;
      if (target !== undefined) this.runtime.dispatch({ type: 'model/connect-sub-block', nodeId, mainSlotId: target.mainSlotId, portId: target.portId });
      changed = true;
    }
    if (canvasOwnsPointer && this.modelCanvasDrag !== null) {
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
    return changed;
  }

  private cancelModelCanvasPointer(claim: PointerPressClaim): boolean {
    let changed = false;
    if (
      this.modelConnectionDrag?.pointerId === claim.id
      && this.modelConnectionDrag.downTime === claim.downTime
    ) {
      this.modelConnectionDrag = null;
      changed = true;
    }
    if (
      this.modelCanvasDrag?.pointerId === claim.id
      && this.modelCanvasDrag.downTime === claim.downTime
    ) {
      this.modelCanvasDrag = null;
      changed = true;
    }
    return changed;
  }

  private getResearchTreeViewport() {
    const workspace = getWorkspaceLayoutForMenu(getOverlayChromeLayout(GAME_WIDTH, GAME_HEIGHT), 'research').workspace;
    const inspectorWidth = getCompactWorkspaceContentLayout(workspace.width).research.inspectorWidth;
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
    const workspace = getWorkspaceLayoutForMenu(getOverlayChromeLayout(GAME_WIDTH, GAME_HEIGHT), 'research').workspace;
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
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '21px', color: UI_THEME.text.strong, fontStyle: 'bold',
    }));
    root.add(new WorkspaceActionButton(this, workspace.right - 28, workspace.y + 32, {
      label: '×', width: 36, height: 36, tone: 'ghost', onClick: () => this.requestWorkspaceClose(),
    }));

    const inspectorWidth = getCompactWorkspaceContentLayout(workspace.width).research.inspectorWidth;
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
    if (this.researchInspectorContentId !== selected.id) {
      this.researchInspectorContentId = selected.id;
      this.researchInspectorScroll = 0;
    }
    this.selectedResearchId = selected.id;
    const canvas = this.getResearchTreeViewport();
    const layout = createResearchTreeLayout(tree, { width: canvas.width, height: canvas.height });
    this.ensureResearchCanvasPan(layout, canvas, view.tutorialDefinition.basicResearchId);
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
    }, 0, true);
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
      const sideConnection = connection.pathKind === 'side';
      treeGraphics.lineStyle(
        emphasized ? 2 : sideConnection ? 1 : 1.3,
        emphasized ? UI_THEME.color.primary600 : UI_THEME.color.line,
        emphasized ? 0.78 : sideConnection ? 0.32 : 0.56,
      );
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
    const detailsLayout = getResearchInspectorDetailsLayout(height);
    const detailsViewport = {
      x: left,
      y: top + detailsLayout.detailsTopOffset,
      width,
      height: detailsLayout.detailsHeight,
    };
    this.researchInspectorBounds = { x: left, y: top, width, height };
    this.researchInspectorViewport = detailsViewport;
    const detailsRoot = this.add.container(0, 0);
    root.add(detailsRoot);
    const icon = this.add.graphics();
    icon.fillStyle(UI_THEME.color.primary600, 1).fillRoundedRect(left + 20, top + 18, 52, 52, 14);
    icon.lineStyle(1, UI_THEME.color.primary700, 1).strokeRoundedRect(left + 20, top + 18, 52, 52, 14);
    detailsRoot.add(icon);
    detailsRoot.add(createUiIcon(this, isEndingResearchNode(selected) ? 'research-power' : 'flask', left + 46, top + 44, 26, 0xffffff));
    detailsRoot.add(this.add.text(left + 84, top + 18, inspector.statusLabel, {
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '10px', color: UI_THEME.text.primary, fontStyle: 'bold',
    }));
    const title = this.add.text(left + 84, top + 36, inspector.title, {
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '18px', color: UI_THEME.text.strong, fontStyle: 'bold', wordWrap: { width: width - 105 }, maxLines: 2,
    });
    detailsRoot.add(title);
    const description = this.add.text(left + 20, top + 82, inspector.description, {
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '11px', color: UI_THEME.text.body, lineSpacing: 3, wordWrap: { width: width - 40 },
    });
    const inspectorFlow = getResearchInspectorFlowLayout(title.height, description.height);
    description.setY(top + inspectorFlow.descriptionTopOffset);
    detailsRoot.add(description);
    let cursor = top + inspectorFlow.dividerTopOffset;
    const line = this.add.graphics();
    line.lineStyle(1, UI_THEME.color.surface300, 1).lineBetween(left + 20, cursor, left + width - 20, cursor);
    detailsRoot.add(line);
    cursor += 14;
    const requirementRows = [
      [GAME_TEXT.research.cost, inspector.costLabel],
      [GAME_TEXT.research.requirement, inspector.requirementLabel],
      [GAME_TEXT.research.completionTime, inspector.estimatedTimeLabel],
    ] as const;
    for (const [label, value] of requirementRows) {
      detailsRoot.add(this.add.text(left + 20, cursor, label, { fontFamily: UI_THEME.typography.fontFamily, fontSize: '10px', color: UI_THEME.text.muted }));
      detailsRoot.add(this.add.text(left + width - 20, cursor, value, { fontFamily: UI_THEME.typography.fontFamily, fontSize: '10px', color: UI_THEME.text.strong, fontStyle: 'bold' }).setOrigin(1, 0));
      cursor += 19;
    }
    cursor += 5;
    detailsRoot.add(this.add.text(left + 20, cursor, GAME_TEXT.research.prerequisite, { fontFamily: UI_THEME.typography.fontFamily, fontSize: '11px', color: UI_THEME.text.strong, fontStyle: 'bold' }));
    cursor += 18;
    const prerequisites = inspector.prerequisites.length === 0 ? [{ id: '', label: GAME_TEXT.research.noPrerequisite, completed: true }] : inspector.prerequisites;
    for (const item of prerequisites) {
      detailsRoot.add(this.add.text(left + 22, cursor, `${item.completed ? '✓' : '○'} ${item.label}`, { fontFamily: UI_THEME.typography.fontFamily, fontSize: '10px', color: item.completed ? UI_THEME.text.primary : UI_THEME.text.muted }));
      cursor += 16;
    }
    if (inspector.showRewardSection) {
      cursor += 5;
      detailsRoot.add(this.add.text(left + 20, cursor, GAME_TEXT.research.effect, { fontFamily: UI_THEME.typography.fontFamily, fontSize: '11px', color: UI_THEME.text.strong, fontStyle: 'bold' }));
      cursor += 18;
      const rewards = inspector.rewardPresentations;
      if (rewards.length === 0) {
        detailsRoot.add(this.add.text(left + 22, cursor, GAME_TEXT.research.noReward, {
          fontFamily: UI_THEME.typography.fontFamily,
          fontSize: `${RESEARCH_EFFECT_FONT_SIZE}px`,
          color: UI_THEME.text.muted,
        }));
        cursor += RESEARCH_EFFECT_FONT_SIZE + 8;
      }
      for (const reward of rewards) {
        if (!('kind' in reward)) {
          const concealed = this.add.text(left + 22, cursor, reward.title, {
            fontFamily: UI_THEME.typography.fontFamily,
            fontSize: `${RESEARCH_EFFECT_FONT_SIZE}px`,
            color: UI_THEME.text.muted,
          });
          detailsRoot.add(concealed);
          cursor += concealed.height + 4;
          continue;
        }
        cursor += this.renderResearchEffectRow(detailsRoot, reward, left + 20, cursor, width - 40) + 4;
      }
    }
    const detailsContentHeight = cursor - top + detailsLayout.detailsBottomPadding;
    this.researchInspectorScrollLimit = getResearchInspectorScrollLimit(
      cursor - top,
      detailsLayout.detailsHeight,
    );
    this.researchInspectorScroll = Phaser.Math.Clamp(
      this.researchInspectorScroll,
      0,
      this.researchInspectorScrollLimit,
    );
    detailsRoot.setY(-this.researchInspectorScroll);
    this.clipContainerToViewport(detailsRoot, {
      left: detailsViewport.x,
      right: detailsViewport.x + detailsViewport.width,
      top: detailsViewport.y,
      bottom: detailsViewport.y + detailsViewport.height,
    }, 0, true);
    const scrollIndicator = getManagementScrollIndicator(detailsContentHeight, this.researchInspectorScroll, {
      top: detailsViewport.y,
      bottom: detailsViewport.y + detailsViewport.height,
      height: detailsViewport.height,
    });
    if (scrollIndicator !== null) {
      const scrollBar = this.add.graphics();
      const scrollX = left + width - 7;
      scrollBar.fillStyle(UI_THEME.color.surface300, 0.78).fillRoundedRect(scrollX - 2, scrollIndicator.trackTop, 4, scrollIndicator.trackHeight, 2);
      scrollBar.fillStyle(UI_THEME.color.primary600, 0.88).fillRoundedRect(scrollX - 3, scrollIndicator.thumbTop, 6, scrollIndicator.thumbHeight, 3);
      root.add(scrollBar);
    }
    const footerLine = this.add.graphics();
    footerLine.lineStyle(1, UI_THEME.color.surface300, 1).lineBetween(
      left,
      top + detailsLayout.footerTopOffset,
      left + width,
      top + detailsLayout.footerTopOffset,
    );
    root.add(footerLine);
    if (view.research.progress?.researchId === selected.id) {
      const progressRatio = Phaser.Math.Clamp(view.research.progress.progress / view.research.progress.requiredResearchPoints, 0, 1);
      const progressY = top + detailsLayout.progressBarTopOffset;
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
      root.add(this.add.text(left + 20, top + detailsLayout.progressLabelTopOffset, GAME_TEXT.research.progress(Math.floor(progressRatio * 100)), { fontFamily: UI_THEME.typography.fontFamily, fontSize: '10px', color: UI_THEME.text.primary, fontStyle: 'bold' }));
    }
    const actionBounds = {
      x: left + 20,
      y: top + detailsLayout.actionTopOffset,
      width: width - 40,
      height: detailsLayout.actionHeight,
    };
    this.registerTutorialTarget('research:start', root, actionBounds);
    root.add(new WorkspaceActionButton(this, left + width / 2, top + detailsLayout.actionCenterOffset, {
      label: inspector.actionLabel,
      width: width - 40,
      height: detailsLayout.actionHeight,
      enabled: inspector.canStart,
      ...(inspector.disabledReason === 'insufficient-cash'
        ? { onDisabledClick: () => this.showInsufficientCashAlert() }
        : {}),
      onClick: () => this.runtime.dispatch({ type: 'research/start', researchId: selected.id }),
    }));
  }

  private renderResearchEffectRow(
    root: Phaser.GameObjects.Container,
    reward: ResearchRewardPresentation,
    left: number,
    top: number,
    width: number,
  ): number {
    const rowLayout = {
      horizontalPadding: 7,
      verticalPadding: 6,
      kindBadgeWidth: 58,
      kindBadgeHeight: 20,
      kindIconSize: 8,
      kindIconGap: 4,
      contentGap: 7,
      minimumHeight: 34,
      statGap: 3,
    } as const;
    const effectPalette = getResearchEffectPalette(reward.kind);
    const contentLeft = left + rowLayout.horizontalPadding + rowLayout.kindBadgeWidth + rowLayout.contentGap;
    const contentWidth = Math.max(1, width - (contentLeft - left) - rowLayout.horizontalPadding);
    const title = this.add.text(contentLeft, top + rowLayout.verticalPadding, reward.title, {
      fontFamily: UI_THEME.typography.fontFamily,
      fontSize: `${RESEARCH_EFFECT_FONT_SIZE}px`,
      color: UI_THEME.text.body,
      wordWrap: { width: contentWidth, useAdvancedWrap: true },
    });
    const stats = reward.statChanges.length === 0
      ? null
      : this.add.text(
        contentLeft,
        title.y + title.height + rowLayout.statGap,
        reward.statChanges.map(({ label, value }) => `${label} ${value}`).join('  ·  '),
        {
          fontFamily: UI_THEME.typography.fontFamily,
          fontSize: `${RESEARCH_EFFECT_FONT_SIZE}px`,
          color: UI_THEME.text.primary,
          fontStyle: 'bold',
          wordWrap: { width: contentWidth, useAdvancedWrap: true },
        },
      );
    const contentBottom = stats === null ? title.y + title.height : stats.y + stats.height;
    const rowHeight = Math.max(
      rowLayout.minimumHeight,
      Math.ceil(contentBottom - top + rowLayout.verticalPadding),
    );
    const graphics = this.add.graphics();
    graphics.fillStyle(UI_THEME.color.surface200, 0.82)
      .fillRoundedRect(left, top, width, rowHeight, 7);
    graphics.lineStyle(1, effectPalette.fill, 0.42)
      .strokeRoundedRect(left, top, width, rowHeight, 7);
    graphics.fillStyle(effectPalette.fill, 0.96)
      .fillRoundedRect(
        left + rowLayout.horizontalPadding,
        top + rowLayout.verticalPadding,
        rowLayout.kindBadgeWidth,
        rowLayout.kindBadgeHeight,
        rowLayout.kindBadgeHeight / 2,
      );
    const symbolX = left + rowLayout.horizontalPadding + rowLayout.kindIconSize;
    const symbolY = top + rowLayout.verticalPadding + rowLayout.kindBadgeHeight / 2;
    drawResearchEffectSymbol(graphics, reward.kind, symbolX, symbolY, effectPalette.symbol);
    if (stats !== null) {
      graphics.fillStyle(UI_THEME.color.primarySoft, 0.9)
        .fillRoundedRect(stats.x - 4, stats.y - 2, Math.min(stats.width + 8, contentWidth), stats.height + 4, 5);
    }
    const kindLabel = this.add.text(
      symbolX + rowLayout.kindIconSize / 2 + rowLayout.kindIconGap,
      symbolY,
      reward.kindLabel,
      {
        fontFamily: UI_THEME.typography.fontFamily,
        fontSize: `${RESEARCH_EFFECT_FONT_SIZE}px`,
        color: effectPalette.text,
        fontStyle: 'bold',
      },
    ).setOrigin(0, 0.5);
    root.add(graphics);
    root.add(kindLabel);
    root.add(title);
    if (stats !== null) root.add(stats);
    return rowHeight;
  }

  private renderSystemWorkspace(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel): void {
    const menu = getPrimaryMenuForManagementTab(this.tab);
    const workspaceLayout = this.getActiveWorkspaceLayout();
    const { workspace, viewport } = workspaceLayout;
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
      fontFamily: UI_THEME.typography.fontFamily,
      fontSize: `${headerLayout.titleFontSize}px`,
      color: UI_THEME.text.strong,
      fontStyle: 'bold',
    }));
    root.add(new WorkspaceActionButton(this, workspace.right - 28, workspace.y + headerLayout.closeCenterTopInset, {
      label: '×',
      width: headerLayout.closeButtonSize,
      height: headerLayout.closeButtonSize,
      tone: 'ghost',
      onClick: () => this.requestWorkspaceClose(),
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
      this.renderFinanceContextBand(root, view, workspace.x + 24, workspace.y + 100, workspace.width - 48);
    }
    const content = this.add.container(innerLayout.contentContainerX, 0);
    this.managementContent = content;
    root.add(content);
    this.clipContainerToViewport(content, this.getWorkspaceViewportRectangle(), 0, true);
    const contentY = viewport.contentStart - this.managementScroll;
    switch (this.tab) {
      case 'overview': this.overview(content, view, contentY); break;
      case 'facility': this.facility(content, view, contentY, workspace.width); break;
      case 'model': this.model(content, view, contentY, workspace.width); break;
      case 'campaign': this.campaign(content, view, contentY, workspace.width); break;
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

  private renderFinanceContextBand(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel, left: number, centerY: number, width: number): void {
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
  }

  private selectFinanceWorkspaceTab(tab: Extract<ManagementTab, 'overview' | 'campaign' | 'loans'>): void {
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
    const activeCampaignTemplate = requireActiveCampaignTemplate(view.campaign.active, view.campaign.templates);
    const activeCampaign = activeCampaignTemplate === undefined
      ? GAME_TEXT.workspace.noActivePromotion
      : activeCampaignTemplate.label;
    const finance = createFinanceHistoryPresentation(view.financeHistory);
    const financeStatusPresentation = createFinanceOverviewStatusPresentation({
      cash: view.cash,
      financeHistory: view.financeHistory,
      nextScheduledPayment: {
        date: view.economy.nextScheduledPayment.date,
        total: view.economy.nextScheduledPayment.amount.total,
      },
      customerCount: view.customers.customerCount,
      dailyRevenue: view.customers.revenuePerDay,
      researchValue: activeResearch,
      promotionValue: activeCampaign,
      activeLoanCount: view.economy.activeLoans.length,
      loanMaturityRisks: view.loanMaturityRisks,
      copy: GAME_TEXT.workspace.financeOverviewStatus,
    });
    const layout = getCompactWorkspaceContentLayout(this.getActiveWorkspaceLayout().workspace.width);
    const chart = layout.overviewChart;
    const status = layout.overviewStatus;
    const chartTop = y + chart.topOffset;
    if (this.workspaceItemIntersectsViewport(chartTop, chart.height)) {
      this.workspaceCard(root, chart.left, chartTop, chart.width, chart.height);
      this.workspaceText(root, chart.left + 20, chartTop + 16, GAME_TEXT.workspace.dailyFinanceChange, 14, UI_THEME.text.strong, chart.width - 40, 22, true);
      this.workspaceText(root, chart.left + 20, chartTop + 39, GAME_TEXT.workspace.financeLegend, 10, UI_THEME.text.muted, chart.width - 40, 18);
      this.renderFinanceHistoryChart(root, finance, chart.left + 20, chartTop + 66, chart.width - 40, 124);
    }
    const statusTop = y + status.topOffset;
    if (this.workspaceItemIntersectsViewport(statusTop, status.height)) {
      this.workspaceCard(
        root,
        status.left,
        statusTop,
        status.width,
        status.height,
        financeStatusPresentation.financialRisk ? 'warning' : 'normal',
      );
      this.renderFinanceOverviewStatus(root, financeStatusPresentation, status.left, statusTop, status.width);
    }
    this.workspaceText(root, layout.contentLeft, y + layout.cashFlowTitleTopOffset, GAME_TEXT.workspace.dailyCashFlow, 14, UI_THEME.text.strong, layout.contentWidth, 24, true);
    const historyFields = getFinanceHistoryRowLayout(layout.contentLeft, layout.contentWidth);
    finance.rows.forEach((row, index) => {
      const top = y + layout.cashFlowRowsTopOffset + index * layout.cashFlowRowPitch;
      if (!this.workspaceItemIntersectsViewport(top, 42)) return;
      const left = layout.contentLeft;
      this.workspaceCard(root, left, top, layout.contentWidth, 42);
      this.workspaceText(root, historyFields[0]!.left, top + 12, row.dateLabel, 11, UI_THEME.text.strong, historyFields[0]!.width, 18, true);
      this.workspaceText(root, historyFields[1]!.left, top + 12, GAME_TEXT.workspace.income(row.incomeLabel), 9, UI_THEME.text.primary, historyFields[1]!.width, 18, true);
      this.workspaceText(root, historyFields[2]!.left, top + 12, GAME_TEXT.workspace.expense(row.expenseLabel), 9, UI_THEME.text.danger, historyFields[2]!.width, 18, true);
      this.workspaceText(root, historyFields[3]!.left, top + 12, GAME_TEXT.workspace.netChange(row.netChangeLabel), 9, row.netChangeLabel.startsWith('-') ? UI_THEME.text.danger : UI_THEME.text.primary, historyFields[3]!.width, 18, true);
      this.workspaceText(root, historyFields[4]!.left, top + 12, GAME_TEXT.workspace.closingBalance(row.closingBalanceLabel), 9, UI_THEME.text.strong, historyFields[4]!.width, 18, true);
    });
  }

  private renderFinanceOverviewStatus(
    root: Phaser.GameObjects.Container,
    presentation: FinanceOverviewStatusPresentation,
    left: number,
    top: number,
    width: number,
  ): void {
    const layout = createFinanceOverviewStatusLayout(width);
    const graphics = this.add.graphics();
    const toneColor = (tone: FinanceOverviewStatusTone): number => {
      if (tone === 'positive') return UI_THEME.color.cashPositive;
      if (tone === 'negative' || tone === 'danger') return UI_THEME.color.danger;
      return UI_THEME.color.primary600;
    };
    const toneText = (tone: FinanceOverviewStatusTone): string => {
      if (tone === 'positive') return UI_THEME.text.positive;
      if (tone === 'negative' || tone === 'danger') return UI_THEME.text.danger;
      return UI_THEME.text.strong;
    };
    const addText = (
      value: string,
      box: FinanceOverviewTextLayout,
      color: string,
      bold = false,
      align: 'left' | 'center' = 'left',
    ): void => {
      const text = this.add.text(left + box.left, top + box.top, value, {
        fontFamily: UI_THEME.typography.fontFamily,
        fontSize: `${box.fontSize}px`,
        color,
        fontStyle: bold ? 'bold' : 'normal',
        align,
        maxLines: box.maxLines,
        lineSpacing: box.lineSpacing,
        wordWrap: { width: box.width, useAdvancedWrap: true },
      });
      text.setFixedSize(box.width, box.height);
      root.add(text);
    };

    for (const metric of layout.metrics) {
      const presentationMetric = presentation.primaryMetrics.find((item) => item.id === metric.id)!;
      const color = toneColor(presentationMetric.tone);
      graphics.fillStyle(UI_THEME.color.surface200, 0.9)
        .fillRoundedRect(left + metric.left, top + metric.top, metric.width, metric.height, 8);
      graphics.lineStyle(1, color, 0.28)
        .strokeRoundedRect(left + metric.left, top + metric.top, metric.width, metric.height, 8);
      graphics.fillStyle(color, 0.8)
        .fillRoundedRect(left + metric.left + 1, top + metric.top + 8, 3, metric.height - 16, 2);
    }

    for (const chip of layout.operatingChips) {
      const presentationMetric = presentation.operatingMetrics.find((item) => item.id === chip.id)!;
      const color = toneColor(presentationMetric.tone);
      graphics.fillStyle(UI_THEME.color.surface200, 0.62)
        .fillRoundedRect(left + chip.left, top + chip.top, chip.width, chip.height, 6);
      graphics.lineStyle(1, color, 0.16)
        .strokeRoundedRect(left + chip.left, top + chip.top, chip.width, chip.height, 6);
    }

    const riskColor = toneColor(presentation.riskAlert.tone);
    graphics.fillStyle(
      presentation.riskAlert.tone === 'danger' ? UI_THEME.color.danger : UI_THEME.color.primarySoft,
      presentation.riskAlert.tone === 'danger' ? 0.08 : 0.72,
    ).fillRoundedRect(
      left + layout.riskAlert.left,
      top + layout.riskAlert.top,
      layout.riskAlert.width,
      layout.riskAlert.height,
      8,
    );
    graphics.lineStyle(
      1,
      riskColor,
      presentation.riskAlert.tone === 'danger' ? 0.42 : 0.24,
    ).strokeRoundedRect(
      left + layout.riskAlert.left,
      top + layout.riskAlert.top,
      layout.riskAlert.width,
      layout.riskAlert.height,
      8,
    );
    graphics.fillStyle(riskColor, 0.82).fillRoundedRect(
      left + layout.riskAlert.left + 1,
      top + layout.riskAlert.top + 10,
      3,
      layout.riskAlert.height - 20,
      2,
    );

    const badgeColor = toneColor(presentation.status.tone);
    graphics.fillStyle(
      presentation.status.tone === 'danger' ? UI_THEME.color.surface200 : UI_THEME.color.primarySoft,
      0.98,
    ).fillRoundedRect(
      left + layout.header.statusBadge.left,
      top + layout.header.statusBadge.top,
      layout.header.statusBadge.width,
      layout.header.statusBadge.height,
      layout.header.statusBadge.height / 2,
    );
    graphics.lineStyle(1, badgeColor, 0.62).strokeRoundedRect(
      left + layout.header.statusBadge.left,
      top + layout.header.statusBadge.top,
      layout.header.statusBadge.width,
      layout.header.statusBadge.height,
      layout.header.statusBadge.height / 2,
    );
    graphics.lineStyle(1, UI_THEME.color.line, 0.32).lineBetween(
      left + layout.divider.left,
      top + layout.divider.y,
      left + layout.divider.right,
      top + layout.divider.y,
    );
    root.add(graphics);

    addText(presentation.status.label, layout.header.title, UI_THEME.text.primary, true);
    addText(presentation.status.value, layout.header.statusBadge.text, toneText(presentation.status.tone), true, 'center');
    presentation.primaryMetrics.forEach((metric, index) => {
      const metricLayout = layout.metrics[index]!;
      addText(metric.label, metricLayout.label, UI_THEME.text.muted);
      addText(metric.value, metricLayout.value, toneText(metric.tone), true);
      if (metric.secondaryValue !== undefined) {
        addText(metric.secondaryValue, metricLayout.secondary, UI_THEME.text.muted);
      }
    });
    presentation.operatingMetrics.forEach((metric, index) => {
      const chipLayout = layout.operatingChips[index]!;
      addText(metric.label, chipLayout.label, UI_THEME.text.muted);
      addText(metric.value, chipLayout.value, toneText(metric.tone), true);
    });
    addText(
      presentation.riskAlert.title,
      layout.riskAlert.title,
      toneText(presentation.riskAlert.tone),
      true,
    );
    addText(
      presentation.riskAlert.message,
      layout.riskAlert.body,
      presentation.riskAlert.tone === 'danger' ? UI_THEME.text.danger : UI_THEME.text.body,
    );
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
      root.add(this.add.text(x, top + height - 17, point.dateLabel, { fontFamily: UI_THEME.typography.fontFamily, fontSize: '9px', color: UI_THEME.text.muted }).setOrigin(0.5, 0));
    }
    root.add(this.add.text(left + width - 10, top + 7, `${chart.maximumValue.toLocaleString()} C`, { fontFamily: UI_THEME.typography.fontFamily, fontSize: '9px', color: UI_THEME.text.primary }).setOrigin(1, 0));
    root.add(this.add.text(left + width - 10, top + height - 39, `${chart.minimumValue.toLocaleString()} C`, { fontFamily: UI_THEME.typography.fontFamily, fontSize: '9px', color: UI_THEME.text.muted }).setOrigin(1, 0));
  }

  private facility(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel, y: number, workspaceWidth: number): void {
    const columnCount = getResponsiveWorkspaceColumnCount(
      workspaceWidth,
      3,
      FACILITY_WORKSPACE_MIN_COLUMN_WIDTH,
    );
    const grid = getSystemWorkspaceContentGrid(workspaceWidth, columnCount);
    const previewPackages = this.uiAssetPreviewPackages();
    const assetResolution = this.runtimeAssetResolution();
    const layout = createFacilityWorkspaceLayout({
      facilityTemplateCount: view.facilityTemplates.length,
      purchasableItemCount: view.purchasableItems.length,
      columnCount,
    });
    this.workspaceText(root, 56, y + layout.facilityTitle, GAME_TEXT.workspace.availableFacilities, 14, UI_THEME.text.strong, 500, 24, true);
    view.facilityTemplates.forEach((template, index) => {
      const column = grid.columns[index % columnCount]!;
      const left = column.left;
      const top = y + layout.facilityCardsTop
        + Math.floor(index / columnCount) * FACILITY_CONTRACT_CARD_LAYOUT.rowPitch;
      if (!this.workspaceItemIntersectsViewport(top, FACILITY_CONTRACT_CARD_LAYOUT.cardHeight)) return;
      this.workspaceCard(root, left, top, column.width, FACILITY_CONTRACT_CARD_LAYOUT.cardHeight);
      const previewBounds = {
        x: left + FACILITY_CONTRACT_CARD_LAYOUT.previewLeftInset,
        y: top + FACILITY_CONTRACT_CARD_LAYOUT.previewTopInset,
        width: FACILITY_CONTRACT_CARD_LAYOUT.previewWidth,
        height: FACILITY_CONTRACT_CARD_LAYOUT.previewHeight,
      } as const;
      const preview = createFacilityCardPreview(previewPackages, template, assetResolution, previewBounds);
      this.workspaceAssetPreview(root, preview, previewBounds);
      const textLeft = preview === null ? left + 16 : left + 96;
      const leaseLines = createFacilityLeaseLines(
        template.monthlyRent,
        template.contractCost,
        template.serverCapacityPercentBonus,
      );
      const textWidth = Math.max(120, left + column.width - 148 - textLeft);
      this.workspaceText(root, textLeft, top + FACILITY_CONTRACT_CARD_LAYOUT.titleTopInset, template.label, 12, UI_THEME.text.strong, textWidth, 20, true);
      this.workspaceText(root, textLeft, top + FACILITY_CONTRACT_CARD_LAYOUT.detailsTopInset, leaseLines.join('\n'), 9, UI_THEME.text.muted, textWidth, FACILITY_CONTRACT_CARD_LAYOUT.detailsHeight);
      this.workspaceButton(root, left + column.width - 74, top + FACILITY_CONTRACT_CARD_LAYOUT.actionCenterTopInset, GAME_TEXT.workspace.contractFacility, () => {
        const facilityId = `${template.id}-${this.nextGeneratedId++}`;
        contractFacilityAndSelect(
          this.runtime,
          template.id,
          facilityId,
          (id) => this.selectFacility(id),
          () => this.requestWorkspaceClose(),
        );
      }, 'ghost', 116, 30);
    });
    this.workspaceText(root, 56, y + layout.purchaseTitle, GAME_TEXT.workspace.equipmentPurchase, 14, UI_THEME.text.strong, 500, 24, true);
    view.purchasableItems.forEach((item, index) => {
      const column = grid.columns[index % columnCount]!;
      const left = column.left;
      const top = y + layout.purchaseCardsTop + Math.floor(index / columnCount) * 82;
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
      const textWidth = Math.max(120, left + column.width - 134 - textLeft);
      this.workspaceText(root, textLeft, top + 13, item.label, 12, UI_THEME.text.strong, textWidth, 20, true);
      this.workspaceText(root, textLeft, top + 38, GAME_TEXT.workspace.equipmentPurchaseDetails({
        cost: item.cost,
        kindLabel: this.inventoryKindLabel(item.kind),
        footprint: item.footprint,
        ...(item.rackTotalU === undefined ? {} : { rackTotalU: item.rackTotalU }),
        ...(item.rackMonthlyElectricityDiscountPercent === undefined
          ? {}
          : { rackMonthlyElectricityDiscountPercent: item.rackMonthlyElectricityDiscountPercent }),
      }), 10, UI_THEME.text.muted, textWidth, 18);
      this.workspaceButton(root, left + column.width - 62, top + 33, GAME_TEXT.common.purchase, () => {
        const latestView = this.runtime.getDisplayModel();
        if (latestView.cash < item.cost) {
          this.showInsufficientCashAlert();
          return;
        }
        const generatedItemId = createFurniturePlacementItemId({
          definitionId: item.definitionId,
          startSequence: this.nextGeneratedId,
          usedItemIds: [
            ...latestView.inventory.map((inventoryItem) => inventoryItem.id),
            ...latestView.facilities.flatMap((facility) => facility.placedItems.map((placedItem) => placedItem.itemId)),
          ],
        });
        this.nextGeneratedId = generatedItemId.nextSequence;
        const itemId = generatedItemId.itemId;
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
    const presentation = createServerRackManagementPresentation({
      rackItemId,
      racks: view.server.racks,
      installed: view.server.installed,
      inventory: view.inventory,
      serverTemplates: view.server.serverTemplates,
    });
    if (presentation === null) {
      this.closeServerRackPopup(false);
      return;
    }
    const rackEquipment = requireServerRackCrossProjection(presentation.rack, view.facilities).equipment;

    if (this.selectedInstalledServerItemId !== null
      && !presentation.installedServers.some((server) => server.serverItemId === this.selectedInstalledServerItemId)) {
      this.selectedInstalledServerItemId = null;
    }
    let movingServer = this.movingServerItemId === null
      ? null
      : presentation.installedServers.find((server) => server.serverItemId === this.movingServerItemId) ?? null;
    if (this.movingServerItemId !== null && movingServer === null) {
      this.movingServerItemId = null;
      this.serverRackMoveTargetRackItemId = null;
      this.serverRackPopupScroll = 0;
    }

    const templateById = new Map(view.server.serverTemplates.map((template) => [template.definitionId, template]));
    let displayedRack = presentation.rack;
    if (movingServer !== null && this.serverRackMoveTargetRackItemId !== null) {
      const target = view.server.racks.find((rack) => rack.itemId === this.serverRackMoveTargetRackItemId);
      if (target === undefined || target.itemId === rackItemId) {
        this.serverRackMoveTargetRackItemId = null;
      } else {
        displayedRack = target;
      }
    }
    const displayedInstalledServers: ServerRackInstalledDisplay[] = view.server.installed
      .filter((server) => server.rackItemId === displayedRack.itemId)
      .map((server) => {
        const template = templateById.get(server.definitionId);
        if (template === undefined) throw new Error(`Unknown server definition '${server.definitionId}'.`);
        return {
          ...server,
          ...template,
          endU: server.startU + template.requiredU - 1,
          availableStartUs: [],
        };
      });
    const installedRanges = displayedInstalledServers.map((server) => ({
      serverItemId: server.serverItemId,
      startU: server.startU,
      requiredU: server.requiredU,
    }));
    const panel = SERVER_RACK_POPUP_LAYOUT.panel;
    const chrome = createServerRackPopupChromePresentation({
      title: GAME_TEXT.workspace.serverInstallationTitle,
      selectedServerItemId: this.selectedInstalledServerItemId,
      movingServerItemId: this.movingServerItemId,
    });
    const rackViewport = getServerRackFrontViewport(SERVER_RACK_POPUP_LAYOUT, chrome.inspectorVisible);
    const rackLayout = createServerRackFrontLayout({
      totalU: displayedRack.totalU,
      installationBayCapacityU: displayedRack.installationBayCapacityU,
      bounds: rackViewport,
      installedServers: installedRanges,
    });
    const panelCenterX = panel.x + panel.width / 2;
    const close = (): void => this.closeServerRackPopup(true);
    const backdrop = this.add.rectangle(
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2,
      GAME_WIDTH,
      GAME_HEIGHT,
      0x07111c,
      0.7,
    ).setInteractive();
    backdrop.on('pointerup', () => {
      playUiSound(this, 'navigate');
      close();
    });
    root.add(backdrop);
    root.add(new OverlaySurface(this, panelCenterX, panel.y + panel.height / 2, panel.width, panel.height, 'workspace'));

    root.add(this.add.text(panel.x + 28, panel.y + 20, chrome.title, {
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '20px', color: UI_THEME.text.strong, fontStyle: 'bold',
    }));
    root.add(new WorkspaceActionButton(this, panel.x + panel.width - 28, panel.y + 28, {
      label: '×', width: 36, height: 36, tone: 'ghost', onClick: close,
    }));

    if (movingServer !== null) {
      root.add(new WorkspaceActionButton(this, panel.x + panel.width - 92, panel.y + 70, {
        label: GAME_TEXT.common.cancel, width: 112, height: 28, tone: 'ghost',
        onClick: () => {
          this.movingServerItemId = null;
          this.serverRackMoveTargetRackItemId = null;
          this.serverRackPopupScroll = 0;
          this.render();
        },
      }));
    }

    const divider = this.add.graphics();
    divider.lineStyle(1, UI_THEME.color.surface300, 1);
    divider.lineBetween(
      SERVER_RACK_POPUP_LAYOUT.dividerX,
      SERVER_RACK_POPUP_LAYOUT.bodyTop,
      SERVER_RACK_POPUP_LAYOUT.dividerX,
      SERVER_RACK_POPUP_LAYOUT.dividerBottom,
    );
    root.add(divider);

    const displayedRackProjection = requireServerRackCrossProjection(displayedRack, view.facilities);
    const displayedRackLabel = movingServer === null
      ? rackEquipment.label
      : `${displayedRackProjection.facility.label} / ${displayedRackProjection.equipment.label}`;
    root.add(this.add.text(SERVER_RACK_POPUP_LAYOUT.rackViewport.x, SERVER_RACK_POPUP_LAYOUT.bodyTop + 2,
      GAME_TEXT.workspace.serverRackUsageSummary(
         displayedRackLabel,
         displayedRack.usedU,
         displayedRack.totalU,
         displayedRack.monthlyElectricityDiscountPercent,
       ), {
        fontFamily: UI_THEME.typography.fontFamily, fontSize: '13px', color: UI_THEME.text.strong, fontStyle: 'bold',
      }));
    this.renderServerRackFront(root, rackLayout, displayedInstalledServers, movingServer === null ? this.selectedInstalledServerItemId : null);

    if (movingServer === null) {
      for (const serverLayout of rackLayout.servers) {
        const server = requireServerRackProjectionReference(
          presentation.installedServers.find((candidate) => candidate.serverItemId === serverLayout.serverItemId),
          `installed server '${serverLayout.serverItemId}' for rack front layout`,
        );
        const body = serverLayout.body;
        const target = this.add.rectangle(
          body.x + body.width / 2,
          body.y + body.height / 2,
          body.width,
          body.height,
          0x000000,
          0.001,
        ).setInteractive({ cursor: 'grab' });
        let dragged = false;
        target.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
          dragged = false;
          if (pointer.button === 0) this.selectedInstalledServerItemId = server.serverItemId;
        });
        target.on('dragstart', () => { dragged = true; });
        target.on('pointerup', () => {
          if (dragged) return;
          playUiSound(this, 'navigate');
          this.selectedInstalledServerItemId = server.serverItemId;
          this.render();
        });
        this.bindServerRackDrag(root, target, {
          label: server.label,
          requiredU: server.requiredU,
          rackLayout,
          installedRanges,
          ignoreServerItemId: server.serverItemId,
          currentStartU: server.startU,
          onDrop: (startU) => {
            const previousSelection = this.selectedInstalledServerItemId;
            this.selectedInstalledServerItemId = server.serverItemId;
            const result = this.runtime.dispatch({
              type: 'server/move',
              serverItemId: server.serverItemId,
              rackItemId,
              startU,
            });
            if (!result.accepted) this.selectedInstalledServerItemId = previousSelection;
          },
        });
        root.add(target);
      }
      if (chrome.inspectorVisible) this.renderServerRackInspector(root, presentation);
      const listLayout = this.prepareServerRackMainRightListLayout(view, presentation);
      this.renderServerRackInventoryAndPurchaseList(root, view, presentation, listLayout, rackLayout);
    } else {
      this.renderServerRackMoveInspector(
        root,
        movingServer,
        displayedRack,
        rackLayout,
        installedRanges,
        requireServerRackProjectionReference(
          presentation.moveDestinationsByServerItemId[movingServer.serverItemId],
          `move destinations for installed server '${movingServer.serverItemId}'`,
        ).length > 0,
      );
      const listLayout = this.createServerRackPopupRightListLayout(view, this.serverRackPopupScroll);
      if (listLayout !== null) {
        this.serverRackPopupScroll = listLayout.offset;
        this.renderServerRackMoveDestinationList(root, view, presentation, movingServer, listLayout);
      }
    }
  }

  private createServerRackPopupRightListLayout(
    view: OfficeGameDisplayModel,
    requestedScrollOffset: number,
  ): ServerRackRightListLayout | null {
    const rackItemId = this.serverRackPopupItemId;
    if (rackItemId === null) return null;
    const presentation = createServerRackManagementPresentation({
      rackItemId,
      racks: view.server.racks,
      installed: view.server.installed,
      inventory: view.inventory,
      serverTemplates: view.server.serverTemplates,
    });
    if (presentation === null) return null;
    const movingServer = this.movingServerItemId === null
      ? null
      : presentation.installedServers.find((server) => server.serverItemId === this.movingServerItemId) ?? null;
    const entries = movingServer === null
      ? presentation.rightListEntries.map((entry) => ({ key: entry.key, kind: entry.kind }))
      : [
          { key: 'move:section', kind: 'section-header' as const },
          ...requireServerRackProjectionReference(
            presentation.moveDestinationsByServerItemId[movingServer.serverItemId],
            `move destinations for installed server '${movingServer.serverItemId}'`,
          ).map((rack) => ({
            key: `move:${rack.itemId}`,
            kind: 'purchase-option' as const,
          })),
        ];
    return createServerRackRightListLayout({
      viewport: SERVER_RACK_POPUP_LAYOUT.rightListViewport,
      entries,
      requestedScrollOffset,
    });
  }

  private prepareServerRackMainRightListLayout(
    view: OfficeGameDisplayModel,
    presentation: ServerRackManagementView,
  ): ServerRackRightListLayout {
    const createLayout = (requestedScrollOffset: number): ServerRackRightListLayout => createServerRackRightListLayout({
      viewport: SERVER_RACK_POPUP_LAYOUT.rightListViewport,
      entries: presentation.rightListEntries.map((entry) => ({ key: entry.key, kind: entry.kind })),
      requestedScrollOffset,
    });
    let layout = createLayout(this.serverRackPopupScroll);
    if (this.pendingServerPurchaseAnchor !== null) {
      const pending = this.pendingServerPurchaseAnchor;
      const preserved = getServerRackListScrollOffsetPreservingPurchaseAnchor(
        pending.previousLayout,
        layout,
        pending.definitionId,
      );
      layout = createLayout(preserved);
      this.pendingServerPurchaseAnchor = null;
    }

    if (view.tutorial.status === 'active'
      && (view.tutorial.step === 'purchase-server' || view.tutorial.step === 'install-server')) {
      const tutorialDefinitionId = view.tutorialDefinition.serverDefinitionId;
      const targetKey = view.tutorial.step === 'purchase-server'
        ? `purchase:${tutorialDefinitionId}`
        : presentation.rightListEntries.find((entry) => entry.kind === 'owned-server'
          && entry.server.definitionId === tutorialDefinitionId)?.key;
      const target = targetKey === undefined ? undefined : layout.items.find((item) => item.key === targetKey);
      const fullyVisible = target?.visibleBounds !== null
        && target?.visibleBounds !== undefined
        && target.visibleBounds.height >= target.height - 0.5;
      if (target !== undefined && !fullyVisible) layout = createLayout(Math.max(0, target.contentY - 36));
    }
    this.serverRackPopupScroll = layout.offset;
    return layout;
  }

  private renderServerRackFront(
    root: Phaser.GameObjects.Container,
    layout: ServerRackFrontLayout,
    installedServers: readonly ServerRackInstalledDisplay[],
    selectedServerItemId: string | null,
  ): void {
    const graphics = this.add.graphics();
    graphics.fillStyle(UI_THEME.color.chrome900, 1).fillRoundedRect(
      layout.rackBounds.x - 8,
      layout.rackBounds.y - 8,
      layout.rackBounds.width + 16,
      layout.rackBounds.height + 16,
      8,
    );
    for (const column of layout.columns) {
      graphics.fillStyle(0x0c1825, 1).fillRect(column.x, column.y, column.width, column.height);
      graphics.lineStyle(2, UI_THEME.color.chromeBorder, 1).strokeRect(column.x, column.y, column.width, column.height);
    }
    for (const slot of layout.slots) {
      graphics.fillStyle(SERVER_RACK_DROP_COLORS.emptySlot, 1).fillRect(slot.x + 1, slot.y + 1, slot.width - 2, Math.max(0.5, slot.height - 2));
      graphics.lineStyle(1, SERVER_RACK_DROP_COLORS.slotLine, 0.82).strokeRect(slot.x, slot.y, slot.width, slot.height);
    }
    for (const serverLayout of layout.servers) {
      const selected = serverLayout.serverItemId === selectedServerItemId;
      const body = serverLayout.body;
      graphics.fillStyle(selected ? SERVER_RACK_DROP_COLORS.selected : SERVER_RACK_DROP_COLORS.installed, selected ? 0.96 : 0.88)
        .fillRoundedRect(body.x + 2, body.y + 2, body.width - 4, Math.max(1, body.height - 4), 3);
      graphics.lineStyle(1, selected ? 0xffffff : UI_THEME.color.accentCyan, selected ? 0.9 : 0.55)
        .strokeRoundedRect(body.x + 2, body.y + 2, body.width - 4, Math.max(1, body.height - 4), 3);
      if (body.height >= 8) {
        graphics.fillStyle(0x8ff6d2, 0.95).fillCircle(body.x + body.width - 8, body.y + 7, 2);
      }
    }
    root.add(graphics);

    const labelEvery = layout.slotHeight >= 12 ? 1 : layout.slotHeight >= 7 ? 5 : 10;
    for (const slot of layout.slots) {
      const column = layout.columns[slot.columnIndex];
      const showLabel = slot.u === 1
        || slot.u === layout.totalU
        || slot.u === column?.startU
        || slot.u === column?.endU
        || slot.u % labelEvery === 0;
      if (!showLabel) continue;
      root.add(this.add.text(slot.x + 4, slot.y + slot.height / 2, `U${slot.u}`, {
        fontFamily: UI_THEME.typography.fontFamily,
        fontSize: `${layout.slotHeight >= 10 ? 7 : 6}px`,
        color: UI_THEME.text.mutedDark,
      }).setOrigin(0, 0.5));
    }
    for (const serverLayout of layout.servers) {
      const server = requireServerRackProjectionReference(
        installedServers.find((candidate) => candidate.serverItemId === serverLayout.serverItemId),
        `installed server '${serverLayout.serverItemId}' for rack front layout`,
      );
      const body = serverLayout.body;
      if (body.height < 14 || body.width < 42) continue;
      root.add(this.add.text(body.x + body.width / 2, body.y + body.height / 2,
        body.height >= 28 ? `${server.label}\n${server.requiredU}U` : `${server.requiredU}U`, {
          fontFamily: UI_THEME.typography.fontFamily,
          fontSize: `${body.height >= 28 ? 8 : 7}px`,
          color: '#FFFFFF',
          fontStyle: 'bold',
          align: 'center',
        }).setOrigin(0.5));
    }
  }

  private bindServerRackDrag(
    root: Phaser.GameObjects.Container,
    target: Phaser.GameObjects.Rectangle,
    input: {
      readonly label: string;
      readonly requiredU: number;
      readonly rackLayout: ServerRackFrontLayout;
      readonly installedRanges: readonly ServerRackInstalledRange[];
      readonly ignoreServerItemId?: string;
      readonly currentStartU?: number;
      readonly onDrop: (startU: number) => void;
    },
  ): void {
    this.input.setDraggable(target);
    let ghost: Phaser.GameObjects.Container | null = null;
    let candidateGraphics: Phaser.GameObjects.Graphics | null = null;
    const cleanup = (): void => {
      ghost?.destroy(true);
      candidateGraphics?.destroy();
      ghost = null;
      candidateGraphics = null;
    };
    bindServerRackDragInput(target, {
      onStart: (pointer: Phaser.Input.Pointer) => {
        const logicalPointer = getLogicalPointerPosition(pointer, this.cameras.main);
        const ghostBackground = this.add.graphics()
          .fillStyle(UI_THEME.color.chrome900, 0.96)
          .fillRoundedRect(-76, -22, 152, 44, 9)
          .lineStyle(1, UI_THEME.color.accentCyan, 0.9)
          .strokeRoundedRect(-76, -22, 152, 44, 9);
        ghost = this.add.container(logicalPointer.x, logicalPointer.y, [
          ghostBackground,
          this.add.text(0, -6, input.label, {
            fontFamily: UI_THEME.typography.fontFamily, fontSize: '11px', color: UI_THEME.text.onDark, fontStyle: 'bold',
          }).setOrigin(0.5),
          this.add.text(0, 10, `${input.requiredU}U`, {
            fontFamily: UI_THEME.typography.fontFamily, fontSize: '9px', color: UI_THEME.text.mutedDark,
          }).setOrigin(0.5),
        ]).setDepth(90).setAlpha(0.96);
        candidateGraphics = this.add.graphics().setDepth(89);
        root.add([candidateGraphics, ghost]);
      },
      onDrag: (pointer: Phaser.Input.Pointer) => {
        const logicalPointer = getLogicalPointerPosition(pointer, this.cameras.main);
        ghost?.setPosition(logicalPointer.x, logicalPointer.y);
        const dropCandidate = getServerRackDropCandidate({
          layout: input.rackLayout,
          point: logicalPointer,
          requiredU: input.requiredU,
          installedServers: input.installedRanges,
          ...(input.ignoreServerItemId === undefined ? {} : { ignoreServerItemId: input.ignoreServerItemId }),
          ...(input.currentStartU === undefined ? {} : { currentStartU: input.currentStartU }),
        });
        candidateGraphics?.clear();
        if (dropCandidate === null || candidateGraphics === null) return dropCandidate;
        const color = dropCandidate.valid ? SERVER_RACK_DROP_COLORS.valid : SERVER_RACK_DROP_COLORS.invalid;
        const occupiedSlots = getServerRackDropPreviewSlots(input.rackLayout, dropCandidate);
        for (const slot of occupiedSlots) {
          candidateGraphics.fillStyle(color, 0.28).fillRect(slot.x + 1, slot.y + 1, slot.width - 2, Math.max(1, slot.height - 2));
          candidateGraphics.lineStyle(2, color, 0.95).strokeRect(slot.x + 1, slot.y + 1, slot.width - 2, Math.max(1, slot.height - 2));
        }
        return dropCandidate;
      },
      onFinishVisuals: cleanup,
      onDrop: input.onDrop,
      onComplete: () => this.render(true),
    });
  }

  private renderServerRackInspector(
    root: Phaser.GameObjects.Container,
    presentation: ServerRackManagementView,
  ): void {
    const selected = this.selectedInstalledServerItemId === null
      ? null
      : presentation.installedServers.find((server) => server.serverItemId === this.selectedInstalledServerItemId) ?? null;
    if (selected === null) return;
    const bounds = SERVER_RACK_POPUP_LAYOUT.inspector;
    const graphics = this.add.graphics();
    graphics.fillStyle(UI_THEME.color.surface100, 0.98).fillRoundedRect(bounds.x, bounds.y, bounds.width, bounds.height, 12);
    graphics.lineStyle(1, UI_THEME.color.surface300, 1).strokeRoundedRect(bounds.x, bounds.y, bounds.width, bounds.height, 12);
    root.add(graphics);

    const layout = createServerRackInspectorContentLayout(bounds);
    const previewBounds = layout.preview;
    this.workspaceAssetPreview(root, createServerCardPreview(
      this.uiAssetPreviewPackages(), selected.visualKey, this.runtimeAssetResolution(), previewBounds,
    ), previewBounds);
    const titleText = this.add.text(layout.title.x, layout.title.y, selected.label, {
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '13px', color: UI_THEME.text.strong, fontStyle: 'bold',
    });
    const rackSpaceText = this.add.text(
      titleText.x + titleText.width + SERVER_RACK_INSPECTOR_HEADING_LAYOUT.subtextGap,
      layout.title.y + SERVER_RACK_INSPECTOR_HEADING_LAYOUT.subtextTopOffset,
      GAME_TEXT.workspace.serverInspectorRackSpace(selected.requiredU),
      {
        fontFamily: UI_THEME.typography.fontFamily, fontSize: '10px', color: UI_THEME.text.muted,
      },
    );
    root.add([titleText, rackSpaceText]);
    this.renderServerOperatingMetrics(
      root,
      layout.metrics.x,
      layout.metrics.y,
      layout.metrics.width,
      [
        {
          label: GAME_TEXT.workspace.serverCardMetricLabels.baseCapacity,
          value: GAME_TEXT.workspace.serverBaseCapacityValue(selected.capacityPerDay),
          color: UI_THEME.text.positive,
        },
        {
          label: GAME_TEXT.workspace.serverCardMetricLabels.monthlyElectricity,
          value: GAME_TEXT.workspace.serverMonthlyElectricityValue(selected.monthlyElectricity),
          color: UI_THEME.text.danger,
        },
      ],
    );
    root.add(new WorkspaceActionButton(
      this,
      layout.actions.remove.x + layout.actions.remove.width / 2,
      layout.actions.remove.y + layout.actions.remove.height / 2,
      {
        label: GAME_TEXT.common.remove,
        width: layout.actions.remove.width,
        height: layout.actions.remove.height,
        tone: 'ghost',
        onClick: () => this.runtime.dispatch({ type: 'server/remove', serverItemId: selected.serverItemId }),
      },
    ));
    root.add(new WorkspaceActionButton(
      this,
      layout.actions.sell.x + layout.actions.sell.width / 2,
      layout.actions.sell.y + layout.actions.sell.height / 2,
      {
        label: GAME_TEXT.workspace.sell,
        width: layout.actions.sell.width,
        height: layout.actions.sell.height,
        tone: 'danger',
        onClick: () => this.runtime.dispatch({ type: 'server/sell', serverItemId: selected.serverItemId }),
      },
    ));
  }

  private renderServerRackMoveInspector(
    root: Phaser.GameObjects.Container,
    movingServer: ServerRackInstalledDisplay,
    displayedRack: ServerRackManagementView['rack'],
    rackLayout: ServerRackFrontLayout,
    installedRanges: readonly ServerRackInstalledRange[],
    hasMoveDestinations: boolean,
  ): void {
    const bounds = SERVER_RACK_POPUP_LAYOUT.inspector;
    const graphics = this.add.graphics();
    graphics.fillStyle(UI_THEME.color.surface100, 0.98).fillRoundedRect(bounds.x, bounds.y, bounds.width, bounds.height, 12);
    graphics.lineStyle(1, UI_THEME.color.surface300, 1).strokeRoundedRect(bounds.x, bounds.y, bounds.width, bounds.height, 12);
    root.add(graphics);
    const previewBounds = { x: bounds.x + 12, y: bounds.y + 14, width: 72, height: 68 };
    this.workspaceAssetPreview(root, createServerCardPreview(
      this.uiAssetPreviewPackages(), movingServer.visualKey, this.runtimeAssetResolution(), previewBounds,
    ), previewBounds);
    root.add(this.add.text(bounds.x + 100, bounds.y + 18, movingServer.label, {
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '13px', color: UI_THEME.text.strong, fontStyle: 'bold',
    }));
    root.add(this.add.text(bounds.x + 100, bounds.y + 43, `${movingServer.requiredU}U · ${GAME_TEXT.workspace.serverPopupMoveTitle}`, {
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '10px', color: UI_THEME.text.muted,
    }));
    const targetSelected = displayedRack.itemId === this.serverRackMoveTargetRackItemId;
    root.add(this.add.text(bounds.x + 100, bounds.y + 68,
      targetSelected
        ? GAME_TEXT.workspace.serverMoveDropHint
        : hasMoveDestinations
          ? GAME_TEXT.workspace.serverMoveSelectHint
          : GAME_TEXT.workspace.noServerMoveDestinations, {
        fontFamily: UI_THEME.typography.fontFamily, fontSize: '10px', color: targetSelected ? UI_THEME.text.primary : UI_THEME.text.muted,
      }));
    if (!targetSelected) return;

    const chip = { x: bounds.x + bounds.width - 94, y: bounds.y + bounds.height - 31, width: 164, height: 38 };
    const chipGraphics = this.add.graphics();
    chipGraphics.fillStyle(UI_THEME.color.primary600, 1).fillRoundedRect(
      chip.x - chip.width / 2, chip.y - chip.height / 2, chip.width, chip.height, 9,
    );
    chipGraphics.lineStyle(1, UI_THEME.color.primary700, 1).strokeRoundedRect(
      chip.x - chip.width / 2, chip.y - chip.height / 2, chip.width, chip.height, 9,
    );
    root.add(chipGraphics);
    root.add(this.add.text(chip.x, chip.y, `${GAME_TEXT.common.move} · ${movingServer.requiredU}U`, {
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '11px', color: '#FFFFFF', fontStyle: 'bold',
    }).setOrigin(0.5));
    const target = this.add.rectangle(chip.x, chip.y, chip.width, chip.height, 0x000000, 0.001)
      .setInteractive({ cursor: 'grab' });
    this.bindServerRackDrag(root, target, {
      label: movingServer.label,
      requiredU: movingServer.requiredU,
      rackLayout,
      installedRanges,
      onDrop: (startU) => {
        const targetRackItemId = this.serverRackMoveTargetRackItemId;
        if (targetRackItemId === null) return;
        const result = this.runtime.dispatch({
          type: 'server/move',
          serverItemId: movingServer.serverItemId,
          rackItemId: targetRackItemId,
          startU,
        });
        if (result.accepted) {
          this.selectedInstalledServerItemId = null;
          this.movingServerItemId = null;
          this.serverRackMoveTargetRackItemId = null;
          this.serverRackPopupScroll = 0;
        }
      },
    });
    root.add(target);
  }

  private renderServerRackInventoryAndPurchaseList(
    root: Phaser.GameObjects.Container,
    view: OfficeGameDisplayModel,
    presentation: ServerRackManagementView,
    listLayout: ServerRackRightListLayout,
    rackLayout: ServerRackFrontLayout,
  ): void {
    const viewport = listLayout.viewport;
    const listBackground = this.add.graphics();
    listBackground.fillStyle(UI_THEME.color.surface200, 0.45).fillRoundedRect(viewport.x - 8, viewport.y - 8, viewport.width + 16, viewport.height + 16, 12);
    root.add(listBackground);
    const listRoot = this.add.container(0, 0);
    root.add(listRoot);
    this.clipContainerToViewport(listRoot, {
      left: viewport.x, right: viewport.x + viewport.width, top: viewport.y, bottom: viewport.y + viewport.height,
    }, 8);
    const entryByKey: ReadonlyMap<string, ServerRackManagementView['rightListEntries'][number]> = new Map(
      presentation.rightListEntries.map((entry) => [entry.key, entry]),
    );
    for (const item of listLayout.items) {
      if (item.visibleBounds === null) continue;
      const entry = requireServerRackProjectionReference(
        entryByKey.get(item.key),
        `right-list entry '${item.key}'`,
      );
      if (entry.kind === 'section-header') {
        const label = entry.section === 'owned'
          ? GAME_TEXT.workspace.serverPopupOwnedSection
          : GAME_TEXT.workspace.serverPopupPurchaseSection;
        listRoot.add(this.add.text(item.x + 4, item.y + 3, label, {
          fontFamily: UI_THEME.typography.fontFamily, fontSize: '13px', color: UI_THEME.text.strong, fontStyle: 'bold',
        }));
        if (entry.section === 'owned' && presentation.ownedServers.length === 0) {
          listRoot.add(this.add.text(item.x + 100, item.y + 5, GAME_TEXT.workspace.noOwnedServers, {
            fontFamily: UI_THEME.typography.fontFamily, fontSize: '10px', color: UI_THEME.text.muted,
          }));
        }
        continue;
      }

      const server = entry.server;
      const actionWidth = entry.kind === 'owned-server'
        ? SERVER_RACK_CARD_LAYOUT.ownedActionWidth
        : SERVER_RACK_CARD_LAYOUT.purchaseActionWidth;
      const actionX = item.x + item.width
        - SERVER_RACK_CARD_LAYOUT.actionRightInset
        - actionWidth / 2;
      const actionLeft = actionX - actionWidth / 2;
      const contentLeft = item.x + SERVER_RACK_CARD_LAYOUT.contentLeftInset;
      const contentWidth = Math.max(
        0,
        actionLeft - SERVER_RACK_CARD_LAYOUT.contentActionGap - contentLeft,
      );
      this.renderServerPopupCard(listRoot, item.x, item.y, item.width, item.height);
      const previewBounds = {
        x: item.x + SERVER_RACK_CARD_LAYOUT.previewLeftInset,
        y: item.y + SERVER_RACK_CARD_LAYOUT.previewTopInset,
        width: SERVER_RACK_CARD_LAYOUT.previewWidth,
        height: SERVER_RACK_CARD_LAYOUT.previewHeight,
      };
      this.workspaceAssetPreview(listRoot, createServerCardPreview(
        this.uiAssetPreviewPackages(), server.visualKey, this.runtimeAssetResolution(), previewBounds,
      ), previewBounds);
      listRoot.add(this.add.text(contentLeft, item.y + SERVER_RACK_CARD_LAYOUT.titleTopInset, server.label, {
        fontFamily: UI_THEME.typography.fontFamily, fontSize: '11px', color: UI_THEME.text.strong, fontStyle: 'bold',
      }));
      this.renderServerOperatingMetrics(
        listRoot,
        contentLeft,
        item.y + SERVER_RACK_CARD_LAYOUT.metricsTopInset,
        contentWidth,
        [
          {
            label: GAME_TEXT.workspace.serverCardMetricLabels.rackSpace,
            value: GAME_TEXT.workspace.serverRackSpaceValue(server.requiredU),
            color: UI_THEME.text.primary,
          },
          {
            label: GAME_TEXT.workspace.serverCardMetricLabels.baseCapacity,
            value: GAME_TEXT.workspace.serverBaseCapacityValue(server.capacityPerDay),
            color: UI_THEME.text.positive,
          },
          {
            label: GAME_TEXT.workspace.serverCardMetricLabels.monthlyElectricity,
            value: GAME_TEXT.workspace.serverMonthlyElectricityValue(server.monthlyElectricity),
            color: UI_THEME.text.danger,
          },
        ],
      );
      if (entry.kind === 'owned-server') {
        const ownedServer = entry.server;
        listRoot.add(new WorkspaceActionButton(this, actionX, item.y + item.height / 2, {
          label: GAME_TEXT.workspace.sell,
          width: actionWidth,
          height: SERVER_RACK_CARD_LAYOUT.actionHeight,
          tone: 'danger',
          inputClip: { left: viewport.x, right: viewport.x + viewport.width, top: viewport.y, bottom: viewport.y + viewport.height },
          onClick: () => this.runtime.dispatch({ type: 'server/sell', serverItemId: ownedServer.id }),
        }));
        const dragWidth = actionLeft - item.x;
        const dragCenter = { x: item.x + dragWidth / 2, y: item.y + item.height / 2 };
        const clipped = getClippedLocalRectangle({ ...dragCenter, width: dragWidth, height: item.height }, {
          left: viewport.x, right: viewport.x + viewport.width, top: viewport.y, bottom: viewport.y + viewport.height,
        });
        if (clipped !== null) {
          const target = this.add.rectangle(
            dragCenter.x + clipped.x,
            dragCenter.y + clipped.y,
            clipped.width,
            clipped.height,
            0x000000,
            0.001,
          ).setInteractive({ cursor: 'grab' });
          if (ownedServer.definitionId === view.tutorialDefinition.serverDefinitionId) {
            this.registerTutorialTarget(`server:install:${ownedServer.definitionId}`, root, {
              x: dragCenter.x + clipped.x - clipped.width / 2,
              y: dragCenter.y + clipped.y - clipped.height / 2,
              width: clipped.width,
              height: clipped.height,
            });
          }
          this.bindServerRackDrag(root, target, {
            label: ownedServer.label,
            requiredU: ownedServer.requiredU,
            rackLayout,
            installedRanges: presentation.installedServers.map((installed) => ({
              serverItemId: installed.serverItemId,
              startU: installed.startU,
              requiredU: installed.requiredU,
            })),
            onDrop: (startU) => {
              const tutorialInstall = view.tutorial.status === 'active' && view.tutorial.step === 'install-server';
              const result = this.runtime.dispatch({
                type: 'server/install', serverItemId: ownedServer.id, rackItemId: presentation.rack.itemId, startU,
              });
              if (result.accepted && tutorialInstall) this.closeServerRackPopup(false);
            },
          });
          listRoot.add(target);
        }
      } else {
        const purchaseServer = entry.server;
        if (purchaseServer.definitionId === view.tutorialDefinition.serverDefinitionId) {
          this.registerTutorialTarget(`server:purchase:${purchaseServer.definitionId}`, root, {
            x: actionX - actionWidth / 2,
            y: item.y + (item.height - SERVER_RACK_CARD_LAYOUT.actionHeight) / 2,
            width: actionWidth,
            height: SERVER_RACK_CARD_LAYOUT.actionHeight,
          });
        }
        const dragWidth = actionLeft - item.x;
        const dragCenter = { x: item.x + dragWidth / 2, y: item.y + item.height / 2 };
        const clipped = getClippedLocalRectangle({ ...dragCenter, width: dragWidth, height: item.height }, {
          left: viewport.x, right: viewport.x + viewport.width, top: viewport.y, bottom: viewport.y + viewport.height,
        });
        if (clipped !== null && view.cash >= purchaseServer.cost) {
          const purchaseDragTarget = this.add.rectangle(
            dragCenter.x + clipped.x,
            dragCenter.y + clipped.y,
            clipped.width,
            clipped.height,
            0x000000,
            0.001,
          ).setInteractive({ cursor: 'grab' });
          this.bindServerRackDrag(root, purchaseDragTarget, {
            label: purchaseServer.label,
            requiredU: purchaseServer.requiredU,
            rackLayout,
            installedRanges: presentation.installedServers.map((installed) => ({
              serverItemId: installed.serverItemId,
              startU: installed.startU,
              requiredU: installed.requiredU,
            })),
            onDrop: (startU) => {
              const generatedItemId = createFurniturePlacementItemId({
                definitionId: purchaseServer.definitionId,
                startSequence: this.nextGeneratedId,
                usedItemIds: [
                  ...view.inventory.map((inventoryItem) => inventoryItem.id),
                  ...view.server.installed.map((installed) => installed.serverItemId),
                ],
              });
              const tutorialPurchase = view.tutorial.status === 'active'
                && view.tutorial.step === 'purchase-server';
              const result = this.runtime.dispatch({
                type: 'server/purchase-and-install',
                definitionId: purchaseServer.definitionId,
                serverItemId: generatedItemId.itemId,
                rackItemId: presentation.rack.itemId,
                startU,
              });
              if (result.accepted) {
                this.nextGeneratedId = generatedItemId.nextSequence;
                if (tutorialPurchase) this.closeServerRackPopup(true);
              } else if (this.runtime.getDisplayModel().cash < purchaseServer.cost) {
                this.showInsufficientCashAlert();
              }
            },
          });
          listRoot.add(purchaseDragTarget);
        }
        listRoot.add(new WorkspaceActionButton(this, actionX, item.y + item.height / 2, {
          label: GAME_TEXT.workspace.serverPurchaseAction(purchaseServer.cost),
          width: actionWidth,
          height: SERVER_RACK_CARD_LAYOUT.actionHeight,
          tone: 'primary',
          enabled: view.cash >= purchaseServer.cost,
          ...(view.cash < purchaseServer.cost
            ? { onDisabledClick: () => this.showInsufficientCashAlert() }
            : {}),
          inputClip: { left: viewport.x, right: viewport.x + viewport.width, top: viewport.y, bottom: viewport.y + viewport.height },
          onClick: () => {
            this.pendingServerPurchaseAnchor = { definitionId: purchaseServer.definitionId, previousLayout: listLayout };
            const result = this.runtime.dispatch({
              type: 'facility/purchase-item',
              definitionId: purchaseServer.definitionId,
              itemId: `${purchaseServer.definitionId}-${this.nextGeneratedId++}`,
            });
            if (!result.accepted) {
              this.pendingServerPurchaseAnchor = null;
              this.render();
            } else if (this.pendingServerPurchaseAnchor !== null) {
              this.render();
            }
          },
        }));
      }
    }
    this.renderServerRackScrollbar(root, listLayout);
  }

  private renderServerOperatingMetrics(
    root: Phaser.GameObjects.Container,
    left: number,
    top: number,
    width: number,
    metrics: readonly {
      readonly label: string;
      readonly value: string;
      readonly color?: string;
    }[],
  ): void {
    const columnWidth = width / metrics.length;
    metrics.forEach((metric, index) => {
      const metricLeft = left + columnWidth * index;
      root.add(this.add.text(metricLeft, top, metric.label, {
        fontFamily: UI_THEME.typography.fontFamily,
        fontSize: '8.5px',
        color: UI_THEME.text.muted,
      }));
      root.add(this.add.text(metricLeft, top + 13, metric.value, {
        fontFamily: UI_THEME.typography.fontFamily,
        fontSize: '9px',
        color: metric.color ?? UI_THEME.text.body,
        fontStyle: 'bold',
      }));
    });
  }

  private renderServerRackMoveDestinationList(
    root: Phaser.GameObjects.Container,
    view: OfficeGameDisplayModel,
    presentation: ServerRackManagementView,
    movingServer: ServerRackInstalledDisplay,
    listLayout: ServerRackRightListLayout,
  ): void {
    const viewport = listLayout.viewport;
    const background = this.add.graphics();
    background.fillStyle(UI_THEME.color.surface200, 0.45).fillRoundedRect(viewport.x - 8, viewport.y - 8, viewport.width + 16, viewport.height + 16, 12);
    root.add(background);
    const listRoot = this.add.container(0, 0);
    root.add(listRoot);
    this.clipContainerToViewport(listRoot, {
      left: viewport.x, right: viewport.x + viewport.width, top: viewport.y, bottom: viewport.y + viewport.height,
    }, 8);
    const destinations = requireServerRackProjectionReference(
      presentation.moveDestinationsByServerItemId[movingServer.serverItemId],
      `move destinations for installed server '${movingServer.serverItemId}'`,
    );
    for (const item of listLayout.items) {
      if (item.visibleBounds === null) continue;
      if (item.key === 'move:section') {
        listRoot.add(this.add.text(item.x + 4, item.y + 3, GAME_TEXT.workspace.serverPopupMoveTitle, {
          fontFamily: UI_THEME.typography.fontFamily, fontSize: '13px', color: UI_THEME.text.strong, fontStyle: 'bold',
        }));
        if (destinations.length === 0) listRoot.add(this.add.text(item.x + 172, item.y + 5, GAME_TEXT.workspace.noServerMoveDestinations, {
          fontFamily: UI_THEME.typography.fontFamily, fontSize: '10px', color: UI_THEME.text.muted,
        }));
        continue;
      }
      const destination = requireServerRackProjectionReference(
        destinations.find((rack) => item.key === `move:${rack.itemId}`),
        `move destination '${item.key}'`,
      );
      const selected = destination.itemId === this.serverRackMoveTargetRackItemId;
      this.renderServerPopupCard(listRoot, item.x, item.y, item.width, item.height, selected);
      const rackProjection = requireServerRackCrossProjection(destination, view.facilities);
      listRoot.add(this.add.text(item.x + 16, item.y + 9, rackProjection.equipment.label, {
        fontFamily: UI_THEME.typography.fontFamily, fontSize: '11px', color: UI_THEME.text.strong, fontStyle: 'bold',
      }));
      const starts = formatAvailableServerRackStartUs(destination.availableStartUs);
      const destinationDetails = [
        rackProjection.facility.label,
        GAME_TEXT.workspace.serverRackCapacity(destination.usedU, destination.totalU),
        starts,
      ].filter((detail) => detail !== '').join(' · ');
      listRoot.add(this.add.text(item.x + 16, item.y + 32, destinationDetails, {
          fontFamily: UI_THEME.typography.fontFamily, fontSize: '8.5px', color: UI_THEME.text.muted,
        }));
      listRoot.add(new WorkspaceActionButton(this, item.x + item.width - 48, item.y + item.height / 2, {
        label: selected ? GAME_TEXT.workspace.serverMoveSelected : GAME_TEXT.common.select,
        width: 86,
        height: 32,
        tone: selected ? 'primary' : 'ghost',
        enabled: destination.enabled,
        inputClip: { left: viewport.x, right: viewport.x + viewport.width, top: viewport.y, bottom: viewport.y + viewport.height },
        onClick: () => {
          this.serverRackMoveTargetRackItemId = destination.itemId;
          this.render();
        },
      }));
    }
    this.renderServerRackScrollbar(root, listLayout);
  }

  private renderServerRackScrollbar(root: Phaser.GameObjects.Container, layout: ServerRackRightListLayout): void {
    if (layout.track === null || layout.thumb === null) return;
    const graphics = this.add.graphics();
    graphics.fillStyle(UI_THEME.color.surface300, 0.75).fillRoundedRect(
      layout.track.x, layout.track.y, layout.track.width, layout.track.height, 2,
    );
    graphics.fillStyle(UI_THEME.color.primary600, 0.95).fillRoundedRect(
      layout.thumb.x, layout.thumb.y, layout.thumb.width, layout.thumb.height, 2,
    );
    root.add(graphics);
  }

  private renderServerPopupCard(
    root: Phaser.GameObjects.Container,
    left: number,
    top: number,
    width: number,
    height: number,
    selected = false,
  ): void {
    const card = this.add.graphics();
    card.fillStyle(selected ? UI_THEME.color.primarySoft : UI_THEME.color.surface100, 0.98)
      .fillRoundedRect(left, top, width, height, SERVER_RACK_CARD_LAYOUT.cornerRadius);
    card.lineStyle(1, selected ? UI_THEME.color.primary600 : UI_THEME.color.surface300, 1)
      .strokeRoundedRect(left, top, width, height, SERVER_RACK_CARD_LAYOUT.cornerRadius);
    root.add(card);
  }

  private closeServerRackPopup(render: boolean): void {
    this.serverRackPopupItemId = null;
    this.serverRackPopupScroll = 0;
    this.selectedInstalledServerItemId = null;
    this.movingServerItemId = null;
    this.serverRackMoveTargetRackItemId = null;
    this.pendingServerPurchaseAnchor = null;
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
      this.researcherSeatPopupFailure = null;
      return;
    }

    const presentation = createResearchDeskManagementPresentation(
      seatItemId,
      view.workforce.researchers,
      view.workforce.candidates,
    );
    const layout = createResearchDeskManagementLayout(presentation.mode, presentation.candidates.length);
    const centerX = GAME_WIDTH / 2;
    const panelWidth = 680;
    const panelHeight = layout.panelHeight;
    const panelTop = (GAME_HEIGHT - panelHeight) / 2;
    const panelLeft = centerX - panelWidth / 2;
    const contentLeft = panelLeft + 30;
    const contentWidth = panelWidth - 60;
    const close = (): void => {
      this.researcherSeatPopupItemId = null;
      this.researcherSeatPopupFailure = null;
      this.render();
    };

    const backdrop = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x07111c, 0.56)
      .setInteractive();
    backdrop.on('pointerup', () => {
      playUiSound(this, 'navigate');
      close();
    });
    root.add(backdrop);
    root.add(new OverlaySurface(this, centerX, panelTop + panelHeight / 2, panelWidth, panelHeight, 'workspace'));
    root.add(this.add.text(contentLeft, panelTop + layout.titleY, GAME_TEXT.workspace.researchDeskManagementTitle, {
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '20px', color: UI_THEME.text.strong, fontStyle: 'bold',
    }));
    root.add(new WorkspaceActionButton(this, panelLeft + panelWidth - 28, panelTop + 28, {
      label: '×', width: 36, height: 36, tone: 'ghost', onClick: close,
    }));

    if (presentation.occupant !== null && layout.currentResearcher !== null) {
      const occupant = presentation.occupant;
      const occupantTop = panelTop + layout.currentResearcher.card.top;
      root.add(this.add.text(contentLeft, panelTop + layout.currentResearcher.headingY, GAME_TEXT.workspace.currentResearcher, {
        fontFamily: UI_THEME.typography.fontFamily, fontSize: '13px', color: UI_THEME.text.strong, fontStyle: 'bold',
      }));
      const occupantCard = this.add.graphics();
      occupantCard.fillStyle(UI_THEME.color.surface100, 0.98).fillRoundedRect(
        contentLeft,
        occupantTop,
        contentWidth,
        layout.currentResearcher.card.height,
        12,
      );
      occupantCard.lineStyle(1, UI_THEME.color.surface300, 1).strokeRoundedRect(
        contentLeft,
        occupantTop,
        contentWidth,
        layout.currentResearcher.card.height,
        12,
      );
      root.add(occupantCard);
      const previewBounds = { x: contentLeft + 9, y: occupantTop + 8, width: 62, height: 62 } as const;
      const preview = createCharacterCardPreview(
        this.uiAssetPreviewPackages(),
        this.runtimeAssetResolution(),
        'researcher-assigned',
        occupant.appearanceProfileId,
        previewBounds,
      );
      this.workspaceAssetPreview(root, preview, previewBounds);
      root.add(this.add.text(contentLeft + 84, occupantTop + 14, occupant.displayName, {
        fontFamily: UI_THEME.typography.fontFamily, fontSize: '13px', color: UI_THEME.text.strong, fontStyle: 'bold',
      }));
      root.add(this.add.text(contentLeft + 84, occupantTop + 40, GAME_TEXT.workspace.researcherDetails(
        occupant.rank,
        occupant.researchPower,
        occupant.monthlySalary.toLocaleString(),
      ), {
        fontFamily: UI_THEME.typography.fontFamily, fontSize: '10px', color: UI_THEME.text.muted,
      }));
      root.add(new WorkspaceActionButton(this, contentLeft + contentWidth - 55, occupantTop + 39, {
        label: GAME_TEXT.workspace.dismiss,
        width: 94,
        height: 32,
        tone: 'danger',
        onClick: () => {
          const result = this.runtime.dispatch({ type: 'workforce/dismiss-at-seat', researcherId: occupant.id, seatItemId });
          if (result.accepted) close();
        },
      }));
    }

    if (layout.recruitment === null) return;
    root.add(this.add.text(contentLeft, panelTop + layout.recruitment.headingY, GAME_TEXT.workspace.recruitmentCandidates, {
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '13px', color: UI_THEME.text.strong, fontStyle: 'bold',
    }));
    const rerollAction = getWorkforceRerollAction(view.elapsedGameHours, view.workforce.nextRerollAtElapsedGameHours);
    root.add(new WorkspaceActionButton(this, contentLeft + 92, panelTop + layout.recruitment.rerollButton.centerY, {
      ...rerollAction,
      width: 184,
      height: layout.recruitment.rerollButton.height,
      onClick: () => {
        this.researcherSeatPopupFailure = null;
        this.runtime.dispatch({ type: 'workforce/reroll' });
      },
    }));
    if (this.researcherSeatPopupFailure !== null) {
      root.add(this.add.text(contentLeft + 204, panelTop + layout.recruitment.failureMessageY, this.researcherSeatPopupFailure, {
        fontFamily: UI_THEME.typography.fontFamily,
        fontSize: '11px',
        color: UI_THEME.text.danger,
        fontStyle: 'bold',
        wordWrap: { width: contentWidth - 204 },
      }).setOrigin(0, 0.5));
    }
    if (presentation.candidates.length === 0) {
      root.add(this.add.text(contentLeft + 4, panelTop + layout.recruitment.rerollButton.centerY + 28, GAME_TEXT.workspace.noCandidates, {
        fontFamily: UI_THEME.typography.fontFamily, fontSize: '12px', color: UI_THEME.text.muted,
      }));
    }
    presentation.candidates.forEach((candidate, index) => {
      const cardLayout = layout.recruitment?.candidateCards[index];
      if (cardLayout === undefined) return;
      const cardTop = panelTop + cardLayout.top;
      const card = this.add.graphics();
      card.fillStyle(UI_THEME.color.surface100, 0.98).fillRoundedRect(contentLeft, cardTop, contentWidth, cardLayout.height, 10);
      card.lineStyle(1, UI_THEME.color.surface300, 1).strokeRoundedRect(contentLeft, cardTop, contentWidth, cardLayout.height, 10);
      root.add(card);
      const candidatePreviewSize = Math.min(60, cardLayout.height - 16);
      const previewBounds = { x: contentLeft + 8, y: cardTop + 8, width: candidatePreviewSize, height: candidatePreviewSize } as const;
      const preview = createCharacterCardPreview(
        this.uiAssetPreviewPackages(),
        this.runtimeAssetResolution(),
        'candidate',
        candidate.appearanceProfileId,
        previewBounds,
      );
      this.workspaceAssetPreview(root, preview, previewBounds);
      const candidateTextLeft = contentLeft + candidatePreviewSize + 22;
      root.add(this.add.text(candidateTextLeft, cardTop + 8, candidate.displayName, {
        fontFamily: UI_THEME.typography.fontFamily, fontSize: '12px', color: UI_THEME.text.strong, fontStyle: 'bold',
      }));
      root.add(this.add.text(candidateTextLeft, cardTop + 29, GAME_TEXT.workspace.candidateDetails(
        candidate.rank,
        candidate.researchPower,
        candidate.monthlySalary.toLocaleString(),
      ), {
        fontFamily: UI_THEME.typography.fontFamily, fontSize: '10px', color: UI_THEME.text.muted, lineSpacing: 3,
      }));
      const actionX = contentLeft + contentWidth - 51;
      if (candidate.rank === view.tutorialDefinition.researcherRank) {
        this.registerTutorialTarget('workforce:hire', root, {
          x: actionX - 43,
          y: cardTop + cardLayout.height / 2 - 16,
          width: 86,
          height: 32,
        });
      }
      root.add(new WorkspaceActionButton(this, actionX, cardTop + cardLayout.height / 2, {
        label: GAME_TEXT.workspace.hire,
        width: 86,
        height: 32,
        tone: 'primary',
        onClick: () => {
          const generatedResearcherId = getNextAvailableResearcherId(
            this.nextGeneratedId,
            view.workforce.researchers.map((researcher) => researcher.id),
          );
          this.nextGeneratedId = generatedResearcherId.nextSequence;
          const result = this.runtime.dispatch({
            type: 'workforce/hire-at-seat',
            candidateId: candidate.id,
            researcherId: generatedResearcherId.id,
            seatItemId,
          });
          if (result.accepted) {
            close();
            return;
          }
          this.researcherSeatPopupFailure = getResearcherHireFailureMessage(result.reason);
          this.render();
        },
      }));
    });
  }

  private model(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel, y: number, workspaceWidth: number): void {
    const viewport = this.getActiveWorkspaceLayout().viewport;
    const bounds = { x: 56, y, width: workspaceWidth - 36, height: Math.max(260, viewport.bottom - y) };
    const layout = createModelGraphWorkspaceLayout(bounds, view.model.editing.slots);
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
    this.clipContainerToViewport(clippedCanvas, canvasClip, canvasClip.radius, true);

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
      const mainLayout = requireModelGraphProjectionReference(
        mainLayoutsBySlot.get(port.mainSlotId as typeof layout.mainNodes[number]['slotId']),
        `main slot layout '${port.mainSlotId}' for port '${port.id}'`,
      );
      const worldPort = requireModelGraphProjectionReference(
        mainLayout.ports.find((candidate) => candidate.side === port.side),
        `layout side '${port.side}' for port '${port.id}'`,
      );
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
          const fromLayout = requireModelGraphProjectionReference(
            mainLayoutsBySlot.get(connection.fromId as typeof layout.mainNodes[number]['slotId']),
            `main connection source layout '${connection.fromId}'`,
          );
          const toLayout = requireModelGraphProjectionReference(
            mainLayoutsBySlot.get(connection.toId as typeof layout.mainNodes[number]['slotId']),
            `main connection target layout '${connection.toId}'`,
          );
          const from = requireModelGraphProjectionReference(
            mainScreenBySlot.get(connection.fromId),
            `main connection source screen '${connection.fromId}'`,
          );
          const to = requireModelGraphProjectionReference(
            mainScreenBySlot.get(connection.toId),
            `main connection target screen '${connection.toId}'`,
          );
          drawCable(from.x + fromLayout.width / 2, from.y, to.x - toLayout.width / 2, to.y, 0x48b9df, 0.86, 4);
          return;
        }
        const from = requireModelGraphProjectionReference(
          subBlockScreenByNodeId.get(connection.fromId),
          `sub-block connection source '${connection.fromId}'`,
        );
        const target = requireModelGraphProjectionReference(
          portScreenById.get(connection.toId),
          `sub-block connection target port '${connection.toId}'`,
        );
        drawCable(from.x + MODEL_GRAPH_SUB_BLOCK_SIZE.width / 2, from.y, target.x, target.y, 0xa88cff, 0.86, 3);
      });
      if (this.modelConnectionDrag !== null) {
        const from = requireModelGraphProjectionReference(
          subBlockScreenByNodeId.get(this.modelConnectionDrag.nodeId),
          `drag source sub-block '${this.modelConnectionDrag.nodeId}'`,
        );
        drawCable(from.x + MODEL_GRAPH_SUB_BLOCK_SIZE.width / 2, from.y, this.modelConnectionDrag.currentX - rootOffsetX, this.modelConnectionDrag.currentY, 0xf4c768, 0.95, 3);
      }
    };
    redrawConnections();
    graph.add(connectionGraphics);

    layout.mainNodes.forEach((nodeLayout) => {
      const slot = requireModelGraphProjectionReference(
        view.model.editing.slots.find((candidate) => candidate.id === nodeLayout.slotId),
        `main slot '${nodeLayout.slotId}'`,
      );
      const block = slot.blockId === null
        ? undefined
        : requireModelGraphProjectionReference(
            view.model.availableBlocks.find((candidate) => candidate.id === slot.blockId),
            `installed main block '${slot.blockId}' in slot '${slot.id}'`,
          );
      const screen = requireModelGraphProjectionReference(
        mainScreenBySlot.get(nodeLayout.slotId),
        `main slot screen '${nodeLayout.slotId}'`,
      );
      this.registerTutorialTarget(`model:slot:${nodeLayout.slotId}`, root, {
        x: screen.x - nodeLayout.width / 2,
        y: screen.y - nodeLayout.height / 2,
        width: nodeLayout.width,
        height: nodeLayout.height,
      });
      const left = screen.x - nodeLayout.width / 2;
      const top = screen.y - nodeLayout.height / 2;
      const accent = getModelBlockGraphVisualPresentation({
        kind: 'main',
        mainSlot: slot,
      }).accentColor;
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
      const contentLayout = createModelGraphMainNodeContentLayout(nodeLayout, block !== undefined);
      graph.add(this.add.text(
        left + contentLayout.title.x,
        top + contentLayout.title.y,
        slot.label,
        {
          fontFamily: UI_THEME.typography.fontFamily,
          fontSize: `${contentLayout.title.fontSize}px`,
          color: block === undefined ? '#708096' : '#eef8ff',
          fontStyle: 'bold',
          fixedWidth: contentLayout.title.width,
          fixedHeight: contentLayout.title.height,
          maxLines: contentLayout.title.maxLines,
        },
      ));
      graph.add(this.add.text(
        left + contentLayout.body.x,
        top + contentLayout.body.y,
        block?.label ?? GAME_TEXT.workspace.emptyModelSlot,
        {
          fontFamily: UI_THEME.typography.fontFamily,
          fontSize: `${contentLayout.body.fontSize}px`,
          color: block === undefined ? '#8392a8' : '#ffffff',
          fontStyle: 'bold',
          fixedWidth: contentLayout.body.width,
          fixedHeight: contentLayout.body.height,
          maxLines: contentLayout.body.maxLines,
          lineSpacing: contentLayout.body.lineSpacing,
          wordWrap: { width: contentLayout.body.width, useAdvancedWrap: true },
        },
      ));
      if (block !== undefined) {
        createModelGraphMainNodeStatLines(block.stats).forEach((line, index) => {
          const statLayout = contentLayout.stats[index];
          if (statLayout === undefined) return;
          graph.add(this.add.text(
            left + statLayout.x,
            top + statLayout.y,
            line,
            {
              fontFamily: UI_THEME.typography.fontFamily,
              fontSize: `${statLayout.fontSize}px`,
              color: '#93a3b8',
              fixedWidth: statLayout.width,
              fixedHeight: statLayout.height,
              maxLines: statLayout.maxLines,
            },
          ));
        });
      }

      const selectionTarget = this.add.rectangle(screen.x, screen.y, nodeLayout.width, nodeLayout.height, 0x000000, 0.001).setInteractive({ cursor: 'pointer' });
      bindPointerClaimedAction(selectionTarget, () => {
        this.selectedModelMainSlotId = slot.id;
        this.modelLibraryScroll = 0;
        this.render();
      }, () => { playUiSound(this, 'navigate'); });
      graph.add(selectionTarget);
      if (block !== undefined) {
        graph.add(this.add.text(left + nodeLayout.width - 20, top + 8, '×', { fontFamily: UI_THEME.typography.fontFamily, fontSize: '15px', color: '#ffffff', fontStyle: 'bold' }).setOrigin(0.5, 0));
        const removeTarget = this.add.rectangle(left + nodeLayout.width - 18, top + 17, 26, 26, 0x000000, 0.001).setInteractive({ cursor: 'pointer' });
        bindPointerClaimedAction(removeTarget, () => {
          this.runtime.dispatch({ type: 'model/remove-block', slotId: slot.id });
        }, () => { playUiSound(this, 'warning'); });
        graph.add(removeTarget);
      }
    });

    const portGraphics = this.add.graphics();
    view.model.editing.ports.forEach((port) => {
      const screen = requireModelGraphProjectionReference(
        portScreenById.get(port.id),
        `port screen '${port.id}'`,
      );
      const dragNode = this.modelConnectionDrag === null
        ? undefined
        : requireModelGraphProjectionReference(
            view.model.editing.subBlocks.find((candidate) => candidate.nodeId === this.modelConnectionDrag?.nodeId),
            `drag source sub-block '${this.modelConnectionDrag.nodeId}'`,
          );
      const compatible = dragNode !== undefined && port.compatibleBlockIds.includes(dragNode.blockId);
      portGraphics.fillStyle(port.connectedNodeId === null ? 0x101722 : 0x9a7eea, 1).fillCircle(screen.x, screen.y, MODEL_GRAPH_PORT_RADIUS);
      portGraphics.lineStyle(compatible ? MODEL_GRAPH_PORT_COMPATIBLE_STROKE_WIDTH : 2, compatible ? 0xf4c768 : 0xd4e2ef, compatible ? 1 : 0.88).strokeCircle(
        screen.x,
        screen.y,
        compatible ? MODEL_GRAPH_PORT_COMPATIBLE_RADIUS : MODEL_GRAPH_PORT_RADIUS,
      );
    });
    graph.add(portGraphics);

    view.model.editing.subBlocks.forEach((node) => {
      const block = requireModelGraphProjectionReference(
        view.model.availableBlocks.find((candidate) => candidate.id === node.blockId),
        `sub-block definition '${node.blockId}' for node '${node.nodeId}'`,
      );
      const screen = requireModelGraphProjectionReference(
        subBlockScreenByNodeId.get(node.nodeId),
        `sub-block screen '${node.nodeId}'`,
      );
      const nodeRoot = this.add.container(screen.x, screen.y);
      const contentLayout = createModelGraphSubBlockContentLayout();
      const nodeLeft = -MODEL_GRAPH_SUB_BLOCK_SIZE.width / 2;
      const nodeTop = -MODEL_GRAPH_SUB_BLOCK_SIZE.height / 2;
      const shape = this.add.graphics();
      const accent = getModelBlockGraphVisualPresentation(block).accentColor;
      shape.fillStyle(0x000000, 0.4).fillRoundedRect(-MODEL_GRAPH_SUB_BLOCK_SIZE.width / 2 + 4, -MODEL_GRAPH_SUB_BLOCK_SIZE.height / 2 + 6, MODEL_GRAPH_SUB_BLOCK_SIZE.width, MODEL_GRAPH_SUB_BLOCK_SIZE.height, 14);
      shape.fillStyle(0x121a24, 1).fillRoundedRect(-MODEL_GRAPH_SUB_BLOCK_SIZE.width / 2, -MODEL_GRAPH_SUB_BLOCK_SIZE.height / 2, MODEL_GRAPH_SUB_BLOCK_SIZE.width, MODEL_GRAPH_SUB_BLOCK_SIZE.height, 14);
      shape.fillStyle(accent, 0.94).fillRoundedRect(-MODEL_GRAPH_SUB_BLOCK_SIZE.width / 2, -MODEL_GRAPH_SUB_BLOCK_SIZE.height / 2, MODEL_GRAPH_SUB_BLOCK_SIZE.width, 25, { tl: 14, tr: 14, bl: 0, br: 0 });
      shape.lineStyle(1.5, accent, 0.95).strokeRoundedRect(-MODEL_GRAPH_SUB_BLOCK_SIZE.width / 2, -MODEL_GRAPH_SUB_BLOCK_SIZE.height / 2, MODEL_GRAPH_SUB_BLOCK_SIZE.width, MODEL_GRAPH_SUB_BLOCK_SIZE.height, 14);
      nodeRoot.add(shape);
      nodeRoot.add(this.add.text(nodeLeft + contentLayout.title.x, nodeTop + contentLayout.title.y, block.label, {
        fontFamily: UI_THEME.typography.fontFamily,
        fontSize: `${contentLayout.title.fontSize}px`,
        color: '#ffffff',
        fontStyle: 'bold',
        fixedWidth: contentLayout.title.width,
        fixedHeight: contentLayout.title.height,
        maxLines: contentLayout.title.maxLines,
      }));
      createModelGraphMainNodeStatLines(block.stats).forEach((line, index) => {
        const statLayout = contentLayout.stats[index];
        if (statLayout === undefined) return;
        nodeRoot.add(this.add.text(nodeLeft + statLayout.x, nodeTop + statLayout.y, line, {
          fontFamily: UI_THEME.typography.fontFamily,
          fontSize: `${statLayout.fontSize}px`,
          color: '#a8b8c9',
          fixedWidth: statLayout.width,
          fixedHeight: statLayout.height,
          maxLines: statLayout.maxLines,
        }));
      });
      const dragTarget = this.add.rectangle(0, 0, MODEL_GRAPH_SUB_BLOCK_SIZE.width, MODEL_GRAPH_SUB_BLOCK_SIZE.height, 0x000000, 0.001).setInteractive({ cursor: 'move' });
      this.input.setDraggable(dragTarget);
      let dragOffset = { x: 0, y: 0 };
      dragTarget.on('dragstart', (pointer: Phaser.Input.Pointer) => {
        graph.bringToTop(nodeRoot);
        const logicalPointer = getLogicalPointerPosition(pointer, this.cameras.main);
        dragOffset = { x: nodeRoot.x - (logicalPointer.x - rootOffsetX), y: nodeRoot.y - logicalPointer.y };
      });
      dragTarget.on('drag', (pointer: Phaser.Input.Pointer) => {
        const logicalPointer = getLogicalPointerPosition(pointer, this.cameras.main);
        const position = clampModelGraphSubBlockDragPosition(
          {
            x: logicalPointer.x - rootOffsetX + dragOffset.x,
            y: logicalPointer.y + dragOffset.y,
          },
          layout.canvas,
        );
        nodeRoot.setPosition(position.x, position.y);
        subBlockScreenByNodeId.set(node.nodeId, { x: nodeRoot.x, y: nodeRoot.y });
        redrawConnections();
      });
      dragTarget.on('dragend', () => {
        this.runtime.dispatch({
          type: 'model/move-sub-block',
          nodeId: node.nodeId,
          position: getModelGraphSubBlockWorldPosition(nodeRoot, this.modelPan, layout.canvas),
        });
      });
      nodeRoot.add(dragTarget);
      nodeRoot.add(this.add.text(MODEL_GRAPH_SUB_BLOCK_SIZE.width / 2 - 17, -MODEL_GRAPH_SUB_BLOCK_SIZE.height / 2 + 5, '×', { fontFamily: UI_THEME.typography.fontFamily, fontSize: '13px', color: '#ffffff', fontStyle: 'bold' }).setOrigin(0.5, 0));
      const removeTarget = this.add.rectangle(MODEL_GRAPH_SUB_BLOCK_SIZE.width / 2 - 15, -MODEL_GRAPH_SUB_BLOCK_SIZE.height / 2 + 14, 24, 24, 0x000000, 0.001).setInteractive({ cursor: 'pointer' });
      bindPointerClaimedAction(removeTarget, () => {
        this.runtime.dispatch({ type: 'model/remove-sub-block', nodeId: node.nodeId });
      }, () => { playUiSound(this, 'warning'); });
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

    const canvasHint = getModelGraphCanvasHint(layout.canvas.width, layout.canvas.height);
    if (canvasHint !== null) {
      graph.add(this.add.text(layout.canvas.x + 14, getModelGraphCanvasHintTop(layout.canvas), canvasHint, {
        fontFamily: UI_THEME.typography.fontFamily,
        fontSize: '9px',
        color: '#718197',
        wordWrap: { width: layout.canvas.width - 28 },
      }));
    }
    const canvasBorder = this.add.graphics();
    canvasBorder.lineStyle(1, 0x263347, 1).strokeRoundedRect(
      layout.canvas.x + 0.5,
      layout.canvas.y + 0.5,
      layout.canvas.width - 1,
      layout.canvas.height - 1,
      MODEL_GRAPH_CANVAS_RADIUS,
    );
    root.add(canvasBorder);
    this.renderModelBlockLibrary(root, view, layout.library, layout.canvas, layout.mainNodes);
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
    const statusLayout = createModelStatusBarLayout(statusBar, metrics.length);
    metrics.forEach(([stat, label, value, delta], index) => {
      const metric = statusLayout.metrics[index]!;
      this.modelWorkspaceMetric(
        root,
        metric.centerX,
        statusBar.y + statusBar.height / 2,
        stat,
        label,
        value,
        delta,
        Math.max(36, metric.width - 8),
        view.model.apply.hasChanges,
        statusBar,
      );
    });
    const applyButton = statusLayout.applyButton;
    this.registerTutorialTarget('model:apply', root, {
      x: applyButton.left,
      y: applyButton.centerY - applyButton.height / 2,
      width: applyButton.width,
      height: applyButton.height,
    });
    root.add(new WorkspaceActionButton(this, applyButton.centerX, applyButton.centerY, {
      label: GAME_TEXT.workspace.applyToService,
      width: applyButton.width,
      height: applyButton.height,
      enabled: view.model.apply.canApply,
      soundCue: 'model-service-checkout',
      onClick: () => {
        this.clearActionAlert();
        this.runtime.dispatch({ type: 'model/apply' });
      },
    }));
    if (!view.model.apply.canApply && view.model.apply.disabledReason !== null) {
      const disabledReason = view.model.apply.disabledReason;
      const disabledTarget = this.add.rectangle(
        applyButton.centerX,
        applyButton.centerY,
        applyButton.width,
        applyButton.height,
        0x000000,
        0.001,
      ).setInteractive({ cursor: 'not-allowed' });
      disabledTarget.on('pointerup', () => {
        playUiSound(this, 'warning');
        this.showModelApplyDisabledAlert(
          disabledReason,
          root.x + applyButton.centerX,
          statusBar.y,
        );
      });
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
      fontFamily: UI_THEME.typography.fontFamily,
      fontSize: '9px',
      color: UI_THEME.text.muted,
    }));
    const valueText = this.add.text(left, centerY + 2, String(value), {
      fontFamily: UI_THEME.typography.fontFamily,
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
      fontFamily: UI_THEME.typography.fontFamily,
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
    const style = MODEL_STAT_TOOLTIP_STYLE;
    const tooltip = this.add.container(0, 0).setDepth(50);
    const surface = this.add.graphics();
    surface.fillStyle(style.shadow.color, style.shadow.alpha).fillRoundedRect(
      layout.x + style.shadow.offsetX,
      layout.y + style.shadow.offsetY,
      layout.width,
      layout.height,
      style.cornerRadius,
    );
    surface.fillStyle(style.surface.fillColor, style.surface.fillAlpha).fillRoundedRect(
      layout.x,
      layout.y,
      layout.width,
      layout.height,
      style.cornerRadius,
    );
    surface.lineStyle(1, style.surface.borderColor, 1).strokeRoundedRect(
      layout.x,
      layout.y,
      layout.width,
      layout.height,
      style.cornerRadius,
    );
    tooltip.add(surface);
    tooltip.add(this.add.text(layout.x + style.horizontalPadding, layout.y + style.title.top, presentation.title, {
      fontFamily: UI_THEME.typography.fontFamily,
      fontSize: `${style.title.fontSize}px`,
      color: style.title.color,
      fontStyle: 'bold',
    }));
    tooltip.add(this.add.text(layout.x + layout.width - style.horizontalPadding, layout.y + style.direction.top, presentation.direction, {
      fontFamily: UI_THEME.typography.fontFamily,
      fontSize: `${style.direction.fontSize}px`,
      color: style.direction.color,
      fontStyle: 'bold',
    }).setOrigin(1, 0));
    tooltip.add(this.add.text(layout.x + style.horizontalPadding, layout.y + style.description.top, presentation.description, {
      fontFamily: UI_THEME.typography.fontFamily,
      fontSize: `${style.description.fontSize}px`,
      color: style.description.color,
      lineSpacing: style.description.lineSpacing,
      wordWrap: { width: layout.width - style.horizontalPadding * 2, useAdvancedWrap: true },
    }));
    this.applyRootTextQuality(tooltip);
    root.add(tooltip);
    return tooltip;
  }

  private renderModelBlockLibrary(
    root: Phaser.GameObjects.Container,
    view: OfficeGameDisplayModel,
    library: ModelGraphRectangle,
    canvas: ModelGraphRectangle,
    mainNodes: readonly ModelGraphMainNodeLayout[],
  ): void {
    const rootOffsetX = root.x;
    const surface = this.add.graphics();
    surface.fillStyle(0x101722, 0.98).fillRoundedRect(library.x, library.y, library.width, library.height, 14);
    surface.lineStyle(1, 0x2b3a50, 1).strokeRoundedRect(library.x, library.y, library.width, library.height, 14);
    root.add(surface);
    const selectedSlot = this.selectedModelMainSlotId === null
      ? undefined
      : requireModelGraphProjectionReference(
          view.model.editing.slots.find((slot) => slot.id === this.selectedModelMainSlotId),
          `selected main slot '${this.selectedModelMainSlotId}'`,
        );
    const blocks = selectedSlot === undefined
      ? filterSubBlocksForLibrary(view.model.availableBlocks)
      : filterMainBlocksForSlot(view.model.availableBlocks, selectedSlot.id);
    this.modelLibraryScroll = getModelGraphLibraryScrollAfterWheel(
      this.modelLibraryScroll,
      0,
      library,
      blocks.length,
    );
    root.add(this.add.text(library.x + 14, library.y + 13, selectedSlot === undefined ? MODEL_GRAPH_LIBRARY_TITLE : GAME_TEXT.workspace.selectedModelSlot(selectedSlot.label), { fontFamily: UI_THEME.typography.fontFamily, fontSize: '13px', color: '#f4f8fb', fontStyle: 'bold' }));
    if (selectedSlot !== undefined) {
      root.add(this.add.text(library.x + library.width - 17, library.y + 12, '×', { fontFamily: UI_THEME.typography.fontFamily, fontSize: '15px', color: '#c9d6e2', fontStyle: 'bold' }).setOrigin(0.5, 0));
      const closeTarget = this.add.rectangle(library.x + library.width - 17, library.y + 21, 28, 28, 0x000000, 0.001).setInteractive({ cursor: 'pointer' });
      closeTarget.on('pointerup', () => {
        playUiSound(this, 'navigate');
        this.selectedModelMainSlotId = null;
        this.modelLibraryScroll = 0;
        this.render();
      });
      root.add(closeTarget);
    }
    if (blocks.length === 0) return;
    const libraryClip = getModelGraphLibraryClip(library, rootOffsetX);
    const libraryCards = this.add.container(0, 0);
    root.add(libraryCards);
    this.clipContainerToViewport(libraryCards, libraryClip, 0, true);
    blocks.forEach((block, index) => {
      const cardWidth = MODEL_GRAPH_LIBRARY_CARD_WIDTH;
      const cardHeight = MODEL_GRAPH_LIBRARY_CARD_HEIGHT;
      const contentLayout = createModelGraphLibraryCardContentLayout();
      const cardCenter = getModelGraphLibraryCardCenter(library, index, this.modelLibraryScroll);
      const hitArea = getModelGraphLibraryCardHitArea(cardCenter, cardWidth, libraryClip, rootOffsetX);
      if (hitArea === null) return;
      const card = this.add.container(cardCenter.x, cardCenter.y);
      const cardShape = this.add.graphics();
      const accent = getModelBlockGraphVisualPresentation(block).accentColor;
      cardShape.fillStyle(0x182230, 1).fillRoundedRect(-cardWidth / 2, -cardHeight / 2, cardWidth, cardHeight, 10);
      cardShape.lineStyle(1, accent, 0.82).strokeRoundedRect(-cardWidth / 2, -cardHeight / 2, cardWidth, cardHeight, 10);
      cardShape.fillStyle(accent, 0.9).fillRoundedRect(-cardWidth / 2, -cardHeight / 2, 5, cardHeight, { tl: 10, tr: 0, bl: 10, br: 0 });
      card.add(cardShape);
      card.add(this.add.text(-cardWidth / 2 + contentLayout.title.x, -cardHeight / 2 + contentLayout.title.y, block.label, {
        fontFamily: UI_THEME.typography.fontFamily,
        fontSize: `${contentLayout.title.fontSize}px`,
        color: '#edf5fb',
        fontStyle: 'bold',
        fixedWidth: contentLayout.title.width,
        fixedHeight: contentLayout.title.height,
        maxLines: contentLayout.title.maxLines,
      }));
      createModelGraphMainNodeStatLines(block.stats).forEach((line, statIndex) => {
        const statLayout = contentLayout.stats[statIndex];
        if (statLayout === undefined) return;
        card.add(this.add.text(-cardWidth / 2 + statLayout.x, -cardHeight / 2 + statLayout.y, line, {
          fontFamily: UI_THEME.typography.fontFamily,
          fontSize: `${statLayout.fontSize}px`,
          color: '#91a2b7',
          fixedWidth: statLayout.width,
          fixedHeight: statLayout.height,
          maxLines: statLayout.maxLines,
        }));
      });
      const target = this.add.rectangle(hitArea.x, hitArea.y, hitArea.width, hitArea.height, 0x000000, 0.001).setInteractive({ cursor: 'grab' });
      this.registerTutorialTarget(`model:block:${block.id}`, root, {
        x: cardCenter.x - cardWidth / 2,
        y: cardCenter.y - cardHeight / 2,
        width: cardWidth,
        height: cardHeight,
      });
      card.add(target);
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
        if (block.kind === 'main') {
          const selectedSlotId = selectedSlot?.id ?? null;
          if (selectedSlotId !== null && isModelGraphMainBlockDropOnSelectedSlot(
            logicalPointer,
            selectedSlotId,
            mainNodes,
            this.modelPan,
            absoluteCanvas,
          )) {
            this.runtime.dispatch({ type: 'model/place-block', blockId: block.id, slotId: selectedSlotId });
          }
        } else {
          if (isPointInsideModelGraphRectangle(logicalPointer, absoluteCanvas)) {
            const existingIds = new Set(view.model.editing.subBlocks.map((node) => node.nodeId));
            let nodeId = `model-sub-${this.nextGeneratedId++}`;
            while (existingIds.has(nodeId)) nodeId = `model-sub-${this.nextGeneratedId++}`;
            this.runtime.dispatch({
              type: 'model/add-sub-block',
              nodeId,
              blockId: block.id,
              position: getModelGraphSubBlockWorldPosition(logicalPointer, this.modelPan, absoluteCanvas),
            });
          }
        }
        this.render(true);
      });
      libraryCards.add(card);
    });
    const scrollIndicator = getModelGraphLibraryScrollIndicator(
      library,
      blocks.length,
      this.modelLibraryScroll,
    );
    if (scrollIndicator !== null) {
      const scrollBar = this.add.graphics();
      scrollBar.fillStyle(UI_THEME.color.surface300, 0.42).fillRoundedRect(
        scrollIndicator.track.x,
        scrollIndicator.track.y,
        scrollIndicator.track.width,
        scrollIndicator.track.height,
        scrollIndicator.track.height / 2,
      );
      scrollBar.fillStyle(UI_THEME.color.accentCyan, 0.95).fillRoundedRect(
        scrollIndicator.thumb.x,
        scrollIndicator.thumb.y,
        scrollIndicator.thumb.width,
        scrollIndicator.thumb.height,
        scrollIndicator.thumb.height / 2,
      );
      root.add(scrollBar);
      const scrollTrackTarget = this.add.rectangle(
        scrollIndicator.track.x + scrollIndicator.track.width / 2,
        scrollIndicator.track.y + scrollIndicator.track.height / 2,
        scrollIndicator.track.width,
        MODEL_GRAPH_LIBRARY_SCROLLBAR_HIT_HEIGHT,
        0x000000,
        0.001,
      ).setInteractive({ cursor: 'pointer' });
      bindPointerClaimedAction(scrollTrackTarget, (pointer: Phaser.Input.Pointer) => {
        const logicalPointer = getLogicalPointerPosition(pointer, this.cameras.main);
        const nextScroll = getModelGraphLibraryScrollAfterTrackPress(
          this.modelLibraryScroll,
          logicalPointer.x - rootOffsetX,
          scrollIndicator,
          library,
          blocks.length,
        );
        if (nextScroll === this.modelLibraryScroll) return;
        this.modelLibraryScroll = nextScroll;
        this.render();
      });
      root.add(scrollTrackTarget);
    }
  }

  private campaign(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel, y: number, workspaceWidth: number): void {
    const workspaceLayout = createCampaignWorkspaceLayout(workspaceWidth, view.campaign.templates.length);
    const grid = getSystemWorkspaceContentGrid(workspaceWidth, workspaceLayout.columnCount);
    const active = requireActiveCampaignTemplate(view.campaign.active, view.campaign.templates);
    this.registerTutorialTarget('campaign:active', root, { x: 56, y, width: grid.contentWidth, height: 62 });
    if (this.workspaceItemIntersectsViewport(y, workspaceLayout.activeCardHeight)) {
      const summaryLayout = getCampaignActiveSummaryLayout(56, grid.contentWidth);
      this.workspaceCard(root, 56, y, grid.contentWidth, workspaceLayout.activeCardHeight, active === undefined ? 'normal' : 'selected');
      this.workspaceText(root, summaryLayout.summary.left, y + 12, GAME_TEXT.workspace.activePromotion, 10, UI_THEME.text.muted, summaryLayout.summary.width, 18);
      this.workspaceText(root, summaryLayout.summary.left, y + 33, active === undefined ? GAME_TEXT.workspace.noPromotionInProgress : active.label, 13, UI_THEME.text.strong, summaryLayout.summary.width, 22, true);
      this.workspaceText(root, summaryLayout.bonus.left, y + 22, GAME_TEXT.workspace.currentInflowBonus(view.campaign.bonus), 12, UI_THEME.text.primary, summaryLayout.bonus.width, 22, true);
      this.workspaceButton(root, summaryLayout.action.centerX, y + 31, GAME_TEXT.workspace.cancelPromotion, () => this.runtime.dispatch({ type: 'campaign/cancel' }), 'danger', summaryLayout.action.width, 32, active !== undefined);
    }
    const catalogTitleTop = y + workspaceLayout.catalogTitleTopOffset;
    const cardsTop = y + workspaceLayout.cardsTopOffset;
    this.workspaceText(root, 56, catalogTitleTop, GAME_TEXT.workspace.promotionCatalog, 14, UI_THEME.text.strong, grid.contentWidth, 24, true);
    this.registerTutorialTarget('campaign:catalog', root, {
      x: 56,
      y: catalogTitleTop,
      width: grid.contentWidth,
      height: workspaceLayout.contentHeight - workspaceLayout.catalogTitleTopOffset,
    });
    view.campaign.templates.forEach((campaign, index) => {
      const column = grid.columns[index % workspaceLayout.columnCount]!;
      const left = column.left;
      const top = cardsTop + Math.floor(index / workspaceLayout.columnCount) * workspaceLayout.rowPitch;
      if (!this.workspaceItemIntersectsViewport(top, 90)) return;
      this.workspaceCard(root, left, top, column.width, 90, campaign.id === active?.id ? 'selected' : 'normal');
      const detailsWidth = Math.max(120, column.width - 148);
      this.workspaceText(root, left + 16, top + 12, campaign.label, 12, UI_THEME.text.strong, detailsWidth, 20, true);
      this.workspaceText(root, left + 16, top + 38, GAME_TEXT.workspace.promotionDetails(
        campaign.durationGameHours / GAME_HOURS_PER_DAY,
        campaign.promotionBonus,
        campaign.dailyCost.toLocaleString('en-US', { maximumFractionDigits: 2 }),
      ), 10, UI_THEME.text.muted, detailsWidth, 38);
      this.workspaceButton(root, left + column.width - 58, top + 45, campaign.id === active?.id ? GAME_TEXT.workspace.inProgress : GAME_TEXT.workspace.start, () => this.runtime.dispatch({ type: 'campaign/start', campaignId: campaign.id }), campaign.id === active?.id ? 'ghost' : 'primary', 96, 30, active === undefined);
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
    const furnitureSaleItemId = view.pendingConfirmation?.type === 'facility/sell-placed-item'
      ? view.pendingConfirmation.itemId
      : null;
    const isFurnitureSaleCommand = furnitureSaleItemId !== null
      && view.facilities.some((facility) => facility.placedItems.some(
        (item) => item.itemId === furnitureSaleItemId
          && (item.kind === 'furniture' || item.kind === 'server-rack'),
      ));
    const isFurnitureSaleConfirmation = isFurnitureSaleCommand
      && view.pendingConfirmation?.type === 'facility/sell-placed-item'
      && view.pendingConfirmation.saleConfirmationAccepted !== true;
    const confirmationChrome = createActionConfirmationChromePresentation({
      kind: isFurnitureSaleConfirmation ? 'furniture-sale' : 'default',
      actionTitle: researchConfirmation?.researchLabel,
    });
    const width = researchConfirmation === null ? 520 : 600;
    const researchRewardRowCount = researchConfirmation === null || researchConfirmation.hideRewardsInUi === true
      ? 0
      : Math.max(1, researchConfirmation.rewardPresentations.length);
    const height = researchConfirmation === null
      ? 280
      : getResearchConfirmationPanelHeight(researchRewardRowCount);
    const centerX = GAME_WIDTH / 2;
    const centerY = GAME_HEIGHT / 2;
    root.add(this.add.rectangle(centerX, centerY, GAME_WIDTH, GAME_HEIGHT, UI_THEME.color.chrome950, 0.32).setInteractive());
    root.add(new OverlaySurface(this, centerX, centerY, width, height, 'workspace'));
    const confirmationLayout = createActionConfirmationLayout(centerX, centerY, width, height);
    const iconTile = this.add.graphics();
    iconTile.fillStyle(confirmationChrome.iconTone === 'danger' ? UI_THEME.color.danger : UI_THEME.color.primary600, 1)
      .fillRoundedRect(centerX - width / 2 + 24, centerY - height / 2 + 22, 48, 48, 12);
    root.add(iconTile);
    root.add(createUiIcon(this, confirmationChrome.icon, centerX - width / 2 + 48, centerY - height / 2 + 46, 24, 0xffffff));
    root.add(this.add.text(centerX - width / 2 + 86, centerY - height / 2 + 22, confirmationChrome.title, {
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '18px', color: UI_THEME.text.strong, fontStyle: 'bold',
    }));
    const dividerY = confirmationLayout.divider.y;
    const divider = this.add.graphics();
    divider.lineStyle(1, UI_THEME.color.surface300, 1).lineBetween(confirmationLayout.divider.startX, dividerY, confirmationLayout.divider.endX, dividerY);
    root.add(divider);
    if (researchConfirmation === null) {
      root.add(this.add.text(centerX - width / 2 + 28, dividerY + 18, view.confirmationDetails.join('\n'), {
        fontFamily: UI_THEME.typography.fontFamily, fontSize: '11px', color: UI_THEME.text.body, lineSpacing: 5, wordWrap: { width: width - 56 },
      }));
    } else {
      const contentLeft = centerX - width / 2 + 28;
      const contentWidth = width - 56;
      const metricGap = 8;
      const metricWidth = (contentWidth - metricGap * 2) / 3;
      const metrics = [
        { label: GAME_TEXT.research.cost, value: `${researchConfirmation.cost.toLocaleString()} C` },
        { label: GAME_TEXT.research.requirement, value: `${researchConfirmation.requiredResearchPoints.toLocaleString()} RP` },
        { label: GAME_TEXT.research.completionTime, value: GAME_TEXT.research.estimatedShort(researchConfirmation.estimatedGameHours) },
      ] as const;
      metrics.forEach((metric, index) => {
        const x = contentLeft + index * (metricWidth + metricGap);
        const card = this.add.graphics();
        card.fillStyle(UI_THEME.color.surface200, 1).fillRoundedRect(x, dividerY + 14, metricWidth, 52, 9);
        card.lineStyle(1, UI_THEME.color.surface300, 1).strokeRoundedRect(x, dividerY + 14, metricWidth, 52, 9);
        root.add(card);
        root.add(this.add.text(x + 12, dividerY + 22, metric.label, {
          fontFamily: UI_THEME.typography.fontFamily, fontSize: '10px', color: UI_THEME.text.primary, fontStyle: 'bold',
        }));
        root.add(this.add.text(x + 12, dividerY + 39, metric.value, {
          fontFamily: UI_THEME.typography.fontFamily, fontSize: '13px', color: UI_THEME.text.strong, fontStyle: 'bold',
        }));
      });
      if (researchConfirmation.hideRewardsInUi !== true) {
        const effectsTop = dividerY + 80;
        root.add(this.add.text(contentLeft, effectsTop, GAME_TEXT.research.effect, {
          fontFamily: UI_THEME.typography.fontFamily, fontSize: '12px', color: UI_THEME.text.strong, fontStyle: 'bold',
        }));
        if (researchConfirmation.rewardPresentations.length === 0) {
          root.add(this.add.text(contentLeft + 2, effectsTop + 23, GAME_TEXT.research.noReward, {
            fontFamily: UI_THEME.typography.fontFamily,
            fontSize: `${RESEARCH_EFFECT_FONT_SIZE}px`,
            color: UI_THEME.text.muted,
          }));
        } else {
          let rewardTop = effectsTop + 23;
          for (const reward of researchConfirmation.rewardPresentations) {
            rewardTop += this.renderResearchEffectRow(root, reward, contentLeft, rewardTop, contentWidth) + 5;
          }
        }
      }
    }
    this.registerTutorialTarget('confirmation:confirm', root, {
      x: centerX - 212,
      y: centerY + height / 2 - 54,
      width: 200,
      height: 40,
    });
    root.add(new WorkspaceActionButton(this, centerX - 112, centerY + height / 2 - 34, {
      label: confirmationChrome.confirmLabel,
      width: 200,
      height: 40,
      tone: confirmationChrome.confirmTone,
      onClick: () => {
        const result = this.runtime.confirmPending();
        if (isFurnitureSaleCommand && result?.accepted === true) playUiSound(this, 'furniture-delete');
      },
    }));
    root.add(new WorkspaceActionButton(this, centerX + 112, centerY + height / 2 - 34, {
      label: GAME_TEXT.common.cancel, width: 200, height: 40, tone: 'ghost', onClick: () => { this.runtime.cancelPending(); },
    }));
  }

  private renderCustomerSocialFeed(root: Phaser.GameObjects.Container): void {
    const view = this.runtime.getDisplayModel();
    const posts = createCustomerSocialFeedHistory({
      customerReviews: view.customerSocialReviews,
      publicDemandEvents: view.demandEvents.history,
    });
    const reconciledReadKeys = getReconciledCustomerSocialFeedReadKeys(
      posts,
      this.readCustomerSocialPostKeys,
      this.customerSocialFeedState === 'open',
    );
    this.readCustomerSocialPostKeys.clear();
    reconciledReadKeys.forEach((key) => this.readCustomerSocialPostKeys.add(key));
    const presentation = createCustomerSocialFeedPresentation(
      GAME_WIDTH,
      GAME_HEIGHT,
      posts,
      this.customerSocialFeedScrollOffset,
    );
    if (this.customerSocialFeedState === 'open') {
      const thumbnails = this.registry.get(CHARACTER_THUMBNAIL_PACKAGE_REGISTRY_KEY) as CharacterThumbnailPackage | undefined;
      if (thumbnails === undefined) throw new Error('Character thumbnail runtime package was not registered.');
      root.add(new CustomerSocialFeedPanel(this, presentation, {
        resolveThumbnailTexture: (appearanceProfileId) => {
          const thumbnail = resolveCharacterThumbnail(thumbnails, appearanceProfileId);
          return { key: thumbnail.textureKey, frame: thumbnail.frameName };
        },
        onScrollOffsetChange: (offset) => {
          this.customerSocialFeedScrollOffset = offset;
        },
        onPointerRelease: (pointer) => this.queueRuntimeHudBoundaryPointerRelease(pointer),
      }));
    }
    root.add(new CustomerSocialFeedLauncher(this, presentation.launcher, {
      open: this.customerSocialFeedState === 'open',
      hasUnread: this.customerSocialFeedState === 'closed'
        && hasUnreadCustomerSocialFeedPosts(posts, this.readCustomerSocialPostKeys),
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
    if (this.workspaceMotion.activeMode !== null) return;
    if (this.modelBlockUnlockPresentation !== null) return;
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
      .setScale(CUSTOMER_SOCIAL_ACTIVITY_ANIMATION.entry.startScale)
      .setAlpha(presentation.startAlpha);
    this.customerSocialActivityEffects.add(effect);
    this.applyRootTextQuality(effect);
    this.children.bringToTop(effect);
    this.tweens.add({
      targets: effect,
      scaleX: 1,
      scaleY: 1,
      duration: CUSTOMER_SOCIAL_ACTIVITY_ANIMATION.entry.durationMs,
      ease: CUSTOMER_SOCIAL_ACTIVITY_ANIMATION.entry.ease,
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
    const panelHeight = 626;
    root.add(new OverlaySurface(this, centerX, panelTop + panelHeight / 2, panelWidth, panelHeight, 'workspace'));
    root.add(this.add.text(34, 58, GAME_TEXT.workspace.cheat.title, {
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '17px', color: UI_THEME.text.strong, fontStyle: 'bold',
    }));
    root.add(this.add.text(34, 90, GAME_TEXT.workspace.cheat.currentCash(view.cash.toLocaleString()), {
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '12px', color: UI_THEME.text.body,
    }));
    root.add(this.add.text(34, 118, GAME_TEXT.workspace.cheat.addCash, {
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '12px', color: UI_THEME.text.primary, fontStyle: 'bold',
    }));
    DEVELOPER_CHEAT_CASH_PRESETS.forEach((preset) => {
      this.button(
        root,
        preset.x,
        151,
        preset.label,
        () => this.runtime.dispatch({ type: 'cheat/add-cash', amount: preset.amount }),
        'accent',
        preset.width,
        30,
      );
    });

    root.add(this.add.text(34, 184, GAME_TEXT.workspace.cheat.currentTimeSpeed(view.speed), {
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '12px', color: UI_THEME.text.primary, fontStyle: 'bold',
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
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '12px', color: UI_THEME.text.primary, fontStyle: 'bold',
    }));
    this.button(root, centerX, 283, GAME_TEXT.workspace.cheat.completeResearch, () => this.runtime.dispatch({ type: 'cheat/complete-active-research' }), 'accent', 276, 30, view.research.progress !== null);
    this.button(root, centerX, 321, GAME_TEXT.workspace.cheat.unlockAllResearch, () => this.runtime.dispatch({ type: 'cheat/unlock-all-research' }), 'accent', 276, 30);
    this.button(root, centerX, 359, GAME_TEXT.workspace.cheat.activateEnding, () => this.runtime.dispatch({ type: 'cheat/activate-ending' }), 'danger', 276, 30);
    this.button(root, centerX, 397, GAME_TEXT.workspace.cheat.triggerBankruptcy, () => {
      this.cheatPanelOpen = false;
      this.runtime.dispatch({ type: 'cheat/trigger-bankruptcy' });
    }, 'danger', 276, 30);

    root.add(this.add.text(34, 434, GAME_TEXT.workspace.cheat.data, {
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '12px', color: UI_THEME.text.danger, fontStyle: 'bold',
    }));
    const resetLabel = this.developerFullResetState === 'failed'
      ? DEVELOPER_FULL_RESET_COPY.retry
      : DEVELOPER_FULL_RESET_COPY.action;
    this.button(root, centerX, 468, resetLabel, () => {
      this.developerFullResetState = getNextDeveloperFullResetState(this.developerFullResetState, 'request');
      this.render();
    }, 'danger', 276, 32, this.developerFullResetState !== 'resetting');
    if (this.developerFullResetState === 'failed') {
      root.add(this.add.text(centerX, 503, DEVELOPER_FULL_RESET_COPY.failed, {
        fontFamily: UI_THEME.typography.fontFamily, fontSize: '10px', color: UI_THEME.text.danger, align: 'center',
      }).setOrigin(0.5));
    }
    this.button(root, centerX, 620, GAME_TEXT.common.close, () => {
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
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '22px', color: UI_THEME.text.strong, fontStyle: 'bold', align: 'center',
    }).setOrigin(0.5));
    root.add(this.add.text(centerX, centerY + 4, resetting ? DEVELOPER_FULL_RESET_COPY.resetting : DEVELOPER_FULL_RESET_COPY.warning, {
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '14px', color: UI_THEME.text.danger, align: 'center',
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
    if (this.modelBlockUnlockPresentation !== null) {
      this.clearModelBlockUnlockPopup();
      event.stopPropagation();
      return;
    }
    const display = this.runtime.getDisplayModel();
    if (display.status === 'bankruptcy-pending' || display.status === 'bankrupt') return;
    if (this.workspaceOpen && (
      (this.tab === 'campaign' && display.promotionTutorial.status === 'active')
      || isFinanceTabTutorialActive(this.tab, display.financeTabTutorials)
    )) return;
    const tutorial = display.tutorial;
    if (tutorial.status === 'active' && !isTutorialPassiveWaitStep(tutorial.step)) return;
    if (this.researcherSeatPopupItemId !== null && display.pendingConfirmation === null && this.pauseMenu === 'closed') {
      this.researcherSeatPopupItemId = null;
      this.researcherSeatPopupFailure = null;
      this.render();
      return;
    }
    if (this.serverRackPopupItemId !== null && display.pendingConfirmation === null && this.pauseMenu === 'closed') {
      this.closeServerRackPopup(true);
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
        this.requestWorkspaceClose();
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

    const centerX = GAME_WIDTH / 2;
    const centerY = GAME_HEIGHT / 2;
    const layout = getPauseMenuLayout(centerX, centerY);
    root.add(new OverlaySurface(
      this,
      layout.menu.centerX,
      layout.menu.centerY,
      layout.menu.width,
      layout.menu.height,
      'workspace',
    ));
    root.add(createUiIcon(
      this,
      'pause',
      layout.headerIcon.centerX,
      layout.headerIcon.centerY,
      layout.headerIcon.size,
      UI_THEME.color.primary600,
    ));
    root.add(this.add.text(layout.headerTitle.centerX, layout.headerTitle.centerY, PAUSE_MENU_HEADER.title, {
      fontFamily: UI_THEME.typography.fontFamily,
      fontSize: `${PAUSE_MENU_LAYOUT.header.titleFontSize}px`,
      color: UI_THEME.text.strong,
      fontStyle: 'bold',
      align: 'center',
    }).setOrigin(0.5));

    const info = this.add.graphics();
    info.fillStyle(UI_THEME.color.surface200, 1).fillRoundedRect(
      layout.guide.left,
      layout.guide.top,
      layout.guide.width,
      layout.guide.height,
      PAUSE_MENU_LAYOUT.guide.cornerRadius,
    );
    info.lineStyle(1, UI_THEME.color.surface300, 1).strokeRoundedRect(
      layout.guide.left,
      layout.guide.top,
      layout.guide.width,
      layout.guide.height,
      PAUSE_MENU_LAYOUT.guide.cornerRadius,
    );
    info.lineStyle(1, UI_THEME.color.surface300, 1).lineBetween(
      layout.divider.x,
      layout.divider.top,
      layout.divider.x,
      layout.divider.bottom,
    );
    for (const group of layout.groups) {
      for (const row of group.rows) {
        info.fillStyle(UI_THEME.color.primarySoft, 1).fillRoundedRect(
          row.badge.left,
          row.badge.top,
          row.badge.width,
          row.badge.height,
          PAUSE_MENU_LAYOUT.guide.row.badgeCornerRadius,
        );
        info.lineStyle(1, UI_THEME.color.primary600, 0.35).strokeRoundedRect(
          row.badge.left,
          row.badge.top,
          row.badge.width,
          row.badge.height,
          PAUSE_MENU_LAYOUT.guide.row.badgeCornerRadius,
        );
      }
    }
    root.add(info);
    root.add(this.add.text(layout.guideTitle.centerX, layout.guideTitle.centerY, GAME_TEXT.workspace.pause.controls, {
      fontFamily: UI_THEME.typography.fontFamily,
      fontSize: `${PAUSE_MENU_LAYOUT.guide.titleFontSize}px`,
      color: UI_THEME.text.primary,
      fontStyle: 'bold',
      align: 'center',
    }).setOrigin(0.5));
    for (const group of layout.groups) {
      root.add(this.add.text(group.titleX, group.titleY, group.group.label, {
        fontFamily: UI_THEME.typography.fontFamily,
        fontSize: `${PAUSE_MENU_LAYOUT.guide.groupTitleFontSize}px`,
        color: UI_THEME.text.strong,
        fontStyle: 'bold',
      }).setOrigin(0, 0.5));
      for (const row of group.rows) {
        root.add(this.add.text(row.badge.centerX, row.badge.centerY, row.item.input, {
          fontFamily: UI_THEME.typography.fontFamily,
          fontSize: `${PAUSE_MENU_LAYOUT.guide.row.badgeFontSize}px`,
          color: UI_THEME.text.primary,
          fontStyle: 'bold',
          align: 'center',
        }).setOrigin(0.5));
        root.add(this.add.text(row.actionX, row.centerY, row.item.action, {
          fontFamily: UI_THEME.typography.fontFamily,
          fontSize: `${PAUSE_MENU_LAYOUT.guide.row.actionFontSize}px`,
          color: UI_THEME.text.body,
          lineSpacing: PAUSE_MENU_LAYOUT.guide.row.actionLineSpacing,
          wordWrap: { width: row.actionWidth },
        }).setOrigin(0, 0.5));
      }
    }

    root.add(new WorkspaceActionButton(this, layout.buttons[0].centerX, layout.buttons[0].centerY, {
      label: GAME_TEXT.workspace.pause.continueGame, width: PAUSE_MENU_LAYOUT.button.width, height: PAUSE_MENU_LAYOUT.button.height, onClick: () => this.closePauseMenu(),
    }));
    root.add(new WorkspaceActionButton(this, layout.buttons[1].centerX, layout.buttons[1].centerY, {
      label: GAME_TEXT.workspace.pause.leaveForMainMenu, width: PAUSE_MENU_LAYOUT.button.width, height: PAUSE_MENU_LAYOUT.button.height, tone: 'danger',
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
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '22px', color: UI_THEME.text.strong, fontStyle: 'bold', align: 'center',
    }).setOrigin(0.5));
    root.add(this.add.text(centerX, centerY + 2, MAIN_MENU_EXIT_CONFIRMATION.warning, {
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '14px', color: UI_THEME.text.danger, align: 'center', wordWrap: { width: width - 72 },
    }).setOrigin(0.5));
    root.add(new WorkspaceActionButton(this, centerX - 112, centerY + 91, {
      label: GAME_TEXT.workspace.pause.confirmLeaveForMainMenu, width: 200, height: 42, tone: 'danger', onClick: () => this.leaveForMainMenu(),
    }));
    root.add(new WorkspaceActionButton(this, centerX + 112, centerY + 91, {
      label: GAME_TEXT.common.cancel, width: 200, height: 42, tone: 'ghost', onClick: () => { this.pauseMenu = 'open'; this.render(); },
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
    return getWorkspaceLayoutForMenu(
      getOverlayChromeLayout(GAME_WIDTH, GAME_HEIGHT),
      menu,
    );
  }

  private selectFacility(id: string): void {
    if (id === this.activeFacilityId) return;
    this.facilityTransition?.start(id);
  }
  private selectPurchasePlacement(definitionId: string, itemId: string): void {
    const view = this.runtime.getDisplayModel();
    const itemKind = view.purchasableItems
      .find((item) => item.definitionId === definitionId)?.kind;
    const tutorialResearchSeatPlacement = view.tutorial.status === 'active'
      && (view.tutorial.step === 'start-research-seat-placement'
        || view.tutorial.step === 'place-research-seat')
      && definitionId === view.tutorialDefinition.researchSeatDefinitionId;
    if (tutorialResearchSeatPlacement) this.tutorialResearchSeatItemId = itemId;
    this.furniturePlacementWorkspaceRestore = createFurniturePlacementWorkspaceRestore({
      workspaceOpen: this.workspaceOpen,
      tab: this.tab,
      managementScroll: this.managementScroll,
      itemKind,
      mode: 'purchase',
      itemId,
      restoreOnCompletion: !tutorialResearchSeatPlacement,
    });
    this.requestWorkspaceClose(() => {
      this.scene.get(SCENE_KEYS.office).events.emit('placement-select', { mode: 'purchase', definitionId, itemId });
    });
  }
  private workspaceMetric(root: Phaser.GameObjects.Container, centerX: number, centerY: number, label: string, value: string, width: number): void {
    root.add(this.add.text(centerX - width / 2, centerY - 14, label, { fontFamily: UI_THEME.typography.fontFamily, fontSize: '9px', color: UI_THEME.text.muted }));
    root.add(this.add.text(centerX - width / 2, centerY + 2, value, { fontFamily: UI_THEME.typography.fontFamily, fontSize: '12px', color: UI_THEME.text.strong, fontStyle: 'bold' }));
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
    const facilityTheme = preview.facilityTheme;
    if (facilityTheme === undefined) {
      tile.fillStyle(UI_THEME.color.chrome900, 0.085)
        .fillRoundedRect(bounds.x, bounds.y, bounds.width, bounds.height, 9);
    } else {
      const gradientLayer = this.add.container(
        bounds.x + bounds.width / 2,
        bounds.y + bounds.height / 2,
      ).setSize(bounds.width, bounds.height);
      const gradient = this.add.graphics();
      gradient.fillGradientStyle(
        facilityTheme.gradient.topLeft,
        facilityTheme.gradient.topRight,
        facilityTheme.gradient.bottomLeft,
        facilityTheme.gradient.bottomRight,
        1,
        1,
        1,
        1,
      ).fillRect(-bounds.width / 2, -bounds.height / 2, bounds.width, bounds.height);
      gradientLayer.add(gradient);
      const maskShape = this.add.graphics()
        .fillStyle(0xffffff, 1)
        .fillRoundedRect(0, 0, bounds.width, bounds.height, 9);
      this.children.remove(maskShape);
      gradientLayer.enableFilters();
      const mask = gradientLayer.filters!.internal.addMask(maskShape, false, undefined, 'local');
      mask.autoUpdate = false;
      gradientLayer.once('destroy', () => maskShape.destroy());
      root.add(gradientLayer);
    }
    tile.lineStyle(1, UI_THEME.color.primary600, 0.2).strokeRoundedRect(bounds.x, bounds.y, bounds.width, bounds.height, 9);
    if (facilityTheme !== undefined) {
      tile.fillStyle(FACILITY_CARD_PREVIEW_THEME_STYLE.iconBackdropColor, FACILITY_CARD_PREVIEW_THEME_STYLE.iconBackdropAlpha)
        .fillCircle(facilityTheme.icon.centerX, facilityTheme.icon.centerY, facilityTheme.icon.backdropRadius);
      tile.lineStyle(1, 0xffffff, FACILITY_CARD_PREVIEW_THEME_STYLE.iconBackdropBorderAlpha)
        .strokeCircle(facilityTheme.icon.centerX, facilityTheme.icon.centerY, facilityTheme.icon.backdropRadius);
    }
    root.add(tile);
    root.add(preview.layers.map((layer) => this.add.image(preview.x, preview.y, layer.textureKey, layer.frame).setOrigin(0.5, 0.5).setScale(preview.scale).setAlpha(0.96)));
    if (facilityTheme !== undefined) {
      root.add(createUiIcon(
        this,
        facilityTheme.icon.id,
        facilityTheme.icon.centerX,
        facilityTheme.icon.centerY,
        facilityTheme.icon.size,
        0xffffff,
      ));
    }
  }
  private workspaceText(root: Phaser.GameObjects.Container, x: number, y: number, value: string, size: number, color: string, width: number, height: number, bold = false): void {
    if (!this.workspaceItemIntersectsViewport(y, height)) return;
    root.add(this.add.text(x, y, value, { fontFamily: UI_THEME.typography.fontFamily, fontSize: `${size}px`, color, fontStyle: bold ? 'bold' : 'normal', lineSpacing: 3, wordWrap: { width } }));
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
    return kind === 'furniture'
      ? GAME_TEXT.workspace.itemKinds.furniture
      : kind === 'server-rack'
        ? GAME_TEXT.workspace.itemKinds.serverRack
        : kind === 'server'
          ? GAME_TEXT.workspace.itemKinds.server
          : GAME_TEXT.workspace.itemKinds.fallback;
  }
  private uiAssetPreviewPackages(): UiAssetPreviewPackages {
    return {
      facilityTiles: (this.registry.get(FACILITY_TILE_ATLAS_PACKAGE_REGISTRY_KEY) as FacilityTileAtlasPackage | undefined) ?? null,
      visualProduction: (this.registry.get(VISUAL_PRODUCTION_PACKAGE_REGISTRY_KEY) as VisualProductionPackage | undefined) ?? null,
      researchSeat: (this.registry.get(RESEARCH_SEAT_RUNTIME_PACKAGE_KEY) as ParsedBridgeBayRuntimePackage | undefined) ?? null,
      standalone: (this.registry.get(STANDALONE_RUNTIME_PACKAGE_REGISTRY_KEY) as ParsedStandaloneRuntimePackages | undefined) ?? null,
      personalPcDesk: (this.registry.get(PERSONAL_PC_DESK_PACKAGE_REGISTRY_KEY) as PersonalPcDeskPackage | undefined) ?? null,
      itemAtlas: (this.registry.get(RUNTIME_ITEM_ATLAS_PACKAGE_REGISTRY_KEY) as RuntimeItemAtlasPackage | undefined) ?? null,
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
  private button(
    root: Phaser.GameObjects.Container,
    x: number,
    y: number,
    label: string,
    onClick: () => void,
    tone: 'normal' | 'accent' | 'danger',
    width = 100,
    height = 28,
    enabled = true,
    interactive = true,
  ): void {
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
      interactive,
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
  private clipContainerToViewport(
    container: Phaser.GameObjects.Container,
    viewport: ViewportRectangle,
    radius = 0,
    followWorkspaceMotion = false,
  ): void {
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
    if (followWorkspaceMotion) {
      this.workspaceMotionFollowers.push({
        base: { x: maskShape.x, y: maskShape.y },
        setPosition: (x, y) => { maskShape.setPosition(x, y); },
        invalidate: () => { mask.needsUpdate = true; },
      });
    }
  }
  private managementContentHeight(view: OfficeGameDisplayModel): number {
    const workspaceWidth = this.getActiveWorkspaceLayout().workspace.width;
    switch (this.tab) {
      case 'facility': return createFacilityWorkspaceLayout({
        facilityTemplateCount: view.facilityTemplates.length,
        purchasableItemCount: view.purchasableItems.length,
        columnCount: getResponsiveWorkspaceColumnCount(
          workspaceWidth,
          3,
          FACILITY_WORKSPACE_MIN_COLUMN_WIDTH,
        ),
      }).contentHeight;
      case 'model': return this.getActiveWorkspaceLayout().viewport.height;
      case 'campaign': return createCampaignWorkspaceLayout(workspaceWidth, view.campaign.templates.length).contentHeight;
      case 'loans': return getLoanWorkspaceContentHeight(view.economy.loanTemplates.length);
      case 'overview': return getOverviewWorkspaceContentHeight(view.financeHistory.length);
      default: return 328;
    }
  }
}

function createFixedCostWarningSnapshot(view: OfficeGameDisplayModel): FixedCostWarningSnapshot {
  return {
    paymentDate: view.economy.nextScheduledPayment.date,
    daysUntilDue: view.economy.nextScheduledPayment.daysUntilDue,
    cash: view.cash,
    scheduledPaymentTotal: view.economy.nextScheduledPayment.amount.total,
  };
}

function requireActiveCampaignTemplate<T extends { readonly id: string }>(
  active: { readonly campaignId: string } | null,
  templates: readonly T[],
): T | undefined {
  if (active === null) return undefined;
  const template = templates.find((candidate) => candidate.id === active.campaignId);
  if (template === undefined) {
    throw new Error(`Active campaign references unknown template '${active.campaignId}'.`);
  }
  return template;
}

function requireModelGraphProjectionReference<T>(
  value: T | null | undefined,
  referenceLabel: string,
): T {
  if (value === undefined || value === null) {
    throw new Error(`Model graph projection is missing ${referenceLabel}.`);
  }
  return value;
}

function requireServerRackProjectionReference<T>(
  value: T | null | undefined,
  referenceLabel: string,
): T {
  if (value === undefined || value === null) {
    throw new Error(`Server rack projection is missing ${referenceLabel}.`);
  }
  return value;
}

function formatCustomerDemandAxisValue(value: number): string {
  return value.toLocaleString('en-US', { maximumFractionDigits: value >= 100 ? 0 : 1 });
}

function toCssColor(color: number): string {
  return `#${color.toString(16).padStart(6, '0')}`;
}
