import Phaser from 'phaser';
import { OFFICE_GAME_RUNTIME_KEY } from '../game/createGame';
import { GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../game/config';
import type { OfficeGameRuntime } from '../game/runtime/OfficeGameRuntime';
import {
  getIsometricFootprintPolygon,
  getIsometricPrismSilhouette,
  getPolygonBounds,
  ISOMETRIC_TILE_HEIGHT,
  ISOMETRIC_TILE_WIDTH,
  tileToIso,
  type IsoPoint,
} from './IsometricGeometry';
import { enablesOfficeObjectSelection } from './SceneInputPolicy';

const FLOOR_ORIGIN = { x: 525, y: 150 };

export class OfficeScene extends Phaser.Scene {
  private runtime!: OfficeGameRuntime;
  private rendered?: Phaser.GameObjects.Container;
  private activeFacilityId = 'home';
  private placement: { readonly mode: 'place' | 'move'; readonly itemId: string } | null = null;
  private hoveredTile: { x: number; y: number } | null = null;
  private cameraDrag: { x: number; y: number } | null = null;
  private unsubscribe?: () => void;

  constructor() { super(SCENE_KEYS.office); }

  create(): void {
    this.runtime = this.registry.get(OFFICE_GAME_RUNTIME_KEY) as OfficeGameRuntime;
    this.cameras.main.setZoom(0.95);
    this.cameras.main.setBounds(-450, -300, GAME_WIDTH + 900, GAME_HEIGHT + 600);
    this.events.on('facility-select', (facilityId: string) => { this.activeFacilityId = facilityId; this.placement = null; this.render(); });
    this.events.on('placement-select', (placement: { readonly mode: 'place' | 'move'; readonly itemId: string } | null) => { this.placement = placement; this.hoveredTile = null; this.render(); });
    this.unsubscribe = this.runtime.subscribe(() => this.render());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.unsubscribe?.());
    this.configureCameraInput();
    this.render();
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
      floor.fillStyle(0x254b5d, 1);
      floor.fillTriangle(point.x, point.y - ISOMETRIC_TILE_HEIGHT / 2, point.x + ISOMETRIC_TILE_WIDTH / 2, point.y, point.x, point.y + ISOMETRIC_TILE_HEIGHT / 2);
      floor.fillStyle(0x1b394c, 1);
      floor.fillTriangle(point.x, point.y - ISOMETRIC_TILE_HEIGHT / 2, point.x - ISOMETRIC_TILE_WIDTH / 2, point.y, point.x, point.y + ISOMETRIC_TILE_HEIGHT / 2);
      floor.lineStyle(1, 0x6d95aa, 0.42);
      floor.strokeTriangle(point.x, point.y - ISOMETRIC_TILE_HEIGHT / 2, point.x + ISOMETRIC_TILE_WIDTH / 2, point.y, point.x, point.y + ISOMETRIC_TILE_HEIGHT / 2);
      floor.strokeTriangle(point.x, point.y - ISOMETRIC_TILE_HEIGHT / 2, point.x - ISOMETRIC_TILE_WIDTH / 2, point.y, point.x, point.y + ISOMETRIC_TILE_HEIGHT / 2);
      const hitArea = new Phaser.Geom.Polygon([ISOMETRIC_TILE_WIDTH / 2, 0, ISOMETRIC_TILE_WIDTH, ISOMETRIC_TILE_HEIGHT / 2, ISOMETRIC_TILE_WIDTH / 2, ISOMETRIC_TILE_HEIGHT, 0, ISOMETRIC_TILE_HEIGHT / 2]);
      const zone = this.add.zone(point.x, point.y, ISOMETRIC_TILE_WIDTH, ISOMETRIC_TILE_HEIGHT).setInteractive(hitArea, Phaser.Geom.Polygon.Contains);
      zone.on('pointerover', () => { if (this.placement !== null) { this.hoveredTile = tile; this.render(); } });
      zone.on('pointerup', () => this.placeAt(tile));
      root.add(zone);
    }

    for (const item of [...facility.placedItems].sort((left, right) => left.origin.x + left.origin.y - right.origin.x - right.origin.y)) {
      const footprint = item.footprint ?? { width: 1, height: 1 };
      const base = getIsometricFootprintPolygon(item.origin, footprint, FLOOR_ORIGIN);
      const objectHeight = item.kind === 'server-rack' ? 30 : item.visualKey === 'research-seat' ? 14 : 20;
      const top = base.map((point) => ({ x: point.x, y: point.y - objectHeight }));
      const color = visualColor(item.visualKey);
      const object = this.add.graphics();
      object.fillStyle(0x263a49, 0.98);
      fillPolygon(object, [top[1], base[1], base[2], top[2]]);
      object.fillStyle(0x1d2e3a, 0.98);
      fillPolygon(object, [top[2], base[2], base[3], top[3]]);
      object.fillStyle(color, 0.98);
      fillPolygon(object, top);
      object.lineStyle(2, 0xe0efff, 0.62);
      strokePolygon(object, top);
      root.add(object);

      if (objectSelectionEnabled) {
        const silhouette = getIsometricPrismSilhouette(base, objectHeight);
        const bounds = getPolygonBounds(silhouette);
        const hitArea = new Phaser.Geom.Polygon(silhouette.flatMap((point) => [point.x - bounds.x, point.y - bounds.y]));
        const zone = this.add.zone(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2, bounds.width, bounds.height)
          .setInteractive(hitArea, Phaser.Geom.Polygon.Contains);
        zone.input!.cursor = 'pointer';
        zone.on('pointerup', () => this.events.emit('office-selection', { kind: 'item', facilityId: facility.id, itemId: item.itemId, label: item.label }));
        root.add(zone);
      }

      const point = polygonCenter(top);
      const label = this.add.text(point.x, point.y, item.label, { fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: '#ffffff' }).setOrigin(0.5);
      root.add(label);
    }

    for (const researcher of display.workforce.researchers) {
      const seat = researcher.assignment === null ? undefined : facility.placedItems.find((item) => item.itemId === researcher.assignment?.seatItemId);
      if (seat === undefined) continue;
      const point = tileToIso(seat.origin.x, seat.origin.y, FLOOR_ORIGIN);
      const employee = this.add.circle(point.x + 15, point.y - 33, 9, 0xe7b75b, 1).setStrokeStyle(2, 0xfff0b5, 0.8);
      if (objectSelectionEnabled) {
        employee.setInteractive({ useHandCursor: true });
        employee.on('pointerup', () => this.events.emit('office-selection', { kind: 'researcher', facilityId: facility.id, researcherId: researcher.id, label: `${researcher.id} (연구원)` }));
      }
      root.add(employee);
    }

    if (this.placement !== null && this.hoveredTile !== null) {
      const selected = this.placement.mode === 'place'
        ? display.inventory.find((item) => item.id === this.placement?.itemId)
        : facility.placedItems.find((item) => item.itemId === this.placement?.itemId);
      if (selected?.footprint !== undefined) {
        const canPlace = facility.validPlacementOriginsByItemId[this.placement.itemId]?.some((origin) => origin.x === this.hoveredTile?.x && origin.y === this.hoveredTile.y) === true;
        const footprintPolygon = getIsometricFootprintPolygon(this.hoveredTile, selected.footprint, FLOOR_ORIGIN);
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
    if (this.placement === null) return;
    const result = this.placement.mode === 'place'
      ? this.runtime.dispatch({ type: 'facility/place-item', facilityId: this.activeFacilityId, itemId: this.placement.itemId, origin })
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

function visualColor(visualKey: string): number {
  const colors: Readonly<Record<string, number>> = {
    'compact-rack': 0x6f7f8f,
    'basic-rack': 0x8d6f42,
    'expansion-rack': 0x5a6878,
    'research-seat': 0x527b9a,
    sofa: 0x6e945d,
    'coffee-machine': 0x8d6f42,
  };
  return colors[visualKey] ?? 0x61758a;
}
