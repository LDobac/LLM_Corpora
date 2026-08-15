import type { GameStatus } from '../game/domain/GameState';
import type { RuntimeAssetResolution } from '../game/assets/RuntimeAssetContract';
import {
  resolveMonitorMetaProjection,
  type MonitorMetaPackage,
  type MonitorMetaState,
  type MonitorMetaViewId,
} from '../game/assets/MonitorMetaPackage';

export const ENDING_PRESENTATION_TIMING = {
  firstTargetDelayMs: 140,
  targetDurationMs: 220,
  preferredTargetStaggerMs: 110,
  maximumTargetStaggerSpanMs: 4_000,
  shadowFadeDurationMs: 200,
  staticFadeDurationMs: 760,
  monitorRevealDurationMs: 900,
  roomRevealDurationMs: 1_050,
  powerOffHoldDurationMs: 440,
} as const;

export type EndingTargetKind =
  | 'furniture'
  | 'server-rack'
  | 'server'
  | 'seated-character'
  | 'ambient-character'
  | 'ambient-decor';

export interface EndingTargetSource {
  readonly id: string;
  readonly kind: EndingTargetKind;
  readonly x: number;
  readonly y: number;
}

export interface EndingTargetCue extends EndingTargetSource {
  readonly index: number;
  readonly startMs: number;
  readonly endMs: number;
  readonly durationMs: number;
}

export interface EndingTimelinePhase {
  readonly startMs: number;
  readonly endMs: number;
  readonly durationMs: number;
}

export interface EndingMonitorAssetFrame {
  readonly viewId: MonitorMetaViewId;
  readonly state: MonitorMetaState;
  readonly textureKey: string;
  readonly displayScale: 1 | 0.5;
  readonly screenRect1x: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  };
}

export interface EndingMonitorAssetTransition {
  readonly transition: 'fade-in' | 'cross-fade' | 'hard-cut';
  readonly from: EndingMonitorAssetFrame | null;
  readonly to: EndingMonitorAssetFrame;
}

export interface EndingMonitorAssetPlan {
  readonly staticFade: EndingMonitorAssetTransition;
  readonly monitorReveal: EndingMonitorAssetTransition;
  readonly roomReveal: EndingMonitorAssetTransition;
  readonly powerOff: EndingMonitorAssetTransition;
}

export interface EndingSequencePresentation {
  readonly targets: readonly EndingTargetCue[];
  readonly timeline: {
    readonly objectVanish: EndingTimelinePhase;
    readonly shadowFade: EndingTimelinePhase;
    readonly staticFade: EndingTimelinePhase;
    readonly monitorReveal: EndingTimelinePhase;
    readonly roomReveal: EndingTimelinePhase;
    readonly powerOff: EndingTimelinePhase;
    readonly completionAtMs: number;
    readonly totalDurationMs: number;
  };
}

const KIND_SORT_ORDER: Readonly<Record<EndingTargetKind, number>> = {
  'ambient-decor': 0,
  'ambient-character': 1,
  'seated-character': 2,
  furniture: 3,
  server: 4,
  'server-rack': 5,
};

/** Starts on the durable ending state, including when an ending save is reloaded. */
export function shouldStartEndingPresentation(previousStatus: GameStatus | null, nextStatus: GameStatus): boolean {
  return nextStatus === 'ending' && previousStatus !== 'ending';
}

/** Builds the deterministic visual-only target order and the complete ending timeline. */
export function createEndingSequencePresentation(
  width: number,
  height: number,
  sources: readonly EndingTargetSource[] = [],
): EndingSequencePresentation {
  if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(height) || height <= 0) {
    throw new Error('Ending presentation viewport dimensions must be positive.');
  }
  const seen = new Set<string>();
  for (const source of sources) {
    if (seen.has(source.id)) throw new Error(`Duplicate ending target '${source.id}'.`);
    seen.add(source.id);
  }

  const orderedSources = [...sources].sort(compareEndingTargetSources);
  const targetCount = orderedSources.length;
  const staggerMs = targetCount <= 1
    ? 0
    : Math.min(
        ENDING_PRESENTATION_TIMING.preferredTargetStaggerMs,
        ENDING_PRESENTATION_TIMING.maximumTargetStaggerSpanMs / (targetCount - 1),
      );
  const objectVanishStartMs = targetCount === 0 ? 0 : ENDING_PRESENTATION_TIMING.firstTargetDelayMs;
  const targets = orderedSources.map((source, index): EndingTargetCue => {
    const startMs = objectVanishStartMs + staggerMs * index;
    return {
      ...source,
      index,
      startMs,
      endMs: startMs + ENDING_PRESENTATION_TIMING.targetDurationMs,
      durationMs: ENDING_PRESENTATION_TIMING.targetDurationMs,
    };
  });
  const objectVanishEndMs = targets.at(-1)?.endMs ?? 0;
  const objectVanish = phase(objectVanishStartMs, objectVanishEndMs);
  const shadowFade = targetCount === 0
    ? phase(0, 0)
    : phase(
        objectVanish.startMs,
        Math.min(objectVanish.endMs, objectVanish.startMs + ENDING_PRESENTATION_TIMING.shadowFadeDurationMs),
      );
  const staticFade = phase(objectVanish.endMs, objectVanish.endMs + ENDING_PRESENTATION_TIMING.staticFadeDurationMs);
  const monitorReveal = phase(staticFade.endMs, staticFade.endMs + ENDING_PRESENTATION_TIMING.monitorRevealDurationMs);
  const roomReveal = phase(monitorReveal.endMs, monitorReveal.endMs + ENDING_PRESENTATION_TIMING.roomRevealDurationMs);
  const powerOff = phase(roomReveal.endMs, roomReveal.endMs + ENDING_PRESENTATION_TIMING.powerOffHoldDurationMs);
  return {
    targets,
    timeline: {
      objectVanish,
      shadowFade,
      staticFade,
      monitorReveal,
      roomReveal,
      powerOff,
      completionAtMs: powerOff.endMs,
      totalDurationMs: powerOff.endMs,
    },
  };
}

/** Resolves the authored camera-path bitmaps required at each ending phase. */
export function createEndingMonitorAssetPlan(
  runtimePackage: MonitorMetaPackage,
  resolution: RuntimeAssetResolution,
): EndingMonitorAssetPlan {
  const closeLive = endingMonitorFrame(runtimePackage, 'monitor-close', 'live', resolution);
  const midLive = endingMonitorFrame(runtimePackage, 'monitor-mid', 'live', resolution);
  const wideLive = endingMonitorFrame(runtimePackage, 'room-wide', 'live', resolution);
  const wideBlack = endingMonitorFrame(runtimePackage, 'room-wide', 'black', resolution);
  return {
    staticFade: { transition: 'fade-in', from: null, to: closeLive },
    monitorReveal: { transition: 'cross-fade', from: closeLive, to: midLive },
    roomReveal: { transition: 'cross-fade', from: midLive, to: wideLive },
    powerOff: { transition: 'hard-cut', from: wideLive, to: wideBlack },
  };
}

/** The domain completion command is not eligible before the power-off hold has ended. */
export function shouldCompleteEndingAt(
  elapsedMs: number,
  presentation: EndingSequencePresentation,
): boolean {
  return Number.isFinite(elapsedMs) && elapsedMs >= presentation.timeline.completionAtMs;
}

function compareEndingTargetSources(left: EndingTargetSource, right: EndingTargetSource): number {
  return left.y - right.y
    || left.x - right.x
    || KIND_SORT_ORDER[left.kind] - KIND_SORT_ORDER[right.kind]
    || compareStableId(left.id, right.id);
}

function compareStableId(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

function phase(startMs: number, endMs: number): EndingTimelinePhase {
  return { startMs, endMs, durationMs: endMs - startMs };
}

function endingMonitorFrame(
  runtimePackage: MonitorMetaPackage,
  viewId: MonitorMetaViewId,
  state: MonitorMetaState,
  resolution: RuntimeAssetResolution,
): EndingMonitorAssetFrame {
  const projection = resolveMonitorMetaProjection(runtimePackage, viewId, state, resolution);
  return {
    viewId,
    state,
    textureKey: projection.representation.textureKey,
    displayScale: projection.displayScale,
    screenRect1x: projection.view.screenRect1x,
  };
}
