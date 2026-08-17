import { describe, expect, it } from 'vitest';
import { getReadableFontSize, MINIMUM_READABLE_FONT_SIZE } from '../game/RuntimeRenderQuality';
import { getManagementScrollLimit } from './ManagementLayout';
import {
  getResearchContentHeight,
  RESEARCH_EFFECT_FONT_SIZE,
  getResearchEffectRowOffsets,
  getResearchNodeSectionLabel,
} from './ResearchPresentation';

describe('research presentation', () => {
  it('shows data-defined phase and branch metadata while allowing either field to be omitted', () => {
    expect(getResearchNodeSectionLabel({ phase: '기초', branch: '모델' })).toBe('기초 · 모델');
    expect(getResearchNodeSectionLabel({ phase: '응용' })).toBe('응용');
    expect(getResearchNodeSectionLabel({ branch: '서버' })).toBe('서버');
    expect(getResearchNodeSectionLabel({})).toBeNull();
  });

  it('makes a long metadata-rich research tree scrollable through its final node and progress area', () => {
    const nodes = Array.from({ length: 10 }, () => ({ phase: '후반', branch: '특이점' }));

    expect(getResearchContentHeight(nodes, false)).toBe(16 + 10 * 68);
    expect(getResearchContentHeight(nodes, true)).toBe(16 + 10 * 68 + 52);
    expect(getManagementScrollLimit(getResearchContentHeight(nodes, true))).toBeGreaterThan(0);
  });

  it('stacks wrapped research effects below the full rendered height of the preceding effect', () => {
    expect(getResearchEffectRowOffsets([12, 28, 12])).toEqual([0, 16, 48]);
  });

  it('measures research effect rows at their final readable font size', () => {
    expect(RESEARCH_EFFECT_FONT_SIZE).toBe(MINIMUM_READABLE_FONT_SIZE);
    expect(getReadableFontSize(RESEARCH_EFFECT_FONT_SIZE)).toBe(RESEARCH_EFFECT_FONT_SIZE);
  });
});
