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
  readonly actorId: 'founder';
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
  readonly slotIndex: number;
  readonly offsetX: number;
  readonly offsetY: number;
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

const SERVER_MODULES_PER_COLUMN = 10;
const SERVER_MODULE_FRONT_OFFSET_X = 4;
const SERVER_MODULE_FRONT_OFFSET_Y = -55;
const SERVER_MODULE_COLUMN_GAP = 14;
const SERVER_MODULE_ROW_GAP = 7;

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

/**
 * Ambient staging for unassigned researchers. The founder is never projected
 * as a standing ambient actor; the fixed founder workstation owns that actor.
 */
export function createAmbientOfficeProjection(input: {
  readonly facilityVisualKey: string;
  readonly floorTiles: readonly OfficeVisualTile[];
  readonly placedItems: readonly OfficeVisualPlacedItem[];
  readonly researchers: readonly {
    readonly id: string;
    readonly assignment: { readonly seatItemId: string } | null;
  }[];
}): AmbientOfficeProjection {
  const occupiedItems: Pick<OfficeVisualPlacedItem, 'origin' | 'footprint'>[] = [
    ...input.placedItems,
  ];
  const characterCandidates = createCharacterCandidateTiles(input.floorTiles);
  const visiblePeople = input.researchers
    .filter((researcher) => researcher.assignment === null)
    .slice()
    .sort((left, right) => compareStableId(left.id, right.id))
    .map((researcher) => ({ id: researcher.id, kind: 'researcher' as const }));
  const characters: AmbientCharacterProjection[] = [];

  for (const [index, person] of visiblePeople.entries()) {
    const tile = findSafeFootprintOrigin({
      floorTiles: input.floorTiles,
      occupiedItems,
      footprint: { width: 1, height: 1 },
      candidates: characterCandidates,
    });
    if (tile === null) break;
    occupiedItems.push({ origin: tile, footprint: { width: 1, height: 1 } });
    characters.push({
      ...person,
      tile,
      direction: index === 0 ? 'front' : CHARACTER_VISUAL_DIRECTIONS[index % CHARACTER_VISUAL_DIRECTIONS.length]!,
      state: index === 0 || index % 2 === 0 ? 'idle' : 'walk',
    });
  }

  return { characters };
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
    actorId: 'founder',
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
    readonly origin: OfficeVisualTile;
    readonly orientation: ResearchSeatVisualOrientation;
  }[];
  readonly researchers: readonly {
    readonly id: string;
    readonly assignment: { readonly seatItemId: string } | null;
  }[];
}): readonly AssignedResearchSeatActorProjection[] {
  const researchSeats = input.placedItems.filter((item) => item.visualKey === 'research-seat');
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
  readonly rackItemIds: readonly string[];
  readonly installedServers: readonly {
    readonly serverItemId: string;
    readonly rackItemId: string;
    readonly definitionId: string;
  }[];
}): readonly ServerModuleProjection[] {
  const racks = new Map(
    input.placedItems
      .filter((item) => input.rackItemIds.includes(item.itemId))
      .map((item) => [item.itemId, item] as const),
  );
  const byRack = new Map<string, typeof input.installedServers[number][]>();
  for (const installed of input.installedServers) {
    if (!racks.has(installed.rackItemId)) continue;
    const items = byRack.get(installed.rackItemId) ?? [];
    items.push(installed);
    byRack.set(installed.rackItemId, items);
  }

  const projections: ServerModuleProjection[] = [];
  for (const rackItemId of [...byRack.keys()].sort(compareStableId)) {
    const rack = racks.get(rackItemId)!;
    const servers = byRack.get(rackItemId)!.slice().sort((left, right) => compareStableId(left.serverItemId, right.serverItemId));
    servers.forEach((server, slotIndex) => {
      const column = Math.floor(slotIndex / SERVER_MODULES_PER_COLUMN);
      const row = slotIndex % SERVER_MODULES_PER_COLUMN;
      projections.push({
        serverItemId: server.serverItemId,
        rackItemId,
        visualKey: server.definitionId,
        rackOrigin: rack.origin,
        slotIndex,
        offsetX: SERVER_MODULE_FRONT_OFFSET_X + column * SERVER_MODULE_COLUMN_GAP,
        offsetY: SERVER_MODULE_FRONT_OFFSET_Y + row * SERVER_MODULE_ROW_GAP,
      });
    });
  }
  return projections;
}

function createCharacterCandidateTiles(floorTiles: readonly OfficeVisualTile[]): readonly OfficeVisualTile[] {
  if (floorTiles.length === 0) return [];
  const maxX = Math.max(...floorTiles.map((tile) => tile.x));
  const maxY = Math.max(...floorTiles.map((tile) => tile.y));
  return floorTiles.slice().sort((left, right) => {
    const leftInterior = isInterior(left, maxX, maxY) ? 1 : 0;
    const rightInterior = isInterior(right, maxX, maxY) ? 1 : 0;
    return rightInterior - leftInterior
      || (right.x + right.y) - (left.x + left.y)
      || right.x - left.x
      || right.y - left.y;
  });
}

function isInterior(tile: OfficeVisualTile, maxX: number, maxY: number): boolean {
  return tile.x > 0 && tile.y > 0 && tile.x < maxX && tile.y < maxY;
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
