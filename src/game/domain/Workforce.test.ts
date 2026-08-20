import { describe, expect, it } from 'vitest';
import { createCashState } from './Cash';
import { createCostCatalog } from './CostCatalog';
import { createFacilityCatalog, placeInventoryItem, releaseFacility, removePlacedInventoryItem } from './Facilities';
import { createServerOperationsState } from './ServerOperations';
import {
  assignResearcherToSeat,
  createWorkforceCatalog,
  createWorkforceState,
  dismissResearcher,
  getResearcherHiringCapacity,
  getTotalMonthlyResearcherSalary,
  getTotalResearchPower,
  hireResearcher,
  rerollRecruitmentCandidates,
  unassignResearchersFromSeatItems,
  type ResearcherRank,
} from './Workforce';

const date = { year: 2026, month: 1, day: 3, weekday: 'saturday' } as const;
const costs = createCostCatalog([{ contentId: 'researcher/hire', amount: 150 }]);
const facilities = createFacilityCatalog({
  facilities: [
    { id: 'home', visualKey: 'home', releasable: false, monthlyRent: 0, floorTiles: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }] },
    { id: 'office', visualKey: 'office', releasable: true, monthlyRent: 0, floorTiles: [{ x: 0, y: 0 }] },
  ],
  inventoryItems: [
    { id: 'research-seat', kind: 'furniture', visualKey: 'seat', footprint: { width: 1, height: 1 }, workforceEffect: { type: 'research-seat' } },
    { id: 'sofa', kind: 'furniture', visualKey: 'sofa', footprint: { width: 1, height: 1 }, workforceEffect: { type: 'research-bonus', rangeTiles: 1, researchPowerBonus: 2, distance: 'manhattan' } },
    { id: 'coffee-machine', kind: 'furniture', visualKey: 'coffee-machine', footprint: { width: 1, height: 1 }, workforceEffect: { type: 'research-bonus', rangeTiles: 2, researchPowerBonus: 3, distance: 'manhattan' } },
  ],
}, costs);
const catalog = createWorkforceCatalog({
  founderResearchPower: 1,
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
    { itemId: 'seat-1', definitionId: 'research-seat', origin: { x: 0, y: 0 }, orientation: 'o000' as const },
    { itemId: 'sofa-1', definitionId: 'sofa', origin: { x: 1, y: 0 }, orientation: 'o000' as const },
    { itemId: 'coffee-1', definitionId: 'coffee-machine', origin: { x: 2, y: 0 }, orientation: 'o000' as const },
  ] }],
  inventory: [],
};

describe('workforce', () => {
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
    });
    expect(hired.state.researchers[0]).toMatchObject({ displayName: '서윤아', appearanceProfileId: 'researcher-seo-yuna' });
  });

  it('never pairs a female or male name with an appearance from the other gender pool', () => {
    const genderCatalog = createWorkforceCatalog({
      founderResearchPower: 1,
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
    const randomValues = [0, 0, 0.999999, 0, 0, 0];
    const candidates = createWorkforceState(genderCatalog, () => randomValues.shift() ?? 0).recruitment.candidates;

    expect(candidates).toEqual([
      expect.objectContaining({ displayName: '서윤아', appearanceProfileId: 'female-b' }),
      expect.objectContaining({ displayName: '김태오', appearanceProfileId: 'male-a' }),
    ]);
  });

  it('rejects names whose gender has no compatible appearance profile', () => {
    expect(() => createWorkforceCatalog({
      founderResearchPower: 1,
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

  it('requires all five ranks with strictly increasing research power', () => {
    expect(() => createWorkforceCatalog({
      founderResearchPower: 0, candidateCount: 1, rerollCooldownGameHours: 24,
      ranks: [1, 2, 3, 4, 5].map((rank) => ({ rank: rank as 1 | 2 | 3 | 4 | 5, researchPower: rank, monthlySalary: { min: 1, max: 1 }, hiringCostContentId: 'researcher/hire' })),
    }, costs)).toThrow('Invalid founder');
    expect(() => createWorkforceCatalog({
      founderResearchPower: 1, candidateCount: 1, rerollCooldownGameHours: 24,
      ranks: [{ rank: 1, researchPower: 1, monthlySalary: { min: 1, max: 1 }, hiringCostContentId: 'researcher/hire' }],
    }, costs)).toThrow('1 through 5');
    expect(() => createWorkforceCatalog({
      founderResearchPower: 1, candidateCount: 1, rerollCooldownGameHours: 24,
      ranks: [1, 2, 3, 4, 5].map((rank) => ({ rank: rank as 1 | 2 | 3 | 4 | 5, researchPower: 1, monthlySalary: { min: 1, max: 1 }, hiringCostContentId: 'researcher/hire' })),
    }, costs)).toThrow('Higher researcher ranks');
  });

  it('guarantees configured ranks only for the initial candidates and freezes the copied configuration', () => {
    const guaranteedInitialCandidateRanks: ResearcherRank[] = [1];
    const guaranteedCatalog = createWorkforceCatalog({
      founderResearchPower: 1,
      candidateCount: 3,
      rerollCooldownGameHours: 24,
      guaranteedInitialCandidateRanks,
      ranks: [1, 2, 3, 4, 5].map((rank) => ({
        rank: rank as ResearcherRank,
        researchPower: rank,
        monthlySalary: { min: rank * 100, max: rank * 100 },
        hiringCostContentId: 'researcher/hire',
      })),
    }, costs);

    guaranteedInitialCandidateRanks[0] = 5;
    const initial = createWorkforceState(guaranteedCatalog, () => 0.999999);
    const rerolled = rerollRecruitmentCandidates(initial, guaranteedCatalog, 24, () => 0.999999);

    expect(guaranteedCatalog.guaranteedInitialCandidateRanks).toEqual([1]);
    expect(Object.isFrozen(guaranteedCatalog.guaranteedInitialCandidateRanks)).toBe(true);
    expect(initial.recruitment.candidates.map((candidate) => candidate.rank)).toEqual([1, 5, 5]);
    expect(rerolled.state.recruitment.candidates.map((candidate) => candidate.rank)).toEqual([5, 5, 5]);
  });

  it('rejects an invalid guaranteed initial candidate rank configuration', () => {
    const ranks = [1, 2, 3, 4, 5].map((rank) => ({
      rank: rank as ResearcherRank,
      researchPower: rank,
      monthlySalary: { min: 100, max: 100 },
      hiringCostContentId: 'researcher/hire',
    }));

    expect(() => createWorkforceCatalog({
      founderResearchPower: 1,
      candidateCount: 1,
      rerollCooldownGameHours: 24,
      guaranteedInitialCandidateRanks: [1, 2],
      ranks,
    }, costs)).toThrow('guaranteed initial candidate ranks');
    expect(() => createWorkforceCatalog({
      founderResearchPower: 1,
      candidateCount: 1,
      rerollCooldownGameHours: 24,
      guaranteedInitialCandidateRanks: [0 as ResearcherRank],
      ranks,
    }, costs)).toThrow('guaranteed initial candidate ranks');
  });

  it('keeps the founder outside rank, salary, seating, and furniture bonuses', () => {
    const state = createWorkforceState(catalog, () => 0);

    expect(state.founder).toEqual({ id: 'founder', researchPower: 1, displayName: '강도현', appearanceProfileId: 'founder-kang-dohyeon' });
    expect(getResearcherHiringCapacity(placedFacilities, facilities)).toBe(1);
    expect(getTotalResearchPower(state, placedFacilities, facilities)).toBe(1);
    expect(getTotalResearchPower(state, placedFacilities, facilities, 3)).toBe(4);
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

  it('hires an identified candidate only within placed-seat capacity and preserves its rank and wage', () => {
    const initial = createWorkforceState(catalog, () => 0);
    const candidate = initial.recruitment.candidates[0]!;
    const hired = hireResearcher(initial, createCashState(150), catalog, placedFacilities, facilities, { candidateId: candidate.id, researcherId: 'researcher-1', date });

    expect(hired).toEqual(expect.objectContaining({ status: 'success', cash: expect.objectContaining({ current: 0 }), state: expect.objectContaining({ researchers: [expect.objectContaining({ id: 'researcher-1', rank: candidate.rank, monthlySalary: candidate.monthlySalary, assignment: null })] }) }));
    expect(hireResearcher(hired.state, hired.cash, catalog, placedFacilities, facilities, { candidateId: initial.recruitment.candidates[1]!.id, researcherId: 'researcher-2', date }))
      .toEqual(expect.objectContaining({ status: 'rejected', reason: 'researcher-hiring-capacity-reached' }));
    expect(getTotalMonthlyResearcherSalary(hired.state)).toBe(320);
  });

  it('assigns a researcher to one valid seat, applies nearby furniture only while assigned, and unassigns it when the seat disappears', () => {
    const initial = createWorkforceState(catalog, () => 0);
    const hired = hireResearcher(initial, createCashState(150), catalog, placedFacilities, facilities, { candidateId: initial.recruitment.candidates[0]!.id, researcherId: 'researcher-1', date });
    const assigned = assignResearcherToSeat(hired.state, placedFacilities, facilities, { researcherId: 'researcher-1', seatItemId: 'seat-1' });

    expect(assigned).toEqual(expect.objectContaining({ status: 'success' }));
    expect(getTotalResearchPower(assigned.state, placedFacilities, facilities)).toBe(5);
    expect(assignResearcherToSeat(assigned.state, placedFacilities, facilities, { researcherId: 'researcher-1', seatItemId: 'seat-1' }))
      .toEqual(expect.objectContaining({ status: 'rejected', reason: 'researcher-already-assigned' }));
    const removedSeat = removePlacedInventoryItem(placedFacilities, createServerOperationsState(), assigned.state, { facilityId: 'home', itemId: 'seat-1' });
    expect(removedSeat).toEqual(expect.objectContaining({ status: 'success', workforce: expect.objectContaining({ researchers: [expect.objectContaining({ assignment: null })] }) }));
    expect(getTotalResearchPower(removedSeat.workforce, removedSeat.state, facilities)).toBe(1);
    const restoredSeat = placeInventoryItem(removedSeat.state, facilities, { itemId: 'seat-1', facilityId: 'home', origin: { x: 0, y: 0 } });
    const reassigned = assignResearcherToSeat(removedSeat.workforce, restoredSeat.state, facilities, { researcherId: 'researcher-1', seatItemId: 'seat-1' });
    expect(getTotalResearchPower(reassigned.state, restoredSeat.state, facilities)).toBe(5);
    expect(unassignResearchersFromSeatItems(assigned.state, ['seat-1']).researchers[0]!.assignment).toBeNull();
  });

  it('uses only the highest nearby furniture bonus and removes bonuses after furniture removal or range exit', () => {
    const initial = createWorkforceState(catalog, () => 0);
    const hired = hireResearcher(initial, createCashState(150), catalog, placedFacilities, facilities, { candidateId: initial.recruitment.candidates[0]!.id, researcherId: 'researcher-1', date });
    const assigned = assignResearcherToSeat(hired.state, placedFacilities, facilities, { researcherId: 'researcher-1', seatItemId: 'seat-1' });
    const withoutCoffee = { ...placedFacilities, facilities: [{ ...placedFacilities.facilities[0]!, placedItems: placedFacilities.facilities[0]!.placedItems.filter((item) => item.itemId !== 'coffee-1') }] };
    const sofaOutOfRange = { ...withoutCoffee, facilities: [{ ...withoutCoffee.facilities[0]!, placedItems: withoutCoffee.facilities[0]!.placedItems.map((item) => item.itemId === 'sofa-1' ? { ...item, origin: { x: 2, y: 0 } } : item) }] };

    expect(getTotalResearchPower(assigned.state, placedFacilities, facilities)).toBe(5);
    expect(getTotalResearchPower(assigned.state, withoutCoffee, facilities)).toBe(4);
    expect(getTotalResearchPower(assigned.state, sofaOutOfRange, facilities)).toBe(2);
  });

  it('rejects insufficient hiring cash and a second researcher on an occupied seat', () => {
    const initial = createWorkforceState(catalog, () => 0);
    const twoSeats = { facilities: [{ id: 'home', definitionId: 'home', placedItems: [
      { itemId: 'seat-1', definitionId: 'research-seat', origin: { x: 0, y: 0 }, orientation: 'o000' as const },
      { itemId: 'seat-2', definitionId: 'research-seat', origin: { x: 1, y: 0 }, orientation: 'o000' as const },
    ] }], inventory: [] };
    expect(hireResearcher(initial, createCashState(149), catalog, twoSeats, facilities, { candidateId: initial.recruitment.candidates[0]!.id, researcherId: 'researcher-1', date }))
      .toEqual(expect.objectContaining({ status: 'rejected', reason: 'insufficient-cash', state: initial }));
    const first = hireResearcher(initial, createCashState(300), catalog, twoSeats, facilities, { candidateId: initial.recruitment.candidates[0]!.id, researcherId: 'researcher-1', date });
    const second = hireResearcher(first.state, first.cash, catalog, twoSeats, facilities, { candidateId: initial.recruitment.candidates[1]!.id, researcherId: 'researcher-2', date });
    const assigned = assignResearcherToSeat(second.state, twoSeats, facilities, { researcherId: 'researcher-1', seatItemId: 'seat-1' });

    expect(assignResearcherToSeat(assigned.state, twoSeats, facilities, { researcherId: 'researcher-2', seatItemId: 'seat-1' }))
      .toEqual(expect.objectContaining({ status: 'rejected', reason: 'research-seat-already-assigned' }));
    expect(assignResearcherToSeat(assigned.state, twoSeats, facilities, { researcherId: 'researcher-1', seatItemId: 'seat-2' }))
      .toEqual(expect.objectContaining({ status: 'rejected', reason: 'researcher-already-assigned' }));
    expect(hireResearcher(initial, createCashState(150), catalog, twoSeats, facilities, { candidateId: initial.recruitment.candidates[0]!.id, researcherId: 'founder', date }))
      .toEqual(expect.objectContaining({ status: 'rejected', reason: 'researcher-id-already-used' }));
  });

  it('requires confirmation before dismissing a researcher and never exposes the founder to dismissal', () => {
    const initial = createWorkforceState(catalog, () => 0);
    const hired = hireResearcher(initial, createCashState(150), catalog, placedFacilities, facilities, { candidateId: initial.recruitment.candidates[0]!.id, researcherId: 'researcher-1', date });

    expect(dismissResearcher(hired.state, { researcherId: 'researcher-1', confirmed: false })).toEqual(expect.objectContaining({ status: 'confirmation-required' }));
    expect(dismissResearcher(hired.state, { researcherId: 'researcher-1', confirmed: true })).toEqual(expect.objectContaining({ status: 'success', state: expect.objectContaining({ researchers: [] }) }));
    expect(dismissResearcher(hired.state, { researcherId: 'founder', confirmed: true })).toEqual(expect.objectContaining({ status: 'rejected', reason: 'founder-cannot-be-dismissed' }));
  });

  it('keeps a researcher and assignment unchanged when release is blocked by placed equipment', () => {
    const initial = createWorkforceState(catalog, () => 0);
    const officeFacilities = {
      facilities: [
        { id: 'home', definitionId: 'home', placedItems: [] },
        { id: 'office-1', definitionId: 'office', placedItems: [{ itemId: 'seat-office', definitionId: 'research-seat', origin: { x: 0, y: 0 }, orientation: 'o000' as const }] },
      ],
      inventory: [],
    };
    const hired = hireResearcher(initial, createCashState(150), catalog, officeFacilities, facilities, { candidateId: initial.recruitment.candidates[0]!.id, researcherId: 'researcher-1', date });
    const assigned = assignResearcherToSeat(hired.state, officeFacilities, facilities, { researcherId: 'researcher-1', seatItemId: 'seat-office' });
    const released = releaseFacility(officeFacilities, createServerOperationsState(), assigned.state, facilities, { facilityId: 'office-1', confirmed: true });

    expect(released).toEqual(expect.objectContaining({
      status: 'rejected',
      reason: 'facility-has-placed-equipment',
      workforce: expect.objectContaining({ researchers: [expect.objectContaining({ id: 'researcher-1', assignment: { seatItemId: 'seat-office' } })] }),
    }));
  });
});
