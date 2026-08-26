import { describe, expect, it } from 'vitest';
import { createRackMountedServerPresentation } from './RackMountedServerPresentation';
import compactO000MetadataRaw from '../../public/assets/runtime/equipment/compact-rack/c3-b-r02p01/equipment_compact-rack_o000_c3-b-r02p01.metadata.json?raw';
import compactO090MetadataRaw from '../../public/assets/runtime/equipment/compact-rack/c3-b-r02p01/equipment_compact-rack_o090_c3-b-r02p01.metadata.json?raw';
import visualProductionManifestRaw from '../../public/assets/runtime/visual-production/r01/visual-production-r01.manifest.json?raw';

const COMPACT_RACK_MOUNTS = {
  o000: parseStandaloneRackMount(compactO000MetadataRaw),
  o090: parseStandaloneRackMount(compactO090MetadataRaw),
} as const;
const HIGH_DENSITY_O090_MOUNT_BAYS = readProductionMountBays('high-density-rack', 'o090');

describe('rack-mounted server presentation', () => {
  it('preserves the isometric mounting-plane span and apportions only vertical rail travel across U slots', () => {
    const bay = { bayIndex: 0, x: 0, y: -60, width: 20, height: 60 };
    const expectedBounds = {
      x: 0,
      y: -43.333333333333336,
      width: 20,
      height: 43.333333333333336,
    };
    const presentation = createRackMountedServerPresentation({
      visualKey: 'basic-server',
      rackVisualKey: 'compact-rack',
      orientation: 'o000',
      startU: 1,
      requiredU: 4,
      totalU: 6,
      installationBayCapacityU: 6,
      mountBays1x: [bay],
      faceplateProfile: profile({
        rackVisualKey: 'compact-rack',
        authoredRequiredU: 4,
        referenceBayCapacityU: 6,
        referenceOccupiedBounds1x: expectedBounds,
      }),
    });

    expect(presentation.bounds1x).toEqual(expectedBounds);
  });

  it.each(['o000', 'o090'] as const)('keeps a compact-rack basic server in U1-U4 and leaves U5-U6 empty above it for %s', (orientation) => {
    const rackMount = COMPACT_RACK_MOUNTS[orientation];
    const bay = rackMount.mountBays1x[0]!;
    const faceplateProfile = readProductionFaceplateProfile('basic-server', 'compact-rack', orientation);
    const presentation = createRackMountedServerPresentation({
      visualKey: 'basic-server',
      rackVisualKey: 'compact-rack',
      orientation,
      startU: 1,
      requiredU: 4,
      totalU: 6,
      installationBayCapacityU: rackMount.capacityU,
      mountBays1x: rackMount.mountBays1x,
      faceplateProfile,
    });

    expect(presentation.visualKey).toBe('basic-server');
    expect(presentation.rackVisualKey).toBe('compact-rack');
    expect(presentation.orientation).toBe(orientation);
    expect(presentation.bayIndex).toBe(0);
    const expectedBounds = occupiedBoundsForStartU(bay, 0, 4, 6);
    expect(presentation.bounds1x.x).toBeCloseTo(expectedBounds.x);
    expect(presentation.bounds1x.y).toBeCloseTo(expectedBounds.y);
    expect(presentation.bounds1x.width).toBeCloseTo(expectedBounds.width);
    expect(presentation.bounds1x.height).toBeCloseTo(expectedBounds.height);
    expect(presentation.bounds1x.y - bay.y).toBeCloseTo(expectedBounds.y - bay.y);
    expect(presentation.imageTopLeft1x.x).toBeCloseTo(
      presentation.bounds1x.x + faceplateProfile.imageOffsetFromOccupiedBounds1x[0],
    );
    expect(presentation.imageTopLeft1x.y).toBeCloseTo(
      presentation.bounds1x.y + faceplateProfile.imageOffsetFromOccupiedBounds1x[1],
    );
  });

  it('translates the same tight native profile to an alternate startU without resizing it', () => {
    const rackMount = COMPACT_RACK_MOUNTS.o000;
    const faceplateProfile = readProductionFaceplateProfile('efficient-server', 'compact-rack', 'o000');
    const presentation = createRackMountedServerPresentation({
      visualKey: 'efficient-server',
      rackVisualKey: 'compact-rack',
      orientation: 'o000',
      startU: 5,
      requiredU: 2,
      totalU: 6,
      installationBayCapacityU: rackMount.capacityU,
      mountBays1x: rackMount.mountBays1x,
      faceplateProfile,
    });

    const expectedBounds = occupiedBoundsForStartU(rackMount.mountBays1x[0]!, 4, 2, 6);
    expect(presentation.bounds1x.x).toBeCloseTo(expectedBounds.x);
    expect(presentation.bounds1x.y).toBeCloseTo(expectedBounds.y);
    expect(presentation.bounds1x.width).toBeCloseTo(expectedBounds.width);
    expect(presentation.bounds1x.height).toBeCloseTo(expectedBounds.height);
    expect(presentation.imageTopLeft1x.x).toBeCloseTo(
      presentation.bounds1x.x + faceplateProfile.imageOffsetFromOccupiedBounds1x[0],
    );
    expect(presentation.imageTopLeft1x.y).toBeCloseTo(
      presentation.bounds1x.y + faceplateProfile.imageOffsetFromOccupiedBounds1x[1],
    );
  });

  it('uses the second authored physical bay and its local 30U axis for a dense-rack server', () => {
    const faceplateProfile = readProductionFaceplateProfile('compute-server-v3', 'high-density-rack', 'o090');
    const presentation = createRackMountedServerPresentation({
      visualKey: 'compute-server-v3',
      rackVisualKey: 'high-density-rack',
      orientation: 'o090',
      startU: 31,
      requiredU: 24,
      totalU: 60,
      installationBayCapacityU: 30,
      mountBays1x: HIGH_DENSITY_O090_MOUNT_BAYS,
      faceplateProfile,
    });

    expect(presentation.bayIndex).toBe(1);
    const expectedBounds = occupiedBoundsForStartU(HIGH_DENSITY_O090_MOUNT_BAYS[1]!, 0, 24, 30);
    expect(presentation.bounds1x.x).toBeCloseTo(expectedBounds.x);
    expect(presentation.bounds1x.y).toBeCloseTo(expectedBounds.y);
    expect(presentation.displaySize1x.width).toBeCloseTo(expectedBounds.width);
    expect(presentation.displaySize1x.height).toBeCloseTo(expectedBounds.height);
    expect(presentation.imageTopLeft1x.x).toBeCloseTo(
      presentation.bounds1x.x + faceplateProfile.imageOffsetFromOccupiedBounds1x[0],
    );
    expect(presentation.imageTopLeft1x.y).toBeCloseTo(
      presentation.bounds1x.y + faceplateProfile.imageOffsetFromOccupiedBounds1x[1],
    );
  });

  it('rejects mismatched authored bay counts and any server crossing a physical bay boundary', () => {
    const common = {
      visualKey: 'compute-server-v3',
      rackVisualKey: 'high-density-rack',
      orientation: 'o000' as const,
      totalU: 60,
      installationBayCapacityU: 30,
    };

    expect(() => createRackMountedServerPresentation({
      ...common,
      startU: 1,
      requiredU: 24,
      mountBays1x: [{ bayIndex: 0, x: -35, y: -78, width: 30, height: 82 }],
      faceplateProfile: profile({
        rackVisualKey: 'high-density-rack', authoredRequiredU: 24, referenceBayCapacityU: 30,
        referenceOccupiedBounds1x: occupiedBoundsAtStartU1(
          { bayIndex: 0, x: -35, y: -78, width: 30, height: 82 },
          24,
          30,
        ),
      }),
    })).toThrow(/two.*mount bays/i);

    expect(() => createRackMountedServerPresentation({
      ...common,
      startU: 19,
      requiredU: 24,
      mountBays1x: [
        { bayIndex: 0, x: -35, y: -78, width: 30, height: 82 },
        { bayIndex: 1, x: 5, y: -78, width: 30, height: 82 },
      ],
      faceplateProfile: profile({
        rackVisualKey: 'high-density-rack', authoredRequiredU: 24, referenceBayCapacityU: 30,
        referenceOccupiedBounds1x: occupiedBoundsAtStartU1(
          { bayIndex: 0, x: -35, y: -78, width: 30, height: 82 },
          24,
          30,
        ),
      }),
    })).toThrow(/crosses.*bay/i);
  });

  it('rejects rack metadata or a native profile whose authored U contract disagrees with the domain', () => {
    expect(() => createRackMountedServerPresentation({
      visualKey: 'efficient-server',
      rackVisualKey: 'compact-rack',
      orientation: 'o000',
      startU: 1,
      requiredU: 2,
      totalU: 6,
      installationBayCapacityU: 6,
      authoredMountCapacityU: 12,
      mountBays1x: [{ bayIndex: 0, x: -13, y: -60, width: 34, height: 72 }],
      faceplateProfile: profile({
        rackVisualKey: 'compact-rack', authoredRequiredU: 2, referenceBayCapacityU: 6,
        referenceOccupiedBounds1x: { x: -13, y: -12, width: 34, height: 24 },
      }),
    })).toThrow(/authored.*capacity.*domain/i);

    expect(() => createRackMountedServerPresentation({
      visualKey: 'basic-server',
      rackVisualKey: 'compact-rack',
      orientation: 'o000',
      startU: 1,
      requiredU: 4,
      totalU: 6,
      installationBayCapacityU: 6,
      mountBays1x: [{ bayIndex: 0, x: -13, y: -60, width: 34, height: 72 }],
      faceplateProfile: profile({
        rackVisualKey: 'compact-rack', authoredRequiredU: 2, referenceBayCapacityU: 6,
        referenceOccupiedBounds1x: { x: -13, y: -12, width: 34, height: 24 },
      }),
    })).toThrow(/profile.*requiredU/i);

    expect(() => createRackMountedServerPresentation({
      visualKey: 'basic-server',
      rackVisualKey: 'compact-rack',
      orientation: 'o000',
      startU: 1,
      requiredU: 4,
      totalU: 6,
      installationBayCapacityU: 6,
      mountBays1x: [{ bayIndex: 0, x: -13, y: -60, width: 34, height: 72 }],
      faceplateProfile: profile({
        rackVisualKey: 'compact-rack', authoredRequiredU: 4, referenceBayCapacityU: 6,
        referenceOccupiedBounds1x: { x: -13, y: -35, width: 34, height: 48 },
      }),
    })).toThrow(/reference.*occupied bounds/i);
  });

  it('rejects translating a bay-0 profile into a differently sized target bay', () => {
    const mismatchedBays = HIGH_DENSITY_O090_MOUNT_BAYS.map((bay, index) => index === 1
      ? { ...bay, width: bay.width + 1 }
      : bay);
    expect(() => createRackMountedServerPresentation({
      visualKey: 'compute-server-v3',
      rackVisualKey: 'high-density-rack',
      orientation: 'o090',
      startU: 31,
      requiredU: 24,
      totalU: 60,
      installationBayCapacityU: 30,
      mountBays1x: mismatchedBays,
      faceplateProfile: profile({
        rackVisualKey: 'high-density-rack',
        orientation: 'o090',
        authoredRequiredU: 24,
        referenceBayCapacityU: 30,
        referenceOccupiedBounds1x: occupiedBoundsAtStartU1(mismatchedBays[0]!, 24, 30),
      }),
    })).toThrow(/translation-equivalent.*without resizing/i);
  });
});

function profile(overrides: Partial<{
  rackVisualKey: string;
  orientation: 'o000' | 'o090';
  authoredRequiredU: number;
  referenceBayCapacityU: number;
  referenceBayIndex: number;
  referenceOccupiedBounds1x: { x: number; y: number; width: number; height: number };
  imageOffsetFromOccupiedBounds1x: readonly [number, number];
}> = {}) {
  return {
    rackVisualKey: 'basic-rack',
    orientation: 'o000' as const,
    authoredRequiredU: 4,
    referenceBayCapacityU: 12,
    referenceBayIndex: 0,
    referenceOccupiedBounds1x: { x: -30, y: -22, width: 60, height: 24 },
    imageOffsetFromOccupiedBounds1x: [0, 0] as const,
    ...overrides,
  };
}

interface RackMountFixture {
  readonly capacityU: number;
  readonly mountBays1x: readonly {
    readonly bayIndex: number;
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  }[];
}

interface ProductionFaceplateProfile {
  readonly rackVisualKey: string;
  readonly orientation: 'o000' | 'o090';
  readonly authoredRequiredU: number;
  readonly referenceBayCapacityU: number;
  readonly referenceBayIndex: number;
  readonly referenceOccupiedBounds1x: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
  readonly imageOffsetFromOccupiedBounds1x: readonly [number, number];
}

function parseStandaloneRackMount(raw: string): RackMountFixture {
  const metadata = JSON.parse(raw) as {
    rack_mount: {
      capacity_u: number;
      mount_bays_1x: readonly {
        bay_index: number;
        x: number;
        y: number;
        width: number;
        height: number;
      }[];
    };
  };
  return {
    capacityU: metadata.rack_mount.capacity_u,
    mountBays1x: metadata.rack_mount.mount_bays_1x.map((bay) => ({
      bayIndex: bay.bay_index,
      x: bay.x,
      y: bay.y,
      width: bay.width,
      height: bay.height,
    })),
  };
}

function readProductionMountBays(rackVisualKey: string, orientation: 'o000' | 'o090'): RackMountFixture['mountBays1x'] {
  const manifest = JSON.parse(visualProductionManifestRaw) as {
    placeables: readonly {
      visualKey: string;
      orientations: readonly {
        orientation: string;
        mountBays1x?: RackMountFixture['mountBays1x'];
      }[];
    }[];
  };
  const bays = manifest.placeables.find((rack) => rack.visualKey === rackVisualKey)
    ?.orientations.find((candidate) => candidate.orientation === orientation)
    ?.mountBays1x;
  if (bays === undefined) throw new Error(`Missing ${rackVisualKey} ${orientation} mount bays in the production manifest.`);
  return bays;
}

function readProductionFaceplateProfile(
  serverVisualKey: string,
  rackVisualKey: string,
  orientation: 'o000' | 'o090',
): ProductionFaceplateProfile {
  const manifest = JSON.parse(visualProductionManifestRaw) as {
    serverAssets: readonly {
      visualKey: string;
      rackFaceplateProfiles: readonly ProductionFaceplateProfile[];
    }[];
  };
  const profileValue = manifest.serverAssets.find((server) => server.visualKey === serverVisualKey)
    ?.rackFaceplateProfiles.find((candidate) => (
      candidate.rackVisualKey === rackVisualKey && candidate.orientation === orientation
    ));
  if (profileValue === undefined) {
    throw new Error(`Missing ${serverVisualKey} ${rackVisualKey} ${orientation} production faceplate profile.`);
  }
  return profileValue;
}

function occupiedBoundsAtStartU1(
  bay: RackMountFixture['mountBays1x'][number],
  requiredU: number,
  capacityU: number,
) {
  return occupiedBoundsForStartU(bay, 0, requiredU, capacityU);
}

function occupiedBoundsForStartU(
  bay: RackMountFixture['mountBays1x'][number],
  localStartU: number,
  requiredU: number,
  capacityU: number,
) {
  const planarSpan = bay.width * 0.5;
  const verticalRailSpan = bay.height - planarSpan;
  const verticalPixelsPerU = verticalRailSpan / capacityU;
  const height = planarSpan + requiredU * verticalPixelsPerU;
  const bottomY = bay.y + bay.height - localStartU * verticalPixelsPerU;
  return { x: bay.x, y: bottomY - height, width: bay.width, height };
}
