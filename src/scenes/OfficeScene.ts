import Phaser from 'phaser';
import { OFFICE_GAME_RUNTIME_KEY } from '../game/runtime/RegistryKeys';
import { RESEARCH_SEAT_RUNTIME_PACKAGE_KEY, RUNTIME_ASSET_RESOLUTION_KEY } from '../game/runtime/RegistryKeys';
import type { RuntimeAssetResolution } from '../game/assets/RuntimeAssetContract';
import {
  resolveBridgeBayVisualStateLayers,
  type ParsedBridgeBayRuntimePackage,
} from '../game/assets/BridgeBayRuntimePackage';
import { createBridgeBayProjectionPolicy } from '../game/assets/BridgeBayProjectionPolicy';
import { BridgeBayVisualStateController, createBridgeBaySeatAssignmentProjections } from '../game/assets/BridgeBayVisualState';
import { GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../game/config';
import type { OfficeGameRuntime } from '../game/runtime/OfficeGameRuntime';
import { DEFAULT_FURNITURE_ORIENTATION, getOrientedFootprint, type FurnitureOrientation } from '../game/domain/Facilities';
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
import { createEllipseShadowRings } from './RuntimeShadow';
import { compareWorldDepth, createWorldDepthKey, type WorldDepthKey } from './WorldDepth';
import {
  STANDALONE_RUNTIME_PACKAGE_REGISTRY_KEY,
  resolveStandaloneRuntimeProjection,
  type ParsedStandaloneRuntimePackages,
} from '../game/assets/StandaloneRuntimePackages';

const FLOOR_ORIGIN = { x: 525, y: 150 };

export class OfficeScene extends Phaser.Scene {
  private runtime!: OfficeGameRuntime;
  private rendered?: Phaser.GameObjects.Container;
  private activeFacilityId: string | null = null;
  private placement: { readonly mode: 'place' | 'move'; readonly itemId: string; readonly orientation: FurnitureOrientation } | null = null;
  private hoveredTile: { x: number; y: number } | null = null;
  private cameraDrag: { x: number; y: number } | null = null;
  private unsubscribe?: () => void;
  private bridgeBayVisualStates?: BridgeBayVisualStateController;

  constructor() { super(SCENE_KEYS.office); }

  create(): void {
    this.runtime = this.registry.get(OFFICE_GAME_RUNTIME_KEY) as OfficeGameRuntime;
    this.bridgeBayVisualStates = new BridgeBayVisualStateController(
      (delay, callback) => {
        const timer = this.time.delayedCall(delay, callback);
        return { cancel: () => timer.remove(false) };
      },
      () => this.render(),
    );
    this.bridgeBayVisualStates.rebuild(this.getBridgeBaySeatAssignments());
    this.cameras.main.setZoom(0.95);
    this.cameras.main.setBounds(-450, -300, GAME_WIDTH + 900, GAME_HEIGHT + 600);
    this.events.on('facility-select', (facilityId: string) => { this.activeFacilityId = facilityId; this.placement = null; this.render(); });
    this.events.on('placement-select', (placement: { readonly mode: 'place' | 'move'; readonly itemId: string } | null) => {
      const placedOrientation = placement?.mode === 'move'
        ? this.runtime.getDisplayModel().facilities.flatMap((facility) => facility.placedItems).find((item) => item.itemId === placement.itemId)?.orientation
        : undefined;
      this.placement = placement === null ? null : { ...placement, orientation: placedOrientation ?? DEFAULT_FURNITURE_ORIENTATION };
      this.hoveredTile = null;
      this.render();
    });
    this.unsubscribe = this.runtime.subscribe(() => {
      this.bridgeBayVisualStates?.reconcile(this.getBridgeBaySeatAssignments());
      this.render();
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.unsubscribe?.();
      this.bridgeBayVisualStates?.dispose();
      this.bridgeBayVisualStates = undefined;
    });
    this.configureCameraInput();
    this.configurePlacementRotationInput();
    this.render();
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
      camera.setZoom(Phaser.Math.Clamp(camera.zoom - deltaY * 0.001, 0.55, 1.65));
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

  private render(): void {
    this.rendered?.destroy(true);
    const root = this.add.container(0, 0);
    this.rendered = root;
    const display = this.runtime.getDisplayModel();
    const facility = display.facilities.find((candidate) => candidate.id === this.activeFacilityId) ?? display.facilities[0];
    if (facility === undefined) return;
    this.activeFacilityId = facility.id;
    const objectSelectionEnabled = enablesOfficeObjectSelection(this.placement !== null);

    const title = this.add.text(FLOOR_ORIGIN.x, 52, `${facility.label} · 시설 화면`, {
      fontFamily: 'system-ui, sans-serif', fontSize: '21px', color: '#ecf5ff',
    }).setOrigin(0.5);
    root.add(title);
    const floor = this.add.graphics();
    root.add(floor);
    for (const tile of facility.floorTiles) {
      const point = tileToIso(tile.x, tile.y, FLOOR_ORIGIN);
      const [top, right, bottom, left] = getIsometricTilePolygon(tile, FLOOR_ORIGIN);
      floor.fillStyle(0x254b5d, 1);
      floor.fillTriangle(top.x, top.y, right.x, right.y, bottom.x, bottom.y);
      floor.fillStyle(0x1b394c, 1);
      floor.fillTriangle(top.x, top.y, left.x, left.y, bottom.x, bottom.y);
      floor.lineStyle(1, 0x6d95aa, 0.42);
      floor.strokeTriangle(top.x, top.y, right.x, right.y, bottom.x, bottom.y);
      floor.strokeTriangle(top.x, top.y, left.x, left.y, bottom.x, bottom.y);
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
    const worldEntries: { readonly key: WorldDepthKey; readonly object: Phaser.GameObjects.Container }[] = [];
    const runtimePackage = this.registry.get(RESEARCH_SEAT_RUNTIME_PACKAGE_KEY) as ParsedBridgeBayRuntimePackage | undefined;
    const standaloneRuntimePackages = this.registry.get(STANDALONE_RUNTIME_PACKAGE_REGISTRY_KEY) as ParsedStandaloneRuntimePackages | undefined;
    const runtimeResolution = (this.registry.get(RUNTIME_ASSET_RESOLUTION_KEY) ?? '1x') as RuntimeAssetResolution;
    const suppressedLegacyResearcherSeatIds = new Set<string>();

    for (const item of facility.placedItems) {
      const footprint = item.footprint ?? { width: 1, height: 1 };
      const base = getIsometricFootprintPolygon(item.origin, footprint, FLOOR_ORIGIN);
      if (item.visualKey === 'research-seat' && runtimePackage !== undefined) {
        const visualState = this.bridgeBayVisualStates?.get(item.itemId)
          ?? { phase: 'empty' as const, actorResearcherId: null };
        const policy = createBridgeBayProjectionPolicy({
          seat: item,
          researchers: display.workforce.researchers,
          capabilities: {
            furnitureLayersAvailable: true,
            externalActorLayerAvailable: visualState.actorResearcherId !== null,
            staticWorkStateAvailable: visualState.phase === 'work',
            runtimeBodyIncludesCharacter: runtimePackage.index.containsCharacter,
          },
        });
        if (policy.suppressLegacyResearcherMarker) suppressedLegacyResearcherSeatIds.add(item.itemId);
        const position = tileToIso(item.origin.x, item.origin.y, FLOOR_ORIGIN);
        const layers = resolveBridgeBayVisualStateLayers(runtimePackage, runtimeResolution, item.orientation, visualState.phase);
        const layerObjects: Phaser.GameObjects.Image[] = [];
        const layerProjections: ReturnType<typeof createResearchSeatProjection>[] = [];
        for (const layer of layers) {
          const projection = createResearchSeatProjection(position, layer.metadata, runtimeResolution);
          layerProjections.push(projection);
          for (const ring of createEllipseShadowRings(layer.metadata.shadow)) {
            shadowPass.fillStyle(ring.color, ring.alpha);
            shadowPass.fillEllipse(
              position.x + ring.centerX - layer.metadata.pixelAuthoritativeOrigin1x[0],
              position.y + ring.centerY - layer.metadata.pixelAuthoritativeOrigin1x[1],
              ring.radiusX * 2,
              ring.radiusY * 2,
            );
          }
          const image = this.add.image(position.x, position.y, layer.representation.texture_key)
            .setDisplayOrigin(projection.nativeDisplayOrigin[0], projection.nativeDisplayOrigin[1])
            .setScale(layer.displayScale);
          if (objectSelectionEnabled) {
            const hitArea = new Phaser.Geom.Polygon(projection.nativeHitPolygon.flatMap(([x, y]) => [x, y]));
            image.setInteractive(hitArea, Phaser.Geom.Polygon.Contains, true);
            image.input!.cursor = 'pointer';
            const actorLayer = layer.component.startsWith('character-') || layer.component === 'work-character-visible';
            image.on('pointerup', () => actorLayer && visualState.actorResearcherId !== null
              ? this.events.emit('office-selection', { kind: 'researcher', facilityId: facility.id, researcherId: visualState.actorResearcherId, label: `${visualState.actorResearcherId} (연구원)` })
              : this.events.emit('office-selection', { kind: 'item', facilityId: facility.id, itemId: item.itemId, label: item.label }));
          }
          layerObjects.push(image);
        }
        const composition = this.add.container(0, 0, layerObjects);
        const key = createWorldDepthKey(selectFrontmostResearchSeatDepthAnchor(layerProjections), `item:${item.itemId}:bridge-bay`);
        composition.setDepth(key.quantizedY);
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
          for (const ring of createEllipseShadowRings(layer.metadata.shadow)) {
            shadowPass.fillStyle(ring.color, ring.alpha);
            shadowPass.fillEllipse(
              position.x + ring.centerX - layer.metadata.pixelAuthoritativeOrigin1x[0],
              position.y + ring.centerY - layer.metadata.pixelAuthoritativeOrigin1x[1],
              ring.radiusX * 2,
              ring.radiusY * 2,
            );
          }
        }
        const image = this.add.image(position.x, position.y, layer.representation.texture_key)
          .setDisplayOrigin(projection.nativeDisplayOrigin[0], projection.nativeDisplayOrigin[1])
          .setScale(layer.displayScale);
        if (objectSelectionEnabled) {
          const hitArea = new Phaser.Geom.Polygon(projection.nativeHitPolygon.flatMap(([x, y]) => [x, y]));
          image.setInteractive(hitArea, Phaser.Geom.Polygon.Contains, true);
          image.input!.cursor = 'pointer';
          image.on('pointerup', () => this.events.emit('office-selection', { kind: 'item', facilityId: facility.id, itemId: item.itemId, label: item.label }));
        }
        const itemContainer = this.add.container(0, 0, image);
        const key = createWorldDepthKey(projection.worldDepthAnchor, `item:${item.itemId}:standalone-runtime`);
        itemContainer.setDepth(key.quantizedY);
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
      worldEntries.push({ key, object: itemContainer });
    }

    for (const researcher of display.workforce.researchers) {
      const seat = researcher.assignment === null ? undefined : facility.placedItems.find((item) => item.itemId === researcher.assignment?.seatItemId);
      if (seat === undefined || suppressedLegacyResearcherSeatIds.has(seat.itemId)) continue;
      const point = tileToIso(seat.origin.x, seat.origin.y, FLOOR_ORIGIN);
      const employee = this.add.circle(point.x + 15, point.y - 33, 9, 0xe7b75b, 1).setStrokeStyle(2, 0xfff0b5, 0.8);
      if (objectSelectionEnabled) {
        employee.setInteractive({ useHandCursor: true });
        employee.on('pointerup', () => this.events.emit('office-selection', { kind: 'researcher', facilityId: facility.id, researcherId: researcher.id, label: `${researcher.id} (연구원)` }));
      }
      const employeeContainer = this.add.container(0, 0, employee);
      const key = createWorldDepthKey({ x: point.x + 15, y: point.y - 24 }, `researcher:${researcher.id}`);
      employeeContainer.setDepth(key.quantizedY);
      worldEntries.push({ key, object: employeeContainer });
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

  private getBridgeBaySeatAssignments() {
    const display = this.runtime.getDisplayModel();
    return createBridgeBaySeatAssignmentProjections(
      display.facilities.flatMap((facility) => facility.placedItems),
      display.workforce.researchers,
    );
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
