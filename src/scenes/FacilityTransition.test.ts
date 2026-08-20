import { describe, expect, it, vi } from 'vitest';
import {
  FACILITY_MOVE_TRANSITION,
  FacilityTransitionController,
  contractFacilityAndSelect,
} from './FacilityTransition';

describe('facility transition', () => {
  it('splits the 0.6 second move evenly around the blackout swap', () => {
    expect(FACILITY_MOVE_TRANSITION).toEqual({
      fadeOutMs: 300,
      fadeInMs: 300,
      totalMs: 600,
    });
  });

  it('locks input, swaps only at blackout, and unlocks after fade in', () => {
    const calls: string[] = [];
    let finishFadeOut = (): void => {};
    let finishFadeIn = (): void => {};
    const controller = new FacilityTransitionController({
      setInputEnabled: (enabled) => calls.push(`input:${enabled}`),
      fadeOut: (durationMs, complete) => {
        calls.push(`fade-out:${durationMs}`);
        finishFadeOut = complete;
      },
      swapFacility: (facilityId) => calls.push(`swap:${facilityId}`),
      fadeIn: (durationMs, complete) => {
        calls.push(`fade-in:${durationMs}`);
        finishFadeIn = complete;
      },
    });

    const completed = vi.fn();
    expect(controller.start('office-1', completed)).toBe(true);
    expect(controller.start('office-2')).toBe(false);
    expect(calls).toEqual(['input:false', 'fade-out:300']);

    finishFadeOut();
    expect(calls).toEqual(['input:false', 'fade-out:300', 'swap:office-1', 'fade-in:300']);

    finishFadeIn();
    expect(calls).toEqual(['input:false', 'fade-out:300', 'swap:office-1', 'fade-in:300', 'input:true']);
    expect(completed).toHaveBeenCalledOnce();
    expect(controller.isActive()).toBe(false);
  });

  it('closes the Workspace and moves to a newly contracted facility only when the contract succeeds', () => {
    const select = vi.fn();
    const closeWorkspace = vi.fn();
    const acceptedRuntime = { dispatch: vi.fn(() => ({ accepted: true as const })) };
    const rejectedRuntime = { dispatch: vi.fn(() => ({ accepted: false as const, reason: 'insufficient-cash' })) };

    expect(contractFacilityAndSelect(acceptedRuntime, 'starter-office', 'starter-office-1', select, closeWorkspace)).toEqual({ accepted: true });
    expect(closeWorkspace).toHaveBeenCalledOnce();
    expect(select).toHaveBeenCalledWith('starter-office-1');

    select.mockClear();
    closeWorkspace.mockClear();
    expect(contractFacilityAndSelect(rejectedRuntime, 'starter-office', 'starter-office-2', select, closeWorkspace)).toEqual({
      accepted: false,
      reason: 'insufficient-cash',
    });
    expect(closeWorkspace).not.toHaveBeenCalled();
    expect(select).not.toHaveBeenCalled();
  });
});
