import { FOUNDER_PERSON_ID } from '../game/domain/Workforce';
import { REQUIRED_SERVER_VISUAL_KEYS } from '../game/assets/VisualProductionPackage';

export interface OfficeVisualTile {
  readonly x: number;
  readonly y: number;
}

export interface OfficeVisualFootprint {
  readonly width: number;
  readonly height: number;
}

export interface OfficeVisualPlacedItem {
  readonly itemId: string;
  readonly visualKey: string;
  readonly orientation?: ResearchSeatVisualOrientation;
  readonly workforceEffect?: { readonly type: 'research-seat' | 'research-bonus' };
  readonly fixtureRole?: 'founder-workstation';
  readonly origin: OfficeVisualTile;
  readonly footprint: OfficeVisualFootprint;
}

export const CHARACTER_VISUAL_DIRECTIONS = ['front', 'right', 'back', 'left'] as const;
export const CHARACTER_VISUAL_STATES = ['idle', 'walk', 'sit-idle', 'work'] as const;

export type CharacterVisualDirection = typeof CHARACTER_VISUAL_DIRECTIONS[number];
export type CharacterVisualState = typeof CHARACTER_VISUAL_STATES[number];

export interface AmbientCharacterProjection {
  readonly id: string;
  readonly kind: 'researcher';
  readonly tile: OfficeVisualTile;
  readonly direction: CharacterVisualDirection;
  readonly state: CharacterVisualState;
}

export interface AmbientOfficeProjection {
  readonly characters: readonly AmbientCharacterProjection[];
}

export interface FounderWorkstationActorProjection {
  readonly workstationItemId: string;
  readonly actorId: typeof FOUNDER_PERSON_ID;
  readonly kind: 'founder';
  readonly stationOrigin: OfficeVisualTile;
  readonly orientation: ResearchSeatVisualOrientation;
  readonly state: 'work';
}

export interface FounderWorkstationActorAttachment {
  readonly offset1x: readonly [number, number];
  readonly displayOrigin1x: readonly [number, number];
  readonly direction: CharacterVisualDirection;
  readonly state: 'work';
}

export interface FounderWorkstationActorPresentation {
  readonly direction: CharacterVisualDirection;
  readonly state: 'work';
  readonly worldPosition: OfficeVisualTile;
  readonly worldDepthAnchor: OfficeVisualTile;
  readonly nativeDisplayOrigin: readonly [number, number];
  readonly nativeHitArea: CharacterHitArea;
  readonly displayScale: 1 | 0.5;
}

export type FounderWorkstationCompositionEntry<TFurniture, TActor> =
  | { readonly kind: 'furniture'; readonly component: 'static' | 'chair-in'; readonly value: TFurniture }
  | { readonly kind: 'external-actor'; readonly component: 'founder'; readonly value: TActor };

export interface ServerModuleProjection {
  readonly serverItemId: string;
  readonly rackItemId: string;
  readonly visualKey: string;
  readonly rackOrigin: OfficeVisualTile;
  readonly startU: number;
  readonly requiredU: number;
  readonly totalU: number;
  readonly rackOrientation: ResearchSeatVisualOrientation;
  readonly offsetX: number;
  readonly offsetY: number;
}

export const SERVER_FACEPLATE_VISUAL_KEYS = REQUIRED_SERVER_VISUAL_KEYS;

export type ServerFaceplateVisualKey = typeof SERVER_FACEPLATE_VISUAL_KEYS[number];

export interface ServerFaceplateAppearance {
  readonly frameColor: number;
  readonly plateColor: number;
  readonly accentColor: number;
  readonly indicatorColor: number;
}

export interface ServerRackFrontBandPresentation {
  readonly backplate: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
  readonly leftRail: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
  readonly rightRail: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
}

export interface ServerFaceplatePresentation {
  readonly appearance: ServerFaceplateAppearance;
  readonly centerY: number;
  readonly mountBand: {
    readonly x: number;
    readonly topY: number;
    readonly bottomY: number;
    readonly width: number;
    readonly height: number;
  };
  readonly faceplate: {
    readonly x: number;
    readonly topY: number;
    readonly bottomY: number;
    readonly width: number;
    readonly height: number;
  };
  readonly accent: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
  readonly indicator: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
}

export interface ProductionPlaceableProjection {
  readonly nativeDisplayOrigin: readonly [number, number];
  readonly nativeHitPolygon: readonly (readonly [number, number])[];
  readonly displayScale: number;
  readonly worldDepthAnchor: OfficeVisualTile;
}

export interface CharacterHitArea {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export type ResearchSeatVisualOrientation = 'o000' | 'o090';

export interface AssignedResearchSeatActorProjection {
  readonly seatItemId: string;
  readonly researcherId: string;
  readonly seatOrigin: OfficeVisualTile;
  readonly orientation: ResearchSeatVisualOrientation;
  readonly direction: Extract<CharacterVisualDirection, 'right' | 'left'>;
  readonly state: 'work';
}

export interface ResearchSeatActorPresentation {
  readonly direction: Extract<CharacterVisualDirection, 'right' | 'left'>;
  readonly state: 'work';
  readonly worldPosition: OfficeVisualTile;
  readonly worldDepthAnchor: OfficeVisualTile;
  readonly nativeDisplayOrigin: readonly [number, number];
  readonly nativeHitArea: CharacterHitArea;
  readonly displayScale: 1 | 0.5;
}

export type ApprovedResearchSeatCompositionEntry<TFurniture, TActor> =
  | { readonly kind: 'furniture'; readonly component: 'static' | 'chair-in'; readonly value: TFurniture }
  | { readonly kind: 'external-actor'; readonly component: 'staff-c'; readonly value: TActor };

/**
 * First-pass Staff C attachment for the accepted Bridge Bay empty furniture.
 * This external visual-production actor is independent from, and does not
 * approve, any of the integrated index's six unsupported Bridge Bay states.
 * Values stay in logical 1x pixels so selecting the 2x texture never changes
 * the actor's world attachment or depth.
 */
export const FIRST_PASS_RESEARCH_SEAT_ACTOR_CONFIG = {
  frameGroundLineRatio: 7 / 8,
  state: 'work',
  byOrientation: {
    o000: { direction: 'right', offset1x: { x: -2, y: 13 } },
    o090: { direction: 'left', offset1x: { x: 2, y: 13 } },
  },
} as const;

/** Logical 1x geometry of the visible server-rack front. */
export const SERVER_RACK_FRONT_PROJECTION_CONFIG = {
  centerOffsetX1x: 4,
  topEdgeOffsetY1x: -60,
  bottomEdgeOffsetY1x: 12,
  backplateWidth1x: 34,
  railWidth1x: 2,
  faceplateWidth1x: 28,
  faceplateVerticalGap1x: 0.4,
  accentInsetX1x: 2,
  accentReservedIndicatorWidth1x: 5,
  accentMaxHeight1x: 0.5,
  indicatorInsetRight1x: 1.4,
  indicatorMaxSize1x: 0.8,
  backplateColor: 0x17242e,
  backplateAlpha: 0.88,
  railColor: 0x61717e,
  railAlpha: 0.96,
} as const;

const COMMON_SERVER_FACEPLATE_COLORS = {
  frameColor: 0x1d2e39,
  indicatorColor: 0xa7e8ed,
} as const;

/** World faceplate colors stay independent from the full 3D catalog thumbnails used by shop UI. */
export const SERVER_FACEPLATE_APPEARANCES = {
  'efficient-server': { ...COMMON_SERVER_FACEPLATE_COLORS, plateColor: 0x496f7c, accentColor: 0x78c6b3 },
  'basic-server': { ...COMMON_SERVER_FACEPLATE_COLORS, plateColor: 0x596b78, accentColor: 0x9aa9b4 },
  'compute-server': { ...COMMON_SERVER_FACEPLATE_COLORS, plateColor: 0x3f6385, accentColor: 0x70b5e8 },
  'efficient-server-v2': { ...COMMON_SERVER_FACEPLATE_COLORS, plateColor: 0x3f747a, accentColor: 0x62c8b2 },
  'efficient-server-v3': { ...COMMON_SERVER_FACEPLATE_COLORS, plateColor: 0x306c70, accentColor: 0x50d5b5 },
  'balanced-server-v2': { ...COMMON_SERVER_FACEPLATE_COLORS, plateColor: 0x625f82, accentColor: 0xa7a0e6 },
  'balanced-server-v3': { ...COMMON_SERVER_FACEPLATE_COLORS, plateColor: 0x514f7c, accentColor: 0x918ce8 },
  'compute-server-v2': { ...COMMON_SERVER_FACEPLATE_COLORS, plateColor: 0x365b86, accentColor: 0x59a6dd },
  'compute-server-v3': { ...COMMON_SERVER_FACEPLATE_COLORS, plateColor: 0x2f537f, accentColor: 0x4b9fe0 },
} as const satisfies Readonly<Record<ServerFaceplateVisualKey, ServerFaceplateAppearance>>;

export function resolveServerFaceplateAppearance(visualKey: string): ServerFaceplateAppearance {
  const appearance = SERVER_FACEPLATE_APPEARANCES[visualKey as ServerFaceplateVisualKey];
  if (appearance === undefined) throw new Error(`Missing server faceplate appearance for '${visualKey}'.`);
  return appearance;
}

/** Fixed logical 1x rack-front support that keeps every module visually attached to its rack. */
export function createServerRackFrontBandPresentation(): ServerRackFrontBandPresentation {
  const config = SERVER_RACK_FRONT_PROJECTION_CONFIG;
  const height = config.bottomEdgeOffsetY1x - config.topEdgeOffsetY1x;
  const x = config.centerOffsetX1x - config.backplateWidth1x / 2;
  return {
    backplate: { x, y: config.topEdgeOffsetY1x, width: config.backplateWidth1x, height },
    leftRail: { x, y: config.topEdgeOffsetY1x, width: config.railWidth1x, height },
    rightRail: {
      x: x + config.backplateWidth1x - config.railWidth1x,
      y: config.topEdgeOffsetY1x,
      width: config.railWidth1x,
      height,
    },
  };
}

/** Converts one 1-based occupied U range into a flush, logical-1x rack-front faceplate. */
export function createServerFaceplatePresentation(input: {
  readonly visualKey: string;
  readonly startU: number;
  readonly requiredU: number;
  readonly totalU: number;
}): ServerFaceplatePresentation {
  assertValidServerMountRange(input);
  const config = SERVER_RACK_FRONT_PROJECTION_CONFIG;
  const rackFrontHeight = config.bottomEdgeOffsetY1x - config.topEdgeOffsetY1x;
  const mountHeight = (input.requiredU / input.totalU) * rackFrontHeight;
  const mountBottomY = config.bottomEdgeOffsetY1x
    - ((input.startU - 1) / input.totalU) * rackFrontHeight;
  const mountTopY = mountBottomY - mountHeight;
  const centerY = (mountTopY + mountBottomY) / 2;
  const faceplateHeight = mountHeight - config.faceplateVerticalGap1x;
  if (faceplateHeight <= 0) throw new Error('Server faceplate gap must be smaller than its proportional U band.');
  const faceplateTopY = centerY - faceplateHeight / 2;
  const faceplateBottomY = centerY + faceplateHeight / 2;
  const x = config.centerOffsetX1x - config.faceplateWidth1x / 2;
  const accentHeight = Math.min(config.accentMaxHeight1x, faceplateHeight / 3);
  const indicatorSize = Math.min(config.indicatorMaxSize1x, faceplateHeight / 2);
  return {
    appearance: resolveServerFaceplateAppearance(input.visualKey),
    centerY,
    mountBand: {
      x,
      topY: mountTopY,
      bottomY: mountBottomY,
      width: config.faceplateWidth1x,
      height: mountHeight,
    },
    faceplate: {
      x,
      topY: faceplateTopY,
      bottomY: faceplateBottomY,
      width: config.faceplateWidth1x,
      height: faceplateHeight,
    },
    accent: {
      x: x + config.accentInsetX1x,
      y: centerY - accentHeight / 2,
      width: config.faceplateWidth1x - config.accentInsetX1x - config.accentReservedIndicatorWidth1x,
      height: accentHeight,
    },
    indicator: {
      x: x + config.faceplateWidth1x - config.indicatorInsetRight1x - indicatorSize,
      y: centerY - indicatorSize / 2,
      width: indicatorSize,
      height: indicatorSize,
    },
  };
}

function assertValidServerMountRange(input: {
  readonly startU: number;
  readonly requiredU: number;
  readonly totalU: number;
}): void {
  const occupiedEndU = input.startU + input.requiredU - 1;
  if (
    !Number.isInteger(input.startU)
    || !Number.isInteger(input.requiredU)
    || !Number.isInteger(input.totalU)
    || input.startU < 1
    || input.requiredU < 1
    || occupiedEndU > input.totalU
  ) {
    throw new Error('Invalid server rack U range.');
  }
}

/**
 * Chooses a projection-only object origin without changing facility state. Every
 * tile in its footprint must exist in the facility and remain unoccupied.
 */
export function findSafeFootprintOrigin(input: {
  readonly floorTiles: readonly OfficeVisualTile[];
  readonly occupiedItems: readonly Pick<OfficeVisualPlacedItem, 'origin' | 'footprint'>[];
  readonly footprint: OfficeVisualFootprint;
  readonly candidates: readonly OfficeVisualTile[];
}): OfficeVisualTile | null {
  const floor = new Set(input.floorTiles.map(tileKey));
  const occupied = createOccupiedTileKeys(input.occupiedItems);

  for (const candidate of input.candidates) {
    const footprintTiles = enumerateFootprint(candidate, input.footprint);
    if (footprintTiles.every((tile) => floor.has(tileKey(tile)) && !occupied.has(tileKey(tile)))) {
      return candidate;
    }
  }
  return null;
}

/** Researchers are visible only while assigned to and seated at a research seat. */
export function createAmbientOfficeProjection(input: {
  readonly facilityVisualKey: string;
  readonly floorTiles: readonly OfficeVisualTile[];
  readonly placedItems: readonly OfficeVisualPlacedItem[];
  readonly researchers: readonly {
    readonly id: string;
    readonly assignment: { readonly seatItemId: string } | null;
  }[];
}): AmbientOfficeProjection {
  void input;
  return { characters: [] };
}

/** Maps the data-authored founder fixture to its single persistent work actor. */
export function createFounderWorkstationActorProjection(input: {
  readonly placedItems: readonly (OfficeVisualPlacedItem & {
    readonly orientation: ResearchSeatVisualOrientation;
  })[];
}): FounderWorkstationActorProjection | null {
  const workstations = input.placedItems.filter((item) => item.fixtureRole === 'founder-workstation');
  if (workstations.length > 1) {
    throw new Error('A facility cannot project more than one founder workstation.');
  }
  const workstation = workstations[0];
  if (workstation === undefined) return null;
  return {
    workstationItemId: workstation.itemId,
    actorId: FOUNDER_PERSON_ID,
    kind: 'founder',
    stationOrigin: workstation.origin,
    orientation: workstation.orientation,
    state: 'work',
  };
}

export function createFounderWorkstationActorPresentation(
  stationWorldPosition: OfficeVisualTile,
  attachment: FounderWorkstationActorAttachment,
  framePixels1x: readonly [number, number],
  pixelScale: 1 | 2,
): FounderWorkstationActorPresentation {
  const worldPosition = {
    x: stationWorldPosition.x + attachment.offset1x[0],
    y: stationWorldPosition.y + attachment.offset1x[1],
  };
  return {
    direction: attachment.direction,
    state: attachment.state,
    worldPosition,
    worldDepthAnchor: worldPosition,
    nativeDisplayOrigin: [
      attachment.displayOrigin1x[0] * pixelScale,
      attachment.displayOrigin1x[1] * pixelScale,
    ],
    nativeHitArea: createCharacterHitArea(framePixels1x, pixelScale),
    displayScale: pixelScale === 1 ? 1 : 0.5,
  };
}

export function createFounderWorkstationComposition<TFurniture, TActor>(
  staticLayer: { readonly component: 'static'; readonly value: TFurniture },
  chairLayer: { readonly component: 'chair-in'; readonly value: TFurniture },
  actor: TActor,
): readonly FounderWorkstationCompositionEntry<TFurniture, TActor>[] {
  return [
    { kind: 'furniture', component: staticLayer.component, value: staticLayer.value },
    { kind: 'external-actor', component: 'founder', value: actor },
    { kind: 'furniture', component: chairLayer.component, value: chairLayer.value },
  ];
}

export function createCharacterAnimationKey(
  textureKey: string,
  direction: CharacterVisualDirection,
  state: CharacterVisualState,
): string {
  return `office-character::${textureKey}::${direction}::${state}`;
}

export function createCharacterHitArea(
  framePixels1x: readonly [number, number],
  pixelScale: 1 | 2,
): CharacterHitArea {
  return {
    x: framePixels1x[0] * (5 / 16) * pixelScale,
    y: framePixels1x[1] * (9 / 64) * pixelScale,
    width: framePixels1x[0] * (3 / 8) * pixelScale,
    height: framePixels1x[1] * (51 / 64) * pixelScale,
  };
}

/** Maps current-facility seats and domain assignments to one external actor per occupied seat. */
export function createAssignedResearchSeatActorProjections(input: {
  readonly placedItems: readonly {
    readonly itemId: string;
    readonly visualKey: string;
    readonly workforceEffect?: { readonly type: 'research-seat' | 'research-bonus' };
    readonly origin: OfficeVisualTile;
    readonly orientation: ResearchSeatVisualOrientation;
  }[];
  readonly researchers: readonly {
    readonly id: string;
    readonly assignment: { readonly seatItemId: string } | null;
  }[];
}): readonly AssignedResearchSeatActorProjection[] {
  const researchSeats = input.placedItems.filter(isResearchSeatItem);
  const localSeatIds = new Set(researchSeats.map((seat) => seat.itemId));
  const researcherBySeatId = new Map<string, string>();
  for (const researcher of input.researchers) {
    const seatItemId = researcher.assignment?.seatItemId;
    if (seatItemId === undefined || !localSeatIds.has(seatItemId)) continue;
    if (researcherBySeatId.has(seatItemId)) {
      throw new Error(`Research seat '${seatItemId}' cannot project more than one researcher.`);
    }
    researcherBySeatId.set(seatItemId, researcher.id);
  }

  return researchSeats.flatMap((seat): AssignedResearchSeatActorProjection[] => {
    const researcherId = researcherBySeatId.get(seat.itemId);
    if (researcherId === undefined) return [];
    const orientationConfig = FIRST_PASS_RESEARCH_SEAT_ACTOR_CONFIG.byOrientation[seat.orientation];
    return [{
      seatItemId: seat.itemId,
      researcherId,
      seatOrigin: seat.origin,
      orientation: seat.orientation,
      direction: orientationConfig.direction,
      state: FIRST_PASS_RESEARCH_SEAT_ACTOR_CONFIG.state,
    }];
  });
}

export function isResearchSeatItem(item: {
  readonly workforceEffect?: { readonly type: 'research-seat' | 'research-bonus' };
}): boolean {
  return item.workforceEffect?.type === 'research-seat';
}

export function createResearchSeatActorPresentation(
  seatWorldPosition: OfficeVisualTile,
  orientation: ResearchSeatVisualOrientation,
  framePixels1x: readonly [number, number],
  pixelScale: 1 | 2,
): ResearchSeatActorPresentation {
  const config = FIRST_PASS_RESEARCH_SEAT_ACTOR_CONFIG.byOrientation[orientation];
  const worldPosition = {
    x: seatWorldPosition.x + config.offset1x.x,
    y: seatWorldPosition.y + config.offset1x.y,
  };
  return {
    direction: config.direction,
    state: FIRST_PASS_RESEARCH_SEAT_ACTOR_CONFIG.state,
    worldPosition,
    worldDepthAnchor: worldPosition,
    nativeDisplayOrigin: [
      framePixels1x[0] * pixelScale * 0.5,
      framePixels1x[1] * pixelScale * FIRST_PASS_RESEARCH_SEAT_ACTOR_CONFIG.frameGroundLineRatio,
    ],
    nativeHitArea: createCharacterHitArea(framePixels1x, pixelScale),
    displayScale: pixelScale === 1 ? 1 : 0.5,
  };
}

/**
 * Keeps unsupported integrated-index states outside the Office render path;
 * Staff C remains an explicitly external visual-production layer.
 */
export function createApprovedResearchSeatComposition<TFurniture, TActor>(
  emptyFurnitureLayers: readonly [
    { readonly component: 'static'; readonly value: TFurniture },
    { readonly component: 'chair-in'; readonly value: TFurniture },
  ],
  externalActor: TActor | null,
): readonly ApprovedResearchSeatCompositionEntry<TFurniture, TActor>[] {
  const [staticLayer, chairLayer] = emptyFurnitureLayers;
  if (staticLayer.component !== 'static' || chairLayer.component !== 'chair-in') {
    throw new Error('Research seat Office composition accepts only approved empty layers.');
  }
  return [
    { kind: 'furniture', component: 'static', value: staticLayer.value },
    ...(externalActor === null
      ? []
      : [{ kind: 'external-actor' as const, component: 'staff-c' as const, value: externalActor }]),
    { kind: 'furniture', component: 'chair-in', value: chairLayer.value },
  ];
}

export function createProductionPlaceableProjection(
  position: OfficeVisualTile,
  asset: {
    readonly origin1x: readonly [number, number];
    readonly hitPolygon1x: readonly (readonly [number, number])[];
    readonly depthAnchor1x: readonly [number, number];
  },
  pixelScale: 1 | 2,
): ProductionPlaceableProjection {
  return {
    nativeDisplayOrigin: [asset.origin1x[0] * pixelScale, asset.origin1x[1] * pixelScale],
    nativeHitPolygon: asset.hitPolygon1x.map(([x, y]) => [x * pixelScale, y * pixelScale]),
    displayScale: 1 / pixelScale,
    worldDepthAnchor: {
      x: position.x + asset.depthAnchor1x[0] - asset.origin1x[0],
      y: position.y + asset.depthAnchor1x[1] - asset.origin1x[1],
    },
  };
}

/** Maps domain-installed servers to small rack-front visual indicators only. */
export function createServerModuleProjections(input: {
  readonly placedItems: readonly OfficeVisualPlacedItem[];
  readonly racks: readonly {
    readonly itemId: string;
    readonly totalU: number;
  }[];
  readonly serverTemplates: readonly {
    readonly definitionId: string;
    readonly visualKey: string;
    readonly requiredU: number;
  }[];
  readonly installedServers: readonly {
    readonly serverItemId: string;
    readonly rackItemId: string;
    readonly definitionId: string;
    readonly startU: number;
  }[];
}): readonly ServerModuleProjection[] {
  const rackDisplaysByItemId = new Map(input.racks.map((rack) => [rack.itemId, rack] as const));
  const rackItemsByItemId = new Map(
    input.placedItems
      .filter((item) => rackDisplaysByItemId.has(item.itemId))
      .map((item) => [item.itemId, item] as const),
  );
  const serverTemplatesByDefinitionId = new Map(
    input.serverTemplates.map((definition) => [definition.definitionId, definition] as const),
  );
  const installedServers = input.installedServers
    .filter((server) => rackItemsByItemId.has(server.rackItemId))
    .slice()
    .sort((left, right) => (
      compareStableId(left.rackItemId, right.rackItemId)
      || left.startU - right.startU
      || compareStableId(left.serverItemId, right.serverItemId)
    ));

  const projections: ServerModuleProjection[] = [];
  for (const server of installedServers) {
    const rackItem = rackItemsByItemId.get(server.rackItemId)!;
    const rackDisplay = rackDisplaysByItemId.get(server.rackItemId)!;
    const serverTemplate = serverTemplatesByDefinitionId.get(server.definitionId);
    if (serverTemplate === undefined) {
      throw new Error(`Installed server '${server.serverItemId}' has no display definition.`);
    }
    try {
      assertValidServerMountRange({
        startU: server.startU,
        requiredU: serverTemplate.requiredU,
        totalU: rackDisplay.totalU,
      });
    } catch {
      throw new Error(`Installed server '${server.serverItemId}' has an invalid rack U range.`);
    }
    const occupiedCenterFromBottomU = (server.startU - 1) + serverTemplate.requiredU / 2;
    const rackOrientation = rackItem.orientation ?? 'o000';
    const rackFrontHeight = SERVER_RACK_FRONT_PROJECTION_CONFIG.bottomEdgeOffsetY1x
      - SERVER_RACK_FRONT_PROJECTION_CONFIG.topEdgeOffsetY1x;
    projections.push({
      serverItemId: server.serverItemId,
      rackItemId: server.rackItemId,
      visualKey: serverTemplate.visualKey,
      rackOrigin: rackItem.origin,
      startU: server.startU,
      requiredU: serverTemplate.requiredU,
      totalU: rackDisplay.totalU,
      rackOrientation,
      offsetX: rackOrientation === 'o090'
        ? -SERVER_RACK_FRONT_PROJECTION_CONFIG.centerOffsetX1x
        : SERVER_RACK_FRONT_PROJECTION_CONFIG.centerOffsetX1x,
      offsetY: SERVER_RACK_FRONT_PROJECTION_CONFIG.bottomEdgeOffsetY1x
        - (occupiedCenterFromBottomU / rackDisplay.totalU) * rackFrontHeight,
    });
  }
  return projections;
}

function createOccupiedTileKeys(items: readonly Pick<OfficeVisualPlacedItem, 'origin' | 'footprint'>[]): Set<string> {
  return new Set(items.flatMap((item) => enumerateFootprint(item.origin, item.footprint).map(tileKey)));
}

function enumerateFootprint(origin: OfficeVisualTile, footprint: OfficeVisualFootprint): OfficeVisualTile[] {
  const tiles: OfficeVisualTile[] = [];
  for (let y = origin.y; y < origin.y + footprint.height; y += 1) {
    for (let x = origin.x; x < origin.x + footprint.width; x += 1) tiles.push({ x, y });
  }
  return tiles;
}

function tileKey(tile: OfficeVisualTile): string {
  return `${tile.x}:${tile.y}`;
}

function compareStableId(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}
