import Phaser from 'phaser';
import { STARTUP_SPLASH_PACKAGE } from '../game/assets/StartupSplashPackage';
import { createBootLoadingSplashLayout } from './BootLoadingPresentation';

export function createStartupSplashImage(
  scene: Pick<Phaser.Scene, 'add'>,
): Phaser.GameObjects.Image {
  const layout = createBootLoadingSplashLayout(
    STARTUP_SPLASH_PACKAGE.dimensions[0],
    STARTUP_SPLASH_PACKAGE.dimensions[1],
    STARTUP_SPLASH_PACKAGE.logicalDimensions[0],
    STARTUP_SPLASH_PACKAGE.logicalDimensions[1],
  );
  return scene.add.image(layout.centerX, layout.centerY, STARTUP_SPLASH_PACKAGE.textureKey)
    .setDisplaySize(layout.displayWidth, layout.displayHeight)
    .setDepth(-1);
}
