import { describe, expect, it } from 'vitest';
import r02ManifestRaw from '../../public/assets/runtime/equipment/personal-pc-desk/r02/personal-pc-desk-r02.manifest.json?raw';
import r03ManifestRaw from '../../public/assets/runtime/equipment/personal-pc-desk/r03/personal-pc-desk-r03.manifest.json?raw';
import {
  parsePersonalPcDeskPackage,
  type PersonalPcDeskPackage,
} from '../game/assets/PersonalPcDeskPackage';
import {
  parsePersonalPcDeskR03CandidatePackage,
  resolvePersonalPcDeskR03CandidatePresentation,
} from '../game/assets/PersonalPcDeskR03CandidatePackage';
import {
  createPersonalPcDeskR03ActorAnimationConfig,
  resolvePersonalPcDeskR03ActorOnR02FurniturePresentation,
} from './PersonalPcDeskR03RuntimePresentation';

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
    const r02 = parsePersonalPcDeskPackage(JSON.parse(r02ManifestRaw) as unknown);
    const r03 = parsePersonalPcDeskR03CandidatePackage(JSON.parse(r03ManifestRaw) as unknown);
    const position = { x: 320, y: 180 };
    const r03Baseline = resolvePersonalPcDeskR03CandidatePresentation(r03, '1x', position);

    const hybrid = resolvePersonalPcDeskR03ActorOnR02FurniturePresentation(
      r02,
      r03,
      '1x',
      position,
    );

    expect(hybrid.staticLayer).toMatchObject({
      layer: 'static',
      key: 'llm.visual::equipment/personal-pc-desk::personal-pc-desk-r02::o000::static::1x',
      url: '/assets/runtime/equipment/personal-pc-desk/r02/personal-pc-desk_o000_static_1x.png',
      sha256: '62E54FB8163FEF70DC7AFCAF19F50CA7BA7A15ED5EE3F53D4A9B6B5EA2452C53',
    });
    expect(hybrid.chairInLayer).toMatchObject({
      layer: 'chair-in',
      key: 'llm.visual::equipment/personal-pc-desk::personal-pc-desk-r02::o000::chair-in::1x',
      url: '/assets/runtime/equipment/personal-pc-desk/r02/personal-pc-desk_o000_chair-in_1x.png',
      sha256: 'B271CE5F43E3F5F8114E82F12036E0B7B2EDB66B6BD62BBCA49276AF843E6E9A',
    });
    expect(hybrid.actorFrames).toEqual(r03Baseline.actorFrames);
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
    const r02 = parsePersonalPcDeskPackage(JSON.parse(r02ManifestRaw) as unknown);
    const r03 = parsePersonalPcDeskR03CandidatePackage(JSON.parse(r03ManifestRaw) as unknown);
    const position = { x: 192, y: 128 };
    const oneX = resolvePersonalPcDeskR03ActorOnR02FurniturePresentation(r02, r03, '1x', position);
    const twoX = resolvePersonalPcDeskR03ActorOnR02FurniturePresentation(r02, r03, '2x', position);

    expect(twoX.staticLayer).toMatchObject({
      key: 'llm.visual::equipment/personal-pc-desk::personal-pc-desk-r02::o000::static::2x',
      sha256: '67459E5C558C145909321426244FCB79D4152ECCCA28E9D606849E26AA896A74',
      displayScale: 0.5,
    });
    expect(twoX.chairInLayer).toMatchObject({
      key: 'llm.visual::equipment/personal-pc-desk::personal-pc-desk-r02::o000::chair-in::2x',
      sha256: '7CD3E25CF62D0873E34E7B23A22D13E4B635A828E684FC4FF3CD00A602C01531',
      displayScale: 0.5,
    });
    expect(twoX.actorPresentation.worldPosition).toEqual(oneX.actorPresentation.worldPosition);
    expect(twoX.actorPresentation.worldDepthAnchor).toEqual(oneX.actorPresentation.worldDepthAnchor);
    expect(twoX.worldCompositionDepthAnchor).toEqual(oneX.worldCompositionDepthAnchor);
  });

  it('fails closed if an r03 static/chair key or non-r02 furniture byte hash enters the hybrid composition', () => {
    const r02 = parsePersonalPcDeskPackage(JSON.parse(r02ManifestRaw) as unknown);
    const r03 = parsePersonalPcDeskR03CandidatePackage(JSON.parse(r03ManifestRaw) as unknown);

    const r03StaticKeyDrift = structuredClone(r02) as PersonalPcDeskPackage;
    mutableRepresentation(r03StaticKeyDrift, 'static', '1x').textureKey =
      'llm.visual::equipment/personal-pc-desk::personal-pc-desk-r03::o000::static::1x';
    expect(() => resolvePersonalPcDeskR03ActorOnR02FurniturePresentation(
      r03StaticKeyDrift, r03, '1x', { x: 0, y: 0 },
    )).toThrow(/static.*exact r02/i);

    const r03ChairKeyDrift = structuredClone(r02) as PersonalPcDeskPackage;
    mutableRepresentation(r03ChairKeyDrift, 'chair-in', '1x').textureKey =
      'llm.visual::equipment/personal-pc-desk::personal-pc-desk-r03::o000::chair-in::1x';
    expect(() => resolvePersonalPcDeskR03ActorOnR02FurniturePresentation(
      r03ChairKeyDrift, r03, '1x', { x: 0, y: 0 },
    )).toThrow(/chair-in.*exact r02/i);

    const r03ChairByteDrift = structuredClone(r02) as PersonalPcDeskPackage;
    mutableRepresentation(r03ChairByteDrift, 'chair-in', '1x').sha256 =
      '7DBCE6A1B6D274468A130ECC0CAA81941F4529951F855C3147581584D9AA2028';
    expect(() => resolvePersonalPcDeskR03ActorOnR02FurniturePresentation(
      r03ChairByteDrift, r03, '1x', { x: 0, y: 0 },
    )).toThrow(/chair-in.*exact r02/i);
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
