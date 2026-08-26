import { describe, expect, it } from 'vitest';
import itemAtlasManifestRaw from '../../public/assets/runtime/item-atlas/r01/runtime-item-atlas-r01.manifest.json?raw';
import {
  createPersonalPcDeskPackageFromItemAtlas,
  type PersonalPcDeskPackage,
} from '../game/assets/PersonalPcDeskPackage';
import {
  createPersonalPcDeskR03SemanticPackageFromItemAtlas,
  resolvePersonalPcDeskR03SemanticPresentation,
} from '../game/assets/PersonalPcDeskR03CandidatePackage';
import { parseRuntimeItemAtlasPackage } from '../game/assets/RuntimeItemAtlasPackage';
import {
  createPersonalPcDeskR03ActorAnimationConfig,
  resolvePersonalPcDeskR03ActorOnR02FurniturePresentation,
} from './PersonalPcDeskR03RuntimePresentation';

const itemAtlas = parseRuntimeItemAtlasPackage(JSON.parse(itemAtlasManifestRaw) as unknown);

describe('personal PC desk r03 runtime presentation', () => {
  it('animates the eight accepted work textures in manifest order', () => {
    const config = createPersonalPcDeskR03ActorAnimationConfig({
      actorFrames: Array.from({ length: 8 }, (_, frameIndex) => ({
        frameIndex,
        key: `actor-${frameIndex}`,
      })),
      actorAnimation: { frameRate: 8, repeat: -1 },
    });

    expect(config).toEqual({
      key: 'office-founder::personal-pc-desk-r03::actor-0',
      frames: Array.from({ length: 8 }, (_, frameIndex) => ({ key: `actor-${frameIndex}` })),
      frameRate: 8,
      repeat: -1,
    });
  });

  it('fails closed when the runtime clip is incomplete or out of order', () => {
    expect(() => createPersonalPcDeskR03ActorAnimationConfig({
      actorFrames: [{ frameIndex: 0, key: 'actor-0' }],
      actorAnimation: { frameRate: 8, repeat: -1 },
    })).toThrow(/eight/i);
    expect(() => createPersonalPcDeskR03ActorAnimationConfig({
      actorFrames: Array.from({ length: 8 }, (_, frameIndex) => ({
        frameIndex: frameIndex === 4 ? 5 : frameIndex,
        key: `actor-${frameIndex}`,
      })),
      actorAnimation: { frameRate: 8, repeat: -1 },
    })).toThrow(/manifest order/i);
  });

  it('keeps r03 G frames and semantic anchors while selecting both furniture layers from exact r02 bytes', () => {
    const r02 = createPersonalPcDeskPackageFromItemAtlas(itemAtlas);
    const r03 = createPersonalPcDeskR03SemanticPackageFromItemAtlas(itemAtlas);
    const position = { x: 320, y: 180 };
    const r03Baseline = resolvePersonalPcDeskR03SemanticPresentation(r03, '1x', position);

    const hybrid = resolvePersonalPcDeskR03ActorOnR02FurniturePresentation(
      r02,
      r03,
      '1x',
      position,
      itemAtlas,
    );

    expect(hybrid.staticLayer).toMatchObject({
      layer: 'static',
      runtimeFrame: {
        textureKey: 'llm.runtime::item-atlas::runtime-item-atlas-r01::1x::page-00',
        sourceTextureKey: 'llm.visual::equipment/personal-pc-desk::personal-pc-desk-r02::o000::static::1x',
        sourceSha256: '62E54FB8163FEF70DC7AFCAF19F50CA7BA7A15ED5EE3F53D4A9B6B5EA2452C53',
      },
    });
    expect(hybrid.chairInLayer).toMatchObject({
      layer: 'chair-in',
      runtimeFrame: {
        textureKey: 'llm.runtime::item-atlas::runtime-item-atlas-r01::1x::page-00',
        sourceTextureKey: 'llm.visual::equipment/personal-pc-desk::personal-pc-desk-r02::o000::chair-in::1x',
        sourceSha256: 'B271CE5F43E3F5F8114E82F12036E0B7B2EDB66B6BD62BBCA49276AF843E6E9A',
      },
    });
    expect(hybrid.actorPresentation).toEqual(r03Baseline.actorPresentation);
    expect(hybrid.worldCompositionDepthAnchor).toEqual(r03Baseline.worldCompositionDepthAnchor);
    expect(hybrid.nativeStationDisplayOrigin).toEqual(r03Baseline.nativeStationDisplayOrigin);
    expect(hybrid.runtimeComposition.map(({ component, packageRevision }) => ({ component, packageRevision })))
      .toEqual([
        { component: 'static', packageRevision: 'personal-pc-desk-r02' },
        { component: 'actor', packageRevision: 'personal-pc-desk-r03' },
        { component: 'chair-in', packageRevision: 'personal-pc-desk-r02' },
      ]);
  });

  it('uses exact r02 furniture at 2x while retaining the density-invariant r03 actor anchor', () => {
    const r02 = createPersonalPcDeskPackageFromItemAtlas(itemAtlas);
    const r03 = createPersonalPcDeskR03SemanticPackageFromItemAtlas(itemAtlas);
    const position = { x: 192, y: 128 };
    const oneX = resolvePersonalPcDeskR03ActorOnR02FurniturePresentation(r02, r03, '1x', position, itemAtlas);
    const twoX = resolvePersonalPcDeskR03ActorOnR02FurniturePresentation(r02, r03, '2x', position, itemAtlas);

    expect(twoX.staticLayer).toMatchObject({
      displayScale: 0.5,
      runtimeFrame: {
        sourceTextureKey: 'llm.visual::equipment/personal-pc-desk::personal-pc-desk-r02::o000::static::2x',
        sourceSha256: '67459E5C558C145909321426244FCB79D4152ECCCA28E9D606849E26AA896A74',
      },
    });
    expect(twoX.chairInLayer).toMatchObject({
      displayScale: 0.5,
      runtimeFrame: {
        sourceTextureKey: 'llm.visual::equipment/personal-pc-desk::personal-pc-desk-r02::o000::chair-in::2x',
        sourceSha256: '7CD3E25CF62D0873E34E7B23A22D13E4B635A828E684FC4FF3CD00A602C01531',
      },
    });
    expect(twoX.actorPresentation.worldPosition).toEqual(oneX.actorPresentation.worldPosition);
    expect(twoX.actorPresentation.worldDepthAnchor).toEqual(oneX.actorPresentation.worldDepthAnchor);
    expect(twoX.worldCompositionDepthAnchor).toEqual(oneX.worldCompositionDepthAnchor);
  });

  it('fails closed if an r03 static/chair key or non-r02 furniture byte hash enters the hybrid composition', () => {
    const r02 = createPersonalPcDeskPackageFromItemAtlas(itemAtlas);
    const r03 = createPersonalPcDeskR03SemanticPackageFromItemAtlas(itemAtlas);

    const r03StaticKeyDrift = structuredClone(r02) as PersonalPcDeskPackage;
    mutableRepresentation(r03StaticKeyDrift, 'static', '1x').textureKey =
      'llm.visual::equipment/personal-pc-desk::personal-pc-desk-r03::o000::static::1x';
    expect(() => resolvePersonalPcDeskR03ActorOnR02FurniturePresentation(
      r03StaticKeyDrift, r03, '1x', { x: 0, y: 0 }, itemAtlas,
    )).toThrow(/static/i);

    const r03ChairKeyDrift = structuredClone(r02) as PersonalPcDeskPackage;
    mutableRepresentation(r03ChairKeyDrift, 'chair-in', '1x').textureKey =
      'llm.visual::equipment/personal-pc-desk::personal-pc-desk-r03::o000::chair-in::1x';
    expect(() => resolvePersonalPcDeskR03ActorOnR02FurniturePresentation(
      r03ChairKeyDrift, r03, '1x', { x: 0, y: 0 }, itemAtlas,
    )).toThrow(/chair-in/i);

    const r03ChairByteDrift = structuredClone(r02) as PersonalPcDeskPackage;
    mutableRepresentation(r03ChairByteDrift, 'chair-in', '1x').sha256 =
      '7DBCE6A1B6D274468A130ECC0CAA81941F4529951F855C3147581584D9AA2028';
    expect(() => resolvePersonalPcDeskR03ActorOnR02FurniturePresentation(
      r03ChairByteDrift, r03, '1x', { x: 0, y: 0 }, itemAtlas,
    )).toThrow(/chair-in.*atlas frame.*detached/i);
  });
});

function mutableRepresentation(
  runtimePackage: PersonalPcDeskPackage,
  layer: 'static' | 'chair-in',
  resolution: '1x' | '2x',
): { textureKey: string; sha256: string } {
  const representation = runtimePackage.layersById[layer].representations
    .find((candidate) => candidate.resolution === resolution);
  if (representation === undefined) throw new Error(`Missing ${layer} ${resolution} test representation.`);
  return representation;
}
