import {
  parseRuntimeOrientationMetadata,
  type RuntimeAssetResolution,
  type RuntimeOrientation,
  type RuntimeOrientationMetadata,
} from './RuntimeAssetContract';
import {
  resolveRuntimeItemAtlasFrame,
  type RuntimeItemAtlasFrameProjection,
  type RuntimeItemAtlasPackage,
} from './RuntimeItemAtlasPackage';

export const BRIDGE_BAY_PACKAGE_REVISION = 'bridge-bay-r02p01';
export const BRIDGE_BAY_RUNTIME_ORIENTATION = 'o000' as const;

export interface BridgeBayRuntimeRepresentation {
  readonly resolution: RuntimeAssetResolution;
  readonly pixel_scale: 1 | 2;
  readonly texture_key: string;
  readonly sha256: string;
  readonly dimensions: readonly [number, number];
}

export interface ParsedBridgeBayComponentPackage {
  readonly manifest: {
    readonly schemaVersion: '1.0.0';
    readonly stableAssetId: string;
    readonly packageRevision: typeof BRIDGE_BAY_PACKAGE_REVISION;
    readonly candidateKey: string;
    readonly defaultResolution: '1x';
    readonly representations: readonly BridgeBayRuntimeRepresentation[];
  };
  readonly metadataByOrientation: Readonly<Record<'o000' | 'o090', RuntimeOrientationMetadata>>;
  requireSingleAnchor(orientation: 'o000' | 'o090'): RuntimeOrientationMetadata['occlusion']['anchors'][number];
}

export interface ParsedBridgeBayRuntimePackage {
  readonly index: {
    readonly emptyComposition: readonly ['static', 'chair-in'];
    readonly containsCharacter: false;
    readonly runtimeOrientation: 'o000';
    readonly unsupportedStates: readonly ['approach', 'pre_sit', 'sit_out', 'work', 'exit_sit', 'depart'];
    getStateComposition(state: string): null;
  };
  readonly authoritySync: Readonly<{
    readonly syncRevision: 'authority-pointer-sync-r02c01';
    readonly canonicalAuthoritySha256: '6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928';
  }>;
  readonly components: Readonly<{
    static: ParsedBridgeBayComponentPackage;
    chairIn: ParsedBridgeBayComponentPackage;
  }>;
}

export interface BridgeBayEmptySeatLayer<Component extends 'static' | 'chair-in' = 'static' | 'chair-in'> {
  readonly component: Component;
  readonly representation: BridgeBayRuntimeRepresentation;
  readonly metadata: RuntimeOrientationMetadata;
  readonly displayScale: 1 | 0.5;
  readonly runtimeFrame?: RuntimeItemAtlasFrameProjection;
}

export function createBridgeBayRuntimePackageFromItemAtlas(
  itemAtlas: RuntimeItemAtlasPackage,
): ParsedBridgeBayRuntimePackage {
  const semantic = object(itemAtlas.semanticCatalog.bridgeBay, 'item atlas Bridge Bay semantics');
  literal(semantic.packageRevision, BRIDGE_BAY_PACKAGE_REVISION, 'item atlas Bridge Bay packageRevision');
  literal(
    semantic.canonicalAuthoritySha256,
    '6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928',
    'item atlas Bridge Bay canonical authority',
  );
  const componentRecords = object(semantic.components, 'item atlas Bridge Bay components');
  const parseDerivedComponent = (component: 'static' | 'chair-in'): ParsedBridgeBayComponentPackage => {
    const record = object(componentRecords[component], `item atlas Bridge Bay ${component}`);
    const stableAssetId = string(record.stableAssetId, `${component}.stableAssetId`);
    const packageRevision = string(record.packageRevision, `${component}.packageRevision`);
    const candidateKey = string(record.candidateKey, `${component}.candidateKey`);
    literal(packageRevision, BRIDGE_BAY_PACKAGE_REVISION, `${component}.packageRevision`);
    const representations = array(record.representations, `${component}.representations`).map((value, index) => {
      const representation = object(value, `${component}.representations[${index}]`);
      const resolution = representation.resolution;
      if (resolution !== '1x' && resolution !== '2x') throw new Error(`Invalid ${component} derived resolution.`);
      const pixelScale = resolution === '1x' ? 1 : 2;
      literal(representation.pixelScale, pixelScale, `${component}.${resolution}.pixelScale`);
      const sourceTextureKey = string(representation.sourceTextureKey, `${component}.${resolution}.sourceTextureKey`);
      const sourceSha256 = string(representation.sourceSha256, `${component}.${resolution}.sourceSha256`);
      const sourceSizeValues = array(representation.sourceSize, `${component}.${resolution}.sourceSize`);
      if (sourceSizeValues.length !== 2
        || sourceSizeValues.some((dimension) => !Number.isInteger(dimension) || (dimension as number) <= 0)) {
        throw new Error(`${component}.${resolution}.sourceSize must contain two positive integers.`);
      }
      const sourceSize = [sourceSizeValues[0] as number, sourceSizeValues[1] as number] as const;
      const runtimeFrame = resolveRuntimeItemAtlasFrame(itemAtlas, sourceTextureKey, resolution);
      if (runtimeFrame.sourceSha256 !== sourceSha256
        || runtimeFrame.sourceSize[0] !== sourceSize[0]
        || runtimeFrame.sourceSize[1] !== sourceSize[1]) {
        throw new Error(`Derived Bridge Bay ${component} frame is detached from source authority.`);
      }
      return {
        resolution,
        pixel_scale: pixelScale,
        texture_key: sourceTextureKey,
        sha256: runtimeFrame.sourceSha256,
        dimensions: sourceSize,
      } satisfies BridgeBayRuntimeRepresentation;
    });
    const metadata = object(record.metadataByOrientation, `${component}.metadataByOrientation`);
    const o000 = parseRuntimeOrientationMetadata(metadata.o000, 'o000');
    const o090 = parseRuntimeOrientationMetadata(metadata.o090, 'o090');
    return {
      manifest: {
        schemaVersion: '1.0.0',
        stableAssetId,
        packageRevision: BRIDGE_BAY_PACKAGE_REVISION,
        candidateKey,
        defaultResolution: '1x',
        representations,
      },
      metadataByOrientation: { o000, o090 },
      requireSingleAnchor(orientation) {
        const occlusion = orientation === 'o000' ? o000.occlusion : o090.occlusion;
        if (occlusion.strategy !== 'single-anchor' || occlusion.anchors.length !== 1) {
          throw new Error(`${component} ${orientation} must retain one derived occlusion anchor.`);
        }
        return occlusion.anchors[0]!;
      },
    };
  };
  return {
    index: {
      emptyComposition: ['static', 'chair-in'],
      containsCharacter: false,
      runtimeOrientation: 'o000',
      unsupportedStates: ['approach', 'pre_sit', 'sit_out', 'work', 'exit_sit', 'depart'],
      getStateComposition: () => null,
    },
    authoritySync: {
      syncRevision: 'authority-pointer-sync-r02c01',
      canonicalAuthoritySha256: '6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928',
    },
    components: {
      static: parseDerivedComponent('static'),
      chairIn: parseDerivedComponent('chair-in'),
    },
  };
}

export function resolveBridgeBayEmptySeatLayers(
  runtimePackage: ParsedBridgeBayRuntimePackage,
  resolution: RuntimeAssetResolution,
  orientation: Extract<RuntimeOrientation, 'o000' | 'o090'> = BRIDGE_BAY_RUNTIME_ORIENTATION,
  itemAtlas?: RuntimeItemAtlasPackage,
): readonly [BridgeBayEmptySeatLayer<'static'>, BridgeBayEmptySeatLayer<'chair-in'>] {
  const resolve = <Component extends 'static' | 'chair-in'>(
    component: Component,
    parsed: ParsedBridgeBayComponentPackage,
  ): BridgeBayEmptySeatLayer<Component> => {
    const representation = parsed.manifest.representations.find((candidate) => candidate.resolution === resolution
      && candidate.texture_key.includes(`::${orientation}::`));
    if (representation === undefined) throw new Error(`Missing ${component} ${orientation} ${resolution} representation.`);
    return {
      component,
      representation,
      metadata: parsed.metadataByOrientation[orientation],
      displayScale: resolution === '1x' ? 1 : 0.5,
      ...(itemAtlas === undefined ? {} : {
        runtimeFrame: resolveRuntimeItemAtlasFrame(itemAtlas, representation.texture_key, resolution),
      }),
    };
  };
  return [
    resolve('static', runtimePackage.components.static),
    resolve('chair-in', runtimePackage.components.chairIn),
  ];
}

function object(value: unknown, label: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error(`${label} must be an object.`);
  return value as Record<string, unknown>;
}

function array(value: unknown, label: string): unknown[] {
  if (!Array.isArray(value)) throw new Error(`${label} must be an array.`);
  return value;
}

function string(value: unknown, label: string): string {
  if (typeof value !== 'string' || value.length === 0) throw new Error(`${label} must be a non-empty string.`);
  return value;
}

function literal<T>(value: unknown, expected: T, label: string): asserts value is T {
  if (value !== expected) throw new Error(`${label} must be ${String(expected)}.`);
}
