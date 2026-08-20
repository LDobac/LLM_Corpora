import { describe, expect, it } from 'vitest';
import {
  FINANCE_WORKSPACE_TABS,
  createFacilityLeaseLines,
  createModelBlockCardStatLines,
  createRecruitmentCandidateStatLines,
  getFacilityTemplateAction,
  getOverloadStageLabel,
  getSystemWorkspaceMeta,
  getWorkforceRerollAction,
} from './SystemWorkspacePresentation';

describe('system workspace presentation', () => {
  it('uses a Korean-only title without an English kicker or description for every non-research menu', () => {
    expect(['staff', 'servers', 'model', 'finance', 'facility'].map((menu) => getSystemWorkspaceMeta(menu as never))).toEqual([
      { menu: 'staff', icon: 'staff-group', title: '연구원' },
      { menu: 'servers', icon: 'server-rack', title: '서버' },
      { menu: 'model', icon: 'connected-nodes', title: '모델' },
      { menu: 'finance', icon: 'bar-chart', title: '재정' },
      { menu: 'facility', icon: 'building', title: '시설' },
    ]);
  });

  it('uses horizontal finance sections instead of restoring a left menu', () => {
    expect(FINANCE_WORKSPACE_TABS).toEqual([
      { tab: 'overview', label: '운영 요약' },
      { tab: 'campaign', label: '홍보' },
      { tab: 'contracts', label: '기업 계약' },
      { tab: 'loans', label: '대출' },
    ]);
  });

  it('localizes operational overload states before they reach player-facing copy', () => {
    expect(getOverloadStageLabel('normal')).toBe('정상');
    expect(getOverloadStageLabel('response-delay')).toBe('응답 지연');
    expect(getOverloadStageLabel('outage')).toBe('서비스 중단');
    expect(getOverloadStageLabel('future-stage')).toBe('부하 경고');
  });

  it('integrates the reroll countdown into a disabled refresh action until the cooldown expires', () => {
    expect(getWorkforceRerollAction(9, 24)).toEqual({
      label: '후보 다시 찾기',
      subLabel: '15시간',
      enabled: false,
    });
    expect(getWorkforceRerollAction(23.25, 24)).toEqual({
      label: '후보 다시 찾기',
      subLabel: '1시간',
      enabled: false,
    });
    expect(getWorkforceRerollAction(24, 24)).toEqual({
      label: '후보 다시 찾기',
      subLabel: '0시간',
      enabled: true,
    });
    expect(getWorkforceRerollAction(30, 24)).toEqual({
      label: '후보 다시 찾기',
      subLabel: '0시간',
      enabled: true,
    });
  });

  it('switches facility templates between contract, manage, selected, and re-contract states', () => {
    const owned = [{ id: 'home', definitionId: 'home' }, { id: 'office-1', definitionId: 'starter-office' }] as const;

    expect(getFacilityTemplateAction('starter-office', [], 'home')).toEqual({ kind: 'contract', label: '계약', enabled: true });
    expect(getFacilityTemplateAction('starter-office', owned, 'home')).toEqual({ kind: 'select', label: '보기', enabled: true, facilityId: 'office-1' });
    expect(getFacilityTemplateAction('starter-office', owned, 'office-1')).toEqual({ kind: 'selected', label: '선택됨', enabled: false, facilityId: 'office-1' });
    expect(getFacilityTemplateAction('starter-office', owned.filter((facility) => facility.definitionId !== 'starter-office'), 'home')).toEqual({ kind: 'contract', label: '계약', enabled: true });
  });

  it('keeps facility rent and contract prices on separate compact card lines', () => {
    expect(createFacilityLeaseLines(0, null)).toEqual(['월세 0 C', '기본 시설']);
    expect(createFacilityLeaseLines(10_000, 150_000)).toEqual(['월세 10,000 C', '계약 150,000 C']);
  });

  it('omits rank text from recruitment candidate stats while retaining research power and salary', () => {
    expect(createRecruitmentCandidateStatLines({ researchPower: 12, monthlySalary: 1_500 })).toEqual([
      '연구력 12 RP',
      '월 급여 1,500 C',
    ]);
  });

  it('formats basic, actual after-placement, and direct delta values for a model block card', () => {
    expect(createModelBlockCardStatLines(
      { quality: 0, hallucinationRate: 0, generationSpeed: 1, contextWindow: 0, serverLoad: -0.5 },
      {
        targetSlotId: 'input/socket/cache-1',
        before: { quality: 1, hallucinationRate: 0, generationSpeed: 0, contextWindow: 1, serverLoad: 0 },
        after: { quality: 1, hallucinationRate: 0, generationSpeed: 1, contextWindow: 1, serverLoad: 0 },
        delta: { quality: 0, hallucinationRate: 0, generationSpeed: 1, contextWindow: 0, serverLoad: 0 },
      },
    )).toEqual([
      '기본 품0 · 환0 · 속1 · 문0 · 부-0.5',
      '장착 후 품1 · 환0 · 속1 · 문1 · 부0',
      '증감 품0 · 환0 · 속+1 · 문0 · 부0',
    ]);
  });
});
