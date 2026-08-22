import { describe, expect, it, vi } from 'vitest';
import { createCashState } from '../domain/Cash';
import { takeLoan } from '../domain/Economy';
import { createInitialGameState } from '../domain/GameState';
import {
  INITIAL_GAME_CONTENT,
  INITIAL_FACILITY_CATALOG,
  INITIAL_LOAN_CATALOG,
  INITIAL_MODEL_BLOCK_CATALOG,
  INITIAL_RESEARCH_CATALOG,
  INITIAL_SERVER_CATALOG,
} from '../content/InitialGameContent';
import { createOfficeGameRuntime } from './OfficeGameRuntime';
import { DEFAULT_PLAYER_SETTINGS } from '../domain/PlayerSettings';

describe('createOfficeGameRuntime', () => {
  it('persists player-wide promotion tutorial progress independently from game state', async () => {
    const savedSettings: unknown[] = [];
    const runtime = createOfficeGameRuntime({
      playerSettingsPersistence: {
        save: async (settings) => { savedSettings.push(settings); },
      },
    });

    expect(runtime.getDisplayModel().promotionTutorial).toEqual({ status: 'pending' });
    expect(runtime.dispatchPromotionTutorial({ type: 'promotion-tutorial/start' })).toEqual({ accepted: true });
    expect(runtime.dispatchPromotionTutorial({ type: 'promotion-tutorial/advance' })).toEqual({ accepted: true });
    expect(runtime.getDisplayModel().promotionTutorial).toEqual({ status: 'active', step: 'daily-cost' });
    await vi.waitFor(() => expect(savedSettings).toHaveLength(2));

    expect(savedSettings).toEqual([
      { ...DEFAULT_PLAYER_SETTINGS, promotionTutorial: { status: 'active', step: 'customer-inflow' } },
      { ...DEFAULT_PLAYER_SETTINGS, promotionTutorial: { status: 'active', step: 'daily-cost' } },
    ]);
  });

  it('persists company-contract and loan tutorial progress independently from each other and game state', async () => {
    const savedSettings: unknown[] = [];
    const runtime = createOfficeGameRuntime({
      playerSettingsPersistence: {
        save: async (settings) => { savedSettings.push(settings); },
      },
    });

    expect(runtime.getDisplayModel().financeTabTutorials).toEqual({
      companyContracts: { status: 'pending' },
      loans: { status: 'pending' },
    });
    expect(runtime.dispatchFinanceTabTutorial({
      type: 'finance-tab-tutorial/start',
      tutorial: 'company-contracts',
    })).toEqual({ accepted: true });
    expect(runtime.dispatchFinanceTabTutorial({
      type: 'finance-tab-tutorial/start',
      tutorial: 'loans',
    })).toEqual({ accepted: true });
    expect(runtime.dispatchFinanceTabTutorial({
      type: 'finance-tab-tutorial/advance',
      tutorial: 'loans',
    })).toEqual({ accepted: true });

    expect(runtime.getDisplayModel().financeTabTutorials).toEqual({
      companyContracts: { status: 'active', step: 'requirements' },
      loans: { status: 'active', step: 'monthly-interest' },
    });
    await vi.waitFor(() => expect(savedSettings).toHaveLength(3));
    expect(savedSettings.at(-1)).toMatchObject({
      financeTabTutorials: {
        companyContracts: { status: 'active', step: 'requirements' },
        loans: { status: 'active', step: 'monthly-interest' },
      },
    });
  });

  it('applies main-slot and occupied-port model replacements without creating a pending confirmation', () => {
    const initialState = createInitialGameState();
    const runtime = createOfficeGameRuntime({
      initialState: {
        ...initialState,
        research: {
          ...initialState.research,
          unlockedContentIds: Object.values(INITIAL_MODEL_BLOCK_CATALOG.blocksById).map((block) => block.contentId),
        },
      },
    });

    expect(runtime.dispatch({ type: 'model/place-block', blockId: 'starter-input', slotId: 'input-representation' })).toEqual({ accepted: true });
    expect(runtime.dispatch({ type: 'model/add-sub-block', nodeId: 'cache-node', blockId: 'kv-cache', position: { x: 100, y: 100 } })).toEqual({ accepted: true });
    expect(runtime.dispatch({ type: 'model/add-sub-block', nodeId: 'quantization-node', blockId: 'int8-quantization', position: { x: 240, y: 140 } })).toEqual({ accepted: true });
    expect(runtime.dispatch({ type: 'model/connect-sub-block', nodeId: 'cache-node', mainSlotId: 'input-representation', portId: 'input-efficiency' })).toEqual({ accepted: true });
    expect(runtime.dispatch({ type: 'model/connect-sub-block', nodeId: 'quantization-node', mainSlotId: 'input-representation', portId: 'input-efficiency' })).toEqual({ accepted: true });
    expect(runtime.dispatch({ type: 'model/place-block', blockId: 'curated-embedding', slotId: 'input-representation' })).toEqual({ accepted: true });

    expect(runtime.getDisplayModel().pendingConfirmation).toBeNull();
    expect(runtime.getDisplayModel().model.editing.slots.find((slot) => slot.id === 'input-representation')).toMatchObject({ blockId: 'curated-embedding' });
  });

  it('starts the pending tutorial, blocks unrelated domain commands, and advances only after confirmed research', () => {
    const runtime = createOfficeGameRuntime();

    expect(runtime.getDisplayModel().tutorial).toEqual({ status: 'pending' });
    expect(runtime.dispatch({ type: 'tutorial/start' })).toEqual({ accepted: true });
    expect(runtime.getDisplayModel()).toMatchObject({
      speed: 0,
      tutorial: { status: 'active', step: 'start-basic-research', resumeOnExit: true },
    });
    expect(runtime.dispatch({
      type: 'facility/contract', facilityDefinitionId: 'starter-office', facilityId: 'blocked-office',
    })).toEqual({ accepted: false, reason: 'tutorial-input-blocked' });

    expect(runtime.dispatch({
      type: 'research/start', researchId: INITIAL_GAME_CONTENT.tutorial.basicResearchId,
    })).toEqual({ accepted: false, reason: 'confirmation-required' });
    expect(runtime.confirmPending()).toEqual({ accepted: true });
    expect(runtime.getDisplayModel().tutorial).toMatchObject({
      status: 'active',
      step: 'resume-basic-research',
    });
  });

  it('skips an active tutorial and restores the speed that was running before it started', () => {
    const runtime = createOfficeGameRuntime();
    runtime.dispatch({ type: 'tutorial/start' });

    expect(runtime.dispatch({ type: 'tutorial/skip' })).toEqual({ accepted: true });
    expect(runtime.getDisplayModel()).toMatchObject({ speed: 1, tutorial: { status: 'skipped' } });
    expect(runtime.dispatch({
      type: 'facility/contract', facilityDefinitionId: 'starter-office', facilityId: 'office-after-skip',
    })).not.toEqual({ accepted: false, reason: 'tutorial-input-blocked' });
  });

  it('completes the guided research, model, server, seat, researcher, and office flow', () => {
    const runtime = createOfficeGameRuntime({ random: () => 0 });
    const tutorial = INITIAL_GAME_CONTENT.tutorial;
    runtime.dispatch({ type: 'tutorial/start' });
    runtime.dispatch({ type: 'research/start', researchId: tutorial.basicResearchId });
    expect(runtime.confirmPending()).toEqual({ accepted: true });

    expect(runtime.dispatch({ type: 'time/set-speed', speed: 1 })).toEqual({ accepted: true });
    expect(runtime.getDisplayModel().tutorial).toMatchObject({ step: 'wait-basic-research' });
    expect(runtime.dispatch({ type: 'loan/take', productId: 'small' })).toEqual({ accepted: true });
    runtime.dispatch({ type: 'simulation/advance-real-time', elapsedRealMilliseconds: 30_000 });
    expect(runtime.getDisplayModel()).toMatchObject({ speed: 0, tutorial: { step: 'place-starter-model' } });

    for (const placement of tutorial.starterModelPlacements) {
      expect(runtime.dispatch({ type: 'model/place-block', ...placement })).toEqual({ accepted: true });
    }
    expect(runtime.getDisplayModel().tutorial).toMatchObject({ step: 'apply-starter-model' });
    expect(runtime.dispatch({ type: 'model/apply' })).toEqual({ accepted: true });
    expect(runtime.getDisplayModel().tutorial).toMatchObject({ step: 'resume-customer-growth' });

    runtime.dispatch({ type: 'time/set-speed', speed: 1 });
    for (let day = 0; day < 10; day += 1) {
      const tutorialState = runtime.getDisplayModel().tutorial;
      if (tutorialState.status !== 'active' || tutorialState.step !== 'wait-server-pressure') break;
      runtime.dispatch({ type: 'simulation/advance-real-time', elapsedRealMilliseconds: 30_000 });
    }
    expect(runtime.getDisplayModel()).toMatchObject({ speed: 0, tutorial: { step: 'purchase-server' } });

    expect(runtime.dispatch({ type: 'facility/purchase-item', definitionId: tutorial.serverDefinitionId, itemId: 'tutorial-server' })).toEqual({ accepted: true });
    expect(runtime.getDisplayModel().tutorial).toMatchObject({ step: 'install-server' });
    expect(runtime.dispatch({ type: 'server/install', serverItemId: 'tutorial-server', rackItemId: 'home-compact-rack' })).toEqual({ accepted: true });
    expect(runtime.getDisplayModel().tutorial).toMatchObject({ step: 'start-research-seat-placement' });

    runtime.dispatch({ type: 'tutorial/start-research-seat-placement' });
    const display = runtime.getDisplayModel();
    const origin = display.facilities[0]!.validPlacementOriginsByDefinitionIdAndOrientation[tutorial.researchSeatDefinitionId]!.o000[0]!;
    expect(runtime.dispatch({
      type: 'facility/purchase-and-place-item',
      definitionId: tutorial.researchSeatDefinitionId,
      itemId: 'tutorial-seat',
      facilityId: 'home',
      origin,
    })).toEqual({ accepted: true });
    expect(runtime.getDisplayModel().tutorial).toMatchObject({ step: 'hire-researcher' });

    const candidate = runtime.getDisplayModel().workforce.candidates.find((item) => item.rank === tutorial.researcherRank)!;
    expect(runtime.dispatch({ type: 'workforce/hire', candidateId: candidate.id, researcherId: 'tutorial-researcher' })).toEqual({ accepted: true });
    expect(runtime.getDisplayModel().workforce.candidates).toHaveLength(INITIAL_GAME_CONTENT.workforceCatalog.candidateCount);
    expect(runtime.getDisplayModel().workforce.candidates).not.toContainEqual(expect.objectContaining({ id: candidate.id }));
    expect(runtime.dispatch({ type: 'workforce/assign-seat', researcherId: 'tutorial-researcher', seatItemId: 'tutorial-seat' })).toEqual({ accepted: true });
    expect(runtime.getDisplayModel().tutorial).toMatchObject({ step: 'open-office-overview' });

    expect(runtime.dispatch({ type: 'tutorial/open-office-overview' })).toEqual({ accepted: true });
    expect(runtime.getDisplayModel().tutorial).toMatchObject({ step: 'finish-office-explanation' });
    expect(runtime.dispatch({ type: 'tutorial/finish' })).toEqual({ accepted: true });
    expect(runtime.getDisplayModel()).toMatchObject({ speed: 1, tutorial: { status: 'completed' } });
  });

  it('resumes after the passive wait when the guided server was installed during free operation', () => {
    const runtime = createOfficeGameRuntime({ random: () => 0, developmentCheatsEnabled: true });
    const tutorial = INITIAL_GAME_CONTENT.tutorial;
    runtime.dispatch({ type: 'tutorial/start' });
    runtime.dispatch({ type: 'research/start', researchId: tutorial.basicResearchId });
    runtime.confirmPending();
    runtime.dispatch({ type: 'time/set-speed', speed: 1 });
    expect(runtime.getDisplayModel().tutorial).toMatchObject({ step: 'wait-basic-research' });

    expect(runtime.dispatch({
      type: 'facility/purchase-item', definitionId: tutorial.serverDefinitionId, itemId: 'early-tutorial-server',
    })).toEqual({ accepted: true });
    expect(runtime.dispatch({
      type: 'server/install', serverItemId: 'early-tutorial-server', rackItemId: 'home-compact-rack',
    })).toEqual({ accepted: true });
    expect(runtime.dispatch({ type: 'cheat/complete-active-research' })).toEqual({ accepted: true });
    for (const placement of tutorial.starterModelPlacements) {
      runtime.dispatch({ type: 'model/place-block', ...placement });
    }
    runtime.dispatch({ type: 'model/apply' });
    runtime.dispatch({ type: 'time/set-speed', speed: 1 });
    runtime.dispatch({ type: 'simulation/advance-real-time', elapsedRealMilliseconds: 250 });

    expect(runtime.getDisplayModel()).toMatchObject({
      speed: 0,
      tutorial: { status: 'active', step: 'start-research-seat-placement' },
    });
  });

  it('projects facility, operating, and management data without exposing canonical state', () => {
    const runtime = createOfficeGameRuntime({ random: () => 0 });

    expect(runtime).not.toHaveProperty('getState');
    expect(runtime.getDisplayModel()).toMatchObject({
      status: 'active', cash: 1_500,
      financeHistory: [{ openingBalance: 1_500, netChange: 0, closingBalance: 1_500 }],
      facilities: [{
        id: 'home',
        label: '가정 사무실',
        visualKey: 'home',
        backgroundGradient: {
          topLeft: 0x244b55,
          topRight: 0x3f6f4c,
          bottomLeft: 0x6d4732,
          bottomRight: 0x9a6137,
        },
      }],
      server: {
        totalCapacityPerDay: 15,
        reservedCapacityPerDay: 0,
        availableToGeneralCustomersPerDay: 15,
        generalCustomerDemandPerDay: 0,
      },
      workforce: { totalResearchPower: 1 },
      research: { availableResearchPower: 1 },
    });
    expect(runtime.getDisplayModel().purchasableItems).toEqual(expect.arrayContaining([
      expect.objectContaining({
        definitionId: 'research-seat',
        label: '연구 좌석',
        render: { color: 0x527b9a, height: 14 },
        workforceEffect: { type: 'research-seat' },
      }),
    ]));
    expect(runtime.getDisplayModel().campaign.templates[0]).toMatchObject({
      label: '지역 커뮤니티 공개',
      durationGameHours: 168,
      weeklyCost: 170,
      dailyCost: 170 / 7,
    });
    expect(runtime.getDisplayModel().economy.loanTemplates.map((product) => product.label)).toEqual(['소액 대출', '중액 대출', '대액 대출']);
    const tutorial = runtime.getDisplayModel().research.tree.find((item) => item.id === 'tutorial-basic')!;
    expect(tutorial.rewardLabels).toEqual([
      '기초 토큰 표현 해금 (품질 +1 · 문맥 +1)',
      '기초 순환형 코어 해금 (품질 +1)',
      '기초 자동회귀 출력 해금 (환각률 -1 · 생성 속도 +1)',
    ]);
    expect(tutorial.rewardLabels.join(' ')).not.toContain('model-block/');
    const productionMastery = runtime.getDisplayModel().research.tree.find((item) => item.id === 'production-mastery')!;
    expect(productionMastery.rewardLabels).toEqual(expect.arrayContaining([
      '경량 Transformer · 프로덕션 시스템 수렴 강화 (품질 +1 · 생성 속도 +2)',
      '고속 디코더 · 프로덕션 시스템 수렴 강화 (품질 +1 · 생성 속도 +2)',
    ]));
  });

  it('projects canonical customer operations and promotion breakdown without exposing customer state wholesale', () => {
    const initial = createInitialGameState();
    const history = [{
      date: { year: 2026, month: 1, day: 3, weekday: 'saturday' as const },
      customerCount: 250,
      trust: 47,
      demandRequestsPerDay: 260,
      processedRequestsPerDay: 15,
      unprocessedRequestsPerDay: 245,
      revenuePerDay: 45,
    }];
    const hourlyDemandHistory = [{
      dateTime: { year: 2026, month: 1, day: 3, weekday: 'saturday' as const, hour: 9 },
      demandRequestsPerDay: 260,
      processedRequestsPerDay: 15,
      unprocessedRequestsPerDay: 245,
    }];
    const runtime = createOfficeGameRuntime({
      initialState: {
        ...initial,
        customers: {
          customerCount: 250,
          trust: 47,
          history,
          hourlyDemandHistory,
          overload: { consecutiveGameHours: 30, stage: 'response-delay' },
          lastDemandRequestsPerDay: 260,
          lastProcessedRequestsPerDay: 15,
          lastUnprocessedRequestsPerDay: 245,
          lastRevenuePerDay: 45,
        },
        promotionCampaign: { activeCampaign: { campaignId: 'local-launch', remainingGameHours: 24 } },
      },
    });

    const display = runtime.getDisplayModel();
    expect(display.customers).toEqual({
      basePromotion: 1,
      wordOfMouthPromotion: 0.5,
      campaignPromotionBonus: 0.5,
      promotion: 2,
      customerCount: 250,
      demandRequestsPerDay: 260,
      processedRequestsPerDay: 15,
      unprocessedRequestsPerDay: 245,
      revenuePerDay: 45,
      trust: 47,
      overloadStage: 'response-delay',
      overloadConsecutiveGameHours: 30,
    });
    expect(display.customers).not.toHaveProperty('history');
    expect(display.customers).not.toHaveProperty('lastRevenuePerDay');
    expect(display.customerHistory).toEqual(history);
    expect(display.customerDemandHistory).toEqual(hourlyDemandHistory);
  });

  it('projects the combined work-hour and active public-event multiplier into server demand and SNS history', () => {
    const initial = createInitialGameState();
    const occurrence = {
      occurrenceId: 'public-demand-event-1',
      definitionId: 'viral-work-trend',
      startedAt: { year: 2026, month: 1, day: 3, weekday: 'saturday' as const, hour: 9 },
      endsAt: { year: 2026, month: 1, day: 5, weekday: 'monday' as const, hour: 9 },
    };
    const runtime = createOfficeGameRuntime({
      initialState: {
        ...initial,
        time: { ...initial.time, elapsedGameHours: 9 },
        customers: { ...initial.customers, customerCount: 10 },
        demandEvents: {
          activePublicEvent: {
            occurrenceId: occurrence.occurrenceId,
            definitionId: occurrence.definitionId,
            remainingGameHours: 48,
          },
          remainingGameHoursUntilNextPublicEvent: 0,
          nextPublicEventSequence: 1,
          history: [occurrence],
        },
        modelGraph: {
          ...initial.modelGraph,
          service: {
            installations: [
              { slotId: 'input-representation', blockId: 'starter-input' },
              { slotId: 'core-architecture', blockId: 'starter-core' },
              { slotId: 'output-generation', blockId: 'starter-output' },
            ],
            subBlocks: [], subConnections: [], enhancementSnapshotByContentId: {},
          },
        },
      },
    });

    const display = runtime.getDisplayModel();
    expect(display.demandEvents.currentDemandMultiplier).toBe(2.7);
    expect(display.server.generalCustomerDemandPerDay).toBe(27);
    expect(display.demandEvents.history[0]).toMatchObject({
      occurrenceId: occurrence.occurrenceId,
      label: 'AI 업무 활용 열풍',
      demandMultiplier: 2,
      socialPost: { handle: '@trend_desk' },
    });
  });

  it('projects the starter desk and compact rack as fixed fixtures without granting a server', () => {
    const runtime = createOfficeGameRuntime({ random: () => 0 });
    const home = runtime.getDisplayModel().facilities.find((facility) => facility.id === 'home')!;

    expect(home.placedItems).toEqual(expect.arrayContaining([
      expect.objectContaining({
        itemId: 'home-personal-pc-desk',
        definitionId: 'personal-pc-desk',
        visualKey: 'personal-pc-desk',
        fixtureRole: 'founder-workstation',
        placementPolicy: 'fixed',
        origin: { x: 0, y: 0 },
        orientation: 'o000',
        canMove: false,
        canRemove: false,
      }),
      expect.objectContaining({
        itemId: 'home-compact-rack',
        definitionId: 'compact-rack',
        placementPolicy: 'fixed',
        origin: { x: 0, y: 2 },
        canMove: false,
        canRemove: false,
      }),
    ]));
    expect(runtime.getDisplayModel().server.installed).toEqual([]);
    expect(runtime.dispatch({
      type: 'facility/move-item', facilityId: 'home', itemId: 'home-compact-rack', origin: { x: 3, y: 0 },
    })).toEqual({ accepted: false, reason: 'fixed-item-cannot-be-moved' });
    expect(runtime.dispatch({
      type: 'facility/remove-item', facilityId: 'home', itemId: 'home-personal-pc-desk',
    })).toEqual({ accepted: false, reason: 'fixed-item-cannot-be-removed' });
  });

  it('projects successful cash changes as daily finance history for UI charts', () => {
    const runtime = createOfficeGameRuntime({ random: () => 0, developmentCheatsEnabled: true });

    runtime.dispatch({ type: 'research/start', researchId: 'tutorial-basic' });
    expect(runtime.confirmPending()).toEqual({ accepted: true });
    expect(runtime.dispatch({ type: 'cheat/add-cash', amount: 1_000 })).toEqual({ accepted: true });

    expect(runtime.getDisplayModel().financeHistory).toEqual([
      expect.objectContaining({
        date: expect.objectContaining({ year: 2026, month: 1, day: 3 }),
        openingBalance: 1_500,
        income: 1_000,
        expense: 100,
        netChange: 900,
        closingBalance: 2_400,
      }),
    ]);
  });

  it('sends UI facility and time actions through named domain commands', () => {
    const runtime = createOfficeGameRuntime({ random: () => 0 });

    const cashBefore = runtime.getDisplayModel().cash;
    expect(runtime.dispatch({ type: 'facility/purchase-item', definitionId: 'research-seat', itemId: 'seat-inventory' })).toEqual({ accepted: false, reason: 'only-servers-use-inventory' });
    expect(runtime.getDisplayModel().cash).toBe(cashBefore);
    expect(runtime.dispatch({ type: 'facility/purchase-and-place-item', definitionId: 'research-seat', itemId: 'seat-1', facilityId: 'home', origin: { x: 3, y: 0 } })).toEqual({ accepted: true });
    expect(runtime.getDisplayModel().inventory).not.toEqual(expect.arrayContaining([expect.objectContaining({ id: 'seat-1' })]));
    expect(runtime.dispatch({ type: 'time/set-speed', speed: 2 })).toEqual({ accepted: true });
    expect(runtime.getDisplayModel().speed).toBe(2);
    expect(runtime.dispatch({ type: 'time/toggle-pause' })).toEqual({ accepted: true });
    expect(runtime.getDisplayModel().speed).toBe(0);
    expect(runtime.dispatch({ type: 'time/toggle-pause' })).toEqual({ accepted: true });
    expect(runtime.getDisplayModel().speed).toBe(2);
  });

  it('keeps the small loan available after taking the medium and large loans', () => {
    const runtime = createOfficeGameRuntime({ random: () => 0 });

    expect(runtime.dispatch({ type: 'loan/take', productId: 'medium' })).toEqual({ accepted: true });
    expect(runtime.dispatch({ type: 'loan/take', productId: 'large' })).toEqual({ accepted: true });
    expect(runtime.getDisplayModel().economy.availableLoanProductIds).toEqual(['small']);
    expect(runtime.dispatch({ type: 'loan/take', productId: 'small' })).toEqual({ accepted: true });
  });

  it('exposes and operates the data-defined starter server expansion path', () => {
    const initial = createInitialGameState();
    const runtime = createOfficeGameRuntime({ initialState: { ...initial, cash: createCashState(5_000) }, random: () => 0 });
    const compactRack = INITIAL_SERVER_CATALOG.racksByDefinitionId['compact-rack']!;
    const efficientServer = INITIAL_SERVER_CATALOG.serversByDefinitionId['efficient-server']!;

    expect(runtime.getDisplayModel().server).toMatchObject({
      rackTemplates: expect.arrayContaining([expect.objectContaining({
        ...compactRack,
        cost: INITIAL_FACILITY_CATALOG.costs.amountsByContentId['equipment/compact-rack'],
        footprint: INITIAL_FACILITY_CATALOG.inventoryItemsById['compact-rack']!.footprint,
      })]),
      serverTemplates: expect.arrayContaining([expect.objectContaining({
        ...efficientServer,
        cost: INITIAL_FACILITY_CATALOG.costs.amountsByContentId['equipment/efficient-server'],
      })]),
    });
    expect(runtime.dispatch({ type: 'facility/purchase-item', definitionId: 'efficient-server', itemId: 'server-1' })).toEqual({ accepted: true });
    expect(runtime.dispatch({ type: 'server/install', serverItemId: 'server-1', rackItemId: 'home-compact-rack' })).toEqual({ accepted: true });
    expect(runtime.getDisplayModel().server.totalCapacityPerDay).toBe(35);
  });

  it('moves an installed server between racks and sells it directly through server commands', () => {
    const initial = createInitialGameState();
    const runtime = createOfficeGameRuntime({
      initialState: {
        ...initial,
        cash: createCashState(5_000),
        facilities: {
          ...initial.facilities,
          facilities: initial.facilities.facilities.map((facility) => facility.id === 'home'
            ? {
                ...facility,
                placedItems: [...facility.placedItems, {
                  itemId: 'second-rack',
                  definitionId: 'compact-rack',
                  origin: { x: 1, y: 2 },
                  orientation: 'o000' as const,
                  placementPolicy: 'player-managed' as const,
                }],
              }
            : facility),
        },
      },
      random: () => 0,
    });

    expect(runtime.dispatch({ type: 'facility/purchase-item', definitionId: 'efficient-server', itemId: 'server-1' })).toEqual({ accepted: true });
    expect(runtime.dispatch({ type: 'server/install', serverItemId: 'server-1', rackItemId: 'home-compact-rack' })).toEqual({ accepted: true });
    expect(runtime.dispatch({ type: 'server/move', serverItemId: 'server-1', rackItemId: 'second-rack' })).toEqual({ accepted: true });
    expect(runtime.getDisplayModel().server.installed).toContainEqual(expect.objectContaining({ serverItemId: 'server-1', rackItemId: 'second-rack' }));

    const cashBeforeSale = runtime.getDisplayModel().cash;
    expect(runtime.dispatch({ type: 'server/sell', serverItemId: 'server-1' })).toEqual({ accepted: true });
    expect(runtime.getDisplayModel().server.installed).not.toEqual(expect.arrayContaining([expect.objectContaining({ serverItemId: 'server-1' })]));
    expect(runtime.getDisplayModel().inventory).not.toEqual(expect.arrayContaining([expect.objectContaining({ id: 'server-1' })]));
    expect(runtime.getDisplayModel().cash).toBe(cashBeforeSale + INITIAL_FACILITY_CATALOG.inventoryItemsById['efficient-server']!.resaleValue!);
  });

  it('keeps servers out of the facility purchase projection', () => {
    const runtime = createOfficeGameRuntime({ random: () => 0 });

    expect(runtime.getDisplayModel().purchasableItems.some((item) => item.kind === 'server')).toBe(false);
    expect(runtime.getDisplayModel().purchasableItems.some((item) => item.kind === 'server-rack')).toBe(true);
  });

  it('supports moving and directly selling placed equipment without recovery inventory', () => {
    const runtime = createOfficeGameRuntime({ random: () => 0 });

    runtime.dispatch({ type: 'facility/purchase-and-place-item', definitionId: 'research-seat', itemId: 'seat-1', facilityId: 'home', origin: { x: 3, y: 0 } });
    expect(runtime.dispatch({ type: 'facility/move-item', facilityId: 'home', itemId: 'seat-1', origin: { x: 2, y: 1 } })).toEqual({ accepted: true });
    expect(runtime.dispatch({ type: 'facility/sell-placed-item', itemId: 'seat-1' })).toEqual({ accepted: true });
    expect(runtime.getDisplayModel().inventory).not.toEqual(expect.arrayContaining([expect.objectContaining({ id: 'seat-1' })]));
  });

  it('projects and commits a placed item move into another contracted office', () => {
    const initial = createInitialGameState();
    const runtime = createOfficeGameRuntime({
      initialState: {
        ...initial,
        facilities: {
          ...initial.facilities,
          facilities: [
            ...initial.facilities.facilities,
            { id: 'office-1', definitionId: 'starter-office', placedItems: [] },
          ],
        },
      },
      random: () => 0,
    });
    expect(runtime.dispatch({ type: 'facility/purchase-and-place-item', definitionId: 'research-seat', itemId: 'seat-1', facilityId: 'home', origin: { x: 3, y: 0 } })).toEqual({ accepted: true });

    const office = runtime.getDisplayModel().facilities.find((facility) => facility.id === 'office-1')!;
    expect(office.validPlacementOriginsByItemIdAndOrientation['seat-1']?.o000).toContainEqual({ x: 0, y: 0 });
    expect(runtime.dispatch({ type: 'facility/move-item', facilityId: 'office-1', itemId: 'seat-1', origin: { x: 0, y: 0 } })).toEqual({ accepted: true });
    expect(runtime.getDisplayModel().facilities.find((facility) => facility.id === 'home')?.placedItems).not.toEqual(expect.arrayContaining([expect.objectContaining({ itemId: 'seat-1' })]));
    expect(runtime.getDisplayModel().facilities.find((facility) => facility.id === 'office-1')?.placedItems).toEqual(expect.arrayContaining([expect.objectContaining({ itemId: 'seat-1' })]));
  });

  it('allows a seated researcher to be explicitly unassigned through the UI boundary', () => {
    const runtime = createOfficeGameRuntime({ initialState: {
      ...createInitialGameState(),
      workforce: { ...createInitialGameState().workforce, researchers: [{ id: 'researcher-1', rank: 1, researchPower: 1, monthlySalary: 320, assignment: { seatItemId: 'seat-1' } }] },
      facilities: { facilities: [{ id: 'home', definitionId: 'home', placedItems: [{ itemId: 'seat-1', definitionId: 'research-seat', origin: { x: 0, y: 0 }, orientation: 'o000' }] }], inventory: [] },
    }, random: () => 0 });

    expect(runtime.dispatch({ type: 'workforce/unassign-seat', researcherId: 'researcher-1' })).toEqual({ accepted: true });
    expect(runtime.getDisplayModel().workforce.researchers[0]?.assignment).toBeNull();
  });

  it('atomically replaces an occupied seat through the UI command boundary', () => {
    const initial = createInitialGameState();
    const runtime = createOfficeGameRuntime({ initialState: {
      ...initial,
      workforce: {
        ...initial.workforce,
        researchers: [
          { id: 'seated', rank: 1, researchPower: 1, monthlySalary: 320, assignment: { seatItemId: 'seat-1' } },
          { id: 'replacement', rank: 2, researchPower: 3, monthlySalary: 640, assignment: null },
        ],
      },
      facilities: {
        facilities: [{ id: 'home', definitionId: 'home', placedItems: [{ itemId: 'seat-1', definitionId: 'research-seat', origin: { x: 0, y: 0 }, orientation: 'o000' }] }],
        inventory: [],
      },
    }, random: () => 0 });

    expect(runtime.dispatch({ type: 'workforce/assign-seat', researcherId: 'replacement', seatItemId: 'seat-1' })).toEqual({ accepted: true });
    expect(runtime.getDisplayModel().workforce.researchers).toEqual([
      expect.objectContaining({ id: 'seated', assignment: null }),
      expect.objectContaining({ id: 'replacement', assignment: { seatItemId: 'seat-1' } }),
    ]);
  });

  it('includes maturity-day interest when projecting a bankruptcy risk', () => {
    const initial = createInitialGameState();
    const smallLoan = INITIAL_LOAN_CATALOG.productsById.small;
    const borrowed = takeLoan(initial.economy, createCashState(50), INITIAL_LOAN_CATALOG, { productId: 'small', date: { year: 2026, month: 1, day: 3, weekday: 'saturday' } });
    const runtime = createOfficeGameRuntime({ initialState: { ...initial, cash: createCashState(2_050), economy: borrowed.state }, random: () => 0 });
    const requiredCash = smallLoan.principal * (1 + smallLoan.monthlyInterestRate);

    expect(runtime.getDisplayModel().loanMaturityRisks).toEqual(expect.arrayContaining([
      expect.objectContaining({ requiredCash, shortfall: requiredCash - 2_050 }),
    ]));
  });

  it('adds same-day upkeep to the aggregated loan maturity risk', () => {
    const initial = createInitialGameState();
    const activePrincipal = 2_000;
    const projectedInterest = activePrincipal * INITIAL_LOAN_CATALOG.productsById.small.monthlyInterestRate;
    const starterOfficeRent = INITIAL_FACILITY_CATALOG.facilitiesById['starter-office']!.monthlyRent;
    const requiredCash = activePrincipal + projectedInterest + starterOfficeRent;
    const runtime = createOfficeGameRuntime({ initialState: {
      ...initial,
      cash: createCashState(2_200),
      facilities: { ...initial.facilities, facilities: [...initial.facilities.facilities, { id: 'office-1', definitionId: 'starter-office', placedItems: [] }] },
      economy: { ...initial.economy, activeLoans: [{ productId: 'small', principal: activePrincipal, billingDay: 6, earliestRepaymentDate: { year: 2026, month: 2, day: 6, weekday: 'friday' }, nextInterestDate: { year: 2026, month: 2, day: 6, weekday: 'friday' }, maturityDate: { year: 2026, month: 2, day: 6, weekday: 'friday' } }] },
    }, random: () => 0 });

    expect(runtime.getDisplayModel().loanMaturityRisks).toEqual(expect.arrayContaining([
      expect.objectContaining({ requiredCash, shortfall: requiredCash - 2_200 }),
    ]));
  });

  it('only accepts and projects the add-cash cheat for a development runtime', () => {
    const productionRuntime = createOfficeGameRuntime({ random: () => 0 });
    const developmentRuntime = createOfficeGameRuntime({ random: () => 0, developmentCheatsEnabled: true });

    expect(productionRuntime.getDisplayModel().developmentCheatsEnabled).toBe(false);
    expect(productionRuntime.dispatch({ type: 'cheat/add-cash', amount: 1_000 })).toEqual({ accepted: false, reason: 'development-cheats-disabled' });
    expect(developmentRuntime.getDisplayModel().developmentCheatsEnabled).toBe(true);
    expect(developmentRuntime.dispatch({ type: 'cheat/add-cash', amount: 1_000 })).toEqual({ accepted: true });
    expect(developmentRuntime.getDisplayModel().cash).toBe(2_500);
  });

  it.each([10, 20, 30] as const)(
    'only accepts the %d-times speed cheat for a development runtime',
    (speed) => {
      const productionRuntime = createOfficeGameRuntime({ random: () => 0 });
      const developmentRuntime = createOfficeGameRuntime({
        random: () => 0,
        developmentCheatsEnabled: true,
      });

      expect(productionRuntime.dispatch({ type: 'cheat/set-speed', speed }))
        .toEqual({ accepted: false, reason: 'development-cheats-disabled' });
      expect(developmentRuntime.dispatch({ type: 'cheat/set-speed', speed }))
        .toEqual({ accepted: true });
      expect(developmentRuntime.getDisplayModel().speed).toBe(speed);
    },
  );

  it('instantly completes the active research with its rewards only in a development runtime', () => {
    const productionRuntime = createOfficeGameRuntime({ random: () => 0 });
    const developmentRuntime = createOfficeGameRuntime({ random: () => 0, developmentCheatsEnabled: true });

    expect(productionRuntime.dispatch({ type: 'cheat/complete-active-research' })).toEqual({ accepted: false, reason: 'development-cheats-disabled' });
    expect(developmentRuntime.dispatch({ type: 'cheat/complete-active-research' })).toEqual({ accepted: false, reason: 'no-active-research' });
    expect(developmentRuntime.dispatch({ type: 'research/start', researchId: 'tutorial-basic' })).toEqual({ accepted: false, reason: 'confirmation-required' });
    expect(developmentRuntime.confirmPending()).toEqual({ accepted: true });

    expect(developmentRuntime.dispatch({ type: 'cheat/complete-active-research' })).toEqual({ accepted: true });
    expect(developmentRuntime.getDisplayModel().research.progress).toBeNull();
    expect(developmentRuntime.getDisplayModel().research.tree.find((research) => research.id === 'tutorial-basic')).toMatchObject({
      status: 'completed',
    });
    expect(developmentRuntime.getDisplayModel().model.availableBlocks).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: 'starter-input' }),
    ]));
  });

  it('unlocks every research except singularity only in a development runtime', () => {
    const productionRuntime = createOfficeGameRuntime({ random: () => 0 });
    const developmentRuntime = createOfficeGameRuntime({ random: () => 0, developmentCheatsEnabled: true });

    expect(productionRuntime.dispatch({ type: 'cheat/unlock-all-research' }))
      .toEqual({ accepted: false, reason: 'development-cheats-disabled' });
    expect(developmentRuntime.dispatch({ type: 'cheat/unlock-all-research' })).toEqual({ accepted: true });

    const view = developmentRuntime.getDisplayModel();
    expect(view.status).toBe('active');
    expect(view.research.progress).toBeNull();
    expect(view.research.tree
      .filter((research) => research.id !== 'singularity')
      .every((research) => research.status === 'completed'))
      .toBe(true);
    expect(view.research.tree.find((research) => research.id === 'singularity'))
      .toMatchObject({ status: 'available' });
    expect(view.model.availableBlocks).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: 'starter-input' }),
    ]));
  });

  it('activates the ending sequence by completing singularity only in a development runtime', () => {
    const initial = createInitialGameState();
    const productionRuntime = createOfficeGameRuntime({ initialState: initial, random: () => 0 });
    const developmentRuntime = createOfficeGameRuntime({
      initialState: { ...initial, time: { ...initial.time, speed: 3 } },
      random: () => 0,
      developmentCheatsEnabled: true,
    });

    expect(productionRuntime.dispatch({ type: 'cheat/activate-ending' })).toEqual({ accepted: false, reason: 'development-cheats-disabled' });
    expect(developmentRuntime.dispatch({ type: 'cheat/activate-ending' })).toEqual({ accepted: true });
    expect(developmentRuntime.getDisplayModel()).toMatchObject({
      status: 'ending',
      speed: 0,
      ending: {
        reason: 'singularity',
        research: { researchId: 'singularity', researchLabel: '특이점' },
      },
      research: { progress: null },
    });
    expect(developmentRuntime.getDisplayModel().research.tree.find((research) => research.id === 'singularity')).toMatchObject({
      status: 'completed',
      rewardLabels: INITIAL_RESEARCH_CATALOG.definitionsById.singularity!.rewards.length === 0 ? [] : expect.any(Array),
    });
  });

  it('starts the ending when the instantly completed active research is singularity', () => {
    const initial = createInitialGameState();
    const singularity = INITIAL_RESEARCH_CATALOG.definitionsById.singularity!;
    const runtime = createOfficeGameRuntime({
      initialState: {
        ...initial,
        research: {
          ...initial.research,
          completedResearchIds: [...singularity.prerequisiteIds],
          activeResearch: { researchId: singularity.id, progress: singularity.requiredResearchPoints - 1 },
        },
        time: { ...initial.time, speed: 2 },
      },
      random: () => 0,
      developmentCheatsEnabled: true,
    });

    expect(runtime.dispatch({ type: 'cheat/complete-active-research' })).toEqual({ accepted: true });
    expect(runtime.getDisplayModel()).toMatchObject({ status: 'ending', speed: 0, research: { progress: null } });
  });

  it('projects the canonical 2 by 2 research-seat footprint and its placement boundaries', () => {
    const runtime = createOfficeGameRuntime({ random: () => 0 });

    const homeBeforePlacement = runtime.getDisplayModel().facilities.find((facility) => facility.id === 'home')!;
    expect(runtime.getDisplayModel().purchasableItems).toContainEqual(expect.objectContaining({
      definitionId: 'research-seat',
      visualKey: 'research-seat',
      footprint: { width: 2, height: 2 },
    }));
    expect(homeBeforePlacement.validPlacementOriginsByDefinitionIdAndOrientation['research-seat']?.o000).toHaveLength(15);
    expect(homeBeforePlacement.validPlacementOriginsByDefinitionIdAndOrientation['research-seat']?.o000).toContainEqual({ x: 4, y: 3 });
    expect(homeBeforePlacement.validPlacementOriginsByDefinitionIdAndOrientation['research-seat']?.o000).not.toContainEqual({ x: 4, y: 4 });
    expect(homeBeforePlacement.validPlacementOriginsByDefinitionIdAndOrientation['research-seat']?.o090).toEqual(
      homeBeforePlacement.validPlacementOriginsByDefinitionIdAndOrientation['research-seat']?.o000,
    );
    const cashBefore = runtime.getDisplayModel().cash;
    expect(runtime.dispatch({ type: 'facility/purchase-and-place-item', definitionId: 'research-seat', itemId: 'seat-preview', facilityId: 'home', origin: { x: 4, y: 4 } })).toEqual({ accepted: false, reason: 'invalid-placement' });
    expect(runtime.getDisplayModel().cash).toBe(cashBefore);

    expect(runtime.dispatch({ type: 'facility/purchase-and-place-item', definitionId: 'research-seat', itemId: 'seat-preview', facilityId: 'home', origin: { x: 4, y: 3 }, orientation: 'o090' })).toEqual({ accepted: true });
    const homeAfterPlacement = runtime.getDisplayModel().facilities.find((facility) => facility.id === 'home')!;
    expect(homeAfterPlacement.placedItems).toContainEqual(expect.objectContaining({
      itemId: 'seat-preview',
      footprint: { width: 2, height: 2 },
      origin: { x: 4, y: 3 },
      orientation: 'o090',
    }));
    expect(homeAfterPlacement.validPlacementOriginsByItemId['seat-preview']).toContainEqual({ x: 4, y: 3 });
  });

  it('keeps a confirmation-required research action unchanged until the UI confirms it', () => {
    const runtime = createOfficeGameRuntime({ random: () => 0 });

    expect(runtime.dispatch({ type: 'research/start', researchId: 'tutorial-basic' })).toEqual({ accepted: false, reason: 'confirmation-required' });
    expect(runtime.getDisplayModel().pendingConfirmation).toMatchObject({ type: 'research/start' });
    expect(runtime.getDisplayModel().confirmationDetails).toEqual(expect.arrayContaining([
      '연구 비용 100 C',
      '연구 요구량 24 RP',
      '완료 시간 예상 24시간',
      expect.stringContaining('기초 토큰 표현 해금 (품질 +1 · 문맥 +1)'),
    ]));
    expect(runtime.getDisplayModel().confirmationDetails.join(' ')).not.toContain('model-block/');
    expect(runtime.dispatch({ type: 'simulation/advance-real-time', elapsedRealMilliseconds: 250 })).toEqual({ accepted: true });
    expect(runtime.getDisplayModel().pendingConfirmation).toMatchObject({ type: 'research/start', researchId: 'tutorial-basic' });
    runtime.cancelPending();
    expect(runtime.getDisplayModel().research.progress).toBeNull();
    expect(runtime.dispatch({ type: 'research/start', researchId: 'tutorial-basic' })).toEqual({ accepted: false, reason: 'confirmation-required' });
    expect(runtime.confirmPending()).toEqual({ accepted: true });
    expect(runtime.getDisplayModel().pendingConfirmation).toBeNull();
    expect(runtime.getDisplayModel().research.progress).toMatchObject({ researchId: 'tutorial-basic', progress: 0 });
    expect(runtime.getDisplayModel().cash).toBe(1_400);
  });

  it('notifies scene subscribers only when a simulation pulse changes the visible game hour', () => {
    const runtime = createOfficeGameRuntime({ random: () => 0 });
    let notifications = 0;
    runtime.subscribe(() => { notifications += 1; });

    runtime.dispatch({ type: 'time/set-speed', speed: 1 });
    notifications = 0;
    for (let pulse = 0; pulse < 4; pulse += 1) {
      expect(runtime.dispatch({ type: 'simulation/advance-real-time', elapsedRealMilliseconds: 250 })).toEqual({ accepted: true });
    }
    expect(notifications).toBe(0);

    expect(runtime.dispatch({ type: 'simulation/advance-real-time', elapsedRealMilliseconds: 250 })).toEqual({ accepted: true });
    expect(notifications).toBe(1);
    expect(runtime.getDisplayModel().dateTime.hour).toBe(1);
  });

  it('projects and purchases a server rack in its rotated o090 footprint', () => {
    const runtime = createOfficeGameRuntime({ random: () => 0 });
    const homeBeforePlacement = runtime.getDisplayModel().facilities.find((facility) => facility.id === 'home')!;
    const rotatedOrigin = homeBeforePlacement.validPlacementOriginsByDefinitionIdAndOrientation['basic-rack']?.o090[0];

    expect(rotatedOrigin).toBeDefined();
    expect(homeBeforePlacement.validPlacementOriginsByDefinitionIdAndOrientation['basic-rack']?.o090.length).toBeGreaterThan(0);
    expect(runtime.dispatch({
      type: 'facility/purchase-and-place-item',
      definitionId: 'basic-rack',
      itemId: 'rotated-rack',
      facilityId: 'home',
      origin: rotatedOrigin!,
      orientation: 'o090',
    })).toEqual({ accepted: true });
    expect(runtime.getDisplayModel().facilities.find((facility) => facility.id === 'home')?.placedItems).toContainEqual(expect.objectContaining({
      itemId: 'rotated-rack',
      footprint: { width: 1, height: 2 },
      orientation: 'o090',
    }));
  });

  it('reuses the expensive facility projection until facility management state changes', () => {
    const runtime = createOfficeGameRuntime({ random: () => 0, developmentCheatsEnabled: true });
    const initialProjection = runtime.getDisplayModel().facilities;

    expect(runtime.dispatch({ type: 'cheat/add-cash', amount: 1_000 })).toEqual({ accepted: true });
    expect(runtime.getDisplayModel().facilities).toBe(initialProjection);
    expect(runtime.dispatch({ type: 'simulation/advance-real-time', elapsedRealMilliseconds: 250 })).toEqual({ accepted: true });
    expect(runtime.getDisplayModel().facilities).toBe(initialProjection);

    expect(runtime.dispatch({ type: 'facility/purchase-and-place-item', definitionId: 'research-seat', itemId: 'seat-cache-test', facilityId: 'home', origin: { x: 3, y: 0 } })).toEqual({ accepted: true });
    expect(runtime.getDisplayModel().facilities).not.toBe(initialProjection);
  });

  it('keeps a facility release unchanged until the UI confirms its warning', () => {
    const runtime = createOfficeGameRuntime({ initialState: { ...createInitialGameState(), cash: createCashState(5_000) }, random: () => 0 });

    expect(runtime.dispatch({ type: 'facility/contract', facilityDefinitionId: 'starter-office', facilityId: 'office-1' })).toEqual({ accepted: true });
    expect(runtime.dispatch({ type: 'facility/release', facilityId: 'office-1' })).toEqual({ accepted: false, reason: 'confirmation-required' });
    runtime.cancelPending();
    expect(runtime.getDisplayModel().facilities).toEqual(expect.arrayContaining([expect.objectContaining({ id: 'office-1' })]));
    expect(runtime.dispatch({ type: 'facility/release', facilityId: 'office-1' })).toEqual({ accepted: false, reason: 'confirmation-required' });
    expect(runtime.confirmPending()).toEqual({ accepted: true });
    expect(runtime.getDisplayModel().facilities).not.toEqual(expect.arrayContaining([expect.objectContaining({ id: 'office-1' })]));
  });

  it('projects facility definition identity through contract and confirmed release', () => {
    const runtime = createOfficeGameRuntime({ initialState: { ...createInitialGameState(), cash: createCashState(5_000) }, random: () => 0 });

    expect(runtime.getDisplayModel().facilities).toEqual(expect.arrayContaining([expect.objectContaining({ id: 'home', definitionId: 'home' })]));
    expect(runtime.dispatch({ type: 'facility/contract', facilityDefinitionId: 'starter-office', facilityId: 'office-owned' })).toEqual({ accepted: true });
    expect(runtime.getDisplayModel().facilities).toEqual(expect.arrayContaining([expect.objectContaining({ id: 'office-owned', definitionId: 'starter-office' })]));
    expect(runtime.dispatch({ type: 'facility/release', facilityId: 'office-owned' })).toEqual({ accepted: false, reason: 'confirmation-required' });
    expect(runtime.confirmPending()).toEqual({ accepted: true });
    expect(runtime.getDisplayModel().facilities).not.toEqual(expect.arrayContaining([expect.objectContaining({ definitionId: 'starter-office' })]));
  });

  it('keeps the model graph intact when the UI cancels an active campaign', () => {
    const runtime = createOfficeGameRuntime({ random: () => 0 });

    expect(runtime.dispatch({ type: 'campaign/start', campaignId: 'local-launch' })).toEqual({ accepted: true });
    expect(runtime.dispatch({ type: 'campaign/cancel' })).toEqual({ accepted: true });
    expect(runtime.getDisplayModel().campaign.active).toBeNull();
    expect(runtime.getDisplayModel().model.editing.slots).toHaveLength(3);
  });

  it('requires UI confirmation before dismissing a researcher', () => {
    const runtime = createOfficeGameRuntime({ initialState: {
      ...createInitialGameState(),
      workforce: {
        ...createInitialGameState().workforce,
        researchers: [{ id: 'researcher-1', rank: 1, researchPower: 1, monthlySalary: 320, assignment: null }],
      },
    }, random: () => 0 });

    expect(runtime.dispatch({ type: 'workforce/dismiss', researcherId: 'researcher-1' })).toEqual({ accepted: false, reason: 'confirmation-required' });
    expect(runtime.getDisplayModel().workforce.researchers).toHaveLength(1);
    expect(runtime.confirmPending()).toEqual({ accepted: true });
    expect(runtime.getDisplayModel().workforce.researchers).toHaveLength(0);
  });

  it('finishes the ending exactly once and blocks every company command before and after completion', () => {
    const initial = { ...createInitialGameState(), status: 'ending' as const, endReason: 'singularity' as const };
    const runtime = createOfficeGameRuntime({ initialState: initial, random: () => 0 });

    expect(runtime.dispatch({ type: 'facility/purchase-item', definitionId: 'research-seat', itemId: 'blocked' }))
      .toEqual({ accepted: false, reason: 'game-over' });
    expect(runtime.dispatch({ type: 'ending/complete' })).toEqual({ accepted: true });
    expect(runtime.getDisplayModel()).toMatchObject({ status: 'completed' });
    expect(runtime.dispatch({ type: 'ending/complete' })).toEqual({ accepted: false, reason: 'game-over' });
    expect(runtime.dispatch({ type: 'simulation/advance-real-time', elapsedRealMilliseconds: 30_000 }))
      .toEqual({ accepted: false, reason: 'game-over' });
  });

  it('persists the exact serializable ending state before presentation without exposing it to the scene', async () => {
    const ending = {
      ...createInitialGameState(),
      status: 'ending' as const,
      endReason: 'singularity' as const,
      cash: createCashState(4_321),
    };
    const savedStates: typeof ending[] = [];
    const runtime = createOfficeGameRuntime({
      initialState: ending,
      random: () => 0,
      endStatePersistence: { save: async (state) => { savedStates.push(state as typeof ending); } },
    });

    expect(runtime).not.toHaveProperty('getState');
    await runtime.persistEndState();

    expect(savedStates).toEqual([ending]);
  });

  it('dispatches the named completion command and resolves only after the completed state is durable', async () => {
    const ending = { ...createInitialGameState(), status: 'ending' as const, endReason: 'singularity' as const };
    let releaseSave!: () => void;
    const saveGate = new Promise<void>((resolve) => { releaseSave = resolve; });
    const savedStatuses: string[] = [];
    const runtime = createOfficeGameRuntime({
      initialState: ending,
      random: () => 0,
      endStatePersistence: {
        save: async (state) => {
          savedStatuses.push(state.status);
          await saveGate;
        },
      },
    });

    let settled = false;
    const completion = runtime.completeEndingAndPersist().then((result) => {
      settled = true;
      return result;
    });
    await Promise.resolve();

    expect(runtime.getDisplayModel().status).toBe('completed');
    expect(savedStatuses).toEqual(['completed']);
    expect(settled).toBe(false);

    releaseSave();
    await expect(completion).resolves.toEqual({ accepted: true });
    expect(settled).toBe(true);
  });

  it('surfaces end-state persistence failures instead of reporting a durable completion', async () => {
    const ending = { ...createInitialGameState(), status: 'ending' as const, endReason: 'singularity' as const };
    const runtime = createOfficeGameRuntime({
      initialState: ending,
      random: () => 0,
      endStatePersistence: { save: async () => { throw new Error('storage unavailable'); } },
    });

    await expect(runtime.persistEndState()).rejects.toThrow('storage unavailable');
    await expect(runtime.completeEndingAndPersist()).rejects.toThrow('storage unavailable');
  });
});
