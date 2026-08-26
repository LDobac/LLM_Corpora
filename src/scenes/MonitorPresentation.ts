import type { RuntimeAssetResolution } from '../game/assets/RuntimeAssetContract';

export const MONITOR_META_ROOM_PACKAGE_REVISION = 'monitor-meta-r02';
export const MONITOR_STATIC_REFRESH_MS = 52;
export const MONITOR_STATIC_SEGMENT_COUNT = 54;
export const MONITOR_ENTRY_FADE_EASE = 'Sine.easeInOut';

export const MONITOR_META_ROOM_TEXTURE_KEYS: Readonly<Record<RuntimeAssetResolution, string>> = {
  '1x': 'llm.presentation::monitor-meta/room::monitor-meta-r02::1x',
  '2x': 'llm.presentation::monitor-meta/room::monitor-meta-r02::2x',
};

export const MONITOR_META_ROOM_SCREEN_APERTURE_1X = {
  x: 190,
  y: 107,
  width: 900,
  height: 506,
} as const;

const MONITOR_LOGICAL_WIDTH = 1280;
const MONITOR_LOGICAL_HEIGHT = 720;
const MONITOR_ENTRY_OVERSCAN = 1.08;

export const MONITOR_ENTRY_TIMING = {
  interfaceFadeDurationMs: 180,
  staticSurgeDurationMs: 240,
  zoomDelayMs: 90,
  zoomDurationMs: 920,
  fullStaticHoldDurationMs: 160,
  staticFadeOutDurationMs: 820,
} as const;

export const MONITOR_TITLE_RETURN_TIMING = {
  zoomOutDurationMs: 4_000,
  interfaceFadeInDurationMs: 1_500,
} as const;

export interface MonitorRectangle {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface MonitorRoomAsset {
  readonly resolution: RuntimeAssetResolution;
  readonly pixelScale: 1 | 2;
  readonly textureKey: string;
  readonly publicUrl: string;
  readonly dimensions: readonly [number, number];
  readonly displayScale: 1 | 0.5;
}

export interface MonitorScreenGeometry {
  readonly aperture: MonitorRectangle;
  readonly center: { readonly x: number; readonly y: number };
  readonly scale: number;
}

export interface MonitorStaticSegment extends MonitorRectangle {
  readonly alpha: number;
  readonly tone: 'cool' | 'white';
}

export interface MonitorStaticFrame {
  readonly flickerAlpha: number;
  readonly segments: readonly MonitorStaticSegment[];
}

export interface MonitorTimelinePhase {
  readonly startMs: number;
  readonly endMs: number;
  readonly durationMs: number;
}

export interface MonitorStaticSequence {
  next(aperture: MonitorRectangle, segmentCount?: number): MonitorStaticFrame | null;
  stop(): void;
  isActive(): boolean;
}

export interface MonitorEntryPresentation {
  readonly from: { readonly x: number; readonly y: number; readonly scale: 1 };
  readonly to: { readonly x: number; readonly y: number; readonly scale: number };
  readonly timeline: {
    readonly interfaceFade: MonitorTimelinePhase;
    readonly staticSurge: MonitorTimelinePhase;
    readonly zoom: MonitorTimelinePhase;
    readonly fullStatic: MonitorTimelinePhase;
    readonly staticFadeOut: MonitorTimelinePhase;
    readonly inGameFadeIn: MonitorTimelinePhase;
    readonly completionAtMs: number;
    readonly totalDurationMs: number;
  };
}

export interface MonitorTitleReturnPresentation {
  readonly from: MonitorEntryPresentation['to'];
  readonly to: MonitorEntryPresentation['from'];
  readonly timeline: {
    readonly zoomOut: MonitorTimelinePhase;
    readonly interfaceFadeIn: MonitorTimelinePhase;
    readonly completionAtMs: number;
    readonly totalDurationMs: number;
  };
}

export interface InGameEntryTransitionData {
  readonly entryFadeInDurationMs?: number;
}

const MONITOR_ROOM_ASSETS: Readonly<Record<RuntimeAssetResolution, MonitorRoomAsset>> = {
  '1x': {
    resolution: '1x',
    pixelScale: 1,
    textureKey: MONITOR_META_ROOM_TEXTURE_KEYS['1x'],
    publicUrl: '/assets/runtime/monitor-meta/r02/monitor-meta-room_1x.webp',
    dimensions: [1280, 720],
    displayScale: 1,
  },
  '2x': {
    resolution: '2x',
    pixelScale: 2,
    textureKey: MONITOR_META_ROOM_TEXTURE_KEYS['2x'],
    publicUrl: '/assets/runtime/monitor-meta/r02/monitor-meta-room_2x.webp',
    dimensions: [2560, 1440],
    displayScale: 0.5,
  },
};

export function getMonitorRoomAsset(resolution: RuntimeAssetResolution): MonitorRoomAsset {
  return MONITOR_ROOM_ASSETS[resolution];
}

export function getMonitorScreenGeometry(width: number, height: number): MonitorScreenGeometry {
  const scale = Math.min(width / MONITOR_LOGICAL_WIDTH, height / MONITOR_LOGICAL_HEIGHT);
  const offsetX = (width - MONITOR_LOGICAL_WIDTH * scale) / 2;
  const offsetY = (height - MONITOR_LOGICAL_HEIGHT * scale) / 2;
  const aperture = {
    x: offsetX + MONITOR_META_ROOM_SCREEN_APERTURE_1X.x * scale,
    y: offsetY + MONITOR_META_ROOM_SCREEN_APERTURE_1X.y * scale,
    width: MONITOR_META_ROOM_SCREEN_APERTURE_1X.width * scale,
    height: MONITOR_META_ROOM_SCREEN_APERTURE_1X.height * scale,
  };
  return {
    aperture,
    center: {
      x: aperture.x + aperture.width / 2,
      y: aperture.y + aperture.height / 2,
    },
    scale,
  };
}

export function createMonitorScanlinePresentation(aperture: MonitorRectangle, spacing = 4): readonly number[] {
  if (!Number.isFinite(spacing) || spacing <= 0) throw new Error('Monitor scanline spacing must be positive.');
  const lines: number[] = [];
  for (let y = aperture.y + spacing / 2; y < aperture.y + aperture.height; y += spacing) lines.push(y);
  return lines;
}

export function createMonitorStaticFrame(seed: number, aperture: MonitorRectangle, segmentCount = MONITOR_STATIC_SEGMENT_COUNT): MonitorStaticFrame {
  if (!Number.isInteger(segmentCount) || segmentCount < 0) throw new Error('Monitor static segment count must be a non-negative integer.');
  let state = seed >>> 0;
  const next = () => {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
    return state / 0x1_0000_0000;
  };
  const segments = Array.from({ length: segmentCount }, () => {
    const width = Math.min(aperture.width, 2 + Math.floor(next() * Math.max(2, aperture.width * 0.055)));
    const height = Math.min(aperture.height, next() > 0.86 ? 2 : 1);
    return {
      x: aperture.x + next() * Math.max(0, aperture.width - width),
      y: aperture.y + next() * Math.max(0, aperture.height - height),
      width,
      height,
      alpha: 0.035 + next() * 0.145,
      tone: next() > 0.78 ? 'cool' as const : 'white' as const,
    };
  });
  return {
    flickerAlpha: 0.018 + next() * 0.032,
    segments,
  };
}

/** A render-generation guard: once stopped, a queued timer callback cannot produce another frame. */
export function createMonitorStaticSequence(initialSeed: number): MonitorStaticSequence {
  let seed = initialSeed >>> 0;
  let active = true;
  return {
    next(aperture, segmentCount) {
      if (!active) return null;
      const frame = createMonitorStaticFrame(seed, aperture, segmentCount);
      seed = (seed + 1) >>> 0;
      return frame;
    },
    stop() { active = false; },
    isActive: () => active,
  };
}

export function createMonitorEntryPresentation(width: number, height: number): MonitorEntryPresentation {
  const screen = getMonitorScreenGeometry(width, height);
  const targetScale = Math.max(width / screen.aperture.width, height / screen.aperture.height) * MONITOR_ENTRY_OVERSCAN;
  const interfaceFade = phase(0, MONITOR_ENTRY_TIMING.interfaceFadeDurationMs);
  const staticSurge = phase(0, MONITOR_ENTRY_TIMING.staticSurgeDurationMs);
  const zoom = phase(MONITOR_ENTRY_TIMING.zoomDelayMs, MONITOR_ENTRY_TIMING.zoomDelayMs + MONITOR_ENTRY_TIMING.zoomDurationMs);
  const fullStatic = phase(zoom.endMs, zoom.endMs + MONITOR_ENTRY_TIMING.fullStaticHoldDurationMs);
  const staticFadeOut = phase(fullStatic.endMs, fullStatic.endMs + MONITOR_ENTRY_TIMING.staticFadeOutDurationMs);
  const inGameFadeIn = phase(staticFadeOut.startMs, staticFadeOut.endMs);
  return {
    from: { x: 0, y: 0, scale: 1 },
    to: {
      x: width / 2 - screen.center.x * targetScale,
      y: height / 2 - screen.center.y * targetScale,
      scale: targetScale,
    },
    timeline: {
      interfaceFade,
      staticSurge,
      zoom,
      fullStatic,
      staticFadeOut,
      inGameFadeIn,
      completionAtMs: staticFadeOut.endMs,
      totalDurationMs: staticFadeOut.endMs,
    },
  };
}

/** Reverses the monitor-entry camera move, then reveals the title interface after the monitor is fully framed. */
export function createMonitorTitleReturnPresentation(width: number, height: number): MonitorTitleReturnPresentation {
  const monitorEntry = createMonitorEntryPresentation(width, height);
  const zoomOut = phase(0, MONITOR_TITLE_RETURN_TIMING.zoomOutDurationMs);
  const interfaceFadeIn = phase(
    zoomOut.endMs,
    zoomOut.endMs + MONITOR_TITLE_RETURN_TIMING.interfaceFadeInDurationMs,
  );
  return {
    from: monitorEntry.to,
    to: monitorEntry.from,
    timeline: {
      zoomOut,
      interfaceFadeIn,
      completionAtMs: interfaceFadeIn.endMs,
      totalDurationMs: interfaceFadeIn.endMs,
    },
  };
}

function phase(startMs: number, endMs: number): MonitorTimelinePhase {
  return { startMs, endMs, durationMs: endMs - startMs };
}
