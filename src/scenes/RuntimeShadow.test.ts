import { describe, expect, it } from 'vitest';
import { createEllipseShadowRings, createGroundAttachmentShadowRings, getCompositeAlpha } from './RuntimeShadow';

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

  it('keeps the wide cast subtle while capping fully overlapped opacity at the authored value', () => {
    const shadow = createGroundAttachmentShadowRings({
      centerPixels1x: [129.000042, 150.652687],
      radiusPixels1x: [21.759998, 3],
      softRadiusPixels1x: 3,
      alpha: 0.19,
      color: 0x0b1722,
      ringCount: 8,
    }, [128, 150]);

    expect(shadow.cast).toHaveLength(8);
    expect(shadow.contact).toHaveLength(8);
    expect(getCompositeAlpha(shadow.cast.map((ring) => ring.alpha))).toBeCloseTo(0.038, 12);
    expect(getCompositeAlpha([
      ...shadow.cast.map((ring) => ring.alpha),
      ...shadow.contact.map((ring) => ring.alpha),
    ])).toBeCloseTo(0.19, 12);
    expect(shadow.contact[0]).toEqual(expect.objectContaining({
      centerX: 128,
      centerY: 149,
      radiusY: 2,
    }));
    expect(shadow.contact[0]!.radiusX).toBeCloseTo(17.3199985, 12);
    expect(shadow.contact[0]!.centerY - shadow.contact[0]!.radiusY).toBe(147);
    expect(shadow.contact[0]!.centerY + shadow.contact[0]!.radiusY).toBe(151);
  });

  it.each([
    {
      name: 'compact rack', supportCenterX: 128, supportBottomY: 150,
      contract: { centerPixels1x: [129.000042, 150.652687], radiusPixels1x: [21.759998, 3], softRadiusPixels1x: 3, alpha: 0.19 },
    },
    {
      name: 'sofa', supportCenterX: 111.5, supportBottomY: 143,
      contract: { centerPixels1x: [113.000038, 120.015124], radiusPixels1x: [50, 18], softRadiusPixels1x: 4, alpha: 0.2 },
    },
    {
      name: 'research-seat static layer', supportCenterX: 105, supportBottomY: 141,
      contract: { centerPixels1x: [128, 160], radiusPixels1x: [54, 7], softRadiusPixels1x: 3, alpha: 0.19 },
    },
    {
      name: 'expansion rack', supportCenterX: 129.5, supportBottomY: 156,
      contract: { centerPixels1x: [129, 171.772703], radiusPixels1x: [64, 7.04], softRadiusPixels1x: 3, alpha: 0.19 },
    },
    {
      name: 'standing character ground line', supportCenterX: 0, supportBottomY: 0,
      contract: { centerPixels1x: [0, 1], radiusPixels1x: [13, 4], softRadiusPixels1x: 2, alpha: 0.16 },
    },
  ] as const)('straddles the $name support edge instead of inferring contact from cast height', ({ supportCenterX, supportBottomY, contract }) => {
    const shadow = createGroundAttachmentShadowRings({
      ...contract,
      color: 0x0b1722,
      ringCount: 8,
    }, [supportCenterX, supportBottomY]);

    const outer = shadow.contact[0]!;
    const core = shadow.contact.at(-1)!;
    expect(outer.centerX).toBe(supportCenterX);
    expect(outer.centerY - outer.radiusY).toBe(supportBottomY - 3);
    expect(outer.centerY + outer.radiusY).toBe(supportBottomY + 1);
    expect(core.centerY - core.radiusY).toBe(supportBottomY - 2);
    expect(core.centerY + core.radiusY).toBe(supportBottomY);

    const castAtContact = shadow.cast.filter((ring) => (
      ((outer.centerX - ring.centerX) / ring.radiusX) ** 2
        + ((outer.centerY - ring.centerY) / ring.radiusY) ** 2
    ) <= 1);
    expect(getCompositeAlpha([
      ...castAtContact.map((ring) => ring.alpha),
      ...shadow.contact.map((ring) => ring.alpha),
    ])).toBeCloseTo(contract.alpha, 12);
  });
});
