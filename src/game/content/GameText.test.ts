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
    expect(GAME_TEXT.workspace.activePromotion).toBe('활성 홍보');
    expect(GAME_TEXT.workspace.noPromotionInProgress).toBe('진행 중인 홍보 없음');
    expect(GAME_TEXT.workspace.cancelPromotion).toBe('홍보 취소');
    expect(GAME_TEXT.workspace.promotionCatalog).toBe('홍보 목록');
    expect(GAME_TEXT.workspace.promotionDetails(7, 2, '42.86')).toBe('7일 · 유입 +2\n일일 비용 42.86 C');
    expect(GAME_TEXT.workspace.researcherDetails(2, 5, '1,200', true)).toBe('랭크 2 · 연구력 5 RP · 월 급여 1,200 C');
    expect(GAME_TEXT.workspace.researcherDetails(2, 5, '1,200', false)).toBe('랭크 2 · 연구력 5 RP · 월 급여 1,200 C\n좌석 미배치');
    expect(GAME_TEXT.workspace.unassignSeat).toBe('배치 해제');
    expect(GAME_TEXT.workspace.researcherSeatAssignmentTitle).toBe('연구원 배치');
    expect(GAME_TEXT.workspace.noUnassignedResearchers).toBe('배치 가능한 미배치 연구원이 없습니다.');
    expect(GAME_TEXT.tutorial.steps['assign-researcher'].instruction).toContain('연구 좌석을 클릭');
    expect(GAME_TEXT.tutorial.steps['purchase-server'].instruction).toContain('서버랙');
    expect(GAME_TEXT.tutorial.steps['purchase-server'].instruction).toContain('팝업');
    expect(GAME_TEXT.tutorial.steps['install-server'].instruction).toContain('팝업');
    expect(GAME_TEXT.tutorial.steps['wait-basic-research'].instruction).toContain('진행률');
    expect(GAME_TEXT.tutorial.steps['wait-server-pressure']).toMatchObject({
      title: '고객과 자금 성장',
      instruction: expect.stringContaining('고객'),
    });
    expect(GAME_TEXT.tutorial.steps['wait-server-pressure'].instruction).toContain('자금');
    expect(GAME_TEXT.financeTabTutorial.companyContracts.steps.requirements.instruction).toContain('최소 신뢰도');
    expect(GAME_TEXT.financeTabTutorial.companyContracts.steps.commitment.instruction).toContain('취소할 수 없습니다');
    expect(GAME_TEXT.financeTabTutorial.loans.steps['monthly-interest'].instruction).toContain('원금에 편입');
    expect(GAME_TEXT.financeTabTutorial.loans.steps['repayment-and-maturity'].instruction).toContain('즉시 파산');
  });
});
