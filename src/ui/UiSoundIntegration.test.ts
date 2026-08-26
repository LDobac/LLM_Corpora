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
  it('preloads the optional package before the main menu becomes interactive', () => {
    expect(mainMenuSceneSource).toContain('createUiSoundPreloadPlan');
    expect(mainMenuSceneSource).toContain('createBackgroundMusicPreloadPlan');
    expect(mainMenuSceneSource).toContain('this.load.audio');
    expect(mainMenuSceneSource).toContain('this.cache.audio.exists');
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
