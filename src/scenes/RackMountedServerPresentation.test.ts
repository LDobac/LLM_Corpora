import { describe, expect, it } from 'vitest';
import { createRackMountedServerPresentation } from './RackMountedServerPresentation';

describe('rack-mounted server presentation', () => {
  it('fits a server into the authored single-bay mount surface from the bottom U upward', () => {
    const presentation = createRackMountedServerPresentation({
      visualKey: 'compute-server',
      orientation: 'o000',
      startU: 1,
      requiredU: 4,
      totalU: 12,
      installationBayCapacityU: 12,
      mountBays1x: [{ bayIndex: 0, x: -30, y: -70, width: 60, height: 72 }],
    });

    expect(presentation).toMatchObject({
      visualKey: 'compute-server',
      orientation: 'o000',
      bayIndex: 0,
      center1x: { x: 0, y: -10 },
      displaySize1x: { width: 60, height: 24 },
      bounds1x: { x: -30, y: -22, width: 60, height: 24 },
    });
  });

  it('uses the second authored physical bay and its local 30U axis for a dense-rack server', () => {
    const presentation = createRackMountedServerPresentation({
      visualKey: 'compute-server-v3',
      orientation: 'o090',
      startU: 31,
      requiredU: 24,
      totalU: 60,
      installationBayCapacityU: 30,
      mountBays1x: [
        { bayIndex: 0, x: -35, y: -78, width: 30, height: 82 },
        { bayIndex: 1, x: 5, y: -78, width: 30, height: 82 },
      ],
    });

    expect(presentation.bayIndex).toBe(1);
    expect(presentation.center1x.x).toBe(20);
    expect(presentation.displaySize1x.width).toBe(30);
    expect(presentation.displaySize1x.height).toBeCloseTo(65.6);
    expect(presentation.bounds1x.y).toBeCloseTo(-61.6);
    expect(presentation.bounds1x.y + presentation.bounds1x.height).toBeCloseTo(4);
  });

  it('rejects mismatched authored bay counts and any server crossing a physical bay boundary', () => {
    const common = {
      visualKey: 'compute-server-v3',
      orientation: 'o000' as const,
      totalU: 60,
      installationBayCapacityU: 30,
    };

    expect(() => createRackMountedServerPresentation({
      ...common,
      startU: 1,
      requiredU: 24,
      mountBays1x: [{ bayIndex: 0, x: -35, y: -78, width: 30, height: 82 }],
    })).toThrow(/two.*mount bays/i);

    expect(() => createRackMountedServerPresentation({
      ...common,
      startU: 19,
      requiredU: 24,
      mountBays1x: [
        { bayIndex: 0, x: -35, y: -78, width: 30, height: 82 },
        { bayIndex: 1, x: 5, y: -78, width: 30, height: 82 },
      ],
    })).toThrow(/crosses.*bay/i);
  });

  it('rejects standalone rack metadata whose authored U capacity disagrees with the domain', () => {
    expect(() => createRackMountedServerPresentation({
      visualKey: 'efficient-server',
      orientation: 'o000',
      startU: 1,
      requiredU: 2,
      totalU: 6,
      installationBayCapacityU: 6,
      authoredMountCapacityU: 12,
      mountBays1x: [{ bayIndex: 0, x: -13, y: -60, width: 34, height: 72 }],
    })).toThrow(/authored.*capacity.*domain/i);
  });
});
