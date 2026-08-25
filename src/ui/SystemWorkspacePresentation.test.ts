import { describe, expect, expectTypeOf, it } from 'vitest';
import {
  FINANCE_WORKSPACE_TABS,
  createFacilityLeaseLines,
  createModelBlockCardStatLines,
  createRecruitmentCandidateStatLines,
  getSystemWorkspaceMeta,
  getWorkforceRerollAction,
} from './SystemWorkspacePresentation';

describe('system workspace presentation', () => {
  it('uses a Korean-only title without an English kicker or description for every non-research menu', () => {
    expect(['model', 'finance', 'facility'].map((menu) => getSystemWorkspaceMeta(menu as never))).toEqual([
      { menu: 'model', icon: 'connected-nodes', title: '모델' },
      { menu: 'finance', icon: 'bar-chart', title: '재정' },
      { menu: 'facility', icon: 'building', title: '시설' },
    ]);
  });

  it('uses horizontal finance sections instead of restoring a left menu', () => {
    expect(FINANCE_WORKSPACE_TABS).toEqual([
      { tab: 'overview', label: '운영 요약' },
      { tab: 'campaign', label: '홍보' },
      { tab: 'loans', label: '대출' },
    ]);
  });

  it('integrates the reroll countdown into a disabled refresh action until the cooldown expires', () => {
    expect(getWorkforceRerollAction(9, 24)).toEqual({
      label: '후보 다시 찾기',
      subLabel: '15시간',
      enabled: false,
      tone: 'ghost',
    });
    expect(getWorkforceRerollAction(23.25, 24)).toEqual({
      label: '후보 다시 찾기',
      subLabel: '1시간',
      enabled: false,
      tone: 'ghost',
    });
    expect(getWorkforceRerollAction(24, 24)).toEqual({
      label: '후보 다시 찾기',
      subLabel: '0시간',
      enabled: true,
      tone: 'primary',
    });
    expect(getWorkforceRerollAction(30, 24)).toEqual({
      label: '후보 다시 찾기',
      subLabel: '0시간',
      enabled: true,
      tone: 'primary',
    });
  });

  it('formats only contract candidates without a basic-facility fallback', () => {
    expectTypeOf(createFacilityLeaseLines).toEqualTypeOf<(
      monthlyRent: number,
      contractCost: number,
      serverCapacityPercentBonus: number,
    ) => readonly string[]>();
    expect(createFacilityLeaseLines(10_000, 150_000, 30)).toEqual([
      '월세 10,000 C',
      '계약 150,000 C',
      '설치 서버 처리량 +30%',
    ]);
    expect(createFacilityLeaseLines(250, 2_000, 0)).toEqual(['월세 250 C', '계약 2,000 C']);
    expect(() => createFacilityLeaseLines(0, null as never, 0)).toThrow();
    expect(() => createFacilityLeaseLines(0, 1, -1)).toThrow();
  });

  it('omits rank text from recruitment candidate stats while retaining research power and salary', () => {
    expect(createRecruitmentCandidateStatLines({ researchPower: 12, monthlySalary: 1_500 })).toEqual([
      '연구력 12 RP',
      '월 급여 1,500 C',
    ]);
  });

  it('formats basic, actual after-placement, and direct delta values for a model block card', () => {
    expect(createModelBlockCardStatLines(
      { quality: 0, hallucinationRate: 0, generationSpeed: 1, contextWindow: 0 },
      {
        targetSlotId: 'input/socket/cache-1',
        before: { quality: 1, hallucinationRate: 0, generationSpeed: 0, contextWindow: 1, serverBurden: 0.85 },
        after: { quality: 1, hallucinationRate: 0, generationSpeed: 1, contextWindow: 1, serverBurden: 0.8 },
        delta: { quality: 0, hallucinationRate: 0, generationSpeed: 1, contextWindow: 0, serverBurden: -0.05 },
      },
    )).toEqual([
      '기본 품0 · 환0 · 속1 · 문0',
      '장착 후 품1 · 환0 · 속1 · 문1 · 부담0.8',
      '증감 품0 · 환0 · 속+1 · 문0 · 부담-0.05',
    ]);
  });
});
