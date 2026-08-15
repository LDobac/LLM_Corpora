import { describe, expect, it } from 'vitest';
import {
  createEndingMonitorAssetPlan,
  createEndingSequencePresentation,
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
    { id: 'ambient-character:founder', kind: 'ambient-character', x: 180, y: 190 },
    { id: 'item:desk-a', kind: 'furniture', x: 220, y: 210 },
    { id: 'character:researcher-a', kind: 'seated-character', x: 220, y: 210 },
    { id: 'ambient-decor:personal-pc', kind: 'ambient-decor', x: 120, y: 160 },
  ];

  it('creates one deterministic cue per unique visual target with strictly increasing start times', () => {
    const presentation = createEndingSequencePresentation(1280, 720, sources);
    const repeated = createEndingSequencePresentation(1280, 720, [...sources].reverse());

    expect(repeated).toEqual(presentation);
    expect(presentation.targets.map((target) => target.id)).toEqual([
      'ambient-decor:personal-pc',
      'ambient-character:founder',
      'character:researcher-a',
      'item:desk-a',
      'server:server-z',
      'item:rack-b',
    ]);
    expect(new Set(presentation.targets.map((target) => target.id)).size).toBe(sources.length);
    expect(presentation.targets.every((target, index, all) => index === 0 || target.startMs > all[index - 1]!.startMs)).toBe(true);
    expect(presentation.targets.every((target) => target.endMs > target.startMs)).toBe(true);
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

  it('starts static immediately and still completes the full monitor path when there are no removable objects', () => {
    const presentation = createEndingSequencePresentation(1280, 720, []);

    expect(presentation.targets).toEqual([]);
    expect(presentation.timeline.objectVanish).toEqual({ startMs: 0, endMs: 0, durationMs: 0 });
    expect(presentation.timeline.shadowFade).toEqual({ startMs: 0, endMs: 0, durationMs: 0 });
    expect(presentation.timeline.staticFade.startMs).toBe(0);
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
