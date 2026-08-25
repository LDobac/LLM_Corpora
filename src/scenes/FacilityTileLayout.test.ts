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

  it('uses deterministic wall variations and joins the configured right-wall window pair for the home layout', () => {
    const layout = createFacilityTileLayout({
      floorTiles: rectangle(6, 5),
      layoutStyle: {
        variantSeed: 'home',
        floorFrames: ['floor-a', 'floor-b', 'floor-cable'],
        rearWallXFrames: ['rear-wall-x', 'rear-wall-x-accent'],
        rearWallYFrames: ['rear-wall-y', 'rear-wall-y-accent'],
        rearCornerFrame: 'rear-corner',
        rightWallWindowPairs: [['rear-window-y-left', 'rear-window-y-right']],
      } as unknown as FacilityTileAtlasLayoutStyle,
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

  it('distributes ordered window pairs across the longest right-wall run with one-tile end margins', () => {
    const basePair = ['rear-window-y-left', 'rear-window-y-right'] as const;
    const oceanPairs = [
      ['rear-window-y-ocean-porthole-left', 'rear-window-y-ocean-porthole-right'],
      ['rear-window-y-ocean-oval-left', 'rear-window-y-ocean-oval-right'],
      ['rear-window-y-ocean-observation-left', 'rear-window-y-ocean-observation-right'],
    ] as const;
    const spacePairs = [
      ['rear-window-y-space-angular-left', 'rear-window-y-space-angular-right'],
      ['rear-window-y-space-round-left', 'rear-window-y-space-round-right'],
      ['rear-window-y-space-panoramic-left', 'rear-window-y-space-panoramic-right'],
    ] as const;
    const layouts = [
      { width: 6, pairs: [basePair], expectedStarts: [2] },
      { width: 10, pairs: [basePair, basePair], expectedStarts: [1, 7] },
      { width: 14, pairs: [basePair, basePair, basePair, basePair], expectedStarts: [1, 4, 8, 11] },
      { width: 20, pairs: oceanPairs, expectedStarts: [1, 9, 17] },
      { width: 24, pairs: spacePairs, expectedStarts: [1, 11, 21] },
    ] as const;

    for (const { width, pairs, expectedStarts } of layouts) {
      const layout = createFacilityTileLayout({
        floorTiles: rectangle(width, 4),
        layoutStyle: {
          variantSeed: `windows-${width}`,
          floorFrames: ['floor-a'],
          rearWallXFrames: ['rear-wall-x'],
          rearWallYFrames: ['rear-wall-y'],
          rearCornerFrame: 'rear-corner',
          rightWallWindowPairs: pairs,
        } as unknown as FacilityTileAtlasLayoutStyle,
      });
      const windows = layout.rear.filter((entry) => entry.frame.startsWith('rear-window'));

      expect(windows.map((entry) => entry.tile.x), `width ${width}`).toEqual(
        expectedStarts.flatMap((start) => [start, start + 1]),
      );
      expect(windows.map((entry) => entry.frame), `width ${width}`).toEqual(pairs.flat());
      expect(windows.every((entry) => entry.tile.y === 0), `width ${width}`).toBe(true);
    }
  });

  it('fails fast when the longest right-wall run cannot preserve both end margins', () => {
    expect(() => createFacilityTileLayout({
      floorTiles: rectangle(7, 3),
      layoutStyle: {
        variantSeed: 'too-short-for-three-pairs',
        floorFrames: ['floor-a'],
        rearWallXFrames: ['rear-wall-x'],
        rearWallYFrames: ['rear-wall-y'],
        rearCornerFrame: 'rear-corner',
        rightWallWindowPairs: [
          ['rear-window-y-ocean-porthole-left', 'rear-window-y-ocean-porthole-right'],
          ['rear-window-y-ocean-oval-left', 'rear-window-y-ocean-oval-right'],
          ['rear-window-y-ocean-observation-left', 'rear-window-y-ocean-observation-right'],
        ],
      } as unknown as FacilityTileAtlasLayoutStyle,
    })).toThrow(/right-wall run.*window pairs.*end margins/i);
  });

  it('uses every configured wall frame when a profile explicitly provides compatibility variants', () => {
    const layoutStyle = {
      variantSeed: 'compatibility-wall-frame-fixture',
      floorFrames: ['floor-a', 'floor-b', 'floor-cable'],
      rearWallXFrames: ['rear-wall-x', 'rear-wall-x-accent', 'rear-wall-x-terracotta'],
      rearWallYFrames: ['rear-wall-y', 'rear-wall-y-accent', 'rear-wall-y-terracotta'],
      rearCornerFrame: 'rear-corner',
      rightWallWindowPairs: [],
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

  it('uses wood by default, a rug below the fixed workstation, and tile below the fixed rack', () => {
    const layoutStyle = {
      variantSeed: 'home-seamless-window-cap-r09',
      floorFrames: ['floor-cable'],
      fixedFixtureFloorFrames: {
        founderWorkstation: 'floor-b',
        serverRack: 'floor-a',
      },
      rearWallXFrames: ['rear-wall-x'],
      rearWallYFrames: ['rear-wall-y'],
      rearCornerFrame: 'rear-corner',
      rightWallWindowPairs: [],
    } as unknown as FacilityTileAtlasLayoutStyle;

    const layout = createFacilityTileLayout({
      floorTiles: rectangle(6, 4),
      layoutStyle,
      placedItems: [
        {
          kind: 'furniture',
          fixtureRole: 'founder-workstation',
          placementPolicy: 'fixed',
          origin: { x: 0, y: 0 },
          footprint: { width: 2, height: 2 },
        },
        {
          kind: 'server-rack',
          placementPolicy: 'fixed',
          origin: { x: 0, y: 2 },
          footprint: { width: 1, height: 1 },
        },
        {
          kind: 'server-rack',
          placementPolicy: 'player-managed',
          origin: { x: 3, y: 1 },
          footprint: { width: 2, height: 1 },
        },
      ],
    });
    const frameAt = (x: number, y: number) => layout.floor.find((entry) => entry.tile.x === x && entry.tile.y === y)!.frame;

    expect([frameAt(0, 0), frameAt(1, 0), frameAt(0, 1), frameAt(1, 1)]).toEqual([
      'floor-b',
      'floor-b',
      'floor-b',
      'floor-b',
    ]);
    expect(frameAt(0, 2)).toBe('floor-a');
    expect(frameAt(3, 1)).toBe('floor-cable');
    expect(frameAt(4, 1)).toBe('floor-cable');
    expect(layout.floor.filter((entry) => !(
      (entry.tile.x <= 1 && entry.tile.y <= 1)
      || (entry.tile.x === 0 && entry.tile.y === 2)
    )).every((entry) => entry.frame === 'floor-cable')).toBe(true);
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
        rightWallWindowPairs: [],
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
