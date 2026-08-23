import type { IsoPoint } from './IsometricGeometry';
import type { FacilityAmbientEffect } from '../game/domain/Facilities';

export const WINDOW_MORNING_LIGHT_CONFIG = {
  shaftColor: 0xffe6a3,
  dustColor: 0xfff4c7,
  shaftPulse: {
    alpha: 0.82,
    durationMs: 3900,
    ease: 'Sine.easeInOut',
  },
  apertureOffsetFromLeftModule: { x: 4, y: -70 },
  shafts: [
    { start: [[0, 0], [12, 6]], end: [[-34, 113], [-54, 108]], alpha: 0.075 },
    { start: [[18, 7], [42, 18]], end: [[-22, 126], [-57, 119]], alpha: 0.105 },
    { start: [[42, 18], [55, 25]], end: [[-1, 120], [-19, 117]], alpha: 0.065 },
  ],
  dustLayers: [
    { durationMs: 5200, drift: { x: -3, y: -7 }, alphaRange: [0.45, 0.85] as const },
    { durationMs: 6800, drift: { x: 4, y: -9 }, alphaRange: [0.3, 0.72] as const },
    { durationMs: 8300, drift: { x: -2, y: -5 }, alphaRange: [0.38, 0.78] as const },
  ],
} as const;

interface RearWindowModule {
  readonly frame: string;
  readonly worldPosition: IsoPoint;
}

export interface WindowLightShaftPresentation {
  readonly points: readonly IsoPoint[];
  readonly color: number;
  readonly alpha: number;
}

export interface WindowDustMotePresentation extends IsoPoint {
  readonly radius: number;
  readonly alpha: number;
}

export interface WindowDustLayerPresentation {
  readonly motes: readonly WindowDustMotePresentation[];
  readonly color: number;
  readonly durationMs: number;
  readonly drift: IsoPoint;
  readonly alphaRange: readonly [number, number];
  readonly delayMs: number;
}

export interface WindowMorningLightPresentation {
  readonly shafts: readonly WindowLightShaftPresentation[];
  readonly dustLayers: readonly WindowDustLayerPresentation[];
}

export function createWindowMorningLightPresentation(input: {
  readonly ambientEffect?: FacilityAmbientEffect;
  readonly rearModules: readonly RearWindowModule[];
  readonly windowFrames?: readonly [string, string];
}): WindowMorningLightPresentation | null {
  if (input.ambientEffect !== 'window-morning-light' || input.windowFrames === undefined) return null;
  const [leftWindowFrame, rightWindowFrame] = input.windowFrames;
  const leftWindow = input.rearModules.find((module) => module.frame === leftWindowFrame);
  const rightWindow = input.rearModules.find((module) => module.frame === rightWindowFrame);
  if (leftWindow === undefined || rightWindow === undefined) return null;
  const aperture = {
    x: leftWindow.worldPosition.x + WINDOW_MORNING_LIGHT_CONFIG.apertureOffsetFromLeftModule.x,
    y: leftWindow.worldPosition.y + WINDOW_MORNING_LIGHT_CONFIG.apertureOffsetFromLeftModule.y,
  };
  const shafts = WINDOW_MORNING_LIGHT_CONFIG.shafts.map((shaft): WindowLightShaftPresentation => ({
    points: [...shaft.start, ...shaft.end].map(([x, y]) => ({ x: aperture.x + x, y: aperture.y + y })),
    color: WINDOW_MORNING_LIGHT_CONFIG.shaftColor,
    alpha: shaft.alpha,
  }));
  const dustMotes = createDustMotes(aperture);
  const dustLayers = WINDOW_MORNING_LIGHT_CONFIG.dustLayers.map((layer, index): WindowDustLayerPresentation => ({
    motes: dustMotes.filter((_, moteIndex) => moteIndex % WINDOW_MORNING_LIGHT_CONFIG.dustLayers.length === index),
    color: WINDOW_MORNING_LIGHT_CONFIG.dustColor,
    durationMs: layer.durationMs,
    drift: layer.drift,
    alphaRange: layer.alphaRange,
    delayMs: index * 620,
  }));
  return { shafts, dustLayers };
}

function createDustMotes(aperture: IsoPoint): readonly WindowDustMotePresentation[] {
  const moteData = [
    [15, 25, 1.1, 0.42], [30, 33, 0.8, 0.34], [43, 42, 1.4, 0.46],
    [3, 48, 0.9, 0.3], [23, 54, 1.6, 0.52], [37, 61, 1, 0.38],
    [-9, 70, 1.3, 0.4], [11, 77, 0.8, 0.28], [30, 84, 1.5, 0.48],
    [-25, 91, 1, 0.36], [-3, 98, 1.4, 0.44], [19, 104, 0.9, 0.32],
    [-37, 110, 1.2, 0.38], [-18, 116, 0.8, 0.3], [4, 123, 1.3, 0.42],
  ] as const;
  return moteData.map(([x, y, radius, alpha]) => ({
    x: aperture.x + x,
    y: aperture.y + y,
    radius,
    alpha,
  }));
}
