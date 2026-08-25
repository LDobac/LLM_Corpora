import { describe, expect, it } from 'vitest';
import researchEffectVisualSource from './ResearchEffectVisual.ts?raw';
import researchNodeButtonSource from './ResearchNodeButton.ts?raw';

describe('research node effect badges', () => {
  it('renders every semantic effect badge with a non-color symbol and player-facing label', () => {
    expect(researchNodeButtonSource).toContain('createResearchNodeEffectBadges(node)');
    expect(researchNodeButtonSource).toContain('for (const badge of effectBadges)');
    expect(researchNodeButtonSource).toContain('badge.displayLabel');
    expect(researchNodeButtonSource).toContain('drawResearchEffectSymbol');
    expect(researchEffectVisualSource).toContain("case 'unlock'");
    expect(researchEffectVisualSource).toContain("case 'enhancement'");
    expect(researchEffectVisualSource).toContain("case 'research-power'");
    expect(researchEffectVisualSource).toContain("case 'server-capacity'");
    expect(researchNodeButtonSource).not.toMatch(/(?:title|label)\.includes\(/);
  });

  it('keeps the existing research status symbol separate from effect badges', () => {
    expect(researchNodeButtonSource).toContain("node.status === 'completed'");
    expect(researchNodeButtonSource).toContain("node.status === 'locked'");
    expect(researchNodeButtonSource).toContain("node.status === 'active'");
    expect(researchNodeButtonSource).toContain('const statusSymbol = scene.add.graphics()');
    expect(researchNodeButtonSource).toContain('const effectGraphics = scene.add.graphics()');
  });
});
