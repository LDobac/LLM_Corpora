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
import { DEFAULT_FURNITURE_ORIENTATION, getOrientedFootprint, type FacilityBackgroundGradient, type FurnitureOrientation, type InventoryItemKind } from '../game/domain/Facilities';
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
import { bindPlacementTileInput, enablesOfficeObjectSelection, nextFurniturePlacementOrientation } from './SceneInputPolicy';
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
import { OFFICE_CAMERA_FRAME_CONFIG, createOfficeCameraFrame, shouldFrameFacility } from './OfficeCameraPresentation';
import { createOfficeBackgroundPresentation } from './OfficeBackgroundPresentation';
import { getFixedLogicalViewportOffset } from './LogicalViewportLayer';
import {
  createPersonalPcDeskR03ActorAnimationConfig,
  resolvePersonalPcDeskR03ActorOnR02FurniturePresentation,
} from './PersonalPcDeskR03RuntimePresentation';
import { createFacilityTileBasePass, createFacilityTileLayout, projectFacilityTileLayout } from './FacilityTileLayout';
import { SceneListenerLifecycle } from './SceneListenerLifecycle';
import { disposeOfficeSceneRun, shouldRebuildOfficeProjection, type OfficeProjectionIdentity } from './OfficeSceneLifecycle';
import type {
  EndingSequencePresentation,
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

type EndingTargetGameObject = Phaser.GameObjects.Container | Phaser.GameObjects.Image | Phaser.GameObjects.Sprite;
type WorldEntryGameObject = Phaser.GameObjects.Container | Phaser.GameObjects.Image;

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
  private placement: { readonly mode: 'place' | 'move'; readonly itemId: string; readonly orientation: FurnitureOrientation } | null = null;
  private hoveredTile: { x: number; y: number } | null = null;
  private cameraDrag: { x: number; y: number } | null = null;
  private framedFacilityId: string | null = null;
  private unsubscribe?: () => void;
  private readonly endingTargets = new Map<string, RegisteredEndingTarget>();
  private lastRenderedProjection?: OfficeProjectionIdentity;
  private endingShadowPass?: Phaser.GameObjects.Graphics;
  private endingMode = false;
  private endingPlaybackStarted = false;
  private entryFadeInDurationMs = 0;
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
    this.framedFacilityId = null;
    this.endingTargets.clear();
    this.lastRenderedProjection = undefined;
    this.endingShadowPass = undefined;
    this.endingMode = false;
    this.endingPlaybackStarted = false;
    this.entryFadeInDurationMs = data.entryFadeInDurationMs ?? 0;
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
  playEndingTargetSequence(presentation: EndingSequencePresentation): boolean {
    if (!this.endingMode || this.endingPlaybackStarted) return false;
    this.endingPlaybackStarted = true;
    const shadow = this.endingShadowPass;
    if (shadow !== undefined) {
      if (presentation.timeline.shadowFade.durationMs === 0) shadow.setAlpha(0);
      else this.tweens.add({
        targets: shadow,
        alpha: 0,
        delay: presentation.timeline.shadowFade.startMs,
        duration: presentation.timeline.shadowFade.durationMs,
        ease: 'Sine.easeIn',
      });
    }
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
  }

  private readonly handleFacilitySelect = (facilityId: string): void => {
    if (this.endingMode) return;
    this.activeFacilityId = facilityId;
    this.placement = null;
    this.render();
  };

  private readonly handlePlacementSelect = (placement: { readonly mode: 'place' | 'move'; readonly itemId: string } | null): void => {
    if (this.endingMode) return;
    const placedOrientation = placement?.mode === 'move'
      ? this.runtime.getDisplayModel().facilities.flatMap((facility) => facility.placedItems).find((item) => item.itemId === placement.itemId)?.orientation
      : undefined;
    this.placement = placement === null ? null : { ...placement, orientation: placedOrientation ?? DEFAULT_FURNITURE_ORIENTATION };
    this.hoveredTile = null;
    this.render();
  };

  private dispose(): void {
    disposeOfficeSceneRun({
      selectionListeners: this.selectionListenerLifecycle,
      unsubscribe: this.unsubscribe,
      endingTargets: this.endingTargets,
      input: this.input,
    });
    this.unsubscribe = undefined;
    this.lastRenderedProjection = undefined;
    this.endingShadowPass = undefined;
    this.rendered = undefined;
    this.background = undefined;
    this.backgroundGradient = undefined;
    this.endingMode = false;
    this.endingPlaybackStarted = false;
  }

  private configurePlacementRotationInput(): void {
    const rotate = (event: KeyboardEvent) => {
      if (this.placement === null) return;
      const selected = this.runtime.getDisplayModel().inventory.find((item) => item.id === this.placement?.itemId);
      if (selected === undefined) return;
      const next = nextFurniturePlacementOrientation(this.placement.orientation, {
        mode: this.placement.mode,
        itemKind: selected.kind,
        repeated: event.repeat,
      });
      if (next === this.placement.orientation) return;
      this.placement = { ...this.placement, orientation: next };
      this.render();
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
      if (pointer.middleButtonDown()) this.cameraDrag = { x: pointer.x, y: pointer.y };
    });
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.cameraDrag === null || !pointer.middleButtonDown()) return;
      const camera = this.cameras.main;
      camera.scrollX -= (pointer.x - this.cameraDrag.x) / camera.zoom;
      camera.scrollY -= (pointer.y - this.cameraDrag.y) / camera.zoom;
      this.cameraDrag = { x: pointer.x, y: pointer.y };
    });
    this.input.on('pointerup', () => { this.cameraDrag = null; });
  }

  private render(display = this.runtime.getDisplayModel()): void {
    if (this.endingMode) return;
    this.endingTargets.clear();
    this.endingShadowPass = undefined;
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
        () => { if (this.placement !== null) { this.hoveredTile = tile; this.render(); } },
        () => this.placeAt(tile),
      );
      root.add(zone);
    }
    const shadowPass = this.add.graphics();
    root.add(shadowPass);
    this.endingShadowPass = shadowPass;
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
          furnitureLayerObjects[0]!.on('pointerup', () => this.events.emit('office-selection', {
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
          .setScale(presentation.actorPresentation.displayScale);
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
          furnitureLayerObjects[0]!.on('pointerup', () => this.events.emit('office-selection', {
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
            .setScale(actorPresentation.displayScale);
          actorObject.play(createCharacterAnimationKey(
            characterLayer.representation.textureKey,
            actorPresentation.direction,
            actorPresentation.state,
          ));
          this.registerEndingTarget({
            id: 'character:founder',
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
            image.on('pointerup', () => this.events.emit('office-selection', { kind: 'item', facilityId: facility.id, itemId: item.itemId, label: item.label }));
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
              if (objectSelectionEnabled) {
                const bounds = presentation.nativeHitArea;
                sprite.setInteractive(
                  new Phaser.Geom.Rectangle(bounds.x, bounds.y, bounds.width, bounds.height),
                  Phaser.Geom.Rectangle.Contains,
                );
                sprite.input!.cursor = 'pointer';
                sprite.on('pointerup', () => this.events.emit('office-selection', {
                  kind: 'researcher',
                  facilityId: facility.id,
                  researcherId: actor.researcherId,
                  label: display.workforce.researchers.find((researcher) => researcher.id === actor.researcherId)?.displayName ?? GAME_TEXT.staff.researcher(actor.researcherId),
                }));
              }
              actorObject = sprite;
              this.registerEndingTarget({
                id: `character:researcher:${actor.researcherId}`,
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
          image.on('pointerup', () => this.events.emit('office-selection', { kind: 'item', facilityId: facility.id, itemId: item.itemId, label: item.label }));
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
          image.on('pointerup', () => this.events.emit('office-selection', { kind: 'item', facilityId: facility.id, itemId: item.itemId, label: item.label }));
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
        zone.on('pointerup', () => this.events.emit('office-selection', { kind: 'item', facilityId: facility.id, itemId: item.itemId, label: item.label }));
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
        drawCharacterShadow(shadowPass, point);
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
          sprite.on('pointerup', () => this.events.emit('office-selection', {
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
          kind: 'ambient-character',
          x: point.x,
          y: point.y,
        }, characterContainer);
        worldEntries.push({ key, object: characterContainer });
      }
    } else {
      for (const researcher of display.workforce.researchers) {
        const seat = researcher.assignment === null ? undefined : facility.placedItems.find((item) => item.itemId === researcher.assignment?.seatItemId);
        if (seat === undefined) continue;
        const point = tileToIso(seat.origin.x, seat.origin.y, FLOOR_ORIGIN);
        const employee = this.add.circle(point.x + 15, point.y - 33, 9, 0xe7b75b, 1).setStrokeStyle(2, 0xfff0b5, 0.8);
        if (objectSelectionEnabled) {
          employee.setInteractive({ useHandCursor: true });
          employee.on('pointerup', () => this.events.emit('office-selection', { kind: 'researcher', facilityId: facility.id, researcherId: researcher.id, label: researcher.displayName ?? GAME_TEXT.staff.researcher(researcher.id) }));
        }
        const employeeContainer = this.add.container(0, 0, employee);
        const key = createWorldDepthKey({ x: point.x + 15, y: point.y - 24 }, `researcher:${researcher.id}`);
        employeeContainer.setDepth(key.quantizedY);
        this.registerEndingTarget({
          id: `character:researcher:${researcher.id}`,
          kind: 'seated-character',
          x: point.x + 15,
          y: point.y - 24,
        }, employeeContainer);
        worldEntries.push({ key, object: employeeContainer });
      }
    }

    worldEntries.sort((left, right) => compareWorldDepth(left.key, right.key));
    root.add(worldEntries.map((entry) => entry.object));

    if (this.placement !== null && this.hoveredTile !== null) {
      const selected = this.placement.mode === 'place'
        ? display.inventory.find((item) => item.id === this.placement?.itemId)
        : facility.placedItems.find((item) => item.itemId === this.placement?.itemId);
      if (selected?.footprint !== undefined) {
        const footprint = this.placement.mode === 'place'
          ? getOrientedFootprint(selected.footprint, this.placement.orientation)
          : selected.footprint;
        const canPlace = facility.validPlacementOriginsByItemIdAndOrientation[this.placement.itemId]?.[this.placement.orientation]
          ?.some((origin) => origin.x === this.hoveredTile?.x && origin.y === this.hoveredTile.y) === true;
        const footprintPolygon = getIsometricFootprintPolygon(this.hoveredTile, footprint, FLOOR_ORIGIN);
        const marker = this.add.graphics();
        marker.fillStyle(canPlace ? 0x41c989 : 0xd85262, 0.62);
        fillPolygon(marker, footprintPolygon);
        marker.lineStyle(2, canPlace ? 0xa7f3c5 : 0xffb1bc, 0.9);
        strokePolygon(marker, footprintPolygon);
        root.add(marker);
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

  private registerEndingTarget(
    source: EndingTargetSource,
    objectOrObjects: EndingTargetGameObject | readonly EndingTargetGameObject[],
  ): void {
    if (this.endingTargets.has(source.id)) throw new Error(`Duplicate ending target '${source.id}'.`);
    const objects = Array.isArray(objectOrObjects) ? objectOrObjects : [objectOrObjects];
    if (objects.length === 0) throw new Error(`Ending target '${source.id}' must have at least one projection.`);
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

  private placeAt(origin: { x: number; y: number }): void {
    if (this.placement === null || this.activeFacilityId === null) return;
    const result = this.placement.mode === 'place'
      ? this.runtime.dispatch({ type: 'facility/place-item', facilityId: this.activeFacilityId, itemId: this.placement.itemId, origin, orientation: this.placement.orientation })
      : this.runtime.dispatch({ type: 'facility/move-item', facilityId: this.activeFacilityId, itemId: this.placement.itemId, origin });
    if (result.accepted) {
      this.placement = null;
      this.events.emit('placement-select', null);
    }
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

function endingTargetKindForPlacedItem(kind: InventoryItemKind): EndingTargetKind {
  if (kind === 'server-rack') return 'server-rack';
  if (kind === 'server') return 'server';
  return 'furniture';
}
