import { describe, expect, it, vi } from 'vitest';
import type { ResearchRewardPresentationKind } from '../game/runtime/ResearchRewardPresentation';
import { drawResearchEffectSymbol, getResearchEffectPalette } from './ResearchEffectVisual';

const kinds: readonly ResearchRewardPresentationKind[] = [
  'unlock',
  'enhancement',
  'research-power',
  'server-capacity',
];

describe('research effect visual language', () => {
  it('assigns a distinct purpose color to every semantic reward kind', () => {
    const palettes = kinds.map(getResearchEffectPalette);

    expect(new Set(palettes.map(({ fill }) => fill)).size).toBe(kinds.length);
    expect(palettes.every(({ text }) => text.startsWith('#'))).toBe(true);
  });

  it('draws distinct non-color geometry for every semantic reward kind', () => {
    const graphics = {
      lineStyle: vi.fn(),
      strokeCircle: vi.fn(),
      lineBetween: vi.fn(),
      strokeRoundedRect: vi.fn(),
    };

    drawResearchEffectSymbol(graphics, 'unlock', 0, 0, 0xffffff);
    expect(graphics.strokeCircle).toHaveBeenCalledTimes(1);
    expect(graphics.lineBetween).toHaveBeenCalledTimes(2);

    vi.clearAllMocks();
    drawResearchEffectSymbol(graphics, 'enhancement', 0, 0, 0xffffff);
    expect(graphics.lineBetween).toHaveBeenCalledTimes(4);

    vi.clearAllMocks();
    drawResearchEffectSymbol(graphics, 'research-power', 0, 0, 0xffffff);
    expect(graphics.strokeCircle).toHaveBeenCalledTimes(1);
    expect(graphics.lineBetween).toHaveBeenCalledTimes(2);

    vi.clearAllMocks();
    drawResearchEffectSymbol(graphics, 'server-capacity', 0, 0, 0xffffff);
    expect(graphics.strokeRoundedRect).toHaveBeenCalledTimes(2);
  });
});
