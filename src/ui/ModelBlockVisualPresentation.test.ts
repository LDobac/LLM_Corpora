import { describe, expect, it } from 'vitest';
import {
  getModelBlockGraphVisualPresentation,
  MODEL_BLOCK_GRAPH_ACCENT,
} from './ModelBlockVisualPresentation';

describe('model block graph visual presentation', () => {
  it('uses projected slot presentation for main blocks with arbitrary slot ids', () => {
    expect(getModelBlockGraphVisualPresentation({
      kind: 'main',
      mainSlot: {
        id: 'custom-slot-without-known-id',
        kind: 'main',
        label: '사용자 지정 슬롯',
        presentation: {
          displayOrder: 0,
          accentColor: 0x123456,
          node: { x: 10, y: 20, width: 30, height: 40 },
        },
      },
    })).toMatchObject({
      accentColor: 0x123456,
      headerLabel: '사용자 지정 슬롯',
    });
  });

  it('fails fast when a main block has no projected compatible slot', () => {
    expect(() => getModelBlockGraphVisualPresentation({
      kind: 'main',
      mainSlot: null,
    })).toThrow('Main model block visual requires slot presentation.');
  });

  it('uses the same auxiliary and socket accents as the editable model graph', () => {
    expect(getModelBlockGraphVisualPresentation({
      kind: 'auxiliary',
      mainSlot: null,
    })).toMatchObject({
      accentColor: MODEL_BLOCK_GRAPH_ACCENT.auxiliary,
      headerLabel: '보조 블럭',
    });
    expect(getModelBlockGraphVisualPresentation({
      kind: 'socket-enhancement',
      mainSlot: null,
    })).toMatchObject({
      accentColor: MODEL_BLOCK_GRAPH_ACCENT.socket,
      headerLabel: '소켓 강화',
    });
  });
});
