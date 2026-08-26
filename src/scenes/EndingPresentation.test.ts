import { describe, expect, it } from 'vitest';
import {
  ENDING_PRESENTATION_TIMING,
  ENDING_TARGET_VANISH_PRESENTATION,
  createEndingFacilityVisitOrder,
  createEndingMonitorAssetPlan,
  createEndingPersonSequencePresentation,
  createEndingSequencePresentation,
  createEndingTargetVanishTweenPresentation,
  requireEndingTargetObjects,
  shouldCompleteEndingAt,
  shouldStartEndingPresentation,
  type EndingTargetSource,
} from './EndingPresentation';
import { parseMonitorMetaPackage } from '../game/assets/MonitorMetaPackage';
import monitorMetaManifestRaw from '../../public/assets/runtime/monitor-meta/r01/monitor-meta-r01.manifest.json?raw';

describe('ending presentation gate', () => {
  it('starts once on a live transition or ending-slot reload and never repeats while ending remains active', () => {
    expect(shouldStartEndingPresentation('active', 'ending')).toBe(true);
    expect(shouldStartEndingPresentation(null, 'ending')).toBe(true);
    expect(shouldStartEndingPresentation('ending', 'ending')).toBe(false);
    expect(shouldStartEndingPresentation('ending', 'completed')).toBe(false);
  });
});

describe('singularity ending sequence presentation', () => {
  const sources: readonly EndingTargetSource[] = [
    { id: 'item:rack-b', kind: 'server-rack', x: 330, y: 250 },
    { id: 'server:server-z', kind: 'server', x: 330, y: 250 },
    { id: 'ambient-character:researcher-b', personId: 'researcher-b', kind: 'ambient-character', x: 180, y: 190 },
    { id: 'character:founder', personId: 'founder', kind: 'seated-character', x: 120, y: 160 },
    { id: 'item:desk-a', kind: 'furniture', x: 220, y: 210 },
    { id: 'character:researcher-a', personId: 'researcher-a', kind: 'seated-character', x: 220, y: 210 },
    { id: 'item:home-personal-pc-desk', kind: 'furniture', x: 120, y: 160 },
  ];

  it('creates deterministic cues for people only while leaving furniture and equipment visible', () => {
    const presentation = createEndingSequencePresentation(1280, 720, sources);
    const repeated = createEndingSequencePresentation(1280, 720, [...sources].reverse());

    expect(repeated).toEqual(presentation);
    expect(presentation.targets.map((target) => target.id)).toEqual([
      'ambient-character:researcher-b',
      'character:researcher-a',
      'character:founder',
    ]);
    expect(presentation.targets.every((target) => target.kind === 'seated-character' || target.kind === 'ambient-character')).toBe(true);
    expect(presentation.targets.every((target, index, all) => index === 0 || target.startMs > all[index - 1]!.startMs)).toBe(true);
    expect(presentation.targets.every((target) => target.endMs > target.startMs)).toBe(true);
  });

  it('starts sequential person cues halfway through the two-second singularity notice, then holds on the empty offices', () => {
    const manySources = Array.from({ length: 12 }, (_, index): EndingTargetSource => ({
      id: `character:researcher-${index.toString().padStart(2, '0')}`,
      personId: `researcher-${index.toString().padStart(2, '0')}`,
      kind: 'seated-character',
      x: index,
      y: index,
    }));
    const presentation = createEndingSequencePresentation(1280, 720, manySources);

    expect(presentation.timeline.uiExit).toEqual({ startMs: 0, endMs: 700, durationMs: 700 });
    expect(presentation.timeline.singularityNotice).toEqual({ startMs: 0, endMs: 2_000, durationMs: 2_000 });
    expect(presentation.targets[0]).toMatchObject({ startMs: 1_000, endMs: 1_700, durationMs: 700 });
    expect(presentation.targets.map((target) => target.startMs)).toEqual(
      manySources.map((_, index) => 1_000 + index * 700),
    );
    expect(presentation.targets.at(-1)).toMatchObject({ startMs: 8_700, endMs: 9_400, durationMs: 700 });
    expect(presentation.timeline.peopleGoneHold).toEqual({ startMs: 9_400, endMs: 12_400, durationMs: 3_000 });
    expect(presentation.timeline.staticFade).toEqual({ startMs: 12_400, endMs: 17_650, durationMs: 5_250 });
    expect(presentation.timeline.monitorReveal).toEqual({ startMs: 17_650, endMs: 24_650, durationMs: 7_000 });
    expect(presentation.timeline.roomReveal).toEqual({ startMs: 24_650, endMs: 35_150, durationMs: 10_500 });
    expect(presentation.timeline.powerOff).toEqual({ startMs: 35_150, endMs: 37_150, durationMs: 2_000 });
    expect(presentation.timeline.totalDurationMs).toBe(37_150);
    expect(presentation.timeline.totalDurationMs + ENDING_PRESENTATION_TIMING.titleStaticFadeInDurationMs).toBe(41_150);
  });

  it('visits the active non-founder facility first, then leaves the founder facility until last', () => {
    expect(createEndingFacilityVisitOrder('office-b', ['home', 'office-b', 'office-c'], 'home')).toEqual([
      'office-b', 'office-c', 'home',
    ]);
    expect(createEndingFacilityVisitOrder(null, ['home', 'office-a'], 'home')).toEqual(['office-a', 'home']);
    expect(createEndingFacilityVisitOrder('home', ['home', 'office-a', 'office-b'], 'home')).toEqual([
      'office-a', 'office-b', 'home',
    ]);
    expect(createEndingFacilityVisitOrder('home', ['home'], 'home')).toEqual(['home']);
    expect(() => createEndingFacilityVisitOrder('office-a', ['office-a'], 'home')).toThrow(
      "Ending final facility 'home' is not available.",
    );
  });

  it('excludes people already removed in an earlier facility and gives each remaining person a full sequential cue', () => {
    const sequence = createEndingPersonSequencePresentation(sources, 600, new Set(['founder', 'researcher-b']));

    expect(sequence.targets.map((target) => target.personId)).toEqual(['researcher-a']);
    expect(sequence.targets[0]).toMatchObject({ startMs: 600, endMs: 1_300, durationMs: 700 });
    expect(sequence.completionAtMs).toBe(1_300);
  });

  it('rejects duplicate registry ids instead of animating one projection twice', () => {
    expect(() => createEndingSequencePresentation(1280, 720, [
      { id: 'item:desk-a', kind: 'furniture', x: 0, y: 0 },
      { id: 'item:desk-a', kind: 'furniture', x: 10, y: 10 },
    ])).toThrow(/duplicate ending target/i);
  });

  it('rejects a disappearance cue whose projection is missing from the ending target registry', () => {
    const registry = new Map([
      ['character:founder', { objects: ['founder-projection'] }],
    ]);

    expect(requireEndingTargetObjects(registry, 'character:founder')).toEqual(['founder-projection']);
    expect(() => requireEndingTargetObjects(registry, 'character:missing')).toThrow(
      "Missing ending target 'character:missing'.",
    );
  });

  it('derives the complete target disappearance tween from named presentation data', () => {
    const cue = createEndingPersonSequencePresentation([
      { id: 'character:founder', personId: 'founder', kind: 'seated-character', x: 120, y: 160 },
    ], 400).targets[0]!;

    expect(createEndingTargetVanishTweenPresentation(cue, {
      x: 120,
      y: 160,
      scaleX: 2,
      scaleY: 3,
    })).toEqual({
      x: 120 + ENDING_TARGET_VANISH_PRESENTATION.offset.x,
      y: 160 + ENDING_TARGET_VANISH_PRESENTATION.offset.y,
      scaleX: 2 * ENDING_TARGET_VANISH_PRESENTATION.scale.x,
      scaleY: 3 * ENDING_TARGET_VANISH_PRESENTATION.scale.y,
      alpha: ENDING_TARGET_VANISH_PRESENTATION.alpha,
      delay: 400,
      duration: ENDING_PRESENTATION_TIMING.targetDurationMs,
      ease: ENDING_TARGET_VANISH_PRESENTATION.ease,
    });
  });

  it('overlaps the notice and person removal, then orders every phase after the final person has vanished', () => {
    const presentation = createEndingSequencePresentation(1280, 720, sources);
    const sequentialPhases = [
      presentation.timeline.objectVanish,
      presentation.timeline.peopleGoneHold,
      presentation.timeline.staticFade,
      presentation.timeline.monitorReveal,
      presentation.timeline.roomReveal,
      presentation.timeline.powerOff,
    ];

    expect(presentation.timeline.shadowFade.startMs).toBe(presentation.timeline.objectVanish.startMs);
    expect(presentation.timeline.shadowFade.endMs).toBeLessThanOrEqual(presentation.timeline.objectVanish.endMs);
    expect(sequentialPhases.every((phase) => phase.endMs >= phase.startMs)).toBe(true);
    expect(presentation.timeline.singularityNotice.startMs).toBe(presentation.timeline.uiExit.startMs);
    expect(presentation.timeline.objectVanish.startMs).toBe(1_000);
    expect(presentation.timeline.objectVanish.startMs).toBeLessThan(presentation.timeline.singularityNotice.endMs);
    expect(sequentialPhases.every((phase, index) => index === 0 || phase.startMs >= sequentialPhases[index - 1]!.endMs)).toBe(true);
    expect(presentation.targets.at(-1)?.endMs).toBe(presentation.timeline.objectVanish.endMs);
    expect(presentation.timeline.completionAtMs).toBe(presentation.timeline.totalDurationMs);
    expect(presentation.timeline.completionAtMs).toBe(presentation.timeline.powerOff.endMs);
  });

  it('uses the accepted alert midpoint, empty-office hold, 1.75x monitor, power hold, and title static durations', () => {
    const presentation = createEndingSequencePresentation(1280, 720, sources);

    expect(ENDING_PRESENTATION_TIMING.peopleStartDelayMs).toBe(1_000);
    expect(ENDING_PRESENTATION_TIMING.peopleGoneHoldDurationMs).toBe(3_000);
    expect(presentation.timeline.staticFade.durationMs).toBe(5_250);
    expect(presentation.timeline.monitorReveal.durationMs).toBe(7_000);
    expect(presentation.timeline.roomReveal.durationMs).toBe(10_500);
    expect(presentation.timeline.powerOff.durationMs).toBe(2_000);
    expect(ENDING_PRESENTATION_TIMING.titleStaticFadeInDurationMs).toBe(4_000);
  });

  it('starts at the alert midpoint, holds the empty office, and still completes the full monitor path when there are no people', () => {
    const presentation = createEndingSequencePresentation(1280, 720, []);

    expect(presentation.targets).toEqual([]);
    expect(presentation.timeline.objectVanish).toEqual({ startMs: 1_000, endMs: 1_000, durationMs: 0 });
    expect(presentation.timeline.shadowFade).toEqual({ startMs: 1_000, endMs: 1_000, durationMs: 0 });
    expect(presentation.timeline.peopleGoneHold).toEqual({ startMs: 1_000, endMs: 4_000, durationMs: 3_000 });
    expect(presentation.timeline.staticFade.startMs).toBe(4_000);
    expect(presentation.timeline.totalDurationMs).toBeGreaterThan(0);
  });

  it('requires the authored close, mid, wide-live, and wide-black textures at their exact ending phases', () => {
    const runtimePackage = parseMonitorMetaPackage(JSON.parse(monitorMetaManifestRaw) as unknown);
    const plan = createEndingMonitorAssetPlan(runtimePackage, '1x');
    const identity = (frame: { readonly viewId: string; readonly state: string; readonly textureKey: string } | null) => frame === null
      ? null
      : { viewId: frame.viewId, state: frame.state, textureKey: frame.textureKey };

    expect(plan.staticFade.transition).toBe('fade-in');
    expect(identity(plan.staticFade.from)).toBeNull();
    expect(identity(plan.staticFade.to)).toEqual({
      viewId: 'monitor-close', state: 'live', textureKey: 'llm.presentation::monitor-meta/room::monitor-meta-r01::1x',
    });
    expect(plan.monitorReveal.transition).toBe('cross-fade');
    expect(identity(plan.monitorReveal.from)).toEqual(identity(plan.staticFade.to));
    expect(identity(plan.monitorReveal.to)).toEqual({
      viewId: 'monitor-mid', state: 'live', textureKey: 'llm.presentation::monitor-meta/monitor-mid/live::monitor-meta-r01::1x',
    });
    expect(plan.roomReveal.transition).toBe('cross-fade');
    expect(identity(plan.roomReveal.from)).toEqual(identity(plan.monitorReveal.to));
    expect(identity(plan.roomReveal.to)).toEqual({
      viewId: 'room-wide', state: 'live', textureKey: 'llm.presentation::monitor-meta/room-wide/live::monitor-meta-r01::1x',
    });
    expect(plan.powerOff.transition).toBe('hard-cut');
    expect(identity(plan.powerOff.from)).toEqual(identity(plan.roomReveal.to));
    expect(identity(plan.powerOff.to)).toEqual({
      viewId: 'room-wide', state: 'black', textureKey: 'llm.presentation::monitor-meta/room-wide/black::monitor-meta-r01::1x',
    });
    expect(new Set([
      plan.staticFade.to.screenRect1x.width,
      plan.monitorReveal.to.screenRect1x.width,
      plan.roomReveal.to.screenRect1x.width,
    ]).size).toBe(3);
  });

  it('permits completion only at the final power-off boundary', () => {
    const presentation = createEndingSequencePresentation(1280, 720, sources);

    expect(shouldCompleteEndingAt(presentation.timeline.completionAtMs - 1, presentation)).toBe(false);
    expect(shouldCompleteEndingAt(presentation.timeline.completionAtMs, presentation)).toBe(true);
    expect(shouldCompleteEndingAt(presentation.timeline.completionAtMs + 1, presentation)).toBe(true);
  });
});
