import { describe, expect, it } from 'vitest';
import clipsRaw from '../../../public/assets/runtime/character/appearance-pool/r01/character-appearance-pool-r01.research-seat-clips.json?raw';
import { createCharacterAppearanceResearchSeatAnimationConfig, createCharacterAppearanceResearchSeatPreloadPlan, parseCharacterAppearanceResearchSeatPackage, resolveCharacterAppearanceResearchSeatClip } from './CharacterAppearanceResearchSeatPackage';

describe('CharacterAppearanceResearchSeatPackage', () => {
  it('contains actor-only right and left sit-work clips for all ten appearances', () => {
    const parsed = parseCharacterAppearanceResearchSeatPackage(JSON.parse(clipsRaw) as unknown);
    expect(parsed.profiles).toHaveLength(10);
    expect(createCharacterAppearanceResearchSeatPreloadPlan(parsed, '1x').images).toHaveLength(160);
    expect(resolveCharacterAppearanceResearchSeatClip(parsed, 'researcher-seo-yuna', 'o000', '1x')).toMatchObject({ direction: 'right', frames: expect.arrayContaining([expect.objectContaining({ frameIndex: 0 })]) });
    expect(resolveCharacterAppearanceResearchSeatClip(parsed, 'researcher-seo-yuna', 'o090', '2x')).toMatchObject({ direction: 'left' });
    expect(createCharacterAppearanceResearchSeatAnimationConfig(resolveCharacterAppearanceResearchSeatClip(parsed, 'researcher-seo-yuna', 'o000', '1x'), '1x')).toMatchObject({ frameRate: 8, repeat: -1, frames: expect.arrayContaining([expect.objectContaining({ key: expect.stringContaining('researcher-seo-yuna') })]) });
  });
});
