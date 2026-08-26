import type { PlaceableOrientation } from '../game/assets/VisualProductionPackage';

export interface RackMountBay1x {
  readonly bayIndex: number;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface RackFaceplatePlacementProfile1x {
  readonly rackVisualKey: string;
  readonly orientation: PlaceableOrientation;
  readonly authoredRequiredU: number;
  readonly referenceBayCapacityU: number;
  readonly referenceBayIndex: number;
  readonly referenceOccupiedBounds1x: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  };
  readonly imageOffsetFromOccupiedBounds1x: readonly [number, number];
}

export interface RackMountedServerPresentation {
  readonly visualKey: string;
  readonly rackVisualKey: string;
  readonly orientation: PlaceableOrientation;
  readonly bayIndex: number;
  readonly center1x: { readonly x: number; readonly y: number };
  readonly displaySize1x: { readonly width: number; readonly height: number };
  readonly bounds1x: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
  readonly imageTopLeft1x: { readonly x: number; readonly y: number };
}

export function createRackMountedServerPresentation(input: {
  readonly visualKey: string;
  readonly rackVisualKey: string;
  readonly orientation: PlaceableOrientation;
  readonly startU: number;
  readonly requiredU: number;
  readonly totalU: number;
  readonly installationBayCapacityU: number;
  readonly authoredMountCapacityU?: number;
  readonly mountBays1x: readonly RackMountBay1x[];
  readonly faceplateProfile: RackFaceplatePlacementProfile1x;
}): RackMountedServerPresentation {
  assertPositiveInteger(input.startU, 'startU');
  assertPositiveInteger(input.requiredU, 'requiredU');
  assertPositiveInteger(input.totalU, 'totalU');
  assertPositiveInteger(input.installationBayCapacityU, 'installationBayCapacityU');
  if (input.authoredMountCapacityU !== undefined) {
    assertPositiveInteger(input.authoredMountCapacityU, 'authoredMountCapacityU');
    if (input.authoredMountCapacityU !== input.installationBayCapacityU) {
      throw new Error('Authored rack mount capacity does not match the domain installation bay capacity.');
    }
  }
  if (input.totalU % input.installationBayCapacityU !== 0) {
    throw new Error('Rack totalU must divide exactly into physical installation bays.');
  }

  const expectedBayCount = input.totalU / input.installationBayCapacityU;
  if (input.mountBays1x.length !== expectedBayCount) {
    throw new Error(`Rack requires exactly ${numberWord(expectedBayCount)} mount bays for its physical installation layout.`);
  }
  for (const [index, bay] of input.mountBays1x.entries()) {
    if (bay.bayIndex !== index) throw new Error('Rack mount bay indexes must be contiguous and ordered from zero.');
    for (const [label, value] of [['x', bay.x], ['y', bay.y], ['width', bay.width], ['height', bay.height]] as const) {
      if (!Number.isFinite(value) || ((label === 'width' || label === 'height') && value <= 0)) {
        throw new Error(`Rack mount bay ${label} must be finite${label === 'width' || label === 'height' ? ' and positive' : ''}.`);
      }
    }
  }

  assertFaceplateProfileMatchesInstallation(input);

  const occupiedEndU = input.startU + input.requiredU - 1;
  if (occupiedEndU > input.totalU) throw new Error('Installed server exceeds the rack U range.');
  const bayIndex = Math.floor((input.startU - 1) / input.installationBayCapacityU);
  const occupiedEndBayIndex = Math.floor((occupiedEndU - 1) / input.installationBayCapacityU);
  if (bayIndex !== occupiedEndBayIndex) throw new Error('Installed server crosses a physical rack bay boundary.');

  const bay = input.mountBays1x[bayIndex]!;
  const referenceBay = input.mountBays1x[input.faceplateProfile.referenceBayIndex]!;
  if (Math.abs(bay.width - referenceBay.width) > RACK_PROFILE_ALIGNMENT_EPSILON_1X
    || Math.abs(bay.height - referenceBay.height) > RACK_PROFILE_ALIGNMENT_EPSILON_1X) {
    throw new Error('Rack faceplate target bay must be translation-equivalent to its reference bay without resizing.');
  }
  const localStartU = (input.startU - 1) % input.installationBayCapacityU;
  const bounds1x = createOccupiedBounds1x(
    bay,
    localStartU,
    input.requiredU,
    input.installationBayCapacityU,
  );
  return {
    visualKey: input.visualKey,
    rackVisualKey: input.rackVisualKey,
    orientation: input.orientation,
    bayIndex,
    center1x: {
      x: bounds1x.x + bounds1x.width / 2,
      y: bounds1x.y + bounds1x.height / 2,
    },
    displaySize1x: { width: bounds1x.width, height: bounds1x.height },
    bounds1x,
    imageTopLeft1x: {
      x: bounds1x.x + input.faceplateProfile.imageOffsetFromOccupiedBounds1x[0],
      y: bounds1x.y + input.faceplateProfile.imageOffsetFromOccupiedBounds1x[1],
    },
  };
}

const RACK_PROFILE_ALIGNMENT_EPSILON_1X = 0.001;
const ISOMETRIC_MOUNT_PLANE_VERTICAL_PER_HORIZONTAL_1X = 0.5;

function assertFaceplateProfileMatchesInstallation(input: {
  readonly rackVisualKey: string;
  readonly orientation: PlaceableOrientation;
  readonly requiredU: number;
  readonly installationBayCapacityU: number;
  readonly mountBays1x: readonly RackMountBay1x[];
  readonly faceplateProfile: RackFaceplatePlacementProfile1x;
}): void {
  const profile = input.faceplateProfile;
  if (profile.rackVisualKey !== input.rackVisualKey) {
    throw new Error('Rack faceplate profile rackVisualKey does not match the installed rack.');
  }
  if (profile.orientation !== input.orientation) {
    throw new Error('Rack faceplate profile orientation does not match the installed rack.');
  }
  if (profile.authoredRequiredU !== input.requiredU) {
    throw new Error('Rack faceplate profile authored requiredU does not match the installed server.');
  }
  if (profile.referenceBayCapacityU !== input.installationBayCapacityU) {
    throw new Error('Rack faceplate profile reference bay capacity does not match the installation bay capacity.');
  }
  if (!Number.isInteger(profile.referenceBayIndex)
    || profile.referenceBayIndex < 0
    || profile.referenceBayIndex >= input.mountBays1x.length) {
    throw new Error('Rack faceplate profile reference bay index does not exist in the authored rack.');
  }
  for (const value of profile.imageOffsetFromOccupiedBounds1x) {
    if (!Number.isFinite(value)) throw new Error('Rack faceplate profile image offset must be finite.');
  }
  const referenceBay = input.mountBays1x[profile.referenceBayIndex]!;
  const expectedReferenceBounds = createOccupiedBounds1x(
    referenceBay,
    0,
    profile.authoredRequiredU,
    profile.referenceBayCapacityU,
  );
  const actualReferenceBounds = profile.referenceOccupiedBounds1x;
  for (const key of ['x', 'y', 'width', 'height'] as const) {
    if (!Number.isFinite(actualReferenceBounds[key])
      || Math.abs(actualReferenceBounds[key] - expectedReferenceBounds[key]) > RACK_PROFILE_ALIGNMENT_EPSILON_1X) {
      throw new Error('Rack faceplate profile reference occupied bounds do not match its authored mount bay.');
    }
  }
}

function createOccupiedBounds1x(
  bay: RackMountBay1x,
  localStartU: number,
  requiredU: number,
  installationBayCapacityU: number,
): { readonly x: number; readonly y: number; readonly width: number; readonly height: number } {
  // The bay is an axis-aligned bound around an isometric vertical plane. Its
  // diagonal top/bottom edge contributes one fixed planar span regardless of
  // how many U are occupied; only the vertical rail span is divided into U.
  const planarSpan = bay.width * ISOMETRIC_MOUNT_PLANE_VERTICAL_PER_HORIZONTAL_1X;
  const verticalRailSpan = bay.height - planarSpan;
  if (verticalRailSpan <= 0) {
    throw new Error('Rack mount bay must retain a positive vertical rail span after isometric projection.');
  }
  const verticalPixelsPerU = verticalRailSpan / installationBayCapacityU;
  const height = planarSpan + requiredU * verticalPixelsPerU;
  const bottomY = bay.y + bay.height - localStartU * verticalPixelsPerU;
  return { x: bay.x, y: bottomY - height, width: bay.width, height };
}

function assertPositiveInteger(value: number, label: string): void {
  if (!Number.isInteger(value) || value <= 0) throw new Error(`${label} must be a positive integer.`);
}

function numberWord(value: number): string {
  return value === 1 ? 'one' : value === 2 ? 'two' : String(value);
}
