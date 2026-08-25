import { describe, expect, it } from 'vitest';
import { INITIAL_GAME_CONTENT } from '../content/InitialGameContent';
import {
  BRIDGE_BAY_RUNTIME_BOOTSTRAP,
  parseBridgeBayRuntimePackage,
  resolveBridgeBayEmptySeatLayers,
  type BridgeBayRuntimePackageSource,
} from './BridgeBayRuntimePackage';
import {
  STANDALONE_RUNTIME_BOOTSTRAPS,
  parseStandaloneRuntimePackages,
  resolveStandaloneRuntimeProjection,
  type StandaloneRuntimePackageSource,
} from './StandaloneRuntimePackages';
import { parseFacilityTileAtlasPackage, type FacilityTileAtlasPackage } from './FacilityTileAtlasPackage';
import { parsePersonalPcDeskPackage, type PersonalPcDeskPackage } from './PersonalPcDeskPackage';
import {
  parseVisualProductionPackage,
  type VisualProductionPackage,
} from './VisualProductionPackage';
import visualProductionManifestRaw from '../../../public/assets/runtime/visual-production/r01/visual-production-r01.manifest.json?raw';
import facilityTileAtlasManifestRaw from '../../../public/assets/runtime/facility-tile-atlas/r10/facility-tile-atlas-r10.manifest.json?raw';
import personalPcDeskManifestRaw from '../../../public/assets/runtime/equipment/personal-pc-desk/r02/personal-pc-desk-r02.manifest.json?raw';

const RESOLUTIONS = ['1x', '2x'] as const;
const STARTING_EQUIPMENT_VISUAL_KEYS = {
  'personal-pc': 'personal-pc-desk',
} as const;
const runtimeJsonTextByPath = import.meta.glob('../../../public/assets/runtime/**/*.json', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Readonly<Record<string, string>>;

type CoverageKind = 'facility' | 'furniture' | 'rack' | 'server' | 'starting-equipment' | 'character';
type RuntimeVisualSource = 'bridge-bay-approved-empty-seat' | 'standalone-accepted' | 'facility-tile-atlas-r10' | 'personal-pc-desk-r02' | 'visual-production-r01';

interface VisualTarget {
  readonly kind: CoverageKind;
  readonly visualKey: string;
}

interface RuntimeVisualClaim extends VisualTarget {
  readonly source: RuntimeVisualSource;
  readonly stableAssetId: string;
  readonly resolutions: ReadonlySet<typeof RESOLUTIONS[number]>;
}

describe('runtime visual coverage', () => {
  const bridgeBayPackage = parseBridgeBayRuntimePackage(loadBridgeBaySource());
  const standalonePackages = parseStandaloneRuntimePackages(loadStandaloneSources());
  const facilityTileAtlasPackage = parseFacilityTileAtlasPackage(JSON.parse(facilityTileAtlasManifestRaw) as unknown);
  const personalPcDeskPackage = parsePersonalPcDeskPackage(JSON.parse(personalPcDeskManifestRaw) as unknown);
  const visualProductionPackage = parseVisualProductionPackage(JSON.parse(visualProductionManifestRaw) as unknown);
  const catalogTargets = collectCatalogTargets();
  const runtimeClaims = collectRuntimeClaims(bridgeBayPackage, standalonePackages, facilityTileAtlasPackage, personalPcDeskPackage, visualProductionPackage);

  it('maps all 6 facilities, 7 furniture items, 4 racks, and 9 servers to exactly one approved source', () => {
    const counts = countByKind(catalogTargets);

    expect(counts).toEqual({
      facility: 6,
      furniture: 7,
      rack: 4,
      server: 9,
      'starting-equipment': 1,
      character: 1,
    });
    expect(() => assertExactCoverage(catalogTargets, runtimeClaims)).not.toThrow();
  });

  it('keeps the observable catalog-to-source allocation collision-free', () => {
    expect(toAllocation(runtimeClaims)).toEqual({
      facility: {
        home: 'facility-tile-atlas-r10',
        'starter-office': 'facility-tile-atlas-r10',
        'expansion-office': 'facility-tile-atlas-r10',
        'data-center': 'facility-tile-atlas-r10',
        'ocean-facility': 'facility-tile-atlas-r10',
        'space-facility': 'facility-tile-atlas-r10',
      },
      furniture: {
        'personal-pc-desk': 'personal-pc-desk-r02',
        'research-seat': 'bridge-bay-approved-empty-seat',
        sofa: 'standalone-accepted',
        'coffee-machine': 'standalone-accepted',
        'data-center-hvac': 'standalone-accepted',
        'data-center-vent': 'standalone-accepted',
        'ocean-support-column': 'standalone-accepted',
      },
      rack: {
        'compact-rack': 'standalone-accepted',
        'basic-rack': 'visual-production-r01',
        'expansion-rack': 'visual-production-r01',
        'high-density-rack': 'visual-production-r01',
      },
      server: {
        'efficient-server': 'visual-production-r01',
        'basic-server': 'visual-production-r01',
        'compute-server': 'visual-production-r01',
        'efficient-server-v2': 'visual-production-r01',
        'efficient-server-v3': 'visual-production-r01',
        'balanced-server-v2': 'visual-production-r01',
        'balanced-server-v3': 'visual-production-r01',
        'compute-server-v2': 'visual-production-r01',
        'compute-server-v3': 'visual-production-r01',
      },
      'starting-equipment': {
        'personal-pc-desk': 'personal-pc-desk-r02',
      },
      character: {
        'character/staff-c': 'visual-production-r01',
      },
    });
  });

  it('provides both 1x and 2x runtime representations for every mapped visual', () => {
    assertExactCoverage(catalogTargets, runtimeClaims);

    expect(runtimeClaims.filter((claim) => (
      claim.resolutions.size !== RESOLUTIONS.length
      || RESOLUTIONS.some((resolution) => !claim.resolutions.has(resolution))
    ))).toEqual([]);
  });

  it('authors one native directional faceplate profile for every compatible server and rack pair', () => {
    const inventory = INITIAL_GAME_CONTENT.facilityCatalog.inventoryItemsById;
    const racks = Object.values(INITIAL_GAME_CONTENT.serverCatalog.racksByDefinitionId).map((rack) => ({
      visualKey: inventory[rack.definitionId]!.visualKey,
      installationBayCapacityU: rack.installationBayCapacityU ?? rack.totalU,
    }));
    const servers = Object.values(INITIAL_GAME_CONTENT.serverCatalog.serversByDefinitionId).map((server) => ({
      visualKey: inventory[server.definitionId]!.visualKey,
      requiredU: server.requiredU,
    }));
    const expected = servers.flatMap((server) => racks
      .filter((rack) => server.requiredU <= rack.installationBayCapacityU)
      .flatMap((rack) => (['o000', 'o090'] as const).map((orientation) => ({
        serverVisualKey: server.visualKey,
        rackVisualKey: rack.visualKey,
        orientation,
        authoredRequiredU: server.requiredU,
        referenceBayCapacityU: rack.installationBayCapacityU,
      }))));
    const actual = Object.values(visualProductionPackage.serverAssetsByVisualKey).flatMap((asset) => (
      asset.rackFaceplateProfiles.map((profile) => ({
        serverVisualKey: asset.visualKey,
        rackVisualKey: profile.rackVisualKey,
        orientation: profile.orientation,
        authoredRequiredU: profile.authoredRequiredU,
        referenceBayCapacityU: profile.referenceBayCapacityU,
      }))
    ));

    const byIdentity = (
      left: { readonly serverVisualKey: string; readonly rackVisualKey: string; readonly orientation: string },
      right: { readonly serverVisualKey: string; readonly rackVisualKey: string; readonly orientation: string },
    ) => (
      `${left.serverVisualKey}:${left.rackVisualKey}:${left.orientation}`
        .localeCompare(`${right.serverVisualKey}:${right.rackVisualKey}:${right.orientation}`)
    );
    expect(expected).toHaveLength(58);
    expect(actual).toHaveLength(expected.length);
    expect([...actual].sort(byIdentity)).toEqual([...expected].sort(byIdentity));
    expect(actual.filter((profile) => (
      profile.serverVisualKey === 'basic-server'
      && profile.rackVisualKey === 'compact-rack'
    ))).toHaveLength(2);
  });

  it('keeps seeded facility fixtures aligned with fixed-o000 standalone package footprints', () => {
    const seededFixtures = Object.values(INITIAL_GAME_CONTENT.facilityCatalog.facilitiesById)
      .flatMap((facility) => (facility.fixedFixtures ?? []).map((fixture) => ({ facility, fixture })));

    expect([...new Set(seededFixtures.map(({ fixture }) => (
      INITIAL_GAME_CONTENT.facilityCatalog.inventoryItemsById[fixture.definitionId]?.visualKey
    )))].sort()).toEqual(['data-center-hvac', 'data-center-vent', 'ocean-support-column']);

    for (const { facility, fixture } of seededFixtures) {
      const definition = INITIAL_GAME_CONTENT.facilityCatalog.inventoryItemsById[fixture.definitionId];
      if (definition === undefined || definition.footprint === undefined) {
        throw new Error(`Missing placeable fixture definition '${fixture.definitionId}' for '${facility.id}'.`);
      }
      const runtimePackage = standalonePackages.byVisualKey[definition.visualKey];
      if (runtimePackage === undefined) {
        throw new Error(`Missing standalone fixture package '${definition.visualKey}'.`);
      }
      expect(fixture.orientation, fixture.itemId).toBe('o000');
      expect(runtimePackage.rotationPolicy, fixture.itemId).toBe('fixed-o000');
      expect(runtimePackage.metadataByOrientation.o000.logicalFootprint, fixture.itemId).toEqual([
        definition.footprint.width,
        definition.footprint.height,
      ]);
    }
  });
});

function collectCatalogTargets(): readonly VisualTarget[] {
  const facilities = Object.values(INITIAL_GAME_CONTENT.facilityCatalog.facilitiesById)
    .map((definition) => target('facility', definition.visualKey));
  const inventory = Object.values(INITIAL_GAME_CONTENT.facilityCatalog.inventoryItemsById);
  const furniture = inventory
    .filter((definition) => definition.kind === 'furniture')
    .map((definition) => target('furniture', definition.visualKey));
  const racks = Object.values(INITIAL_GAME_CONTENT.serverCatalog.racksByDefinitionId)
    .map((definition) => requireInventoryTarget('rack', definition.definitionId));
  const servers = Object.values(INITIAL_GAME_CONTENT.serverCatalog.serversByDefinitionId)
    .map((definition) => requireInventoryTarget('server', definition.definitionId));
  const startingEquipment = INITIAL_GAME_CONTENT.setup.startingEquipment.map((definition) => {
    const visualKey = STARTING_EQUIPMENT_VISUAL_KEYS[definition.type];
    if (visualKey === undefined) throw new Error(`Missing starting-equipment visual mapping for '${definition.type}'.`);
    return target('starting-equipment', visualKey);
  });

  return [
    ...facilities,
    ...furniture,
    ...racks,
    ...servers,
    ...startingEquipment,
    target('character', 'character/staff-c'),
  ];
}

function collectRuntimeClaims(
  bridgeBayPackage: ReturnType<typeof parseBridgeBayRuntimePackage>,
  standalonePackages: ReturnType<typeof parseStandaloneRuntimePackages>,
  facilityTileAtlasPackage: FacilityTileAtlasPackage,
  personalPcDeskPackage: PersonalPcDeskPackage,
  visualProductionPackage: VisualProductionPackage,
): readonly RuntimeVisualClaim[] {
  const bridgeResolutions = new Set(RESOLUTIONS.filter((resolution) => (
    resolveBridgeBayEmptySeatLayers(bridgeBayPackage, resolution).length === 2
  )));
  const bridgeStableAssetId = bridgeBayPackage.components.static.manifest.stableAssetId;
  const bridgeClaims: RuntimeVisualClaim[] = [{
    kind: 'furniture',
    visualKey: requireStableVisualKey(bridgeStableAssetId, 'furniture/'),
    source: 'bridge-bay-approved-empty-seat',
    stableAssetId: bridgeStableAssetId,
    resolutions: bridgeResolutions,
  }];

  const standaloneClaims = Object.values(standalonePackages.byVisualKey).map((runtimePackage): RuntimeVisualClaim => {
    const kind = runtimePackage.stableAssetId.startsWith('furniture/') ? 'furniture' : 'rack';
    return {
      kind,
      visualKey: runtimePackage.visualKey,
      source: 'standalone-accepted',
      stableAssetId: runtimePackage.stableAssetId,
      resolutions: new Set(RESOLUTIONS.filter((resolution) => (
        resolveStandaloneRuntimeProjection(standalonePackages, runtimePackage.visualKey, 'o000', resolution) !== undefined
      ))),
    };
  });

  const personalPcDeskResolutions = new Set(RESOLUTIONS.filter((resolution) => (
    Object.values(personalPcDeskPackage.layersById).every((layer) => (
      layer.representations.some((representation) => representation.resolution === resolution)
    ))
  )));
  const personalPcDeskClaims: RuntimeVisualClaim[] = (['furniture', 'starting-equipment'] as const).map((kind) => ({
    kind,
    visualKey: personalPcDeskPackage.visualKey,
    source: 'personal-pc-desk-r02',
    stableAssetId: personalPcDeskPackage.stableAssetId,
    resolutions: personalPcDeskResolutions,
  }));

  const productionClaims: RuntimeVisualClaim[] = [
    ...Object.values(facilityTileAtlasPackage.atlasesByVisualKey).map((asset) => claimFromRepresentations(
      'facility',
      asset,
      asset.representations,
      'facility-tile-atlas-r10',
    )),
    ...Object.values(visualProductionPackage.placeablesByVisualKey)
      .filter((asset) => asset.visualKey !== 'personal-pc-station')
      .map((asset) => claimFromRepresentations(
        asset.visualKey === 'personal-pc-station' ? 'starting-equipment' : 'rack',
        asset,
        asset.orientations.flatMap((orientation) => orientation.representations),
      )),
    ...Object.values(visualProductionPackage.serverAssetsByVisualKey).map((asset) => claimFromRepresentations('server', asset, asset.representations)),
    {
      kind: 'character',
      visualKey: visualProductionPackage.character.stableAssetId,
      source: 'visual-production-r01',
      stableAssetId: visualProductionPackage.character.stableAssetId,
      resolutions: new Set(visualProductionPackage.character.representations.map((entry) => entry.resolution)),
    },
  ];

  return [...bridgeClaims, ...standaloneClaims, ...personalPcDeskClaims, ...productionClaims];
}

function claimFromRepresentations(
  kind: CoverageKind,
  asset: { readonly visualKey: string; readonly stableAssetId: string },
  representations: readonly { readonly resolution: typeof RESOLUTIONS[number] }[],
  source: RuntimeVisualSource = 'visual-production-r01',
): RuntimeVisualClaim {
  return {
    kind,
    visualKey: asset.visualKey,
    source,
    stableAssetId: asset.stableAssetId,
    resolutions: new Set(representations.map((entry) => entry.resolution)),
  };
}

function assertExactCoverage(targets: readonly VisualTarget[], claims: readonly RuntimeVisualClaim[]): void {
  const targetIds = new Set(targets.map(targetId));
  const missing: string[] = [];
  const duplicates: string[] = [];
  for (const targetValue of targets) {
    const owners = claims.filter((claim) => targetId(claim) === targetId(targetValue));
    if (owners.length === 0) missing.push(targetId(targetValue));
    if (owners.length > 1) duplicates.push(`${targetId(targetValue)} -> ${owners.map((owner) => owner.source).join(', ')}`);
  }
  const unexpected = claims.filter((claim) => !targetIds.has(targetId(claim))).map(targetId);
  if (missing.length !== 0 || duplicates.length !== 0 || unexpected.length !== 0) {
    throw new Error([
      'Runtime visual coverage is not exact; a normal catalog entry could reach Graphics fallback.',
      `Missing: ${missing.join(', ') || 'none'}.`,
      `Duplicates: ${duplicates.join('; ') || 'none'}.`,
      `Unexpected: ${unexpected.join(', ') || 'none'}.`,
    ].join(' '));
  }
}

function loadBridgeBaySource(): BridgeBayRuntimePackageSource {
  return {
    acceptance: readPublicJson(BRIDGE_BAY_RUNTIME_BOOTSTRAP.acceptance.url),
    index: readPublicJson(BRIDGE_BAY_RUNTIME_BOOTSTRAP.index.url),
    authoritySyncManifest: readPublicJson(BRIDGE_BAY_RUNTIME_BOOTSTRAP.authoritySync.manifest.url),
    authoritySyncAcceptance: readPublicJson(BRIDGE_BAY_RUNTIME_BOOTSTRAP.authoritySync.acceptance.url),
    components: BRIDGE_BAY_RUNTIME_BOOTSTRAP.components.map((component) => ({
      manifest: readPublicJson(component.manifest.url),
      metadataByOrientation: {
        o000: readPublicJson(requireOrientationUrl(component.metadata, 'o000')),
        o090: readPublicJson(requireOrientationUrl(component.metadata, 'o090')),
      },
    })),
  };
}

function loadStandaloneSources(): readonly StandaloneRuntimePackageSource[] {
  return STANDALONE_RUNTIME_BOOTSTRAPS.map((bootstrap) => ({
    bootstrap,
    acceptance: readPublicJson(bootstrap.acceptance.url),
    manifest: readPublicJson(bootstrap.manifest.url),
    metadataByOrientation: {
      o000: readPublicJson(requireOrientationUrl(bootstrap.metadata, 'o000')),
      o090: readPublicJson(requireOrientationUrl(bootstrap.metadata, 'o090')),
    },
  }));
}

function readPublicJson(publicUrl: string): unknown {
  const modulePath = `../../../public${publicUrl}`;
  const text = runtimeJsonTextByPath[modulePath];
  if (text === undefined) throw new Error(`Missing public runtime contract '${publicUrl}'.`);
  return JSON.parse(text) as unknown;
}

function requireOrientationUrl(
  pointers: readonly { readonly orientation: string; readonly url: string }[],
  orientation: 'o000' | 'o090',
): string {
  const pointer = pointers.find((candidate) => candidate.orientation === orientation);
  if (pointer === undefined) throw new Error(`Missing ${orientation} metadata pointer.`);
  return pointer.url;
}

function requireInventoryTarget(kind: 'rack' | 'server', definitionId: string): VisualTarget {
  const inventoryDefinition = INITIAL_GAME_CONTENT.facilityCatalog.inventoryItemsById[definitionId];
  if (inventoryDefinition === undefined) throw new Error(`Missing inventory definition '${definitionId}'.`);
  return target(kind, inventoryDefinition.visualKey);
}

function requireStableVisualKey(stableAssetId: string, prefix: string): string {
  if (!stableAssetId.startsWith(prefix) || stableAssetId.length === prefix.length) {
    throw new Error(`Stable asset '${stableAssetId}' does not provide a ${prefix} visual key.`);
  }
  return stableAssetId.slice(prefix.length);
}

function target(kind: CoverageKind, visualKey: string): VisualTarget {
  return { kind, visualKey };
}

function targetId(value: VisualTarget): string {
  return `${value.kind}:${value.visualKey}`;
}

function countByKind(targets: readonly VisualTarget[]): Record<CoverageKind, number> {
  return targets.reduce<Record<CoverageKind, number>>((counts, current) => ({
    ...counts,
    [current.kind]: counts[current.kind] + 1,
  }), { facility: 0, furniture: 0, rack: 0, server: 0, 'starting-equipment': 0, character: 0 });
}

function toAllocation(claims: readonly RuntimeVisualClaim[]): Record<CoverageKind, Record<string, RuntimeVisualSource>> {
  return claims.reduce<Record<CoverageKind, Record<string, RuntimeVisualSource>>>((allocation, claim) => ({
    ...allocation,
    [claim.kind]: { ...allocation[claim.kind], [claim.visualKey]: claim.source },
  }), { facility: {}, furniture: {}, rack: {}, server: {}, 'starting-equipment': {}, character: {} });
}
