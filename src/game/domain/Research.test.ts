import { describe, expect, it } from 'vitest';
import { createCashState } from './Cash';
import { createCostCatalog } from './CostCatalog';
import {
  advanceResearch,
  completeAllResearchExceptImmediately,
  createResearchCatalog,
  createResearchState,
  getResearchTreeDisplay,
  getResearchEndingDefinition,
  getResearchProgressDisplay,
  getResearchStartConfirmationDisplay,
  startResearch,
} from './Research';

const date = { year: 2026, month: 1, day: 3, weekday: 'saturday' } as const;
const costs = createCostCatalog([
  { contentId: 'research/basic', amount: 100 },
  { contentId: 'research/advanced', amount: 600 },
]);
const catalog = createResearchCatalog([
  {
    id: 'basic', label: '기초 연구', phase: 'early', branch: 'common', costContentId: 'research/basic', requiredResearchPoints: 10,
    prerequisiteIds: [], rewards: [{ type: 'unlock-content', contentId: 'block/input-starter' }],
  },
  {
    id: 'advanced', label: '고급 연구', phase: 'growth', branch: 'quality', costContentId: 'research/advanced', requiredResearchPoints: 20,
    prerequisiteIds: ['basic'], rewards: [{ type: 'enhance-content', contentId: 'block/input-starter', enhancementId: 'input-v2' }],
  },
], costs);

describe('research', () => {
  it('rejects persisted research references that are outside the research catalog rewards', () => {
    const base = createResearchState();

    expect(() => getResearchTreeDisplay({
      ...base,
      completedResearchIds: ['missing-research'],
    }, catalog)).toThrow("Unknown completed research 'missing-research'.");

    expect(() => getResearchTreeDisplay({
      ...base,
      unlockedContentIds: ['block/missing'],
    }, catalog)).toThrow("Unknown unlocked research content 'block/missing'.");

    expect(() => getResearchTreeDisplay({
      ...base,
      enhancementsByContentId: { 'block/input-starter': ['missing-enhancement'] },
    }, catalog)).toThrow("Unknown research enhancement 'block/input-starter:missing-enhancement'.");
  });

  it('starts with zero company-wide permanent bonuses', () => {
    expect(createResearchState().permanentBonuses).toEqual({
      serverCapacityPerDayFlat: 0,
      serverCapacityPercent: 0,
      researchPowerFlat: 0,
    });
  });

  it('rejects cyclic research prerequisites so every data-defined tree is reachable', () => {
    expect(() => createResearchCatalog([
      { id: 'first', label: '첫 연구', costContentId: 'research/basic', requiredResearchPoints: 1, prerequisiteIds: ['second'], rewards: [] },
      { id: 'second', label: '둘째 연구', costContentId: 'research/basic', requiredResearchPoints: 1, prerequisiteIds: ['first'], rewards: [] },
    ], costs)).toThrow("Cyclic research prerequisites");
  });

  it('requires a nonblank player-facing label and rejects blank optional presentation metadata', () => {
    const definition = (metadata: { readonly label?: string; readonly phase?: string; readonly branch?: string; readonly description?: string }) => [{
      id: 'metadata', label: '메타데이터 연구', costContentId: 'research/basic', requiredResearchPoints: 1, prerequisiteIds: [], rewards: [], ...metadata,
    }];

    expect(() => createResearchCatalog(definition({ label: undefined }) as Parameters<typeof createResearchCatalog>[0], costs)).toThrow("Invalid research label 'metadata'");
    expect(() => createResearchCatalog(definition({ label: ' ' }), costs)).toThrow("Invalid research label 'metadata'");
    expect(() => createResearchCatalog(definition({ phase: '' }), costs)).toThrow("Invalid research phase 'metadata'");
    expect(() => createResearchCatalog(definition({ branch: '' }), costs)).toThrow("Invalid research branch 'metadata'");
    expect(() => createResearchCatalog(definition({ description: ' ' }), costs)).toThrow("Invalid research description 'metadata'");
    expect(getResearchTreeDisplay(createResearchState(), createResearchCatalog(definition({}), costs))[0]).toMatchObject({
      id: 'metadata', label: '메타데이터 연구',
    });
  });

  it('preserves data-defined description and reward visibility in tree and confirmation displays', () => {
    const specialCatalog = createResearchCatalog([{
      id: 'special',
      label: '특수 연구',
      description: '직접적인 결과를 밝히지 않는 설명입니다.',
      hideRewardsInUi: true,
      costContentId: 'research/basic',
      requiredResearchPoints: 10,
      prerequisiteIds: [],
      rewards: [],
    }], costs);

    expect(getResearchTreeDisplay(createResearchState(), specialCatalog)[0]).toMatchObject({
      description: '직접적인 결과를 밝히지 않는 설명입니다.',
      hideRewardsInUi: true,
    });
    expect(getResearchStartConfirmationDisplay(createResearchState(), specialCatalog, 'special', 2, 0)).toMatchObject({
      researchId: 'special',
      hideRewardsInUi: true,
    });
  });

  it('selects the game-ending research through a semantic completion effect instead of an id', () => {
    const endingCatalog = createResearchCatalog([{
      id: 'final-frontier',
      label: '최후의 개척지',
      costContentId: 'research/basic',
      requiredResearchPoints: 1,
      prerequisiteIds: [],
      rewards: [],
      completionEffect: { type: 'start-game-ending', ending: 'singularity' },
    }], costs);

    expect(getResearchEndingDefinition(endingCatalog, 'singularity')?.id).toBe('final-frontier');
    expect(getResearchTreeDisplay(createResearchState(), endingCatalog)[0]).toMatchObject({
      completionEffect: { type: 'start-game-ending', ending: 'singularity' },
    });
  });

  it('rejects ambiguous duplicate completion effects for the same game ending', () => {
    expect(() => createResearchCatalog([
      {
        id: 'ending-a', label: '엔딩 A', costContentId: 'research/basic', requiredResearchPoints: 1,
        prerequisiteIds: [], rewards: [],
        completionEffect: { type: 'start-game-ending', ending: 'singularity' },
      },
      {
        id: 'ending-b', label: '엔딩 B', costContentId: 'research/basic', requiredResearchPoints: 1,
        prerequisiteIds: [], rewards: [],
        completionEffect: { type: 'start-game-ending', ending: 'singularity' },
      },
    ], costs)).toThrow("Duplicate research completion effect 'singularity'");
  });

  it('shows every fixed tree node, including locked nodes and their data-defined rewards', () => {
    const display = getResearchTreeDisplay(createResearchState(), catalog);

    expect(display).toEqual([
      expect.objectContaining({ id: 'basic', label: '기초 연구', phase: 'early', branch: 'common', status: 'available', cost: 100, requiredResearchPoints: 10, rewards: [{ type: 'unlock-content', contentId: 'block/input-starter' }] }),
      expect.objectContaining({ id: 'advanced', label: '고급 연구', phase: 'growth', branch: 'quality', status: 'locked', cost: 600, prerequisiteIds: ['basic'], rewards: [{ type: 'enhance-content', contentId: 'block/input-starter', enhancementId: 'input-v2' }] }),
    ]);
  });

  it('requires confirmation with a cost, reward, and time preview before charging research cost', () => {
    const state = createResearchState();
    const locked = startResearch(state, createCashState(1_000), catalog, { researchId: 'advanced', date });
    const insufficient = startResearch(state, createCashState(99), catalog, { researchId: 'basic', date, confirmed: true });
    const awaitingConfirmation = startResearch(state, createCashState(100), catalog, { researchId: 'basic', date, confirmed: false });
    const started = startResearch(state, createCashState(100), catalog, { researchId: 'basic', date, confirmed: true });

    expect(locked).toEqual(expect.objectContaining({ status: 'rejected', reason: 'research-prerequisites-not-met', state }));
    expect(insufficient).toEqual(expect.objectContaining({ status: 'rejected', reason: 'insufficient-cash', state, cash: createCashState(99) }));
    expect(awaitingConfirmation).toEqual(expect.objectContaining({ status: 'confirmation-required', state, cash: createCashState(100) }));
    expect(getResearchStartConfirmationDisplay(state, catalog, 'basic', 2, 0)).toEqual({
      researchId: 'basic', researchLabel: '기초 연구', cost: 100, requiredResearchPoints: 10,
      availableResearchPower: 2, estimatedGameHours: 5,
      rewards: [{ type: 'unlock-content', contentId: 'block/input-starter' }],
    });
    expect(started).toEqual(expect.objectContaining({ status: 'success', cash: expect.objectContaining({ current: 0 }), state: expect.objectContaining({ activeResearch: { researchId: 'basic', progress: 0 } }) }));
    expect(startResearch(started.state, started.cash, catalog, { researchId: 'basic', date, confirmed: true }))
      .toEqual(expect.objectContaining({ status: 'rejected', reason: 'research-already-active' }));
  });

  it('uses only available research power, adapts estimated completion, completes once, and does not carry excess into later research', () => {
    const started = startResearch(createResearchState(), createCashState(100), catalog, { researchId: 'basic', date, confirmed: true });
    const pausedByContract = advanceResearch(started.state, catalog, { elapsedGameHours: 5, totalResearchPower: 2, reservedForContracts: 2 });
    const partial = advanceResearch(started.state, catalog, { elapsedGameHours: 3, totalResearchPower: 2, reservedForContracts: 0 });
    const completed = advanceResearch(partial, catalog, { elapsedGameHours: 10, totalResearchPower: 2, reservedForContracts: 0 });

    expect(pausedByContract).toBe(started.state);
    expect(getResearchProgressDisplay(started.state, catalog, 1, 0)?.estimatedRemainingGameHours).toBe(10);
    expect(getResearchProgressDisplay(started.state, catalog, 4, 0)?.estimatedRemainingGameHours).toBe(3);
    expect(getResearchProgressDisplay(partial, catalog, 2, 0)).toEqual({ researchId: 'basic', researchLabel: '기초 연구', progress: 6, requiredResearchPoints: 10, availableResearchPower: 2, estimatedRemainingGameHours: 2 });
    expect(completed).toEqual(expect.objectContaining({ activeResearch: null, completedResearchIds: ['basic'], unlockedContentIds: ['block/input-starter'] }));
    expect(advanceResearch(completed, catalog, { elapsedGameHours: 100, totalResearchPower: 99, reservedForContracts: 0 })).toBe(completed);
  });

  it('never turns invalid or negative research and contract values into progress', () => {
    const started = startResearch(createResearchState(), createCashState(100), catalog, { researchId: 'basic', date, confirmed: true });

    expect(advanceResearch(started.state, catalog, { elapsedGameHours: 1, totalResearchPower: 1, reservedForContracts: -99 })).toBe(started.state);
    expect(advanceResearch(started.state, catalog, { elapsedGameHours: 1, totalResearchPower: -1, reservedForContracts: 0 })).toBe(started.state);
    expect(getResearchProgressDisplay(started.state, catalog, Number.NaN, 0)?.availableResearchPower).toBe(0);
  });

  it('applies data-defined enhancement rewards only after their prerequisite research completes', () => {
    const basicStarted = startResearch(createResearchState(), createCashState(700), catalog, { researchId: 'basic', date, confirmed: true });
    const basicDone = advanceResearch(basicStarted.state, catalog, { elapsedGameHours: 10, totalResearchPower: 1, reservedForContracts: 0 });
    const advancedStarted = startResearch(basicDone, basicStarted.cash, catalog, { researchId: 'advanced', date, confirmed: true });
    const advancedDone = advanceResearch(advancedStarted.state, catalog, { elapsedGameHours: 20, totalResearchPower: 1, reservedForContracts: 0 });

    expect(advancedDone.enhancementsByContentId).toEqual({ 'block/input-starter': ['input-v2'] });
    expect(startResearch(advancedDone, advancedStarted.cash, catalog, { researchId: 'advanced', date, confirmed: true }))
      .toEqual(expect.objectContaining({ status: 'rejected', reason: 'research-already-completed' }));
  });

  it('batch-completes research rewards while preserving an excluded active research', () => {
    const state = {
      ...createResearchState(),
      activeResearch: { researchId: 'advanced', progress: 7 },
    };

    const completed = completeAllResearchExceptImmediately(state, catalog, ['advanced']);

    expect(completed).toMatchObject({
      completedResearchIds: ['basic'],
      unlockedContentIds: ['block/input-starter'],
      enhancementsByContentId: {},
      activeResearch: { researchId: 'advanced', progress: 7 },
    });
  });

  it('adds flat rewards and additively accumulates percentage and company-wide research-power rewards once', () => {
    const permanentCatalog = createResearchCatalog([
      {
        id: 'operations',
        label: '운영 연구',
        costContentId: 'research/basic',
        requiredResearchPoints: 1,
        prerequisiteIds: [],
        rewards: [
          { type: 'increase-server-capacity', mode: 'flat', amount: 5 },
          { type: 'increase-server-capacity', mode: 'percent', amount: 10 },
          { type: 'increase-research-power', amount: 2 },
        ],
      },
      {
        id: 'operations-2',
        label: '운영 연구 2',
        costContentId: 'research/basic',
        requiredResearchPoints: 1,
        prerequisiteIds: ['operations'],
        rewards: [
          { type: 'increase-server-capacity', mode: 'percent', amount: 20 },
          { type: 'increase-research-power', amount: 3 },
        ],
      },
    ], costs);
    const started = startResearch(createResearchState(), createCashState(200), permanentCatalog, {
      researchId: 'operations', date, confirmed: true,
    });
    if (started.status !== 'success') throw new Error('test setup failed');
    const firstCompleted = advanceResearch(started.state, permanentCatalog, {
      elapsedGameHours: 1, totalResearchPower: 1, reservedForContracts: 0,
    });
    const secondStarted = startResearch(firstCompleted, started.cash, permanentCatalog, {
      researchId: 'operations-2', date, confirmed: true,
    });
    if (secondStarted.status !== 'success') throw new Error('test setup failed');
    const completed = advanceResearch(secondStarted.state, permanentCatalog, {
      elapsedGameHours: 1, totalResearchPower: 1, reservedForContracts: 0,
    });

    expect(completed.permanentBonuses).toEqual({
      serverCapacityPerDayFlat: 5,
      serverCapacityPercent: 30,
      researchPowerFlat: 5,
    });
    expect(advanceResearch(completed, permanentCatalog, {
      elapsedGameHours: 100, totalResearchPower: 100, reservedForContracts: 0,
    })).toBe(completed);
  });

  it('rejects non-positive, non-finite, and duplicate permanent reward entries', () => {
    const definition = (rewards: Parameters<typeof createResearchCatalog>[0][number]['rewards']) => [{
      id: 'invalid', label: '잘못된 연구', costContentId: 'research/basic', requiredResearchPoints: 1, prerequisiteIds: [], rewards,
    }];

    expect(() => createResearchCatalog(definition([{ type: 'increase-server-capacity', mode: 'flat', amount: 0 }]), costs)).toThrow("Invalid research reward 'invalid'");
    expect(() => createResearchCatalog(definition([{ type: 'increase-server-capacity', mode: 'percent', amount: Number.NaN }]), costs)).toThrow("Invalid research reward 'invalid'");
    expect(() => createResearchCatalog(definition([{ type: 'increase-research-power', amount: Number.POSITIVE_INFINITY }]), costs)).toThrow("Invalid research reward 'invalid'");
    expect(() => createResearchCatalog(definition([
      { type: 'increase-research-power', amount: 1 },
      { type: 'increase-research-power', amount: 2 },
    ]), costs)).toThrow("Invalid research reward 'invalid'");
  });
});
