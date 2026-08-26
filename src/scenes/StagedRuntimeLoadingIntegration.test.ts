import { describe, expect, it } from 'vitest';
import bootSource from './BootScene.ts?raw';
import mainMenuSource from './MainMenuScene.ts?raw';
import uiSource from './UIScene.ts?raw';

describe('staged runtime loading integration', () => {
  it('launches BootScene as a guarded game-bundle overlay before monitor entry', () => {
    const selectSlot = mainMenuSource.slice(
      mainMenuSource.indexOf('private async selectSlot'),
      mainMenuSource.indexOf('private playMonitorEntry'),
    );

    expect(selectSlot).toContain('this.gameBundleEntryGate.beginSelection()');
    expect(selectSlot).toContain('gate.beginBundleLoad()');
    expect(selectSlot).toContain('this.scene.launch(SCENE_KEYS.boot, {');
    expect(selectSlot).toContain("phase: 'game-bundle'");
    expect(selectSlot.indexOf('this.scene.launch(SCENE_KEYS.boot'))
      .toBeLessThan(selectSlot.indexOf('this.playMonitorEntry('));
    expect(selectSlot).toContain('gate.fail()');
  });

  it('releases old-resolution textures, animations, package registries, and transient caches before reboot', () => {
    const qualitySwitch = mainMenuSource.slice(
      mainMenuSource.indexOf('private applyAssetResolution'),
      mainMenuSource.indexOf('private handleDeleteSlot'),
    );

    expect(qualitySwitch).toContain('this.releaseRuntimeAssetResidency()');
    expect(qualitySwitch.indexOf('this.releaseRuntimeAssetResidency()'))
      .toBeLessThan(qualitySwitch.indexOf('this.registry.set(RUNTIME_ASSET_RESOLUTION_KEY'));
    expect(mainMenuSource).toContain('this.anims.getAnimsFromTexture(textureKey)');
    expect(mainMenuSource).toContain('this.cache.binary.remove(cacheKey)');
    expect(mainMenuSource).toContain('this.cache.text.remove(cacheKey)');
  });

  it('renders the menu before loading one integrity-checked BGM source in the background', () => {
    const preload = mainMenuSource.slice(
      mainMenuSource.indexOf('preload(): void'),
      mainMenuSource.indexOf('create(): void'),
    );
    const create = mainMenuSource.slice(
      mainMenuSource.indexOf('create(): void'),
      mainMenuSource.indexOf('private dispose'),
    );
    const backgroundLoad = mainMenuSource.slice(
      mainMenuSource.indexOf('private async loadBackgroundMusicInBackground'),
      mainMenuSource.indexOf('private applyAssetResolution'),
    );

    expect(preload).not.toContain('createBackgroundMusicPreloadPlan');
    expect(create).toContain('this.render();');
    expect(create).toContain('void this.loadBackgroundMusicInBackground();');
    expect(create.indexOf('this.render();'))
      .toBeLessThan(create.indexOf('void this.loadBackgroundMusicInBackground();'));
    expect(backgroundLoad).toContain('this.backgroundMusicLoadGate.begin()');
    expect(backgroundLoad).toContain('this.load.binary(plan.binaryKey, resolveRuntimeAssetRequestUrl(plan.url));');
    expect(backgroundLoad).toContain('verifyAndReleaseRuntimeCacheEntry<ArrayBuffer>(');
    expect(backgroundLoad).toContain('this.load.audio(plan.key, objectUrl');
    expect(backgroundLoad.match(/await this\.startActiveLoaderBatch/g)).toHaveLength(2);
    expect(backgroundLoad).toContain('this.load.start();');
    expect(backgroundLoad).toContain('this.backgroundMusicLoadGate.fail()');
    expect(backgroundLoad).toContain('this.cache.audio.remove(plan.key)');
  });

  it('branches BootScene so the first boot queues title assets and the overlay queues game assets', () => {
    expect(bootSource).toContain('resolveBootAssetLoadingPolicy(data)');
    expect(bootSource).toContain('if (this.loadingPolicy.loadTitleBundle)');
    expect(bootSource).toContain('if (this.loadingPolicy.loadGameBundle)');
    expect(bootSource).toContain('createMonitorMetaTitlePreloadPlan(');
    expect(bootSource).not.toContain('createMonitorMetaPreloadPlan(');
    expect(bootSource).toContain("if (this.loadingPolicy.continuation === 'main-menu')");
    expect(bootSource).toContain('this.loadingPolicy.onReady();');
  });

  it('releases every binary and text integrity entry as part of verification', () => {
    expect(bootSource).toContain('verifyAndReleaseRuntimeCacheEntry<');
    expect(bootSource).toContain('this.cache.binary');
    expect(bootSource).toContain('this.cache.text');
    expect(bootSource).toContain('RUNTIME_ASSET_RESIDENCY_REGISTRY_KEY');
  });

  it('loads the three ending-only monitor images on ending entry and releases them before title return', () => {
    expect(uiSource).toContain('createMonitorMetaEndingPreloadPlan(');
    expect(uiSource).toContain('createEndingAssetStagingPlan(');
    expect(uiSource).toContain('new EndingAssetLoaderBatchLifecycle({');
    expect(uiSource).toContain('Phaser.Loader.Events.ADD');
    expect(uiSource).toContain('loaderLifecycle.track(file)');
    expect(uiSource).toContain('loaderLifecycle.cancel()');
    expect(uiSource).toContain('this.textures.renameTexture(');
    expect(uiSource).toContain('this.load.start();');
    expect(uiSource).toContain('await this.validateEndingMonitorAssets(');
    expect(uiSource).toContain('this.releaseEndingMonitorAssets();');
    expect(uiSource.indexOf('this.releaseEndingMonitorAssets();', uiSource.indexOf('private returnToTitle')))
      .toBeLessThan(uiSource.indexOf('this.scene.start(SCENE_KEYS.mainMenu', uiSource.indexOf('private returnToTitle')));
  });

  it('distinguishes a durable ending save from retryable ending asset preparation', () => {
    expect(uiSource).toContain('new EndingPresentationPreparation()');
    expect(uiSource).toContain("result.phase === 'persistence'");
    expect(uiSource).toContain("this.renderEndingPreparationFailure('assets', runToken)");
    expect(uiSource).toContain('GAME_TEXT.workspace.endingAssetLoadFailedTitle');
  });
});
