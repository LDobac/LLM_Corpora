import type { FacilityAmbientEffect } from '../game/domain/Facilities';

export const SPACE_STARFIELD_CONFIG = {
  texture: {
    key: 'llm.office::space-star-particle',
    size: 10,
    coreColor: 0xffffff,
    glowColor: 0xcfe8ff,
  },
  maxAliveParticles: 32,
  frequencyMs: 240,
  prewarmMs: 7600,
  lifespanMs: { min: 4200, max: 7600 },
  driftX: { min: -0.4, max: 0.4 },
  driftY: { min: -0.28, max: 0.08 },
  scale: { min: 0.34, max: 1.08 },
  alphaValues: [0, 0.82, 0.22, 0.68, 0] as const,
  alphaInterpolation: 'linear',
  tints: [0xffffff, 0xcfe8ff, 0xffe8bf] as const,
} as const;

export interface SpaceStarfieldPresentation {
  readonly bounds: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  };
  readonly maxAliveParticles: number;
  readonly frequencyMs: number;
  readonly prewarmMs: number;
  readonly lifespanMs: { readonly min: number; readonly max: number };
  readonly driftX: { readonly min: number; readonly max: number };
  readonly driftY: { readonly min: number; readonly max: number };
  readonly scale: { readonly min: number; readonly max: number };
  readonly alphaValues: readonly number[];
  readonly alphaInterpolation: 'linear';
  readonly tints: readonly number[];
}

/** Creates a camera-counter-scaled, low-density star field from semantic facility data. */
export function createSpaceStarfieldPresentation(input: {
  readonly ambientEffect?: FacilityAmbientEffect;
  readonly viewport: { readonly width: number; readonly height: number };
  readonly zoom: number;
}): SpaceStarfieldPresentation | null {
  if (input.ambientEffect !== 'space-starfield') return null;
  if (!Number.isFinite(input.viewport.width)
    || !Number.isFinite(input.viewport.height)
    || input.viewport.width <= 0
    || input.viewport.height <= 0) {
    throw new Error('Invalid space starfield viewport.');
  }
  if (!Number.isFinite(input.zoom) || input.zoom <= 0) {
    throw new Error('Invalid space starfield zoom.');
  }
  const width = input.viewport.width / input.zoom;
  const height = input.viewport.height / input.zoom;
  return {
    bounds: {
      x: (input.viewport.width - width) / 2,
      y: (input.viewport.height - height) / 2,
      width,
      height,
    },
    maxAliveParticles: SPACE_STARFIELD_CONFIG.maxAliveParticles,
    frequencyMs: SPACE_STARFIELD_CONFIG.frequencyMs,
    prewarmMs: SPACE_STARFIELD_CONFIG.prewarmMs,
    lifespanMs: SPACE_STARFIELD_CONFIG.lifespanMs,
    driftX: SPACE_STARFIELD_CONFIG.driftX,
    driftY: SPACE_STARFIELD_CONFIG.driftY,
    scale: SPACE_STARFIELD_CONFIG.scale,
    alphaValues: SPACE_STARFIELD_CONFIG.alphaValues,
    alphaInterpolation: SPACE_STARFIELD_CONFIG.alphaInterpolation,
    tints: SPACE_STARFIELD_CONFIG.tints,
  };
}
