import {
  isWithinEuclideanTileRange,
  type TileCoordinate,
  type TileFootprint,
} from '../game/domain/Facilities';

export const FURNITURE_BONUS_PREVIEW_STYLE = Object.freeze({
  range: Object.freeze({
    fillColor: 0x32b889,
    fillAlpha: 0.2,
    strokeColor: 0xa7f3d5,
    strokeAlpha: 0.9,
    strokeWidth: 2,
  }),
  increaseBadge: Object.freeze({
    shape: 'pill' as const,
    icon: 'arrow-up-plus' as const,
    width: 36,
    height: 22,
    cornerRadius: 11,
    offsetX: 20,
    offsetY: -52,
    backgroundColor: 0x2f9f68,
    backgroundAlpha: 0.96,
    strokeColor: 0xffffff,
    strokeAlpha: 1,
    strokeWidth: 2,
    iconColor: 0xffffff,
    arrow: Object.freeze({
      centerX: -6,
      top: -7,
      headWidth: 10,
      headHeight: 6,
      shaftWidth: 4,
      shaftHeight: 8,
    }),
    plus: Object.freeze({
      centerX: 7,
      centerY: 1,
      armLength: 6,
      strokeWidth: 2,
    }),
  }),
});

export function createFurnitureBonusIncreaseBadgePresentation() {
  const style = FURNITURE_BONUS_PREVIEW_STYLE.increaseBadge;
  const headBaseY = style.arrow.top + style.arrow.headHeight;
  const halfHeadWidth = style.arrow.headWidth / 2;
  const halfPlusArm = style.plus.armLength / 2;
  return {
    background: {
      x: -style.width / 2,
      y: -style.height / 2,
      width: style.width,
      height: style.height,
      radius: style.cornerRadius,
    },
    arrow: {
      head: {
        apex: { x: style.arrow.centerX, y: style.arrow.top },
        left: { x: style.arrow.centerX - halfHeadWidth, y: headBaseY },
        right: { x: style.arrow.centerX + halfHeadWidth, y: headBaseY },
      },
      shaft: {
        x: style.arrow.centerX - style.arrow.shaftWidth / 2,
        y: headBaseY,
        width: style.arrow.shaftWidth,
        height: style.arrow.shaftHeight,
      },
    },
    plus: {
      horizontal: {
        x1: style.plus.centerX - halfPlusArm,
        y1: style.plus.centerY,
        x2: style.plus.centerX + halfPlusArm,
        y2: style.plus.centerY,
      },
      vertical: {
        x1: style.plus.centerX,
        y1: style.plus.centerY - halfPlusArm,
        x2: style.plus.centerX,
        y2: style.plus.centerY + halfPlusArm,
      },
    },
  } as const;
}

export interface FurnitureBonusPreviewCandidate {
  readonly origin: TileCoordinate;
  /** The orientation-adjusted candidate footprint. */
  readonly footprint: TileFootprint;
  readonly distance: 'euclidean';
  readonly rangeTiles: number;
}

export interface FurnitureBonusPreviewInput {
  readonly floorTiles: readonly TileCoordinate[];
  readonly candidate: FurnitureBonusPreviewCandidate;
}

export interface FurnitureBonusPreview {
  readonly rangeTiles: readonly TileCoordinate[];
}

export interface FurnitureBonusIndicatorAnchor {
  readonly researcherId: string;
  readonly x: number;
  readonly y: number;
  readonly endingTargetId: string;
}

export interface FurnitureBonusIndicatorPresentationInput {
  /** Domain-backed IDs from the confirmed runtime display model. */
  readonly boostedResearcherIds: readonly string[];
  /** Only researchers rendered in the active facility have anchors. */
  readonly anchors: readonly FurnitureBonusIndicatorAnchor[];
  /** Researchers already removed by an ending facility sequence stay hidden. */
  readonly hiddenResearcherIds: readonly string[];
}

/**
 * Builds only the visual Euclidean aura for a placement candidate. Actual
 * research bonuses stay in the workforce domain and are never recalculated here.
 */
export function createFurnitureBonusPreview(
  input: FurnitureBonusPreviewInput,
): FurnitureBonusPreview {
  assertValidCandidate(input.candidate);
  return {
    rangeTiles: uniqueSortedTiles(input.floorTiles.filter((tile) => isWithinEuclideanTileRange(
      { origin: tile, footprint: SINGLE_TILE_FOOTPRINT },
      input.candidate,
      input.candidate.rangeTiles,
    ))),
  };
}

/** Intersects confirmed boosted IDs with active, visible character anchors. */
export function createFurnitureBonusIndicatorPresentation(
  input: FurnitureBonusIndicatorPresentationInput,
): readonly FurnitureBonusIndicatorAnchor[] {
  const anchorByResearcherId = new Map(
    input.anchors.map((anchor) => [anchor.researcherId, anchor] as const),
  );
  const hiddenResearcherIds = new Set(input.hiddenResearcherIds);
  const includedResearcherIds = new Set<string>();
  const indicators: FurnitureBonusIndicatorAnchor[] = [];

  for (const researcherId of input.boostedResearcherIds) {
    if (includedResearcherIds.has(researcherId) || hiddenResearcherIds.has(researcherId)) continue;
    const anchor = anchorByResearcherId.get(researcherId);
    if (anchor === undefined) continue;
    includedResearcherIds.add(researcherId);
    indicators.push(anchor);
  }
  return indicators;
}

function assertValidCandidate(candidate: FurnitureBonusPreviewCandidate): void {
  if (candidate.distance !== 'euclidean') {
    throw new Error('Invalid furniture bonus preview distance.');
  }
  if (!Number.isInteger(candidate.rangeTiles) || candidate.rangeTiles < 0) {
    throw new Error('Invalid furniture bonus preview range.');
  }
  if (!Number.isInteger(candidate.footprint.width)
    || !Number.isInteger(candidate.footprint.height)
    || candidate.footprint.width <= 0
    || candidate.footprint.height <= 0) {
    throw new Error('Invalid furniture bonus preview footprint.');
  }
  if (!Number.isInteger(candidate.origin.x) || !Number.isInteger(candidate.origin.y)) {
    throw new Error('Invalid furniture bonus preview origin.');
  }
}

function uniqueSortedTiles(tiles: readonly TileCoordinate[]): readonly TileCoordinate[] {
  return [...new Map(tiles.map((tile) => [`${tile.x}:${tile.y}`, tile] as const)).values()]
    .sort((left, right) => left.y - right.y || left.x - right.x)
    .map((tile) => ({ ...tile }));
}

const SINGLE_TILE_FOOTPRINT = Object.freeze({ width: 1, height: 1 });
