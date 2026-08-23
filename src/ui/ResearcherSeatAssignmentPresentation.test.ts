import { describe, expect, it } from 'vitest';
import {
  createResearchDeskManagementPresentation,
  getNextAvailableResearcherId,
  getResearcherHireFailureMessage,
} from './ResearcherSeatAssignmentPresentation';

const researchers = [
  { id: 'assigned-a', displayName: '가', assignment: { seatItemId: 'seat-1' } },
  { id: 'unassigned-b', displayName: '나', assignment: null },
  { id: 'unassigned-c', displayName: '다', assignment: null },
  { id: 'assigned-d', displayName: '라', assignment: { seatItemId: 'seat-2' } },
] as const;

describe('research desk management presentation', () => {
  const candidates = [{ id: 'candidate-a' }, { id: 'candidate-b' }] as const;

  it('keeps the occupant and recruitment candidates together for an occupied desk', () => {
    expect(createResearchDeskManagementPresentation('seat-1', researchers, candidates)).toEqual({
      seatItemId: 'seat-1',
      mode: 'occupied',
      occupant: researchers[0],
      candidates,
    });
  });

  it('shows recruitment candidates only for an empty desk', () => {
    expect(createResearchDeskManagementPresentation('seat-empty', researchers, candidates)).toEqual({
      seatItemId: 'seat-empty',
      mode: 'vacant',
      occupant: null,
      candidates,
    });
  });

  it('turns hire rejection reasons into concise player-facing feedback', () => {
    expect(getResearcherHireFailureMessage('insufficient-cash')).toBe('자금이 부족해 연구원을 고용할 수 없습니다.');
    expect(getResearcherHireFailureMessage('unknown-recruitment-candidate')).toBe('선택한 후보를 더 이상 고용할 수 없습니다.');
    expect(getResearcherHireFailureMessage('invalid-research-seat')).toBe('이 연구 책상에서는 연구원을 고용할 수 없습니다.');
    expect(getResearcherHireFailureMessage('researcher-hiring-capacity-reached')).toBe('연구원 고용 한도에 도달했습니다.');
    expect(getResearcherHireFailureMessage('unexpected-reason')).toBe('연구원을 고용할 수 없습니다.');
  });

  it('skips researcher ids already present in a restored save', () => {
    expect(getNextAvailableResearcherId(1, ['researcher-1', 'researcher-2', 'custom-id'])).toEqual({
      id: 'researcher-3',
      nextSequence: 4,
    });
  });
});
