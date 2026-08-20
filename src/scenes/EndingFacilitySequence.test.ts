import { describe, expect, it, vi } from 'vitest';
import { EndingFacilitySequenceController } from './EndingFacilitySequence';
import type { EndingTargetSource } from './EndingPresentation';

describe('ending facility sequence', () => {
  it('visits empty facilities, removes each person once, and completes after the final office', () => {
    const targetsByFacility: Record<string, readonly EndingTargetSource[]> = {
      home: [
        { id: 'character:founder', personId: 'founder', kind: 'seated-character', x: 0, y: 0 },
        { id: 'item:desk', kind: 'furniture', x: 0, y: 0 },
      ],
      empty: [],
      office: [
        { id: 'ambient-character:founder', personId: 'founder', kind: 'ambient-character', x: 0, y: 0 },
        { id: 'character:researcher-a', personId: 'researcher-a', kind: 'seated-character', x: 1, y: 1 },
      ],
    };
    let facilityId = 'home';
    const waits: Array<() => void> = [];
    const waitDurations: number[] = [];
    const played: string[][] = [];
    const transitions: string[] = [];
    const complete = vi.fn();
    const controller = new EndingFacilitySequenceController({
      getCurrentTargets: () => targetsByFacility[facilityId]!,
      playPeople: (presentation) => { played.push(presentation.targets.map((target) => target.personId)); return true; },
      wait: (durationMs, callback) => { waitDurations.push(durationMs); waits.push(callback); },
      transitionTo: (nextFacilityId, _removedPersonIds, callback) => {
        transitions.push(nextFacilityId);
        facilityId = nextFacilityId;
        callback();
      },
      complete,
    });

    expect(controller.start(['home', 'empty', 'office'], 2_500, 3_000)).toBe(true);
    expect(played).toEqual([['founder']]);
    waits.shift()?.();
    expect(played).toEqual([['founder'], []]);
    waits.shift()?.();
    expect(played).toEqual([['founder'], [], ['researcher-a']]);
    waits.shift()?.();
    expect(complete).not.toHaveBeenCalled();
    waits.shift()?.();

    expect(transitions).toEqual(['empty', 'office']);
    expect(waitDurations).toEqual([3_200, 0, 700, 3_000]);
    expect(complete).toHaveBeenCalledOnce();
  });
});
