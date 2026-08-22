import { describe, expect, it, vi } from 'vitest';
import { navigateToResearcherOffice, resolveResearcherOfficeTarget } from './ResearcherOfficeNavigation';

describe('researcher office navigation', () => {
  const facilities = [
    { id: 'home-1', placedItems: [] },
    { id: 'office-1', placedItems: [{ itemId: 'seat-1', origin: { x: 4, y: 3 } }] },
  ] as const;

  it('resolves an assigned researcher to the facility and tile of their seat', () => {
    expect(resolveResearcherOfficeTarget(
      facilities,
      [{ id: 'researcher-1', assignment: { seatItemId: 'seat-1' } }],
      'researcher-1',
    )).toEqual({ facilityId: 'office-1', seatItemId: 'seat-1', origin: { x: 4, y: 3 } });
  });

  it('does not offer a target for an unassigned researcher or a missing seat', () => {
    expect(resolveResearcherOfficeTarget(facilities, [{ id: 'researcher-1', assignment: null }], 'researcher-1')).toBeNull();
    expect(resolveResearcherOfficeTarget(
      facilities,
      [{ id: 'researcher-1', assignment: { seatItemId: 'missing-seat' } }],
      'researcher-1',
    )).toBeNull();
  });

  it('closes the workspace, queues the seat focus, and selects a remote facility', () => {
    const calls: string[] = [];

    expect(navigateToResearcherOffice({
      facilities,
      researchers: [{ id: 'researcher-1', assignment: { seatItemId: 'seat-1' } }],
      researcherId: 'researcher-1',
      activeFacilityId: 'home-1',
      closeWorkspace: () => calls.push('close'),
      focusOffice: (target) => calls.push(`focus:${target.seatItemId}`),
      selectFacility: (facilityId) => calls.push(`select:${facilityId}`),
    })).toBe(true);
    expect(calls).toEqual(['close', 'focus:seat-1', 'select:office-1']);
  });

  it('focuses immediately without reselecting the active facility', () => {
    const selectFacility = vi.fn();
    const focusOffice = vi.fn();

    expect(navigateToResearcherOffice({
      facilities,
      researchers: [{ id: 'researcher-1', assignment: { seatItemId: 'seat-1' } }],
      researcherId: 'researcher-1',
      activeFacilityId: 'office-1',
      closeWorkspace: vi.fn(),
      focusOffice,
      selectFacility,
    })).toBe(true);
    expect(focusOffice).toHaveBeenCalledWith({ facilityId: 'office-1', seatItemId: 'seat-1', origin: { x: 4, y: 3 } });
    expect(selectFacility).not.toHaveBeenCalled();
  });
});
