import Phaser from 'phaser';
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
import { Button } from '../ui/Button';
import { DockButton } from '../ui/DockButton';
import { createDeveloperCheatButtonLayout } from '../ui/DeveloperCheatPresentation';
import {
  createStatusBarPresentation,
  createStatusBarInputFromDisplayModel,
  CUSTOMER_STATUS_DETAILS_BOUNDS,
  getOverlayChromeLayout,
  getManagementTabForOfficeSelection,
  getPrimaryMenuForManagementTab,
  getWorkspaceTransition,
  PRIMARY_MENU_ITEMS,
  STATUS_BAR_CUSTOMER_BASE_BOUNDS,
  STATUS_BAR_METRIC_ICON_X,
  WORKSPACE_BACKDROP_ALPHA,
  type ManagementTab,
} from '../ui/OverlayUiPresentation';
import {
  createCalendarOverlayPresentation,
  toggleCalendarOverlay,
  type CalendarEventKind,
} from '../ui/CalendarOverlayPresentation';
import { createCashDeltaPresentation, type CashDeltaTone } from '../ui/CashDeltaPresentation';
import {
  createResearchWorkforceMetricPresentation,
  createResearchWorkforceMetricState,
  getResearchWorkforceMetricPointerTargets,
  updateResearchWorkforceMetricState,
  type ResearchWorkforceMetricState,
  type ResearchWorkforceMetricWorkspace,
} from '../ui/ResearchWorkforceMetricPresentation';
import {
  createCustomerStatusInteractionState,
  createCustomerStatusPresentation,
  getCustomerStatusPointerTargets,
  isCustomerStatusDetailsVisible,
  updateCustomerStatusInteractionState,
  type CustomerStatusInteractionState,
} from '../ui/CustomerStatusPresentation';
import { OverlaySurface } from '../ui/OverlaySurface';
import { Panel } from '../ui/Panel';
import { createFinanceHistoryPresentation, type FinanceHistoryPresentation } from '../ui/FinanceHistoryPresentation';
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
  createModelBlockCardStatLines,
  getFacilityTemplateAction,
  getSystemWorkspaceMeta,
  getWorkforceRerollAction,
} from '../ui/SystemWorkspacePresentation';
import { createFacilityWorkspaceLayout, createServerWorkspaceLayout } from '../ui/SystemWorkspaceLayout';
import { createUiIcon } from '../ui/UiIcon';
import {
  createTimeControlLayout,
  shouldHandleTimeToggleShortcut,
  TIME_CONTROL_Y,
  TIME_SPEED_BUTTON_HEIGHT,
  TIME_SPEED_BUTTON_WIDTH,
  TIME_STOP_BUTTON_HEIGHT,
  TIME_STOP_BUTTON_ICON,
  TIME_STOP_BUTTON_WIDTH,
} from '../ui/TimeControlPresentation';
import { UI_THEME } from '../ui/UiTheme';
import { WorkspaceActionButton } from '../ui/WorkspaceActionButton';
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
  MANAGEMENT_CONTENT_START_Y,
  MANAGEMENT_SCROLL_STEP,
  MANAGEMENT_VIEWPORT_BOTTOM,
  MANAGEMENT_VIEWPORT_TOP,
  getManagementScrollIndicator,
  getManagementScrollLimit,
  isManagementControlFullyVisible,
} from './ManagementLayout';
import { captureManagementWheel, captureWheelInBounds } from './SceneInputPolicy';
import {
  MONITOR_META_PACKAGE_REGISTRY_KEY,
  type MonitorMetaPackage,
} from '../game/assets/MonitorMetaPackage';
import {
  ENDING_PRESENTATION_TIMING,
  createEndingMonitorAssetPlan,
  createEndingSequencePresentation,
  shouldCompleteEndingAt,
  shouldStartEndingPresentation,
  type EndingMonitorAssetFrame,
  type EndingSequencePresentation,
} from './EndingPresentation';
import { MAIN_MENU_TITLE_FADE_IN_DURATION_MS } from './MainMenuPresentation';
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
import type { OfficeScene } from './OfficeScene';
import { PointerSafeRenderGate } from './PointerSafeRenderGate';
import { SceneListenerLifecycle } from './SceneListenerLifecycle';
import { disposeUiSceneTransitionTween } from './UISceneLifecycle';
import { getResearchEffectRowOffsets, RESEARCH_EFFECT_FONT_SIZE } from './ResearchPresentation';
import { createEquipmentManagementActions } from './EquipmentManagementPresentation';
import {
  createCharacterCardPreview,
  createEquipmentCardPreview,
  createFacilityCardPreview,
  createRackCardPreview,
  createServerCardPreview,
  type UiAssetPreview,
  type UiAssetPreviewPackages,
} from './UiAssetPreviewPresentation';
import { snapLogicalCoordinateToRenderPixel } from '../game/RuntimeRenderQuality';
import {
  applyTextRenderQuality,
  configureSceneLogicalViewport,
  getLogicalPointerPosition,
  getSceneRenderQuality,
} from './SceneRenderQuality';
import { configureLogicalViewportLayer } from './LogicalViewportLayer';
import { getCalendarOverlayLayout } from './CalendarOverlayLayout';

export const SIMULATION_PULSE_MILLISECONDS = 250;

const DATE_CONTROL_BOUNDS = { x: 10, y: 10, width: 168, height: 60 } as const;
const RESEARCH_WORKFORCE_BASE_BOUNDS = { x: 904, y: 10, width: 132, height: 60 } as const;
const RESEARCHER_POPOVER_BOUNDS = { x: 896, y: 76, width: 158, height: 62 } as const;
const CALENDAR_OVERLAY_LAYOUT = { x: 10, y: 78, width: 330, height: 300 } as const;

const CALENDAR_EVENT_COLOR: Readonly<Record<CalendarEventKind, number>> = {
  'monthly-upkeep': UI_THEME.color.warning,
  'loan-interest': UI_THEME.color.primary600,
  'loan-maturity': UI_THEME.color.danger,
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

export class UIScene extends Phaser.Scene {
  private runtime!: OfficeGameRuntime;
  private root?: Phaser.GameObjects.Container;
  private activeFacilityId: string | null = null;
  private tab: ManagementTab = 'overview';
  private workspaceOpen = false;
  private calendarOpen = false;
  private researchWorkforceMetricState: ResearchWorkforceMetricState = createResearchWorkforceMetricState();
  private customerStatusInteractionState: CustomerStatusInteractionState = createCustomerStatusInteractionState();
  private selectedResearchId: string | null = null;
  private researchPan: ResearchCanvasPan = { x: 0, y: 0 };
  private researchZoom: number = RESEARCH_CANVAS_ZOOM.default;
  private researchPanInitialized = false;
  private researchCanvasLayoutSize = { width: 0, height: 0 };
  private researchCanvasContentSize = { width: 0, height: 0 };
  private researchCanvasDrag: ResearchCanvasDrag | null = null;
  private selectedObjectLabel = '선택한 대상 없음';
  private selectedItem: { readonly facilityId: string; readonly itemId: string; readonly label: string } | null = null;
  private selectedResearcherId: string | null = null;
  private nextGeneratedId = 1;
  private managementScroll = 0;
  private managementContent?: Phaser.GameObjects.Container;
  private cheatPanelOpen = false;
  private pauseMenu: PauseMenuState = 'closed';
  private resumeOnPauseMenuClose = false;
  private unsubscribe?: () => void;
  private lastRenderedStatus: OfficeGameDisplayModel['status'] | null = null;
  private readonly renderGate = new PointerSafeRenderGate();
  private simulationPulseTimer?: Phaser.Time.TimerEvent;
  private endingStaticTimer?: Phaser.Time.TimerEvent;
  private endingUiExitRoot?: Phaser.GameObjects.Container;
  private readonly endingStaticSequences: MonitorStaticSequence[] = [];
  private readonly endingTimers: Phaser.Time.TimerEvent[] = [];
  private endingActive = false;
  private endingPreparationActive = false;
  private endingCompletionDispatched = false;
  private endingFadeOutActive = false;
  private readonly endingFlowRuns = new EndingFlowRunIdentity();
  private endingFlowRunToken: EndingFlowRunToken = 0;
  private readonly officeSelectionListenerLifecycle = new SceneListenerLifecycle();
  private entryFadeInDurationMs = 0;

  constructor() { super(SCENE_KEYS.ui); }

  init(data: InGameEntryTransitionData = {}): void {
    this.root = undefined;
    this.lastRenderedStatus = null;
    this.pauseMenu = 'closed';
    this.calendarOpen = false;
    this.researchWorkforceMetricState = createResearchWorkforceMetricState();
    this.customerStatusInteractionState = createCustomerStatusInteractionState();
    this.researchPan = { x: 0, y: 0 };
    this.researchZoom = RESEARCH_CANVAS_ZOOM.default;
    this.researchPanInitialized = false;
    this.researchCanvasLayoutSize = { width: 0, height: 0 };
    this.researchCanvasContentSize = { width: 0, height: 0 };
    this.researchCanvasDrag = null;
    this.resumeOnPauseMenuClose = false;
    this.simulationPulseTimer = undefined;
    this.endingStaticTimer = undefined;
    this.endingUiExitRoot = undefined;
    this.endingStaticSequences.length = 0;
    this.endingTimers.length = 0;
    this.endingActive = false;
    this.endingPreparationActive = false;
    this.endingCompletionDispatched = false;
    this.endingFadeOutActive = false;
    this.endingFlowRunToken = this.endingFlowRuns.beginRun();
    this.entryFadeInDurationMs = data.entryFadeInDurationMs ?? 0;
  }

  create(): void {
    this.runtime = this.registry.get(OFFICE_GAME_RUNTIME_KEY) as OfficeGameRuntime;
    configureSceneLogicalViewport(this);
    const entryFadeActive = this.entryFadeInDurationMs > 0;
    this.input.enabled = !entryFadeActive;
    this.cameras.main.setAlpha(entryFadeActive ? 0 : 1);
    const office = this.scene.get(SCENE_KEYS.office);
    this.officeSelectionListenerLifecycle.bind(
      () => office.events.on('office-selection', this.handleOfficeSelection),
      () => office.events.off('office-selection', this.handleOfficeSelection),
    );
    this.unsubscribe = this.runtime.subscribe(() => this.render());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.dispose());
    this.input.keyboard?.on('keydown-ESC', this.handleEscape, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.input.keyboard?.off('keydown-ESC', this.handleEscape, this));
    this.input.keyboard?.addCapture('SPACE');
    this.input.keyboard?.on('keydown-SPACE', this.handleTimeToggle, this);
    this.input.on('pointerup', () => {
      if (this.renderGate.release()) this.render();
    });
    this.input.on('pointermove', this.handleResearchCanvasPointerMove, this);
    this.input.on('pointermove', this.handleResearchWorkforcePointerMove, this);
    this.input.on('pointermove', this.handleCustomerStatusPointerMove, this);
    this.input.on('pointerup', this.handleResearchCanvasPointerUp, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.off('pointermove', this.handleResearchCanvasPointerMove, this);
      this.input.off('pointermove', this.handleResearchWorkforcePointerMove, this);
      this.input.off('pointermove', this.handleCustomerStatusPointerMove, this);
      this.input.off('pointerup', this.handleResearchCanvasPointerUp, this);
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
      if (!captureManagementWheel(this.input, logicalPointer)) return;
      const view = this.runtime.getDisplayModel();
      this.managementScroll = Phaser.Math.Clamp(this.managementScroll + Math.sign(dy) * MANAGEMENT_SCROLL_STEP, 0, getManagementScrollLimit(this.managementContentHeight(view)));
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
  }

  private render(force = false): void {
    const view = this.runtime.getDisplayModel();
    const shouldStartEnding = shouldStartEndingPresentation(this.lastRenderedStatus, view.status);
    if (view.status === 'ending') {
      this.lastRenderedStatus = view.status;
      if (shouldStartEnding && !this.endingActive && !this.endingPreparationActive) this.prepareEndingPresentation();
      return;
    }
    if (this.endingActive) return;
    if (!force && !this.renderGate.request(this.input.activePointer.primaryDown)) return;
    this.lastRenderedStatus = view.status;
    this.root?.destroy(true);
    const root = configureLogicalViewportLayer(this.add.container(0, 0));
    this.root = root;
    if (view.status === 'completed') return;
    if (view.status === 'bankrupt') {
      this.renderTerminalState(root);
      this.applyRootTextQuality(root);
      return;
    }
    if (!view.facilities.some((facility) => facility.id === this.activeFacilityId)) this.activeFacilityId = view.facilities[0]?.id ?? null;
    if (this.workspaceOpen) {
      if (this.tab === 'research') this.renderResearchWorkspace(root, view);
      else this.renderSystemWorkspace(root, view);
    }
    this.renderTopBar(root, view);
    this.renderTimeControls(root, view);
    this.renderBottomDock(root);
    if (view.developmentCheatsEnabled && !this.workspaceOpen) this.renderCheatMenu(root, view);
    if (view.pendingConfirmation !== null) this.renderConfirmation(root, view);
    if (this.pauseMenu !== 'closed') this.renderPauseMenu(root);
    this.applyRootTextQuality(root);
  }

  private beginEndingPresentation(): void {
    this.endingActive = true;
    this.input.enabled = false;
    this.simulationPulseTimer?.remove(false);
    this.simulationPulseTimer = undefined;
    const office = this.scene.get(SCENE_KEYS.office) as OfficeScene;
    const presentation = createEndingSequencePresentation(
      GAME_WIDTH,
      GAME_HEIGHT,
      office.getEndingTargetSources(),
    );
    const uiExitRoot = this.root;
    this.endingUiExitRoot = uiExitRoot;
    const root = configureLogicalViewportLayer(this.add.container(0, 0));
    this.root = root;
    office.playEndingTargetSequence(presentation);
    this.renderEndingMonitor(root, presentation);
    if (uiExitRoot !== undefined) {
      this.tweens.add({
        targets: uiExitRoot,
        alpha: 0,
        duration: presentation.timeline.uiExit.durationMs,
        ease: 'Sine.easeIn',
        onComplete: () => {
          if (uiExitRoot.active) uiExitRoot.destroy(true);
          if (this.endingUiExitRoot === uiExitRoot) this.endingUiExitRoot = undefined;
        },
      });
    }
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
        this.endingFlowRuns.runIfCurrent(runToken, () => this.playEndingFadeOut(runToken));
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
    root.add(this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 38, '세이브 저장에 실패했습니다', {
      fontFamily: 'system-ui, sans-serif', fontSize: '28px', color: '#ffbdc6', fontStyle: 'bold', align: 'center',
    }).setOrigin(0.5));
    root.add(this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 4, '진행 상태를 보호하기 위해 타이틀로 이동하지 않았습니다.', {
      fontFamily: 'system-ui, sans-serif', fontSize: '14px', color: '#b7cae0', align: 'center',
    }).setOrigin(0.5));
    root.add(new Button(this, GAME_WIDTH / 2, GAME_HEIGHT / 2 + 66, {
      label: '저장 다시 시도',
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
          this.endingFlowRuns.runIfCurrent(runToken, () => this.playEndingFadeOut(runToken));
        }).catch(() => {
          this.endingFlowRuns.runIfCurrent(runToken, () => this.renderEndingPersistenceFailure('completed', runToken));
        });
      },
    }));
    this.applyRootTextQuality(root);
  }

  private playEndingFadeOut(runToken: EndingFlowRunToken): void {
    if (!this.endingFlowRuns.isCurrent(runToken) || this.endingFadeOutActive) return;
    this.endingFadeOutActive = true;
    this.input.enabled = false;
    const fade = configureLogicalViewportLayer(
      this.add.rectangle(
        GAME_WIDTH / 2,
        GAME_HEIGHT / 2,
        GAME_WIDTH,
        GAME_HEIGHT,
        0x000000,
        1,
      ).setAlpha(0),
    );
    this.root?.add(fade);
    this.tweens.add({
      targets: fade,
      alpha: 1,
      duration: ENDING_PRESENTATION_TIMING.endingFadeOutDurationMs,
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
      entryFadeInDurationMs: MAIN_MENU_TITLE_FADE_IN_DURATION_MS,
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
    this.tab = getManagementTabForOfficeSelection(this.tab, {
      ...(selection.researcherId === undefined ? {} : { researcherId: selection.researcherId }),
      ...(item === undefined ? {} : { item: { kind: item.kind, workforceEffectType: item.workforceEffect?.type } }),
    });
    this.workspaceOpen = true;
    this.managementScroll = 0;
    this.render();
  };

  private dispose(): void {
    disposeUiSceneTransitionTween(this.endingUiExitRoot, (target) => this.tweens.killTweensOf(target));
    this.endingFlowRuns.invalidate(this.endingFlowRunToken);
    this.officeSelectionListenerLifecycle.dispose();
    this.unsubscribe?.();
    this.unsubscribe = undefined;
    this.simulationPulseTimer?.remove(false);
    this.simulationPulseTimer = undefined;
    this.stopEndingStatic();
    for (const timer of this.endingTimers) timer.remove(false);
    this.endingTimers.length = 0;
    this.root = undefined;
    this.endingUiExitRoot = undefined;
    this.endingActive = false;
    this.endingPreparationActive = false;
    this.endingCompletionDispatched = false;
    this.endingFadeOutActive = false;
    this.input.enabled = true;
    this.input.keyboard?.off('keydown-SPACE', this.handleTimeToggle, this);
    this.input.keyboard?.removeCapture('SPACE');
  }

  private handleTimeToggle(event: KeyboardEvent): void {
    if (this.pauseMenu === 'closed' && shouldHandleTimeToggleShortcut(event)) this.runtime.dispatch({ type: 'time/toggle-pause' });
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
      this.render();
    });
    root.add(dateControl);

    const modelX = STATUS_BAR_METRIC_ICON_X.model;
    root.add(createUiIcon(this, 'connected-nodes', modelX, 40, 19, UI_THEME.color.textMuted));
    root.add(this.add.text(modelX + 18, 15, status.model.label, {
      fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: UI_THEME.text.muted,
    }));
    root.add(this.add.text(modelX + 18, 30, status.model.primaryLine, {
      fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: UI_THEME.text.strong, fontStyle: 'bold',
    }));
    root.add(this.add.text(modelX + 18, 45, status.model.secondaryLine, {
      fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: UI_THEME.text.body,
    }));

    this.renderCustomerStatus(root, statusInput, view.dateTime);

    const cashDelta = createCashDeltaPresentation(view.financeHistory, view.dateTime);
    status.metrics.forEach((metric) => {
      const x = STATUS_BAR_METRIC_ICON_X[metric.id];
      root.add(createUiIcon(this, metric.id, x, 40, 19, UI_THEME.color.textMuted));
      root.add(this.add.text(x + 18, metric.id === 'cash' ? 16 : 23, metric.label, { fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: UI_THEME.text.muted }));
      root.add(this.add.text(x + 18, metric.id === 'cash' ? 29 : 38, metric.value, { fontFamily: 'system-ui, sans-serif', fontSize: '14px', color: UI_THEME.text.strong, fontStyle: 'bold' }));
      if (metric.id === 'cash') {
        root.add(this.add.text(x + 18, 48, cashDelta.text, {
          fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: CASH_DELTA_COLOR[cashDelta.tone], fontStyle: 'bold',
        }));
      }
    });

    this.renderResearchWorkforceMetric(root, statusInput);

    if (this.calendarOpen) this.renderCalendarOverlay(root, view);
  }

  private renderTimeControls(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel): void {
    const layout = createTimeControlLayout(GAME_WIDTH);
    root.add(new OverlaySurface(this, layout.surface.x, layout.surface.y, layout.surface.width, layout.surface.height));
    this.button(root, layout.stopButtonX, TIME_CONTROL_Y, TIME_STOP_BUTTON_ICON, () => this.runtime.dispatch({ type: 'time/pause' }), view.speed === 0 ? 'accent' : 'normal', TIME_STOP_BUTTON_WIDTH, TIME_STOP_BUTTON_HEIGHT);
    ([1, 2, 3] as const).forEach((speed, index) => this.button(root, layout.speedButtonXs[index], TIME_CONTROL_Y, `${speed}×`, () => this.runtime.dispatch({ type: 'time/set-speed', speed }), view.speed === speed ? 'accent' : 'normal', TIME_SPEED_BUTTON_WIDTH, TIME_SPEED_BUTTON_HEIGHT));
  }

  private renderCustomerStatus(
    root: Phaser.GameObjects.Container,
    input: ReturnType<typeof createStatusBarInputFromDisplayModel>,
    currentDate: OfficeGameDisplayModel['dateTime'],
  ): void {
    const presentation = createCustomerStatusPresentation({
      display: input.customers,
      history: input.customerHistory,
      currentDate,
      interaction: this.customerStatusInteractionState,
    });
    const x = STATUS_BAR_METRIC_ICON_X.customer;
    root.add(createUiIcon(this, 'staff-group', x, 40, 19, UI_THEME.color.textMuted));
    root.add(this.add.text(x + 18, 15, `${presentation.customer.label} · ${presentation.promotion.label} ${presentation.promotion.value}`, {
      fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: UI_THEME.text.muted,
    }));
    root.add(this.add.text(x + 18, 30, presentation.customer.value, {
      fontFamily: 'system-ui, sans-serif', fontSize: '12px', color: UI_THEME.text.strong, fontStyle: 'bold',
    }));
    root.add(this.add.text(x + 18, 46, presentation.customer.delta.text, {
      fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: CASH_DELTA_COLOR[presentation.customer.delta.tone], fontStyle: 'bold',
    }));
    const base = STATUS_BAR_CUSTOMER_BASE_BOUNDS;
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
    root.add(this.add.text(
      details.x + 102,
      details.y + 14,
      `${presentation.customer.value} · 오늘 ${presentation.customer.delta.text} · 홍보 ${presentation.promotion.value}`,
      { fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: UI_THEME.text.muted },
    ));

    const groups = [
      { id: 'promotion', title: '홍보 구성', x: details.x + 16 },
      { id: 'traffic', title: '요청 · 매출', x: details.x + 194 },
      { id: 'stability', title: '신뢰 · 과부하', x: details.x + 372 },
    ] as const;
    groups.forEach((group) => {
      root.add(this.add.text(group.x, details.y + 43, group.title, {
        fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: UI_THEME.text.primary, fontStyle: 'bold',
      }));
      presentation.details.rows.filter((row) => row.group === group.id).forEach((row, index) => {
        const y = details.y + 64 + index * 18;
        root.add(this.add.text(group.x, y, row.label, {
          fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: UI_THEME.text.muted,
        }));
        root.add(this.add.text(group.x + 164, y, row.value, {
          fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: UI_THEME.text.strong, fontStyle: 'bold', align: 'right',
        }).setOrigin(1, 0));
      });
    });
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

  private openTopBarWorkspace(workspace: ResearchWorkforceMetricWorkspace): void {
    this.calendarOpen = false;
    this.workspaceOpen = true;
    this.tab = workspace;
    this.managementScroll = 0;
    this.researchWorkforceMetricState = createResearchWorkforceMetricState();
    this.render();
  }

  private renderCalendarOverlay(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel): void {
    const overlay = CALENDAR_OVERLAY_LAYOUT;
    const calendar = createCalendarOverlayPresentation({
      currentDate: view.dateTime,
      economy: view.economy,
      loanProductsById: Object.fromEntries(view.economy.loanTemplates.map((product) => [product.id, { label: product.label }])),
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
      { kind: 'monthly-upkeep', label: '고정비' },
      { kind: 'loan-interest', label: '이자' },
      { kind: 'loan-maturity', label: '상환' },
    ] as const;
    legend.forEach((item, index) => {
      const x = layout.legendStartX + index * layout.legendItemGap;
      const y = layout.legendY;
      root.add(this.add.circle(x, y, 3, CALENDAR_EVENT_COLOR[item.kind], 1));
      root.add(this.add.text(x + 8, y, item.label, {
        fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: UI_THEME.text.body,
      }).setOrigin(0, 0.5));
    });
  }

  private renderBottomDock(root: Phaser.GameObjects.Container): void {
    const layout = getOverlayChromeLayout(GAME_WIDTH, GAME_HEIGHT).bottomDock;
    root.add(new OverlaySurface(this, layout.x + layout.width / 2, layout.y + layout.height / 2, layout.width, layout.height));
    const itemWidth = (layout.width - 16) / PRIMARY_MENU_ITEMS.length;
    const activeMenu = getPrimaryMenuForManagementTab(this.tab);
    PRIMARY_MENU_ITEMS.forEach((item, index) => {
      const x = layout.x + 8 + itemWidth * (index + 0.5);
      root.add(new DockButton(this, x, layout.y + layout.height / 2, itemWidth - 6, layout.height - 12, item, this.workspaceOpen && item.id === activeMenu, () => {
        const transition = getWorkspaceTransition(activeMenu, this.workspaceOpen, item.id);
        this.workspaceOpen = transition.open;
        this.tab = transition.tab;
        this.managementScroll = transition.managementScroll;
        this.render();
      }));
    });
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

  private getResearchTreeViewport() {
    const workspace = getOverlayChromeLayout(GAME_WIDTH, GAME_HEIGHT).workspace;
    const inspectorWidth = 310;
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
    const workspace = getOverlayChromeLayout(GAME_WIDTH, GAME_HEIGHT).workspace;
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

    const inspectorWidth = 310;
    const treeLeft = workspace.x;
    const treeTop = headerBottom;
    const treeWidth = workspace.width - inspectorWidth;
    const treeHeight = workspace.bottom - treeTop;
    const surfaces = this.add.graphics();
    surfaces.fillStyle(UI_THEME.color.surface200, 0.56).fillRect(treeLeft, treeTop, treeWidth, treeHeight);
    surfaces.fillStyle(UI_THEME.color.surface100, 0.92).fillRect(workspace.right - inspectorWidth, treeTop, inspectorWidth, treeHeight);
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
    root.add(treeGraphics);
    const renderQuality = getSceneRenderQuality(this);
    for (const node of layout.nodes) {
      const screenX = canvas.x + node.x * this.researchZoom - this.researchPan.x;
      const screenY = canvas.y + node.y * this.researchZoom - this.researchPan.y;
      const scaledWidth = node.width * this.researchZoom;
      const scaledHeight = node.height * this.researchZoom;
      const fullyVisible = screenX - scaledWidth / 2 >= canvas.x
        && screenX + scaledWidth / 2 <= canvas.x + canvas.width
        && screenY - scaledHeight / 2 >= canvas.y
        && screenY + scaledHeight / 2 <= canvas.y + canvas.height;
      if (!fullyVisible) continue;
      const button = new ResearchNodeButton(this, {
        ...node,
        x: snapLogicalCoordinateToRenderPixel(screenX, renderQuality),
        y: snapLogicalCoordinateToRenderPixel(screenY, renderQuality),
      }, node.id === selected.id, () => {
        this.selectedResearchId = node.id;
        this.render();
      }, this.researchCanvasDrag === null, renderQuality.textResolution).setScale(this.researchZoom);
      root.add(button);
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
      ['연구 비용', inspector.costLabel],
      ['연구 요구량', inspector.requirementLabel],
      ['완료 시간', inspector.estimatedTimeLabel],
    ] as const;
    for (const [label, value] of requirementRows) {
      root.add(this.add.text(left + 20, cursor, label, { fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: UI_THEME.text.muted }));
      root.add(this.add.text(left + width - 20, cursor, value, { fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: UI_THEME.text.strong, fontStyle: 'bold' }).setOrigin(1, 0));
      cursor += 19;
    }
    cursor += 5;
    root.add(this.add.text(left + 20, cursor, '선행 연구', { fontFamily: 'system-ui, sans-serif', fontSize: '11px', color: UI_THEME.text.strong, fontStyle: 'bold' }));
    cursor += 18;
    const prerequisites = inspector.prerequisites.length === 0 ? [{ id: '', label: '없음', completed: true }] : inspector.prerequisites;
    for (const item of prerequisites.slice(0, 3)) {
      root.add(this.add.text(left + 22, cursor, `${item.completed ? '✓' : '○'} ${item.label}`, { fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: item.completed ? UI_THEME.text.primary : UI_THEME.text.muted }));
      cursor += 16;
    }
    cursor += 5;
    root.add(this.add.text(left + 20, cursor, '연구 효과', { fontFamily: 'system-ui, sans-serif', fontSize: '11px', color: UI_THEME.text.strong, fontStyle: 'bold' }));
    cursor += 18;
    const rewards = inspector.rewards.length === 0 ? ['승리 조건 달성'] : inspector.rewards;
    const rewardTexts = rewards.slice(0, 3).map((reward) => this.add.text(left + 22, cursor, `• ${reward}`, {
      fontFamily: 'system-ui, sans-serif', fontSize: `${RESEARCH_EFFECT_FONT_SIZE}px`, color: UI_THEME.text.body, wordWrap: { width: width - 44 },
    }));
    const rewardOffsets = getResearchEffectRowOffsets(rewardTexts.map((text) => text.height));
    rewardTexts.forEach((text, index) => text.setY(cursor + rewardOffsets[index]));
    root.add(rewardTexts);
    if (view.research.progress?.researchId === selected.id) {
      const progressRatio = Phaser.Math.Clamp(view.research.progress.progress / view.research.progress.requiredResearchPoints, 0, 1);
      const progressY = top + height - 75;
      const progressBar = this.add.graphics();
      progressBar.fillStyle(UI_THEME.color.surface300, 1).fillRoundedRect(left + 20, progressY, width - 40, 7, 4);
      progressBar.fillStyle(UI_THEME.color.accentCyan, 1).fillRoundedRect(left + 20, progressY, (width - 40) * progressRatio, 7, 4);
      root.add(progressBar);
      root.add(this.add.text(left + 20, progressY - 17, `진행 ${Math.floor(progressRatio * 100)}%`, { fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: UI_THEME.text.primary, fontStyle: 'bold' }));
    }
    root.add(new WorkspaceActionButton(this, left + width / 2, top + height - 30, {
      label: inspector.actionLabel,
      width: width - 40,
      height: 40,
      enabled: inspector.canStart,
      onClick: () => this.runtime.dispatch({ type: 'research/start', researchId: selected.id }),
    }));
  }

  private renderSystemWorkspace(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel): void {
    const workspace = getOverlayChromeLayout(GAME_WIDTH, GAME_HEIGHT).workspace;
    const backdrop = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, UI_THEME.color.chrome950, WORKSPACE_BACKDROP_ALPHA).setInteractive();
    backdrop.on('pointerup', () => { this.workspaceOpen = false; this.render(); });
    root.add(backdrop);
    root.add(new OverlaySurface(this, workspace.x + workspace.width / 2, workspace.y + workspace.height / 2, workspace.width, workspace.height, 'workspace'));
    root.add(this.add.rectangle(workspace.x + workspace.width / 2, workspace.y + workspace.height / 2, workspace.width, workspace.height, 0x000000, 0.001).setInteractive());
    const menu = getPrimaryMenuForManagementTab(this.tab);
    if (menu === 'research') return;
    const meta = getSystemWorkspaceMeta(menu);
    const iconTile = this.add.graphics();
    iconTile.fillStyle(UI_THEME.color.primary600, 1).fillRoundedRect(workspace.x + 18, workspace.y + 13, 46, 46, 12);
    iconTile.lineStyle(1, UI_THEME.color.primary700, 1).strokeRoundedRect(workspace.x + 18, workspace.y + 13, 46, 46, 12);
    root.add(iconTile);
    root.add(createUiIcon(this, meta.icon, workspace.x + 41, workspace.y + 36, 24, 0xffffff));
    root.add(this.add.text(workspace.x + 78, workspace.y + 22, meta.title, { fontFamily: 'system-ui, sans-serif', fontSize: '21px', color: UI_THEME.text.strong, fontStyle: 'bold' }));
    root.add(new WorkspaceActionButton(this, workspace.right - 28, workspace.y + 32, { label: '×', width: 36, height: 36, tone: 'ghost', onClick: () => { this.workspaceOpen = false; this.render(); } }));
    const surfaces = this.add.graphics();
    surfaces.lineStyle(1, UI_THEME.color.surface300, 1).lineBetween(workspace.x, workspace.y + 64, workspace.right, workspace.y + 64);
    surfaces.fillStyle(UI_THEME.color.surface200, 0.62).fillRect(workspace.x, workspace.y + 64, workspace.width, workspace.height - 64);
    surfaces.fillStyle(UI_THEME.color.surface100, 0.94).fillRoundedRect(workspace.x + 16, workspace.y + 74, workspace.width - 32, 52, 12);
    surfaces.lineStyle(1, UI_THEME.color.surface300, 1).strokeRoundedRect(workspace.x + 16, workspace.y + 74, workspace.width - 32, 52, 12);
    root.add(surfaces);
    this.renderSystemContextBand(root, view, menu, workspace.x + 24, workspace.y + 100, workspace.width - 48);
    const content = this.add.container(0, 0);
    this.managementContent = content;
    root.add(content);
    const contentY = MANAGEMENT_CONTENT_START_Y - this.managementScroll;
    switch (this.tab) {
      case 'overview': this.overview(content, view, contentY); break;
      case 'facility': this.facility(content, view, contentY); break;
      case 'servers': this.servers(content, view, contentY); break;
      case 'staff': this.staff(content, view, contentY); break;
      case 'model': this.model(content, view, contentY); break;
      case 'campaign': this.campaign(content, view, contentY); break;
      case 'contracts': this.contracts(content, view, contentY); break;
      case 'loans': this.loans(content, view, contentY); break;
    }
    const scrollIndicator = getManagementScrollIndicator(this.managementContentHeight(view), this.managementScroll);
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
      FINANCE_WORKSPACE_TABS.forEach((item, index) => {
        root.add(new WorkspaceActionButton(this, left + 83 + index * 176, centerY, {
          label: item.label,
          width: 164,
          height: 34,
          tone: this.tab === item.tab ? 'primary' : 'ghost',
          onClick: () => { this.tab = item.tab; this.managementScroll = 0; this.render(); },
        }));
      });
      this.workspaceMetric(root, left + width - 318, centerY, '현재 자금', `${view.cash.toLocaleString()} C`, 144);
      this.workspaceMetric(root, left + width - 156, centerY, '다음 유지비', `${view.economy.nextMonthlyUpkeep.amount.total.toLocaleString()} C`, 144);
      return;
    }
    if (menu === 'staff') {
      const rerollAction = getWorkforceRerollAction(view.elapsedGameHours, view.workforce.nextRerollAtElapsedGameHours);
      this.workspaceMetric(root, left + 80, centerY, '총 연구력', `${view.workforce.totalResearchPower} RP`, 146);
      this.workspaceMetric(root, left + 244, centerY, '고용 현황', `${view.workforce.researchers.length} / ${view.workforce.hiringCapacity}`, 146);
      root.add(new WorkspaceActionButton(this, left + width - 104, centerY, {
        ...rerollAction,
        width: 190,
        height: 42,
        tone: 'ghost',
        onClick: () => this.runtime.dispatch({ type: 'workforce/reroll' }),
      }));
      return;
    }
    if (menu === 'servers') {
      this.workspaceMetric(root, left + 80, centerY, '전사 가용량', `${view.server.totalCapacityPerDay.toLocaleString()} /일`, 146);
      this.workspaceMetric(root, left + 244, centerY, '개인 PC', `${view.server.personalPcCapacityPerDay.toLocaleString()} /일`, 146);
      this.workspaceMetric(root, left + 408, centerY, '설치 서버', `${view.server.installed.length}대`, 146);
      this.workspaceMetric(root, left + 572, centerY, '배치 랙', `${view.server.racks.length}개`, 146);
      return;
    }
    if (menu === 'model') {
      const performance = view.model.editing.performance;
      ([['품질', performance.quality], ['환각률', performance.hallucinationRate], ['생성 속도', performance.generationSpeed], ['문맥', performance.contextWindow], ['서버 부담', performance.serverLoad]] as const).forEach(([label, value], index) => this.workspaceMetric(root, left + 66 + index * 132, centerY, label, String(value), 118));
      root.add(new WorkspaceActionButton(this, left + width - 104, centerY, { label: '서비스에 적용', width: 190, height: 34, onClick: () => this.runtime.dispatch({ type: 'model/apply' }) }));
      return;
    }
    const activeFacility = view.facilities.find((facility) => facility.id === this.activeFacilityId);
    this.workspaceMetric(root, left + 84, centerY, '현재 시설', activeFacility?.label ?? '없음', 154);
    this.workspaceMetric(root, left + 256, centerY, '보유 장비', `${view.inventory.length}개`, 154);
    this.workspaceMetric(root, left + 428, centerY, '선택 대상', this.selectedObjectLabel, 154);
    view.facilities.slice(0, 4).forEach((facility, index) => root.add(new WorkspaceActionButton(this, left + width - 350 + index * 86, centerY, { label: facility.label, width: 80, height: 34, tone: facility.id === this.activeFacilityId ? 'primary' : 'ghost', onClick: () => this.selectFacility(facility.id) })));
  }

  private overview(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel, y: number): void {
    const activeResearch = view.research.progress?.researchLabel ?? '진행 중인 연구 없음';
    const activeCampaign = view.campaign.templates.find((item) => item.id === view.campaign.active?.campaignId)?.label ?? '활성 프로모션 없음';
    const activeContract = view.contracts.templates.find((item) => item.id === view.contracts.active?.contractId)?.label ?? '활성 계약 없음';
    const finance = createFinanceHistoryPresentation(view.financeHistory);
    if (this.workspaceItemFullyVisible(y, 226)) {
      this.workspaceCard(root, 56, y, 768, 226);
      this.workspaceCard(root, 844, y, 380, 226);
      this.workspaceText(root, 76, y + 16, '일별 재정 변동', 14, UI_THEME.text.strong, 340, 22, true);
      this.workspaceText(root, 76, y + 39, '잔액 추이  ━   일별 순변동  ▮', 10, UI_THEME.text.muted, 340, 18);
      this.renderFinanceHistoryChart(root, finance, 76, y + 66, 728, 124);
      this.workspaceText(root, 864, y + 16, '재정 상태', 13, UI_THEME.text.primary, 340, 22, true);
      this.workspaceText(root, 864, y + 46, `보유 자금  ${view.cash.toLocaleString()} C\n평균 일 변동  ${finance.averageAbsoluteDailyChange.toLocaleString(undefined, { maximumFractionDigits: 1 })} C\n최대 일 변동  ${finance.largestAbsoluteDailyChange.toLocaleString()} C\n다음 유지비  ${view.economy.nextMonthlyUpkeep.amount.total.toLocaleString()} C\n시설 ${view.economy.nextMonthlyUpkeep.amount.facilityRent.toLocaleString()} · 전력 ${view.economy.nextMonthlyUpkeep.amount.serverElectricity.toLocaleString()} · 급여 ${view.economy.nextMonthlyUpkeep.amount.researcherSalaries.toLocaleString()} C`, 11, UI_THEME.text.body, 340, 108);
      this.workspaceText(root, 864, y + 166, `고객 ${Math.floor(view.customers.customerCount).toLocaleString()}명 · 매출 ${view.customers.revenuePerDay.toFixed(1)} C/일\n${activeResearch} · ${activeCampaign}\n${activeContract} · 대출 ${view.economy.activeLoans.length}건`, 9.5, UI_THEME.text.muted, 340, 50);
    }
    const riskTop = y + 246;
    if (this.workspaceItemFullyVisible(riskTop, 124)) {
      this.workspaceCard(root, 56, riskTop, 1168, 124, view.loanMaturityRisks.length > 0 || view.cash < view.economy.nextMonthlyUpkeep.amount.total ? 'warning' : 'normal');
      this.workspaceText(root, 76, riskTop + 18, '재무 위험 알림', 13, view.loanMaturityRisks.length > 0 ? UI_THEME.text.danger : UI_THEME.text.primary, 1120, 22, true);
      const risks = view.loanMaturityRisks.map((risk) => `${risk.date.year}.${risk.date.month}.${risk.date.day} 대출 만기 시 ${risk.shortfall.toLocaleString()} C 부족`).join('\n');
      const upkeepRisk = view.cash < view.economy.nextMonthlyUpkeep.amount.total ? `다음 유지비까지 ${(view.economy.nextMonthlyUpkeep.amount.total - view.cash).toLocaleString()} C 부족` : '다음 정기 유지비 지불 가능';
      this.workspaceText(root, 76, riskTop + 50, risks === '' ? upkeepRisk : `${upkeepRisk}\n${risks}`, 12, risks === '' ? UI_THEME.text.body : UI_THEME.text.danger, 1120, 62);
    }
    this.workspaceText(root, 56, y + 390, '일자별 현금 흐름', 14, UI_THEME.text.strong, 500, 24, true);
    finance.rows.forEach((row, index) => {
      const top = y + 420 + index * 70;
      if (!this.workspaceItemFullyVisible(top, 58)) return;
      this.workspaceCard(root, 56, top, 1168, 58);
      this.workspaceText(root, 74, top + 10, row.dateLabel, 11, UI_THEME.text.strong, 120, 18, true);
      this.workspaceText(root, 204, top + 10, row.reasonLabels.join(' · ') || '변동 없음', 10, UI_THEME.text.muted, 310, 18);
      this.workspaceText(root, 534, top + 10, `수입 ${row.incomeLabel}`, 10, UI_THEME.text.primary, 145, 18, true);
      this.workspaceText(root, 690, top + 10, `지출 ${row.expenseLabel}`, 10, UI_THEME.text.danger, 145, 18, true);
      this.workspaceText(root, 846, top + 10, `순변동 ${row.netChangeLabel}`, 10, row.netChangeLabel.startsWith('-') ? UI_THEME.text.danger : UI_THEME.text.primary, 155, 18, true);
      this.workspaceText(root, 1020, top + 10, `마감 ${row.closingBalanceLabel}`, 10, UI_THEME.text.strong, 180, 18, true);
      this.workspaceText(root, 204, top + 33, '날짜별 최종 집계 · 거래 사유별 원장은 합산 보존', 9, UI_THEME.text.muted, 500, 16);
    });
  }

  private renderFinanceHistoryChart(root: Phaser.GameObjects.Container, finance: FinanceHistoryPresentation, left: number, top: number, width: number, height: number): void {
    if (!this.workspaceItemFullyVisible(top, height)) return;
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

  private facility(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel, y: number): void {
    const releasable = view.facilities.filter((facility) => facility.releasable);
    const previewPackages = this.uiAssetPreviewPackages();
    const assetResolution = this.runtimeAssetResolution();
    const layout = createFacilityWorkspaceLayout({
      facilityTemplateCount: view.facilityTemplates.length,
      releasableFacilityCount: releasable.length,
      hasSelectedItem: this.selectedItem !== null,
      purchasableItemCount: view.purchasableItems.length,
      inventoryItemCount: view.inventory.length,
    });
    this.workspaceText(root, 56, y + layout.facilityTitle, '시설 포트폴리오', 14, UI_THEME.text.strong, 500, 24, true);
    view.facilityTemplates.forEach((template, index) => {
      const left = 56 + (index % 3) * 400;
      const top = y + layout.facilityCardsTop + Math.floor(index / 3) * 92;
      if (!this.workspaceItemFullyVisible(top, 76)) return;
      this.workspaceCard(root, left, top, 368, 76);
      const preview = createFacilityCardPreview(previewPackages, template.id, assetResolution, { x: left + 8, y: top + 8, width: 76, height: 60 });
      this.workspaceAssetPreview(root, preview, { x: left + 8, y: top + 8, width: 76, height: 60 });
      const textLeft = preview === null ? left + 16 : left + 96;
      const leaseLines = createFacilityLeaseLines(template.monthlyRent, template.contractCost);
      this.workspaceText(root, textLeft, top + 9, template.label, 12, UI_THEME.text.strong, preview === null ? 184 : 134, 20, true);
      this.workspaceText(root, textLeft, top + 31, leaseLines.join('\n'), 9, UI_THEME.text.muted, preview === null ? 210 : 134, 36);
      const action = getFacilityTemplateAction(template.id, view.facilities, this.activeFacilityId);
      this.workspaceButton(root, left + 294, top + 38, action.label, () => {
        if (action.kind === 'contract') this.runtime.dispatch({ type: 'facility/contract', facilityDefinitionId: template.id, facilityId: `${template.id}-${this.nextGeneratedId++}` });
        else this.selectFacility(action.facilityId);
      }, 'ghost', 116, 30, action.enabled);
    });
    if (layout.operatingTitle !== null && layout.operatingCardsTop !== null) {
      this.workspaceText(root, 56, y + layout.operatingTitle, '운영 중인 확장 시설', 14, UI_THEME.text.strong, 500, 24, true);
      releasable.forEach((facility, index) => {
        const left = 56 + (index % 3) * 400;
        const top = y + layout.operatingCardsTop! + Math.floor(index / 3) * 76;
        if (!this.workspaceItemFullyVisible(top, 60)) return;
        this.workspaceCard(root, left, top, 368, 60);
        const preview = createFacilityCardPreview(previewPackages, facility.definitionId, assetResolution, { x: left + 7, y: top + 7, width: 46, height: 46 });
        this.workspaceAssetPreview(root, preview, { x: left + 7, y: top + 7, width: 46, height: 46 });
        this.workspaceText(root, preview === null ? left + 16 : left + 66, top + 20, facility.label, 12, UI_THEME.text.strong, preview === null ? 130 : 116, 20, true);
        this.workspaceButton(root, left + 226, top + 30, '보기', () => this.selectFacility(facility.id), 'ghost', 80, 28);
        this.workspaceButton(root, left + 316, top + 30, '해지', () => this.runtime.dispatch({ type: 'facility/release', facilityId: facility.id }), 'danger', 80, 28);
      });
    }
    if (this.selectedItem !== null && layout.selectedCardTop !== null) {
      const selectedTop = y + layout.selectedCardTop;
      if (this.workspaceItemFullyVisible(selectedTop, 58)) {
        this.workspaceCard(root, 56, selectedTop, 1168, 58, 'selected');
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
        this.workspaceText(root, preview === null ? 74 : 122, selectedTop + 19, `선택한 장비 · ${this.selectedItem.label}${statusSuffix}`, 12, UI_THEME.text.strong, 760, 20, true);
        if (managementActions?.showMove === true) {
          this.workspaceButton(root, 1038, selectedTop + 29, '이동', () => this.selectMove(this.selectedItem!.itemId), 'primary', 86, 30);
        }
        if (managementActions?.showRemove === true) {
          this.workspaceButton(root, 1134, selectedTop + 29, '회수', () => this.runtime.dispatch({ type: 'facility/remove-item', facilityId: this.selectedItem!.facilityId, itemId: this.selectedItem!.itemId }), 'danger', 86, 30);
        }
      }
    }
    this.workspaceText(root, 56, y + layout.purchaseTitle, '장비 구매', 14, UI_THEME.text.strong, 500, 24, true);
    view.purchasableItems.forEach((item, index) => {
      const left = 56 + (index % 3) * 400;
      const top = y + layout.purchaseCardsTop + Math.floor(index / 3) * 82;
      if (!this.workspaceItemFullyVisible(top, 66)) return;
      this.workspaceCard(root, left, top, 368, 66);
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
      this.workspaceButton(root, left + 300, top + 33, '구매', () => this.runtime.dispatch({ type: 'facility/purchase-item', definitionId: item.definitionId, itemId: `${item.definitionId}-${this.nextGeneratedId++}` }), 'ghost', 104, 30);
    });
    this.workspaceText(root, 56, y + layout.inventoryTitle, '보유 장비', 14, UI_THEME.text.strong, 500, 24, true);
    if (view.inventory.length === 0) this.workspaceText(root, 56, y + layout.inventoryCardsTop + 10, '보유 중인 미배치 장비가 없습니다.', 12, UI_THEME.text.muted, 500, 24);
    view.inventory.forEach((item, index) => {
      const left = 56 + (index % 3) * 400;
      const top = y + layout.inventoryCardsTop + Math.floor(index / 3) * 72;
      if (!this.workspaceItemFullyVisible(top, 58)) return;
      this.workspaceCard(root, left, top, 368, 58);
      const preview = createEquipmentCardPreview(
        previewPackages,
        item.definitionId,
        assetResolution,
        { x: left + 7, y: top + 7, width: 46, height: 44 },
        item.workforceEffect?.type === 'research-seat' ? 'research-seat-empty' : 'auto',
      );
      this.workspaceAssetPreview(root, preview, { x: left + 7, y: top + 7, width: 46, height: 44 });
      this.workspaceText(root, preview === null ? left + 16 : left + 66, top + 19, item.label, 12, UI_THEME.text.strong, preview === null ? 150 : 108, 20, true);
      if (item.footprint !== undefined) this.workspaceButton(root, left + 226, top + 29, '배치', () => this.selectPlacement(item.id), 'primary', 80, 28);
      this.workspaceButton(root, left + 316, top + 29, '판매', () => this.runtime.dispatch({ type: 'facility/sell-item', itemId: item.id }), 'danger', 80, 28);
    });
  }

  private servers(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel, y: number): void {
    const inventoryRacks = view.inventory.filter((item) => item.kind === 'server-rack');
    const previewPackages = this.uiAssetPreviewPackages();
    const assetResolution = this.runtimeAssetResolution();
    const selectedRack = this.selectedItem === null ? undefined : view.server.racks.find((rack) => rack.itemId === this.selectedItem?.itemId);
    const targetRack = selectedRack ?? view.server.racks[0];
    const looseServers = view.inventory.filter((item) => item.kind === 'server');
    const installed = view.server.installed.filter((item) => selectedRack === undefined || item.rackItemId === selectedRack.itemId);
    const layout = createServerWorkspaceLayout({
      rackTemplateCount: view.server.rackTemplates.length,
      serverTemplateCount: view.server.serverTemplates.length,
      inventoryRackCount: inventoryRacks.length,
      placedRackCount: view.server.racks.length,
      looseServerCount: looseServers.length,
      installedServerCount: installed.length,
    });
    this.workspaceText(root, 56, y + layout.rackCatalogTitle, '랙 카탈로그', 14, UI_THEME.text.strong, 500, 24, true);
    view.server.rackTemplates.forEach((rack, index) => {
      const left = 56 + (index % 4) * 300;
      const top = y + layout.rackTemplateCardsTop + Math.floor(index / 4) * 96;
      if (!this.workspaceItemFullyVisible(top, 80)) return;
      this.workspaceCard(root, left, top, 268, 80);
      const preview = createRackCardPreview(previewPackages, rack.definitionId, assetResolution, { x: left + 8, y: top + 9, width: 54, height: 62 });
      this.workspaceAssetPreview(root, preview, { x: left + 8, y: top + 9, width: 54, height: 62 });
      const textLeft = preview === null ? left + 14 : left + 70;
      this.workspaceText(root, textLeft, top + 12, rack.label, 12, UI_THEME.text.strong, preview === null ? 150 : 98, 20, true);
      this.workspaceText(root, textLeft, top + 36, `${rack.totalU}U · ${rack.footprint.width}×${rack.footprint.height} 타일\n${rack.cost.toLocaleString()} C`, 10, UI_THEME.text.muted, preview === null ? 130 : 98, 36);
      this.workspaceButton(root, left + 212, top + 40, '구매', () => this.runtime.dispatch({ type: 'facility/purchase-item', definitionId: rack.definitionId, itemId: `${rack.definitionId}-${this.nextGeneratedId++}` }), 'ghost', 84, 30);
    });
    this.workspaceText(root, 56, y + layout.serverCatalogTitle, '서버 카탈로그', 14, UI_THEME.text.strong, 500, 24, true);
    view.server.serverTemplates.forEach((server, index) => {
      const left = 56 + (index % 3) * 400;
      const top = y + layout.serverTemplateCardsTop + Math.floor(index / 3) * 100;
      if (!this.workspaceItemFullyVisible(top, 84)) return;
      this.workspaceCard(root, left, top, 368, 84);
      const preview = createServerCardPreview(previewPackages, server.definitionId, assetResolution, { x: left + 9, y: top + 11, width: 70, height: 62 });
      this.workspaceAssetPreview(root, preview, { x: left + 9, y: top + 11, width: 70, height: 62 });
      const textLeft = preview === null ? left + 16 : left + 90;
      this.workspaceText(root, textLeft, top + 13, server.label, 12, UI_THEME.text.strong, preview === null ? 170 : 164, 20, true);
      this.workspaceText(root, textLeft, top + 38, `${server.requiredU}U · +${server.capacityPerDay.toLocaleString()} /일\n전력 ${server.monthlyElectricity.toLocaleString()} C/월 · ${server.cost.toLocaleString()} C`, 10, UI_THEME.text.muted, preview === null ? 220 : 166, 38);
      this.workspaceButton(root, left + 306, top + 42, '구매', () => this.runtime.dispatch({ type: 'facility/purchase-item', definitionId: server.definitionId, itemId: `${server.definitionId}-${this.nextGeneratedId++}` }), 'ghost', 92, 30);
    });
    if (layout.inventoryRackTitle !== null && layout.inventoryRackCardsTop !== null) {
      this.workspaceText(root, 56, y + layout.inventoryRackTitle, '미배치 랙', 14, UI_THEME.text.strong, 500, 24, true);
      inventoryRacks.forEach((rack, index) => {
        const left = 56 + (index % 3) * 400;
        const top = y + layout.inventoryRackCardsTop! + Math.floor(index / 3) * 66;
        if (!this.workspaceItemFullyVisible(top, 52)) return;
        this.workspaceCard(root, left, top, 368, 52);
        const preview = createRackCardPreview(previewPackages, rack.definitionId, assetResolution, { x: left + 7, y: top + 6, width: 44, height: 40 });
        this.workspaceAssetPreview(root, preview, { x: left + 7, y: top + 6, width: 44, height: 40 });
        this.workspaceText(root, preview === null ? left + 16 : left + 62, top + 16, rack.label, 12, UI_THEME.text.strong, preview === null ? 180 : 174, 20, true);
        this.workspaceButton(root, left + 306, top + 26, '시설에 배치', () => this.selectPlacement(rack.id), 'primary', 112, 28);
      });
    }
    this.workspaceText(root, 56, y + layout.installationTitle, '설치 관리', 14, UI_THEME.text.strong, 500, 24, true);
    if (view.server.racks.length === 0) this.workspaceText(root, 56, y + layout.placedRackCardsTop + 12, '시설에 랙을 먼저 배치하면 서버를 설치할 수 있습니다.', 12, UI_THEME.text.muted, 700, 24);
    view.server.racks.forEach((rack, index) => {
      const template = view.server.rackTemplates.find((item) => item.definitionId === rack.definitionId);
      const facility = view.facilities.find((item) => item.id === rack.facilityId);
      const left = 56 + (index % 3) * 400;
      const top = y + layout.placedRackCardsTop + Math.floor(index / 3) * 76;
      if (!this.workspaceItemFullyVisible(top, 60)) return;
      this.workspaceCard(root, left, top, 368, 60, rack.itemId === targetRack?.itemId ? 'selected' : 'normal');
      const preview = createRackCardPreview(previewPackages, rack.definitionId, assetResolution, { x: left + 7, y: top + 7, width: 46, height: 46 });
      this.workspaceAssetPreview(root, preview, { x: left + 7, y: top + 7, width: 46, height: 46 });
      const textLeft = preview === null ? left + 16 : left + 66;
      this.workspaceText(root, textLeft, top + 12, template?.label ?? '서버 랙', 12, UI_THEME.text.strong, preview === null ? 168 : 174, 20, true);
      this.workspaceText(root, textLeft, top + 36, `${facility?.label ?? '시설'} · ${rack.usedU}/${rack.totalU}U`, 10, UI_THEME.text.muted, preview === null ? 190 : 174, 18);
      this.workspaceButton(root, left + 306, top + 30, rack.itemId === targetRack?.itemId ? '설치 대상' : '선택', () => { this.selectedItem = { facilityId: rack.facilityId, itemId: rack.itemId, label: template?.label ?? '서버 랙' }; this.render(); }, rack.itemId === targetRack?.itemId ? 'primary' : 'ghost', 104, 28);
    });
    looseServers.forEach((server, index) => {
      const left = 56 + (index % 3) * 400;
      const top = y + layout.looseServerCardsTop + Math.floor(index / 3) * 66;
      if (!this.workspaceItemFullyVisible(top, 52)) return;
      this.workspaceCard(root, left, top, 368, 52);
      const preview = createServerCardPreview(previewPackages, server.definitionId, assetResolution, { x: left + 7, y: top + 7, width: 46, height: 38 });
      this.workspaceAssetPreview(root, preview, { x: left + 7, y: top + 7, width: 46, height: 38 });
      this.workspaceText(root, preview === null ? left + 16 : left + 66, top + 16, server.label, 12, UI_THEME.text.strong, preview === null ? 170 : 174, 20, true);
      this.workspaceButton(root, left + 306, top + 26, targetRack === undefined ? '랙 필요' : '설치', () => { if (targetRack !== undefined) this.runtime.dispatch({ type: 'server/install', serverItemId: server.id, rackItemId: targetRack.itemId }); }, targetRack === undefined ? 'ghost' : 'primary', 104, 28, targetRack !== undefined);
    });
    installed.forEach((server, index) => {
      const template = view.server.serverTemplates.find((item) => item.definitionId === server.definitionId);
      const left = 56 + (index % 3) * 400;
      const top = y + layout.installedServerCardsTop + Math.floor(index / 3) * 66;
      if (!this.workspaceItemFullyVisible(top, 52)) return;
      this.workspaceCard(root, left, top, 368, 52);
      const preview = createServerCardPreview(previewPackages, server.definitionId, assetResolution, { x: left + 7, y: top + 7, width: 46, height: 38 });
      this.workspaceAssetPreview(root, preview, { x: left + 7, y: top + 7, width: 46, height: 38 });
      this.workspaceText(root, preview === null ? left + 16 : left + 66, top + 16, template?.label ?? '설치 서버', 12, UI_THEME.text.strong, preview === null ? 170 : 174, 20, true);
      this.workspaceButton(root, left + 306, top + 26, '제거', () => this.runtime.dispatch({ type: 'server/remove', serverItemId: server.serverItemId }), 'danger', 104, 28);
    });
  }

  private staff(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel, y: number): void {
    let cursor = y;
    const previewPackages = this.uiAssetPreviewPackages();
    const assetResolution = this.runtimeAssetResolution();
    this.workspaceText(root, 56, cursor, '모집 후보', 14, UI_THEME.text.strong, 500, 24, true);
    cursor += 30;
    if (view.workforce.candidates.length === 0) this.workspaceText(root, 56, cursor + 12, '현재 모집 후보가 없습니다. 후보 다시 찾기를 이용하세요.', 12, UI_THEME.text.muted, 700, 24);
    view.workforce.candidates.forEach((candidate, index) => {
      const left = 56 + (index % 3) * 400;
      const top = cursor + Math.floor(index / 3) * 104;
      if (!this.workspaceItemFullyVisible(top, 88)) return;
      this.workspaceCard(root, left, top, 368, 88);
      const preview = createCharacterCardPreview(previewPackages, assetResolution, 'candidate', candidate.id, { x: left + 8, y: top + 8, width: 70, height: 72 });
      this.workspaceAssetPreview(root, preview, { x: left + 8, y: top + 8, width: 70, height: 72 });
      const textLeft = preview === null ? left + 16 : left + 90;
      this.workspaceText(root, textLeft, top + 13, `후보 ${String.fromCharCode(65 + index)}`, 12, UI_THEME.text.strong, preview === null ? 160 : 154, 20, true);
      this.workspaceText(root, textLeft, top + 39, `랭크 ${candidate.rank} · 연구력 ${candidate.researchPower} RP\n월 급여 ${candidate.monthlySalary.toLocaleString()} C`, 10, UI_THEME.text.muted, preview === null ? 190 : 166, 36);
      this.workspaceButton(root, left + 304, top + 44, '채용', () => this.runtime.dispatch({ type: 'workforce/hire', candidateId: candidate.id, researcherId: `researcher-${this.nextGeneratedId++}` }), 'primary', 96, 32, view.workforce.researchers.length < view.workforce.hiringCapacity);
    });
    cursor += Math.max(1, Math.ceil(view.workforce.candidates.length / 3)) * 104 + 14;
    this.workspaceText(root, 56, cursor, '현재 연구원', 14, UI_THEME.text.strong, 500, 24, true);
    cursor += 30;
    const selectedSeat = this.selectedItem === null ? undefined : view.facilities.flatMap((facility) => facility.placedItems).find((item) => item.itemId === this.selectedItem?.itemId && item.workforceEffect?.type === 'research-seat');
    const firstSeat = selectedSeat ?? view.facilities.flatMap((facility) => facility.placedItems).find((item) => item.workforceEffect?.type === 'research-seat');
    if (view.workforce.researchers.length === 0) this.workspaceText(root, 56, cursor + 12, '아직 고용한 연구원이 없습니다.', 12, UI_THEME.text.muted, 700, 24);
    view.workforce.researchers.forEach((researcher, index) => {
      const left = 56 + (index % 2) * 600;
      const top = cursor + Math.floor(index / 2) * 98;
      if (!this.workspaceItemFullyVisible(top, 82)) return;
      const selected = researcher.id === this.selectedResearcherId;
      this.workspaceCard(root, left, top, 568, 82, selected ? 'selected' : 'normal');
      const preview = createCharacterCardPreview(previewPackages, assetResolution, researcher.assignment === null ? 'researcher-unassigned' : 'researcher-assigned', researcher.id, { x: left + 8, y: top + 7, width: 70, height: 68 });
      this.workspaceAssetPreview(root, preview, { x: left + 8, y: top + 7, width: 70, height: 68 });
      const textLeft = preview === null ? left + 16 : left + 90;
      this.workspaceText(root, textLeft, top + 13, `연구원 ${String(index + 1).padStart(2, '0')}`, 12, UI_THEME.text.strong, preview === null ? 150 : 250, 20, true);
      this.workspaceText(root, textLeft, top + 38, `랭크 ${researcher.rank} · 연구력 ${researcher.researchPower} RP · 월 급여 ${researcher.monthlySalary.toLocaleString()} C\n${researcher.assignment === null ? '좌석 미배치' : '연구 좌석 배치 완료'}`, 10, UI_THEME.text.muted, preview === null ? 270 : 252, 38);
      const canAssign = researcher.assignment === null && firstSeat !== undefined;
      this.workspaceButton(root, left + 418, top + 41, researcher.assignment === null ? firstSeat === undefined ? '좌석 필요' : '좌석 배치' : '좌석 해제', () => researcher.assignment === null ? firstSeat === undefined ? undefined : this.runtime.dispatch({ type: 'workforce/assign-seat', researcherId: researcher.id, seatItemId: firstSeat.itemId }) : this.runtime.dispatch({ type: 'workforce/unassign-seat', researcherId: researcher.id }), 'ghost', 112, 30, researcher.assignment !== null || canAssign);
      this.workspaceButton(root, left + 514, top + 41, '해고', () => this.runtime.dispatch({ type: 'workforce/dismiss', researcherId: researcher.id }), 'danger', 72, 30);
    });
  }

  private model(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel, y: number): void {
    let cursor = y;
    this.workspaceText(root, 56, cursor, '편집 중인 모델 그래프', 14, UI_THEME.text.strong, 500, 24, true);
    cursor += 30;
    view.model.editing.slots.forEach((slot, index) => {
      const left = 56 + (index % 3) * 400;
      const top = cursor + Math.floor(index / 3) * 78;
      if (!this.workspaceItemFullyVisible(top, 64)) return;
      const block = slot.blockId === null ? undefined : view.model.availableBlocks.find((item) => item.id === slot.blockId);
      this.workspaceCard(root, left, top, 368, 64, slot.blockId === null ? 'normal' : 'selected');
      this.workspaceText(root, left + 16, top + 12, slot.label, 10, UI_THEME.text.muted, 160, 18);
      this.workspaceText(root, left + 16, top + 34, block?.label ?? (slot.blockId === null ? '비어 있음' : '장착된 블록'), 12, UI_THEME.text.strong, 190, 20, true);
      if (slot.blockId !== null) this.workspaceButton(root, left + 312, top + 32, '제거', () => this.runtime.dispatch({ type: 'model/remove-block', slotId: slot.id }), 'danger', 88, 28);
    });
    cursor += Math.ceil(view.model.editing.slots.length / 3) * 78 + 14;
    this.workspaceText(root, 56, cursor, '사용 가능한 모델 블록', 14, UI_THEME.text.strong, 500, 24, true);
    cursor += 30;
    if (view.model.availableBlocks.length === 0) this.workspaceText(root, 56, cursor + 12, '연구를 완료하면 모델 블록이 이곳에 표시됩니다.', 12, UI_THEME.text.muted, 700, 24);
    view.model.availableBlocks.forEach((block, index) => {
      const left = 56 + (index % 3) * 400;
      const top = cursor + Math.floor(index / 3) * 98;
      if (!this.workspaceItemFullyVisible(top, 82)) return;
      this.workspaceCard(root, left, top, 368, 82);
      this.workspaceText(root, left + 16, top + 12, block.label, 12, UI_THEME.text.strong, 190, 20, true);
      this.workspaceText(root, left + 16, top + 34, createModelBlockCardStatLines(block.stats, block.placementPreview).join('\n'), 8.5, UI_THEME.text.muted, 238, 44);
      const targetSlotId = block.placementPreview?.targetSlotId;
      this.workspaceButton(root, left + 308, top + 41, targetSlotId === undefined ? '슬롯 없음' : '장착', () => {
        if (targetSlotId !== undefined) this.runtime.dispatch({ type: 'model/place-block', blockId: block.id, slotId: targetSlotId });
      }, targetSlotId === undefined ? 'ghost' : 'primary', 96, 30, targetSlotId !== undefined);
    });
  }

  private campaign(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel, y: number): void {
    let cursor = y;
    const active = view.campaign.templates.find((item) => item.id === view.campaign.active?.campaignId);
    if (this.workspaceItemFullyVisible(cursor, 62)) {
      this.workspaceCard(root, 56, cursor, 1168, 62, active === undefined ? 'normal' : 'selected');
      this.workspaceText(root, 74, cursor + 12, '활성 프로모션', 10, UI_THEME.text.muted, 160, 18);
      this.workspaceText(root, 74, cursor + 33, active?.label ?? '진행 중인 프로모션 없음', 13, UI_THEME.text.strong, 380, 22, true);
      this.workspaceText(root, 500, cursor + 22, `현재 유입 보너스 +${view.campaign.bonus}`, 12, UI_THEME.text.primary, 240, 22, true);
      this.workspaceButton(root, 1144, cursor + 31, '프로모션 취소', () => this.runtime.dispatch({ type: 'campaign/cancel' }), 'danger', 132, 32, active !== undefined);
    }
    cursor += 80;
    this.workspaceText(root, 56, cursor, '프로모션 카탈로그', 14, UI_THEME.text.strong, 500, 24, true);
    cursor += 30;
    view.campaign.templates.forEach((campaign, index) => {
      const left = 56 + (index % 3) * 400;
      const top = cursor + Math.floor(index / 3) * 106;
      if (!this.workspaceItemFullyVisible(top, 90)) return;
      this.workspaceCard(root, left, top, 368, 90, campaign.id === active?.id ? 'selected' : 'normal');
      this.workspaceText(root, left + 16, top + 12, campaign.label, 12, UI_THEME.text.strong, 200, 20, true);
      this.workspaceText(root, left + 16, top + 38, `${campaign.durationGameHours}시간 · 유입 +${campaign.promotionBonus}\n비용 ${campaign.cost.toLocaleString()} C`, 10, UI_THEME.text.muted, 190, 38);
      this.workspaceButton(root, left + 306, top + 45, campaign.id === active?.id ? '진행 중' : '시작', () => this.runtime.dispatch({ type: 'campaign/start', campaignId: campaign.id }), campaign.id === active?.id ? 'ghost' : 'primary', 96, 30, active === undefined);
    });
  }

  private contracts(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel, y: number): void {
    let cursor = y;
    const active = view.contracts.templates.find((item) => item.id === view.contracts.active?.contractId);
    if (this.workspaceItemFullyVisible(cursor, 62)) {
      this.workspaceCard(root, 56, cursor, 1168, 62, active === undefined ? 'normal' : 'selected');
      this.workspaceText(root, 74, cursor + 12, '활성 기업 계약', 10, UI_THEME.text.muted, 160, 18);
      this.workspaceText(root, 74, cursor + 33, active?.label ?? '진행 중인 기업 계약 없음', 13, UI_THEME.text.strong, 500, 22, true);
      if (active !== undefined) this.workspaceText(root, 740, cursor + 22, `성공 보상 ${active.successCashReward.toLocaleString()} C · 신뢰 +${active.successTrustBonus}`, 11, UI_THEME.text.primary, 420, 20, true);
    }
    cursor += 80;
    this.workspaceText(root, 56, cursor, '계약 보드', 14, UI_THEME.text.strong, 500, 24, true);
    cursor += 30;
    view.contracts.boardIds.forEach((id, index) => {
      const contract = view.contracts.templates.find((candidate) => candidate.id === id);
      if (contract === undefined) return;
      const left = 56 + (index % 2) * 600;
      const top = cursor + Math.floor(index / 2) * 132;
      if (!this.workspaceItemFullyVisible(top, 116)) return;
      this.workspaceCard(root, left, top, 568, 116);
      this.workspaceText(root, left + 16, top + 12, contract.label, 12, UI_THEME.text.strong, 310, 20, true);
      const resource = contract.resource.kind === 'server-capacity' ? `서버 용량 ${contract.resource.amount}/일` : `연구력 ${contract.resource.amount} RP`;
      this.workspaceText(root, left + 16, top + 38, `${contract.durationGameHours}시간 · ${resource} · 신뢰 ${contract.minimumTrust}\n모델: 품질 ${contract.minimumModel.quality} / 환각 ≤${contract.minimumModel.maximumHallucinationRate} / 속도 ${contract.minimumModel.generationSpeed} / 문맥 ${contract.minimumModel.contextWindow}\n보상 ${contract.successCashReward.toLocaleString()} C · 신뢰 +${contract.successTrustBonus}`, 10, UI_THEME.text.muted, 410, 58);
      this.workspaceButton(root, left + 500, top + 58, '수주', () => this.runtime.dispatch({ type: 'contract/start', contractId: contract.id }), 'primary', 104, 32, active === undefined);
    });
  }

  private loans(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel, y: number): void {
    let cursor = y;
    this.workspaceText(root, 56, cursor, '대출 상품', 14, UI_THEME.text.strong, 500, 24, true);
    cursor += 30;
    view.economy.loanTemplates.forEach((product, index) => {
      const left = 56 + index * 400;
      const active = view.economy.activeLoans.find((loan) => loan.productId === product.id);
      this.workspaceCard(root, left, cursor, 368, 126, active === undefined ? 'normal' : 'selected');
      this.workspaceText(root, left + 16, cursor + 14, product.label, 13, UI_THEME.text.strong, 180, 22, true);
      this.workspaceText(root, left + 16, cursor + 43, `한도 ${product.principal.toLocaleString()} C\n월 이자 ${(product.monthlyInterestRate * 100).toFixed(1)}% · ${product.termMonths}개월\n최소 ${product.minimumRepaymentMonths}개월 후 상환`, 10, UI_THEME.text.muted, 210, 56);
      if (active === undefined) this.workspaceButton(root, left + 306, cursor + 63, '대출 실행', () => this.runtime.dispatch({ type: 'loan/take', productId: product.id }), 'primary', 104, 32);
      else this.workspaceButton(root, left + 306, cursor + 63, active.repaymentAvailable ? '상환' : '상환 대기', () => this.runtime.dispatch({ type: 'loan/repay', productId: product.id }), active.repaymentAvailable ? 'danger' : 'ghost', 104, 32, active.repaymentAvailable);
    });
    cursor += 146;
    this.workspaceCard(root, 56, cursor, 1168, 112);
    this.workspaceText(root, 74, cursor + 15, '다음 정기 유지비', 13, UI_THEME.text.primary, 260, 22, true);
    this.workspaceText(root, 74, cursor + 43, `${view.economy.nextMonthlyUpkeep.date.year}.${view.economy.nextMonthlyUpkeep.date.month}.${view.economy.nextMonthlyUpkeep.date.day} · 총 ${view.economy.nextMonthlyUpkeep.amount.total.toLocaleString()} C`, 12, UI_THEME.text.strong, 450, 22, true);
    this.workspaceText(root, 560, cursor + 18, `시설 ${view.economy.nextMonthlyUpkeep.amount.facilityRent.toLocaleString()} C\n전력 ${view.economy.nextMonthlyUpkeep.amount.serverElectricity.toLocaleString()} C\n급여 ${view.economy.nextMonthlyUpkeep.amount.researcherSalaries.toLocaleString()} C`, 11, UI_THEME.text.body, 300, 70);
    const risk = view.loanMaturityRisks.map((item) => `${item.date.month}/${item.date.day} 부족 ${item.shortfall.toLocaleString()} C`).join(' · ');
    this.workspaceText(root, 880, cursor + 34, risk === '' ? '확인된 만기 부족 위험 없음' : `만기 위험 · ${risk}`, 11, risk === '' ? UI_THEME.text.primary : UI_THEME.text.danger, 300, 48, true);
  }

  private renderConfirmation(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel): void {
    const width = 520;
    const height = 280;
    const centerX = GAME_WIDTH / 2;
    const centerY = GAME_HEIGHT / 2;
    root.add(this.add.rectangle(centerX, centerY, GAME_WIDTH, GAME_HEIGHT, UI_THEME.color.chrome950, 0.32).setInteractive());
    root.add(new OverlaySurface(this, centerX, centerY, width, height, 'workspace'));
    const contractRisk = view.pendingBreaksCompanyContract;
    const confirmationHeader = getActionConfirmationHeader(contractRisk);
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
    divider.lineStyle(1, UI_THEME.color.surface300, 1).lineBetween(centerX - width / 2 + 24, dividerY, centerX + width / 2 - 24, dividerY);
    root.add(divider);
    root.add(this.add.text(centerX - width / 2 + 28, dividerY + 18, view.confirmationDetails.join('\n'), {
      fontFamily: 'system-ui, sans-serif', fontSize: '11px', color: UI_THEME.text.body, lineSpacing: 5, wordWrap: { width: width - 56 },
    }));
    root.add(new WorkspaceActionButton(this, centerX - 112, centerY + height / 2 - 34, {
      label: '확인', width: 200, height: 40, tone: contractRisk ? 'danger' : 'primary', onClick: () => { this.runtime.confirmPending(); },
    }));
    root.add(new WorkspaceActionButton(this, centerX + 112, centerY + height / 2 - 34, {
      label: '취소', width: 200, height: 40, tone: 'ghost', onClick: () => { this.runtime.cancelPending(); },
    }));
  }

  private renderCheatMenu(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel): void {
    const buttonLayout = createDeveloperCheatButtonLayout(GAME_WIDTH, GAME_HEIGHT);
    this.button(root, buttonLayout.x, buttonLayout.y, 'DEV', () => { this.cheatPanelOpen = !this.cheatPanelOpen; this.render(); }, 'danger', buttonLayout.width, buttonLayout.height);
    if (!this.cheatPanelOpen) return;
    const panel = new Panel(this, 1140, 246, 270, 274, 0.98);
    root.add(panel);
    root.add(this.text(1020, 127, '개발용 치트 메뉴', 17, '#fff0bc'));
    root.add(this.text(1020, 156, `현재 현금: ${view.cash.toLocaleString()} C`, 13));
    root.add(this.text(1020, 181, '돈 추가', 14, '#d6eaff'));
    this.button(root, 1073, 215, '+1,000 C', () => this.runtime.dispatch({ type: 'cheat/add-cash', amount: 1_000 }), 'accent', 100, 28);
    this.button(root, 1192, 215, '+10,000 C', () => this.runtime.dispatch({ type: 'cheat/add-cash', amount: 10_000 }), 'accent', 110, 28);
    root.add(this.text(1020, 245, '진행 제어', 14, '#d6eaff'));
    this.button(root, 1140, 278, '연구 중인 연구 즉시 완료', () => this.runtime.dispatch({ type: 'cheat/complete-active-research' }), 'accent', 230, 30, view.research.progress !== null);
    this.button(root, 1140, 318, '엔딩 시퀀스 활성화', () => this.runtime.dispatch({ type: 'cheat/activate-ending' }), 'danger', 230, 30);
    this.button(root, 1140, 358, '닫기', () => { this.cheatPanelOpen = false; this.render(); }, 'normal', 80, 26);
  }

  private handleEscape(event: KeyboardEvent): void {
    if (!shouldHandleEscapeShortcut(event)) return;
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
      stopOffice: () => this.scene.stop(SCENE_KEYS.office),
      startMainMenu: () => this.scene.start(SCENE_KEYS.mainMenu),
    });
  }

  private selectFacility(id: string): void { this.activeFacilityId = id; this.managementScroll = 0; this.scene.get(SCENE_KEYS.office).events.emit('facility-select', id); this.render(); }
  private selectPlacement(itemId: string): void { this.scene.get(SCENE_KEYS.office).events.emit('placement-select', { mode: 'place', itemId }); }
  private selectMove(itemId: string): void { this.scene.get(SCENE_KEYS.office).events.emit('placement-select', { mode: 'move', itemId }); }
  private workspaceMetric(root: Phaser.GameObjects.Container, centerX: number, centerY: number, label: string, value: string, width: number): void {
    root.add(this.add.text(centerX - width / 2, centerY - 14, label, { fontFamily: 'system-ui, sans-serif', fontSize: '9px', color: UI_THEME.text.muted }));
    root.add(this.add.text(centerX - width / 2, centerY + 2, value, { fontFamily: 'system-ui, sans-serif', fontSize: '12px', color: UI_THEME.text.strong, fontStyle: 'bold' }));
  }
  private workspaceItemFullyVisible(top: number, height: number): boolean {
    return top >= MANAGEMENT_VIEWPORT_TOP && top + height <= MANAGEMENT_VIEWPORT_BOTTOM;
  }
  private workspaceCard(root: Phaser.GameObjects.Container, left: number, top: number, width: number, height: number, tone: 'normal' | 'selected' | 'warning' = 'normal'): void {
    if (top < MANAGEMENT_VIEWPORT_TOP || top + height > MANAGEMENT_VIEWPORT_BOTTOM) return;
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
    if (y < MANAGEMENT_VIEWPORT_TOP || y + height > MANAGEMENT_VIEWPORT_BOTTOM) return;
    root.add(this.add.text(x, y, value, { fontFamily: 'system-ui, sans-serif', fontSize: `${size}px`, color, fontStyle: bold ? 'bold' : 'normal', lineSpacing: 3, wordWrap: { width } }));
  }
  private workspaceButton(root: Phaser.GameObjects.Container, x: number, y: number, label: string, onClick: () => void, tone: 'primary' | 'ghost' | 'danger', width: number, height: number, enabled = true): void {
    if (!isManagementControlFullyVisible(y, height)) return;
    root.add(new WorkspaceActionButton(this, x, y, { label, onClick, tone, width, height, enabled }));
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
    const visible = !isContentButton || isManagementControlFullyVisible(y, height);
    root.add(new Button(this, x, y, { label, onClick, tone, appearance: 'light', width, height, enabled: visible && enabled }));
  }
  private managementContentHeight(view: OfficeGameDisplayModel): number {
    switch (this.tab) {
      case 'facility': return createFacilityWorkspaceLayout({
        facilityTemplateCount: view.facilityTemplates.length,
        releasableFacilityCount: view.facilities.filter((item) => item.releasable).length,
        hasSelectedItem: this.selectedItem !== null,
        purchasableItemCount: view.purchasableItems.length,
        inventoryItemCount: view.inventory.length,
      }).contentHeight;
      case 'servers': {
        const selectedRack = this.selectedItem === null ? undefined : view.server.racks.find((rack) => rack.itemId === this.selectedItem?.itemId);
        return createServerWorkspaceLayout({
          rackTemplateCount: view.server.rackTemplates.length,
          serverTemplateCount: view.server.serverTemplates.length,
          inventoryRackCount: view.inventory.filter((item) => item.kind === 'server-rack').length,
          placedRackCount: view.server.racks.length,
          looseServerCount: view.inventory.filter((item) => item.kind === 'server').length,
          installedServerCount: view.server.installed.filter((item) => selectedRack === undefined || item.rackItemId === selectedRack.itemId).length,
        }).contentHeight;
      }
      case 'staff': return 104 + Math.max(1, Math.ceil(view.workforce.candidates.length / 3)) * 104 + Math.ceil(view.workforce.researchers.length / 2) * 98;
      case 'model': return 104 + Math.ceil(view.model.editing.slots.length / 3) * 78 + Math.ceil(view.model.availableBlocks.length / 3) * 98;
      case 'campaign': return 140 + Math.ceil(view.campaign.templates.length / 3) * 106;
      case 'contracts': return 140 + Math.ceil(view.contracts.boardIds.length / 2) * 132;
      case 'loans': return 304;
      case 'overview': return 436 + Math.max(1, view.financeHistory.length) * 70;
      default: return 328;
    }
  }
  private text(x: number, y: number, value: string, size: number, color = '#e6f0f8'): Phaser.GameObjects.Text { return this.add.text(x, y, value, { fontFamily: 'system-ui, sans-serif', fontSize: `${size}px`, color, lineSpacing: 4, wordWrap: { width: 286 } }); }
}
