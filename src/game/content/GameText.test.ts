import { describe, expect, it } from 'vitest';
import { GAME_TEXT } from './GameText';

describe('GAME_TEXT', () => {
  it('owns interpolated player-facing UI copy', () => {
    expect(GAME_TEXT.workspace.contractDetails(72, '연구력 2 RP', 50, 2, 0, 1, 1, '400', 4))
      .toBe('72시간 · 연구력 2 RP · 신뢰 50\n모델: 품질 2 / 환각 ≤0 / 속도 1 / 문맥 1\n보상 400 C · 신뢰 +4');
    expect(GAME_TEXT.research.estimatedTime(null)).toBe('예상 시간 —');
    expect(GAME_TEXT.workspace.cheat.currentTimeSpeed(30)).toBe('시간 배속 · 현재 30×');
  });
});
