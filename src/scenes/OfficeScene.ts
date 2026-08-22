import Phaser from 'phaser';
import { GAME_TEXT } from '../game/content/GameText';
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
  bindPlacementTileInput,
  enablesOfficeObjectSelection,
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
  resolveStandaloneRuntimeProjection,
  type ParsedStandaloneRuntimePackages,
} from '../game/assets/StandaloneRuntimePackages';
import {
  VISUAL_PRODUCTION_PACKAGE_REGISTRY_KEY,
  resolveCharacterProjection,
  resolvePlaceableGroundAttachmentSupport1x,
  resolvePlaceableProjection,
  resolveServerAssetProjection,
  type PlaceableManifestEntry,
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
  type CharacterAppearancePoolPackage,
} from '../game/assets/CharacterAppearancePoolPackage';
import {
  CHARACTER_APPEARANCE_RESEARCH_SEAT_REGISTRY_KEY,
  createCharacterAppearanceResearchSeatAnimationConfig,
  resolveCharacterAppearanceResearchSeatClip,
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
  type ServerModuleProjection,
} from './OfficeVisualProjection';
import { OFFICE_CAMERA_FRAME_CONFIG, createOfficeCameraFocusScroll, createOfficeCameraFrame, shouldFrameFacility } from './OfficeCameraPresentation';
import type { ResearcherOfficeTarget } from '../ui/ResearcherOfficeNavigation';
import { createOfficeBackgroundPresentation } from './OfficeBackgroundPresentation';
import { getFixedLogicalViewportOffset } from './LogicalViewportLayer';
import {
  createPersonalPcDeskR03ActorAnimationConfig,
  resolvePersonalPcDeskR03ActorOnR02FurniturePresentation,
} from './PersonalPcDeskR03RuntimePresentation';
import { createFacilityTileBasePass, createFacilityTileLayout, projectFacilityTileLayout } from './FacilityTileLayout';
import { createWindowMorningLightPresentation } from './WindowMorningLightPresentation';
import { SceneListenerLifecycle } from './SceneListenerLifecycle';
import {
  SEATED_CHARACTER_HOVER_CLEAR_EVENT,
  SEATED_CHARACTER_HOVER_EVENT,
  projectCharacterAnchorToScreen,
  type SeatedCharacterHoverSource,
} from './SeatedCharacterHoverPresentation';
import { disposeOfficeSceneRun, shouldRebuildOfficeProjection, type OfficeProjectionIdentity } from './OfficeSceneLifecycle';
import type {
  EndingTargetCue,
  EndingTargetKind,
  EndingTargetSource,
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
  createFurniturePlacementControlLayout,
  createFurniturePlacementPresentation,
  getFurniturePreviewVisibleTop,
  placementClickBehavior,
  type FurniturePlacementAction,
} from './FurniturePlacementPresentation';

const FLOOR_ORIGIN = { x: 525, y: 150 };
const FIRST_PASS_CHARACTER_GROUND_LINE_RATIO = 0.875;
const CHARACTER_SHADOW = {
  enabled: true,
  centerPixels1x: [0, 1] as const,
  radiusPixels1x: [13, 4] as const,
  softRadiusPixels1x: 2,
  alpha: 0.16,
  color: 0x0b1722,
  ringCount: 8,
};
const SERVER_MODULE_NATIVE_WORLD_SCALE_1X = 3 / 16;
const OFFICE_CAMERA_MAX_INTERACTIVE_ZOOM = 1.65;
export const OFFICE_FOCUS_RESEARCHER_EVENT = 'office-focus-researcher';

type EndingTargetGameObject = Phaser.GameObjects.Container | Phaser.GameObjects.Graphics | Phaser.GameObjects.Image | Phaser.GameObjects.Sprite;
type WorldEntryGameObject = Phaser.GameObjects.Container | Phaser.GameObjects.Image;
interface FurniturePlacementPreviewObject {
  readonly object: Phaser.GameObjects.Image | Phaser.GameObjects.Graphics;
  readonly top: number;
}

interface RegisteredEndingTarget {
  readonly source: EndingTargetSource;
  readonly objects: readonly EndingTargetGameObject[];
}

export class OfficeScene extends Phaser.Scene {
  private runtime!: OfficeGameRuntime;
  private rendered?: Phaser.GameObjects.Container;
  private background?: Phaser.GameObjects.Graphics;
  private backgroundGradient?: FacilityBackgroundGradient;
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
  private pendingPlacement: { readonly pointerId: number; readonly origin: { readonly x: number; readonly y: number } } | null = null;
  private pendingResearcherFocus: ResearcherOfficeTarget | null = null;
  private framedFacilityId: string | null = null;
  private unsubscribe?: () => void;
  private readonly endingTargets = new Map<string, RegisteredEndingTarget>();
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
    this.background = undefined;
    this.backgroundGradient = undefined;
    this.activeFacilityId = null;
    this.placement = null;
    this.hoveredTile = null;
    this.cameraDrag = null;
    this.pendingPlacement = null;
    this.pendingResearcherFocus = null;
    this.framedFacilityId = null;
    this.endingTargets.clear();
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
        onComplete: () => { this.input.enabled = true; },
      });
    }
  }

  /** Snapshot of the current facility's visual-only ending registry. */
  getEndingTargetSources(): readonly EndingTargetSource[] {
    return [...this.endingTargets.values()].map((target) => target.source);
  }

  /** Plays only projection tweens; it never mutates placed items, servers, or workforce state. */
  playEndingTargetSequence(presentation: { readonly targets: readonly EndingTargetCue[] }): boolean {
    if (!this.endingMode || this.endingPlaybackStarted) return false;
    this.endingPlaybackStarted = true;
    for (const cue of presentation.targets) {
      const targets = this.endingTargets.get(cue.id)?.objects;
      if (targets === undefined) continue;
      for (const target of targets) {
        const scaleX = target.scaleX;
        const scaleY = target.scaleY;
        this.tweens.add({
          targets: target,
          x: target.x + 26,
          y: target.y - 12,
          scaleX: scaleX * 0.14,
          scaleY: scaleY * 1.18,
          alpha: 0,
          delay: cue.startMs,
          duration: cue.durationMs,
          ease: 'Back.easeIn',
          onComplete: () => { if (target.active) target.setVisible(false); },
        });
      }
    }
    return true;
  }

  private handleRuntimeNotification(renderActiveState = true): void {
    const display = this.runtime.getDisplayModel();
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
      { x: seatPoint.x + 15, y: seatPoint.y - 24 },
      getCameraLogicalZoom(this.cameras.main, profile),
      { width: GAME_WIDTH, height: GAME_HEIGHT },
    );
    setCameraLogicalScroll(this.cameras.main, scroll.x, scroll.y, profile);
    this.pendingResearcherFocus = null;
  }

  private readonly handlePlacementSelect = (placement: { readonly mode: 'purchase' | 'move'; readonly itemId: string; readonly definitionId?: string } | null): void => {
    if (this.endingMode) return;
    const placedItem = placement?.mode === 'move'
      ? this.runtime.getDisplayModel().facilities.flatMap((facility) => facility.placedItems).find((item) => item.itemId === placement.itemId)
      : undefined;
    const definitionId = placement?.definitionId ?? placedItem?.definitionId;
    this.placement = placement === null || definitionId === undefined ? null : {
      mode: placement.mode,
      itemId: placement.itemId,
      definitionId,
      orientation: placedItem?.orientation ?? DEFAULT_FURNITURE_ORIENTATION,
      candidateOrigin: null,
    };
    this.hoveredTile = null;
    this.pendingPlacement = null;
    this.pendingResearcherFocus = null;
    this.render();
  };

  private renderWindowMorningLight(
    root: Phaser.GameObjects.Container,
    facilityVisualKey: string,
    rearModules: readonly { readonly frame: string; readonly worldPosition: IsoPoint }[],
  ): void {
    const presentation = createWindowMorningLightPresentation({ facilityVisualKey, rearModules });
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
      alpha: 0.82,
      duration: 3900,
      ease: 'Sine.easeInOut',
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
    disposeOfficeSceneRun({
      selectionListeners: this.selectionListenerLifecycle,
      unsubscribe: this.unsubscribe,
      endingTargets: this.endingTargets,
      input: this.input,
    });
    this.unsubscribe = undefined;
    this.lastRenderedProjection = undefined;
    this.rendered = undefined;
    this.background = undefined;
    this.backgroundGradient = undefined;
    this.cameraDrag = null;
    this.pendingPlacement = null;
    this.pendingResearcherFocus = null;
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
    });
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.leftButtonDown()) this.cameraDrag = beginOfficeCameraGesture(pointer);
    });
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.cameraDrag === null) return;
      const moved = moveOfficeCameraGesture(this.cameraDrag, pointer);
      this.cameraDrag = moved.gesture;
      if (moved.panDelta === null) return;
      const camera = this.cameras.main;
      camera.scrollX -= moved.panDelta.x / camera.zoom;
      camera.scrollY -= moved.panDelta.y / camera.zoom;
    });
    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (pointer.button !== 0 || this.cameraDrag?.pointerId !== pointer.id) return;
      const pendingPlacement = this.pendingPlacement;
      const shouldPlace = pendingPlacement?.pointerId === pointer.id && isOfficeWorldClick(this.cameraDrag, pointer.id);
      this.cameraDrag = null;
      this.pendingPlacement = null;
      if (shouldPlace && pendingPlacement !== null) this.handlePlacementWorldClick(pendingPlacement.origin);
    });
  }

  private render(display = this.runtime.getDisplayModel(), endingFacilityRebuild = false): void {
    if (this.endingMode && !endingFacilityRebuild) return;
    this.events.emit(SEATED_CHARACTER_HOVER_CLEAR_EVENT);
    this.endingTargets.clear();
    this.disposeMorningLightTweens();
    this.rendered?.destroy(true);
    const root = this.add.container(0, 0);
    this.rendered = root;
    this.lastRenderedProjection = this.projectionIdentity(display);
    const facility = display.facilities.find((candidate) => candidate.id === this.activeFacilityId) ?? display.facilities[0];
    if (facility === undefined) return;
    this.activeFacilityId = facility.id;
    const objectSelectionEnabled = enablesOfficeObjectSelection(this.placement !== null);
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
      )));
    }
    this.renderWindowMorningLight(root, facility.visualKey, facilityTileLayout.rear);
    const fallbackFloor = facilityTileAtlas === undefined ? this.add.graphics() : undefined;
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
          if (this.placement !== null && this.placement.candidateOrigin === null) {
            this.hoveredTile = tile;
            this.render();
          }
        },
        (pointer) => { if (this.placement !== null) this.pendingPlacement = { pointerId: pointer.id, origin: tile }; },
      );
      root.add(zone);
    }
    const shadowPass = this.add.graphics();
    root.add(shadowPass);
    const worldEntries: { readonly key: WorldDepthKey; readonly object: WorldEntryGameObject }[] = [];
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
        worldEntries.push({ key, object: image });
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
    const serverModuleProjections = visualProductionPackage === undefined ? [] : createServerModuleProjections({
      placedItems: facility.placedItems,
      rackItemIds: display.server.racks.filter((rack) => rack.facilityId === facility.id).map((rack) => rack.itemId),
      installedServers: display.server.installed,
    });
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
      const footprint = item.footprint ?? { width: 1, height: 1 };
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
          const projection = createProductionPlaceableProjection(position, {
            origin1x: personalPcDeskPackage.origin1x,
            hitPolygon1x: personalPcDeskPackage.hitPolygon1x,
            depthAnchor1x: personalPcDeskPackage.depthAnchor1x,
          }, preservedFurniturePixelScale);
          const hitArea = new Phaser.Geom.Polygon(projection.nativeHitPolygon.flatMap(([x, y]) => [x, y]));
          furnitureLayerObjects[0]!.setInteractive(hitArea, Phaser.Geom.Polygon.Contains);
          furnitureLayerObjects[0]!.input!.cursor = 'pointer';
          furnitureLayerObjects[0]!.on('pointerup', (pointer: Phaser.Input.Pointer) => this.emitOfficeSelectionOnClick(pointer, {
            kind: 'item', facilityId: facility.id, itemId: item.itemId, label: item.label,
          }));
        }

        const founderAppearance = characterAppearancePool === undefined
          ? undefined
          : resolveCharacterAppearanceSitWorkClip(characterAppearancePool, display.workforce.founderAppearanceProfileId, 'back', runtimeResolution);
        const founderActorFrames = founderAppearance?.frames ?? presentation.actorFrames;
        const firstActorFrame = founderActorFrames[0]!;
        const actorObject = this.add.sprite(
          presentation.actorPresentation.worldPosition.x,
          presentation.actorPresentation.worldPosition.y,
          firstActorFrame.key,
          )
          .setDisplayOrigin(
            presentation.actorPresentation.nativeDisplayOrigin[0],
            presentation.actorPresentation.nativeDisplayOrigin[1],
          )
          .setScale(presentation.actorPresentation.displayScale)
          .setInteractive({ pixelPerfect: true, alphaTolerance: 16, cursor: 'pointer' });
        this.bindSeatedCharacterHover(actorObject, {
          kind: 'founder',
          displayName: display.workforce.founderDisplayName,
          appearanceProfileId: display.workforce.founderAppearanceProfileId,
          researchPower: display.workforce.founderResearchPower,
        });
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
          id: 'character:founder',
          personId: 'founder',
          kind: 'seated-character',
          x: presentation.actorPresentation.worldPosition.x,
          y: presentation.actorPresentation.worldPosition.y,
        }, actorObject);

        const compositionLayers = createFounderWorkstationComposition(
          { component: 'static', value: furnitureLayerObjects[0]! },
          { component: 'chair-in', value: furnitureLayerObjects[1]! },
          actorObject,
        ).map((entry) => entry.value);
        const composition = this.add.container(0, 0, compositionLayers);
        const key = createWorldDepthKey(
          presentation.worldCompositionDepthAnchor,
          `item:${item.itemId}:founder-workstation:r03-provisional`,
        );
        composition.setDepth(key.quantizedY);
        this.registerEndingTarget({
          id: `item:${item.itemId}`,
          kind: 'furniture',
          x: presentation.worldCompositionDepthAnchor.x,
          y: presentation.worldCompositionDepthAnchor.y,
        }, furnitureLayerObjects);
        worldEntries.push({ key, object: composition });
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
          const hitArea = new Phaser.Geom.Polygon(projection.nativeHitPolygon.flatMap(([x, y]) => [x, y]));
          furnitureLayerObjects[0]!.setInteractive(hitArea, Phaser.Geom.Polygon.Contains);
          furnitureLayerObjects[0]!.input!.cursor = 'pointer';
          furnitureLayerObjects[0]!.on('pointerup', (pointer: Phaser.Input.Pointer) => this.emitOfficeSelectionOnClick(pointer, {
            kind: 'item', facilityId: facility.id, itemId: item.itemId, label: item.label,
          }));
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
            .setScale(actorPresentation.displayScale)
            .setInteractive({ pixelPerfect: true, alphaTolerance: 16, cursor: 'pointer' });
          this.bindSeatedCharacterHover(actorObject, {
            kind: 'founder',
            displayName: display.workforce.founderDisplayName,
            appearanceProfileId: display.workforce.founderAppearanceProfileId,
            researchPower: display.workforce.founderResearchPower,
          });
          actorObject.play(createCharacterAnimationKey(
            characterLayer.representation.textureKey,
            actorPresentation.direction,
            actorPresentation.state,
          ));
          this.registerEndingTarget({
            id: 'character:founder',
            personId: 'founder',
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
        worldEntries.push({ key, object: composition });
        continue;
      }
      if (item.visualKey === 'research-seat' && runtimePackage !== undefined) {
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
            image.on('pointerup', (pointer: Phaser.Input.Pointer) => this.emitOfficeSelectionOnClick(pointer, { kind: 'item', facilityId: facility.id, itemId: item.itemId, label: item.label }));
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
              const appearanceClip = researcher?.appearanceProfileId === undefined || characterAppearanceResearchSeat === undefined
                ? undefined
                : resolveCharacterAppearanceResearchSeatClip(characterAppearanceResearchSeat, researcher.appearanceProfileId, actor.orientation, runtimeResolution);
              if (appearanceClip === undefined && (legacyPresentation === null || characterLayer === undefined)) continue;
              const presentation = appearanceClip === undefined ? legacyPresentation! : {
                direction: appearanceClip.direction,
                state: 'work' as const,
                worldPosition: position,
                worldDepthAnchor: position,
                nativeDisplayOrigin: projection.nativeDisplayOrigin,
                nativeHitArea: createCharacterHitArea([256, 205], runtimeResolution === '1x' ? 1 : 2),
                displayScale: runtimeResolution === '1x' ? 1 as const : 0.5 as const,
              };
              actorPresentation = presentation;
              const firstAppearanceFrame = appearanceClip?.frames[0];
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
              const bounds = presentation.nativeHitArea;
              sprite.setInteractive(
                new Phaser.Geom.Rectangle(bounds.x, bounds.y, bounds.width, bounds.height),
                Phaser.Geom.Rectangle.Contains,
              );
              sprite.input!.cursor = 'pointer';
              if (researcher?.appearanceProfileId !== undefined) {
                this.bindSeatedCharacterHover(sprite, {
                  kind: 'researcher',
                  displayName: researcher.displayName ?? GAME_TEXT.staff.researcher(researcher.id),
                  appearanceProfileId: researcher.appearanceProfileId,
                  rank: researcher.rank,
                  researchPower: researcher.researchPower,
                  monthlySalary: researcher.monthlySalary,
                });
              }
              if (objectSelectionEnabled) {
                sprite.on('pointerup', (pointer: Phaser.Input.Pointer) => this.emitOfficeSelectionOnClick(pointer, {
                  kind: 'researcher',
                  facilityId: facility.id,
                  researcherId: actor.researcherId,
                  label: display.workforce.researchers.find((researcher) => researcher.id === actor.researcherId)?.displayName ?? GAME_TEXT.staff.researcher(actor.researcherId),
                }));
              }
              actorObject = sprite;
              this.registerEndingTarget({
                id: `character:researcher:${actor.researcherId}`,
                personId: actor.researcherId,
                kind: 'seated-character',
                x: presentation.worldPosition.x,
                y: presentation.worldPosition.y,
              }, sprite);
            }
          }
        }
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
        worldEntries.push({ key, object: composition });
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
        if (objectSelectionEnabled) {
          const hitArea = new Phaser.Geom.Polygon(projection.nativeHitPolygon.flatMap(([x, y]) => [x, y]));
          image.setInteractive(hitArea, Phaser.Geom.Polygon.Contains);
          image.input!.cursor = 'pointer';
          image.on('pointerup', (pointer: Phaser.Input.Pointer) => this.emitOfficeSelectionOnClick(pointer, { kind: 'item', facilityId: facility.id, itemId: item.itemId, label: item.label }));
        }
        const itemContainer = this.add.container(0, 0, [
          image,
          ...this.createServerModuleImages(
            position,
            item.itemId,
            serverModuleProjections,
            visualProductionPackage,
            runtimeResolution,
          ),
        ]);
        const key = createWorldDepthKey(projection.worldDepthAnchor, `item:${item.itemId}:standalone-runtime`);
        itemContainer.setDepth(key.quantizedY);
        this.registerEndingTarget({
          id: `item:${item.itemId}`,
          kind: endingTargetKindForPlacedItem(item.kind),
          x: projection.worldDepthAnchor.x,
          y: projection.worldDepthAnchor.y,
        }, image);
        worldEntries.push({ key, object: itemContainer });
        continue;
      }

      if (visualProductionPackage?.placeablesByVisualKey[item.visualKey] !== undefined) {
        const position = tileToIso(item.origin.x, item.origin.y, FLOOR_ORIGIN);
        const layer = resolvePlaceableProjection(
          visualProductionPackage,
          item.visualKey,
          runtimeResolution,
        );
        const projection = createProductionPlaceableProjection(
          position,
          layer.asset,
          layer.representation.pixelScale,
        );
        drawProductionPlaceableShadow(shadowPass, position, layer.asset);
        const image = this.add.image(position.x, position.y, layer.representation.textureKey)
          .setDisplayOrigin(projection.nativeDisplayOrigin[0], projection.nativeDisplayOrigin[1])
          .setScale(layer.displayScale);
        if (objectSelectionEnabled) {
          const hitArea = new Phaser.Geom.Polygon(projection.nativeHitPolygon.flatMap(([x, y]) => [x, y]));
          image.setInteractive(hitArea, Phaser.Geom.Polygon.Contains);
          image.input!.cursor = 'pointer';
          image.on('pointerup', (pointer: Phaser.Input.Pointer) => this.emitOfficeSelectionOnClick(pointer, { kind: 'item', facilityId: facility.id, itemId: item.itemId, label: item.label }));
        }
        const itemContainer = this.add.container(0, 0, [
          image,
          ...this.createServerModuleImages(
            position,
            item.itemId,
            serverModuleProjections,
            visualProductionPackage,
            runtimeResolution,
          ),
        ]);
        const key = createWorldDepthKey(projection.worldDepthAnchor, `item:${item.itemId}:visual-production`);
        itemContainer.setDepth(key.quantizedY);
        this.registerEndingTarget({
          id: `item:${item.itemId}`,
          kind: endingTargetKindForPlacedItem(item.kind),
          x: projection.worldDepthAnchor.x,
          y: projection.worldDepthAnchor.y,
        }, image);
        worldEntries.push({ key, object: itemContainer });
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
        zone.on('pointerup', (pointer: Phaser.Input.Pointer) => this.emitOfficeSelectionOnClick(pointer, { kind: 'item', facilityId: facility.id, itemId: item.itemId, label: item.label }));
        itemContainer.add(zone);
      }

      const point = polygonCenter(top);
      const label = this.add.text(point.x, point.y, item.label, { fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: '#ffffff' }).setOrigin(0.5);
      itemContainer.add(label);
      const key = createWorldDepthKey(base[2], `item:${item.itemId}`);
      itemContainer.setDepth(key.quantizedY);
      this.registerEndingTarget({
        id: `item:${item.itemId}`,
        kind: endingTargetKindForPlacedItem(item.kind),
        x: base[2].x,
        y: base[2].y,
      }, itemContainer);
      worldEntries.push({ key, object: itemContainer });
    }

    if (visualProductionPackage !== undefined && ambientProjection !== undefined && characterLayer !== undefined) {
      for (const character of ambientProjection.characters) {
        const point = tileToIso(character.tile.x, character.tile.y, FLOOR_ORIGIN);
        const characterShadow = this.add.graphics().setPosition(point.x, point.y);
        drawCharacterShadow(characterShadow, { x: 0, y: 0 });
        root.add(characterShadow);
        const sprite = this.add.sprite(point.x, point.y, characterLayer.representation.textureKey)
          .setDisplayOrigin(
            characterLayer.asset.framePixels1x[0] * characterLayer.representation.pixelScale * 0.5,
            characterLayer.asset.framePixels1x[1] * characterLayer.representation.pixelScale * FIRST_PASS_CHARACTER_GROUND_LINE_RATIO,
          )
          .setScale(characterLayer.displayScale);
        sprite.play(createCharacterAnimationKey(characterLayer.representation.textureKey, character.direction, character.state));
        if (objectSelectionEnabled && character.kind === 'researcher') {
          const bounds = createCharacterHitArea(characterLayer.asset.framePixels1x, characterLayer.representation.pixelScale);
          sprite.setInteractive(new Phaser.Geom.Rectangle(bounds.x, bounds.y, bounds.width, bounds.height), Phaser.Geom.Rectangle.Contains);
          sprite.input!.cursor = 'pointer';
          sprite.on('pointerup', (pointer: Phaser.Input.Pointer) => this.emitOfficeSelectionOnClick(pointer, {
            kind: 'researcher',
            facilityId: facility.id,
            researcherId: character.id,
            label: display.workforce.researchers.find((researcher) => researcher.id === character.id)?.displayName ?? GAME_TEXT.staff.researcher(character.id),
          }));
        }
        const characterContainer = this.add.container(0, 0, sprite);
        const key = createWorldDepthKey(point, `character:${character.id}`);
        characterContainer.setDepth(key.quantizedY);
        this.registerEndingTarget({
          id: `ambient-character:${character.kind}:${character.id}`,
          personId: character.id,
          kind: 'ambient-character',
          x: point.x,
          y: point.y,
        }, [characterShadow, characterContainer]);
        worldEntries.push({ key, object: characterContainer });
      }
    } else {
      for (const researcher of display.workforce.researchers) {
        const seat = researcher.assignment === null ? undefined : facility.placedItems.find((item) => item.itemId === researcher.assignment?.seatItemId);
        if (seat === undefined) continue;
        const point = tileToIso(seat.origin.x, seat.origin.y, FLOOR_ORIGIN);
        const employee = this.add.circle(point.x + 15, point.y - 33, 9, 0xe7b75b, 1)
          .setStrokeStyle(2, 0xfff0b5, 0.8)
          .setInteractive({ useHandCursor: true });
        if (researcher.appearanceProfileId !== undefined) {
          this.bindSeatedCharacterHover(employee, {
            kind: 'researcher',
            displayName: researcher.displayName ?? GAME_TEXT.staff.researcher(researcher.id),
            appearanceProfileId: researcher.appearanceProfileId,
            rank: researcher.rank,
            researchPower: researcher.researchPower,
            monthlySalary: researcher.monthlySalary,
          });
        }
        if (objectSelectionEnabled) {
          employee.on('pointerup', (pointer: Phaser.Input.Pointer) => this.emitOfficeSelectionOnClick(pointer, { kind: 'researcher', facilityId: facility.id, researcherId: researcher.id, label: researcher.displayName ?? GAME_TEXT.staff.researcher(researcher.id) }));
        }
        const employeeContainer = this.add.container(0, 0, employee);
        const key = createWorldDepthKey({ x: point.x + 15, y: point.y - 24 }, `researcher:${researcher.id}`);
        employeeContainer.setDepth(key.quantizedY);
        this.registerEndingTarget({
          id: `character:researcher:${researcher.id}`,
          personId: researcher.id,
          kind: 'seated-character',
          x: point.x + 15,
          y: point.y - 24,
        }, employeeContainer);
        worldEntries.push({ key, object: employeeContainer });
      }
    }

    worldEntries.sort((left, right) => compareWorldDepth(left.key, right.key));
    root.add(worldEntries.map((entry) => entry.object));

    const previewOrigin = this.placement?.candidateOrigin ?? this.hoveredTile;
    if (this.placement !== null && previewOrigin !== null) {
      const selected = display.purchasableItems.find((item) => item.definitionId === this.placement?.definitionId);
      if (selected?.footprint !== undefined && selected.kind !== 'server') {
        const footprint = getOrientedFootprint(selected.footprint, this.placement.orientation);
        const validOrigins = this.placement.mode === 'purchase'
          ? facility.validPlacementOriginsByDefinitionIdAndOrientation[this.placement.definitionId]?.[this.placement.orientation] ?? []
          : facility.validPlacementOriginsByItemIdAndOrientation[this.placement.itemId]?.[this.placement.orientation] ?? [];
        const presentation = createFurniturePlacementPresentation({
          origin: previewOrigin,
          validOrigins,
          candidateSelected: this.placement.candidateOrigin !== null,
          canRotate: isRotatableEquipmentKind(selected.kind),
        });
        const footprintPolygon = getIsometricFootprintPolygon(previewOrigin, footprint, FLOOR_ORIGIN);
        const marker = this.add.graphics();
        marker.fillStyle(presentation.overlayFill, 0.62);
        fillPolygon(marker, footprintPolygon);
        marker.lineStyle(2, presentation.overlayStroke, 0.9);
        strokePolygon(marker, footprintPolygon);
        root.add(marker);

        if (selected.kind === 'furniture' || selected.kind === 'server-rack') {
          const previewObjects = this.createFurniturePlacementPreview({
            item: selected,
            origin: previewOrigin,
            orientation: this.placement.orientation,
            footprint,
            tint: presentation.tint,
            runtimeResolution,
            runtimePackage,
            standaloneRuntimePackages,
          });
          root.add(previewObjects.map((preview) => preview.object));
          if (presentation.actions.length > 0) {
            this.renderFurniturePlacementControls(root, footprintPolygon, previewObjects, presentation.actions);
          }
        }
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
    if (this.backgroundGradient === undefined) return;
    const profile = getSceneRenderQuality(this);
    const presentation = createOfficeBackgroundPresentation(
      this.backgroundGradient,
      { width: GAME_WIDTH, height: GAME_HEIGHT },
      getCameraLogicalZoom(this.cameras.main, profile),
    );
    const background = this.background ?? this.add.graphics().setScrollFactor(0).setDepth(-1);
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
  }

  private createServerModuleImages(
    rackPosition: IsoPoint,
    rackItemId: string,
    modules: readonly ServerModuleProjection[],
    visualProductionPackage: VisualProductionPackage | undefined,
    runtimeResolution: RuntimeAssetResolution,
  ): Phaser.GameObjects.Image[] {
    if (visualProductionPackage === undefined) return [];
    return modules
      .filter((module) => module.rackItemId === rackItemId)
      .map((module) => {
        const layer = resolveServerAssetProjection(visualProductionPackage, module.visualKey, runtimeResolution);
        const image = this.add.image(
          rackPosition.x + module.offsetX,
          rackPosition.y + module.offsetY,
          layer.representation.textureKey,
        ).setScale(layer.displayScale * SERVER_MODULE_NATIVE_WORLD_SCALE_1X);
        this.registerEndingTarget({
          id: `server:${module.serverItemId}`,
          kind: 'server',
          x: rackPosition.x + module.offsetX,
          y: rackPosition.y + module.offsetY,
        }, image);
        return image;
      });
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

  private createFurniturePlacementPreview(input: {
    readonly item: OfficeGameDisplayModel['inventory'][number] | OfficeGameDisplayModel['purchasableItems'][number];
    readonly origin: TileCoordinate;
    readonly orientation: FurnitureOrientation;
    readonly footprint: { readonly width: number; readonly height: number };
    readonly tint: number;
    readonly runtimeResolution: RuntimeAssetResolution;
    readonly runtimePackage: ParsedBridgeBayRuntimePackage | undefined;
    readonly standaloneRuntimePackages: ParsedStandaloneRuntimePackages | undefined;
  }): FurniturePlacementPreviewObject[] {
    const position = tileToIso(input.origin.x, input.origin.y, FLOOR_ORIGIN);
    const tintPreview = (image: Phaser.GameObjects.Image): Phaser.GameObjects.Image => image
      .setTint(input.tint)
      .setTintMode(Phaser.TintModes.FILL)
      .setAlpha(0.78);

    if (input.item.visualKey === 'research-seat' && input.runtimePackage !== undefined) {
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
      return [{
        object: image,
        top: getFurniturePreviewVisibleTop({
          worldAnchorY: position.y,
          pixelAuthoritativeOriginY1x: layer.metadata.pixelAuthoritativeOrigin1x[1],
          visibleBoundsY1x: layer.metadata.visibleBoundsPixels1x.y,
        }),
      }];
    }

    const base = getIsometricFootprintPolygon(input.origin, input.footprint, FLOOR_ORIGIN);
    const objectHeight = input.item.render?.height ?? 20;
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
    actions: readonly FurniturePlacementAction[],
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
        .setStrokeStyle(1, layout.borderColor, 1)
        .setInteractive({ useHandCursor: true });
      background.on('pointerdown', (
        _pointer: Phaser.Input.Pointer,
        _localX: number,
        _localY: number,
        event: { stopPropagation(): void },
      ) => {
        event.stopPropagation();
        this.cameraDrag = null;
        this.pendingPlacement = null;
        if (button.action === 'rotate') this.rotateFurniturePlacement(false);
        else if (button.action === 'cancel') this.cancelFurniturePlacement();
        else this.confirmFurniturePlacement();
      });
      const icon = this.createFurniturePlacementActionIcon(
        button.action,
        button.x,
        button.y,
        layout.iconSize,
        button.iconColor,
      );
      root.add([background, icon]);
    });
  }

  private createFurniturePlacementActionIcon(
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
    } else {
      icon.beginPath();
      icon.moveTo(-half * 0.7, 0);
      icon.lineTo(-half * 0.18, half * 0.52);
      icon.lineTo(half * 0.78, -half * 0.58);
      icon.strokePath();
    }
    return icon;
  }

  private handlePlacementWorldClick(origin: TileCoordinate): void {
    if (this.placement === null) return;
    const selected = this.runtime.getDisplayModel().purchasableItems.find((item) => item.definitionId === this.placement?.definitionId);
    if (selected !== undefined && placementClickBehavior({ mode: this.placement.mode, itemKind: selected.kind }) === 'select-candidate') {
      this.placement = { ...this.placement, candidateOrigin: { ...origin } };
      this.hoveredTile = { ...origin };
      this.render();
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
    this.render();
  }

  private cancelFurniturePlacement(): void {
    if (this.placement === null) return;
    const tutorial = this.runtime.getDisplayModel().tutorial;
    if (tutorial.status === 'active' && tutorial.step === 'place-research-seat') return;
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
    if (canPlace) this.placeAt(placement.candidateOrigin);
  }

  private placeAt(origin: { x: number; y: number }): void {
    if (this.placement === null || this.activeFacilityId === null) return;
    const result = this.placement.mode === 'purchase'
      ? this.runtime.dispatch({ type: 'facility/purchase-and-place-item', definitionId: this.placement.definitionId, facilityId: this.activeFacilityId, itemId: this.placement.itemId, origin, orientation: this.placement.orientation })
      : this.runtime.dispatch({ type: 'facility/move-item', facilityId: this.activeFacilityId, itemId: this.placement.itemId, origin, orientation: this.placement.orientation });
    if (result.accepted) {
      this.placement = null;
      this.events.emit('placement-select', null);
    }
  }

  private emitOfficeSelectionOnClick(pointer: Phaser.Input.Pointer, selection: object): void {
    if (isOfficeWorldClick(this.cameraDrag, pointer.id)) this.events.emit('office-selection', selection);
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
  asset: PlaceableManifestEntry,
): void {
  if (!asset.shadow.enabled) return;
  drawGroundAttachmentShadow(graphics, position, {
    ...asset.shadow,
    color: Number.parseInt(asset.shadow.color.slice(1), 16),
  }, asset.origin1x, resolvePlaceableGroundAttachmentSupport1x(asset.visualKey));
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
