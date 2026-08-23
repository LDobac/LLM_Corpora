import { describe, expect, it } from 'vitest';
import { GAME_TEXT } from './GameText';

describe('GAME_TEXT', () => {
  it('owns interpolated player-facing UI copy', () => {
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
    expect(GAME_TEXT.workspace.availableFacilities).toBe('계약 가능한 시설');
    expect(GAME_TEXT.workspace.contractFacility).toBe('계약');
    expect('operatingFacilities' in GAME_TEXT.workspace).toBe(false);
    expect('release' in GAME_TEXT.workspace).toBe(false);
    expect(GAME_TEXT.workspace.promotionDetails(7, 2, '42.86')).toBe('7일 · 유입 +2\n일일 비용 42.86 C');
    expect(GAME_TEXT.workspace.researcherDetails(2, 5, '1,200')).toBe('랭크 2 · 연구력 5 RP · 월 급여 1,200 C');
    expect(GAME_TEXT.workspace.researchDeskManagementTitle).toBe('연구원 관리');
    expect(GAME_TEXT.workspace.candidateDetails(2, 5, '1,200')).toBe('랭크 2 · 연구력 5 RP\n월 급여 1,200 C');
    expect(GAME_TEXT.tutorial.steps['hire-researcher'].instruction).toContain('빈 연구 책상');
    expect(GAME_TEXT.tutorial.steps['place-starter-model'].instruction).toContain('고정 슬롯');
    expect(GAME_TEXT.tutorial.steps['place-starter-model'].instruction).toContain('드래그');
    expect(GAME_TEXT.tutorial.steps['purchase-server'].instruction).toContain('서버랙');
    expect(GAME_TEXT.tutorial.steps['purchase-server'].instruction).toContain('팝업');
    expect(GAME_TEXT.tutorial.steps['install-server'].instruction).toContain('드래그');
    expect(GAME_TEXT.tutorial.steps['open-office-overview'].instruction).toContain('아직 계약하지 않은 사무실');
    expect(GAME_TEXT.tutorial.steps['open-office-overview'].instruction).toContain('하단 시설 선택기');
    expect(GAME_TEXT.tutorial.steps['open-office-overview'].instruction).not.toContain('보유 시설과');
    expect(GAME_TEXT.workspace.serverMoveDropHint).toContain('대상 랙');
    expect(GAME_TEXT.workspace.serverMoveSelectHint).toContain('오른쪽');
    expect(GAME_TEXT.workspace.serverMoveSelected).toBe('선택됨');
    expect(GAME_TEXT.tutorial.steps['wait-basic-research'].instruction).toContain('진행률');
    expect(GAME_TEXT.tutorial.steps['wait-server-pressure']).toMatchObject({
      title: '고객과 자금 성장',
      instruction: expect.stringContaining('고객'),
    });
    expect(GAME_TEXT.tutorial.steps['wait-server-pressure'].instruction).toContain('자금');
    expect(GAME_TEXT.financeTabTutorial.loans.steps['monthly-interest'].instruction).toContain('원금에 편입');
    expect(GAME_TEXT.financeTabTutorial.loans.steps['repayment-and-maturity'].instruction).toContain('구제 대출');
    expect(GAME_TEXT.workspace.cheat.triggerBankruptcy).toBe('파산 흐름 테스트');
    expect(GAME_TEXT.status.fixedCost).toBe('고정비');
    expect(GAME_TEXT.workspace.operatingSummary('12', '30', '연구 없음', '홍보 없음', 1))
      .toBe('고객 12명 · 매출 30 C/일\n연구 없음 · 홍보 없음\n대출 1건');
    expect(GAME_TEXT.mainMenu.controlInputs).toEqual({ zoom: '휠', pan: '좌클릭 드래그' });
    expect(GAME_TEXT.research.blockUnlockRewardTitle('기초 연구', 2)).toBe('기초 연구 연구 보상 · 2개 블럭');
    expect(GAME_TEXT.research.blockStats({ quality: 1, hallucinationRate: -2, generationSpeed: 3, contextWindow: 4 }))
      .toBe('품질 1  ·  환각률 -2\n생성 속도 3  ·  문맥 4');
    expect(GAME_TEXT.workspace.dailyFinanceSummary('10 C', '4 C', '6 C')).toBe('수입 10 C · 지출 4 C · 순변동 6 C');
    expect(GAME_TEXT.workspace.noChangeRow).toEqual({ label: '변동 없음', value: '0 C' });
    expect(GAME_TEXT.workspace.selectedModelSlot('핵심 아키텍처')).toBe('핵심 아키텍처 선택');
    expect(GAME_TEXT.calendar.loanInterestEvent('소액 대출')).toBe('소액 대출 이자일');
    expect(GAME_TEXT.calendar.loanMaturityEvent('소액 대출')).toBe('소액 대출 상환일');
    expect(() => GAME_TEXT.calendar.loanMaturityEvent('   ')).toThrow('Loan event product label must be nonblank.');
    expect('loanEvent' in GAME_TEXT.calendar).toBe(false);
  });
});
