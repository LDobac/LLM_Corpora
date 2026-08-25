import type { PlaceableOrientation } from '../game/assets/VisualProductionPackage';

export interface RackMountBay1x {
  readonly bayIndex: number;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface RackMountedServerPresentation {
  readonly visualKey: string;
  readonly orientation: PlaceableOrientation;
  readonly bayIndex: number;
  readonly center1x: { readonly x: number; readonly y: number };
  readonly displaySize1x: { readonly width: number; readonly height: number };
  readonly bounds1x: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
}

export function createRackMountedServerPresentation(input: {
  readonly visualKey: string;
  readonly orientation: PlaceableOrientation;
  readonly startU: number;
  readonly requiredU: number;
  readonly totalU: number;
  readonly installationBayCapacityU: number;
  readonly authoredMountCapacityU?: number;
  readonly mountBays1x: readonly RackMountBay1x[];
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

  const occupiedEndU = input.startU + input.requiredU - 1;
  if (occupiedEndU > input.totalU) throw new Error('Installed server exceeds the rack U range.');
  const bayIndex = Math.floor((input.startU - 1) / input.installationBayCapacityU);
  const occupiedEndBayIndex = Math.floor((occupiedEndU - 1) / input.installationBayCapacityU);
  if (bayIndex !== occupiedEndBayIndex) throw new Error('Installed server crosses a physical rack bay boundary.');

  const bay = input.mountBays1x[bayIndex]!;
  const localStartU = (input.startU - 1) % input.installationBayCapacityU;
  const height = (input.requiredU / input.installationBayCapacityU) * bay.height;
  const bottomY = bay.y + bay.height - (localStartU / input.installationBayCapacityU) * bay.height;
  const y = bottomY - height;
  return {
    visualKey: input.visualKey,
    orientation: input.orientation,
    bayIndex,
    center1x: { x: bay.x + bay.width / 2, y: y + height / 2 },
    displaySize1x: { width: bay.width, height },
    bounds1x: { x: bay.x, y, width: bay.width, height },
  };
}

function assertPositiveInteger(value: number, label: string): void {
  if (!Number.isInteger(value) || value <= 0) throw new Error(`${label} must be a positive integer.`);
}

function numberWord(value: number): string {
  return value === 1 ? 'one' : value === 2 ? 'two' : String(value);
}
