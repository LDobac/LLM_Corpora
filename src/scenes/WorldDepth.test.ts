import { describe, expect, it } from 'vitest';
import { compareWorldDepth, createWorldDepthKey, projectPixelDepthAnchor } from './WorldDepth';

describe('shared occludable world depth', () => {
  it('projects C0 pixel depth anchors from sprite placement and pixel origin', () => {
    expect(projectPixelDepthAnchor(
      { x: 525, y: 150 },
      [128.000031, 110.01512],
      [144.640045, 111.295122],
    )).toEqual({ x: 541.640014, y: 151.280002 });
    expect(projectPixelDepthAnchor(
      { x: 525, y: 150 },
      [128.000015, 110.015114],
      [123.200027, 102.175122],
    )).toEqual({ x: 520.200012, y: 142.160008 });
  });

  it('uses one world-depth order across facility, furniture, equipment, and character classes', () => {
    const frontFacility = createWorldDepthKey({ x: 500, y: 180 }, 'facility:wall-front');
    const backCharacter = createWorldDepthKey({ x: 520, y: 170 }, 'character:researcher-1');
    const furniture = createWorldDepthKey({ x: 510, y: 175 }, 'furniture:seat-1');

    expect([frontFacility, backCharacter, furniture].sort(compareWorldDepth).map((item) => item.stableInstanceId)).toEqual([
      'character:researcher-1',
      'furniture:seat-1',
      'facility:wall-front',
    ]);
  });

  it('breaks equal Y ties by X and then stable instance ID without class bands', () => {
    const keys = [
      createWorldDepthKey({ x: 20, y: 10 }, 'furniture:z'),
      createWorldDepthKey({ x: 10, y: 10 }, 'character:b'),
      createWorldDepthKey({ x: 10, y: 10 }, 'facility:a'),
    ];

    expect(keys.sort(compareWorldDepth).map((item) => item.stableInstanceId)).toEqual([
      'character:b',
      'facility:a',
      'furniture:z',
    ]);
    expect(keys[0].quantizedY).toBe(10 * 1024);
  });

  it('uses UTF-8 byte order rather than locale collation for stable IDs', () => {
    const keys = [
      createWorldDepthKey({ x: 10, y: 10 }, 'é'),
      createWorldDepthKey({ x: 10, y: 10 }, 'z'),
    ];
    expect(keys.sort(compareWorldDepth).map((item) => item.stableInstanceId)).toEqual(['z', 'é']);
  });
});
