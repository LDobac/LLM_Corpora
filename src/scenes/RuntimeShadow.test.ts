import { describe, expect, it } from 'vitest';
import { createEllipseShadowRings, getCompositeAlpha } from './RuntimeShadow';

describe('S2 engine shadow contract', () => {
  it('creates eight renderer-common source-over rings from logical 1x metadata', () => {
    const rings = createEllipseShadowRings({
      centerPixels1x: [111.5, 136],
      radiusPixels1x: [37.5, 3],
      softRadiusPixels1x: 3,
      alpha: 0.19,
      color: 0x0b1722,
      ringCount: 8,
    });

    expect(rings).toHaveLength(8);
    expect(rings[0]).toEqual(expect.objectContaining({ centerX: 111.5, centerY: 136, radiusX: 40.5, radiusY: 6 }));
    expect(rings[7]).toEqual(expect.objectContaining({ radiusX: 37.5, radiusY: 3 }));
    expect(getCompositeAlpha(rings.map((ring) => ring.alpha))).toBeCloseTo(0.19, 12);
    expect(rings.every((ring) => ring.color === 0x0b1722)).toBe(true);
  });

  it('keeps shadow geometry in logical 1x pixels regardless of texture resolution', () => {
    const rings = createEllipseShadowRings({
      centerPixels1x: [137.5, 139],
      radiusPixels1x: [29.5, 3],
      softRadiusPixels1x: 3,
      alpha: 0.19,
      color: 0x0b1722,
      ringCount: 8,
    });
    expect(rings[0].centerX).toBe(137.5);
    expect(rings[0].radiusX).toBe(32.5);
  });
});
