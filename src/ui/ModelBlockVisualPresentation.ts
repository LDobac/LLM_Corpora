import type { ModelBlockKind, ModelSlotDefinition } from '../game/domain/ModelGraph';

export const MODEL_BLOCK_GRAPH_ACCENT = {
  auxiliary: 0x1fbf98,
  socket: 0x8e6de6,
} as const;

export interface ModelBlockGraphVisualSource {
  readonly kind: ModelBlockKind;
  readonly mainSlot: ModelSlotDefinition | null;
}

export interface ModelBlockGraphVisualPresentation {
  readonly accentColor: number;
  readonly headerLabel: string;
}

export function getModelBlockGraphVisualPresentation(
  block: ModelBlockGraphVisualSource,
): ModelBlockGraphVisualPresentation {
  if (block.kind === 'main') {
    if (block.mainSlot === null) throw new Error('Main model block visual requires slot presentation.');
    return {
      accentColor: block.mainSlot.presentation.accentColor,
      headerLabel: block.mainSlot.label,
    };
  }
  if (block.kind === 'auxiliary') {
    return {
      accentColor: MODEL_BLOCK_GRAPH_ACCENT.auxiliary,
      headerLabel: '보조 블럭',
    };
  }
  return {
    accentColor: MODEL_BLOCK_GRAPH_ACCENT.socket,
    headerLabel: '소켓 강화',
  };
}
