import { describe, expect, it } from 'vitest';
import { createOfficeBackgroundPresentation } from './OfficeBackgroundPresentation';

describe('office background presentation', () => {
  const gradient = {
    topLeft: 0x263b40,
    topRight: 0x3f554d,
    bottomLeft: 0x55483f,
    bottomRight: 0x765342,
  } as const;

  it('keeps the gradient pinned to the full viewport at every camera zoom', () => {
    expect(createOfficeBackgroundPresentation(gradient, { width: 1280, height: 720 }, 1)).toEqual({
      gradient,
      bounds: { x: 0, y: 0, width: 1280, height: 720 },
    });
    expect(createOfficeBackgroundPresentation(gradient, { width: 1280, height: 720 }, 1.6)).toEqual({
      gradient,
      bounds: { x: 240, y: 135, width: 800, height: 450 },
    });
    expect(createOfficeBackgroundPresentation(gradient, { width: 1280, height: 720 }, 0.8)).toEqual({
      gradient,
      bounds: { x: -160, y: -90, width: 1600, height: 900 },
    });
  });

  it('rejects invalid viewport and zoom values instead of drawing a partial background', () => {
    expect(() => createOfficeBackgroundPresentation(gradient, { width: 0, height: 720 }, 1)).toThrow('Invalid office background viewport');
    expect(() => createOfficeBackgroundPresentation(gradient, { width: 1280, height: 720 }, 0)).toThrow('Invalid office background zoom');
  });
});
