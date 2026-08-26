import { describe, expect, it } from 'vitest';
import startupSplashPackageSource from '../game/assets/StartupSplashPackage.ts?raw';
import bootSceneSource from './BootScene.ts?raw';
import mainMenuSceneSource from './MainMenuScene.ts?raw';
import uiSceneSource from './UIScene.ts?raw';

describe('runtime asset request URL integration', () => {
  it('resolves every BootScene network request without changing canonical package URLs', () => {
    expect(bootSceneSource).toContain('pack: createStartupSplashScenePack(resolveRuntimeAssetRequestUrl)');
    expect(bootSceneSource).toContain(
      'this.load.atlas(tutorialTutorLogo.key, resolveRuntimeAssetRequestUrl(tutorialTutorLogo.url), tutorialTutorLogo.atlasData);',
    );
    for (const manifestUrl of [
      'RUNTIME_ITEM_ATLAS_MANIFEST_URL',
      'CHARACTER_APPEARANCE_POOL_MANIFEST_URL',
      'CHARACTER_APPEARANCE_RESEARCH_SEAT_MANIFEST_URL',
      'CHARACTER_THUMBNAIL_MANIFEST_URL',
      'FACILITY_TILE_ATLAS_MANIFEST_URL',
      'MONITOR_META_MANIFEST_URL',
    ]) {
      expect(bootSceneSource).toContain(`resolveRuntimeAssetRequestUrl(${manifestUrl})`);
    }
    expect(bootSceneSource.match(
      /this\.load\.atlas\(atlas\.key, resolveRuntimeAssetRequestUrl\(atlas\.imageUrl\), resolveRuntimeAssetRequestUrl\(atlas\.atlasUrl\)\);/g,
    )).toHaveLength(3);
    expect(bootSceneSource).toContain('this.load.image(image.key, resolveRuntimeAssetRequestUrl(image.url));');
    expect(bootSceneSource).toContain('this.load.binary(key, resolveRuntimeAssetRequestUrl(url));');
    expect(bootSceneSource).toContain('this.load.text(key, resolveRuntimeAssetRequestUrl(url));');
    expect(startupSplashPackageSource).toContain('url: resolveUrl(STARTUP_SPLASH_PACKAGE.publicUrl)');
  });

  it('resolves menu audio source requests while preserving verified blob playback', () => {
    expect(mainMenuSceneSource).toContain(
      'item.urls.map((url) => resolveRuntimeAssetRequestUrl(url))',
    );
    expect(mainMenuSceneSource).toContain(
      'this.load.binary(plan.binaryKey, resolveRuntimeAssetRequestUrl(plan.url));',
    );
    expect(mainMenuSceneSource).toContain('this.load.audio(plan.key, objectUrl');
  });

  it('uses one deployment URL for both ending image and integrity requests', () => {
    expect(uiSceneSource).toContain('const requestUrl = resolveRuntimeAssetRequestUrl(image.url);');
    expect(uiSceneSource).toContain('this.load.image(image.key, requestUrl);');
    expect(uiSceneSource).toContain('this.load.binary(image.binaryKey, requestUrl);');
  });
});
