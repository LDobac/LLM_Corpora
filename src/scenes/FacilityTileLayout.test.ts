import { describe, expect, it } from 'vitest';
import { compareWorldDepth, createWorldDepthKey } from './WorldDepth';
import { createFacilityTileLayout, projectFacilityTileLayout } from './FacilityTileLayout';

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

  it('handles sparse and empty tile sets without inventing topology', () => {
    expect(createFacilityTileLayout({ visualKey: 'home', floorTiles: [] })).toEqual({ floor: [], rear: [], front: [] });
    const layout = createFacilityTileLayout({ visualKey: 'home', floorTiles: [{ x: 2, y: 4 }] });
    expect(layout.floor).toHaveLength(1);
    expect(layout.rear).toEqual([{ frame: 'rear-corner', tile: { x: 2, y: 4 }, layer: 'rear' }]);
    expect(layout.front).toEqual([{ frame: 'front-corner', tile: { x: 2, y: 4 }, layer: 'front' }]);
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
