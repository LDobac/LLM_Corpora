import Phaser from 'phaser';
import { UI_THEME } from '../ui/UiTheme';
import { playUiSound } from '../ui/UiSound';
import { pauseBackgroundMusic } from '../game/audio/BackgroundMusic';
import { OFFICE_GAME_RUNTIME_KEY } from '../game/runtime/RegistryKeys';
import { RESEARCH_SEAT_RUNTIME_PACKAGE_KEY, RUNTIME_ASSET_RESOLUTION_KEY } from '../game/runtime/RegistryKeys';
import type { RuntimeAssetResolution } from '../game/assets/RuntimeAssetContract';
import {
  resolveBridgeBayEmptySeatLayers,
  type ParsedBridgeBayRuntimePackage,
} from '../game/assets/BridgeBayRuntimePackage';
import { GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../game/config';
import type { OfficeGameDisplayModel, OfficeGameRuntime } from '../game/runtime/OfficeGameRuntime';
import { DEFAULT_FURNITURE_ORIENTATION, getOrientedFootprint, isRotatableEquipmentKind, type FacilityBackgroundGradient, type FurnitureOrientation, type InventoryItemKind, type TileCoordinate } from '../game/domain/Facilities';
import { FOUNDER_PERSON_ID } from '../game/domain/Workforce';
import {
  getIsometricFootprintPolygon,
  getIsometricPrismSilhouette,
  getIsometricTileHitAreaPolygon,
  getIsometricTilePolygon,
  getPolygonBounds,
  ISOMETRIC_PROJECTION,
  tileToIso,
  type IsoPoint,
} from './IsometricGeometry';
import {
  beginOfficeCameraGesture,
  bindOfficeObjectInput,
  bindPlacementTileInput,
  canClaimOfficePointer,
  completeOfficePointerGesture,
  createOfficeWorldInputPolicy,
  isOfficeWorldClick,
  moveOfficeCameraGesture,
  nextFurniturePlacementOrientation,
  type OfficeCameraGesture,
} from './SceneInputPolicy';
import { createResearchSeatProjection, selectFrontmostResearchSeatDepthAnchor } from './ResearchSeatProjection';
import { createGroundAttachmentShadowRings, type EllipseShadowContract } from './RuntimeShadow';
import { compareWorldDepth, createWorldDepthKey, type WorldDepthKey } from './WorldDepth';
import {
  STANDALONE_RUNTIME_PACKAGE_REGISTRY_KEY,
  resolveStandaloneRackForegroundProjection,
  resolveStandaloneRuntimeProjection,
  type ParsedStandaloneRuntimePackages,
} from '../game/assets/StandaloneRuntimePackages';
import {
  VISUAL_PRODUCTION_PACKAGE_REGISTRY_KEY,
  resolveCharacterProjection,
  resolvePlaceableRackForegroundProjection,
  resolvePlaceableProjection,
  resolveServerRackFaceplateProjection,
  type PlaceableOrientationManifestEntry,
  type RackMountBayManifestEntry,
  type VisualProductionPackage,
} from '../game/assets/VisualProductionPackage';
import {
  FACILITY_TILE_ATLAS_PACKAGE_REGISTRY_KEY,
  resolveFacilityTileAtlasProjection,
  type FacilityTileAtlasPackage,
} from '../game/assets/FacilityTileAtlasPackage';
import {
  PERSONAL_PC_DESK_PACKAGE_REGISTRY_KEY,
  resolvePersonalPcDeskComposition,
  type PersonalPcDeskPackage,
} from '../game/assets/PersonalPcDeskPackage';
import {
  PERSONAL_PC_DESK_R03_PROVISIONAL_ACTIVATION_REGISTRY_KEY,
  type PersonalPcDeskR03ProvisionalActivation,
} from '../game/assets/PersonalPcDeskR03ProvisionalActivation';
import {
  CHARACTER_APPEARANCE_POOL_REGISTRY_KEY,
  resolveCharacterAppearanceSitWorkClip,
  resolveCharacterAppearanceSitWorkPresentation,
  type CharacterAppearancePoolPackage,
} from '../game/assets/CharacterAppearancePoolPackage';
import {
  CHARACTER_APPEARANCE_RESEARCH_SEAT_REGISTRY_KEY,
  createCharacterAppearanceResearchSeatAnimationConfig,
  resolveCharacterAppearanceResearchSeatClip,
  resolveCharacterAppearanceResearchSeatPresentation,
  type CharacterAppearanceResearchSeatPackage,
} from '../game/assets/CharacterAppearanceResearchSeatPackage';
import {
  createAmbientOfficeProjection,
  createApprovedResearchSeatComposition,
  createAssignedResearchSeatActorProjections,
  createCharacterAnimationKey,
  createCharacterHitArea,
  createFounderWorkstationActorPresentation,
  createFounderWorkstationActorProjection,
  createFounderWorkstationComposition,
  createProductionPlaceableProjection,
  createResearchSeatActorPresentation,
  createServerModuleProjections,
  isResearchSeatItem,
  type ServerModuleProjection,
} from './OfficeVisualProjection';
import { createRackMountedServerPresentation } from './RackMountedServerPresentation';
import { OFFICE_CAMERA_FRAME_CONFIG, createOfficeCameraFocusScroll, createOfficeCameraFrame, shouldFrameFacility } from './OfficeCameraPresentation';
import type { ResearcherOfficeTarget } from '../ui/ResearcherOfficeNavigation';
import { createOfficeBackgroundPresentation } from './OfficeBackgroundPresentation';
import { getFixedLogicalViewportOffset } from './LogicalViewportLayer';
import {
  createPersonalPcDeskR03ActorAnimationConfig,
  resolvePersonalPcDeskR03ActorOnR02FurniturePresentation,
} from './PersonalPcDeskR03RuntimePresentation';
import { createFacilityTileBasePass, createFacilityTileLayout, projectFacilityTileLayout } from './FacilityTileLayout';
import { createWindowMorningLightPresentation, WINDOW_MORNING_LIGHT_CONFIG } from './WindowMorningLightPresentation';
import { createSpaceStarfieldPresentation, SPACE_STARFIELD_CONFIG } from './SpaceStarfieldPresentation';
import { SceneListenerLifecycle } from './SceneListenerLifecycle';
import {
  SEATED_CHARACTER_HOVER_CLEAR_EVENT,
  SEATED_CHARACTER_HOVER_EVENT,
  projectCharacterAnchorToScreen,
  type SeatedCharacterHoverSource,
} from './SeatedCharacterHoverPresentation';
import { disposeOfficeSceneRun, shouldRebuildOfficeProjection, type OfficeProjectionIdentity } from './OfficeSceneLifecycle';
import {
  createEndingTargetVanishTweenPresentation,
  requireEndingTargetObjects,
  type EndingTargetCue,
  type EndingTargetKind,
  type EndingTargetSource,
} from './EndingPresentation';
import { MONITOR_ENTRY_FADE_EASE, type InGameEntryTransitionData } from './MonitorPresentation';
import {
  applyTextRenderQuality,
  configureSceneLogicalViewport,
  getCameraLogicalZoom,
  getSceneRenderQuality,
  setCameraLogicalScroll,
  setCameraLogicalZoom,
} from './SceneRenderQuality';
import {
  FURNITURE_PLACEMENT_CONTROL_LAYOUT,
  FURNITURE_PLACEMENT_CONTEXT_STYLE,
  createFurniturePlacementControlLayout,
  createFurniturePlacementPresentation,
  getFurniturePreviewVisibleTop,
  placementClickBehavior,
  type FurniturePlacementAction,
  type FurniturePlacementActionPresentation,
} from './FurniturePlacementPresentation';
import { bindPointerClaimedAction } from '../ui/PointerClaimedAction';
import {
  FURNITURE_PLACEMENT_COMPLETED_EVENT,
  createFurnitureMovePlacementStart,
  createFurniturePlacementCompletion,
  createFurniturePlacementHoverUpdate,
  reconcileFurniturePlacementWithPlacedItems,
} from './FurniturePlacementFlow';
import {
  FURNITURE_BONUS_PREVIEW_STYLE,
  createFurnitureBonusIncreaseBadgePresentation,
  createFurnitureBonusIndicatorPresentation,
  createFurnitureBonusPreview,
  type FurnitureBonusIndicatorAnchor,
} from './FurnitureBonusPreviewPresentation';
import { shouldEnableOfficeInputAfterEntry } from './OfficeSceneInputPolicy';
import {
  createAnchoredVisibleWorldRectangle,
  projectWorldRectanglesToLogicalScreen,
  type LogicalScreenRectangle,
  type WorldRectangle,
} from './OfficeTutorialTargetPresentation';

const FLOOR_ORIGIN = { x: 525, y: 150 };
const FIRST_PASS_CHARACTER_GROUND_LINE_RATIO = 0.875;
const FURNITURE_SELECTION_VISIBLE_ALPHA_THRESHOLD = 1;
const FALLBACK_RESEARCHER_PRESENTATION = {
  centerOffset: { x: 15, y: -33 },
  depthAnchorOffset: { x: 15, y: -24 },
  radius: 9,
  fillColor: 0xe7b75b,
  stroke: { width: 2, color: 0xfff0b5, alpha: 0.8 },
} as const;
const CHARACTER_SHADOW = {
  enabled: true,
  centerPixels1x: [0, 1] as const,
  radiusPixels1x: [13, 4] as const,
  softRadiusPixels1x: 2,
  alpha: 0.16,
  color: 0x0b1722,
  ringCount: 8,
};
const OFFICE_CAMERA_MAX_INTERACTIVE_ZOOM = 1.65;
const FURNITURE_PLACEMENT_OVERLAY_DEPTH = 1_000_000;
export const OFFICE_FOCUS_RESEARCHER_EVENT = 'office-focus-researcher';

type EndingTargetGameObject = Phaser.GameObjects.Container | Phaser.GameObjects.Graphics | Phaser.GameObjects.Image | Phaser.GameObjects.Sprite;
type WorldEntryGameObject = Phaser.GameObjects.Container | Phaser.GameObjects.Image;
interface FurniturePlacementPreviewObject {
  readonly object: Phaser.GameObjects.Image | Phaser.GameObjects.Graphics;
  readonly top: number;
}

interface OfficeObjectSelection {
  readonly kind: 'item' | 'researcher';
  readonly label: string;
  readonly facilityId: string;
  readonly itemId?: string;
  readonly serverItemId?: string;
  readonly researcherId?: string;
}

interface RegisteredEndingTarget {
  readonly source: EndingTargetSource;
  readonly objects: readonly EndingTargetGameObject[];
}

export class OfficeScene extends Phaser.Scene {
  private runtime!: OfficeGameRuntime;
  private rendered?: Phaser.GameObjects.Container;
  private placementRendered?: Phaser.GameObjects.Container;
  private background?: Phaser.GameObjects.Graphics;
  private backgroundGradient?: FacilityBackgroundGradient;
  private backgroundAmbientEffect?: OfficeGameDisplayModel['facilities'][number]['ambientEffect'];
  private spaceStarfield?: Phaser.GameObjects.Particles.ParticleEmitter;
  private activeFacilityId: string | null = null;
  private placement: {
    readonly mode: 'purchase' | 'move';
    readonly itemId: string;
    readonly definitionId: string;
    readonly orientation: FurnitureOrientation;
    readonly candidateOrigin: TileCoordinate | null;
  } | null = null;
  private hoveredTile: { x: number; y: number } | null = null;
  private cameraDrag: OfficeCameraGesture | null = null;
  private pendingPlacement: {
    readonly pointerId: number;
    readonly downTime: number;
    readonly origin: { readonly x: number; readonly y: number };
  } | null = null;
  private pendingResearcherFocus: ResearcherOfficeTarget | null = null;
  private framedFacilityId: string | null = null;
  private unsubscribe?: () => void;
  private readonly endingTargets = new Map<string, RegisteredEndingTarget>();
  private readonly placedItemVisibleWorldBounds = new Map<string, readonly WorldRectangle[]>();
  private lastRenderedProjection?: OfficeProjectionIdentity;
  private endingMode = false;
  private endingPlaybackStarted = false;
  private readonly endingRemovedPersonIds = new Set<string>();
  private entryFadeInDurationMs = 0;
  private morningLightAnimatedObjects: Phaser.GameObjects.Graphics[] = [];
  private readonly selectionListenerLifecycle = new SceneListenerLifecycle();

  constructor() { super(SCENE_KEYS.office); }

  init(data: InGameEntryTransitionData = {}): void {
    this.rendered = undefined;
    this.placementRendered = undefined;
    this.background = undefined;
    this.backgroundGradient = undefined;
    this.backgroundAmbientEffect = undefined;
    this.spaceStarfield = undefined;
    this.activeFacilityId = null;
    this.placement = null;
    this.hoveredTile = null;
    this.cameraDrag = null;
    this.pendingPlacement = null;
    this.pendingResearcherFocus = null;
    this.framedFacilityId = null;
    this.endingTargets.clear();
    this.placedItemVisibleWorldBounds.clear();
    this.lastRenderedProjection = undefined;
    this.endingMode = false;
    this.endingPlaybackStarted = false;
    this.endingRemovedPersonIds.clear();
    this.entryFadeInDurationMs = data.entryFadeInDurationMs ?? 0;
    this.morningLightAnimatedObjects = [];
  }

  create(): void {
    this.runtime = this.registry.get(OFFICE_GAME_RUNTIME_KEY) as OfficeGameRuntime;
    configureSceneLogicalViewport(this);
    const entryFadeActive = this.entryFadeInDurationMs > 0;
    this.input.enabled = !entryFadeActive;
    this.cameras.main.setAlpha(entryFadeActive ? 0 : 1);
    this.selectionListenerLifecycle.bind(
      () => this.events.on('facility-select', this.handleFacilitySelect),
      () => this.events.off('facility-select', this.handleFacilitySelect),
    );
    this.selectionListenerLifecycle.bind(
      () => this.events.on('placement-select', this.handlePlacementSelect),
      () => this.events.off('placement-select', this.handlePlacementSelect),
    );
    this.selectionListenerLifecycle.bind(
      () => this.events.on(OFFICE_FOCUS_RESEARCHER_EVENT, this.handleResearcherFocus),
      () => this.events.off(OFFICE_FOCUS_RESEARCHER_EVENT, this.handleResearcherFocus),
    );
    this.unsubscribe = this.runtime.subscribe(() => this.handleRuntimeNotification());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.dispose());
    this.configureCameraInput();
    this.configurePlacementRotationInput();
    this.render();
    this.handleRuntimeNotification(false);
    if (entryFadeActive) {
      this.tweens.add({
        targets: this.cameras.main,
        alpha: 1,
        duration: this.entryFadeInDurationMs,
        ease: MONITOR_ENTRY_FADE_EASE,
        onComplete: () => {
          this.input.enabled = shouldEnableOfficeInputAfterEntry(this.runtime.getDisplayModel().status);
        },
      });
    }
  }

  /** Snapshot of the current facility's visual-only ending registry. */
  getEndingTargetSources(): readonly EndingTargetSource[] {
    return [...this.endingTargets.values()].map((target) => target.source);
  }

  /** Read-only logical screen bounds for one currently rendered placed-item projection. */
  getPlacedItemLogicalScreenBounds(itemId: string): LogicalScreenRectangle | null {
    const visibleWorldBounds = this.placedItemVisibleWorldBounds.get(itemId);
    if (visibleWorldBounds === undefined) return null;
    const camera = this.cameras.main;
    const profile = getSceneRenderQuality(this);
    return projectWorldRectanglesToLogicalScreen({
      worldRectangles: visibleWorldBounds,
      camera: {
        scrollX: camera.scrollX,
        scrollY: camera.scrollY,
        width: camera.width,
        height: camera.height,
        zoom: camera.zoom,
      },
      renderScale: profile.renderScale,
    });
  }

  /** Plays only projection tweens; it never mutates placed items, servers, or workforce state. */
  playEndingTargetSequence(presentation: { readonly targets: readonly EndingTargetCue[] }): boolean {
    if (!this.endingMode || this.endingPlaybackStarted) return false;
    const registeredCues = presentation.targets.map((cue) => ({
      cue,
      targets: requireEndingTargetObjects(this.endingTargets, cue.id),
    }));
    this.endingPlaybackStarted = true;
    for (const { cue, targets } of registeredCues) {
      for (const target of targets) {
        const tweenPresentation = createEndingTargetVanishTweenPresentation(cue, target);
        this.tweens.add({
          targets: target,
          ...tweenPresentation,
          onComplete: () => { if (target.active) target.setVisible(false); },
        });
      }
    }
    return true;
  }

  private handleRuntimeNotification(renderActiveState = true): void {
    const display = this.runtime.getDisplayModel();
    const reconciledPlacement = reconcileFurniturePlacementWithPlacedItems(
      this.placement,
      display.facilities.flatMap((facility) => facility.placedItems.map((item) => item.itemId)),
    );
    if (this.placement !== null && reconciledPlacement === null) {
      this.hoveredTile = null;
      this.pendingPlacement = null;
    }
    this.placement = reconciledPlacement;
    const status = display.status;
    if (status === 'ending') {
      if (!this.endingMode) this.enterEndingMode();
      return;
    }
    if (this.endingMode) return;
    if (renderActiveState && shouldRebuildOfficeProjection(
      this.lastRenderedProjection,
      this.projectionIdentity(display),
    )) this.render(display);
  }

  private enterEndingMode(): void {
    pauseBackgroundMusic(this.sound);
    this.endingMode = true;
    this.input.enabled = false;
    this.placement = null;
    this.hoveredTile = null;
    this.cameraDrag = null;
    this.pendingPlacement = null;
  }

  /** Rebuilds an ending-only facility projection without re-enabling management input. */
  showEndingFacility(facilityId: string, removedPersonIds: ReadonlySet<string>): boolean {
    if (!this.endingMode) return false;
    this.activeFacilityId = facilityId;
    this.endingRemovedPersonIds.clear();
    for (const personId of removedPersonIds) this.endingRemovedPersonIds.add(personId);
    this.endingPlaybackStarted = false;
    this.render(this.runtime.getDisplayModel(), true);
    return true;
  }

  private readonly handleFacilitySelect = (facilityId: string): void => {
    if (this.endingMode) return;
    this.activeFacilityId = facilityId;
    this.placement = this.placement?.mode === 'move'
      ? { ...this.placement, candidateOrigin: null }
      : null;
    this.hoveredTile = null;
    this.pendingPlacement = null;
    this.render();
    this.focusPendingResearcher();
  };

  private readonly handleResearcherFocus = (target: ResearcherOfficeTarget): void => {
    if (this.endingMode) return;
    this.pendingResearcherFocus = target;
    this.focusPendingResearcher();
  };

  private focusPendingResearcher(): void {
    const target = this.pendingResearcherFocus;
    if (target === null || target.facilityId !== this.activeFacilityId) return;
    const seatPoint = tileToIso(target.origin.x, target.origin.y, FLOOR_ORIGIN);
    const profile = getSceneRenderQuality(this);
    const scroll = createOfficeCameraFocusScroll(
      {
        x: seatPoint.x + FALLBACK_RESEARCHER_PRESENTATION.depthAnchorOffset.x,
        y: seatPoint.y + FALLBACK_RESEARCHER_PRESENTATION.depthAnchorOffset.y,
      },
      getCameraLogicalZoom(this.cameras.main, profile),
      { width: GAME_WIDTH, height: GAME_HEIGHT },
    );
    setCameraLogicalScroll(this.cameras.main, scroll.x, scroll.y, profile);
    this.pendingResearcherFocus = null;
  }

  private readonly handlePlacementSelect = (placement: {
    readonly mode: 'purchase' | 'move';
    readonly itemId: string;
    readonly definitionId?: string;
    readonly orientation?: FurnitureOrientation;
    readonly candidateOrigin?: TileCoordinate;
  } | null): void => {
    if (this.endingMode) return;
    const canceledPlacement = placement === null && this.placement !== null;
    const placedItem = placement?.mode === 'move'
      ? this.runtime.getDisplayModel().facilities.flatMap((facility) => facility.placedItems).find((item) => item.itemId === placement.itemId)
      : undefined;
    const definitionId = placement?.definitionId ?? placedItem?.definitionId;
    this.placement = placement === null || definitionId === undefined ? null : {
      mode: placement.mode,
      itemId: placement.itemId,
      definitionId,
      orientation: placement.orientation ?? placedItem?.orientation ?? DEFAULT_FURNITURE_ORIENTATION,
      candidateOrigin: placement.candidateOrigin === undefined ? null : { ...placement.candidateOrigin },
    };
    this.hoveredTile = this.placement?.candidateOrigin === null || this.placement?.candidateOrigin === undefined
      ? null
      : { ...this.placement.candidateOrigin };
    this.pendingPlacement = null;
    this.pendingResearcherFocus = null;
    if (canceledPlacement) playUiSound(this, 'furniture-delete');
    this.render();
  };

  private renderWindowMorningLight(
    root: Phaser.GameObjects.Container,
    ambientEffect: OfficeGameDisplayModel['facilities'][number]['ambientEffect'],
    rearModules: readonly { readonly frame: string; readonly worldPosition: IsoPoint }[],
    windowFrames: readonly [string, string] | undefined,
  ): void {
    const presentation = createWindowMorningLightPresentation({ ambientEffect, rearModules, windowFrames });
    if (presentation === null) return;
    const shafts = this.add.graphics().setBlendMode(Phaser.BlendModes.ADD);
    for (const shaft of presentation.shafts) {
      shafts.fillStyle(shaft.color, shaft.alpha);
      fillPolygon(shafts, shaft.points);
    }
    root.add(shafts);
    this.morningLightAnimatedObjects.push(shafts);
    this.tweens.add({
      targets: shafts,
      alpha: WINDOW_MORNING_LIGHT_CONFIG.shaftPulse.alpha,
      duration: WINDOW_MORNING_LIGHT_CONFIG.shaftPulse.durationMs,
      ease: WINDOW_MORNING_LIGHT_CONFIG.shaftPulse.ease,
      yoyo: true,
      repeat: -1,
    });
    for (const layer of presentation.dustLayers) {
      const dust = this.add.graphics().setBlendMode(Phaser.BlendModes.ADD);
      for (const mote of layer.motes) {
        dust.fillStyle(layer.color, mote.alpha);
        dust.fillCircle(mote.x, mote.y, mote.radius);
      }
      root.add(dust);
      this.morningLightAnimatedObjects.push(dust);
      this.tweens.add({
        targets: dust,
        x: layer.drift.x,
        y: layer.drift.y,
        alpha: { from: layer.alphaRange[0], to: layer.alphaRange[1] },
        delay: layer.delayMs,
        duration: layer.durationMs,
        ease: 'Sine.easeInOut',
        yoyo: true,
        repeat: -1,
      });
    }
  }

  private disposeMorningLightTweens(): void {
    for (const object of this.morningLightAnimatedObjects) this.tweens.killTweensOf(object);
    this.morningLightAnimatedObjects = [];
  }

  private dispose(): void {
    this.disposeMorningLightTweens();
    this.disposeSpaceStarfield();
    disposeOfficeSceneRun({
      selectionListeners: this.selectionListenerLifecycle,
      unsubscribe: this.unsubscribe,
      endingTargets: this.endingTargets,
      input: this.input,
    });
    this.unsubscribe = undefined;
    this.lastRenderedProjection = undefined;
    this.rendered = undefined;
    this.placementRendered = undefined;
    this.background = undefined;
    this.backgroundGradient = undefined;
    this.backgroundAmbientEffect = undefined;
    this.cameraDrag = null;
    this.pendingPlacement = null;
    this.pendingResearcherFocus = null;
    this.placedItemVisibleWorldBounds.clear();
    this.endingMode = false;
    this.endingPlaybackStarted = false;
    this.endingRemovedPersonIds.clear();
  }

  private configurePlacementRotationInput(): void {
    const rotate = (event: KeyboardEvent) => {
      this.rotateFurniturePlacement(event.repeat);
    };
    this.input.keyboard?.on('keydown-R', rotate);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.input.keyboard?.off('keydown-R', rotate));
  }

  public releasePrimaryPointerGesture(
    pointer: { readonly id: number; readonly downTime: number },
    options: { readonly allowWorldAction: boolean },
  ): void {
    const result = completeOfficePointerGesture({
      gesture: this.cameraDrag,
      pendingPlacement: this.pendingPlacement,
      pointer,
      allowWorldAction: options.allowWorldAction,
    });
    this.cameraDrag = result.gesture;
    this.pendingPlacement = result.pendingPlacement;
    if (result.placementOrigin !== null) this.handlePlacementWorldClick(result.placementOrigin);
  }

  private configureCameraInput(): void {
    this.input.on('wheel', (_pointer: Phaser.Input.Pointer, _objects: unknown, _deltaX: number, deltaY: number) => {
      const camera = this.cameras.main;
      const profile = getSceneRenderQuality(this);
      const logicalZoom = getCameraLogicalZoom(camera, profile);
      setCameraLogicalZoom(
        camera,
        Phaser.Math.Clamp(logicalZoom - deltaY * 0.001, OFFICE_CAMERA_FRAME_CONFIG.minimumZoom, OFFICE_CAMERA_MAX_INTERACTIVE_ZOOM),
        profile,
      );
      this.renderBackground();
      this.renderFurniturePlacementOverlay();
    });
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.button === 0 && pointer.leftButtonDown() && canClaimOfficePointer(this.cameraDrag, pointer)) {
        this.cameraDrag = beginOfficeCameraGesture(pointer);
      }
    });
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.cameraDrag === null) return;
      const moved = moveOfficeCameraGesture(this.cameraDrag, pointer);
      this.cameraDrag = moved.gesture;
      if (moved.gesture === null) this.pendingPlacement = null;
      if (moved.panDelta === null) return;
      const camera = this.cameras.main;
      camera.scrollX -= moved.panDelta.x / camera.zoom;
      camera.scrollY -= moved.panDelta.y / camera.zoom;
    });
    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (pointer.button !== 0) return;
      this.releasePrimaryPointerGesture(pointer, { allowWorldAction: !pointer.wasCanceled });
    });
  }

  private render(display = this.runtime.getDisplayModel(), endingFacilityRebuild = false): void {
    if (this.endingMode && !endingFacilityRebuild) return;
    this.events.emit(SEATED_CHARACTER_HOVER_CLEAR_EVENT);
    this.endingTargets.clear();
    this.placedItemVisibleWorldBounds.clear();
    this.disposeMorningLightTweens();
    this.placementRendered?.destroy(true);
    this.placementRendered = undefined;
    this.rendered?.destroy(true);
    const root = this.add.container(0, 0);
    this.rendered = root;
    this.lastRenderedProjection = this.projectionIdentity(display);
    const facility = display.facilities.find((candidate) => candidate.id === this.activeFacilityId) ?? display.facilities[0];
    if (facility === undefined) return;
    this.activeFacilityId = facility.id;
    const inputPolicy = createOfficeWorldInputPolicy(this.placement !== null);
    const objectSelectionEnabled = inputPolicy.objectSelectionEnabled;
    const runtimeResolution = (this.registry.get(RUNTIME_ASSET_RESOLUTION_KEY) ?? '1x') as RuntimeAssetResolution;
    const visualProductionPackage = this.registry.get(VISUAL_PRODUCTION_PACKAGE_REGISTRY_KEY) as VisualProductionPackage | undefined;
    const facilityTilePackage = this.registry.get(FACILITY_TILE_ATLAS_PACKAGE_REGISTRY_KEY) as FacilityTileAtlasPackage | undefined;
    const personalPcDeskPackage = this.registry.get(PERSONAL_PC_DESK_PACKAGE_REGISTRY_KEY) as PersonalPcDeskPackage | undefined;
    const personalPcDeskR03Activation = this.registry.get(
      PERSONAL_PC_DESK_R03_PROVISIONAL_ACTIVATION_REGISTRY_KEY,
    ) as PersonalPcDeskR03ProvisionalActivation | undefined;
    const characterAppearancePool = this.registry.get(CHARACTER_APPEARANCE_POOL_REGISTRY_KEY) as CharacterAppearancePoolPackage | undefined;
    const characterAppearanceResearchSeat = this.registry.get(CHARACTER_APPEARANCE_RESEARCH_SEAT_REGISTRY_KEY) as CharacterAppearanceResearchSeatPackage | undefined;
    const facilityTileAtlas = facilityTilePackage === undefined
      ? undefined
      : resolveFacilityTileAtlasProjection(facilityTilePackage, facility.visualKey, runtimeResolution);
    const facilityTileLayout = projectFacilityTileLayout(createFacilityTileLayout({
      visualKey: facility.visualKey,
      floorTiles: facility.floorTiles,
      layoutStyle: facilityTileAtlas?.asset.layoutStyle,
      placedItems: facility.placedItems,
    }), FLOOR_ORIGIN);
    if (shouldFrameFacility(this.framedFacilityId, facility.id)) {
      this.frameFacility(facility);
      this.framedFacilityId = facility.id;
    }
    this.backgroundGradient = facility.backgroundGradient;
    this.backgroundAmbientEffect = facility.ambientEffect;
    this.renderBackground();

    if (facilityTileAtlas !== undefined) {
      root.add(createFacilityTileBasePass(facilityTileLayout).map((module) => (
        this.add.image(
          module.worldPosition.x,
          module.worldPosition.y,
          facilityTileAtlas.representation.textureKey,
          module.frame,
        )
          .setDisplayOrigin(facilityTileAtlas.nativeDisplayOrigin[0], facilityTileAtlas.nativeDisplayOrigin[1])
          .setScale(facilityTileAtlas.displayScale)
          .setAlpha(FURNITURE_PLACEMENT_CONTEXT_STYLE.floorAlpha)
      )));
    }
    this.renderWindowMorningLight(
      root,
      facility.ambientEffect,
      facilityTileLayout.rear,
      facilityTileAtlas?.asset.layoutStyle.rightWallWindowPairs[0],
    );
    const fallbackFloor = facilityTileAtlas === undefined
      ? this.add.graphics().setAlpha(FURNITURE_PLACEMENT_CONTEXT_STYLE.floorAlpha)
      : undefined;
    if (fallbackFloor !== undefined) root.add(fallbackFloor);
    for (const tile of facility.floorTiles) {
      const point = tileToIso(tile.x, tile.y, FLOOR_ORIGIN);
      if (fallbackFloor !== undefined) {
        const [top, right, bottom, left] = getIsometricTilePolygon(tile, FLOOR_ORIGIN);
        fallbackFloor.fillStyle(0x254b5d, 1);
        fallbackFloor.fillTriangle(top.x, top.y, right.x, right.y, bottom.x, bottom.y);
        fallbackFloor.fillStyle(0x1b394c, 1);
        fallbackFloor.fillTriangle(top.x, top.y, left.x, left.y, bottom.x, bottom.y);
        fallbackFloor.lineStyle(1, 0x6d95aa, 0.42);
        fallbackFloor.strokeTriangle(top.x, top.y, right.x, right.y, bottom.x, bottom.y);
        fallbackFloor.strokeTriangle(top.x, top.y, left.x, left.y, bottom.x, bottom.y);
      }
      const hitAreaPoints = getIsometricTileHitAreaPolygon();
      const hitArea = new Phaser.Geom.Polygon(hitAreaPoints.flatMap((vertex) => [vertex.x, vertex.y]));
      const zone = this.add.zone(point.x, point.y, ISOMETRIC_PROJECTION.tileWidth, ISOMETRIC_PROJECTION.tileHeight)
        .setInteractive(hitArea, Phaser.Geom.Polygon.Contains);
      bindPlacementTileInput(
        zone,
        () => {
          if (this.placement === null) return;
          const hoverUpdate = createFurniturePlacementHoverUpdate(this.placement, tile);
          if (hoverUpdate === null) return;
          this.placement = { ...this.placement, candidateOrigin: hoverUpdate.candidateOrigin };
          this.hoveredTile = hoverUpdate.hoveredTile;
          this.renderFurniturePlacementOverlay();
        },
        (pointer) => {
          if (this.placement !== null && canClaimOfficePointer(this.cameraDrag, pointer)) {
            this.pendingPlacement = { pointerId: pointer.id, downTime: pointer.downTime, origin: tile };
          }
        },
      );
      root.add(zone);
    }
    const shadowPass = this.add.graphics();
    shadowPass.setAlpha(inputPolicy.placementSurfaceEnabled
      ? FURNITURE_PLACEMENT_CONTEXT_STYLE.worldObjectAlpha
      : 1);
    root.add(shadowPass);
    const worldEntries: {
      readonly key: WorldDepthKey;
      readonly object: WorldEntryGameObject;
      readonly dimDuringPlacement: boolean;
    }[] = [];
    if (facilityTileAtlas !== undefined) {
      for (const module of facilityTileLayout.front) {
        if (module.depthAnchor === undefined) throw new Error(`Front facility module '${module.frame}' is missing its depth anchor.`);
        const image = this.add.image(
          module.worldPosition.x,
          module.worldPosition.y,
          facilityTileAtlas.representation.textureKey,
          module.frame,
        )
          .setDisplayOrigin(facilityTileAtlas.nativeDisplayOrigin[0], facilityTileAtlas.nativeDisplayOrigin[1])
          .setScale(facilityTileAtlas.displayScale);
        const key = createWorldDepthKey(module.depthAnchor, `facility-front:${module.tile.x},${module.tile.y}:${module.frame}`);
        image.setDepth(key.quantizedY);
        worldEntries.push({ key, object: image, dimDuringPlacement: false });
      }
    }
    const runtimePackage = this.registry.get(RESEARCH_SEAT_RUNTIME_PACKAGE_KEY) as ParsedBridgeBayRuntimePackage | undefined;
    const standaloneRuntimePackages = this.registry.get(STANDALONE_RUNTIME_PACKAGE_REGISTRY_KEY) as ParsedStandaloneRuntimePackages | undefined;
    const ambientProjection = visualProductionPackage === undefined ? undefined : createAmbientOfficeProjection({
      facilityVisualKey: facility.visualKey,
      floorTiles: facility.floorTiles,
      placedItems: facility.placedItems,
      researchers: display.workforce.researchers,
    });
    const serverModuleProjections = createServerModuleProjections({
      placedItems: facility.placedItems,
      racks: display.server.racks.filter((rack) => rack.facilityId === facility.id),
      serverTemplates: display.server.serverTemplates,
      installedServers: display.server.installed,
    });
    const bonusIndicatorAnchorByResearcherId = new Map<string, FurnitureBonusIndicatorAnchor>();
    const assignedSeatActorBySeatId = new Map(createAssignedResearchSeatActorProjections({
      placedItems: facility.placedItems,
      researchers: display.workforce.researchers,
    }).map((actor) => [actor.seatItemId, actor] as const));
    const founderWorkstationActor = createFounderWorkstationActorProjection({
      placedItems: facility.placedItems,
    });
    const characterLayer = visualProductionPackage === undefined
      ? undefined
      : resolveCharacterProjection(visualProductionPackage, runtimeResolution);
    if (characterLayer !== undefined) {
      this.registerCharacterAnimations(characterLayer.representation.textureKey, characterLayer.asset.animations);
    }

    for (const item of facility.placedItems) {
      const footprint = item.footprint;
      const base = getIsometricFootprintPolygon(item.origin, footprint, FLOOR_ORIGIN);
      if (
        item.fixtureRole === 'founder-workstation'
        && personalPcDeskR03Activation !== undefined
        && personalPcDeskPackage !== undefined
      ) {
        const position = tileToIso(item.origin.x, item.origin.y, FLOOR_ORIGIN);
        const runtimePackage = personalPcDeskR03Activation.runtimePackage;
        const presentation = resolvePersonalPcDeskR03ActorOnR02FurniturePresentation(
          personalPcDeskPackage,
          runtimePackage,
          runtimeResolution,
          position,
        );
        const preservedFurniture = resolvePersonalPcDeskComposition(personalPcDeskPackage, runtimeResolution);
        const preservedFurniturePixelScale = preservedFurniture.staticLayer.resolution === '1x' ? 1 : 2;
        drawGroundAttachmentShadow(shadowPass, position, {
          ...preservedFurniture.shadow,
          color: Number.parseInt(preservedFurniture.shadow.color.slice(1), 16),
        }, preservedFurniture.origin1x, preservedFurniture.depthAnchor1x);

        const furnitureLayerObjects = [presentation.staticLayer, presentation.chairInLayer].map((layer) => (
          this.add.image(position.x, position.y, layer.key)
            .setDisplayOrigin(
              personalPcDeskPackage.origin1x[0] * preservedFurniturePixelScale,
              personalPcDeskPackage.origin1x[1] * preservedFurniturePixelScale,
            )
            .setScale(layer.displayScale)
        ));
        if (objectSelectionEnabled) {
          this.bindTextureAlphaOfficeObjectSelection(furnitureLayerObjects, {
            kind: 'item', facilityId: facility.id, itemId: item.itemId, label: item.label,
          });
        }

        const founderAppearance = characterAppearancePool === undefined
          ? undefined
          : resolveCharacterAppearanceSitWorkClip(characterAppearancePool, display.workforce.founderAppearanceProfileId, 'back', runtimeResolution);
        const founderActorFrames = founderAppearance?.frames ?? presentation.actorFrames;
        const founderActorPresentation = founderAppearance === undefined
          ? presentation.actorPresentation
          : resolveCharacterAppearanceSitWorkPresentation(founderAppearance, {
              stationWorldPosition: position,
              stationDisplayOrigin1x: personalPcDeskPackage.origin1x,
              stationSeatSurface1x: runtimePackage.actorAttachment.stationSockets1x['seat-surface'],
            }, runtimeResolution);
        const firstActorFrame = founderActorFrames[0]!;
        const actorObject = this.add.sprite(
          founderActorPresentation.worldPosition.x,
          founderActorPresentation.worldPosition.y,
          firstActorFrame.key,
          )
          .setDisplayOrigin(
            founderActorPresentation.nativeDisplayOrigin[0],
            founderActorPresentation.nativeDisplayOrigin[1],
          )
          .setScale(founderActorPresentation.displayScale);
        if (inputPolicy.seatedCharacterHoverEnabled) {
          actorObject.setInteractive({ pixelPerfect: true, alphaTolerance: 16, cursor: 'pointer' });
          this.bindSeatedCharacterHover(actorObject, {
            kind: 'founder',
            displayName: display.workforce.founderDisplayName,
            appearanceProfileId: display.workforce.founderAppearanceProfileId,
            researchPower: display.workforce.founderResearchPower,
          });
        }
        const animation = founderAppearance === undefined
          ? createPersonalPcDeskR03ActorAnimationConfig(presentation)
          : {
            key: `office-character-appearance::${founderAppearance.profile.id}::sit-work::back::${runtimeResolution}`,
            frames: founderActorFrames.map((frame) => ({ key: frame.key })),
            frameRate: 8,
            repeat: -1,
          };
        if (!this.anims.exists(animation.key)) {
          this.anims.create({
            ...animation,
            frames: animation.frames.map((frame) => ({ ...frame })),
          });
        }
        actorObject.play(animation.key);
        this.registerEndingTarget({
          id: `character:${FOUNDER_PERSON_ID}`,
          personId: FOUNDER_PERSON_ID,
          kind: 'seated-character',
          x: founderActorPresentation.worldPosition.x,
          y: founderActorPresentation.worldPosition.y,
        }, actorObject);

        const compositionLayers = createFounderWorkstationComposition(
          { component: 'static', value: furnitureLayerObjects[0]! },
          { component: 'chair-in', value: furnitureLayerObjects[1]! },
          actorObject,
        ).map((entry) => entry.value);
        const composition = this.add.container(0, 0, compositionLayers);
        const compositionDepthAnchor = selectFrontmostResearchSeatDepthAnchor([
          { worldDepthAnchor: presentation.worldCompositionDepthAnchor },
          founderActorPresentation,
        ]);
        const key = createWorldDepthKey(
          compositionDepthAnchor,
          `item:${item.itemId}:founder-workstation:r03-provisional`,
        );
        composition.setDepth(key.quantizedY);
        this.registerEndingTarget({
          id: `item:${item.itemId}`,
          kind: 'furniture',
          x: presentation.worldCompositionDepthAnchor.x,
          y: presentation.worldCompositionDepthAnchor.y,
        }, furnitureLayerObjects);
        worldEntries.push({ key, object: composition, dimDuringPlacement: true });
        continue;
      }
      if (item.fixtureRole === 'founder-workstation' && personalPcDeskPackage !== undefined) {
        const position = tileToIso(item.origin.x, item.origin.y, FLOOR_ORIGIN);
        const layers = resolvePersonalPcDeskComposition(personalPcDeskPackage, runtimeResolution);
        const pixelScale = layers.staticLayer.resolution === '1x' ? 1 : 2;
        const projection = createProductionPlaceableProjection(position, {
          origin1x: personalPcDeskPackage.origin1x,
          hitPolygon1x: personalPcDeskPackage.hitPolygon1x,
          depthAnchor1x: personalPcDeskPackage.depthAnchor1x,
        }, pixelScale);
        drawGroundAttachmentShadow(shadowPass, position, {
          ...layers.shadow,
          color: Number.parseInt(layers.shadow.color.slice(1), 16),
        }, layers.origin1x, layers.depthAnchor1x);

        const furnitureLayerObjects = [layers.staticLayer, layers.chairInLayer].map((layer) => (
          this.add.image(position.x, position.y, layer.key)
            .setDisplayOrigin(
              personalPcDeskPackage.origin1x[0] * pixelScale,
              personalPcDeskPackage.origin1x[1] * pixelScale,
            )
            .setScale(layer.displayScale)
        ));
        if (objectSelectionEnabled) {
          this.bindTextureAlphaOfficeObjectSelection(furnitureLayerObjects, {
            kind: 'item', facilityId: facility.id, itemId: item.itemId, label: item.label,
          });
        }

        let actorObject: Phaser.GameObjects.Sprite | null = null;
        let actorPresentation: ReturnType<typeof createFounderWorkstationActorPresentation> | null = null;
        if (
          characterLayer !== undefined
          && founderWorkstationActor?.workstationItemId === item.itemId
        ) {
          actorPresentation = createFounderWorkstationActorPresentation(
            position,
            layers.actorAttachment,
            characterLayer.asset.framePixels1x,
            characterLayer.representation.pixelScale,
          );
          actorObject = this.add.sprite(
            actorPresentation.worldPosition.x,
            actorPresentation.worldPosition.y,
            characterLayer.representation.textureKey,
          )
            .setDisplayOrigin(
              actorPresentation.nativeDisplayOrigin[0],
              actorPresentation.nativeDisplayOrigin[1],
            )
            .setScale(actorPresentation.displayScale);
          if (inputPolicy.seatedCharacterHoverEnabled) {
            actorObject.setInteractive({ pixelPerfect: true, alphaTolerance: 16, cursor: 'pointer' });
            this.bindSeatedCharacterHover(actorObject, {
              kind: 'founder',
              displayName: display.workforce.founderDisplayName,
              appearanceProfileId: display.workforce.founderAppearanceProfileId,
              researchPower: display.workforce.founderResearchPower,
            });
          }
          actorObject.play(createCharacterAnimationKey(
            characterLayer.representation.textureKey,
            actorPresentation.direction,
            actorPresentation.state,
          ));
          this.registerEndingTarget({
            id: `character:${FOUNDER_PERSON_ID}`,
            personId: FOUNDER_PERSON_ID,
            kind: 'seated-character',
            x: actorPresentation.worldPosition.x,
            y: actorPresentation.worldPosition.y,
          }, actorObject);
        }

        const compositionLayers = actorObject === null
          ? furnitureLayerObjects
          : createFounderWorkstationComposition(
              { component: 'static', value: furnitureLayerObjects[0]! },
              { component: 'chair-in', value: furnitureLayerObjects[1]! },
              actorObject,
            ).map((entry) => entry.value);
        const composition = this.add.container(0, 0, compositionLayers);
        const depthAnchor = actorPresentation === null
          ? projection.worldDepthAnchor
          : selectFrontmostResearchSeatDepthAnchor([projection, actorPresentation]);
        const key = createWorldDepthKey(depthAnchor, `item:${item.itemId}:founder-workstation`);
        composition.setDepth(key.quantizedY);
        this.registerEndingTarget({
          id: `item:${item.itemId}`,
          kind: 'furniture',
          x: projection.worldDepthAnchor.x,
          y: projection.worldDepthAnchor.y,
        }, furnitureLayerObjects);
        worldEntries.push({ key, object: composition, dimDuringPlacement: true });
        continue;
      }
      if (isResearchSeatItem(item) && runtimePackage !== undefined) {
        const position = tileToIso(item.origin.x, item.origin.y, FLOOR_ORIGIN);
        const layers = resolveBridgeBayEmptySeatLayers(runtimePackage, runtimeResolution, item.orientation);
        const furnitureLayerObjects: Phaser.GameObjects.Image[] = [];
        let actorObject: Phaser.GameObjects.Sprite | null = null;
        let actorPresentation: ReturnType<typeof createResearchSeatActorPresentation> | null = null;
        const layerProjections: ReturnType<typeof createResearchSeatProjection>[] = [];
        for (const [layerIndex, layer] of layers.entries()) {
          const projection = createResearchSeatProjection(position, layer.metadata, runtimeResolution);
          layerProjections.push(projection);
          drawGroundAttachmentShadow(
            shadowPass,
            position,
            layer.metadata.shadow,
            layer.metadata.pixelAuthoritativeOrigin1x,
            visibleSupportPoint(layer.metadata.visibleBoundsPixels1x),
          );
          const image = this.add.image(position.x, position.y, layer.representation.texture_key)
            .setDisplayOrigin(projection.nativeDisplayOrigin[0], projection.nativeDisplayOrigin[1])
            .setScale(layer.displayScale);
          if (objectSelectionEnabled) {
            const hitArea = new Phaser.Geom.Polygon(projection.nativeHitPolygon.flatMap(([x, y]) => [x, y]));
            image.setInteractive(hitArea, Phaser.Geom.Polygon.Contains);
            image.input!.cursor = 'pointer';
            this.bindOfficeObjectSelection(image, { kind: 'item', facilityId: facility.id, itemId: item.itemId, label: item.label });
          }
          furnitureLayerObjects.push(image);

          // Staff C is independent visual production, not approval of a Bridge six-state composition.
          if (layerIndex === 0 && (characterAppearanceResearchSeat !== undefined || characterLayer !== undefined)) {
            const actor = assignedSeatActorBySeatId.get(item.itemId);
            if (actor !== undefined) {
              const legacyPresentation = characterLayer === undefined ? null : createResearchSeatActorPresentation(
                position,
                actor.orientation,
                characterLayer.asset.framePixels1x,
                characterLayer.representation.pixelScale,
              );
              const researcher = display.workforce.researchers.find((candidate) => candidate.id === actor.researcherId);
              if (researcher === undefined) {
                throw new Error(`Missing researcher display '${actor.researcherId}'.`);
              }
              const appearanceClip = characterAppearanceResearchSeat === undefined
                ? undefined
                : resolveCharacterAppearanceResearchSeatClip(characterAppearanceResearchSeat, researcher.appearanceProfileId, actor.orientation, runtimeResolution);
              if (appearanceClip === undefined && (legacyPresentation === null || characterLayer === undefined)) continue;
              const firstAppearanceFrame = appearanceClip?.frames[0];
              if (appearanceClip !== undefined && firstAppearanceFrame === undefined) {
                throw new Error(`Missing first ${actor.orientation} sit-work appearance frame for '${researcher.appearanceProfileId}'.`);
              }
              const presentation = appearanceClip === undefined ? legacyPresentation! : {
                ...resolveCharacterAppearanceResearchSeatPresentation(appearanceClip, position, runtimeResolution),
                nativeHitArea: createCharacterHitArea(
                  [
                    firstAppearanceFrame!.dimensions[0] / firstAppearanceFrame!.pixelScale,
                    firstAppearanceFrame!.dimensions[1] / firstAppearanceFrame!.pixelScale,
                  ],
                  firstAppearanceFrame!.pixelScale,
                ),
              };
              actorPresentation = presentation;
              const sprite = this.add.sprite(
                presentation.worldPosition.x,
                presentation.worldPosition.y,
                firstAppearanceFrame?.key ?? characterLayer!.representation.textureKey,
              )
                .setDisplayOrigin(presentation.nativeDisplayOrigin[0], presentation.nativeDisplayOrigin[1])
                .setScale(presentation.displayScale);
              if (appearanceClip === undefined) {
                sprite.play(createCharacterAnimationKey(characterLayer!.representation.textureKey, presentation.direction, presentation.state));
              } else {
                const animation = createCharacterAppearanceResearchSeatAnimationConfig(appearanceClip, runtimeResolution);
                if (!this.anims.exists(animation.key)) this.anims.create({ ...animation, frames: animation.frames.map((frame) => ({ ...frame })) });
                sprite.play(animation.key);
              }
              if (inputPolicy.seatedCharacterHoverEnabled) {
                const bounds = presentation.nativeHitArea;
                sprite.setInteractive(
                  new Phaser.Geom.Rectangle(bounds.x, bounds.y, bounds.width, bounds.height),
                  Phaser.Geom.Rectangle.Contains,
                );
                sprite.input!.cursor = 'pointer';
                this.bindSeatedCharacterHover(sprite, {
                  kind: 'researcher',
                  displayName: researcher.displayName,
                  appearanceProfileId: researcher.appearanceProfileId,
                  rank: researcher.rank,
                  researchPower: researcher.researchPower,
                  monthlySalary: researcher.monthlySalary,
                });
              }
              if (objectSelectionEnabled) {
                this.bindOfficeObjectSelection(sprite, {
                  kind: 'researcher',
                  facilityId: facility.id,
                  itemId: actor.seatItemId,
                  researcherId: actor.researcherId,
                  label: researcher.displayName,
                });
              }
              actorObject = sprite;
              const endingTargetId = `character:researcher:${actor.researcherId}`;
              bonusIndicatorAnchorByResearcherId.set(actor.researcherId, {
                researcherId: actor.researcherId,
                x: presentation.worldPosition.x,
                y: presentation.worldPosition.y,
                endingTargetId,
              });
              this.registerEndingTarget({
                id: endingTargetId,
                personId: actor.researcherId,
                kind: 'seated-character',
                x: presentation.worldPosition.x,
                y: presentation.worldPosition.y,
              }, sprite);
            }
          }
        }
        this.placedItemVisibleWorldBounds.set(item.itemId, layers.map((layer) => (
          createAnchoredVisibleWorldRectangle({
            worldAnchor: position,
            pixelAuthoritativeOrigin1x: layer.metadata.pixelAuthoritativeOrigin1x,
            visibleBoundsPixels1x: layer.metadata.visibleBoundsPixels1x,
          })
        )));
        const layerObjects = createApprovedResearchSeatComposition([
          { component: layers[0].component, value: furnitureLayerObjects[0]! },
          { component: layers[1].component, value: furnitureLayerObjects[1]! },
        ], actorObject).map((entry) => entry.value);
        const composition = this.add.container(0, 0, layerObjects);
        const compositionDepthAnchor = selectFrontmostResearchSeatDepthAnchor([
          ...layerProjections,
          ...(actorPresentation === null ? [] : [actorPresentation]),
        ]);
        const key = createWorldDepthKey(compositionDepthAnchor, `item:${item.itemId}:bridge-bay`);
        composition.setDepth(key.quantizedY);
        this.registerEndingTarget({
          id: `item:${item.itemId}`,
          kind: endingTargetKindForPlacedItem(item.kind),
          x: compositionDepthAnchor.x,
          y: compositionDepthAnchor.y,
        }, furnitureLayerObjects);
        worldEntries.push({ key, object: composition, dimDuringPlacement: true });
        continue;
      }

      if (standaloneRuntimePackages?.byVisualKey[item.visualKey] !== undefined) {
        const position = tileToIso(item.origin.x, item.origin.y, FLOOR_ORIGIN);
        const layer = resolveStandaloneRuntimeProjection(
          standaloneRuntimePackages,
          item.visualKey,
          item.orientation,
          runtimeResolution,
        );
        const projection = createResearchSeatProjection(position, layer.metadata, runtimeResolution);
        if (layer.metadata.shadow.enabled) {
          drawGroundAttachmentShadow(
            shadowPass,
            position,
            layer.metadata.shadow,
            layer.metadata.pixelAuthoritativeOrigin1x,
            visibleSupportPoint(layer.metadata.visibleBoundsPixels1x),
          );
        }
        const image = this.add.image(position.x, position.y, layer.representation.texture_key)
          .setDisplayOrigin(projection.nativeDisplayOrigin[0], projection.nativeDisplayOrigin[1])
          .setScale(layer.displayScale);
        this.placedItemVisibleWorldBounds.set(item.itemId, [createAnchoredVisibleWorldRectangle({
          worldAnchor: position,
          pixelAuthoritativeOrigin1x: layer.metadata.pixelAuthoritativeOrigin1x,
          visibleBoundsPixels1x: layer.metadata.visibleBoundsPixels1x,
        })]);
        if (objectSelectionEnabled) {
          const hitArea = new Phaser.Geom.Polygon(projection.nativeHitPolygon.flatMap(([x, y]) => [x, y]));
          image.setInteractive(hitArea, Phaser.Geom.Polygon.Contains);
          image.input!.cursor = 'pointer';
          this.bindOfficeObjectSelection(image, { kind: 'item', facilityId: facility.id, itemId: item.itemId, label: item.label });
        }
        const rackSelection = objectSelectionEnabled
          ? { kind: 'item' as const, facilityId: facility.id, itemId: item.itemId, label: item.label }
          : undefined;
        const foregroundLayer = item.kind === 'server-rack'
          ? resolveStandaloneRackForegroundProjection(
              standaloneRuntimePackages,
              item.visualKey,
              item.orientation,
              runtimeResolution,
            )
          : undefined;
        const foregroundImage = foregroundLayer === undefined
          ? undefined
          : this.add.image(position.x, position.y, foregroundLayer.representation.texture_key)
              .setDisplayOrigin(projection.nativeDisplayOrigin[0], projection.nativeDisplayOrigin[1])
              .setScale(foregroundLayer.displayScale);
        const itemLayers: Phaser.GameObjects.Image[] = [
          image,
          ...this.createServerModuleImages(
            position,
            item.itemId,
            item.visualKey,
            item.orientation,
            serverModuleProjections,
            layer.rackMount?.mountBays1x ?? [],
            layer.rackMount?.capacityU,
            visualProductionPackage,
            runtimeResolution,
            rackSelection,
          ),
        ];
        if (foregroundImage !== undefined) itemLayers.push(foregroundImage);
        const itemContainer = this.add.container(0, 0, itemLayers);
        const key = createWorldDepthKey(projection.worldDepthAnchor, `item:${item.itemId}:standalone-runtime`);
        itemContainer.setDepth(key.quantizedY);
        this.registerEndingTarget({
          id: `item:${item.itemId}`,
          kind: endingTargetKindForPlacedItem(item.kind),
          x: projection.worldDepthAnchor.x,
          y: projection.worldDepthAnchor.y,
        }, image);
        worldEntries.push({ key, object: itemContainer, dimDuringPlacement: true });
        continue;
      }

      if (visualProductionPackage?.placeablesByVisualKey[item.visualKey] !== undefined) {
        const position = tileToIso(item.origin.x, item.origin.y, FLOOR_ORIGIN);
        const layer = resolvePlaceableProjection(
          visualProductionPackage,
          item.visualKey,
          item.orientation,
          runtimeResolution,
        );
        const projection = createProductionPlaceableProjection(
          position,
          layer.orientation,
          layer.representation.pixelScale,
        );
        drawProductionPlaceableShadow(shadowPass, position, layer.orientation);
        const image = this.add.image(position.x, position.y, layer.representation.textureKey)
          .setDisplayOrigin(projection.nativeDisplayOrigin[0], projection.nativeDisplayOrigin[1])
          .setScale(layer.displayScale);
        this.placedItemVisibleWorldBounds.set(item.itemId, [createAnchoredVisibleWorldRectangle({
          worldAnchor: position,
          pixelAuthoritativeOrigin1x: layer.orientation.origin1x,
          visibleBoundsPixels1x: layer.orientation.visibleBoundsPixels1x,
        })]);
        if (objectSelectionEnabled) {
          this.bindTextureAlphaOfficeObjectSelection([image], {
            kind: 'item', facilityId: facility.id, itemId: item.itemId, label: item.label,
          });
        }
        const rackSelection = objectSelectionEnabled
          ? { kind: 'item' as const, facilityId: facility.id, itemId: item.itemId, label: item.label }
          : undefined;
        const foregroundLayer = item.kind === 'server-rack'
          ? resolvePlaceableRackForegroundProjection(
              visualProductionPackage,
              item.visualKey,
              item.orientation,
              runtimeResolution,
            )
          : undefined;
        const foregroundImage = foregroundLayer === undefined
          ? undefined
          : this.add.image(position.x, position.y, foregroundLayer.representation.textureKey)
              .setDisplayOrigin(projection.nativeDisplayOrigin[0], projection.nativeDisplayOrigin[1])
              .setScale(foregroundLayer.displayScale);
        const itemLayers: Phaser.GameObjects.Image[] = [
          image,
          ...this.createServerModuleImages(
            position,
            item.itemId,
            item.visualKey,
            item.orientation,
            serverModuleProjections,
            layer.orientation.mountBays1x ?? [],
            undefined,
            visualProductionPackage,
            runtimeResolution,
            rackSelection,
          ),
        ];
        if (foregroundImage !== undefined) itemLayers.push(foregroundImage);
        const itemContainer = this.add.container(0, 0, itemLayers);
        const key = createWorldDepthKey(projection.worldDepthAnchor, `item:${item.itemId}:visual-production`);
        itemContainer.setDepth(key.quantizedY);
        this.registerEndingTarget({
          id: `item:${item.itemId}`,
          kind: endingTargetKindForPlacedItem(item.kind),
          x: projection.worldDepthAnchor.x,
          y: projection.worldDepthAnchor.y,
        }, image);
        worldEntries.push({ key, object: itemContainer, dimDuringPlacement: true });
        continue;
      }

      const itemContainer = this.add.container(0, 0);
      const objectHeight = item.render.height;
      const top = base.map((point) => ({ x: point.x, y: point.y - objectHeight }));
      const color = item.render.color;
      const object = this.add.graphics();
      object.fillStyle(0x263a49, 0.98);
      fillPolygon(object, [top[1], base[1], base[2], top[2]]);
      object.fillStyle(0x1d2e3a, 0.98);
      fillPolygon(object, [top[2], base[2], base[3], top[3]]);
      object.fillStyle(color, 0.98);
      fillPolygon(object, top);
      object.lineStyle(2, 0xe0efff, 0.62);
      strokePolygon(object, top);
      itemContainer.add(object);

      if (objectSelectionEnabled) {
        const silhouette = getIsometricPrismSilhouette(base, objectHeight);
        const bounds = getPolygonBounds(silhouette);
        const hitArea = new Phaser.Geom.Polygon(silhouette.flatMap((point) => [point.x - bounds.x, point.y - bounds.y]));
        const zone = this.add.zone(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2, bounds.width, bounds.height)
          .setInteractive(hitArea, Phaser.Geom.Polygon.Contains);
        zone.input!.cursor = 'pointer';
        this.bindOfficeObjectSelection(zone, { kind: 'item', facilityId: facility.id, itemId: item.itemId, label: item.label });
        itemContainer.add(zone);
      }

      const point = polygonCenter(top);
      const label = this.add.text(point.x, point.y, item.label, { fontFamily: UI_THEME.typography.fontFamily, fontSize: '10px', color: '#ffffff' }).setOrigin(0.5);
      itemContainer.add(label);
      const key = createWorldDepthKey(base[2], `item:${item.itemId}`);
      itemContainer.setDepth(key.quantizedY);
      this.registerEndingTarget({
        id: `item:${item.itemId}`,
        kind: endingTargetKindForPlacedItem(item.kind),
        x: base[2].x,
        y: base[2].y,
      }, itemContainer);
      worldEntries.push({ key, object: itemContainer, dimDuringPlacement: true });
    }

    if (visualProductionPackage !== undefined && ambientProjection !== undefined && characterLayer !== undefined) {
      for (const character of ambientProjection.characters) {
        const point = tileToIso(character.tile.x, character.tile.y, FLOOR_ORIGIN);
        const characterShadow = this.add.graphics()
          .setPosition(point.x, point.y)
          .setAlpha(inputPolicy.placementSurfaceEnabled
            ? FURNITURE_PLACEMENT_CONTEXT_STYLE.worldObjectAlpha
            : 1);
        drawCharacterShadow(characterShadow, { x: 0, y: 0 });
        root.add(characterShadow);
        const sprite = this.add.sprite(point.x, point.y, characterLayer.representation.textureKey)
          .setDisplayOrigin(
            characterLayer.asset.framePixels1x[0] * characterLayer.representation.pixelScale * 0.5,
            characterLayer.asset.framePixels1x[1] * characterLayer.representation.pixelScale * FIRST_PASS_CHARACTER_GROUND_LINE_RATIO,
          )
          .setScale(characterLayer.displayScale);
        sprite.play(createCharacterAnimationKey(characterLayer.representation.textureKey, character.direction, character.state));
        const researcher = character.kind === 'researcher'
          ? display.workforce.researchers.find((candidate) => candidate.id === character.id)
          : undefined;
        if (character.kind === 'researcher' && researcher === undefined) {
          throw new Error(`Missing researcher display '${character.id}'.`);
        }
        if (objectSelectionEnabled && researcher !== undefined) {
          const bounds = createCharacterHitArea(characterLayer.asset.framePixels1x, characterLayer.representation.pixelScale);
          sprite.setInteractive(new Phaser.Geom.Rectangle(bounds.x, bounds.y, bounds.width, bounds.height), Phaser.Geom.Rectangle.Contains);
          sprite.input!.cursor = 'pointer';
          this.bindOfficeObjectSelection(sprite, {
            kind: 'researcher',
            facilityId: facility.id,
            itemId: researcher.assignment?.seatItemId,
            researcherId: character.id,
            label: researcher.displayName,
          });
        }
        const endingTargetId = `ambient-character:${character.kind}:${character.id}`;
        if (researcher !== undefined && !bonusIndicatorAnchorByResearcherId.has(researcher.id)) {
          bonusIndicatorAnchorByResearcherId.set(researcher.id, {
            researcherId: researcher.id,
            x: point.x,
            y: point.y,
            endingTargetId,
          });
        }
        const characterContainer = this.add.container(0, 0, sprite);
        const key = createWorldDepthKey(point, `character:${character.id}`);
        characterContainer.setDepth(key.quantizedY);
        this.registerEndingTarget({
          id: endingTargetId,
          personId: character.id,
          kind: 'ambient-character',
          x: point.x,
          y: point.y,
        }, [characterShadow, characterContainer]);
        worldEntries.push({ key, object: characterContainer, dimDuringPlacement: true });
      }
    } else {
      for (const researcher of display.workforce.researchers) {
        const seat = researcher.assignment === null ? undefined : facility.placedItems.find((item) => item.itemId === researcher.assignment?.seatItemId);
        if (seat === undefined) continue;
        const point = tileToIso(seat.origin.x, seat.origin.y, FLOOR_ORIGIN);
        const employee = this.add.circle(
          point.x + FALLBACK_RESEARCHER_PRESENTATION.centerOffset.x,
          point.y + FALLBACK_RESEARCHER_PRESENTATION.centerOffset.y,
          FALLBACK_RESEARCHER_PRESENTATION.radius,
          FALLBACK_RESEARCHER_PRESENTATION.fillColor,
          1,
        )
          .setStrokeStyle(
            FALLBACK_RESEARCHER_PRESENTATION.stroke.width,
            FALLBACK_RESEARCHER_PRESENTATION.stroke.color,
            FALLBACK_RESEARCHER_PRESENTATION.stroke.alpha,
          );
        if (inputPolicy.seatedCharacterHoverEnabled) {
          employee.setInteractive({ useHandCursor: true });
          this.bindSeatedCharacterHover(employee, {
            kind: 'researcher',
            displayName: researcher.displayName,
            appearanceProfileId: researcher.appearanceProfileId,
            rank: researcher.rank,
            researchPower: researcher.researchPower,
            monthlySalary: researcher.monthlySalary,
          });
        }
        if (objectSelectionEnabled) {
          this.bindOfficeObjectSelection(employee, { kind: 'researcher', facilityId: facility.id, itemId: researcher.assignment?.seatItemId, researcherId: researcher.id, label: researcher.displayName });
        }
        const endingTargetId = `character:researcher:${researcher.id}`;
        bonusIndicatorAnchorByResearcherId.set(researcher.id, {
          researcherId: researcher.id,
          x: point.x,
          y: point.y,
          endingTargetId,
        });
        const employeeContainer = this.add.container(0, 0, employee);
        const depthAnchor = {
          x: point.x + FALLBACK_RESEARCHER_PRESENTATION.depthAnchorOffset.x,
          y: point.y + FALLBACK_RESEARCHER_PRESENTATION.depthAnchorOffset.y,
        };
        const key = createWorldDepthKey(depthAnchor, `researcher:${researcher.id}`);
        employeeContainer.setDepth(key.quantizedY);
        this.registerEndingTarget({
          id: endingTargetId,
          personId: researcher.id,
          kind: 'seated-character',
          x: depthAnchor.x,
          y: depthAnchor.y,
        }, employeeContainer);
        worldEntries.push({ key, object: employeeContainer, dimDuringPlacement: true });
      }
    }

    worldEntries.sort((left, right) => compareWorldDepth(left.key, right.key));
    const worldObjectAlpha = inputPolicy.placementSurfaceEnabled
      ? FURNITURE_PLACEMENT_CONTEXT_STYLE.worldObjectAlpha
      : 1;
    root.add(worldEntries.map((entry) => entry.object.setAlpha(
      entry.dimDuringPlacement ? worldObjectAlpha : 1,
    )));

    this.renderFurnitureBonusIndicators(root, createFurnitureBonusIndicatorPresentation({
      boostedResearcherIds: display.workforce.nearbyFurnitureBoostedResearcherIds,
      anchors: [...bonusIndicatorAnchorByResearcherId.values()],
      hiddenResearcherIds: [...this.endingRemovedPersonIds],
    }));
    applyTextRenderQuality(root, getSceneRenderQuality(this));
    this.renderFurniturePlacementOverlay(display, facility);
  }

  private renderFurniturePlacementOverlay(
    display = this.runtime.getDisplayModel(),
    renderedFacility?: OfficeGameDisplayModel['facilities'][number],
  ): void {
    this.placementRendered?.destroy(true);
    this.placementRendered = undefined;
    if (this.endingMode || this.placement === null) return;

    const facility = renderedFacility
      ?? display.facilities.find((candidate) => candidate.id === this.activeFacilityId)
      ?? display.facilities[0];
    if (facility === undefined) return;
    const placement = this.placement;
    const placementPreviewOrigin = placement.candidateOrigin ?? this.hoveredTile;
    const selectedPlacementItem = display.purchasableItems.find(
      (item) => item.definitionId === placement.definitionId,
    );
    if (placementPreviewOrigin === null || selectedPlacementItem === undefined) return;

    const movingPlacedItem = placement.mode === 'move'
      ? display.facilities
          .flatMap((candidate) => candidate.placedItems)
          .find((item) => item.itemId === placement.itemId)
      : undefined;
    const placementFootprint = getOrientedFootprint(
      selectedPlacementItem.footprint,
      placement.orientation,
    );
    const validOrigins = placement.mode === 'purchase'
      ? facility.validPlacementOriginsByDefinitionIdAndOrientation[placement.definitionId]?.[placement.orientation] ?? []
      : facility.validPlacementOriginsByItemIdAndOrientation[placement.itemId]?.[placement.orientation] ?? [];
    const placementPresentation = createFurniturePlacementPresentation({
      mode: placement.mode,
      itemKind: selectedPlacementItem.kind,
      origin: placementPreviewOrigin,
      validOrigins,
      candidateSelected: placement.candidateOrigin !== null,
      canRotate: isRotatableEquipmentKind(selectedPlacementItem.kind),
      canSell: movingPlacedItem?.canSell === true,
      sellBlocked: display.workforce.researchers.some(
        (researcher) => researcher.assignment?.seatItemId === movingPlacedItem?.itemId,
      ) || display.server.installed.some(
        (server) => server.rackItemId === movingPlacedItem?.itemId,
      ),
    });
    const root = this.add.container(0, 0).setDepth(FURNITURE_PLACEMENT_OVERLAY_DEPTH);
    this.placementRendered = root;

    const selectedWorkforceEffect = selectedPlacementItem.workforceEffect;
    if (selectedWorkforceEffect?.type === 'research-bonus') {
      const furnitureBonusPreview = createFurnitureBonusPreview({
        floorTiles: facility.floorTiles,
        candidate: {
          origin: placementPreviewOrigin,
          footprint: placementFootprint,
          distance: selectedWorkforceEffect.distance,
          rangeTiles: selectedWorkforceEffect.rangeTiles,
        },
      });
      this.renderFurnitureBonusRange(root, furnitureBonusPreview.rangeTiles);
    }

    const footprintPolygon = getIsometricFootprintPolygon(
      placementPreviewOrigin,
      placementFootprint,
      FLOOR_ORIGIN,
    );
    const marker = this.add.graphics().setAlpha(FURNITURE_PLACEMENT_CONTEXT_STYLE.previewAlpha);
    marker.fillStyle(placementPresentation.overlayFill, 0.62);
    fillPolygon(marker, footprintPolygon);
    marker.lineStyle(2, placementPresentation.overlayStroke, 0.9);
    strokePolygon(marker, footprintPolygon);
    root.add(marker);

    if (selectedPlacementItem.kind === 'furniture' || selectedPlacementItem.kind === 'server-rack') {
      const runtimeResolution = (this.registry.get(RUNTIME_ASSET_RESOLUTION_KEY) ?? '1x') as RuntimeAssetResolution;
      const previewObjects = this.createFurniturePlacementPreview({
        item: selectedPlacementItem,
        origin: placementPreviewOrigin,
        orientation: placement.orientation,
        footprint: placementFootprint,
        tint: placementPresentation.tint,
        runtimeResolution,
        runtimePackage: this.registry.get(RESEARCH_SEAT_RUNTIME_PACKAGE_KEY) as ParsedBridgeBayRuntimePackage | undefined,
        standaloneRuntimePackages: this.registry.get(STANDALONE_RUNTIME_PACKAGE_REGISTRY_KEY) as ParsedStandaloneRuntimePackages | undefined,
        visualProductionPackage: this.registry.get(VISUAL_PRODUCTION_PACKAGE_REGISTRY_KEY) as VisualProductionPackage | undefined,
      });
      for (const preview of previewObjects) {
        preview.object.setAlpha(FURNITURE_PLACEMENT_CONTEXT_STYLE.previewAlpha);
      }
      root.add(previewObjects.map((preview) => preview.object));
      if (placementPresentation.actions.length > 0) {
        this.renderFurniturePlacementControls(
          root,
          footprintPolygon,
          previewObjects,
          placementPresentation.actions,
        );
      }
    }
    applyTextRenderQuality(root, getSceneRenderQuality(this));
  }

  private projectionIdentity(display: OfficeGameDisplayModel): OfficeProjectionIdentity {
    return {
      facilities: display.facilities,
      researchers: display.workforce.researchers,
      installedServers: display.server.installed,
    };
  }

  private frameFacility(facility: OfficeGameDisplayModel['facilities'][number]): void {
    const tileXs = facility.floorTiles.map((tile) => tile.x);
    const tileYs = facility.floorTiles.map((tile) => tile.y);
    const footprint = {
      width: tileXs.length === 0 ? 1 : Math.max(...tileXs) - Math.min(...tileXs) + 1,
      height: tileYs.length === 0 ? 1 : Math.max(...tileYs) - Math.min(...tileYs) + 1,
    };
    const frame = createOfficeCameraFrame({
      footprint,
      floorOrigin: FLOOR_ORIGIN,
      viewport: { width: GAME_WIDTH, height: GAME_HEIGHT },
    });
    const camera = this.cameras.main;
    const profile = getSceneRenderQuality(this);
    camera.setBounds(frame.cameraBounds.x, frame.cameraBounds.y, frame.cameraBounds.width, frame.cameraBounds.height);
    setCameraLogicalZoom(camera, frame.zoom, profile);
    setCameraLogicalScroll(camera, frame.scroll.x, frame.scroll.y, profile);
  }

  private renderBackground(): void {
    if (this.backgroundGradient === undefined) {
      this.disposeSpaceStarfield();
      return;
    }
    const profile = getSceneRenderQuality(this);
    const presentation = createOfficeBackgroundPresentation(
      this.backgroundGradient,
      { width: GAME_WIDTH, height: GAME_HEIGHT },
      getCameraLogicalZoom(this.cameras.main, profile),
    );
    const background = this.background ?? this.add.graphics().setScrollFactor(0).setDepth(-2);
    this.background = background;
    const fixedOffset = getFixedLogicalViewportOffset(profile);
    background.setPosition(fixedOffset.x, fixedOffset.y);
    background.clear();
    background.fillGradientStyle(
      presentation.gradient.topLeft,
      presentation.gradient.topRight,
      presentation.gradient.bottomLeft,
      presentation.gradient.bottomRight,
      1,
      1,
      1,
      1,
    );
    background.fillRect(
      presentation.bounds.x,
      presentation.bounds.y,
      presentation.bounds.width,
      presentation.bounds.height,
    );
    this.renderSpaceStarfield(profile);
  }

  private renderSpaceStarfield(profile: ReturnType<typeof getSceneRenderQuality>): void {
    const presentation = createSpaceStarfieldPresentation({
      ambientEffect: this.backgroundAmbientEffect,
      viewport: { width: GAME_WIDTH, height: GAME_HEIGHT },
      zoom: getCameraLogicalZoom(this.cameras.main, profile),
    });
    if (presentation === null) {
      this.disposeSpaceStarfield();
      return;
    }
    this.ensureSpaceStarTexture();
    const fixedOffset = getFixedLogicalViewportOffset(profile);
    const particleX = { min: presentation.bounds.x, max: presentation.bounds.x + presentation.bounds.width };
    const particleY = { min: presentation.bounds.y, max: presentation.bounds.y + presentation.bounds.height };
    if (this.spaceStarfield !== undefined) {
      this.spaceStarfield.setPosition(fixedOffset.x, fixedOffset.y);
      this.spaceStarfield.particleX = particleX;
      this.spaceStarfield.particleY = particleY;
      return;
    }
    this.spaceStarfield = this.add.particles(
      fixedOffset.x,
      fixedOffset.y,
      SPACE_STARFIELD_CONFIG.texture.key,
      {
        x: particleX,
        y: particleY,
        speedX: presentation.driftX,
        speedY: presentation.driftY,
        lifespan: presentation.lifespanMs,
        frequency: presentation.frequencyMs,
        maxAliveParticles: presentation.maxAliveParticles,
        quantity: 1,
        scale: presentation.scale,
        alpha: { values: [...presentation.alphaValues], interpolation: presentation.alphaInterpolation },
        tint: [...presentation.tints],
        blendMode: Phaser.BlendModes.ADD,
        advance: presentation.prewarmMs,
      },
    ).setScrollFactor(0).setDepth(-1);
  }

  private ensureSpaceStarTexture(): void {
    const config = SPACE_STARFIELD_CONFIG.texture;
    if (this.textures.exists(config.key)) return;
    const center = config.size / 2;
    const texture = this.make.graphics({ x: 0, y: 0 }, false);
    texture.fillStyle(config.glowColor, 0.34);
    texture.fillCircle(center, center, center - 1);
    texture.lineStyle(1, config.coreColor, 0.78);
    texture.lineBetween(center, 1, center, config.size - 1);
    texture.lineBetween(1, center, config.size - 1, center);
    texture.fillStyle(config.coreColor, 1);
    texture.fillCircle(center, center, 1.4);
    texture.generateTexture(config.key, config.size, config.size);
    texture.destroy();
  }

  private disposeSpaceStarfield(): void {
    this.spaceStarfield?.destroy();
    this.spaceStarfield = undefined;
  }

  private createServerModuleImages(
    rackPosition: IsoPoint,
    rackItemId: string,
    rackVisualKey: string,
    rackOrientation: FurnitureOrientation,
    modules: readonly ServerModuleProjection[],
    mountBays1x: readonly RackMountBayManifestEntry[],
    authoredMountCapacityU: number | undefined,
    visualProductionPackage: VisualProductionPackage | undefined,
    runtimeResolution: RuntimeAssetResolution,
    rackSelection?: OfficeObjectSelection,
  ): Phaser.GameObjects.Image[] {
    const rackModules = modules.filter((module) => module.rackItemId === rackItemId);
    if (rackModules.length === 0) return [];
    if (visualProductionPackage === undefined) {
      throw new Error(`Rack '${rackItemId}' cannot render installed servers without the visual-production package.`);
    }
    if (mountBays1x.length === 0) {
      throw new Error(`Rack '${rackItemId}' has installed servers but no authored mount bay.`);
    }

    const images: Phaser.GameObjects.Image[] = [];
    for (const module of rackModules) {
      if (module.rackOrientation !== rackOrientation) {
        throw new Error(`Installed server '${module.serverItemId}' orientation does not match its rack.`);
      }
      const faceplateLayer = resolveServerRackFaceplateProjection(
        visualProductionPackage,
        {
          serverVisualKey: module.visualKey,
          rackVisualKey,
          orientation: rackOrientation,
          requiredU: module.requiredU,
          installationBayCapacityU: module.installationBayCapacityU,
          resolution: runtimeResolution,
        },
      );
      const presentation = createRackMountedServerPresentation({
        visualKey: module.visualKey,
        rackVisualKey,
        orientation: rackOrientation,
        startU: module.startU,
        requiredU: module.requiredU,
        totalU: module.totalU,
        installationBayCapacityU: module.installationBayCapacityU,
        authoredMountCapacityU,
        mountBays1x,
        faceplateProfile: faceplateLayer.profile,
      });
      const faceplate = this.add.image(
        rackPosition.x + presentation.imageTopLeft1x.x,
        rackPosition.y + presentation.imageTopLeft1x.y,
        faceplateLayer.representation.textureKey,
      ).setOrigin(0, 0).setScale(faceplateLayer.displayScale);
      if (rackSelection !== undefined) {
        faceplate.setInteractive({
          pixelPerfect: true,
          alphaTolerance: FURNITURE_SELECTION_VISIBLE_ALPHA_THRESHOLD,
          cursor: 'pointer',
        });
        this.bindOfficeObjectSelection(faceplate, {
          ...rackSelection,
          serverItemId: module.serverItemId,
        });
      }
      this.registerEndingTarget({
        id: `server:${module.serverItemId}`,
        kind: 'server',
        x: rackPosition.x + presentation.center1x.x,
        y: rackPosition.y + presentation.center1x.y,
      }, faceplate);
      images.push(faceplate);
    }
    return images;
  }

  private bindSeatedCharacterHover(
    object: Phaser.GameObjects.Sprite | Phaser.GameObjects.Arc,
    source: SeatedCharacterHoverSource,
  ): void {
    const emitHover = (): void => {
      const camera = this.cameras.main;
      const profile = getSceneRenderQuality(this);
      const bounds = object.getBounds();
      this.events.emit(SEATED_CHARACTER_HOVER_EVENT, {
        source,
        characterAnchor: projectCharacterAnchorToScreen({
          worldAnchor: { x: bounds.centerX, y: bounds.top },
          screenWorldOrigin: camera.getWorldPoint(0, 0),
          screenWorldXAxis: camera.getWorldPoint(1, 0),
          screenWorldYAxis: camera.getWorldPoint(0, 1),
          renderScale: profile.renderScale,
        }),
      });
    };
    object.on('pointerover', emitHover);
    object.on('pointerout', () => this.events.emit(SEATED_CHARACTER_HOVER_CLEAR_EVENT));
  }

  private registerEndingTarget(
    source: EndingTargetSource,
    objectOrObjects: EndingTargetGameObject | readonly EndingTargetGameObject[],
  ): void {
    if (this.endingTargets.has(source.id)) throw new Error(`Duplicate ending target '${source.id}'.`);
    const objects = Array.isArray(objectOrObjects) ? objectOrObjects : [objectOrObjects];
    if (objects.length === 0) throw new Error(`Ending target '${source.id}' must have at least one projection.`);
    if (
      (source.kind === 'seated-character' || source.kind === 'ambient-character')
      && this.endingRemovedPersonIds.has(source.personId)
    ) {
      for (const object of objects) object.setVisible(false);
      return;
    }
    this.endingTargets.set(source.id, { source, objects });
  }

  private registerCharacterAnimations(
    textureKey: string,
    animations: VisualProductionPackage['character']['animations'],
  ): void {
    for (const animation of animations) {
      const key = createCharacterAnimationKey(textureKey, animation.direction, animation.state);
      if (this.anims.exists(key)) continue;
      this.anims.create({
        key,
        frames: this.anims.generateFrameNumbers(textureKey, { frames: [...animation.frames] }),
        frameRate: animation.fps,
        repeat: animation.repeat,
      });
    }
  }

  private renderFurnitureBonusRange(
    root: Phaser.GameObjects.Container,
    tiles: readonly TileCoordinate[],
  ): void {
    if (tiles.length === 0) return;
    const style = FURNITURE_BONUS_PREVIEW_STYLE.range;
    const range = this.add.graphics();
    range.fillStyle(style.fillColor, style.fillAlpha);
    for (const tile of tiles) {
      fillPolygon(range, getIsometricTilePolygon(tile, FLOOR_ORIGIN));
    }
    range.lineStyle(style.strokeWidth, style.strokeColor, style.strokeAlpha);
    for (const tile of tiles) {
      strokePolygon(range, getIsometricTilePolygon(tile, FLOOR_ORIGIN));
    }
    root.add(range);
  }

  private renderFurnitureBonusIndicators(
    root: Phaser.GameObjects.Container,
    presentations: readonly FurnitureBonusIndicatorAnchor[],
  ): void {
    for (const presentation of presentations) {
      const endingTarget = this.endingTargets.get(presentation.endingTargetId);
      if (endingTarget === undefined) continue;
      const indicator = this.createFurnitureBonusIncreaseIndicator(presentation.x, presentation.y);
      root.add(indicator);
      this.endingTargets.set(presentation.endingTargetId, {
        source: endingTarget.source,
        objects: [...endingTarget.objects, indicator],
      });
    }
  }

  private createFurnitureBonusIncreaseIndicator(
    x: number,
    y: number,
  ): Phaser.GameObjects.Graphics {
    const style = FURNITURE_BONUS_PREVIEW_STYLE.increaseBadge;
    const badge = createFurnitureBonusIncreaseBadgePresentation();
    const indicator = this.add.graphics().setPosition(x + style.offsetX, y + style.offsetY);
    indicator.fillStyle(style.backgroundColor, style.backgroundAlpha);
    indicator.fillRoundedRect(
      badge.background.x,
      badge.background.y,
      badge.background.width,
      badge.background.height,
      badge.background.radius,
    );
    indicator.lineStyle(style.strokeWidth, style.strokeColor, style.strokeAlpha);
    indicator.strokeRoundedRect(
      badge.background.x,
      badge.background.y,
      badge.background.width,
      badge.background.height,
      badge.background.radius,
    );
    indicator.fillStyle(style.iconColor, 1);
    indicator.fillTriangle(
      badge.arrow.head.apex.x,
      badge.arrow.head.apex.y,
      badge.arrow.head.left.x,
      badge.arrow.head.left.y,
      badge.arrow.head.right.x,
      badge.arrow.head.right.y,
    );
    indicator.fillRect(
      badge.arrow.shaft.x,
      badge.arrow.shaft.y,
      badge.arrow.shaft.width,
      badge.arrow.shaft.height,
    );
    indicator.lineStyle(style.plus.strokeWidth, style.iconColor, 1);
    indicator.lineBetween(
      badge.plus.horizontal.x1,
      badge.plus.horizontal.y1,
      badge.plus.horizontal.x2,
      badge.plus.horizontal.y2,
    );
    indicator.lineBetween(
      badge.plus.vertical.x1,
      badge.plus.vertical.y1,
      badge.plus.vertical.x2,
      badge.plus.vertical.y2,
    );
    return indicator;
  }

  private createFurniturePlacementPreview(input: {
    readonly item: OfficeGameDisplayModel['purchasableItems'][number];
    readonly origin: TileCoordinate;
    readonly orientation: FurnitureOrientation;
    readonly footprint: { readonly width: number; readonly height: number };
    readonly tint: number;
    readonly runtimeResolution: RuntimeAssetResolution;
    readonly runtimePackage: ParsedBridgeBayRuntimePackage | undefined;
    readonly standaloneRuntimePackages: ParsedStandaloneRuntimePackages | undefined;
    readonly visualProductionPackage: VisualProductionPackage | undefined;
  }): FurniturePlacementPreviewObject[] {
    const position = tileToIso(input.origin.x, input.origin.y, FLOOR_ORIGIN);
    const tintPreview = (image: Phaser.GameObjects.Image): Phaser.GameObjects.Image => image
      .setTint(input.tint)
      .setTintMode(Phaser.TintModes.FILL)
      .setAlpha(0.78);

    if (isResearchSeatItem(input.item) && input.runtimePackage !== undefined) {
      return resolveBridgeBayEmptySeatLayers(input.runtimePackage, input.runtimeResolution, input.orientation)
        .map((layer) => {
          const projection = createResearchSeatProjection(position, layer.metadata, input.runtimeResolution);
          const image = tintPreview(this.add.image(position.x, position.y, layer.representation.texture_key)
            .setDisplayOrigin(projection.nativeDisplayOrigin[0], projection.nativeDisplayOrigin[1])
            .setScale(layer.displayScale));
          return {
            object: image,
            top: getFurniturePreviewVisibleTop({
              worldAnchorY: position.y,
              pixelAuthoritativeOriginY1x: layer.metadata.pixelAuthoritativeOrigin1x[1],
              visibleBoundsY1x: layer.metadata.visibleBoundsPixels1x.y,
            }),
          };
        });
    }

    if (input.standaloneRuntimePackages?.byVisualKey[input.item.visualKey] !== undefined) {
      const layer = resolveStandaloneRuntimeProjection(
        input.standaloneRuntimePackages,
        input.item.visualKey,
        input.orientation,
        input.runtimeResolution,
      );
      const projection = createResearchSeatProjection(position, layer.metadata, input.runtimeResolution);
      const image = tintPreview(this.add.image(position.x, position.y, layer.representation.texture_key)
        .setDisplayOrigin(projection.nativeDisplayOrigin[0], projection.nativeDisplayOrigin[1])
        .setScale(layer.displayScale));
      const previewImages = [image];
      if (input.item.kind === 'server-rack') {
        const foregroundLayer = resolveStandaloneRackForegroundProjection(
          input.standaloneRuntimePackages,
          input.item.visualKey,
          input.orientation,
          input.runtimeResolution,
        );
        previewImages.push(tintPreview(this.add.image(position.x, position.y, foregroundLayer.representation.texture_key)
          .setDisplayOrigin(projection.nativeDisplayOrigin[0], projection.nativeDisplayOrigin[1])
          .setScale(foregroundLayer.displayScale)));
      }
      const top = getFurniturePreviewVisibleTop({
        worldAnchorY: position.y,
        pixelAuthoritativeOriginY1x: layer.metadata.pixelAuthoritativeOrigin1x[1],
        visibleBoundsY1x: layer.metadata.visibleBoundsPixels1x.y,
      });
      return previewImages.map((object) => ({ object, top }));
    }

    if (input.visualProductionPackage?.placeablesByVisualKey[input.item.visualKey] !== undefined) {
      const layer = resolvePlaceableProjection(
        input.visualProductionPackage,
        input.item.visualKey,
        input.orientation,
        input.runtimeResolution,
      );
      const projection = createProductionPlaceableProjection(
        position,
        layer.orientation,
        layer.representation.pixelScale,
      );
      const image = tintPreview(this.add.image(position.x, position.y, layer.representation.textureKey)
        .setDisplayOrigin(projection.nativeDisplayOrigin[0], projection.nativeDisplayOrigin[1])
        .setScale(layer.displayScale));
      const previewImages = [image];
      if (input.item.kind === 'server-rack') {
        const foregroundLayer = resolvePlaceableRackForegroundProjection(
          input.visualProductionPackage,
          input.item.visualKey,
          input.orientation,
          input.runtimeResolution,
        );
        previewImages.push(tintPreview(this.add.image(position.x, position.y, foregroundLayer.representation.textureKey)
          .setDisplayOrigin(projection.nativeDisplayOrigin[0], projection.nativeDisplayOrigin[1])
          .setScale(foregroundLayer.displayScale)));
      }
      const top = getFurniturePreviewVisibleTop({
        worldAnchorY: position.y,
        pixelAuthoritativeOriginY1x: layer.orientation.origin1x[1],
        visibleBoundsY1x: layer.orientation.visibleBoundsPixels1x.y,
      });
      return previewImages.map((object) => ({ object, top }));
    }

    const base = getIsometricFootprintPolygon(input.origin, input.footprint, FLOOR_ORIGIN);
    const objectHeight = input.item.render.height;
    const top = base.map((point) => ({ x: point.x, y: point.y - objectHeight }));
    const object = this.add.graphics();
    object.fillStyle(input.tint, 0.78);
    fillPolygon(object, [top[1], base[1], base[2], top[2]]);
    fillPolygon(object, [top[2], base[2], base[3], top[3]]);
    fillPolygon(object, top);
    object.lineStyle(2, input.tint, 1);
    strokePolygon(object, top);
    return [{ object, top: Math.min(...top.map((point) => point.y)) }];
  }

  private renderFurniturePlacementControls(
    root: Phaser.GameObjects.Container,
    footprintPolygon: readonly IsoPoint[],
    previewObjects: readonly FurniturePlacementPreviewObject[],
    actions: readonly FurniturePlacementActionPresentation[],
  ): void {
    const layout = FURNITURE_PLACEMENT_CONTROL_LAYOUT;
    const footprintBounds = getPolygonBounds(footprintPolygon);
    const controls = createFurniturePlacementControlLayout({
      centerX: footprintBounds.x + footprintBounds.width / 2,
      furnitureTop: Math.min(...previewObjects.map((preview) => preview.top)),
      worldToScreenScale: getCameraLogicalZoom(this.cameras.main, getSceneRenderQuality(this)),
      actions,
    });

    controls.buttons.forEach((button) => {
      const background = this.add.circle(
        button.x,
        button.y,
        button.radius,
        button.backgroundColor,
        1,
      )
        .setStrokeStyle(1, layout.borderColor, 1);
      const icon = this.createFurnitureActionIcon(
        button.action,
        button.x,
        button.y,
        button.iconSize,
        button.iconColor,
      );
      const hitTarget = this.add.circle(
        button.x,
        button.y,
        button.hitRadius,
        0x000000,
        0.001,
      ).setInteractive(button.enabled ? { useHandCursor: true } : undefined);
      const consumePointer = (
        _pointer: Phaser.Input.Pointer,
        _localX: number,
        _localY: number,
        event: { stopPropagation(): void },
      ): void => {
        event.stopPropagation();
        this.cameraDrag = null;
        this.pendingPlacement = null;
      };
      hitTarget.on('pointerdown', consumePointer);
      hitTarget.on('pointerup', consumePointer);
      if (button.enabled) {
        bindPointerClaimedAction(hitTarget, () => {
          if (button.action === 'rotate') this.rotateFurniturePlacement(false);
          else if (button.action === 'cancel') this.cancelFurniturePlacement();
          else if (button.action === 'sell') this.sellFurnitureDuringPlacement();
          else this.confirmFurniturePlacement();
        });
      } else {
        background.setAlpha(0.42);
        icon.setAlpha(0.42);
      }
      root.add([background, icon, hitTarget]);
    });
  }

  private createFurnitureActionIcon(
    action: FurniturePlacementAction,
    x: number,
    y: number,
    size: number,
    color: number,
  ): Phaser.GameObjects.Graphics {
    const icon = this.add.graphics().setPosition(x, y);
    const half = size / 2;
    icon.lineStyle(2, color, 1);
    if (action === 'rotate') {
      icon.beginPath();
      icon.arc(0, 0, half * 0.7, -Math.PI * 0.72, Math.PI * 0.18, false);
      icon.strokePath();
      icon.lineBetween(half * 0.68, -half * 0.18, half * 0.72, half * 0.32);
      icon.lineBetween(half * 0.68, -half * 0.18, half * 0.2, -half * 0.12);
      icon.beginPath();
      icon.arc(0, 0, half * 0.7, Math.PI * 0.28, Math.PI * 1.18, false);
      icon.strokePath();
      icon.lineBetween(-half * 0.68, half * 0.18, -half * 0.72, -half * 0.32);
      icon.lineBetween(-half * 0.68, half * 0.18, -half * 0.2, half * 0.12);
    } else if (action === 'cancel') {
      icon.lineBetween(-half * 0.58, -half * 0.58, half * 0.58, half * 0.58);
      icon.lineBetween(half * 0.58, -half * 0.58, -half * 0.58, half * 0.58);
    } else if (action === 'confirm') {
      icon.beginPath();
      icon.moveTo(-half * 0.7, 0);
      icon.lineTo(-half * 0.18, half * 0.52);
      icon.lineTo(half * 0.78, -half * 0.58);
      icon.strokePath();
    } else if (action === 'sell') {
      icon.strokeCircle(0, 0, half * 0.72);
      icon.beginPath();
      icon.arc(half * 0.08, 0, half * 0.42, Math.PI * 0.35, Math.PI * 1.65, false);
      icon.strokePath();
    }
    return icon;
  }

  private beginFurnitureMovePlacement(itemId: string | undefined): void {
    if (itemId === undefined) return;
    const item = this.runtime.getDisplayModel().facilities
      .flatMap((facility) => facility.placedItems)
      .find((candidate) => candidate.itemId === itemId);
    if (item === undefined) return;
    const placement = createFurnitureMovePlacementStart(item);
    if (placement !== null) this.handlePlacementSelect(placement);
  }

  private handlePlacementWorldClick(origin: TileCoordinate): void {
    if (this.placement === null) return;
    const selected = this.runtime.getDisplayModel().purchasableItems.find((item) => item.definitionId === this.placement?.definitionId);
    if (selected !== undefined && placementClickBehavior({ mode: this.placement.mode, itemKind: selected.kind }) === 'select-candidate') {
      this.placement = { ...this.placement, candidateOrigin: { ...origin } };
      this.hoveredTile = { ...origin };
      this.renderFurniturePlacementOverlay();
      return;
    }
    this.placeAt(origin);
  }

  private rotateFurniturePlacement(repeated: boolean): void {
    if (this.placement === null) return;
    const selected = this.runtime.getDisplayModel().purchasableItems.find((item) => item.definitionId === this.placement?.definitionId);
    if (selected === undefined) return;
    const next = nextFurniturePlacementOrientation(this.placement.orientation, {
      mode: this.placement.mode,
      itemKind: selected.kind,
      repeated,
    });
    if (next === this.placement.orientation) return;
    this.placement = { ...this.placement, orientation: next };
    this.renderFurniturePlacementOverlay();
  }

  private cancelFurniturePlacement(): void {
    if (this.placement === null) return;
    const tutorial = this.runtime.getDisplayModel().tutorial;
    if (tutorial.status === 'active' && tutorial.step === 'place-research-seat') return;
    playUiSound(this, 'furniture-delete');
    this.placement = null;
    this.hoveredTile = null;
    this.pendingPlacement = null;
    this.events.emit('placement-select', null);
  }

  private confirmFurniturePlacement(): void {
    const placement = this.placement;
    if (placement === null || placement.candidateOrigin === null || this.activeFacilityId === null) return;
    const display = this.runtime.getDisplayModel();
    const facility = display.facilities.find((candidate) => candidate.id === this.activeFacilityId);
    const selected = display.purchasableItems.find((item) => item.definitionId === placement.definitionId);
    if (facility === undefined || (selected?.kind !== 'furniture' && selected?.kind !== 'server-rack')) return;
    const validOrigins = placement.mode === 'purchase'
      ? facility.validPlacementOriginsByDefinitionIdAndOrientation[placement.definitionId]?.[placement.orientation]
      : facility.validPlacementOriginsByItemIdAndOrientation[placement.itemId]?.[placement.orientation];
    const canPlace = validOrigins
      ?.some((origin) => origin.x === placement.candidateOrigin?.x && origin.y === placement.candidateOrigin.y) === true;
    if (canPlace) {
      playUiSound(this, 'placement-check');
      this.placeAt(placement.candidateOrigin);
    }
  }

  private sellFurnitureDuringPlacement(): void {
    const placement = this.placement;
    if (placement?.mode !== 'move') return;
    const display = this.runtime.getDisplayModel();
    const item = display.facilities
      .flatMap((facility) => facility.placedItems)
      .find((candidate) => candidate.itemId === placement.itemId);
    const sellBlocked = display.workforce.researchers.some(
      (researcher) => researcher.assignment?.seatItemId === placement.itemId,
    ) || display.server.installed.some(
      (server) => server.rackItemId === placement.itemId,
    );
    if (item === undefined
      || (item.kind !== 'furniture' && item.kind !== 'server-rack')
      || !item.canSell
      || sellBlocked) return;

    this.placement = null;
    this.hoveredTile = null;
    this.pendingPlacement = null;
    const result = this.runtime.dispatch({ type: 'facility/sell-placed-item', itemId: placement.itemId });
    if (!result.accepted) {
      this.placement = placement;
      this.hoveredTile = placement.candidateOrigin === null ? null : { ...placement.candidateOrigin };
      this.render();
      return;
    }

    playUiSound(this, 'furniture-delete');
    this.events.emit('placement-select', null);
  }

  private placeAt(origin: { x: number; y: number }): void {
    const placement = this.placement;
    if (placement === null || this.activeFacilityId === null) return;
    const itemKind = this.runtime.getDisplayModel().purchasableItems
      .find((item) => item.definitionId === placement.definitionId)?.kind;
    this.placement = null;
    const result = placement.mode === 'purchase'
      ? this.runtime.dispatch({ type: 'facility/purchase-and-place-item', definitionId: placement.definitionId, facilityId: this.activeFacilityId, itemId: placement.itemId, origin, orientation: placement.orientation })
      : this.runtime.dispatch({ type: 'facility/move-item', facilityId: this.activeFacilityId, itemId: placement.itemId, origin, orientation: placement.orientation });
    if (!result.accepted) {
      this.placement = placement;
      this.render();
      return;
    }
    const completion = createFurniturePlacementCompletion({
      accepted: result.accepted,
      itemKind,
      mode: placement.mode,
      itemId: placement.itemId,
      definitionId: placement.definitionId,
      facilityId: this.activeFacilityId,
    });
    this.events.emit('placement-select', null);
    if (completion !== null) this.events.emit(FURNITURE_PLACEMENT_COMPLETED_EVENT, completion);
  }

  private bindOfficeObjectSelection(
    target: Phaser.GameObjects.GameObject,
    selection: OfficeObjectSelection,
  ): void {
    bindOfficeObjectInput<Phaser.Input.Pointer>(
      target,
      (pointer) => this.emitOfficeSelectionOnClick(pointer, selection),
      () => this.beginFurnitureMovePlacement(selection.itemId),
    );
  }

  /** Legacy packages expose floor-footprint polygons, so use rendered alpha until an alpha-hull package replaces them. */
  private bindTextureAlphaOfficeObjectSelection(
    targets: readonly Phaser.GameObjects.Image[],
    selection: OfficeObjectSelection,
  ): void {
    for (const target of targets) {
      target.setInteractive({
        pixelPerfect: true,
        alphaTolerance: FURNITURE_SELECTION_VISIBLE_ALPHA_THRESHOLD,
        cursor: 'pointer',
      });
      this.bindOfficeObjectSelection(target, selection);
    }
  }

  private emitOfficeSelectionOnClick(pointer: Phaser.Input.Pointer, selection: OfficeObjectSelection): void {
    if (!isOfficeWorldClick(this.cameraDrag, pointer)) return;
    this.events.emit('office-selection', selection);
  }

}

function fillPolygon(graphics: Phaser.GameObjects.Graphics, points: readonly IsoPoint[]): void {
  graphics.fillPoints(points.map((point) => new Phaser.Math.Vector2(point.x, point.y)), true);
}

function strokePolygon(graphics: Phaser.GameObjects.Graphics, points: readonly IsoPoint[]): void {
  graphics.strokePoints(points.map((point) => new Phaser.Math.Vector2(point.x, point.y)), true);
}

function polygonCenter(points: readonly IsoPoint[]): IsoPoint {
  return {
    x: points.reduce((sum, point) => sum + point.x, 0) / points.length,
    y: points.reduce((sum, point) => sum + point.y, 0) / points.length,
  };
}

function drawProductionPlaceableShadow(
  graphics: Phaser.GameObjects.Graphics,
  position: IsoPoint,
  orientation: PlaceableOrientationManifestEntry,
): void {
  if (!orientation.shadow.enabled) return;
  const bounds = orientation.visibleBoundsPixels1x;
  drawGroundAttachmentShadow(graphics, position, {
    ...orientation.shadow,
    color: Number.parseInt(orientation.shadow.color.slice(1), 16),
  }, orientation.origin1x, [bounds.x + bounds.width / 2, bounds.y + bounds.height]);
}

function drawGroundAttachmentShadow(
  graphics: Phaser.GameObjects.Graphics,
  position: IsoPoint,
  contract: EllipseShadowContract,
  displayOrigin: readonly [number, number],
  supportPixels1x: readonly [number, number],
): void {
  const layers = createGroundAttachmentShadowRings(contract, supportPixels1x);
  for (const ring of [...layers.cast, ...layers.contact]) {
    graphics.fillStyle(ring.color, ring.alpha);
    graphics.fillEllipse(
      position.x + ring.centerX - displayOrigin[0],
      position.y + ring.centerY - displayOrigin[1],
      ring.radiusX * 2,
      ring.radiusY * 2,
    );
  }
}

function drawCharacterShadow(graphics: Phaser.GameObjects.Graphics, position: IsoPoint): void {
  drawGroundAttachmentShadow(graphics, position, CHARACTER_SHADOW, [0, 0], [0, 0]);
}

function visibleSupportPoint(bounds: {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}): readonly [number, number] {
  return [bounds.x + bounds.width / 2, bounds.y + bounds.height];
}

function endingTargetKindForPlacedItem(kind: InventoryItemKind): Exclude<EndingTargetKind, 'seated-character' | 'ambient-character'> {
  if (kind === 'server-rack') return 'server-rack';
  if (kind === 'server') return 'server';
  return 'furniture';
}
