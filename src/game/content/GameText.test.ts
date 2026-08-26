import { describe, expect, it } from 'vitest';
import { GAME_TEXT } from './GameText';
import gameTextSource from './GameText.ts?raw';

describe('GAME_TEXT', () => {
  it('owns interpolated player-facing UI copy', () => {
    expect(GAME_TEXT.research.estimatedTime(null)).toBe('예상 시간 —');
    expect(GAME_TEXT.workspace.cheat.currentTimeSpeed(30)).toBe('시간 배속 · 현재 30×');
    expect(GAME_TEXT.workspace.cheat.unlockAllResearch).toBe('모든 연구 해금 (특이점 제외)');
    expect(GAME_TEXT.workspace.modelApplyAlertTitle).toBe('서비스 적용 불가');
    expect(GAME_TEXT.workspace.modelApplyIncomplete).toBe('입력·핵심·출력 메인 블럭을 모두 설치해야 합니다.');
    expect(GAME_TEXT.workspace.modelApplyUnchanged).toBe('현재 서비스 모델과 다른 변경 사항이 없습니다.');
    expect(GAME_TEXT.workspace.insufficientCashAlert).toEqual({
      title: '자금 부족',
      message: '보유 자금이 부족합니다.',
    });
    expect(GAME_TEXT.tutorial.tutorLabel).toBe('LLM AI 튜터');
    expect(GAME_TEXT.workspace.activePromotion).toBe('활성 홍보');
    expect(GAME_TEXT.workspace.noPromotionInProgress).toBe('진행 중인 홍보 없음');
    expect(GAME_TEXT.workspace.cancelPromotion).toBe('홍보 취소');
    expect(GAME_TEXT.workspace.promotionCatalog).toBe('홍보 목록');
    expect(GAME_TEXT.workspace.availableFacilities).toBe('계약 가능한 시설');
    expect(GAME_TEXT.workspace.contractFacility).toBe('계약');
    expect(GAME_TEXT.workspace.furnitureSaleConfirmation).toMatchObject({
      title: '판매하시겠습니까?',
    });
    expect(GAME_TEXT.workspace.furnitureSaleConfirmation.target('커피 머신')).toBe('판매 대상 · 커피 머신');
    expect(GAME_TEXT.workspace.furnitureSaleConfirmation.price(12_345)).toBe('판매 가격 · 12,345 C');
    expect(GAME_TEXT.workspace.equipmentPurchaseDetails({
      cost: 12_345,
      kindLabel: '가구',
      footprint: { width: 2, height: 1 },
    })).toBe('12,345 C · 가구 · 2×1');
    expect(GAME_TEXT.workspace.equipmentPurchaseDetails({
      cost: 300,
      kindLabel: '서버 랙',
      footprint: { width: 1, height: 1 },
      rackTotalU: 6,
    })).toBe('300 C · 서버 랙 · 1×1 · 총 6U');
    expect(GAME_TEXT.workspace.equipmentPurchaseDetails({
      cost: 8_000,
      kindLabel: '서버 랙',
      footprint: { width: 2, height: 2 },
      rackTotalU: 60,
      rackMonthlyElectricityDiscountPercent: 20,
    })).toBe('8,000 C · 서버 랙 · 2×2 · 총 60U · 월 전기료 -20%');
    expect('operatingFacilities' in GAME_TEXT.workspace).toBe(false);
    expect('release' in GAME_TEXT.workspace).toBe(false);
    expect(GAME_TEXT.workspace.promotionDetails(7, 2, '42.86')).toBe('7일 · 유입 +2\n일일 비용 42.86 C');
    expect(GAME_TEXT.workspace.researcherDetails(2, 5, '1,200')).toBe('랭크 2 · 연구력 5 RP · 월 급여 1,200 C');
    expect(GAME_TEXT.workspace.researchDeskManagementTitle).toBe('연구원 관리');
    expect(GAME_TEXT.workspace.candidateDetails(2, 5, '1,200')).toBe('랭크 2 · 연구력 5 RP\n월 급여 1,200 C');
    expect(GAME_TEXT.tutorial.steps['hire-researcher'].instruction(1)).toContain('빈 연구 책상');
    expect(GAME_TEXT.tutorial.steps['place-starter-model'].instruction).toContain('고정 슬롯');
    expect(GAME_TEXT.tutorial.steps['place-starter-model'].instruction).toContain('드래그');
    expect(GAME_TEXT.tutorial.steps['purchase-server'].instruction('기본 서버')).toContain('서버랙');
    expect(GAME_TEXT.tutorial.steps['purchase-server'].instruction('기본 서버')).toContain('팝업');
    expect(GAME_TEXT.tutorial.steps['install-server'].instruction('기본 서버')).toContain('드래그');
    expect(GAME_TEXT.tutorial.steps['open-office-overview'].instruction).toContain('아직 계약하지 않은 사무실');
    expect(GAME_TEXT.tutorial.steps['open-office-overview'].instruction).toContain('하단 시설 선택기');
    expect(GAME_TEXT.tutorial.steps['open-office-overview'].instruction).not.toContain('보유 시설과');
    expect(GAME_TEXT.workspace.serverMoveDropHint).toContain('대상 랙');
    expect(GAME_TEXT.workspace.serverMoveSelectHint).toContain('오른쪽');
    expect(GAME_TEXT.workspace.serverMoveSelected).toBe('선택됨');
    expect(GAME_TEXT.tutorial.steps['wait-basic-research'].instruction('기초 언어 모델 연구')).toContain('진행률');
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
    expect(GAME_TEXT.mainMenu.masterVolume).toBe('마스터 볼륨');
    expect(GAME_TEXT.mainMenu.bgmVolume).toBe('BGM 볼륨');
    expect(GAME_TEXT.mainMenu.sfxVolume).toBe('효과음 볼륨');
    expect('soundVolume' in GAME_TEXT.mainMenu).toBe(false);
    expect(GAME_TEXT.mainMenu.messages.soundVolumeLoadFailed).toContain('불러오지 못했습니다');
    expect(GAME_TEXT.mainMenu.messages.soundVolumeSaveFailed).toContain('이전 볼륨');
    expect('controlInputs' in GAME_TEXT.mainMenu).toBe(false);
    expect('controlHints' in GAME_TEXT.mainMenu).toBe(false);
    expect(GAME_TEXT.research.blockUnlockRewardTitle('기초 연구', 2)).toBe('기초 연구 연구 보상 · 2개 블럭');
    expect(GAME_TEXT.research.blockStats({ quality: 1, hallucinationRate: -2, generationSpeed: 3, contextWindow: 4 }))
      .toBe('품질 1  ·  환각률 -2\n생성 속도 3  ·  문맥 4');
    expect(GAME_TEXT.workspace.dailyFinanceSummary('10 C', '4 C', '6 C')).toBe('수입 10 C · 지출 4 C · 순변동 6 C');
    expect(GAME_TEXT.workspace.noChangeRow).toEqual({ label: '변동 없음', value: '0 C' });
    expect(GAME_TEXT.workspace.selectedModelSlot('핵심 아키텍처')).toBe('핵심 아키텍처 선택');
    expect(() => GAME_TEXT.calendar.loanMaturityEvent('   ')).toThrow('Loan event product label must be nonblank.');
    expect('loanEvent' in GAME_TEXT.calendar).toBe(false);
  });

  it('formats tutorial content names and ranks supplied by the content catalogs', () => {
    expect(GAME_TEXT.tutorial.steps['start-basic-research'].instruction('맞춤 기초 연구'))
      .toBe('연구 메뉴에서 맞춤 기초 연구를 선택하고 시작을 확인하세요.');
    expect(GAME_TEXT.tutorial.steps['purchase-server'].instruction('맞춤 서버'))
      .toBe('시작 서버랙을 클릭하고 서버 설치 팝업에서 맞춤 서버를 구매하세요.');
    expect(GAME_TEXT.tutorial.steps['start-research-seat-placement'].instruction('맞춤 연구 좌석'))
      .toBe('마련한 자금으로 시설 화면에서 맞춤 연구 좌석을 구매하세요.');
    expect(GAME_TEXT.tutorial.steps['start-research-seat-placement'].title('맞춤 연구 좌석'))
      .toBe('맞춤 연구 좌석 확보');
    expect(GAME_TEXT.tutorial.steps['resume-research-team-funds'].instruction('맞춤 연구 좌석', 3))
      .toBe('시간을 재생해 맞춤 연구 좌석 구매비와 3등급 연구원 고용비를 모두 낼 자금을 모으세요.');
    expect(GAME_TEXT.financeTabTutorial.loans.steps.availability.instruction([
      '소형 금융사',
      '중형 금융사',
      '대형 금융사',
    ])).toBe('소형 금융사·중형 금융사·대형 금융사의 대출 상품은 게임 시작부터 모두 열려 있습니다. 상품별로 한 건씩, 최대 세 건을 동시에 보유할 수 있으며 전액 상환한 상품은 다시 이용할 수 있습니다.');
  });

  it('does not duplicate catalog-owned tutorial labels in the UI copy catalog', () => {
    for (const catalogOwnedCopy of [
      '기초 언어 모델 연구',
      '기본 서버',
      '연구 좌석',
      '1등급',
      '지역 신용조합',
      '시중은행',
      '기업전문금융사',
    ]) {
      expect(gameTextSource).not.toContain(catalogOwnedCopy);
    }
  });

  it('explains the server shortage before asking the player to expand capacity', () => {
    const instruction = GAME_TEXT.tutorial.steps['explain-server-shortage'].instruction;

    expect(instruction).toMatch(/수요.*처리 용량.*(?:넘|초과)/);
    expect(instruction).toMatch(/미처리 요청.*매출.*(?:발생하지|없)/);
    expect(instruction).toMatch(/지연.*장애.*고객 이탈.*신뢰도 하락/);
    expect(instruction).toMatch(/서버.*(?:증설|처리 용량.*늘)/);
  });

  it('connects the post-server research, researcher, seat, and funding steps causally', () => {
    const steps = GAME_TEXT.tutorial.steps;

    expect(steps['resume-next-research-funds']?.instruction).toMatch(/서버.*(?:증설|용량).*(?:끝|해결)/);
    expect(steps['resume-next-research-funds']?.instruction).toMatch(/다음 연구.*연구비/);
    expect(steps['start-next-research']?.instruction).toMatch(/다음 연구.*시작/);
    const researcherNeed = steps['explain-researcher-need'].instruction('연구 좌석');
    expect(researcherNeed).toMatch(/창업자.*혼자.*(?:느리|오래)/);
    expect(researcherNeed).toMatch(/연구원.*연구력.*(?:늘|높)/);
    expect(researcherNeed).toMatch(/연구 좌석/);
    expect(steps['resume-research-team-funds'].instruction('연구 좌석', 1)).toMatch(/좌석.*고용비.*자금/);
  });

  it('uses the approved loan-source labels in tutorial and calendar copy', () => {
    expect(GAME_TEXT.financeTabTutorial.loans.steps.availability.instruction([
      '지역 신용조합',
      '시중은행',
      '기업전문금융사',
    ]))
      .toBe('지역 신용조합·시중은행·기업전문금융사의 대출 상품은 게임 시작부터 모두 열려 있습니다. 상품별로 한 건씩, 최대 세 건을 동시에 보유할 수 있으며 전액 상환한 상품은 다시 이용할 수 있습니다.');
    expect(GAME_TEXT.calendar.loanInterestEvent('지역 신용조합')).toBe('지역 신용조합 이자일');
    expect(GAME_TEXT.calendar.loanMaturityEvent('지역 신용조합')).toBe('지역 신용조합 상환일');
  });

  it('describes the current shared loan interest schedule in the loan tutorial', () => {
    const instruction = GAME_TEXT.financeTabTutorial.loans.steps['monthly-interest'].instruction;

    expect(instruction).toContain('첫 번째 금요일');
    expect(instruction).toContain('첫 청구');
    expect(instruction).toContain('중도상환·만기');
    expect(instruction).toContain('일할 계산');
    expect(instruction).toContain('원금에 편입');
  });

  it('owns the fixed-cost warning notification copy', () => {
    expect(GAME_TEXT.status.fixedCostWarning.title(7)).toBe('고정비 결제 D-7 경고');
    expect(GAME_TEXT.status.fixedCostWarning.message(3, '600', '1'))
      .toBe('D-3 기준 예정 총액 600 C · 부족액 1 C');
  });

  it('keeps server rack purchase copy concise without compatibility guidance', () => {
    expect(GAME_TEXT.workspace.serverRackUsageSummary('컴팩트 랙', 2, 6))
      .toBe('컴팩트 랙 · 사용 2/6U · 남음 4U');
    expect(GAME_TEXT.workspace.serverRackUsageSummary('하이퍼덴스 랙', 24, 60, 20))
      .toBe('하이퍼덴스 랙 · 월 전기료 -20% · 사용 24/60U · 남음 36U');
    expect('serverRackUnitHelp' in GAME_TEXT.workspace).toBe(false);
    expect('serverPurchaseInstallNotice' in GAME_TEXT.workspace).toBe(false);
    expect(GAME_TEXT.workspace.serverCardMetricLabels).toEqual({
      rackSpace: '랙 공간',
      baseCapacity: '기본 처리 용량',
      monthlyElectricity: '월 전기료',
    });
    expect(GAME_TEXT.workspace.serverRackSpaceValue(2)).toBe('2U');
    expect(GAME_TEXT.workspace.serverInspectorRackSpace(2)).toBe('랙 공간 2U');
    expect('serverInspectorTitle' in GAME_TEXT.workspace).toBe(false);
    expect('serverOccupiedRange' in GAME_TEXT.workspace).toBe(false);
    expect(GAME_TEXT.workspace.serverBaseCapacityValue(20)).toBe('+20 요청/일');
    expect(GAME_TEXT.workspace.serverMonthlyElectricityValue(30)).toBe('-30 C/월');
    expect(GAME_TEXT.workspace.serverPurchaseAction(12_345)).toBe('구매 · 12,345 C');
    expect('serverCompatibility' in GAME_TEXT.workspace).toBe(false);
    expect(GAME_TEXT.workspace.serverOperatingDetails(2, '20', '30'))
      .toBe('2U · +20 요청/일 · -30 C/월');
  });

  it('owns the labels and compact value formatting for the finance overview status card', () => {
    const copy = GAME_TEXT.workspace.financeOverviewStatus;

    expect(copy.labels).toEqual({
      cash: '보유 자금',
      latestDailyNetChange: '오늘 순변동',
      nextScheduledPayment: '다음 정기출금',
      customersAndDailyRevenue: '고객 · 일매출',
      research: '연구',
      promotion: '홍보',
      activeLoans: '대출',
      financialStatus: '재정 상태',
    });
    expect(copy.values).toEqual({
      financialSafe: '지급 가능',
      financialRisk: '주의 필요',
    });
    expect(copy.riskAlert.title).toBe('재무 위험 알림');
    expect(copy.riskAlert.paymentPayable).toBe('다음 정기출금을 보유 자금으로 지급할 수 있습니다.');
    expect(copy.riskAlert.paymentShortfall(1)).toBe('다음 정기출금까지 1 C 부족');
    expect(copy.riskAlert.loanMaturityShortfall(
      { year: 2026, month: 2, day: 10, weekday: 'tuesday' },
      400,
    )).toBe('2026.2.10 대출 만기 시 400 C 부족');
    expect(copy.formatCurrency(22_292_609)).toBe('22,292,609 C');
    expect(copy.formatCurrency(977.94)).toBe('977.9 C');
    expect(copy.formatSignedCurrency(977.94)).toBe('+977.9 C');
    expect(copy.formatSignedCurrency(-20_000)).toBe('-20,000 C');
    expect(copy.formatSignedCurrency(0)).toBe('0 C');
    expect(copy.formatDate({ year: 2026, month: 2, day: 6, weekday: 'friday' }))
      .toBe('2026.2.6 지급');
    expect(copy.formatCustomersAndDailyRevenue(50.9, 90.94)).toBe('50명 · 90.9 C/일');
    expect(copy.formatActiveLoanCount(2)).toBe('2건');
    expect(copy.formatCurrency(123_456_789_012)).toBe('1234.6억 C');
    expect(copy.formatSignedCurrency(-123_456_789_012)).toBe('-1234.6억 C');
    expect(copy.formatCustomersAndDailyRevenue(123_456_789_012, 987_654_321_098))
      .toBe('1234.6억명 · 9876.5억 C/일');
  });
});
