import { describe, expect, it } from 'vitest';
import mainMenuSceneSource from '../scenes/MainMenuScene.ts?raw';
import officeSceneSource from '../scenes/OfficeScene.ts?raw';
import uiSceneSource from '../scenes/UIScene.ts?raw';
import buttonSource from './Button.ts?raw';
import customerSocialFeedSource from './CustomerSocialFeed.ts?raw';
import dockButtonSource from './DockButton.ts?raw';
import facilitySelectorButtonSource from './FacilitySelectorButton.ts?raw';
import researchNodeButtonSource from './ResearchNodeButton.ts?raw';
import workspaceActionButtonSource from './WorkspaceActionButton.ts?raw';

describe('UI sound integration', () => {
  it('preloads UI sounds but renders the main menu before background music loading', () => {
    expect(mainMenuSceneSource).toContain('createUiSoundPreloadPlan');
    expect(mainMenuSceneSource).not.toContain('createBackgroundMusicPreloadPlan');
    expect(mainMenuSceneSource).toContain('createBackgroundMusicBackgroundLoadPlan');
    expect(mainMenuSceneSource).toMatch(
      /this\.render\(\);\s+void this\.loadBackgroundMusicInBackground\(\);/,
    );
    expect(mainMenuSceneSource).toContain('this.load.binary(plan.binaryKey, resolveRuntimeAssetRequestUrl(plan.url))');
    expect(mainMenuSceneSource).toContain('verifyAndReleaseRuntimeCacheEntry<ArrayBuffer>');
    expect(mainMenuSceneSource).toContain('this.load.audio(plan.key, objectUrl');
    expect(mainMenuSceneSource).toContain('retainBackgroundMusicObjectUrlForAudioCache({');
    expect(mainMenuSceneSource).toContain('this.sound instanceof Phaser.Sound.HTML5AudioSoundManager');
    expect(mainMenuSceneSource).toContain('gameEvents: this.sys.game.events');
    expect(mainMenuSceneSource).toContain('this.cache.audio.exists');
  });

  it('keeps the background load owned through a fast menu-to-game transition', () => {
    expect(mainMenuSceneSource).toContain('private backgroundMusicLoadPromise?: Promise<void>');
    expect(mainMenuSceneSource).toContain('const activeLoad = this.backgroundMusicLoadPromise;');
    expect(mainMenuSceneSource).toContain('this.stopMainMenuAfterBackgroundMusicSettles();');
    expect(mainMenuSceneSource).toContain('const pendingLoad = this.backgroundMusicLoadPromise;');
    expect(mainMenuSceneSource).toMatch(
      /pendingLoad\.finally\([\s\S]{0,240}this\.scene\.stop\(SCENE_KEYS\.mainMenu\)/,
    );
  });

  it('invalidates stale async slot selection before committing a runtime registry pair', () => {
    const selectSlot = mainMenuSceneSource.slice(
      mainMenuSceneSource.indexOf('private async selectSlot'),
      mainMenuSceneSource.indexOf('private stopMainMenuAfterBackgroundMusicSettles'),
    );
    const selectAwait = selectSlot.indexOf('await this.menu.selectSaveSlot(slotId)');
    const settingsAwait = selectSlot.indexOf('await repository.loadPlayerSettings()');
    const runtimeWrite = selectSlot.indexOf('this.registry.set(OFFICE_GAME_RUNTIME_KEY, runtime)');
    const slotWrite = selectSlot.indexOf('this.registry.set(ACTIVE_SAVE_SLOT_KEY, selected.slotId)');
    const runtimePostWriteCheck = selectSlot.indexOf(
      'this.isSlotSelectionRunCurrent(gate, runToken)',
      runtimeWrite,
    );
    const slotPostWriteCheck = selectSlot.indexOf(
      'this.isSlotSelectionRunCurrent(gate, runToken)',
      slotWrite,
    );

    expect(mainMenuSceneSource).toContain('private mainMenuRunToken = 0;');
    expect(selectSlot).toContain('const runToken = this.mainMenuRunToken;');
    expect(selectSlot.indexOf('this.isSlotSelectionRunCurrent(gate, runToken)', selectAwait))
      .toBeLessThan(settingsAwait);
    expect(selectSlot.indexOf('this.isSlotSelectionRunCurrent(gate, runToken)', settingsAwait))
      .toBeLessThan(runtimeWrite);
    expect(runtimeWrite).toBeGreaterThan(settingsAwait);
    expect(slotWrite).toBeGreaterThan(runtimeWrite);
    expect(runtimePostWriteCheck).toBeGreaterThan(runtimeWrite);
    expect(runtimePostWriteCheck).toBeLessThan(slotWrite);
    expect(slotPostWriteCheck).toBeGreaterThan(slotWrite);
    expect(selectSlot).toContain('this.cleanupPendingSlotRuntime(runtime);');
    expect(mainMenuSceneSource.match(/this\.mainMenuRunToken \+= 1;/g)).toHaveLength(2);
    expect(mainMenuSceneSource).toContain('this.gameBundleEntryGate === gate');
    expect(mainMenuSceneSource).toContain("gate.state === 'selecting'");
    expect(mainMenuSceneSource).toContain('this.sys.isActive()');
    expect(mainMenuSceneSource).toContain('this.registry.get(OFFICE_GAME_RUNTIME_KEY) !== runtime');
  });

  it('keeps one background-music instance across normal scenes and pauses it for the ending', () => {
    expect(mainMenuSceneSource).toContain('ensureBackgroundMusic(this)');
    expect(mainMenuSceneSource).toContain('updateBackgroundMusicVolume(this.sound)');
    expect(officeSceneSource).toContain('pauseBackgroundMusic(this.sound)');
  });

  it('routes shared controls through semantic UI sound feedback', () => {
    for (const source of [
      buttonSource,
      workspaceActionButtonSource,
      dockButtonSource,
      facilitySelectorButtonSource,
      researchNodeButtonSource,
      customerSocialFeedSource,
    ]) {
      expect(source).toContain("from './UiSound'");
      expect(source).toContain('playUiSound');
    }
  });

  it('covers scene-owned navigation and destructive click targets', () => {
    expect(uiSceneSource).toContain("from '../ui/UiSound'");
    expect(uiSceneSource).toContain("playUiSound(this, 'navigate')");
    expect(uiSceneSource).toContain("playUiSound(this, 'warning')");
  });

  it('routes the requested Zen cues at their exact UI event boundaries', () => {
    expect(officeSceneSource).toContain("playUiSound(this, 'furniture-delete')");
    expect(officeSceneSource).toContain("playUiSound(this, 'placement-check')");
    expect(mainMenuSceneSource).toContain("soundCue: 'save-slot-expand'");
    expect(uiSceneSource).toContain("playUiSound(this, 'research-complete')");
    expect(uiSceneSource).toContain("soundCue: 'model-service-checkout'");
    expect(uiSceneSource).toMatch(
      /crisis\.reason === 'monthly-upkeep'[\s\S]{0,180}playUiSound\(this, 'fixed-cost-warning'\)/,
    );
  });

  it('keeps the fixed-cost warning on its dedicated Minimal cue', () => {
    expect(uiSceneSource).toContain("playUiSound(this, 'fixed-cost-warning')");
  });

  it('replaces the main-menu control hints with three persisted audio sliders', () => {
    expect(mainMenuSceneSource).not.toContain('renderControlHint');
    expect(mainMenuSceneSource).toContain('applyGameAudioMix');
    expect(mainMenuSceneSource).toContain('getMainMenuAudioVolumeFromPointerX');
    expect(mainMenuSceneSource).toContain('this.input.setDraggable');
    expect(mainMenuSceneSource).toContain('this.menu.setAudioVolume');
    expect(mainMenuSceneSource).toContain("channel: 'master'");
    expect(mainMenuSceneSource).toContain("channel: 'bgm'");
    expect(mainMenuSceneSource).toContain("channel: 'sfx'");
    expect(mainMenuSceneSource).toContain('view.soundVolumeMessage');
  });
});
