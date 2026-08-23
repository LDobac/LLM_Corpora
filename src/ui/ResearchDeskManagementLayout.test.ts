import { describe, expect, it } from 'vitest';
import { createResearchDeskManagementLayout } from './ResearchDeskManagementLayout';

describe('research desk management layout', () => {
  it('fills the vacant popup with five candidates below the recruitment refresh action', () => {
    const layout = createResearchDeskManagementLayout('vacant', 5);

    expect(layout.panelHeight).toBe(580);
    expect(layout.currentResearcher).toBeNull();
    expect(layout.recruitment?.candidateCards).toHaveLength(5);
    expect(layout.recruitment?.rerollButton.centerY).toBeGreaterThan(layout.recruitment?.headingY ?? 0);
    expect((layout.recruitment?.rerollButton.centerY ?? 0) + (layout.recruitment?.rerollButton.height ?? 0) / 2)
      .toBeLessThanOrEqual(layout.recruitment?.candidateCards[0]?.top ?? 0);
    const lastCard = layout.recruitment?.candidateCards.at(-1);
    expect((lastCard?.top ?? 0) + (lastCard?.height ?? 0)).toBeLessThan(layout.panelHeight);
  });

  it('fits the current researcher and five replacement candidates into an occupied popup', () => {
    const layout = createResearchDeskManagementLayout('occupied', 5);

    expect(layout.panelHeight).toBe(640);
    expect(layout.currentResearcher).not.toBeNull();
    expect(layout.recruitment?.candidateCards).toHaveLength(5);
    expect((layout.currentResearcher?.card.top ?? 0) + (layout.currentResearcher?.card.height ?? 0))
      .toBeLessThan(layout.recruitment?.headingY ?? 0);
    expect((layout.recruitment?.rerollButton.centerY ?? 0) + (layout.recruitment?.rerollButton.height ?? 0) / 2)
      .toBeLessThanOrEqual(layout.recruitment?.candidateCards[0]?.top ?? 0);
    const lastCard = layout.recruitment?.candidateCards.at(-1);
    expect((lastCard?.top ?? 0) + (lastCard?.height ?? 0)).toBeLessThan(layout.panelHeight);
  });
});
