import { describe, expect, it } from 'vitest';
import {
  createResearcherSeatAssignmentPresentation,
  sortResearchersForStaffWorkspace,
} from './ResearcherSeatAssignmentPresentation';

const researchers = [
  { id: 'assigned-a', displayName: '가', assignment: { seatItemId: 'seat-1' } },
  { id: 'unassigned-b', displayName: '나', assignment: null },
  { id: 'unassigned-c', displayName: '다', assignment: null },
  { id: 'assigned-d', displayName: '라', assignment: { seatItemId: 'seat-2' } },
] as const;

describe('researcher seat assignment presentation', () => {
  it('places unassigned researchers first while preserving order within both groups', () => {
    expect(sortResearchersForStaffWorkspace(researchers).map((researcher) => researcher.id))
      .toEqual(['unassigned-b', 'unassigned-c', 'assigned-a', 'assigned-d']);
  });

  it('shows the selected seat occupant and only unassigned replacement candidates', () => {
    expect(createResearcherSeatAssignmentPresentation('seat-1', researchers)).toEqual({
      seatItemId: 'seat-1',
      occupant: researchers[0],
      candidates: [researchers[1], researchers[2]],
    });
  });
});
