import { describe, expect, it } from 'vitest';
import {
  FURNITURE_BONUS_PREVIEW_STYLE,
  createFurnitureBonusIncreaseBadgePresentation,
  createFurnitureBonusIndicatorPresentation,
  createFurnitureBonusPreview,
  type FurnitureBonusPreviewInput,
} from './FurnitureBonusPreviewPresentation';

function floor(width: number, height: number) {
  return Array.from({ length: width * height }, (_, index) => ({
    x: index % width,
    y: Math.floor(index / width),
  }));
}

function input(overrides: Partial<FurnitureBonusPreviewInput> = {}): FurnitureBonusPreviewInput {
  return {
    floorTiles: floor(5, 5),
    candidate: {
      origin: { x: 2, y: 2 },
      footprint: { width: 1, height: 1 },
      distance: 'euclidean',
      rangeTiles: 2,
    },
    ...overrides,
  };
}

describe('furniture bonus placement range preview', () => {
  it('shows exactly the authored facility tiles within the Euclidean candidate range', () => {
    expect(createFurnitureBonusPreview(input()).rangeTiles).toEqual([
      { x: 2, y: 0 },
      { x: 1, y: 1 }, { x: 2, y: 1 }, { x: 3, y: 1 },
      { x: 0, y: 2 }, { x: 1, y: 2 }, { x: 2, y: 2 }, { x: 3, y: 2 }, { x: 4, y: 2 },
      { x: 1, y: 3 }, { x: 2, y: 3 }, { x: 3, y: 3 },
      { x: 2, y: 4 },
    ]);
  });

  it('uses Euclidean rather than Manhattan distance and includes the exact boundary', () => {
    const preview = createFurnitureBonusPreview(input({
      floorTiles: floor(5, 5),
      candidate: {
        origin: { x: 0, y: 0 },
        footprint: { width: 1, height: 1 },
        distance: 'euclidean',
        rangeTiles: 3,
      },
    }));

    expect(preview.rangeTiles).toContainEqual({ x: 2, y: 2 });
    expect(preview.rangeTiles).toContainEqual({ x: 3, y: 0 });
    expect(preview.rangeTiles).not.toContainEqual({ x: 3, y: 1 });
  });

  it('measures from every occupied candidate tile and clips the aura to facility tiles', () => {
    const floorTiles = floor(4, 3).filter((tile) => !(tile.x === 1 && tile.y === 0));
    const preview = createFurnitureBonusPreview(input({
      floorTiles,
      candidate: {
        origin: { x: 1, y: 1 },
        footprint: { width: 2, height: 1 },
        distance: 'euclidean',
        rangeTiles: 1,
      },
    }));

    expect(preview.rangeTiles).toEqual([
      { x: 2, y: 0 },
      { x: 0, y: 1 }, { x: 1, y: 1 }, { x: 2, y: 1 }, { x: 3, y: 1 },
      { x: 1, y: 2 }, { x: 2, y: 2 },
    ]);
  });

  it('rejects placement geometry that cannot come from valid content', () => {
    expect(() => createFurnitureBonusPreview(input({
      candidate: { ...input().candidate, distance: 'manhattan' as 'euclidean' },
    }))).toThrow('Invalid furniture bonus preview distance.');
    expect(() => createFurnitureBonusPreview(input({
      candidate: { ...input().candidate, rangeTiles: 1.5 },
    }))).toThrow('Invalid furniture bonus preview range.');
    expect(() => createFurnitureBonusPreview(input({
      candidate: { ...input().candidate, footprint: { width: 0, height: 1 } },
    }))).toThrow('Invalid furniture bonus preview footprint.');
    expect(() => createFurnitureBonusPreview(input({
      candidate: { ...input().candidate, origin: { x: 0.5, y: 0 } },
    }))).toThrow('Invalid furniture bonus preview origin.');
  });
});

describe('permanent furniture bonus indicator presentation', () => {
  const anchors = [
    { researcherId: 'researcher-active', x: 100, y: 200, endingTargetId: 'character:researcher:researcher-active' },
    { researcherId: 'researcher-second', x: 300, y: 400, endingTargetId: 'ambient-character:researcher:researcher-second' },
  ] as const;

  it('shows one indicator for each currently boosted researcher rendered in the active facility', () => {
    expect(createFurnitureBonusIndicatorPresentation({
      boostedResearcherIds: ['researcher-remote', 'researcher-active', 'researcher-active', 'researcher-second'],
      anchors,
      hiddenResearcherIds: [],
    })).toEqual([anchors[0], anchors[1]]);
  });

  it('is independent of purchase or move previews and follows only confirmed boosted IDs', () => {
    const confirmed = {
      boostedResearcherIds: ['researcher-active'],
      anchors,
      hiddenResearcherIds: [],
    } as const;

    const beforePlacement = createFurnitureBonusIndicatorPresentation(confirmed);
    createFurnitureBonusPreview(input({ candidate: { ...input().candidate, origin: { x: 4, y: 4 } } }));
    const duringPlacement = createFurnitureBonusIndicatorPresentation(confirmed);

    expect(duringPlacement).toEqual(beforePlacement);
  });

  it('removes indicators when confirmed status changes or an ending has already removed the researcher', () => {
    expect(createFurnitureBonusIndicatorPresentation({
      boostedResearcherIds: [],
      anchors,
      hiddenResearcherIds: [],
    })).toEqual([]);
    expect(createFurnitureBonusIndicatorPresentation({
      boostedResearcherIds: ['researcher-active', 'researcher-second'],
      anchors,
      hiddenResearcherIds: ['researcher-active'],
    })).toEqual([anchors[1]]);
  });

  it('centralizes aura and upward badge drawing values for the scene', () => {
    expect(FURNITURE_BONUS_PREVIEW_STYLE).toMatchObject({
      range: {
        fillColor: expect.any(Number),
        fillAlpha: expect.any(Number),
        strokeColor: expect.any(Number),
        strokeAlpha: expect.any(Number),
        strokeWidth: expect.any(Number),
      },
      increaseBadge: {
        shape: 'pill',
        icon: 'arrow-up-plus',
        width: 36,
        height: 22,
        cornerRadius: 11,
        offsetX: expect.any(Number),
        offsetY: expect.any(Number),
        arrow: {
          centerX: expect.any(Number),
          top: expect.any(Number),
          headWidth: expect.any(Number),
          headHeight: expect.any(Number),
          shaftWidth: expect.any(Number),
          shaftHeight: expect.any(Number),
        },
        plus: {
          centerX: expect.any(Number),
          centerY: expect.any(Number),
          armLength: expect.any(Number),
          strokeWidth: expect.any(Number),
        },
      },
    });
  });

  it('uses a filled upward triangle and shaft beside a separate plus sign', () => {
    const badge = createFurnitureBonusIncreaseBadgePresentation();

    expect(badge.background).toEqual({ x: -18, y: -11, width: 36, height: 22, radius: 11 });
    expect(badge.arrow.head).toEqual({
      apex: { x: -6, y: -7 },
      left: { x: -11, y: -1 },
      right: { x: -1, y: -1 },
    });
    expect(badge.arrow.shaft).toEqual({ x: -8, y: -1, width: 4, height: 8 });
    expect(badge.arrow.head.left.y - badge.arrow.head.apex.y)
      .toBeGreaterThanOrEqual(badge.arrow.shaft.width);
    expect(badge.arrow.head.right.x - badge.arrow.head.left.x)
      .toBeGreaterThanOrEqual(badge.arrow.shaft.width * 2);
    expect(badge.arrow.head.apex.y).toBeGreaterThan(badge.background.y);
    expect(badge.arrow.shaft.y + badge.arrow.shaft.height)
      .toBeLessThan(badge.background.y + badge.background.height);
    expect(badge.plus.horizontal.y1).toBe(badge.plus.horizontal.y2);
    expect(badge.plus.vertical.x1).toBe(badge.plus.vertical.x2);
    expect(badge.plus.horizontal.x1).toBeGreaterThan(badge.arrow.head.right.x);
  });
});
