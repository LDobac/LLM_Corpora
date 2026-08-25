import { describe, expect, it } from 'vitest';
import { createCashState } from './Cash';
import { createCostCatalog } from './CostCatalog';
import { createFacilityCatalog, removePlacedInventoryItem } from './Facilities';
import { createServerOperationsState } from './ServerOperations';
import {
  assignResearcherToSeat,
  assertValidWorkforceIdentityState,
  createWorkforceCatalog,
  createWorkforceState,
  dismissResearcher,
  dismissResearcherAtSeat,
  FOUNDER_PERSON_ID,
  getResearcherHiringCapacity,
  getTotalMonthlyResearcherSalary,
  getTotalResearchPower,
  getWorkforceResearchPowerBreakdown,
  hireResearcher,
  hireResearcherAtSeat,
  isResearcherRank,
  RESEARCHER_RANKS,
  rerollRecruitmentCandidates,
  type ResearcherRank,
} from './Workforce';

const date = { year: 2026, month: 1, day: 3, weekday: 'saturday' } as const;
const costs = createCostCatalog([{ contentId: 'researcher/hire', amount: 150 }]);
const currentResearchPowerPolicy = {
  nearbyFurnitureBonusAggregation: 'maximum',
  founderNearbyFurnitureBonus: 'excluded',
} as const;
const requiredIdentityDefinitions = {
  founderIdentity: { displayName: '강도현', appearanceProfileId: 'founder-kang-dohyeon' },
  researcherIdentities: [{ displayName: '서윤아', gender: 'female' as const }],
  researcherAppearanceProfiles: [{ id: 'researcher-seo-yuna', gender: 'female' as const }],
};
const facilities = createFacilityCatalog({
  facilities: [
    { id: 'home', visualKey: 'home', monthlyRent: 0, floorTiles: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }] },
    { id: 'office', visualKey: 'office', monthlyRent: 0, floorTiles: [{ x: 0, y: 0 }] },
  ],
  inventoryItems: [
    { id: 'research-seat', kind: 'furniture', visualKey: 'seat', footprint: { width: 1, height: 1 }, workforceEffect: { type: 'research-seat' } },
    { id: 'founder-desk', kind: 'furniture', visualKey: 'founder-desk', footprint: { width: 1, height: 1 }, fixtureRole: 'founder-workstation' },
    { id: 'sofa', kind: 'furniture', visualKey: 'sofa', footprint: { width: 1, height: 1 }, workforceEffect: { type: 'research-bonus', rangeTiles: 1, researchPowerBonus: 2, distance: 'euclidean' } },
    { id: 'coffee-machine', kind: 'furniture', visualKey: 'coffee-machine', footprint: { width: 1, height: 1 }, workforceEffect: { type: 'research-bonus', rangeTiles: 2, researchPowerBonus: 3, distance: 'euclidean' } },
  ],
}, costs);
const catalog = createWorkforceCatalog({
  founderResearchPower: 1,
  researchPowerPolicy: currentResearchPowerPolicy,
  founderIdentity: { displayName: '강도현', appearanceProfileId: 'founder-kang-dohyeon' },
  researcherIdentities: [
    { displayName: '서윤아', gender: 'female' },
    { displayName: '한지민', gender: 'female' },
    { displayName: '김태오', gender: 'male' },
  ],
  researcherAppearanceProfiles: [
    { id: 'researcher-seo-yuna', gender: 'female' },
    { id: 'researcher-han-jimin', gender: 'female' },
    { id: 'researcher-kim-taeo', gender: 'male' },
  ],
  candidateCount: 2,
  rerollCooldownGameHours: 24,
  ranks: [
    { rank: 1, researchPower: 1, monthlySalary: { min: 320, max: 320 }, hiringCostContentId: 'researcher/hire' },
    { rank: 2, researchPower: 2, monthlySalary: { min: 500, max: 500 }, hiringCostContentId: 'researcher/hire' },
    { rank: 3, researchPower: 3, monthlySalary: { min: 600, max: 600 }, hiringCostContentId: 'researcher/hire' },
    { rank: 4, researchPower: 4, monthlySalary: { min: 700, max: 700 }, hiringCostContentId: 'researcher/hire' },
    { rank: 5, researchPower: 5, monthlySalary: { min: 800, max: 800 }, hiringCostContentId: 'researcher/hire' },
  ],
}, costs);
const placedFacilities = {
  facilities: [{ id: 'home', definitionId: 'home', placedItems: [
    { itemId: 'seat-1', definitionId: 'research-seat', origin: { x: 0, y: 0 }, orientation: 'o000' as const, placementPolicy: 'player-managed' as const },
    { itemId: 'sofa-1', definitionId: 'sofa', origin: { x: 1, y: 0 }, orientation: 'o000' as const, placementPolicy: 'player-managed' as const },
    { itemId: 'coffee-1', definitionId: 'coffee-machine', origin: { x: 2, y: 0 }, orientation: 'o000' as const, placementPolicy: 'player-managed' as const },
  ] }],
  inventory: [],
};
const founderWorkstationFacilities = {
  facilities: [{ id: 'home', definitionId: 'home', placedItems: [
    { itemId: 'founder-desk-1', definitionId: 'founder-desk', origin: { x: 0, y: 0 }, orientation: 'o000' as const, placementPolicy: 'fixed' as const },
    { itemId: 'founder-sofa-1', definitionId: 'sofa', origin: { x: 1, y: 0 }, orientation: 'o000' as const, placementPolicy: 'player-managed' as const },
    { itemId: 'founder-coffee-1', definitionId: 'coffee-machine', origin: { x: 2, y: 0 }, orientation: 'o000' as const, placementPolicy: 'player-managed' as const },
  ] }],
  inventory: [],
};

function createMinimalCatalogInput() {
  return {
    ...requiredIdentityDefinitions,
    founderResearchPower: 1,
    researchPowerPolicy: currentResearchPowerPolicy,
    candidateCount: 1,
    rerollCooldownGameHours: 24,
    ranks: [1, 2, 3, 4, 5].map((rank) => ({
      rank: rank as ResearcherRank,
      researchPower: rank,
      monthlySalary: { min: 100, max: 100 },
      hiringCostContentId: 'researcher/hire',
    })),
  };
}

describe('workforce', () => {
  it('uses one canonical founder person id across state and commands', () => {
    const state = createWorkforceState(catalog, () => 0);

    expect(state.founder.id).toBe(FOUNDER_PERSON_ID);
    expect(dismissResearcher(state, {
      researcherId: state.founder.id,
      confirmed: true,
    })).toEqual(expect.objectContaining({
      status: 'rejected',
      reason: 'founder-cannot-be-dismissed',
    }));
    expect(() => assertValidWorkforceIdentityState({
      ...state,
      founder: { ...state.founder, id: 'duplicated-founder-id' },
    } as unknown as typeof state)).toThrow('Invalid founder identity state.');
  });

  it('derives researcher rank validation from one canonical ordered list', () => {
    expect(RESEARCHER_RANKS).toEqual([1, 2, 3, 4, 5]);
    expect(RESEARCHER_RANKS.every(isResearcherRank)).toBe(true);
    expect(isResearcherRank(0)).toBe(false);
    expect(isResearcherRank(6)).toBe(false);
  });

  it('rejects persisted researcher identity records with missing display data', () => {
    const state = createWorkforceState(catalog, () => 0);
    const malformed = {
      ...state,
      researchers: [{
        id: 'researcher-invalid',
        displayName: '',
        appearanceProfileId: 'researcher-seo-yuna',
        rank: 1 as const,
        researchPower: 1,
        monthlySalary: 320,
        assignment: null,
      }],
    };

    expect(() => assertValidWorkforceIdentityState(malformed)).toThrow(
      "Invalid researcher identity state 'researcher-invalid'.",
    );
  });

  it('rejects placed workforce state that references an unknown inventory definition', () => {
    const malformedFacilities = {
      facilities: [{
        id: 'home',
        definitionId: 'home',
        placedItems: [{
          itemId: 'unknown-placed-item',
          definitionId: 'missing-definition',
          origin: { x: 0, y: 0 },
          orientation: 'o000' as const,
          placementPolicy: 'player-managed' as const,
        }],
      }],
      inventory: [],
    };

    expect(() => getResearcherHiringCapacity(malformedFacilities, facilities)).toThrow(
      "Unknown placed workforce item definition 'missing-definition'.",
    );
  });

  it('draws duplicate appearances only from the same gender pool as each name', () => {
    const values = [0, 0, 0, 0, 0, 0];
    const state = createWorkforceState(catalog, () => values.shift() ?? 0);

    expect(state.founder).toEqual({
      id: 'founder', researchPower: 1, displayName: '강도현', appearanceProfileId: 'founder-kang-dohyeon',
    });
    expect(state.recruitment.candidates.map(({ displayName, appearanceProfileId }) => ({ displayName, appearanceProfileId }))).toEqual([
      { displayName: '서윤아', appearanceProfileId: 'researcher-seo-yuna' },
      { displayName: '한지민', appearanceProfileId: 'researcher-seo-yuna' },
    ]);

    const hired = hireResearcher(state, createCashState(150), catalog, placedFacilities, facilities, {
      candidateId: state.recruitment.candidates[0]!.id, researcherId: 'researcher-1', date,
    }, () => 0);
    expect(hired.state.researchers[0]).toMatchObject({ displayName: '서윤아', appearanceProfileId: 'researcher-seo-yuna' });
  });

  it('never pairs a female or male name with an appearance from the other gender pool', () => {
    const genderCatalog = createWorkforceCatalog({
      founderResearchPower: 1,
      founderIdentity: requiredIdentityDefinitions.founderIdentity,
      researchPowerPolicy: currentResearchPowerPolicy,
      researcherIdentities: [
        { displayName: '서윤아', gender: 'female' },
        { displayName: '김태오', gender: 'male' },
      ],
      researcherAppearanceProfiles: [
        { id: 'female-a', gender: 'female' },
        { id: 'female-b', gender: 'female' },
        { id: 'male-a', gender: 'male' },
        { id: 'male-b', gender: 'male' },
      ],
      candidateCount: 2,
      rerollCooldownGameHours: 24,
      ranks: [1, 2, 3, 4, 5].map((rank) => ({
        rank: rank as ResearcherRank,
        researchPower: rank,
        monthlySalary: { min: 100, max: 100 },
        hiringCostContentId: 'researcher/hire',
      })),
    }, costs);
    const randomValues = [0, 0, 1, 0, 0, 0];
    const candidates = createWorkforceState(genderCatalog, () => randomValues.shift() ?? 0).recruitment.candidates;

    expect(candidates).toEqual([
      expect.objectContaining({ displayName: '서윤아', appearanceProfileId: 'female-b' }),
      expect.objectContaining({ displayName: '김태오', appearanceProfileId: 'male-a' }),
    ]);
  });

  it('rejects names whose gender has no compatible appearance profile', () => {
    expect(() => createWorkforceCatalog({
      founderResearchPower: 1,
      founderIdentity: requiredIdentityDefinitions.founderIdentity,
      researchPowerPolicy: currentResearchPowerPolicy,
      researcherIdentities: [{ displayName: '서윤아', gender: 'female' }],
      researcherAppearanceProfiles: [{ id: 'male-a', gender: 'male' }],
      candidateCount: 1,
      rerollCooldownGameHours: 24,
      ranks: [1, 2, 3, 4, 5].map((rank) => ({
        rank: rank as ResearcherRank,
        researchPower: rank,
        monthlySalary: { min: 100, max: 100 },
        hiringCostContentId: 'researcher/hire',
      })),
    }, costs)).toThrow('compatible appearance profile');
  });

  it('requires founder and researcher identity data instead of creating fallback content', () => {
    const completeInput = createMinimalCatalogInput();

    expect(() => createWorkforceCatalog(
      { ...completeInput, founderIdentity: undefined } as unknown as Parameters<typeof createWorkforceCatalog>[0],
      costs,
    )).toThrow('Invalid founder identity');
    expect(() => createWorkforceCatalog(
      { ...completeInput, researcherIdentities: undefined } as unknown as Parameters<typeof createWorkforceCatalog>[0],
      costs,
    )).toThrow('Invalid or duplicate researcher identity');
    expect(() => createWorkforceCatalog(
      { ...completeInput, researcherAppearanceProfiles: undefined } as unknown as Parameters<typeof createWorkforceCatalog>[0],
      costs,
    )).toThrow('Invalid or duplicate researcher appearance profile');
  });

  it('rejects unknown research-power policies', () => {
    expect(() => createWorkforceCatalog({
      ...createMinimalCatalogInput(),
      researchPowerPolicy: {
        nearbyFurnitureBonusAggregation: 'average',
        founderNearbyFurnitureBonus: 'excluded',
      },
    } as unknown as Parameters<typeof createWorkforceCatalog>[0], costs)).toThrow('Invalid research power policy');
  });

  it('requires all five ranks with strictly increasing research power', () => {
    expect(() => createWorkforceCatalog({
      ...requiredIdentityDefinitions, researchPowerPolicy: currentResearchPowerPolicy,
      founderResearchPower: 0, candidateCount: 1, rerollCooldownGameHours: 24,
      ranks: [1, 2, 3, 4, 5].map((rank) => ({ rank: rank as 1 | 2 | 3 | 4 | 5, researchPower: rank, monthlySalary: { min: 1, max: 1 }, hiringCostContentId: 'researcher/hire' })),
    }, costs)).toThrow('Invalid founder');
    expect(() => createWorkforceCatalog({
      ...requiredIdentityDefinitions, researchPowerPolicy: currentResearchPowerPolicy,
      founderResearchPower: 1, candidateCount: 1, rerollCooldownGameHours: 24,
      ranks: [{ rank: 1, researchPower: 1, monthlySalary: { min: 1, max: 1 }, hiringCostContentId: 'researcher/hire' }],
    }, costs)).toThrow('1 through 5');
    expect(() => createWorkforceCatalog({
      ...requiredIdentityDefinitions, researchPowerPolicy: currentResearchPowerPolicy,
      founderResearchPower: 1, candidateCount: 1, rerollCooldownGameHours: 24,
      ranks: [1, 2, 3, 4, 5].map((rank) => ({ rank: rank as 1 | 2 | 3 | 4 | 5, researchPower: 1, monthlySalary: { min: 1, max: 1 }, hiringCostContentId: 'researcher/hire' })),
    }, costs)).toThrow('Higher researcher ranks');
  });

  it('applies explicitly requested ranks only to the initial candidate draw', () => {
    const regular = createWorkforceState(catalog, () => 1);
    const guided = createWorkforceState(catalog, () => 1, [1]);
    const rerolled = rerollRecruitmentCandidates(guided, catalog, 24, () => 1);

    expect(regular.recruitment.candidates.map((candidate) => candidate.rank)).toEqual([5, 5]);
    expect(guided.recruitment.candidates.map((candidate) => candidate.rank)).toEqual([1, 5]);
    expect(rerolled.state.recruitment.candidates.map((candidate) => candidate.rank)).toEqual([5, 5]);
  });

  it('can preserve an explicitly guided rank during a tutorial-owned reroll', () => {
    const guided = createWorkforceState(catalog, () => 1, [1]);
    const rerolled = rerollRecruitmentCandidates(guided, catalog, 24, () => 1, [1]);

    expect(rerolled.state.recruitment.candidates.map((candidate) => candidate.rank)).toEqual([1, 5]);
  });

  it('keeps the founder outside rank, salary, seating, and furniture bonuses', () => {
    const state = createWorkforceState(catalog, () => 0);

    expect(state.founder).toEqual({ id: 'founder', researchPower: 1, displayName: '강도현', appearanceProfileId: 'founder-kang-dohyeon' });
    expect(getResearcherHiringCapacity(placedFacilities, facilities)).toBe(1);
    expect(getTotalResearchPower(state, placedFacilities, facilities, catalog.researchPowerPolicy)).toBe(1);
    expect(getTotalResearchPower(state, placedFacilities, facilities, catalog.researchPowerPolicy, 3)).toBe(4);
  });

  it('shows immutable candidates and allows a time-gated reroll', () => {
    const initial = createWorkforceState(catalog, () => 0);
    const tooEarly = rerollRecruitmentCandidates(initial, catalog, 23, () => 0.25);
    const rerolled = rerollRecruitmentCandidates(initial, catalog, 24, () => 0.25);

    expect(initial.recruitment.candidates).toHaveLength(2);
    expect(initial.recruitment.candidates[0]).toMatchObject({ rank: 1, researchPower: 1, monthlySalary: 320 });
    expect(tooEarly).toEqual(expect.objectContaining({ status: 'rejected', reason: 'recruitment-reroll-on-cooldown', state: initial }));
    expect(rerolled).toEqual(expect.objectContaining({ status: 'success', state: expect.objectContaining({ recruitment: expect.objectContaining({ nextRerollAtElapsedGameHours: 48 }) }) }));
    expect(rerolled.state.recruitment.candidates[0]).toMatchObject({ rank: 2, researchPower: 2, monthlySalary: 500 });
  });

  it('hires an identified candidate, immediately fills the vacant slot, and preserves rank and wage', () => {
    const initial = createWorkforceState(catalog, () => 0);
    const candidate = initial.recruitment.candidates[0]!;
    const hired = hireResearcher(initial, createCashState(150), catalog, placedFacilities, facilities, { candidateId: candidate.id, researcherId: 'researcher-1', date }, () => 1);

    expect(hired).toEqual(expect.objectContaining({ status: 'success', cash: expect.objectContaining({ current: 0 }), state: expect.objectContaining({ researchers: [expect.objectContaining({ id: 'researcher-1', rank: candidate.rank, monthlySalary: candidate.monthlySalary, assignment: null })] }) }));
    expect(hired.state.recruitment).toMatchObject({
      nextCandidateSequence: 3,
      candidates: [
        expect.objectContaining({ id: 'candidate-1' }),
        expect.objectContaining({ id: 'candidate-2', rank: 5 }),
      ],
    });
    expect(hireResearcher(hired.state, hired.cash, catalog, placedFacilities, facilities, { candidateId: initial.recruitment.candidates[1]!.id, researcherId: 'researcher-2', date }, () => 0))
      .toEqual(expect.objectContaining({ status: 'rejected', reason: 'researcher-hiring-capacity-reached' }));
    expect(getTotalMonthlyResearcherSalary(hired.state)).toBe(320);
  });

  it('atomically hires into an empty research seat or replaces its occupant', () => {
    const initial = createWorkforceState(catalog, () => 0);
    const candidate = initial.recruitment.candidates[0]!;
    const hired = hireResearcherAtSeat(initial, createCashState(150), catalog, placedFacilities, facilities, {
      candidateId: candidate.id,
      researcherId: 'researcher-1',
      seatItemId: 'seat-1',
      date,
    }, () => 1);

    expect(hired).toEqual(expect.objectContaining({
      status: 'success',
      cash: expect.objectContaining({ current: 0 }),
      state: expect.objectContaining({
        researchers: [expect.objectContaining({
          id: 'researcher-1',
          assignment: { seatItemId: 'seat-1' },
        })],
      }),
    }));
    expect(hired.state.recruitment.candidates).toHaveLength(catalog.candidateCount);

    const replacementCandidate = hired.state.recruitment.candidates[0]!;
    const insufficientCash = hireResearcherAtSeat(hired.state, createCashState(149), catalog, placedFacilities, facilities, {
      candidateId: replacementCandidate.id,
      researcherId: 'researcher-2',
      seatItemId: 'seat-1',
      date,
    }, () => 0);
    expect(insufficientCash).toEqual(expect.objectContaining({
      status: 'rejected',
      reason: 'insufficient-cash',
      state: hired.state,
      cash: createCashState(149),
    }));

    const occupied = hireResearcherAtSeat(hired.state, createCashState(150), catalog, placedFacilities, facilities, {
      candidateId: replacementCandidate.id,
      researcherId: 'researcher-2',
      seatItemId: 'seat-1',
      date,
    }, () => 0);
    expect(occupied).toEqual(expect.objectContaining({
      status: 'success',
      state: expect.objectContaining({
        researchers: [expect.objectContaining({
          id: 'researcher-2',
          assignment: { seatItemId: 'seat-1' },
        })],
      }),
      cash: expect.objectContaining({ current: 0 }),
    }));
    expect(occupied.state.researchers).not.toContainEqual(expect.objectContaining({ id: 'researcher-1' }));
    expect(occupied.state.recruitment.candidates).toHaveLength(catalog.candidateCount);
  });

  it('assigns a researcher to one valid seat, applies nearby furniture, and blocks removing the occupied seat', () => {
    const initial = createWorkforceState(catalog, () => 0);
    const hired = hireResearcher(initial, createCashState(150), catalog, placedFacilities, facilities, { candidateId: initial.recruitment.candidates[0]!.id, researcherId: 'researcher-1', date }, () => 0);
    const assigned = assignResearcherToSeat(hired.state, placedFacilities, facilities, { researcherId: 'researcher-1', seatItemId: 'seat-1' });

    expect(assigned).toEqual(expect.objectContaining({ status: 'success' }));
    expect(getTotalResearchPower(assigned.state, placedFacilities, facilities, catalog.researchPowerPolicy)).toBe(5);
    expect(assignResearcherToSeat(assigned.state, placedFacilities, facilities, { researcherId: 'researcher-1', seatItemId: 'seat-1' }))
      .toEqual(expect.objectContaining({ status: 'rejected', reason: 'researcher-already-assigned' }));
    const removedSeat = removePlacedInventoryItem(placedFacilities, createServerOperationsState(), assigned.state, facilities, { facilityId: 'home', itemId: 'seat-1' });
    expect(removedSeat).toEqual(expect.objectContaining({
      status: 'rejected',
      reason: 'research-seat-occupied',
      state: placedFacilities,
      workforce: assigned.state,
    }));
    expect(getTotalResearchPower(removedSeat.workforce, removedSeat.state, facilities, catalog.researchPowerPolicy)).toBe(5);
  });

  it('uses only the highest nearby furniture bonus and removes bonuses after furniture removal or range exit', () => {
    const initial = createWorkforceState(catalog, () => 0);
    const hired = hireResearcher(initial, createCashState(150), catalog, placedFacilities, facilities, { candidateId: initial.recruitment.candidates[0]!.id, researcherId: 'researcher-1', date }, () => 0);
    const assigned = assignResearcherToSeat(hired.state, placedFacilities, facilities, { researcherId: 'researcher-1', seatItemId: 'seat-1' });
    const withoutCoffee = { ...placedFacilities, facilities: [{ ...placedFacilities.facilities[0]!, placedItems: placedFacilities.facilities[0]!.placedItems.filter((item) => item.itemId !== 'coffee-1') }] };
    const sofaOutOfRange = { ...withoutCoffee, facilities: [{ ...withoutCoffee.facilities[0]!, placedItems: withoutCoffee.facilities[0]!.placedItems.map((item) => item.itemId === 'sofa-1' ? { ...item, origin: { x: 2, y: 0 } } : item) }] };

    expect(getTotalResearchPower(assigned.state, placedFacilities, facilities, catalog.researchPowerPolicy)).toBe(5);
    expect(getTotalResearchPower(assigned.state, withoutCoffee, facilities, catalog.researchPowerPolicy)).toBe(4);
    expect(getTotalResearchPower(assigned.state, sofaOutOfRange, facilities, catalog.researchPowerPolicy)).toBe(2);
  });

  it('derives per-researcher nearby furniture bonuses and the workforce total from one breakdown', () => {
    const initial = createWorkforceState(catalog, () => 0);
    const hired = hireResearcher(initial, createCashState(150), catalog, placedFacilities, facilities, {
      candidateId: initial.recruitment.candidates[0]!.id,
      researcherId: 'researcher-1',
      date,
    }, () => 0);
    const assigned = assignResearcherToSeat(hired.state, placedFacilities, facilities, {
      researcherId: 'researcher-1',
      seatItemId: 'seat-1',
    });

    const maximum = getWorkforceResearchPowerBreakdown(
      assigned.state,
      placedFacilities,
      facilities,
      catalog.researchPowerPolicy,
      4,
    );
    const sum = getWorkforceResearchPowerBreakdown(assigned.state, placedFacilities, facilities, {
      nearbyFurnitureBonusAggregation: 'sum',
      founderNearbyFurnitureBonus: 'excluded',
    }, 4);

    expect(maximum).toEqual({
      founder: { baseResearchPower: 1, nearbyFurnitureBonus: 0, totalResearchPower: 1 },
      companyPermanentBonus: 4,
      researchers: [{
        researcherId: 'researcher-1',
        assignedSeatItemId: 'seat-1',
        baseResearchPower: 1,
        nearbyFurnitureBonus: 3,
        totalResearchPower: 4,
      }],
      totalResearchPower: 9,
    });
    expect(sum.researchers[0]).toMatchObject({ nearbyFurnitureBonus: 5, totalResearchPower: 6 });
    expect(sum.totalResearchPower).toBe(11);
    expect(getTotalResearchPower(
      assigned.state,
      placedFacilities,
      facilities,
      catalog.researchPowerPolicy,
      4,
    )).toBe(maximum.totalResearchPower);
  });

  it('removes researcher furniture boosts after removal, range exit, unassignment, or dismissal', () => {
    const initial = createWorkforceState(catalog, () => 0);
    const hired = hireResearcher(initial, createCashState(150), catalog, placedFacilities, facilities, {
      candidateId: initial.recruitment.candidates[0]!.id,
      researcherId: 'researcher-1',
      date,
    }, () => 0);
    const assigned = assignResearcherToSeat(hired.state, placedFacilities, facilities, {
      researcherId: 'researcher-1',
      seatItemId: 'seat-1',
    }).state;
    const withoutBonusFurniture = {
      ...placedFacilities,
      facilities: [{
        ...placedFacilities.facilities[0]!,
        placedItems: placedFacilities.facilities[0]!.placedItems.filter((item) => item.definitionId === 'research-seat'),
      }],
    };
    const outOfRange = {
      ...withoutBonusFurniture,
      facilities: [{
        ...withoutBonusFurniture.facilities[0]!,
        placedItems: [
          ...withoutBonusFurniture.facilities[0]!.placedItems,
          { itemId: 'sofa-far', definitionId: 'sofa', origin: { x: 2, y: 0 }, orientation: 'o000' as const, placementPolicy: 'player-managed' as const },
        ],
      }],
    };
    const unassigned = {
      ...assigned,
      researchers: assigned.researchers.map((researcher) => ({ ...researcher, assignment: null })),
    };
    const dismissed = dismissResearcher(assigned, { researcherId: 'researcher-1', confirmed: true });

    expect(getWorkforceResearchPowerBreakdown(
      assigned,
      withoutBonusFurniture,
      facilities,
      catalog.researchPowerPolicy,
    ).researchers[0]).toMatchObject({ nearbyFurnitureBonus: 0, totalResearchPower: 1 });
    expect(getWorkforceResearchPowerBreakdown(
      assigned,
      outOfRange,
      facilities,
      catalog.researchPowerPolicy,
    ).researchers[0]).toMatchObject({ nearbyFurnitureBonus: 0, totalResearchPower: 1 });
    expect(getWorkforceResearchPowerBreakdown(
      unassigned,
      placedFacilities,
      facilities,
      catalog.researchPowerPolicy,
    ).researchers[0]).toMatchObject({ assignedSeatItemId: null, nearbyFurnitureBonus: 0, totalResearchPower: 0 });
    expect(getWorkforceResearchPowerBreakdown(
      dismissed.state,
      placedFacilities,
      facilities,
      catalog.researchPowerPolicy,
    ).researchers).toEqual([]);
  });

  it('uses the minimum Euclidean distance between occupied tile centers with an inclusive boundary', () => {
    const distanceCatalog = createFacilityCatalog({
      facilities: [{
        id: 'home',
        visualKey: 'home',
        monthlyRent: 0,
        floorTiles: Array.from({ length: 36 }, (_, index) => ({ x: index % 6, y: Math.floor(index / 6) })),
      }],
      inventoryItems: [
        { id: 'wide-seat', kind: 'furniture', visualKey: 'wide-seat', footprint: { width: 2, height: 1 }, workforceEffect: { type: 'research-seat' } },
        { id: 'wide-bonus', kind: 'furniture', visualKey: 'wide-bonus', footprint: { width: 2, height: 1 }, workforceEffect: { type: 'research-bonus', rangeTiles: 3, researchPowerBonus: 2, distance: 'euclidean' } },
      ],
    }, costs);
    const initial = createWorkforceState(catalog, () => 0);
    const createAssignedState = (bonusOrigin: { readonly x: number; readonly y: number }) => {
      const facilityState = {
        facilities: [{ id: 'home', definitionId: 'home', placedItems: [
          { itemId: 'seat-wide', definitionId: 'wide-seat', origin: { x: 0, y: 0 }, orientation: 'o000' as const, placementPolicy: 'player-managed' as const },
          { itemId: 'bonus-wide', definitionId: 'wide-bonus', origin: bonusOrigin, orientation: 'o000' as const, placementPolicy: 'player-managed' as const },
        ] }],
        inventory: [],
      };
      const hired = hireResearcher(initial, createCashState(150), catalog, facilityState, distanceCatalog, {
        candidateId: initial.recruitment.candidates[0]!.id,
        researcherId: 'researcher-euclidean',
        date,
      }, () => 0);
      const assigned = assignResearcherToSeat(hired.state, facilityState, distanceCatalog, {
        researcherId: 'researcher-euclidean',
        seatItemId: 'seat-wide',
      });
      return { facilityState, workforce: assigned.state };
    };

    const diagonal = createAssignedState({ x: 3, y: 2 });
    const boundary = createAssignedState({ x: 4, y: 0 });
    const outside = createAssignedState({ x: 4, y: 1 });

    // Closest footprint tiles are offset by (2, 2): Euclidean sqrt(8) <= 3, while Manhattan 4 > 3.
    expect(getTotalResearchPower(diagonal.workforce, diagonal.facilityState, distanceCatalog, catalog.researchPowerPolicy)).toBe(4);
    // Closest footprint tiles are exactly three tile centers apart, so the range boundary is included.
    expect(getTotalResearchPower(boundary.workforce, boundary.facilityState, distanceCatalog, catalog.researchPowerPolicy)).toBe(4);
    expect(getTotalResearchPower(outside.workforce, outside.facilityState, distanceCatalog, catalog.researchPowerPolicy)).toBe(2);
  });

  it('rejects persisted researcher assignments whose seat reference is missing or is not a research seat', () => {
    const base = createWorkforceState(catalog, () => 0);
    const researcher = {
      id: 'researcher-invalid-assignment',
      displayName: '서윤아',
      appearanceProfileId: 'researcher-seo-yuna',
      rank: 1 as const,
      researchPower: 1,
      monthlySalary: 320,
      assignment: { seatItemId: 'missing-seat' },
    };

    expect(() => getTotalResearchPower(
      { ...base, researchers: [researcher] },
      placedFacilities,
      facilities,
      catalog.researchPowerPolicy,
    )).toThrow("Invalid researcher seat assignment 'researcher-invalid-assignment:missing-seat'.");

    expect(() => getTotalResearchPower(
      { ...base, researchers: [{ ...researcher, assignment: { seatItemId: 'sofa-1' } }] },
      placedFacilities,
      facilities,
      catalog.researchPowerPolicy,
    )).toThrow("Invalid researcher seat assignment 'researcher-invalid-assignment:sofa-1'.");
  });

  it('uses the configured nearby-furniture aggregation policy', () => {
    const initial = createWorkforceState(catalog, () => 0);
    const hired = hireResearcher(initial, createCashState(150), catalog, placedFacilities, facilities, { candidateId: initial.recruitment.candidates[0]!.id, researcherId: 'researcher-1', date }, () => 0);
    const assigned = assignResearcherToSeat(hired.state, placedFacilities, facilities, { researcherId: 'researcher-1', seatItemId: 'seat-1' });

    expect(getTotalResearchPower(assigned.state, placedFacilities, facilities, {
      nearbyFurnitureBonusAggregation: 'sum',
      founderNearbyFurnitureBonus: 'excluded',
    })).toBe(7);
  });

  it('uses the configured founder-workstation eligibility policy', () => {
    const state = createWorkforceState(catalog, () => 0);

    expect(getTotalResearchPower(state, founderWorkstationFacilities, facilities, {
      nearbyFurnitureBonusAggregation: 'maximum',
      founderNearbyFurnitureBonus: 'founder-workstation',
    })).toBe(4);
  });

  it('rejects insufficient hiring cash and atomically replaces the researcher on an occupied seat', () => {
    const initial = createWorkforceState(catalog, () => 0);
    const twoSeats = { facilities: [{ id: 'home', definitionId: 'home', placedItems: [
      { itemId: 'seat-1', definitionId: 'research-seat', origin: { x: 0, y: 0 }, orientation: 'o000' as const, placementPolicy: 'player-managed' as const },
      { itemId: 'seat-2', definitionId: 'research-seat', origin: { x: 1, y: 0 }, orientation: 'o000' as const, placementPolicy: 'player-managed' as const },
    ] }], inventory: [] };
    expect(hireResearcher(initial, createCashState(149), catalog, twoSeats, facilities, { candidateId: initial.recruitment.candidates[0]!.id, researcherId: 'researcher-1', date }, () => 0))
      .toEqual(expect.objectContaining({ status: 'rejected', reason: 'insufficient-cash', state: initial }));
    const first = hireResearcher(initial, createCashState(300), catalog, twoSeats, facilities, { candidateId: initial.recruitment.candidates[0]!.id, researcherId: 'researcher-1', date }, () => 0);
    const second = hireResearcher(first.state, first.cash, catalog, twoSeats, facilities, { candidateId: initial.recruitment.candidates[1]!.id, researcherId: 'researcher-2', date }, () => 0);
    const assigned = assignResearcherToSeat(second.state, twoSeats, facilities, { researcherId: 'researcher-1', seatItemId: 'seat-1' });

    expect(assignResearcherToSeat(assigned.state, twoSeats, facilities, { researcherId: 'researcher-2', seatItemId: 'seat-1' }))
      .toEqual(expect.objectContaining({ status: 'success', state: expect.objectContaining({ researchers: [
        expect.objectContaining({ id: 'researcher-1', assignment: null }),
        expect.objectContaining({ id: 'researcher-2', assignment: { seatItemId: 'seat-1' } }),
      ] }) }));
    expect(assignResearcherToSeat(assigned.state, twoSeats, facilities, { researcherId: 'researcher-1', seatItemId: 'seat-2' }))
      .toEqual(expect.objectContaining({ status: 'rejected', reason: 'researcher-already-assigned' }));
    expect(hireResearcher(initial, createCashState(150), catalog, twoSeats, facilities, { candidateId: initial.recruitment.candidates[0]!.id, researcherId: 'founder', date }, () => 0))
      .toEqual(expect.objectContaining({ status: 'rejected', reason: 'researcher-id-already-used' }));
  });

  it('requires confirmation before dismissing a researcher and never exposes the founder to dismissal', () => {
    const initial = createWorkforceState(catalog, () => 0);
    const hired = hireResearcher(initial, createCashState(150), catalog, placedFacilities, facilities, { candidateId: initial.recruitment.candidates[0]!.id, researcherId: 'researcher-1', date }, () => 0);

    expect(dismissResearcher(hired.state, { researcherId: 'researcher-1', confirmed: false })).toEqual(expect.objectContaining({ status: 'confirmation-required' }));
    expect(dismissResearcher(hired.state, { researcherId: 'researcher-1', confirmed: true })).toEqual(expect.objectContaining({ status: 'success', state: expect.objectContaining({ researchers: [] }) }));
    expect(dismissResearcher(hired.state, { researcherId: 'founder', confirmed: true })).toEqual(expect.objectContaining({ status: 'rejected', reason: 'founder-cannot-be-dismissed' }));
  });

  it('dismisses a researcher only through the research seat they occupy', () => {
    const initial = createWorkforceState(catalog, () => 0);
    const hired = hireResearcherAtSeat(initial, createCashState(150), catalog, placedFacilities, facilities, {
      candidateId: initial.recruitment.candidates[0]!.id,
      researcherId: 'researcher-1',
      seatItemId: 'seat-1',
      date,
    }, () => 0);

    expect(dismissResearcherAtSeat(hired.state, placedFacilities, facilities, {
      researcherId: 'researcher-1',
      seatItemId: 'missing-seat',
      confirmed: true,
    })).toEqual(expect.objectContaining({ status: 'rejected', reason: 'invalid-research-seat' }));
    expect(dismissResearcherAtSeat(hired.state, placedFacilities, facilities, {
      researcherId: 'researcher-1',
      seatItemId: 'seat-1',
      confirmed: false,
    })).toEqual(expect.objectContaining({ status: 'confirmation-required' }));
    expect(dismissResearcherAtSeat(hired.state, placedFacilities, facilities, {
      researcherId: 'researcher-1',
      seatItemId: 'seat-1',
      confirmed: true,
    })).toEqual(expect.objectContaining({ status: 'success', state: expect.objectContaining({ researchers: [] }) }));
  });

});
