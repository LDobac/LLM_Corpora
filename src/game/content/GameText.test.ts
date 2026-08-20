import { describe, expect, it } from 'vitest';
import { GAME_TEXT } from './GameText';

describe('GAME_TEXT', () => {
  it('owns interpolated player-facing UI copy', () => {
    expect(GAME_TEXT.workspace.contractDetails(72, '연구력 2 RP', 50, 2, 0, 1, 1, '400', 4))
      .toBe('72시간 · 연구력 2 RP · 신뢰 50\n모델: 품질 2 / 환각 ≤0 / 속도 1 / 문맥 1\n보상 400 C · 신뢰 +4');
    expect(GAME_TEXT.research.estimatedTime(null)).toBe('예상 시간 —');
    expect(GAME_TEXT.workspace.cheat.currentTimeSpeed(30)).toBe('시간 배속 · 현재 30×');
    expect(GAME_TEXT.workspace.cheat.unlockAllResearch).toBe('모든 연구 해금 (특이점 제외)');
    expect(GAME_TEXT.workspace.modelApplyAlertTitle).toBe('서비스 적용 불가');
    expect(GAME_TEXT.workspace.modelApplyIncomplete).toBe('입력·핵심·출력 메인 블럭을 모두 설치해야 합니다.');
    expect(GAME_TEXT.workspace.modelApplyUnchanged).toBe('현재 서비스 모델과 다른 변경 사항이 없습니다.');
    expect(GAME_TEXT.tutorial.steps['wait-basic-research'].instruction).toContain('진행률');
    expect(GAME_TEXT.tutorial.steps['wait-server-pressure']).toMatchObject({
      title: '고객과 자금 성장',
      instruction: expect.stringContaining('고객'),
    });
    expect(GAME_TEXT.tutorial.steps['wait-server-pressure'].instruction).toContain('자금');
  });
});
