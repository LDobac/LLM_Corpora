import type { FacilityBackgroundGradient } from '../game/domain/Facilities';

export interface OfficeBackgroundPresentation {
  readonly gradient: FacilityBackgroundGradient;
  readonly bounds: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
}

/** Counter-scales a scroll-fixed rectangle so camera zoom never exposes empty canvas. */
export function createOfficeBackgroundPresentation(
  gradient: FacilityBackgroundGradient,
  viewport: { readonly width: number; readonly height: number },
  zoom: number,
): OfficeBackgroundPresentation {
  if (!Number.isFinite(viewport.width) || !Number.isFinite(viewport.height) || viewport.width <= 0 || viewport.height <= 0) {
    throw new Error('Invalid office background viewport.');
  }
  if (!Number.isFinite(zoom) || zoom <= 0) throw new Error('Invalid office background zoom.');
  const width = viewport.width / zoom;
  const height = viewport.height / zoom;
  return {
    gradient,
    bounds: {
      x: (viewport.width - width) / 2,
      y: (viewport.height - height) / 2,
      width,
      height,
    },
  };
}
