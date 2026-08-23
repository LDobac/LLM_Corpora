import { describe, expect, it } from 'vitest';
import { createCashState } from '../domain/Cash';
import { advanceResearch, createResearchState, startResearch } from '../domain/Research';
import { createModelGraphState, getModelGraphDisplay } from '../domain/ModelGraph';
import { createWorkforceState } from '../domain/Workforce';
import { parseCharacterAppearancePoolPackage } from '../assets/CharacterAppearancePoolPackage';
import characterAppearanceManifestRaw from '../../../public/assets/runtime/character/appearance-pool/r01/character-appearance-pool-r01.manifest.json?raw';
import {
  INITIAL_COMPANY_CONTRACT_CATALOG,
  INITIAL_COST_CATALOG,
  INITIAL_DEMAND_EVENT_CATALOG,
  INITIAL_FACILITY_CATALOG,
  INITIAL_LOAN_CATALOG,
  INITIAL_MODEL_BLOCK_CATALOG,
  INITIAL_MODEL_OPERATIONS_CATALOG,
  INITIAL_PROMOTION_CAMPAIGN_CATALOG,
  INITIAL_RESEARCH_CATALOG,
  INITIAL_RESEARCH_STANDARD_POWER_BY_DEPTH,
  INITIAL_SERVER_CATALOG,
  INITIAL_GAME_SETUP,
  INITIAL_TUTORIAL_DEFINITION,
  INITIAL_WORKFORCE_CATALOG,
} from './InitialGameContent';

const date = { year: 2026, month: 1, day: 3, weekday: 'saturday' } as const;

describe('initial game content', () => {
  it('stores four direct model stats and keeps operating coefficients independently tunable', () => {
    expect(Object.values(INITIAL_MODEL_BLOCK_CATALOG.blocksById).every((block) => (
      Object.keys(block.stats).sort().join(',') === 'contextWindow,generationSpeed,hallucinationRate,quality'
      && Object.values(block.enhancementStatsById ?? {}).every((stats) => !('serverLoad' in stats))
    ))).toBe(true);
    expect(INITIAL_MODEL_OPERATIONS_CATALOG).toMatchObject({
      baseRequestSalePrice: 2,
      qualityRequestSalePricePerPoint: 0.5,
      baseServerBurden: 0.6,
      minimumServerBurden: 0.25,
      baseGenerationSpeedCapacityMultiplier: 0.9,
      generationSpeedCapacityMultiplierPerPoint: 0.1,
    });
  });

  it('starts the first-game tutorial after a 2.5-second observation delay', () => {
    expect(INITIAL_TUTORIAL_DEFINITION.startDelayMilliseconds).toBe(2_500);
  });

  it('keeps hidden daily demand bands and immediate public-event effects in tunable content', () => {
    expect(INITIAL_DEMAND_EVENT_CATALOG).toMatchObject({
      initialPublicEventDelayGameHours: 72,
      publicEventCooldownGameHours: 120,
      historyLimit: 120,
      dailyDemandBands: [
        { id: 'dawn', startHourInclusive: 0, endHourExclusive: 6, demandMultiplier: 0.6 },
        { id: 'work-hours', startHourInclusive: 9, endHourExclusive: 18, demandMultiplier: 1.35 },
      ],
    });
    expect(INITIAL_DEMAND_EVENT_CATALOG.publicEvents.map((event) => event.id)).toEqual([
      'viral-work-trend',
      'digital-detox-wave',
    ]);
    expect(INITIAL_DEMAND_EVENT_CATALOG.publicEvents.map((event) => event.demandMultiplier)).toEqual([2, 0.5]);
    expect(INITIAL_DEMAND_EVENT_CATALOG.publicEvents.every((event) => (
      event.label.trim() !== ''
      && event.durationGameHours > 0
      && event.socialPost.handle.startsWith('@')
      && event.socialPost.body.trim() !== ''
      && event.socialPost.appearanceProfileId.startsWith('researcher-')
    ))).toBe(true);
  });

  it('keeps six facilities, four racks, and nine servers connected through data definitions', () => {
    const facilities = Object.values(INITIAL_FACILITY_CATALOG.facilitiesById);
    const inventory = Object.values(INITIAL_FACILITY_CATALOG.inventoryItemsById);
    const rackItems = inventory.filter((item) => item.kind === 'server-rack');
    const serverItems = inventory.filter((item) => item.kind === 'server');
    const racks = Object.values(INITIAL_SERVER_CATALOG.racksByDefinitionId);
    const servers = Object.values(INITIAL_SERVER_CATALOG.serversByDefinitionId);

    expect(facilities).toHaveLength(6);
    expect(facilities.find((facility) => facility.id === 'home')).toMatchObject({ monthlyRent: 0 });
    expect(facilities.find((facility) => facility.id === 'home')).not.toHaveProperty('contractCostContentId');
    expect(facilities.filter((facility) => facility.contractCostContentId !== undefined)).toHaveLength(5);
    expect(facilities.every((facility) => facility.floorTiles.length > 0
      && typeof facility.label === 'string'
      && facility.label.trim() !== '')).toBe(true);
    expect(facilities.every((facility) => facility.backgroundGradient !== undefined)).toBe(true);
    expect(facilities.map((facility) => [facility.id, facility.selectorIcon])).toEqual([
      ['home', 'home-office'],
      ['starter-office', 'city-office'],
      ['expansion-office', 'expanding-office'],
      ['data-center', 'data-center'],
      ['ocean-facility', 'ocean-research'],
      ['space-facility', 'space-compute'],
    ]);
    expect(new Set(facilities.map((facility) => JSON.stringify(facility.backgroundGradient))).size).toBe(facilities.length);
    expect(INITIAL_FACILITY_CATALOG.facilitiesById.home?.backgroundGradient).toEqual({
      topLeft: 0x244b55,
      topRight: 0x3f6f4c,
      bottomLeft: 0x6d4732,
      bottomRight: 0x9a6137,
    });

    expect(rackItems).toHaveLength(4);
    expect(racks).toHaveLength(4);
    expect(racks.every((rack) => rack.totalU > 0 && rackItems.some((item) => item.id === rack.definitionId))).toBe(true);

    expect(serverItems).toHaveLength(9);
    expect(servers).toHaveLength(9);
    expect(servers.every((server) => server.requiredU > 0
      && server.capacityPerDay > 0
      && server.monthlyElectricity > 0
      && serverItems.some((item) => item.id === server.definitionId))).toBe(true);
  });

  it('keeps seven campaigns with a shared seven-day duration and tunable weekly costs and bonuses', () => {
    const campaigns = INITIAL_PROMOTION_CAMPAIGN_CATALOG.campaigns;

    expect(campaigns).toHaveLength(7);
    expect(new Set(campaigns.map((campaign) => campaign.id)).size).toBe(7);
    expect(campaigns.map((campaign) => campaign.id)).toEqual(expect.arrayContaining([
      'local-launch',
      'singularity-preview',
    ]));
    expect(campaigns.every((campaign) => campaign.label.trim() !== ''
      && campaign.durationGameHours === 168
      && campaign.promotionBonus > 0
      && INITIAL_PROMOTION_CAMPAIGN_CATALOG.costs.amountsByContentId[campaign.costContentId] !== undefined)).toBe(true);
  });

  it('keeps eighteen contracts split evenly between server and research reservations', () => {
    const contracts = INITIAL_COMPANY_CONTRACT_CATALOG.contracts;

    expect(INITIAL_COMPANY_CONTRACT_CATALOG).toMatchObject({ candidateCount: 3, refreshIntervalGameHours: 168 });
    expect(contracts).toHaveLength(18);
    expect(new Set(contracts.map((contract) => contract.id)).size).toBe(18);
    expect(contracts.filter((contract) => contract.resource.kind === 'server-capacity')).toHaveLength(9);
    expect(contracts.filter((contract) => contract.resource.kind === 'research-power')).toHaveLength(9);
    expect(contracts.every((contract) => contract.label.trim() !== ''
      && contract.durationGameHours > 0
      && contract.resource.amount > 0
      && contract.successCashReward > 0
      && contract.successTrustBonus > 0
      && contract.failureTrustPenalty > 0)).toBe(true);
  });

  it('keeps three independently tunable loan tiers with valid repayment windows', () => {
    const products = INITIAL_LOAN_CATALOG.products;

    expect(products.map((product) => product.id)).toEqual(['small', 'medium', 'large']);
    expect(products.every((product) => product.label.trim() !== ''
      && product.principal > 0
      && product.monthlyInterestRate > 0
      && product.termMonths > 0
      && product.minimumRepaymentMonths > 0
      && product.minimumRepaymentMonths <= product.termMonths)).toBe(true);
  });

  it('keeps all five researcher grades and their costs as workforce data', () => {
    const ranks = Object.values(INITIAL_WORKFORCE_CATALOG.ranksByRank);

    expect(INITIAL_WORKFORCE_CATALOG.candidateCount).toBe(5);
    expect(ranks.map((definition) => definition.rank)).toEqual([1, 2, 3, 4, 5]);
    expect(ranks.every((definition) => definition.researchPower > 0
      && definition.monthlySalary.min > 0
      && definition.monthlySalary.max >= definition.monthlySalary.min
      && INITIAL_WORKFORCE_CATALOG.costs.amountsByContentId[definition.hiringCostContentId] !== undefined)).toBe(true);
    expect(createWorkforceState(INITIAL_WORKFORCE_CATALOG, () => 0.999999).recruitment.candidates
      .map((candidate) => candidate.rank)).toEqual([5, 5, 5, 5, 5]);
    expect(createWorkforceState(INITIAL_WORKFORCE_CATALOG, () => 0.999999, [INITIAL_TUTORIAL_DEFINITION.researcherRank]).recruitment.candidates
      .map((candidate) => candidate.rank)).toEqual([1, 5, 5, 5, 5]);
  });

  it('keeps the approved research seat identity and a rotation-invariant 2 by 2 logical footprint', () => {
    const seat = INITIAL_FACILITY_CATALOG.inventoryItemsById['research-seat'];

    expect(seat).toMatchObject({
      id: 'research-seat',
      label: '연구 좌석',
      kind: 'furniture',
      visualKey: 'research-seat',
      render: { color: 0x527b9a, height: 14 },
      purchaseCostContentId: 'furniture/research-seat',
      resaleValue: 150,
      footprint: { width: 2, height: 2 },
      workforceEffect: { type: 'research-seat' },
    });
    expect({ width: seat?.footprint?.height, height: seat?.footprint?.width }).toEqual(seat?.footprint);
  });

  it('keeps researcher names and appearance profiles aligned to the same declared gender', () => {
    const appearancePackage = parseCharacterAppearancePoolPackage(JSON.parse(characterAppearanceManifestRaw));
    const runtimeProfilesById = new Map(appearancePackage.profiles.map((profile) => [profile.id, profile]));

    expect(INITIAL_WORKFORCE_CATALOG.researcherIdentities.filter((identity) => identity.gender === 'female')).toHaveLength(3);
    expect(INITIAL_WORKFORCE_CATALOG.researcherIdentities.filter((identity) => identity.gender === 'male')).toHaveLength(7);
    expect(INITIAL_WORKFORCE_CATALOG.researcherAppearanceProfiles).toHaveLength(10);
    expect(INITIAL_WORKFORCE_CATALOG.researcherAppearanceProfiles.every((profile) =>
      runtimeProfilesById.get(profile.id)?.gender === profile.gender
    )).toBe(true);
  });

  it('defines the home personal PC desk and fixed starter fixtures without granting a server', () => {
    expect(INITIAL_FACILITY_CATALOG.inventoryItemsById['personal-pc-desk']).toMatchObject({
      id: 'personal-pc-desk',
      label: '개인 PC 책상',
      kind: 'furniture',
      visualKey: 'personal-pc-desk',
      footprint: { width: 2, height: 2 },
      fixtureRole: 'founder-workstation',
    });
    expect(INITIAL_FACILITY_CATALOG.inventoryItemsById['personal-pc-desk']?.purchaseCostContentId).toBeUndefined();
    expect(INITIAL_GAME_SETUP.startingPlacedItems).toEqual([
      {
        itemId: 'home-personal-pc-desk',
        definitionId: 'personal-pc-desk',
        facilityId: 'home',
        origin: { x: 0, y: 0 },
        orientation: 'o000',
        placementPolicy: 'fixed',
      },
      {
        itemId: 'home-compact-rack',
        definitionId: 'compact-rack',
        facilityId: 'home',
        origin: { x: 0, y: 2 },
        orientation: 'o000',
        placementPolicy: 'fixed',
      },
    ]);
    const [desk, rack] = INITIAL_GAME_SETUP.startingPlacedItems;
    expect(desk?.origin.x).toBe(0);
    expect(rack?.origin.y).toBe((desk?.origin.y ?? 0) + 2);
    expect((rack?.origin.x ?? 0) - (rack?.origin.y ?? 0)).toBeLessThan(
      (desk?.origin.x ?? 0) - (desk?.origin.y ?? 0),
    );
  });

  it('keeps eighteen editable blocks as twelve main choices and six unified sub blocks', () => {
    const blocks = Object.values(INITIAL_MODEL_BLOCK_CATALOG.blocksById);
    const mainBlocks = blocks.filter((block) => block.kind === 'main');
    const auxiliaryBlocks = blocks.filter((block) => block.kind === 'auxiliary');
    const socketBlocks = blocks.filter((block) => block.kind === 'socket-enhancement');

    expect(blocks).toHaveLength(18);
    expect(new Set(blocks.map((block) => block.id)).size).toBe(18);
    expect(new Set(blocks.map((block) => block.kind))).toEqual(new Set(['main', 'auxiliary', 'socket-enhancement']));
    expect(INITIAL_MODEL_BLOCK_CATALOG.mainSlotIds).toEqual(['input-representation', 'core-architecture', 'output-generation']);
    expect(mainBlocks).toHaveLength(12);
    expect(auxiliaryBlocks).toHaveLength(2);
    expect(socketBlocks).toHaveLength(4);
    expect(INITIAL_MODEL_BLOCK_CATALOG.blocksById['compact-embedding']).toMatchObject({
      kind: 'main',
      compatibleSlotIds: ['input-representation'],
    });
    expect([
      'kv-cache',
      'int8-quantization',
      'retrieval-grounding',
      'constitutional-guardrails',
      'context-extension',
      'multimodal-adapter',
    ].every((id) => INITIAL_MODEL_BLOCK_CATALOG.blocksById[id]?.kind !== 'main')).toBe(true);
    expect(mainBlocks.every((block) => block.sockets?.length === 2)).toBe(true);
    expect(blocks.every((block) => block.label.trim() !== ''
      && block.contentId.trim() !== ''
      && block.visualKey.trim() !== ''
      && 'roleDescription' in block
      && typeof block.roleDescription === 'string'
      && block.roleDescription.trim() !== ''
      && 'technicalDescription' in block
      && typeof block.technicalDescription === 'string'
      && block.technicalDescription.trim() !== ''
      && Object.values(block.stats).every(Number.isFinite))).toBe(true);
  });

  it('keeps sixty-three labeled research nodes with data-defined tree metadata', () => {
    const definitions = Object.values(INITIAL_RESEARCH_CATALOG.definitionsById);

    expect(definitions).toHaveLength(63);
    expect(new Set(definitions.map((definition) => definition.id)).size).toBe(63);
    expect(definitions.every((definition) => typeof definition.label === 'string'
      && definition.label.trim() !== ''
      && typeof definition.phase === 'string'
      && definition.phase.trim() !== ''
      && typeof definition.branch === 'string'
      && definition.branch.trim() !== '')).toBe(true);
    expect(INITIAL_RESEARCH_CATALOG.definitionsById.singularity).toMatchObject({
      id: 'singularity',
      phase: 'singularity',
      branch: 'singularity',
      description: '축적된 연구가 하나로 수렴하며, 인간의 예측과 통제를 넘어서는 새로운 지능의 경계에 다가갑니다.',
      hideRewardsInUi: true,
    });
    expect(INITIAL_RESEARCH_CATALOG.definitionsById.singularity?.description).not.toContain('승리');
    expect(definitions.filter((definition) => definition.hideRewardsInUi).map((definition) => definition.id)).toEqual(['singularity']);
  });

  it('organizes the research graph into fifteen levels with thirty-three required and thirty side studies', () => {
    const definitions = Object.values(INITIAL_RESEARCH_CATALOG.definitionsById);
    const byId = INITIAL_RESEARCH_CATALOG.definitionsById;
    const depths = new Map<string, number>();
    const getDepth = (id: string): number => {
      const cached = depths.get(id);
      if (cached !== undefined) return cached;
      const prerequisites = byId[id]?.prerequisiteIds ?? [];
      const depth = prerequisites.length === 0 ? 0 : Math.max(...prerequisites.map(getDepth)) + 1;
      depths.set(id, depth);
      return depth;
    };
    definitions.forEach((definition) => getDepth(definition.id));
    const levelCounts = Array.from({ length: Math.max(...depths.values()) + 1 }, (_, depth) => (
      definitions.filter((definition) => depths.get(definition.id) === depth).length
    ));

    expect(levelCounts).toEqual([1, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 1]);
    expect(Math.max(...levelCounts)).toBe(5);
    expect(definitions.filter((definition) => definition.prerequisiteIds.length === 0).map((definition) => definition.id)).toEqual(['tutorial-basic']);
    expect(depths.get('singularity')).toBe(levelCounts.length - 1);
    const requiredForSingularity = new Set<string>();
    const includePrerequisites = (id: string): void => {
      if (requiredForSingularity.has(id)) return;
      requiredForSingularity.add(id);
      byId[id]?.prerequisiteIds.forEach(includePrerequisites);
    };
    includePrerequisites('singularity');
    expect(requiredForSingularity.size).toBe(33);
    expect(definitions.filter((definition) => !requiredForSingularity.has(definition.id)).map((definition) => definition.id).sort()).toEqual([
      'attention-sharding',
      'burst-capacity-planning',
      'candidate-reranking',
      'compact-token-packing',
      'compute-scaling-policy',
      'curated-data-deduplication',
      'deliberation-budgeting',
      'edge-capacity-reserve',
      'hardware-virtualization',
      'kernel-fusion',
      'modality-alignment',
      'open-research-network',
      'paged-kv-memory',
      'policy-critique-loop',
      'positional-interpolation',
      'preference-regularization',
      'quantization-calibration',
      'research-automation',
      'retrieval-reranking',
      'sliding-window-attention',
      'speculative-draft-policy',
      'starter-core-mastery',
      'starter-core-optimization',
      'starter-core-refinement',
      'starter-input-mastery',
      'starter-input-optimization',
      'starter-input-refinement',
      'starter-output-mastery',
      'starter-output-optimization',
      'starter-output-refinement',
    ]);
    expect(byId['production-mastery']).toMatchObject({ branch: 'efficiency', prerequisiteIds: ['efficient-infrastructure'] });
    expect(byId['alignment-mastery']).toMatchObject({ branch: 'trust', prerequisiteIds: ['trust-research-network'] });
    expect(byId['intelligence-mastery']).toMatchObject({ branch: 'scale', prerequisiteIds: ['frontier-infrastructure'] });
    expect(byId.singularity?.prerequisiteIds).toEqual(['production-mastery', 'alignment-mastery', 'intelligence-mastery']);
  });

  it('keeps the required path at 99.75 minutes and the thirty side studies at 75 minutes for standard teams', () => {
    const definitions = Object.values(INITIAL_RESEARCH_CATALOG.definitionsById);
    const byId = INITIAL_RESEARCH_CATALOG.definitionsById;
    const depths = new Map<string, number>();
    const getDepth = (id: string): number => {
      const cached = depths.get(id);
      if (cached !== undefined) return cached;
      const prerequisites = byId[id]?.prerequisiteIds ?? [];
      const depth = prerequisites.length === 0 ? 0 : Math.max(...prerequisites.map(getDepth)) + 1;
      depths.set(id, depth);
      return depth;
    };
    definitions.forEach((definition) => getDepth(definition.id));
    const requiredForSingularity = new Set<string>();
    const includePrerequisites = (id: string): void => {
      if (requiredForSingularity.has(id)) return;
      requiredForSingularity.add(id);
      byId[id]?.prerequisiteIds.forEach(includePrerequisites);
    };
    includePrerequisites('singularity');
    const minutesFor = (definition: typeof definitions[number]): number => (
      definition.requiredResearchPoints / (INITIAL_RESEARCH_STANDARD_POWER_BY_DEPTH[depths.get(definition.id)!]! * 48)
    );
    const sumMinutes = (included: readonly typeof definitions[number][]) => included.reduce(
      (total, definition) => total + minutesFor(definition),
      0,
    );
    const required = definitions.filter((definition) => requiredForSingularity.has(definition.id));
    const side = definitions.filter((definition) => !requiredForSingularity.has(definition.id));
    const unlockStudies = definitions.filter((definition) => definition.rewards.some((reward) => reward.type === 'unlock-content'));

    expect(INITIAL_RESEARCH_STANDARD_POWER_BY_DEPTH).toEqual([1, 2, 3, 4, 5, 7, 9, 11, 13, 15, 17, 20, 23, 26, 30]);
    expect(sumMinutes(required)).toBe(99.75);
    expect(sumMinutes(side)).toBe(75);
    expect(unlockStudies).toHaveLength(16);
    expect(unlockStudies.filter((definition) => definition.id !== 'tutorial-basic').every((definition) => {
      const minutes = minutesFor(definition);
      return minutes >= 3.5 && minutes <= 5;
    })).toBe(true);
    expect(side.every((definition) => minutesFor(definition) === 2.5)).toBe(true);
    expect(required.reduce((total, definition) => total + INITIAL_COST_CATALOG.amountsByContentId[definition.costContentId]!, 0)).toBe(265_300);
    expect(side.reduce((total, definition) => total + INITIAL_COST_CATALOG.amountsByContentId[definition.costContentId]!, 0)).toBe(75_000);
  });

  it('unlocks all eighteen blocks on the required path and keeps side studies focused on upgrades', () => {
    const definitions = Object.values(INITIAL_RESEARCH_CATALOG.definitionsById);
    const requiredForSingularity = new Set<string>();
    const includePrerequisites = (id: string): void => {
      if (requiredForSingularity.has(id)) return;
      requiredForSingularity.add(id);
      INITIAL_RESEARCH_CATALOG.definitionsById[id]?.prerequisiteIds.forEach(includePrerequisites);
    };
    includePrerequisites('singularity');
    const required = definitions.filter((definition) => requiredForSingularity.has(definition.id));
    const side = definitions.filter((definition) => !requiredForSingularity.has(definition.id));
    const unlockedContentIds = required.flatMap((definition) => definition.rewards.flatMap((reward) => (
      reward.type === 'unlock-content' ? [reward.contentId] : []
    )));

    expect(unlockedContentIds.sort()).toEqual(Object.values(INITIAL_MODEL_BLOCK_CATALOG.blocksById).map((block) => block.contentId).sort());
    expect(new Set(unlockedContentIds).size).toBe(18);
    expect(side.filter((definition) => definition.rewards.some((reward) => reward.type === 'enhance-content'))).toHaveLength(24);
    expect(side.filter((definition) => definition.rewards.some((reward) => (
      reward.type === 'increase-server-capacity' || reward.type === 'increase-research-power'
    )))).toHaveLength(6);
    expect(side.every((definition) => definition.rewards.every((reward) => reward.type !== 'unlock-content'))).toBe(true);
  });

  it('rewards completing data foundations with permanent company research power', () => {
    expect(INITIAL_RESEARCH_CATALOG.definitionsById['data-foundations']?.rewards).toEqual([
      { type: 'increase-research-power', amount: 1 },
    ]);
  });

  it('keeps cumulative server research bonuses below the hardware-replacement threshold', () => {
    const definitions = Object.values(INITIAL_RESEARCH_CATALOG.definitionsById);
    const requiredForSingularity = new Set<string>();
    const includePrerequisites = (id: string): void => {
      if (requiredForSingularity.has(id)) return;
      requiredForSingularity.add(id);
      INITIAL_RESEARCH_CATALOG.definitionsById[id]?.prerequisiteIds.forEach(includePrerequisites);
    };
    includePrerequisites('singularity');

    const sumServerBonuses = (included: readonly typeof definitions[number][]) => included.reduce(
      (total, definition) => definition.rewards.reduce((next, reward) => {
        if (reward.type !== 'increase-server-capacity') return next;
        return reward.mode === 'flat'
          ? { ...next, flat: next.flat + reward.amount }
          : { ...next, percent: next.percent + reward.amount };
      }, total),
      { flat: 0, percent: 0 },
    );

    expect(sumServerBonuses(definitions.filter((definition) => requiredForSingularity.has(definition.id)))).toEqual({
      flat: 25,
      percent: 60,
    });
    expect(sumServerBonuses(definitions)).toEqual({ flat: 50, percent: 100 });
    const sumResearchPower = (included: readonly typeof definitions[number][]) => included.reduce(
      (total, definition) => total + definition.rewards.reduce((next, reward) => (
        reward.type === 'increase-research-power' ? next + reward.amount : next
      ), 0),
      0,
    );
    expect(sumResearchPower(definitions.filter((definition) => requiredForSingularity.has(definition.id)))).toBe(4);
    expect(sumResearchPower(definitions)).toBe(10);
  });

  it('completes the one-game-day tutorial research and unlocks exactly the three starter blocks', () => {
    const started = startResearch(createResearchState(), createCashState(1_500), INITIAL_RESEARCH_CATALOG, {
      researchId: 'tutorial-basic', date, confirmed: true,
    });
    if (started.status !== 'success') throw new Error('test setup failed');
    const research = advanceResearch(started.state, INITIAL_RESEARCH_CATALOG, {
      elapsedGameHours: 24, totalResearchPower: 1, reservedForContracts: 0,
    });
    const display = getModelGraphDisplay(createModelGraphState(), research, INITIAL_MODEL_BLOCK_CATALOG, INITIAL_MODEL_OPERATIONS_CATALOG);

    expect(INITIAL_RESEARCH_CATALOG.definitionsById['tutorial-basic']).toMatchObject({ requiredResearchPoints: 24 });
    expect(display.availableBlocks.map((block) => block.id)).toEqual(['starter-input', 'starter-core', 'starter-output']);
  });
});
