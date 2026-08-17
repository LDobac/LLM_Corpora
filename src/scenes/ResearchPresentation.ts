import type { ResearchTreeDisplayItem } from '../game/domain/Research';
import { MINIMUM_READABLE_FONT_SIZE } from '../game/RuntimeRenderQuality';

export const RESEARCH_ROW_HEIGHT = 52;
export const RESEARCH_SECTION_ROW_HEIGHT = 68;
const RESEARCH_CONTENT_TOP_INSET = 16;
const RESEARCH_PROGRESS_HEIGHT = 52;
export const RESEARCH_EFFECT_ROW_GAP = 4;
export const RESEARCH_EFFECT_FONT_SIZE = MINIMUM_READABLE_FONT_SIZE;

/** Keeps optional content-layout metadata visible without making it a game rule. */
export function getResearchNodeSectionLabel(
  node: Pick<ResearchTreeDisplayItem, 'phase' | 'branch'>,
): string | null {
  const parts = [node.phase, node.branch].filter((value): value is string => value !== undefined);
  return parts.length === 0 ? null : parts.join(' · ');
}

export function getResearchContentHeight(
  nodes: readonly Pick<ResearchTreeDisplayItem, 'phase' | 'branch'>[],
  hasProgress: boolean,
): number {
  const rowsHeight = nodes.reduce(
    (height, node) => height + (getResearchNodeSectionLabel(node) === null ? RESEARCH_ROW_HEIGHT : RESEARCH_SECTION_ROW_HEIGHT),
    0,
  );
  return RESEARCH_CONTENT_TOP_INSET + rowsHeight + (hasProgress ? RESEARCH_PROGRESS_HEIGHT : 0);
}

export function getResearchEffectRowOffsets(
  renderedHeights: readonly number[],
): readonly number[] {
  let nextOffset = 0;
  return renderedHeights.map((height) => {
    const offset = nextOffset;
    nextOffset += height + RESEARCH_EFFECT_ROW_GAP;
    return offset;
  });
}
