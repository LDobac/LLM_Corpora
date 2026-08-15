import { describe, expect, it } from 'vitest';
import { createCashState } from '../domain/Cash';
import { advanceResearch, createResearchState, startResearch } from '../domain/Research';
import { createModelGraphState, getModelGraphDisplay } from '../domain/ModelGraph';
import {
  INITIAL_COMPANY_CONTRACT_CATALOG,
  INITIAL_FACILITY_CATALOG,
  INITIAL_LOAN_CATALOG,
  INITIAL_MODEL_BLOCK_CATALOG,
  INITIAL_PROMOTION_CAMPAIGN_CATALOG,
  INITIAL_RESEARCH_CATALOG,
  INITIAL_SERVER_CATALOG,
  INITIAL_WORKFORCE_CATALOG,
} from './InitialGameContent';

const date = { year: 2026, month: 1, day: 3, weekday: 'saturday' } as const;

describe('initial game content', () => {
  it('keeps six facilities, four racks, and nine servers connected through data definitions', () => {
    const facilities = Object.values(INITIAL_FACILITY_CATALOG.facilitiesById);
    const inventory = Object.values(INITIAL_FACILITY_CATALOG.inventoryItemsById);
    const rackItems = inventory.filter((item) => item.kind === 'server-rack');
    const serverItems = inventory.filter((item) => item.kind === 'server');
    const racks = Object.values(INITIAL_SERVER_CATALOG.racksByDefinitionId);
    const servers = Object.values(INITIAL_SERVER_CATALOG.serversByDefinitionId);

    expect(facilities).toHaveLength(6);
    expect(facilities.find((facility) => facility.id === 'home')).toMatchObject({ releasable: false, monthlyRent: 0 });
    expect(facilities.filter((facility) => facility.releasable)).toHaveLength(5);
    expect(facilities.every((facility) => facility.floorTiles.length > 0
      && typeof facility.label === 'string'
      && facility.label.trim() !== '')).toBe(true);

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

  it('keeps seven campaigns with their tunable costs, durations, and bonuses in data', () => {
    const campaigns = INITIAL_PROMOTION_CAMPAIGN_CATALOG.campaigns;

    expect(campaigns).toHaveLength(7);
    expect(new Set(campaigns.map((campaign) => campaign.id)).size).toBe(7);
    expect(campaigns.map((campaign) => campaign.id)).toEqual(expect.arrayContaining([
      'local-launch',
      'singularity-preview',
    ]));
    expect(campaigns.every((campaign) => campaign.label.trim() !== ''
      && campaign.durationGameHours > 0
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

    expect(ranks.map((definition) => definition.rank)).toEqual([1, 2, 3, 4, 5]);
    expect(ranks.every((definition) => definition.researchPower > 0
      && definition.monthlySalary.min > 0
      && definition.monthlySalary.max >= definition.monthlySalary.min
      && INITIAL_WORKFORCE_CATALOG.costs.amountsByContentId[definition.hiringCostContentId] !== undefined)).toBe(true);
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

  it('keeps thirty-two editable main, auxiliary, and socket block definitions', () => {
    const blocks = Object.values(INITIAL_MODEL_BLOCK_CATALOG.blocksById);
    const mainBlocks = blocks.filter((block) => block.kind === 'main');

    expect(blocks).toHaveLength(32);
    expect(new Set(blocks.map((block) => block.id)).size).toBe(32);
    expect(new Set(blocks.map((block) => block.kind))).toEqual(new Set(['main', 'auxiliary', 'socket-enhancement']));
    expect(INITIAL_MODEL_BLOCK_CATALOG.mainSlotIds).toEqual(['input-representation', 'core-architecture', 'output-generation']);
    expect(mainBlocks.every((block) => block.sockets?.length === 2)).toBe(true);
    expect(blocks.every((block) => block.label.trim() !== ''
      && block.contentId.trim() !== ''
      && block.visualKey.trim() !== ''
      && Object.values(block.stats).every(Number.isFinite))).toBe(true);
  });

  it('keeps thirty-five labeled research nodes with data-defined tree metadata', () => {
    const definitions = Object.values(INITIAL_RESEARCH_CATALOG.definitionsById);

    expect(definitions).toHaveLength(35);
    expect(new Set(definitions.map((definition) => definition.id)).size).toBe(35);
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
    });
  });

  it('completes the one-game-day tutorial research and unlocks exactly the three starter blocks', () => {
    const started = startResearch(createResearchState(), createCashState(1_500), INITIAL_RESEARCH_CATALOG, {
      researchId: 'tutorial-basic', date, confirmed: true,
    });
    if (started.status !== 'success') throw new Error('test setup failed');
    const research = advanceResearch(started.state, INITIAL_RESEARCH_CATALOG, {
      elapsedGameHours: 24, totalResearchPower: 1, reservedForContracts: 0,
    });
    const display = getModelGraphDisplay(createModelGraphState(), research, INITIAL_MODEL_BLOCK_CATALOG);

    expect(INITIAL_RESEARCH_CATALOG.definitionsById['tutorial-basic']).toMatchObject({ requiredResearchPoints: 24 });
    expect(display.availableBlocks.map((block) => block.id)).toEqual(['starter-input', 'starter-core', 'starter-output']);
  });
});
