import type { GameStatus } from '../game/domain/GameState';
import { FOUNDER_PERSON_ID } from '../game/domain/Workforce';
import type { RuntimeAssetResolution } from '../game/assets/RuntimeAssetContract';
import {
  resolveMonitorMetaProjection,
  type MonitorMetaPackage,
  type MonitorMetaState,
  type MonitorMetaViewId,
} from '../game/assets/MonitorMetaPackage';
import { RESEARCH_COMPLETION_NOTIFICATION_TIMING } from '../ui/ResearchCompletionNotificationPresentation';

export const ENDING_PRESENTATION_TIMING = {
  uiExitDurationMs: 700,
  peopleStartDelayMs: RESEARCH_COMPLETION_NOTIFICATION_TIMING.singularityDurationMs / 2,
  targetDurationMs: 700,
  targetStaggerMs: 700,
  peopleGoneHoldDurationMs: 3_000,
  staticFadeDurationMs: 5_250,
  monitorRevealDurationMs: 7_000,
  roomRevealDurationMs: 10_500,
  powerOffHoldDurationMs: 2_000,
  titleStaticFadeInDurationMs: 4_000,
} as const;

export const ENDING_TARGET_VANISH_PRESENTATION = {
  offset: { x: 26, y: -12 },
  scale: { x: 0.14, y: 1.18 },
  alpha: 0,
  ease: 'Back.easeIn',
} as const;

export type EndingTargetKind =
  | 'furniture'
  | 'server-rack'
  | 'server'
  | 'seated-character'
  | 'ambient-character'
  | 'ambient-decor';

interface EndingTargetSourceBase {
  readonly id: string;
  readonly x: number;
  readonly y: number;
}

export type EndingPersonTargetSource = EndingTargetSourceBase & {
  readonly kind: 'seated-character' | 'ambient-character';
  readonly personId: string;
};

export type EndingTargetSource = EndingPersonTargetSource | EndingTargetSourceBase & {
  readonly kind: Exclude<EndingTargetKind, EndingPersonTargetSource['kind']>;
  readonly personId?: never;
};

export type EndingTargetCue = EndingTargetSource & {
  readonly index: number;
  readonly startMs: number;
  readonly endMs: number;
  readonly durationMs: number;
};

export type EndingPersonTargetCue = EndingPersonTargetSource & Omit<EndingTargetCue, keyof EndingTargetSource>;

export interface EndingPersonSequencePresentation {
  readonly targets: readonly EndingPersonTargetCue[];
  readonly completionAtMs: number;
  readonly durationMs: number;
}

export interface EndingTargetTransform {
  readonly x: number;
  readonly y: number;
  readonly scaleX: number;
  readonly scaleY: number;
}

export interface EndingTargetVanishTweenPresentation extends EndingTargetTransform {
  readonly alpha: number;
  readonly delay: number;
  readonly duration: number;
  readonly ease: string;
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
    readonly uiExit: EndingTimelinePhase;
    readonly singularityNotice: EndingTimelinePhase;
    readonly objectVanish: EndingTimelinePhase;
    readonly shadowFade: EndingTimelinePhase;
    readonly peopleGoneHold: EndingTimelinePhase;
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

  const uiExit = phase(0, ENDING_PRESENTATION_TIMING.uiExitDurationMs);
  const singularityNotice = phase(0, RESEARCH_COMPLETION_NOTIFICATION_TIMING.singularityDurationMs);
  const objectVanishStartMs = ENDING_PRESENTATION_TIMING.peopleStartDelayMs;
  const personSequence = createEndingPersonSequencePresentation(sources, objectVanishStartMs);
  const targets = personSequence.targets;
  const objectVanishEndMs = personSequence.completionAtMs;
  const objectVanish = phase(objectVanishStartMs, objectVanishEndMs);
  const shadowFade = phase(objectVanishStartMs, objectVanishStartMs);
  const peopleGoneHold = phase(
    objectVanish.endMs,
    objectVanish.endMs + ENDING_PRESENTATION_TIMING.peopleGoneHoldDurationMs,
  );
  const staticFade = phase(peopleGoneHold.endMs, peopleGoneHold.endMs + ENDING_PRESENTATION_TIMING.staticFadeDurationMs);
  const monitorReveal = phase(staticFade.endMs, staticFade.endMs + ENDING_PRESENTATION_TIMING.monitorRevealDurationMs);
  const roomReveal = phase(monitorReveal.endMs, monitorReveal.endMs + ENDING_PRESENTATION_TIMING.roomRevealDurationMs);
  const powerOff = phase(roomReveal.endMs, roomReveal.endMs + ENDING_PRESENTATION_TIMING.powerOffHoldDurationMs);
  return {
    targets,
    timeline: {
      uiExit,
      singularityNotice,
      objectVanish,
      shadowFade,
      peopleGoneHold,
      staticFade,
      monitorReveal,
      roomReveal,
      powerOff,
      completionAtMs: powerOff.endMs,
      totalDurationMs: powerOff.endMs,
    },
  };
}

/** Builds the monitor-only tail after the last facility visit has completed. */
export function createEndingMonitorSequencePresentation(startMs = 0): EndingSequencePresentation {
  if (!Number.isFinite(startMs) || startMs < 0) throw new Error('Ending monitor sequence start must be non-negative.');
  const empty = phase(startMs, startMs);
  const staticFade = phase(startMs, startMs + ENDING_PRESENTATION_TIMING.staticFadeDurationMs);
  const monitorReveal = phase(staticFade.endMs, staticFade.endMs + ENDING_PRESENTATION_TIMING.monitorRevealDurationMs);
  const roomReveal = phase(monitorReveal.endMs, monitorReveal.endMs + ENDING_PRESENTATION_TIMING.roomRevealDurationMs);
  const powerOff = phase(roomReveal.endMs, roomReveal.endMs + ENDING_PRESENTATION_TIMING.powerOffHoldDurationMs);
  return {
    targets: [],
    timeline: {
      uiExit: empty,
      singularityNotice: empty,
      objectVanish: empty,
      shadowFade: empty,
      peopleGoneHold: empty,
      staticFade,
      monitorReveal,
      roomReveal,
      powerOff,
      completionAtMs: powerOff.endMs,
      totalDurationMs: powerOff.endMs,
    },
  };
}

/** Visits the active non-final facility first, preserves display order, and leaves the founder facility until last. */
export function createEndingFacilityVisitOrder(
  activeFacilityId: string | null,
  facilityIds: readonly string[],
  finalFacilityId: string,
): readonly string[] {
  const uniqueIds = new Set(facilityIds);
  if (uniqueIds.size !== facilityIds.length) throw new Error('Ending facility visit order requires unique facility ids.');
  if (!uniqueIds.has(finalFacilityId)) {
    throw new Error(`Ending final facility '${finalFacilityId}' is not available.`);
  }
  const precedingFacilityIds = facilityIds.filter((facilityId) => facilityId !== finalFacilityId);
  if (activeFacilityId === null || !precedingFacilityIds.includes(activeFacilityId)) {
    return [...precedingFacilityIds, finalFacilityId];
  }
  return [
    activeFacilityId,
    ...precedingFacilityIds.filter((facilityId) => facilityId !== activeFacilityId),
    finalFacilityId,
  ];
}

/** Selects only not-yet-removed people and assigns complete, non-overlapping disappearance cues. */
export function createEndingPersonSequencePresentation(
  sources: readonly EndingTargetSource[],
  startMs = 0,
  removedPersonIds: ReadonlySet<string> = new Set(),
): EndingPersonSequencePresentation {
  if (!Number.isFinite(startMs) || startMs < 0) throw new Error('Ending person sequence start must be non-negative.');
  const seenTargetIds = new Set<string>();
  const seenPersonIds = new Set<string>();
  const people: EndingPersonTargetSource[] = [];
  for (const source of sources) {
    if (seenTargetIds.has(source.id)) throw new Error(`Duplicate ending target '${source.id}'.`);
    seenTargetIds.add(source.id);
    if (!isEndingPersonTargetSource(source) || removedPersonIds.has(source.personId)) continue;
    if (seenPersonIds.has(source.personId)) throw new Error(`Duplicate ending person '${source.personId}'.`);
    seenPersonIds.add(source.personId);
    people.push(source);
  }
  people.sort(compareEndingPersonTargetSources);
  const targets = people.map((source, index): EndingPersonTargetCue => {
    const cueStartMs = startMs + ENDING_PRESENTATION_TIMING.targetStaggerMs * index;
    return {
      ...source,
      index,
      startMs: cueStartMs,
      endMs: cueStartMs + ENDING_PRESENTATION_TIMING.targetDurationMs,
      durationMs: ENDING_PRESENTATION_TIMING.targetDurationMs,
    };
  });
  const completionAtMs = targets.at(-1)?.endMs ?? startMs;
  return { targets, completionAtMs, durationMs: completionAtMs - startMs };
}

/** Resolves a required projection before any ending tweens are scheduled. */
export function requireEndingTargetObjects<T>(
  registry: ReadonlyMap<string, { readonly objects: readonly T[] }>,
  cueId: string,
): readonly T[] {
  const registered = registry.get(cueId);
  if (registered === undefined) throw new Error(`Missing ending target '${cueId}'.`);
  return registered.objects;
}

/** Projects a cue and the object's current transform through the authored vanish treatment. */
export function createEndingTargetVanishTweenPresentation(
  cue: EndingTargetCue,
  transform: EndingTargetTransform,
): EndingTargetVanishTweenPresentation {
  return {
    x: transform.x + ENDING_TARGET_VANISH_PRESENTATION.offset.x,
    y: transform.y + ENDING_TARGET_VANISH_PRESENTATION.offset.y,
    scaleX: transform.scaleX * ENDING_TARGET_VANISH_PRESENTATION.scale.x,
    scaleY: transform.scaleY * ENDING_TARGET_VANISH_PRESENTATION.scale.y,
    alpha: ENDING_TARGET_VANISH_PRESENTATION.alpha,
    delay: cue.startMs,
    duration: cue.durationMs,
    ease: ENDING_TARGET_VANISH_PRESENTATION.ease,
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

function compareEndingPersonTargetSources(
  left: EndingPersonTargetSource,
  right: EndingPersonTargetSource,
): number {
  return Number(left.personId === FOUNDER_PERSON_ID) - Number(right.personId === FOUNDER_PERSON_ID)
    || left.y - right.y
    || left.x - right.x
    || KIND_SORT_ORDER[left.kind] - KIND_SORT_ORDER[right.kind]
    || compareStableId(left.id, right.id);
}

function isEndingPersonTargetSource(source: EndingTargetSource): source is EndingPersonTargetSource {
  return source.kind === 'seated-character' || source.kind === 'ambient-character';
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
