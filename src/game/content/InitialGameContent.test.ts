import { describe, expect, it } from 'vitest';
import { createCashState } from '../domain/Cash';
import { advanceResearch, createResearchState, startResearch } from '../domain/Research';
import { createModelGraphState, getModelGraphDisplay } from '../domain/ModelGraph';
import { createWorkforceState } from '../domain/Workforce';
import { parseCharacterAppearancePoolPackage } from '../assets/CharacterAppearancePoolPackage';
import characterAppearanceManifestRaw from '../../../public/assets/runtime/character/appearance-pool/r03/character-appearance-pool-r03.manifest.json?raw';
import {
  INITIAL_COMPANY_CONTRACT_CATALOG,
  INITIAL_COST_CATALOG,
  INITIAL_CUSTOMER_SOCIAL_REVIEW_CATALOG,
  INITIAL_DEMAND_EVENT_CATALOG,
  INITIAL_FACILITY_BACKGROUND_GRADIENTS,
  INITIAL_FACILITY_CATALOG,
  INITIAL_FIXED_FIXTURE_RENDER_BY_DEFINITION_ID,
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
  it('schedules one or two customer posts at distinct hours on every weekday', () => {
    const postingHoursByWeekday = INITIAL_CUSTOMER_SOCIAL_REVIEW_CATALOG.postingHoursByWeekday;
    const weekdaySchedules = Object.values(postingHoursByWeekday);
    const allPostingHours = weekdaySchedules.flat();

    expect(Object.keys(postingHoursByWeekday).sort()).toEqual([
      'friday',
      'monday',
      'saturday',
      'sunday',
      'thursday',
      'tuesday',
      'wednesday',
    ]);
    expect(weekdaySchedules.every((hours) => hours.length >= 1 && hours.length <= 2)).toBe(true);
    expect(allPostingHours.every((hour) => Number.isInteger(hour) && hour >= 0 && hour < 24)).toBe(true);
    expect(new Set(allPostingHours).size).toBe(allPostingHours.length);
  });

  it('provides at least twelve distinct customer personas using every appearance profile', () => {
    const { personas } = INITIAL_CUSTOMER_SOCIAL_REVIEW_CATALOG;
    const appearanceProfileIds = INITIAL_WORKFORCE_CATALOG.researcherAppearanceProfiles.map(({ id }) => id);

    expect(personas.length).toBeGreaterThanOrEqual(12);
    expect(new Set(personas.map(({ id }) => id)).size).toBe(personas.length);
    expect(new Set(personas.map(({ displayName }) => displayName)).size).toBe(personas.length);
    expect(new Set(personas.map(({ handle }) => handle)).size).toBe(personas.length);
    expect(personas.every(({ displayName, handle }) => displayName.trim() !== '' && handle.startsWith('@'))).toBe(true);
    expect(new Set(personas.map(({ appearanceProfileId }) => appearanceProfileId))).toEqual(new Set(appearanceProfileIds));
    expect(personas.every((persona, index) => (
      index === 0 || persona.appearanceProfileId !== personas[index - 1]?.appearanceProfileId
    ))).toBe(true);
  });

  it('keeps customer-review kinds separate from the persona pool', () => {
    const reviews = Object.values(INITIAL_CUSTOMER_SOCIAL_REVIEW_CATALOG.reviews);

    expect(reviews).toHaveLength(3);
    expect(new Set(reviews.map(({ id }) => id)).size).toBe(reviews.length);
    expect(reviews.every((review) => Object.keys(review).sort().join(',') === 'id')).toBe(true);
  });

  it('provides at least seven distinct copy variants for every customer-review state', () => {
    const variantPools = [
      ...Object.values(INITIAL_CUSTOMER_SOCIAL_REVIEW_CATALOG.copy.answer),
      ...Object.values(INITIAL_CUSTOMER_SOCIAL_REVIEW_CATALOG.copy.conversation),
      ...Object.values(INITIAL_CUSTOMER_SOCIAL_REVIEW_CATALOG.copy.service),
    ];
    const allBodies = variantPools.flat();

    expect(variantPools).toHaveLength(19);
    expect(variantPools.every((variants) => (
      variants.length >= 7
      && variants.every((body) => body.trim() !== '')
      && new Set(variants).size === variants.length
    ))).toBe(true);
    expect(allBodies.length).toBeGreaterThanOrEqual(133);
    expect(new Set(allBodies).size).toBe(allBodies.length);
  });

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
    expect(INITIAL_DEMAND_EVENT_CATALOG.publicEvents.every((event) => {
      const variants = event.socialPostVariants;

      return event.label.trim() !== ''
        && event.durationGameHours > 0
        && variants.length >= 6
        && variants.every(({ displayName, handle, body, appearanceProfileId }) => (
          displayName.trim() !== ''
          && handle.startsWith('@')
          && body.trim() !== ''
          && appearanceProfileId.startsWith('researcher-')
        ))
        && new Set(variants.map(({ displayName }) => displayName)).size >= 3
        && new Set(variants.map(({ handle }) => handle)).size >= 3
        && new Set(variants.map(({ body }) => body)).size === variants.length;
    })).toBe(true);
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
    expect(facilities.map((facility) => [facility.id, facility.serverCapacityPercentBonus ?? 0])).toEqual([
      ['home', 0],
      ['starter-office', 0],
      ['expansion-office', 0],
      ['data-center', 10],
      ['ocean-facility', 20],
      ['space-facility', 30],
    ]);
    expect(new Set(facilities.map((facility) => JSON.stringify(facility.backgroundGradient))).size).toBe(facilities.length - 1);
    expect(INITIAL_FACILITY_CATALOG.facilitiesById.home?.backgroundGradient).toEqual({
      topLeft: 0x244b55,
      topRight: 0x3f6f4c,
      bottomLeft: 0x6d4732,
      bottomRight: 0x9a6137,
    });
    expect(INITIAL_FACILITY_CATALOG.facilitiesById['starter-office']?.backgroundGradient)
      .toEqual(INITIAL_FACILITY_BACKGROUND_GRADIENTS.modernWhiteOffice);
    expect(INITIAL_FACILITY_BACKGROUND_GRADIENTS.modernWhiteOffice).toEqual({
      topLeft: 0xdce7eb,
      topRight: 0xf3f7f8,
      bottomLeft: 0xaebfc8,
      bottomRight: 0xd8e2e6,
    });
    expect(INITIAL_FACILITY_CATALOG.facilitiesById['expansion-office']).toMatchObject({
      id: 'expansion-office',
      label: '일반 사무실',
      visualKey: 'expansion-office',
      contractCostContentId: 'facility/expansion-office',
      backgroundGradient: INITIAL_FACILITY_BACKGROUND_GRADIENTS.modernWhiteOffice,
    });
    expect(INITIAL_FACILITY_CATALOG.facilitiesById['data-center']?.backgroundGradient)
      .toEqual(INITIAL_FACILITY_BACKGROUND_GRADIENTS.sealedWhiteDataCenter);
    expect(INITIAL_FACILITY_BACKGROUND_GRADIENTS.sealedWhiteDataCenter).toEqual({
      topLeft: 0xbfcbd0,
      topRight: 0xdbe4e7,
      bottomLeft: 0x7f929b,
      bottomRight: 0xaebec5,
    });
    expect(INITIAL_FACILITY_CATALOG.facilitiesById['ocean-facility']?.backgroundGradient).toEqual({
      topLeft: 0x102d38,
      topRight: 0x155061,
      bottomLeft: 0x173c4c,
      bottomRight: 0x247784,
    });
    expect(INITIAL_FACILITY_CATALOG.facilitiesById['space-facility']).toMatchObject({
      ambientEffect: 'space-starfield',
      backgroundGradient: INITIAL_FACILITY_BACKGROUND_GRADIENTS.solarSpace,
    });
    expect(INITIAL_FACILITY_BACKGROUND_GRADIENTS.solarSpace).toEqual({
      topLeft: 0x070b1c,
      topRight: 0x5b2f1d,
      bottomLeft: 0x101936,
      bottomRight: 0xe28b35,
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

  it('keeps the approved rack prices, resale values, footprints, and U capacities synchronized', () => {
    const rackBalance = Object.values(INITIAL_SERVER_CATALOG.racksByDefinitionId).map((rack) => {
      const item = INITIAL_FACILITY_CATALOG.inventoryItemsById[rack.definitionId]!;
      return {
        id: rack.definitionId,
        purchaseCost: INITIAL_COST_CATALOG.amountsByContentId[item.purchaseCostContentId!]!,
        resaleValue: item.resaleValue,
        footprint: item.footprint,
        totalU: rack.totalU,
      };
    });

    expect(rackBalance).toEqual([
      { id: 'compact-rack', purchaseCost: 300, resaleValue: 150, footprint: { width: 1, height: 1 }, totalU: 6 },
      { id: 'basic-rack', purchaseCost: 400, resaleValue: 200, footprint: { width: 2, height: 1 }, totalU: 12 },
      { id: 'expansion-rack', purchaseCost: 3_000, resaleValue: 1_500, footprint: { width: 2, height: 2 }, totalU: 36 },
      { id: 'high-density-rack', purchaseCost: 8_000, resaleValue: 4_000, footprint: { width: 2, height: 2 }, totalU: 60 },
    ]);
    expect(rackBalance.every((rack) => rack.resaleValue === rack.purchaseCost / 2)).toBe(true);
  });

  it('gives only the Hyperdense Rack a 20 percent monthly electricity discount and keeps the rack-scale AI identity stable', () => {
    expect(Object.values(INITIAL_SERVER_CATALOG.racksByDefinitionId).map((rack) => [
      rack.definitionId,
      rack.monthlyElectricityDiscountPercent ?? 0,
    ])).toEqual([
      ['compact-rack', 0],
      ['basic-rack', 0],
      ['expansion-rack', 0],
      ['high-density-rack', 20],
    ]);

    expect(INITIAL_FACILITY_CATALOG.inventoryItemsById['high-density-rack']).toMatchObject({
      id: 'high-density-rack',
      label: '하이퍼덴스 랙',
      visualKey: 'high-density-rack',
      purchaseCostContentId: 'equipment/high-density-rack',
      resaleValue: 4_000,
      footprint: { width: 2, height: 2 },
    });
    expect(INITIAL_SERVER_CATALOG.racksByDefinitionId['high-density-rack']).toEqual({
      definitionId: 'high-density-rack',
      totalU: 60,
      installationBayCapacityU: 30,
      monthlyElectricityDiscountPercent: 20,
    });

    expect(INITIAL_FACILITY_CATALOG.inventoryItemsById['compute-server-v3']).toMatchObject({
      id: 'compute-server-v3',
      label: '랙스케일 AI 시스템',
      visualKey: 'compute-server-v3',
      purchaseCostContentId: 'equipment/compute-server-v3',
      resaleValue: 10_000,
    });
    expect(INITIAL_COST_CATALOG.amountsByContentId['equipment/compute-server-v3']).toBe(20_000);
    expect(INITIAL_SERVER_CATALOG.serversByDefinitionId['compute-server-v3']).toEqual({
      definitionId: 'compute-server-v3',
      requiredU: 24,
      capacityPerDay: 720,
      monthlyElectricity: 1_800,
    });
  });

  it('preserves a 350 C first-expansion gap after the free starter rack and tutorial research', () => {
    const tutorialResearchCost = INITIAL_COST_CATALOG.amountsByContentId['research/tutorial-basic']!;
    const tutorialServer = INITIAL_FACILITY_CATALOG.inventoryItemsById[INITIAL_TUTORIAL_DEFINITION.serverDefinitionId]!;
    const researchSeat = INITIAL_FACILITY_CATALOG.inventoryItemsById[INITIAL_TUTORIAL_DEFINITION.researchSeatDefinitionId]!;
    const firstExpansionCost = INITIAL_COST_CATALOG.amountsByContentId[tutorialServer.purchaseCostContentId!]!
      + INITIAL_COST_CATALOG.amountsByContentId[researchSeat.purchaseCostContentId!]!
      + INITIAL_COST_CATALOG.amountsByContentId['researcher/hire']!;
    const cashAfterTutorialResearch = INITIAL_GAME_SETUP.startingCash - tutorialResearchCost;
    const starterRack = INITIAL_SERVER_CATALOG.racksByDefinitionId[INITIAL_TUTORIAL_DEFINITION.starterRackDefinitionId]!;
    const tutorialServerSpecs = INITIAL_SERVER_CATALOG.serversByDefinitionId[INITIAL_TUTORIAL_DEFINITION.serverDefinitionId]!;

    expect(INITIAL_GAME_SETUP.startingCash).toBe(1_100);
    expect(INITIAL_GAME_SETUP.startingPlacedItems).toContainEqual(expect.objectContaining({
      definitionId: INITIAL_TUTORIAL_DEFINITION.starterRackDefinitionId,
      placementPolicy: 'fixed',
    }));
    expect(tutorialServerSpecs.requiredU).toBeLessThanOrEqual(starterRack.totalU);
    expect({ cashAfterTutorialResearch, firstExpansionCost, shortfall: firstExpansionCost - cashAfterTutorialResearch }).toEqual({
      cashAfterTutorialResearch: 1_000,
      firstExpansionCost: 1_350,
      shortfall: 350,
    });
  });

  it('derives both post-server tutorial funding targets from the configured research, seat, and researcher rank', () => {
    const nextResearch = INITIAL_RESEARCH_CATALOG.definitionsById[INITIAL_TUTORIAL_DEFINITION.nextResearchId]!;
    const seat = INITIAL_FACILITY_CATALOG.inventoryItemsById[INITIAL_TUTORIAL_DEFINITION.researchSeatDefinitionId]!;
    const rank = INITIAL_WORKFORCE_CATALOG.ranksByRank[INITIAL_TUTORIAL_DEFINITION.researcherRank];
    const nextResearchCost = INITIAL_COST_CATALOG.amountsByContentId[nextResearch.costContentId]!;
    const staffingCost = INITIAL_COST_CATALOG.amountsByContentId[seat.purchaseCostContentId!]!
      + INITIAL_COST_CATALOG.amountsByContentId[rank.hiringCostContentId]!;

    expect(INITIAL_TUTORIAL_DEFINITION.nextResearchId).toBe('data-foundations');
    expect({ nextResearchCost, staffingCost }).toEqual({ nextResearchCost: 600, staffingCost: 450 });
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

  it('defines non-purchasable fixed HVAC, vent, and ocean column fixtures with centralized render data', () => {
    expect(INITIAL_FIXED_FIXTURE_RENDER_BY_DEFINITION_ID).toEqual({
      'data-center-hvac': { color: 0xe8eef2, height: 36 },
      'data-center-vent': { color: 0xc7d2d8, height: 12 },
      'ocean-support-column': { color: 0x347789, height: 48 },
    });
    for (const [definitionId, footprint] of [
      ['data-center-hvac', { width: 2, height: 1 }],
      ['data-center-vent', { width: 1, height: 1 }],
      ['ocean-support-column', { width: 1, height: 1 }],
    ] as const) {
      const definition = INITIAL_FACILITY_CATALOG.inventoryItemsById[definitionId]!;
      expect(definition).toMatchObject({
        id: definitionId,
        kind: 'furniture',
        visualKey: definitionId,
        footprint,
        render: INITIAL_FIXED_FIXTURE_RENDER_BY_DEFINITION_ID[definitionId],
      });
      expect(definition).not.toHaveProperty('purchaseCostContentId');
      expect(definition).not.toHaveProperty('resaleValue');
      expect(definition).not.toHaveProperty('workforceEffect');
    }

    expect(INITIAL_FACILITY_CATALOG.facilitiesById['data-center']?.fixedFixtures).toEqual([
      { itemId: 'data-center-hvac-left', definitionId: 'data-center-hvac', origin: { x: 1, y: 0 }, orientation: 'o000' },
      { itemId: 'data-center-hvac-right', definitionId: 'data-center-hvac', origin: { x: 13, y: 0 }, orientation: 'o000' },
      { itemId: 'data-center-vent-west-upper', definitionId: 'data-center-vent', origin: { x: 0, y: 4 }, orientation: 'o000' },
      { itemId: 'data-center-vent-west-lower', definitionId: 'data-center-vent', origin: { x: 0, y: 8 }, orientation: 'o000' },
      { itemId: 'data-center-vent-north-left', definitionId: 'data-center-vent', origin: { x: 5, y: 0 }, orientation: 'o000' },
      { itemId: 'data-center-vent-north-right', definitionId: 'data-center-vent', origin: { x: 10, y: 0 }, orientation: 'o000' },
    ]);
    expect(INITIAL_FACILITY_CATALOG.facilitiesById['ocean-facility']?.fixedFixtures).toEqual([
      { itemId: 'ocean-support-column-north-west', definitionId: 'ocean-support-column', origin: { x: 3, y: 3 }, orientation: 'o000' },
      { itemId: 'ocean-support-column-north-east', definitionId: 'ocean-support-column', origin: { x: 16, y: 3 }, orientation: 'o000' },
      { itemId: 'ocean-support-column-south-west', definitionId: 'ocean-support-column', origin: { x: 3, y: 10 }, orientation: 'o000' },
      { itemId: 'ocean-support-column-south-east', definitionId: 'ocean-support-column', origin: { x: 16, y: 10 }, orientation: 'o000' },
    ]);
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

  it('keeps the approved loan-source labels and valid repayment windows', () => {
    const products = INITIAL_LOAN_CATALOG.products;

    expect(products.map((product) => product.id)).toEqual(['small', 'medium', 'large']);
    expect(products.map((product) => ({ id: product.id, label: product.label }))).toEqual([
      { id: 'small', label: '지역 신용조합' },
      { id: 'medium', label: '시중은행' },
      { id: 'large', label: '기업전문금융사' },
    ]);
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

  it('keeps the approved Euclidean research bonus data for the sofa and coffee machine', () => {
    expect(INITIAL_FACILITY_CATALOG.inventoryItemsById.sofa).toMatchObject({
      id: 'sofa',
      label: '소파',
      kind: 'furniture',
      visualKey: 'sofa',
      purchaseCostContentId: 'furniture/sofa',
      resaleValue: 350,
      footprint: { width: 2, height: 2 },
      workforceEffect: { type: 'research-bonus', distance: 'euclidean', rangeTiles: 2, researchPowerBonus: 1 },
    });
    expect(INITIAL_FACILITY_CATALOG.inventoryItemsById['coffee-machine']).toMatchObject({
      id: 'coffee-machine',
      label: '커피 머신',
      kind: 'furniture',
      visualKey: 'coffee-machine',
      purchaseCostContentId: 'furniture/coffee-machine',
      resaleValue: 250,
      footprint: { width: 1, height: 1 },
      workforceEffect: { type: 'research-bonus', distance: 'euclidean', rangeTiles: 1, researchPowerBonus: 1 },
    });
    expect(INITIAL_COST_CATALOG.amountsByContentId).toMatchObject({
      'furniture/sofa': 700,
      'furniture/coffee-machine': 500,
    });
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

  it('organizes the research graph into fifteen wider levels with twenty-seven required and thirty-six side studies', () => {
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

    expect(levelCounts).toEqual([1, 4, 4, 4, 4, 5, 5, 4, 6, 6, 4, 5, 5, 5, 1]);
    expect(Math.max(...levelCounts)).toBeGreaterThan(5);
    expect(definitions.filter((definition) => definition.prerequisiteIds.length === 0).map((definition) => definition.id)).toEqual(['tutorial-basic']);
    expect(depths.get('singularity')).toBe(levelCounts.length - 1);
    const requiredForSingularity = new Set<string>();
    const includePrerequisites = (id: string): void => {
      if (requiredForSingularity.has(id)) return;
      requiredForSingularity.add(id);
      byId[id]?.prerequisiteIds.forEach(includePrerequisites);
    };
    includePrerequisites('singularity');
    expect(requiredForSingularity.size).toBe(27);
    expect(definitions.filter((definition) => !requiredForSingularity.has(definition.id)).map((definition) => definition.id).sort()).toEqual([
      'alignment-evaluation',
      'alignment-mastery',
      'burst-capacity-planning',
      'candidate-reranking',
      'compact-token-packing',
      'compute-scaling-policy',
      'constitutional-alignment',
      'context-extension',
      'curated-data-deduplication',
      'edge-capacity-reserve',
      'hardware-virtualization',
      'kv-cache-architecture',
      'latency-engineering',
      'modality-alignment',
      'multimodal-reasoning',
      'open-research-network',
      'paged-kv-memory',
      'policy-critique-loop',
      'positional-interpolation',
      'preference-regularization',
      'quantization-calibration',
      'quantized-serving',
      'research-automation',
      'retrieval-grounding',
      'retrieval-reranking',
      'sliding-window-attention',
      'starter-core-mastery',
      'starter-core-optimization',
      'starter-core-refinement',
      'starter-input-mastery',
      'starter-input-optimization',
      'starter-input-refinement',
      'starter-output-mastery',
      'starter-output-optimization',
      'starter-output-refinement',
      'verified-generation',
    ]);
    expect(byId['kernel-fusion']?.prerequisiteIds).toEqual(['fast-generation', 'trustworthy-service']);
    expect(byId['attention-sharding']?.prerequisiteIds).toEqual(['autonomous-reasoning', 'trustworthy-service']);
    expect(byId['speculative-draft-policy']?.prerequisiteIds).toEqual(['kernel-fusion']);
    expect(byId['deliberation-budgeting']?.prerequisiteIds).toEqual(['attention-sharding']);
    expect(byId['production-optimization']?.prerequisiteIds).toEqual(['speculative-draft-policy']);
    expect(byId['sparse-computation']?.prerequisiteIds).toEqual(['deliberation-budgeting']);
    expect(byId['reasoning-verification']).toMatchObject({
      branch: 'cross',
      prerequisiteIds: ['production-optimization', 'sparse-computation'],
    });
    expect([
      byId['efficient-infrastructure']?.prerequisiteIds,
      byId['trust-research-network']?.prerequisiteIds,
      byId['frontier-infrastructure']?.prerequisiteIds,
    ]).toEqual([
      ['reasoning-verification'],
      ['reasoning-verification'],
      ['reasoning-verification'],
    ]);
    expect(byId['production-mastery']).toMatchObject({
      branch: 'convergence',
      prerequisiteIds: ['efficient-infrastructure', 'trust-research-network'],
    });
    expect(byId['intelligence-mastery']).toMatchObject({
      branch: 'convergence',
      prerequisiteIds: ['trust-research-network', 'frontier-infrastructure'],
    });
    expect(byId.singularity?.prerequisiteIds).toEqual(['production-mastery', 'intelligence-mastery']);
  });

  it('keeps the slimmer required path at 99.75 minutes while optional unlock routes extend total research time', () => {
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
    expect(sumMinutes(required)).toBeCloseTo(99.75, 10);
    expect(sumMinutes(side)).toBeCloseTo(97, 10);
    expect(sumMinutes(definitions)).toBeCloseTo(196.75, 10);
    expect(unlockStudies).toHaveLength(16);
    expect(unlockStudies.filter((definition) => definition.id !== 'tutorial-basic').every((definition) => {
      const minutes = minutesFor(definition);
      return minutes >= 3.5 && minutes <= 5;
    })).toBe(true);
    expect(required.reduce((total, definition) => total + INITIAL_COST_CATALOG.amountsByContentId[definition.costContentId]!, 0)).toBe(265_300);
    expect(side.reduce((total, definition) => total + INITIAL_COST_CATALOG.amountsByContentId[definition.costContentId]!, 0)).toBe(144_000);
    expect(definitions.reduce((total, definition) => total + INITIAL_COST_CATALOG.amountsByContentId[definition.costContentId]!, 0)).toBe(409_300);
    expect(required.flatMap((definition) => definition.prerequisiteIds.flatMap((prerequisiteId) => {
      const prerequisite = byId[prerequisiteId]!;
      const prerequisiteCost = INITIAL_COST_CATALOG.amountsByContentId[prerequisite.costContentId]!;
      const definitionCost = INITIAL_COST_CATALOG.amountsByContentId[definition.costContentId]!;
      return prerequisite.requiredResearchPoints < definition.requiredResearchPoints && prerequisiteCost < definitionCost
        ? []
        : [`${prerequisiteId}->${definition.id}`];
    }))).toEqual([]);
  });

  it('keeps twelve starter and strategy blocks required while distributing six special unlocks to side routes', () => {
    const definitions = Object.values(INITIAL_RESEARCH_CATALOG.definitionsById);
    const byId = INITIAL_RESEARCH_CATALOG.definitionsById;
    const requiredForSingularity = new Set<string>();
    const includePrerequisites = (id: string): void => {
      if (requiredForSingularity.has(id)) return;
      requiredForSingularity.add(id);
      INITIAL_RESEARCH_CATALOG.definitionsById[id]?.prerequisiteIds.forEach(includePrerequisites);
    };
    includePrerequisites('singularity');
    const required = definitions.filter((definition) => requiredForSingularity.has(definition.id));
    const side = definitions.filter((definition) => !requiredForSingularity.has(definition.id));
    const requiredUnlockedContentIds = required.flatMap((definition) => definition.rewards.flatMap((reward) => (
      reward.type === 'unlock-content' ? [reward.contentId] : []
    )));
    const sideUnlockedContentIds = side.flatMap((definition) => definition.rewards.flatMap((reward) => (
      reward.type === 'unlock-content' ? [reward.contentId] : []
    )));

    expect(requiredUnlockedContentIds.sort()).toEqual([
      'model-block/aligned-transformer',
      'model-block/compact-embedding',
      'model-block/compact-transformer',
      'model-block/curated-embedding',
      'model-block/fast-decoder',
      'model-block/long-context-embedding',
      'model-block/reasoning-decoder',
      'model-block/starter-core',
      'model-block/starter-input',
      'model-block/starter-output',
      'model-block/transformer-core',
      'model-block/verified-decoder',
    ]);
    expect(sideUnlockedContentIds.sort()).toEqual([
      'model-block/constitutional-guardrails',
      'model-block/context-extension',
      'model-block/int8-quantization',
      'model-block/kv-cache',
      'model-block/multimodal-adapter',
      'model-block/retrieval-grounding',
    ]);
    expect(new Set([...requiredUnlockedContentIds, ...sideUnlockedContentIds]).size).toBe(18);
    expect(side.filter((definition) => definition.rewards.some((reward) => reward.type === 'enhance-content'))).toHaveLength(24);
    expect(side.filter((definition) => definition.rewards.some((reward) => (
      reward.type === 'increase-server-capacity' || reward.type === 'increase-research-power'
    )))).toHaveLength(6);
    expect(side.filter((definition) => definition.rewards.some((reward) => reward.type === 'unlock-content'))).toHaveLength(6);

    const specialEnhancementStudies = [
      ['kv-cache-architecture', 'paged-kv-memory'],
      ['quantized-serving', 'quantization-calibration'],
      ['retrieval-grounding', 'retrieval-reranking'],
      ['constitutional-alignment', 'policy-critique-loop'],
      ['context-extension', 'sliding-window-attention'],
      ['multimodal-reasoning', 'modality-alignment'],
    ] as const;
    const ancestorIdsFor = (id: string): ReadonlySet<string> => {
      const ancestors = new Set<string>();
      const include = (candidateId: string): void => {
        byId[candidateId]?.prerequisiteIds.forEach((prerequisiteId) => {
          if (ancestors.has(prerequisiteId)) return;
          ancestors.add(prerequisiteId);
          include(prerequisiteId);
        });
      };
      include(id);
      return ancestors;
    };
    specialEnhancementStudies.forEach(([unlockStudyId, enhancementStudyId]) => {
      expect(ancestorIdsFor(enhancementStudyId)).toContain(unlockStudyId);
      expect(requiredForSingularity).not.toContain(unlockStudyId);
      expect(requiredForSingularity).not.toContain(enhancementStudyId);
    });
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
