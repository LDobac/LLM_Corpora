import { describe, expect, it } from 'vitest';
import bootSceneSource from './BootScene.ts?raw';
import mainMenuSceneSource from './MainMenuScene.ts?raw';
import createGameSource from '../game/createGame.ts?raw';

describe('startup splash integration', () => {
  it('loads the splash before BootScene preload and renders it before bulk assets are queued', () => {
    expect(bootSceneSource).toContain('pack: createStartupSplashScenePack(resolveRuntimeAssetRequestUrl)');
    const preloadStart = bootSceneSource.indexOf('preload(): void');
    const splashRender = bootSceneSource.indexOf('this.createLoadingScreen();', preloadStart);
    const firstBundleBranch = bootSceneSource.indexOf('if (this.loadingPolicy.loadTitleBundle)', preloadStart);

    expect(preloadStart).toBeGreaterThanOrEqual(0);
    expect(splashRender).toBeGreaterThan(preloadStart);
    expect(firstBundleBranch).toBeGreaterThan(splashRender);
    expect(bootSceneSource).toContain('createStartupSplashImage(this);');
    expect(bootSceneSource).toContain('Phaser.Core.Events.POST_RENDER');
  });

  it('queues integrity bytes and validates the splash before entering the main menu', () => {
    expect(bootSceneSource).toContain('createStartupSplashIntegrityPreloadPlan()');
    expect(bootSceneSource).toContain('this.queueBinary(splash.binaryKey, splash.url);');
    expect(bootSceneSource).toContain('await this.validateStartupSplash();');
    expect(bootSceneSource).toContain('assertStartupSplashTextureDimensions(');
    const continuation = bootSceneSource.slice(
      bootSceneSource.indexOf('private async validateAndContinue'),
      bootSceneSource.indexOf('private async validateTitleBundle'),
    );
    expect(continuation.indexOf('await this.validateTitleBundle();'))
      .toBeLessThan(continuation.indexOf('this.scene.start(SCENE_KEYS.mainMenu)'));
  });

  it('keeps BootScene first so the splash lifecycle ends with the existing main-menu transition', () => {
    expect(createGameSource).toContain('scene: [BootScene, MainMenuScene, OfficeScene, UIScene]');
    expect(bootSceneSource).toContain('this.scene.start(SCENE_KEYS.mainMenu)');
  });

  it('keeps the same cached splash visible during MainMenu asset loading and removes it for the menu', () => {
    const preloadStart = mainMenuSceneSource.indexOf('preload(): void');
    const createStart = mainMenuSceneSource.indexOf('create(): void');

    expect(preloadStart).toBeGreaterThanOrEqual(0);
    expect(createStart).toBeGreaterThan(preloadStart);
    expect(mainMenuSceneSource.slice(preloadStart, createStart)).toContain('createStartupSplashImage(this)');
    expect(mainMenuSceneSource.slice(createStart)).toContain('this.disposeStartupSplash();');
  });
});
