import Phaser from 'phaser';
import { resolveAssetResolution } from '../game/assets/RuntimeAssetContract';
import {
  getReadableFontSize,
  getLogicalViewportCenter,
  getRuntimeRenderQualityProfile,
  logicalScrollToRenderCamera,
  logicalZoomFromRenderZoom,
  renderZoomFromLogicalZoom,
  type RuntimeRenderQualityProfile,
} from '../game/RuntimeRenderQuality';
import { RUNTIME_ASSET_RESOLUTION_KEY } from '../game/runtime/RegistryKeys';

export function getSceneRenderQuality(scene: Pick<Phaser.Scene, 'registry'>): RuntimeRenderQualityProfile {
  return getRuntimeRenderQualityProfile(resolveAssetResolution(scene.registry.get(RUNTIME_ASSET_RESOLUTION_KEY)));
}

export function configureSceneLogicalViewport(
  scene: Pick<Phaser.Scene, 'cameras' | 'registry'>,
  logicalZoom = 1,
): RuntimeRenderQualityProfile {
  const profile = getSceneRenderQuality(scene);
  scene.cameras.main.setViewport(0, 0, profile.backbufferWidth, profile.backbufferHeight);
  scene.cameras.main.setZoom(renderZoomFromLogicalZoom(logicalZoom, profile));
  const center = getLogicalViewportCenter(profile);
  scene.cameras.main.centerOn(center.x, center.y);
  return profile;
}

export function setCameraLogicalZoom(
  camera: Phaser.Cameras.Scene2D.Camera,
  logicalZoom: number,
  profile: RuntimeRenderQualityProfile,
): Phaser.Cameras.Scene2D.Camera {
  return camera.setZoom(renderZoomFromLogicalZoom(logicalZoom, profile));
}

export function setCameraLogicalScroll(
  camera: Phaser.Cameras.Scene2D.Camera,
  logicalX: number,
  logicalY: number,
  profile: RuntimeRenderQualityProfile,
): Phaser.Cameras.Scene2D.Camera {
  const renderScroll = logicalScrollToRenderCamera({ x: logicalX, y: logicalY }, profile);
  return camera.setScroll(renderScroll.x, renderScroll.y);
}

export function getCameraLogicalZoom(
  camera: Pick<Phaser.Cameras.Scene2D.Camera, 'zoom'>,
  profile: RuntimeRenderQualityProfile,
): number {
  return logicalZoomFromRenderZoom(camera.zoom, profile);
}

export function getLogicalPointerPosition(
  pointer: Phaser.Input.Pointer,
  camera: Phaser.Cameras.Scene2D.Camera,
): Phaser.Math.Vector2 {
  const logicalPoint = new Phaser.Math.Vector2();
  pointer.positionToCamera(camera, logicalPoint);
  return logicalPoint;
}

export function applyTextRenderQuality(
  gameObject: Phaser.GameObjects.GameObject,
  profile: RuntimeRenderQualityProfile,
): void {
  if (gameObject instanceof Phaser.GameObjects.Text) {
    const requestedFontSize = Number.parseFloat(String(gameObject.style.fontSize));
    if (Number.isFinite(requestedFontSize)) {
      const readableFontSize = getReadableFontSize(requestedFontSize);
      if (readableFontSize !== requestedFontSize) gameObject.setFontSize(readableFontSize);
    }
    gameObject.setResolution(Math.max(gameObject.style.resolution, profile.textResolution));
    return;
  }
  if (gameObject instanceof Phaser.GameObjects.Container) {
    for (const child of gameObject.list) applyTextRenderQuality(child, profile);
  }
}
