import { describe, expect, it, vi } from 'vitest';
import { EndingFacilitySequenceController } from './EndingFacilitySequence';
import type { EndingTargetSource } from './EndingPresentation';

describe('ending facility sequence', () => {
  it('visits empty facilities, then removes the founder last in the final home', () => {
    const targetsByFacility: Record<string, readonly EndingTargetSource[]> = {
      home: [
        { id: 'character:founder', personId: 'founder', kind: 'seated-character', x: 0, y: 0 },
        { id: 'character:researcher-home', personId: 'researcher-home', kind: 'seated-character', x: 1, y: 1 },
        { id: 'item:desk', kind: 'furniture', x: 0, y: 0 },
      ],
      empty: [],
      office: [
        { id: 'character:researcher-a', personId: 'researcher-a', kind: 'seated-character', x: 1, y: 1 },
      ],
    };
    let facilityId = 'office';
    const waits: Array<() => void> = [];
    const waitDurations: number[] = [];
    const played: string[][] = [];
    const transitions: string[] = [];
    const complete = vi.fn();
    const controller = new EndingFacilitySequenceController({
      getCurrentFacilityId: () => facilityId,
      getCurrentTargets: () => targetsByFacility[facilityId]!,
      playPeople: (presentation) => { played.push(presentation.targets.map((target) => target.personId)); return true; },
      wait: (durationMs, callback) => { waitDurations.push(durationMs); waits.push(callback); },
      transitionDurationMs: 600,
      transitionTo: (nextFacilityId, _removedPersonIds, callback) => {
        transitions.push(nextFacilityId);
        facilityId = nextFacilityId;
        callback();
      },
      complete,
    });

    expect(controller.start(['office', 'empty', 'home'], 2_500, 3_000)).toBe(true);
    expect(played).toEqual([['researcher-a']]);
    waits.shift()?.();
    expect(played).toEqual([['researcher-a'], []]);
    waits.shift()?.();
    expect(played).toEqual([['researcher-a'], [], ['researcher-home', 'founder']]);
    waits.shift()?.();
    expect(complete).not.toHaveBeenCalled();
    waits.shift()?.();

    expect(transitions).toEqual(['empty', 'home']);
    expect(waitDurations).toEqual([3_200, 0, 1_400, 3_000]);
    expect(complete).toHaveBeenCalledOnce();
  });

  it('uses an initial transition away from home without delaying the global person-removal boundary', () => {
    const targetsByFacility: Record<string, readonly EndingTargetSource[]> = {
      home: [{ id: 'character:founder', personId: 'founder', kind: 'seated-character', x: 0, y: 0 }],
      office: [{ id: 'character:researcher-a', personId: 'researcher-a', kind: 'seated-character', x: 1, y: 1 }],
    };
    let facilityId = 'home';
    let transitionComplete: (() => void) | undefined;
    const played: Array<{ readonly facilityId: string; readonly startMs: number }> = [];
    const controller = new EndingFacilitySequenceController({
      getCurrentFacilityId: () => facilityId,
      getCurrentTargets: () => targetsByFacility[facilityId]!,
      playPeople: (presentation) => {
        played.push({ facilityId, startMs: presentation.targets[0]!.startMs });
        return true;
      },
      wait: vi.fn(),
      transitionDurationMs: 600,
      transitionTo: (nextFacilityId, _removedPersonIds, callback) => {
        facilityId = nextFacilityId;
        transitionComplete = callback;
      },
      complete: vi.fn(),
    });

    expect(controller.start(['office', 'home'], 1_000, 3_000)).toBe(true);
    expect(facilityId).toBe('office');
    expect(played).toEqual([]);

    transitionComplete?.();

    expect(played).toEqual([{ facilityId: 'office', startMs: 400 }]);
  });
});
