import { describe, expect, it } from 'vitest';
import manifestRaw from '../../../public/assets/runtime/character/appearance-pool/r01/character-appearance-pool-r01.manifest.json?raw';
import {
  createCharacterAppearancePoolPreloadPlan,
  createCharacterAppearanceRolePreloadPlan,
  parseCharacterAppearancePoolPackage,
  resolveCharacterAppearanceSitWorkClip,
} from './CharacterAppearancePoolPackage';

const manifest = JSON.parse(manifestRaw) as unknown;

describe('CharacterAppearancePoolPackage', () => {
  it('parses one founder and ten researcher appearances with the requested gender count', () => {
    const parsed = parseCharacterAppearancePoolPackage(manifest);
    expect(parsed.profiles).toHaveLength(11);
    expect(parsed.profiles.filter((profile) => profile.role === 'researcher-appearance')).toHaveLength(10);
    expect(parsed.profiles.filter((profile) => profile.role === 'researcher-appearance' && profile.gender === 'female')).toHaveLength(3);
    expect(parsed.profiles.filter((profile) => profile.role === 'researcher-appearance' && profile.gender === 'male')).toHaveLength(7);
  });

  it('resolves the founder back sit-work clip and preloads every profile frame for one resolution', () => {
    const parsed = parseCharacterAppearancePoolPackage(manifest);
    const clip = resolveCharacterAppearanceSitWorkClip(parsed, 'founder-kang-dohyeon', 'back', '1x');
    expect(clip.frames).toHaveLength(8);
    expect(clip.frames.every((frame) => frame.url.includes('founder-kang-dohyeon'))).toBe(true);
    expect(createCharacterAppearancePoolPreloadPlan(parsed, '2x').images).toHaveLength(88);
  });

  it('selects preload images by semantic appearance role instead of a profile id', () => {
    const parsed = parseCharacterAppearancePoolPackage(manifest);

    const plan = createCharacterAppearanceRolePreloadPlan(parsed, 'founder', '1x');

    expect(plan.images).toHaveLength(8);
    expect(new Set(plan.images.map((image) => image.profileId))).toEqual(
      new Set(parsed.profiles.filter((profile) => profile.role === 'founder').map((profile) => profile.id)),
    );
  });
});
