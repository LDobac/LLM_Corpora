import type { RuntimeAssetResolution } from './assets/RuntimeAssetContract';
import { GAME_HEIGHT, GAME_WIDTH } from './config';

export interface RuntimeRenderQualityProfile {
  readonly resolution: RuntimeAssetResolution;
  readonly logicalWidth: number;
  readonly logicalHeight: number;
  readonly backbufferWidth: number;
  readonly backbufferHeight: number;
  readonly renderScale: number;
  readonly textResolution: number;
}

export const DEFAULT_RUNTIME_RENDER_QUALITY: RuntimeAssetResolution = '2x';
export const MINIMUM_READABLE_FONT_SIZE = 11;

const RUNTIME_RENDER_QUALITY_PROFILES: Readonly<Record<RuntimeAssetResolution, RuntimeRenderQualityProfile>> = {
  '1x': {
    resolution: '1x',
    logicalWidth: GAME_WIDTH,
    logicalHeight: GAME_HEIGHT,
    backbufferWidth: 1280,
    backbufferHeight: 720,
    renderScale: 1,
    textResolution: 1,
  },
  '2x': {
    resolution: '2x',
    logicalWidth: GAME_WIDTH,
    logicalHeight: GAME_HEIGHT,
    backbufferWidth: 1920,
    backbufferHeight: 1080,
    renderScale: 1.5,
    textResolution: 1.5,
  },
};

export function getRuntimeRenderQualityProfile(resolution: RuntimeAssetResolution): RuntimeRenderQualityProfile {
  return RUNTIME_RENDER_QUALITY_PROFILES[resolution];
}

export function logicalPointFromRenderPoint(
  point: { readonly x: number; readonly y: number },
  profile: RuntimeRenderQualityProfile,
): { readonly x: number; readonly y: number } {
  return { x: point.x / profile.renderScale, y: point.y / profile.renderScale };
}

export function getLogicalViewportCenter(
  profile: RuntimeRenderQualityProfile,
): { readonly x: number; readonly y: number } {
  return { x: profile.logicalWidth / 2, y: profile.logicalHeight / 2 };
}

export function logicalScrollToRenderCamera(
  scroll: { readonly x: number; readonly y: number },
  profile: RuntimeRenderQualityProfile,
): { readonly x: number; readonly y: number } {
  return {
    x: scroll.x - (profile.backbufferWidth - profile.logicalWidth) / 2,
    y: scroll.y - (profile.backbufferHeight - profile.logicalHeight) / 2,
  };
}

export function renderCameraScrollToLogical(
  scroll: { readonly x: number; readonly y: number },
  profile: RuntimeRenderQualityProfile,
): { readonly x: number; readonly y: number } {
  return {
    x: scroll.x + (profile.backbufferWidth - profile.logicalWidth) / 2,
    y: scroll.y + (profile.backbufferHeight - profile.logicalHeight) / 2,
  };
}

export function renderZoomFromLogicalZoom(logicalZoom: number, profile: RuntimeRenderQualityProfile): number {
  return logicalZoom * profile.renderScale;
}

export function logicalZoomFromRenderZoom(renderZoom: number, profile: RuntimeRenderQualityProfile): number {
  return renderZoom / profile.renderScale;
}

export function applyRuntimeRenderQuality(
  scale: { setGameSize(width: number, height: number): unknown },
  resolution: RuntimeAssetResolution,
): RuntimeRenderQualityProfile {
  const profile = getRuntimeRenderQualityProfile(resolution);
  scale.setGameSize(profile.backbufferWidth, profile.backbufferHeight);
  return profile;
}

export function snapLogicalCoordinateToRenderPixel(value: number, profile: RuntimeRenderQualityProfile): number {
  return Math.round(value * profile.renderScale) / profile.renderScale;
}

export function getReadableFontSize(requestedSize: number): number {
  return Math.max(MINIMUM_READABLE_FONT_SIZE, requestedSize);
}
