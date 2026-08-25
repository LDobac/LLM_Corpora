import { CashChangeReason, attemptContentExpense, type CashState } from './Cash';
import {
  getOrientedFootprint,
  isWithinEuclideanTileRange,
  type FacilityCatalog,
  type FacilityManagementState,
  type InventoryItemDefinition,
  type PlacedInventoryItemState,
  type TileFootprint,
} from './Facilities';
import type { GameDate } from './GameTime';
import type { CostCatalog } from './CostCatalog';

export const RESEARCHER_RANKS = [1, 2, 3, 4, 5] as const;
export const FOUNDER_PERSON_ID = 'founder' as const;
export type ResearcherRank = typeof RESEARCHER_RANKS[number];
export type ResearcherGender = 'female' | 'male';

export interface ResearcherIdentityDefinition {
  readonly displayName: string;
  readonly gender: ResearcherGender;
}

export interface ResearcherAppearanceProfileDefinition {
  readonly id: string;
  readonly gender: ResearcherGender;
}

export interface ResearcherRankDefinition {
  readonly rank: ResearcherRank;
  readonly researchPower: number;
  readonly monthlySalary: { readonly min: number; readonly max: number };
  readonly hiringCostContentId: string;
}

export type NearbyFurnitureBonusAggregation = 'maximum' | 'sum';
export type FounderNearbyFurnitureBonus = 'excluded' | 'founder-workstation';

export interface WorkforceResearchPowerPolicy {
  readonly nearbyFurnitureBonusAggregation: NearbyFurnitureBonusAggregation;
  readonly founderNearbyFurnitureBonus: FounderNearbyFurnitureBonus;
}

export interface ResearcherResearchPowerBreakdown {
  readonly researcherId: string;
  readonly assignedSeatItemId: string | null;
  readonly baseResearchPower: number;
  readonly nearbyFurnitureBonus: number;
  readonly totalResearchPower: number;
}

export interface WorkforceResearchPowerBreakdown {
  readonly founder: {
    readonly baseResearchPower: number;
    readonly nearbyFurnitureBonus: number;
    readonly totalResearchPower: number;
  };
  readonly companyPermanentBonus: number;
  readonly researchers: readonly ResearcherResearchPowerBreakdown[];
  readonly totalResearchPower: number;
}

export interface WorkforceCatalog {
  readonly costs: CostCatalog;
  readonly founderResearchPower: number;
  readonly founderIdentity: { readonly displayName: string; readonly appearanceProfileId: string };
  readonly researchPowerPolicy: WorkforceResearchPowerPolicy;
  readonly researcherIdentities: readonly ResearcherIdentityDefinition[];
  readonly researcherAppearanceProfiles: readonly ResearcherAppearanceProfileDefinition[];
  readonly candidateCount: number;
  readonly rerollCooldownGameHours: number;
  readonly ranksByRank: Readonly<Record<ResearcherRank, ResearcherRankDefinition>>;
}

export interface RecruitmentCandidate {
  readonly id: string;
  readonly displayName: string;
  readonly appearanceProfileId: string;
  readonly rank: ResearcherRank;
  readonly researchPower: number;
  readonly monthlySalary: number;
  readonly hiringCostContentId: string;
}

export interface ResearcherState {
  readonly id: string;
  readonly displayName: string;
  readonly appearanceProfileId: string;
  readonly rank: ResearcherRank;
  readonly researchPower: number;
  readonly monthlySalary: number;
  readonly assignment: { readonly seatItemId: string } | null;
}

export interface WorkforceState {
  readonly founder: {
    readonly id: typeof FOUNDER_PERSON_ID;
    readonly researchPower: number;
    readonly displayName: string;
    readonly appearanceProfileId: string;
  };
  readonly researchers: readonly ResearcherState[];
  readonly recruitment: {
    readonly candidates: readonly RecruitmentCandidate[];
    readonly nextRerollAtElapsedGameHours: number;
    readonly nextCandidateSequence: number;
  };
}

export type WorkforceResult =
  | { readonly status: 'success'; readonly state: WorkforceState }
  | { readonly status: 'rejected'; readonly reason: string; readonly state: WorkforceState }
  | { readonly status: 'confirmation-required'; readonly state: WorkforceState };

export type WorkforceCashResult =
  | { readonly status: 'success'; readonly state: WorkforceState; readonly cash: CashState }
  | { readonly status: 'rejected'; readonly reason: string; readonly state: WorkforceState; readonly cash: CashState };

export function createWorkforceCatalog(input: {
  readonly founderResearchPower: number;
  readonly founderIdentity: { readonly displayName: string; readonly appearanceProfileId: string };
  readonly researchPowerPolicy: WorkforceResearchPowerPolicy;
  readonly researcherIdentities: readonly ResearcherIdentityDefinition[];
  readonly researcherAppearanceProfiles: readonly ResearcherAppearanceProfileDefinition[];
  readonly candidateCount: number;
  readonly rerollCooldownGameHours: number;
  readonly ranks: readonly ResearcherRankDefinition[];
}, costs: CostCatalog): WorkforceCatalog {
  if (!Number.isFinite(input.founderResearchPower) || input.founderResearchPower <= 0) throw new Error('Invalid founder research power.');
  if (!Number.isInteger(input.candidateCount) || input.candidateCount <= 0) throw new Error('Invalid recruitment candidate count.');
  if (!Number.isInteger(input.rerollCooldownGameHours) || input.rerollCooldownGameHours <= 0) throw new Error('Invalid recruitment reroll cooldown.');
  if (!isResearchPowerPolicy(input.researchPowerPolicy)) throw new Error('Invalid research power policy.');
  const founderIdentity = input.founderIdentity;
  if (founderIdentity === undefined || founderIdentity.displayName.trim() === '' || founderIdentity.appearanceProfileId.trim() === '') throw new Error('Invalid founder identity.');
  if (!Array.isArray(input.researcherIdentities) || input.researcherIdentities.length === 0) {
    throw new Error('Invalid or duplicate researcher identity.');
  }
  const researcherIdentities = input.researcherIdentities.map((identity) => ({ ...identity }));
  if (researcherIdentities.length === 0
    || researcherIdentities.some((identity) => identity.displayName.trim() === '' || !isResearcherGender(identity.gender))
    || new Set(researcherIdentities.map((identity) => identity.displayName)).size !== researcherIdentities.length) {
    throw new Error('Invalid or duplicate researcher identity.');
  }
  if (!Array.isArray(input.researcherAppearanceProfiles) || input.researcherAppearanceProfiles.length === 0) {
    throw new Error('Invalid or duplicate researcher appearance profile.');
  }
  const researcherAppearanceProfiles = input.researcherAppearanceProfiles.map((profile) => ({ ...profile }));
  if (researcherAppearanceProfiles.length === 0
    || researcherAppearanceProfiles.some((profile) => profile.id.trim() === '' || !isResearcherGender(profile.gender))
    || new Set(researcherAppearanceProfiles.map((profile) => profile.id)).size !== researcherAppearanceProfiles.length) {
    throw new Error('Invalid or duplicate researcher appearance profile.');
  }
  if (researcherIdentities.some((identity) => !researcherAppearanceProfiles.some((profile) => profile.gender === identity.gender))) {
    throw new Error('Every researcher identity gender requires a compatible appearance profile.');
  }
  const ranksByRank = {} as Record<ResearcherRank, ResearcherRankDefinition>;
  for (const definition of input.ranks) {
    if (!isResearcherRank(definition.rank) || ranksByRank[definition.rank] !== undefined) throw new Error('Invalid or duplicate researcher rank.');
    if (!Number.isFinite(definition.researchPower) || definition.researchPower <= 0) throw new Error(`Invalid research power for rank ${definition.rank}.`);
    if (!Number.isFinite(definition.monthlySalary.min) || !Number.isFinite(definition.monthlySalary.max) || definition.monthlySalary.min <= 0 || definition.monthlySalary.max < definition.monthlySalary.min) throw new Error(`Invalid salary range for rank ${definition.rank}.`);
    if (costs.amountsByContentId[definition.hiringCostContentId] === undefined) throw new Error(`Missing hiring cost for rank ${definition.rank}.`);
    ranksByRank[definition.rank] = Object.freeze({ ...definition, monthlySalary: Object.freeze({ ...definition.monthlySalary }) });
  }
  for (const [index, rank] of RESEARCHER_RANKS.entries()) {
    const definition = ranksByRank[rank];
    if (definition === undefined) {
      throw new Error(`Researcher ranks ${RESEARCHER_RANKS[0]} through ${RESEARCHER_RANKS[RESEARCHER_RANKS.length - 1]} are required.`);
    }
    const previousRank = RESEARCHER_RANKS[index - 1];
    const previous = previousRank === undefined ? undefined : ranksByRank[previousRank];
    if (previous !== undefined && definition.researchPower <= previous.researchPower) {
      throw new Error('Higher researcher ranks must provide more research power.');
    }
  }
  return Object.freeze({
    costs,
    founderResearchPower: input.founderResearchPower,
    founderIdentity: Object.freeze({ ...founderIdentity }),
    researchPowerPolicy: Object.freeze({ ...input.researchPowerPolicy }),
    researcherIdentities: Object.freeze(researcherIdentities.map((identity) => Object.freeze(identity))),
    researcherAppearanceProfiles: Object.freeze(researcherAppearanceProfiles.map((profile) => Object.freeze(profile))),
    candidateCount: input.candidateCount,
    rerollCooldownGameHours: input.rerollCooldownGameHours,
    ranksByRank: Object.freeze(ranksByRank),
  });
}

export function createWorkforceState(
  catalog: WorkforceCatalog,
  random: () => number,
  guidedInitialCandidateRanks: readonly ResearcherRank[] = [],
): WorkforceState {
  if (guidedInitialCandidateRanks.length > catalog.candidateCount
    || guidedInitialCandidateRanks.some((rank) => !isResearcherRank(rank))) {
    throw new Error('Invalid guided initial candidate ranks.');
  }
  return {
    founder: { id: FOUNDER_PERSON_ID, researchPower: catalog.founderResearchPower, ...catalog.founderIdentity },
    researchers: [],
    recruitment: {
      candidates: generateCandidates(catalog, 0, random, catalog.candidateCount, guidedInitialCandidateRanks),
      nextRerollAtElapsedGameHours: catalog.rerollCooldownGameHours,
      nextCandidateSequence: catalog.candidateCount,
    },
  };
}

export function rerollRecruitmentCandidates(
  state: WorkforceState,
  catalog: WorkforceCatalog,
  elapsedGameHours: number,
  random: () => number,
  guidedCandidateRanks: readonly ResearcherRank[] = [],
): WorkforceResult {
  if (elapsedGameHours < state.recruitment.nextRerollAtElapsedGameHours) return reject(state, 'recruitment-reroll-on-cooldown');
  if (guidedCandidateRanks.length > catalog.candidateCount
    || guidedCandidateRanks.some((rank) => !isResearcherRank(rank))) {
    throw new Error('Invalid guided reroll candidate ranks.');
  }
  return {
    status: 'success',
    state: {
      ...state,
      recruitment: {
        candidates: generateCandidates(
          catalog,
          state.recruitment.nextCandidateSequence,
          random,
          catalog.candidateCount,
          guidedCandidateRanks,
        ),
        nextRerollAtElapsedGameHours: elapsedGameHours + catalog.rerollCooldownGameHours,
        nextCandidateSequence: state.recruitment.nextCandidateSequence + catalog.candidateCount,
      },
    },
  };
}

export function hireResearcher(
  state: WorkforceState,
  cash: CashState,
  catalog: WorkforceCatalog,
  facilities: FacilityManagementState,
  facilityCatalog: FacilityCatalog,
  command: { readonly candidateId: string; readonly researcherId: string; readonly date: GameDate },
  random: () => number,
): WorkforceCashResult {
  if (catalog.costs !== facilityCatalog.costs) return rejectCash(state, cash, 'cost-catalog-mismatch');
  const candidate = state.recruitment.candidates.find((item) => item.id === command.candidateId);
  if (candidate === undefined) return rejectCash(state, cash, 'unknown-recruitment-candidate');
  if (command.researcherId === state.founder.id || state.researchers.some((researcher) => researcher.id === command.researcherId)) return rejectCash(state, cash, 'researcher-id-already-used');
  if (state.researchers.length >= getResearcherHiringCapacity(facilities, facilityCatalog)) return rejectCash(state, cash, 'researcher-hiring-capacity-reached');
  const expense = attemptContentExpense(cash, catalog.costs, { date: command.date, reason: CashChangeReason.Hiring, contentId: candidate.hiringCostContentId });
  if (expense.status === 'rejected') return { ...expense, state };
  const remainingCandidates = state.recruitment.candidates.filter((item) => item.id !== candidate.id);
  const replacementCount = Math.max(0, catalog.candidateCount - remainingCandidates.length);
  const replacements = generateCandidates(catalog, state.recruitment.nextCandidateSequence, random, replacementCount);
  return {
    status: 'success',
    cash: expense.cash,
    state: {
      ...state,
      researchers: [...state.researchers, {
        id: command.researcherId,
        displayName: candidate.displayName,
        appearanceProfileId: candidate.appearanceProfileId,
        rank: candidate.rank,
        researchPower: candidate.researchPower,
        monthlySalary: candidate.monthlySalary,
        assignment: null,
      }],
      recruitment: {
        ...state.recruitment,
        candidates: [...remainingCandidates, ...replacements],
        nextCandidateSequence: state.recruitment.nextCandidateSequence + replacementCount,
      },
    },
  };
}

export function hireResearcherAtSeat(
  state: WorkforceState,
  cash: CashState,
  catalog: WorkforceCatalog,
  facilities: FacilityManagementState,
  facilityCatalog: FacilityCatalog,
  command: {
    readonly candidateId: string;
    readonly researcherId: string;
    readonly seatItemId: string;
    readonly date: GameDate;
  },
  random: () => number,
): WorkforceCashResult {
  if (findPlacedWorkforceItem(facilities, facilityCatalog, command.seatItemId)?.definition.workforceEffect?.type !== 'research-seat') {
    return rejectCash(state, cash, 'invalid-research-seat');
  }
  const currentResearcher = state.researchers.find((researcher) => researcher.assignment?.seatItemId === command.seatItemId);
  const workforceWithSeatVacated = currentResearcher === undefined
    ? state
    : { ...state, researchers: state.researchers.filter((researcher) => researcher.id !== currentResearcher.id) };
  const hired = hireResearcher(workforceWithSeatVacated, cash, catalog, facilities, facilityCatalog, command, random);
  if (hired.status === 'rejected') return rejectCash(state, cash, hired.reason);
  return {
    ...hired,
    state: {
      ...hired.state,
      researchers: hired.state.researchers.map((researcher) => researcher.id === command.researcherId
        ? { ...researcher, assignment: { seatItemId: command.seatItemId } }
        : researcher),
    },
  };
}

export function dismissResearcher(
  state: WorkforceState,
  command: { readonly researcherId: string; readonly confirmed: boolean },
): WorkforceResult {
  if (command.researcherId === state.founder.id) return reject(state, 'founder-cannot-be-dismissed');
  if (!state.researchers.some((researcher) => researcher.id === command.researcherId)) return reject(state, 'unknown-researcher');
  if (!command.confirmed) return { status: 'confirmation-required', state };
  return { status: 'success', state: { ...state, researchers: state.researchers.filter((researcher) => researcher.id !== command.researcherId) } };
}

export function dismissResearcherAtSeat(
  state: WorkforceState,
  facilities: FacilityManagementState,
  catalog: FacilityCatalog,
  command: { readonly researcherId: string; readonly seatItemId: string; readonly confirmed: boolean },
): WorkforceResult {
  if (findPlacedWorkforceItem(facilities, catalog, command.seatItemId)?.definition.workforceEffect?.type !== 'research-seat') {
    return reject(state, 'invalid-research-seat');
  }
  const researcher = state.researchers.find((candidate) => candidate.id === command.researcherId);
  if (researcher === undefined) return reject(state, 'unknown-researcher');
  if (researcher.assignment?.seatItemId !== command.seatItemId) return reject(state, 'researcher-not-assigned-to-seat');
  return dismissResearcher(state, command);
}

export function assignResearcherToSeat(
  state: WorkforceState,
  facilities: FacilityManagementState,
  catalog: FacilityCatalog,
  command: { readonly researcherId: string; readonly seatItemId: string },
): WorkforceResult {
  const researcher = state.researchers.find((item) => item.id === command.researcherId);
  if (researcher === undefined) return reject(state, 'unknown-researcher');
  if (researcher.assignment !== null) return reject(state, 'researcher-already-assigned');
  if (findPlacedWorkforceItem(facilities, catalog, command.seatItemId)?.definition.workforceEffect?.type !== 'research-seat') return reject(state, 'invalid-research-seat');
  return {
    status: 'success',
    state: {
      ...state,
      researchers: state.researchers.map((item) => {
        if (item.id === researcher.id) return { ...item, assignment: { seatItemId: command.seatItemId } };
        if (item.assignment?.seatItemId === command.seatItemId) return { ...item, assignment: null };
        return item;
      }),
    },
  };
}

export function getResearcherHiringCapacity(facilities: FacilityManagementState, catalog: FacilityCatalog): number {
  return facilities.facilities.flatMap((facility) => facility.placedItems)
    .filter((item) => getPlacedWorkforceItemDefinition(catalog, item).workforceEffect?.type === 'research-seat').length;
}

/** Salaries include every hired researcher regardless of seat assignment; the founder is not an employee. */
export function getTotalMonthlyResearcherSalary(state: WorkforceState): number {
  return state.researchers.reduce((total, researcher) => total + researcher.monthlySalary, 0);
}

export function getTotalResearchPower(
  state: WorkforceState,
  facilities: FacilityManagementState,
  catalog: FacilityCatalog,
  policy: WorkforceResearchPowerPolicy,
  companyPermanentBonus = 0,
): number {
  return getWorkforceResearchPowerBreakdown(
    state,
    facilities,
    catalog,
    policy,
    companyPermanentBonus,
  ).totalResearchPower;
}

/**
 * Canonical research-power projection used by simulation totals and UI status.
 * Unassigned researchers remain listed for identity continuity but contribute no power or furniture bonus.
 */
export function getWorkforceResearchPowerBreakdown(
  state: WorkforceState,
  facilities: FacilityManagementState,
  catalog: FacilityCatalog,
  policy: WorkforceResearchPowerPolicy,
  companyPermanentBonus = 0,
): WorkforceResearchPowerBreakdown {
  assertValidWorkforceIdentityState(state);
  assertValidResearcherAssignments(state, facilities, catalog);
  if (!Number.isFinite(companyPermanentBonus) || companyPermanentBonus < 0) throw new Error('Invalid company research power bonus.');
  if (!isResearchPowerPolicy(policy)) throw new Error('Invalid research power policy.');
  const founderFurnitureBonus = policy.founderNearbyFurnitureBonus === 'founder-workstation'
    ? getFounderWorkstationFurnitureBonus(facilities, catalog, policy.nearbyFurnitureBonusAggregation)
    : 0;
  const founder = {
    baseResearchPower: state.founder.researchPower,
    nearbyFurnitureBonus: founderFurnitureBonus,
    totalResearchPower: state.founder.researchPower + founderFurnitureBonus,
  };
  const researchers = state.researchers.map((researcher): ResearcherResearchPowerBreakdown => {
    if (researcher.assignment === null) {
      return {
        researcherId: researcher.id,
        assignedSeatItemId: null,
        baseResearchPower: researcher.researchPower,
        nearbyFurnitureBonus: 0,
        totalResearchPower: 0,
      };
    }
    const seat = findPlacedWorkforceItem(facilities, catalog, researcher.assignment.seatItemId)!;
    const nearbyFurnitureBonus = getNearbyFurnitureBonus(
      seat.item,
      seat.definition,
      seat.facility.placedItems,
      catalog,
      policy.nearbyFurnitureBonusAggregation,
    );
    return {
      researcherId: researcher.id,
      assignedSeatItemId: researcher.assignment.seatItemId,
      baseResearchPower: researcher.researchPower,
      nearbyFurnitureBonus,
      totalResearchPower: researcher.researchPower + nearbyFurnitureBonus,
    };
  });
  return {
    founder,
    companyPermanentBonus,
    researchers,
    totalResearchPower: founder.totalResearchPower
      + companyPermanentBonus
      + researchers.reduce((total, researcher) => total + researcher.totalResearchPower, 0),
  };
}

/** Rejects malformed persisted identity records instead of projecting technical IDs as player names. */
export function assertValidWorkforceIdentityState(state: WorkforceState): void {
  if (state.founder.id !== FOUNDER_PERSON_ID
    || typeof state.founder.displayName !== 'string'
    || state.founder.displayName.trim() === ''
    || typeof state.founder.appearanceProfileId !== 'string'
    || state.founder.appearanceProfileId.trim() === '') {
    throw new Error('Invalid founder identity state.');
  }
  const researcherIds = new Set<string>();
  for (const researcher of state.researchers) {
    if (typeof researcher.id !== 'string'
      || researcher.id.trim() === ''
      || researcher.id === FOUNDER_PERSON_ID
      || researcherIds.has(researcher.id)
      || typeof researcher.displayName !== 'string'
      || researcher.displayName.trim() === ''
      || typeof researcher.appearanceProfileId !== 'string'
      || researcher.appearanceProfileId.trim() === '') {
      throw new Error(`Invalid researcher identity state '${researcher.id}'.`);
    }
    researcherIds.add(researcher.id);
  }
}

function assertValidResearcherAssignments(
  state: WorkforceState,
  facilities: FacilityManagementState,
  catalog: FacilityCatalog,
): void {
  const assignedSeatIds = new Set<string>();
  for (const researcher of state.researchers) {
    if (researcher.assignment === null) continue;
    const seatItemId = researcher.assignment.seatItemId;
    const seat = findPlacedWorkforceItem(facilities, catalog, seatItemId);
    if (seat?.definition.workforceEffect?.type !== 'research-seat' || assignedSeatIds.has(seatItemId)) {
      throw new Error(`Invalid researcher seat assignment '${researcher.id}:${seatItemId}'.`);
    }
    assignedSeatIds.add(seatItemId);
  }
}

function generateCandidates(
  catalog: WorkforceCatalog,
  sequence: number,
  random: () => number,
  count: number,
  guaranteedRanks: readonly ResearcherRank[] = [],
): readonly RecruitmentCandidate[] {
  const ranks = Object.values(catalog.ranksByRank).sort((left, right) => left.rank - right.rank);
  return Array.from({ length: count }, (_, index) => {
    const identity = catalog.researcherIdentities[(sequence + index) % catalog.researcherIdentities.length]!;
    const guaranteedRank = guaranteedRanks[index];
    const rank = guaranteedRank === undefined
      ? ranks[Math.min(ranks.length - 1, Math.floor(normalizeRandom(random()) * ranks.length))]!
      : catalog.ranksByRank[guaranteedRank];
    const salary = rank.monthlySalary.min + Math.floor(normalizeRandom(random()) * (rank.monthlySalary.max - rank.monthlySalary.min + 1));
    const compatibleAppearances = catalog.researcherAppearanceProfiles.filter((profile) => profile.gender === identity.gender);
    const appearanceProfileId = compatibleAppearances[
      Math.min(compatibleAppearances.length - 1, Math.floor(normalizeRandom(random()) * compatibleAppearances.length))
    ]!.id;
    return {
      id: `candidate-${sequence + index}`,
      displayName: identity.displayName,
      appearanceProfileId,
      rank: rank.rank,
      researchPower: rank.researchPower,
      monthlySalary: salary,
      hiringCostContentId: rank.hiringCostContentId,
    };
  });
}

function findPlacedWorkforceItem(facilities: FacilityManagementState, catalog: FacilityCatalog, itemId: string): { readonly facility: { readonly placedItems: readonly PlacedInventoryItemState[] }; readonly item: PlacedInventoryItemState; readonly definition: InventoryItemDefinition } | undefined {
  for (const facility of facilities.facilities) {
    const item = facility.placedItems.find((candidate) => candidate.itemId === itemId);
    if (item === undefined) continue;
    return { facility, item, definition: getPlacedWorkforceItemDefinition(catalog, item) };
  }
  return undefined;
}

function getFounderWorkstationFurnitureBonus(
  facilities: FacilityManagementState,
  catalog: FacilityCatalog,
  aggregation: NearbyFurnitureBonusAggregation,
): number {
  for (const facility of facilities.facilities) {
    for (const item of facility.placedItems) {
      const definition = getPlacedWorkforceItemDefinition(catalog, item);
      if (definition.fixtureRole !== 'founder-workstation') continue;
      return getNearbyFurnitureBonus(item, definition, facility.placedItems, catalog, aggregation);
    }
  }
  return 0;
}

function getNearbyFurnitureBonus(
  anchor: PlacedInventoryItemState,
  anchorDefinition: InventoryItemDefinition,
  placedItems: readonly PlacedInventoryItemState[],
  catalog: FacilityCatalog,
  aggregation: NearbyFurnitureBonusAggregation,
): number {
  const anchorPlacement = {
    origin: anchor.origin,
    footprint: getOrientedFootprint(getWorkforceItemFootprint(anchorDefinition), anchor.orientation),
  };
  return placedItems.reduce((total, placedItem) => {
    const definition = getPlacedWorkforceItemDefinition(catalog, placedItem);
    const effect = definition.workforceEffect;
    if (effect?.type !== 'research-bonus'
      || !isWithinEuclideanTileRange(anchorPlacement, {
        origin: placedItem.origin,
        footprint: getOrientedFootprint(getWorkforceItemFootprint(definition), placedItem.orientation),
      }, effect.rangeTiles)) {
      return total;
    }
    return aggregation === 'maximum'
      ? Math.max(total, effect.researchPowerBonus)
      : total + effect.researchPowerBonus;
  }, 0);
}

function getPlacedWorkforceItemDefinition(
  catalog: FacilityCatalog,
  item: PlacedInventoryItemState,
): InventoryItemDefinition {
  const definition = catalog.inventoryItemsById[item.definitionId];
  if (definition === undefined) {
    throw new Error(`Unknown placed workforce item definition '${item.definitionId}'.`);
  }
  return definition;
}

function getWorkforceItemFootprint(definition: InventoryItemDefinition): TileFootprint {
  if (definition.footprint === undefined) {
    throw new Error(`Missing workforce item footprint '${definition.id}'.`);
  }
  return definition.footprint;
}

function normalizeRandom(value: number): number {
  return Number.isFinite(value) ? Math.min(Math.max(value, 0), MAX_NORMALIZED_RANDOM_VALUE) : 0;
}

const MAX_NORMALIZED_RANDOM_VALUE = 1 - Number.EPSILON;

function isResearchPowerPolicy(value: WorkforceResearchPowerPolicy | undefined): value is WorkforceResearchPowerPolicy {
  return value !== undefined
    && (value.nearbyFurnitureBonusAggregation === 'maximum' || value.nearbyFurnitureBonusAggregation === 'sum')
    && (value.founderNearbyFurnitureBonus === 'excluded' || value.founderNearbyFurnitureBonus === 'founder-workstation');
}

function isResearcherGender(value: string): value is ResearcherGender {
  return value === 'female' || value === 'male';
}

export function isResearcherRank(value: unknown): value is ResearcherRank {
  return typeof value === 'number' && RESEARCHER_RANKS.includes(value as ResearcherRank);
}

function reject(state: WorkforceState, reason: string): WorkforceResult { return { status: 'rejected', reason, state }; }
function rejectCash(state: WorkforceState, cash: CashState, reason: string): WorkforceCashResult { return { status: 'rejected', reason, state, cash }; }
