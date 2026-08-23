import { describe, expect, it } from 'vitest';
import mainMenuSceneSource from '../scenes/MainMenuScene.ts?raw';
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
    expect(mainMenuSceneSource).toContain('this.load.audio');
    expect(mainMenuSceneSource).toContain('this.cache.audio.exists');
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
    expect(uiSceneSource).toContain("playUiSound(this, 'caution')");
  });
});
