import { describe, expect, it } from 'vitest';
import {
  ENDING_PRESENTATION_TIMING,
  createEndingMonitorAssetPlan,
  createEndingSequencePresentation,
  shouldCompleteEndingAt,
  shouldStartEndingPresentation,
  type EndingTargetSource,
} from './EndingPresentation';
import { parseMonitorMetaPackage } from '../game/assets/MonitorMetaPackage';
import { MAIN_MENU_TITLE_FADE_IN_DURATION_MS } from './MainMenuPresentation';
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
    { id: 'ambient-character:researcher-b', kind: 'ambient-character', x: 180, y: 190 },
    { id: 'character:founder', kind: 'seated-character', x: 120, y: 160 },
    { id: 'item:desk-a', kind: 'furniture', x: 220, y: 210 },
    { id: 'character:researcher-a', kind: 'seated-character', x: 220, y: 210 },
    { id: 'item:home-personal-pc-desk', kind: 'furniture', x: 120, y: 160 },
  ];

  it('creates one deterministic cue per unique visual target with strictly increasing start times', () => {
    const presentation = createEndingSequencePresentation(1280, 720, sources);
    const repeated = createEndingSequencePresentation(1280, 720, [...sources].reverse());

    expect(repeated).toEqual(presentation);
    expect(presentation.targets.map((target) => target.id)).toEqual([
      'character:founder',
      'item:home-personal-pc-desk',
      'ambient-character:researcher-b',
      'character:researcher-a',
      'item:desk-a',
      'server:server-z',
      'item:rack-b',
    ]);
    expect(new Set(presentation.targets.map((target) => target.id)).size).toBe(sources.length);
    expect(presentation.targets.every((target, index, all) => index === 0 || target.startMs > all[index - 1]!.startMs)).toBe(true);
    expect(presentation.targets.every((target) => target.endMs > target.startMs)).toBe(true);
  });

  it('fades the UI out before starting fully sequential 700ms target cues without a span cap', () => {
    const manySources = Array.from({ length: 12 }, (_, index): EndingTargetSource => ({
      id: `item:desk-${index.toString().padStart(2, '0')}`,
      kind: 'furniture',
      x: index,
      y: index,
    }));
    const presentation = createEndingSequencePresentation(1280, 720, manySources);

    expect(presentation.timeline.uiExit).toEqual({ startMs: 0, endMs: 700, durationMs: 700 });
    expect(presentation.targets[0]).toMatchObject({ startMs: 700, endMs: 1_400, durationMs: 700 });
    expect(presentation.targets.map((target) => target.startMs)).toEqual(
      manySources.map((_, index) => 700 + index * 700),
    );
    expect(presentation.targets.at(-1)).toMatchObject({ startMs: 8_400, endMs: 9_100, durationMs: 700 });
    expect(presentation.timeline.staticFade).toEqual({ startMs: 9_100, endMs: 12_100, durationMs: 3_000 });
    expect(presentation.timeline.monitorReveal).toEqual({ startMs: 12_100, endMs: 16_100, durationMs: 4_000 });
    expect(presentation.timeline.roomReveal).toEqual({ startMs: 16_100, endMs: 22_100, durationMs: 6_000 });
    expect(presentation.timeline.powerOff).toEqual({ startMs: 22_100, endMs: 24_100, durationMs: 2_000 });
    expect(presentation.timeline.totalDurationMs).toBe(24_100);
    expect(
      presentation.timeline.totalDurationMs
      + ENDING_PRESENTATION_TIMING.endingFadeOutDurationMs
      + MAIN_MENU_TITLE_FADE_IN_DURATION_MS,
    ).toBe(30_100);
  });

  it('rejects duplicate registry ids instead of animating one projection twice', () => {
    expect(() => createEndingSequencePresentation(1280, 720, [
      { id: 'item:desk-a', kind: 'furniture', x: 0, y: 0 },
      { id: 'item:desk-a', kind: 'furniture', x: 10, y: 10 },
    ])).toThrow(/duplicate ending target/i);
  });

  it('orders every phase monotonically after the final object has vanished', () => {
    const presentation = createEndingSequencePresentation(1280, 720, sources);
    const phases = [
      presentation.timeline.uiExit,
      presentation.timeline.objectVanish,
      presentation.timeline.staticFade,
      presentation.timeline.monitorReveal,
      presentation.timeline.roomReveal,
      presentation.timeline.powerOff,
    ];

    expect(presentation.timeline.shadowFade.startMs).toBe(presentation.timeline.objectVanish.startMs);
    expect(presentation.timeline.shadowFade.endMs).toBeLessThanOrEqual(presentation.timeline.objectVanish.endMs);
    expect(phases.every((phase) => phase.endMs >= phase.startMs)).toBe(true);
    expect(phases.every((phase, index) => index === 0 || phase.startMs >= phases[index - 1]!.endMs)).toBe(true);
    expect(presentation.targets.at(-1)?.endMs).toBe(presentation.timeline.objectVanish.endMs);
    expect(presentation.timeline.completionAtMs).toBe(presentation.timeline.totalDurationMs);
    expect(presentation.timeline.completionAtMs).toBe(presentation.timeline.powerOff.endMs);
  });

  it('uses the accepted monitor, power hold, and ending fade durations', () => {
    const presentation = createEndingSequencePresentation(1280, 720, sources);

    expect(presentation.timeline.staticFade.durationMs).toBe(3_000);
    expect(presentation.timeline.shadowFade.durationMs).toBe(700);
    expect(presentation.timeline.monitorReveal.durationMs).toBe(4_000);
    expect(presentation.timeline.roomReveal.durationMs).toBe(6_000);
    expect(presentation.timeline.powerOff.durationMs).toBe(2_000);
    expect(ENDING_PRESENTATION_TIMING.endingFadeOutDurationMs).toBe(3_000);
  });

  it('waits for UI exit and still completes the full monitor path when there are no removable objects', () => {
    const presentation = createEndingSequencePresentation(1280, 720, []);

    expect(presentation.targets).toEqual([]);
    expect(presentation.timeline.objectVanish).toEqual({ startMs: 700, endMs: 700, durationMs: 0 });
    expect(presentation.timeline.shadowFade).toEqual({ startMs: 700, endMs: 700, durationMs: 0 });
    expect(presentation.timeline.staticFade.startMs).toBe(700);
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
