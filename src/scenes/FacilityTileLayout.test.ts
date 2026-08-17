import { describe, expect, it } from 'vitest';
import type { FacilityTileAtlasLayoutStyle } from '../game/assets/FacilityTileAtlasPackage';
import { compareWorldDepth, createWorldDepthKey } from './WorldDepth';
import { createFacilityTileBasePass, createFacilityTileLayout, projectFacilityTileLayout } from './FacilityTileLayout';

function rectangle(width: number, height: number) {
  return Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_unused, x) => ({ x, y }))).flat();
}

describe('facility tile atlas layout', () => {
  it('projects every domain floor tile exactly once with deterministic atlas variants', () => {
    const input = { visualKey: 'home', floorTiles: rectangle(3, 2) };
    const first = createFacilityTileLayout(input);
    const second = createFacilityTileLayout(input);

    expect(second).toEqual(first);
    expect(first.floor).toHaveLength(6);
    expect(new Set(first.floor.map((entry) => `${entry.tile.x},${entry.tile.y}`)).size).toBe(6);
    expect(first.floor.every((entry) => ['floor-a', 'floor-b', 'floor-cable'].includes(entry.frame))).toBe(true);
  });

  it('derives rear walls and front occluders from actual tile adjacency instead of a full-map bitmap', () => {
    const layout = createFacilityTileLayout({ visualKey: 'starter-office', floorTiles: rectangle(3, 2) });

    expect(layout.rear.map((entry) => `${entry.frame}@${entry.tile.x},${entry.tile.y}`)).toEqual([
      'rear-corner@0,0',
      'rear-wall-y@1,0',
      'rear-wall-y@2,0',
      'rear-wall-x@0,1',
    ]);
    expect(layout.front.map((entry) => `${entry.frame}@${entry.tile.x},${entry.tile.y}`)).toEqual([
      'front-plinth-x@2,0',
      'front-plinth-y@0,1',
      'front-plinth-y@1,1',
      'front-corner@2,1',
    ]);
  });

  it('uses deterministic wall variations and joins two centered right-wall window modules for the home layout', () => {
    const layout = createFacilityTileLayout({
      floorTiles: rectangle(6, 5),
      layoutStyle: {
        variantSeed: 'home',
        floorFrames: ['floor-a', 'floor-b', 'floor-cable'],
        rearWallXFrames: ['rear-wall-x', 'rear-wall-x-accent'],
        rearWallYFrames: ['rear-wall-y', 'rear-wall-y-accent'],
        rearCornerFrame: 'rear-corner',
        rightWallCenterWindowFrames: ['rear-window-y-left', 'rear-window-y-right'],
      },
    });

    expect(layout.rear.filter((entry) => entry.tile.y === 0).map((entry) => `${entry.frame}@${entry.tile.x}`)).toEqual([
      'rear-corner@0',
      'rear-wall-y@1',
      'rear-window-y-left@2',
      'rear-window-y-right@3',
      'rear-wall-y-accent@4',
      'rear-wall-y@5',
    ]);
    expect(new Set(layout.rear.filter((entry) => entry.tile.x === 0).map((entry) => entry.frame))).toEqual(new Set([
      'rear-corner',
      'rear-wall-x',
      'rear-wall-x-accent',
    ]));
  });

  it('uses every configured residential wall variation instead of dropping the third material family', () => {
    const layoutStyle = {
      variantSeed: 'home-seamless-forest-r05',
      floorFrames: ['floor-a', 'floor-b', 'floor-cable'],
      rearWallXFrames: ['rear-wall-x', 'rear-wall-x-accent', 'rear-wall-x-terracotta'],
      rearWallYFrames: ['rear-wall-y', 'rear-wall-y-accent', 'rear-wall-y-terracotta'],
      rearCornerFrame: 'rear-corner',
    } as unknown as FacilityTileAtlasLayoutStyle;

    const first = createFacilityTileLayout({ floorTiles: rectangle(12, 12), layoutStyle });
    const second = createFacilityTileLayout({ floorTiles: rectangle(12, 12), layoutStyle });

    expect(second).toEqual(first);
    expect(new Set(first.rear.filter((entry) => entry.tile.x === 0).map((entry) => entry.frame))).toEqual(new Set([
      'rear-corner',
      'rear-wall-x',
      'rear-wall-x-accent',
      'rear-wall-x-terracotta',
    ]));
    expect(new Set(first.rear.filter((entry) => entry.tile.y === 0).map((entry) => entry.frame))).toEqual(new Set([
      'rear-corner',
      'rear-wall-y',
      'rear-wall-y-accent',
      'rear-wall-y-terracotta',
    ]));
  });

  it('clusters residential floor variants into coherent material zones', () => {
    const layoutStyle = {
      variantSeed: 'home-seamless-forest-r05',
      floorFrames: ['floor-cable', 'floor-cable', 'floor-cable', 'floor-a', 'floor-b'],
      floorVariantBlockSize: [2, 2],
      rearWallXFrames: ['rear-wall-x'],
      rearWallYFrames: ['rear-wall-y'],
      rearCornerFrame: 'rear-corner',
    } as unknown as FacilityTileAtlasLayoutStyle;

    const layout = createFacilityTileLayout({ floorTiles: rectangle(6, 4), layoutStyle });
    const frameAt = (x: number, y: number) => layout.floor.find((entry) => entry.tile.x === x && entry.tile.y === y)!.frame;

    for (let blockY = 0; blockY < 2; blockY += 1) {
      for (let blockX = 0; blockX < 3; blockX += 1) {
        const frames = new Set([
          frameAt(blockX * 2, blockY * 2),
          frameAt(blockX * 2 + 1, blockY * 2),
          frameAt(blockX * 2, blockY * 2 + 1),
          frameAt(blockX * 2 + 1, blockY * 2 + 1),
        ]);
        expect(frames.size, `block ${blockX},${blockY}`).toBe(1);
      }
    }
    expect(new Set(layout.floor.map((entry) => entry.frame)).size).toBeGreaterThan(1);
  });

  it('keeps facilities without a window profile on their standard rear wall frames', () => {
    const layout = createFacilityTileLayout({
      floorTiles: rectangle(6, 5),
      layoutStyle: {
        variantSeed: 'starter-office',
        floorFrames: ['floor-a', 'floor-b', 'floor-cable'],
        rearWallXFrames: ['rear-wall-x'],
        rearWallYFrames: ['rear-wall-y'],
        rearCornerFrame: 'rear-corner',
      },
    });

    expect(layout.rear.some((entry) => entry.frame.startsWith('rear-window'))).toBe(false);
    expect(layout.rear.some((entry) => entry.frame.endsWith('-accent'))).toBe(false);
  });

  it('handles sparse and empty tile sets without inventing topology', () => {
    expect(createFacilityTileLayout({ visualKey: 'home', floorTiles: [] })).toEqual({ floor: [], rear: [], front: [] });
    const layout = createFacilityTileLayout({ visualKey: 'home', floorTiles: [{ x: 2, y: 4 }] });
    expect(layout.floor).toHaveLength(1);
    expect(layout.rear).toEqual([{ frame: 'rear-corner', tile: { x: 2, y: 4 }, layer: 'rear' }]);
    expect(layout.front).toEqual([{ frame: 'front-corner', tile: { x: 2, y: 4 }, layer: 'front' }]);
  });

  it('composites connected rear walls before floor images so every real floor surface owns the final pixel', () => {
    const world = projectFacilityTileLayout(
      createFacilityTileLayout({ visualKey: 'home', floorTiles: rectangle(2, 1) }),
      { x: 525, y: 150 },
    );

    const pass = createFacilityTileBasePass(world);

    expect(pass.map((entry) => entry.layer)).toEqual(['rear', 'rear', 'floor', 'floor']);
    expect(pass.slice(-world.floor.length)).toEqual(world.floor);
  });

  it('projects atlas modules onto the shared isometric basis and puts front modules past the tile edge depth', () => {
    const layout = createFacilityTileLayout({ visualKey: 'home', floorTiles: [{ x: 2, y: 1 }] });
    const world = projectFacilityTileLayout(layout, { x: 525, y: 150 });

    expect(world.floor[0]).toMatchObject({ worldPosition: { x: 557, y: 198 } });
    expect(world.rear[0]).toMatchObject({ worldPosition: { x: 557, y: 198 } });
    expect(world.front[0]).toMatchObject({
      frame: 'front-corner',
      worldPosition: { x: 557, y: 198 },
      depthAnchor: { x: 557, y: 214.5 },
    });
    const itemAtTileEdge = createWorldDepthKey({ x: 557, y: 214 }, 'item:test');
    const frontOccluder = createWorldDepthKey(world.front[0]!.depthAnchor!, 'facility-front:2,1');
    expect([frontOccluder, itemAtTileEdge].sort(compareWorldDepth).map((entry) => entry.stableInstanceId)).toEqual([
      'item:test',
      'facility-front:2,1',
    ]);
  });
});
