import { describe, expect, it } from 'vitest';
import {
  SPACE_STARFIELD_CONFIG,
  createSpaceStarfieldPresentation,
} from './SpaceStarfieldPresentation';

describe('space starfield presentation', () => {
  it('creates a low-density, prewarmed twinkle field only for the semantic space capability', () => {
    expect(createSpaceStarfieldPresentation({
      ambientEffect: undefined,
      viewport: { width: 1280, height: 720 },
      zoom: 1,
    })).toBeNull();

    const presentation = createSpaceStarfieldPresentation({
      ambientEffect: 'space-starfield',
      viewport: { width: 1280, height: 720 },
      zoom: 1,
    });

    expect(presentation).toEqual(expect.objectContaining({
      bounds: { x: 0, y: 0, width: 1280, height: 720 },
      maxAliveParticles: 32,
      frequencyMs: 240,
      prewarmMs: 7600,
      lifespanMs: { min: 4200, max: 7600 },
    }));
    expect(presentation?.alphaValues).toEqual([0, 0.82, 0.22, 0.68, 0]);
    expect(presentation?.tints).toContain(0xffe8bf);
  });

  it('counter-scales its full-screen emission bounds with camera zoom', () => {
    expect(createSpaceStarfieldPresentation({
      ambientEffect: 'space-starfield',
      viewport: { width: 1280, height: 720 },
      zoom: 1.6,
    })?.bounds).toEqual({ x: 240, y: 135, width: 800, height: 450 });
  });

  it('owns particle texture and motion tuning outside OfficeScene', () => {
    expect(SPACE_STARFIELD_CONFIG).toEqual(expect.objectContaining({
      texture: {
        key: 'llm.office::space-star-particle',
        size: 10,
        coreColor: 0xffffff,
        glowColor: 0xcfe8ff,
      },
      driftX: { min: -0.4, max: 0.4 },
      driftY: { min: -0.28, max: 0.08 },
      scale: { min: 0.34, max: 1.08 },
      alphaInterpolation: 'linear',
    }));
  });

  it('rejects invalid viewport and zoom values instead of emitting a partial field', () => {
    expect(() => createSpaceStarfieldPresentation({
      ambientEffect: 'space-starfield',
      viewport: { width: 0, height: 720 },
      zoom: 1,
    })).toThrow('Invalid space starfield viewport');
    expect(() => createSpaceStarfieldPresentation({
      ambientEffect: 'space-starfield',
      viewport: { width: 1280, height: 720 },
      zoom: 0,
    })).toThrow('Invalid space starfield zoom');
  });
});
