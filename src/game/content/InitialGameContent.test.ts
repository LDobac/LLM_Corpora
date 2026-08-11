import { describe, expect, it } from 'vitest';
import { createCashState } from '../domain/Cash';
import { advanceResearch, createResearchState, startResearch } from '../domain/Research';
import { getModelGraphDisplay, createModelGraphState } from '../domain/ModelGraph';
import { INITIAL_COMPANY_CONTRACT_CATALOG, INITIAL_LOAN_CATALOG, INITIAL_MODEL_BLOCK_CATALOG, INITIAL_PROMOTION_CAMPAIGN_CATALOG, INITIAL_RESEARCH_CATALOG } from './InitialGameContent';

const date = { year: 2026, month: 1, day: 3, weekday: 'saturday' } as const;

describe('initial model block content', () => {
  it('keeps the approved data-defined placeholder loan templates in content', () => {
    expect(INITIAL_LOAN_CATALOG.products).toEqual([
      { id: 'small', label: '소액 대출', principal: 2_000, monthlyInterestRate: 0.05, termMonths: 12 },
      { id: 'medium', label: '중액 대출', principal: 8_000, monthlyInterestRate: 0.07, termMonths: 12 },
      { id: 'large', label: '대액 대출', principal: 20_000, monthlyInterestRate: 0.1, termMonths: 12 },
    ]);
  });

  it('keeps the three editable placeholder campaign templates and approved launch values in data', () => {
    expect(INITIAL_PROMOTION_CAMPAIGN_CATALOG.campaigns).toEqual([
      { id: 'local-launch', label: '지역 출시 홍보', costContentId: 'campaign/local-launch', durationGameHours: 72, promotionBonus: 2 },
      { id: 'growth-sprint', label: '성장 집중 홍보', costContentId: 'campaign/growth-sprint', durationGameHours: 120, promotionBonus: 5 },
      { id: 'market-push', label: '시장 확장 홍보', costContentId: 'campaign/market-push', durationGameHours: 168, promotionBonus: 10 },
    ]);
    expect(INITIAL_PROMOTION_CAMPAIGN_CATALOG.costs.amountsByContentId).toMatchObject({
      'campaign/local-launch': 300,
      'campaign/growth-sprint': 800,
      'campaign/market-push': 1_800,
    });
  });

  it('keeps editable company-contract board and single-resource placeholder templates in data', () => {
    expect(INITIAL_COMPANY_CONTRACT_CATALOG).toMatchObject({ candidateCount: 3, refreshIntervalGameHours: 168 });
    expect(INITIAL_COMPANY_CONTRACT_CATALOG.contracts.map((contract) => contract.id)).toEqual([
      'server-pilot', 'research-partner', 'server-scale', 'research-accelerator',
    ]);
    expect(INITIAL_COMPANY_CONTRACT_CATALOG.contracts.map((contract) => contract.resource.kind)).toEqual([
      'server-capacity', 'research-power', 'server-capacity', 'research-power',
    ]);
  });

  it('keeps editable placeholder main, auxiliary, and socket block templates in data', () => {
    expect(Object.values(INITIAL_MODEL_BLOCK_CATALOG.blocksById)).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: 'starter-input', kind: 'main', compatibleSlotIds: ['input-representation'] }),
      expect.objectContaining({ id: 'placeholder-context-module', kind: 'auxiliary' }),
      expect.objectContaining({ id: 'placeholder-cache-enhancement', kind: 'socket-enhancement' }),
    ]));
    expect(INITIAL_MODEL_BLOCK_CATALOG.mainSlotIds).toEqual(['input-representation', 'core-architecture', 'output-generation']);
  });

  it('unlocks exactly the three data-defined starter blocks when tutorial research completes', () => {
    const started = startResearch(createResearchState(), createCashState(1_500), INITIAL_RESEARCH_CATALOG, {
      researchId: 'tutorial-basic', date, confirmed: true,
    });
    if (started.status !== 'success') throw new Error('test setup failed');
    const research = advanceResearch(started.state, INITIAL_RESEARCH_CATALOG, {
      elapsedGameHours: 120, totalResearchPower: 1, reservedForContracts: 0,
    });
    const display = getModelGraphDisplay(createModelGraphState(), research, INITIAL_MODEL_BLOCK_CATALOG);

    expect(display.availableBlocks.map((block) => block.id)).toEqual(['starter-input', 'starter-core', 'starter-output']);
  });
});
