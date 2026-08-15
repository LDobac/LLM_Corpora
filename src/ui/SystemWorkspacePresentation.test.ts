import { describe, expect, it } from 'vitest';
import {
  FINANCE_WORKSPACE_TABS,
  createFacilityLeaseLines,
  createModelBlockCardStatLines,
  getFacilityTemplateAction,
  getOverloadStageLabel,
  getSystemWorkspaceMeta,
} from './SystemWorkspacePresentation';

describe('system workspace presentation', () => {
  it('defines a visible icon, title, and purpose for every non-research bottom menu', () => {
    expect(['staff', 'servers', 'model', 'finance', 'facility'].map((menu) => getSystemWorkspaceMeta(menu as never))).toEqual([
      { menu: 'staff', icon: 'staff-group', kicker: 'PEOPLE WORKSPACE', title: '연구원', description: '연구 인력을 채용하고 좌석 배치와 연구력을 관리하세요.' },
      { menu: 'servers', icon: 'server-rack', kicker: 'COMPUTE WORKSPACE', title: '서버', description: '랙과 서버를 구성하고 회사의 추론 처리량을 확장하세요.' },
      { menu: 'model', icon: 'connected-nodes', kicker: 'MODEL WORKSPACE', title: '모델', description: '해금한 블록을 연결하고 서비스 모델의 성능을 설계하세요.' },
      { menu: 'finance', icon: 'bar-chart', kicker: 'FINANCE WORKSPACE', title: '재정', description: '현금 흐름과 프로모션, 계약, 대출을 한곳에서 운영하세요.' },
      { menu: 'facility', icon: 'building', kicker: 'FACILITY WORKSPACE', title: '시설', description: '사무실을 확장하고 장비를 구매·배치·회수하세요.' },
    ]);
    expect(['staff', 'servers', 'model', 'finance', 'facility'].map((menu) => getSystemWorkspaceMeta(menu as never).description).join(' ')).not.toContain('다음 통합');
  });

  it('uses horizontal finance sections instead of restoring a left menu', () => {
    expect(FINANCE_WORKSPACE_TABS).toEqual([
      { tab: 'overview', label: '운영 요약' },
      { tab: 'campaign', label: '프로모션' },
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
