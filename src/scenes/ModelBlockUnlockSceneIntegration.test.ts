import { describe, expect, it } from 'vitest';
import uiSceneSource from './UIScene.ts?raw';

describe('model block unlock scene integration', () => {
  it('shows the ordinary research completion notice and a separate model unlock popup from the same completion', () => {
    const handlerStart = uiSceneSource.indexOf('private handleRuntimeNotification');
    const handlerEnd = uiSceneSource.indexOf('private getActiveResearchNotificationSource', handlerStart);
    const handlerSource = uiSceneSource.slice(handlerStart, handlerEnd);

    expect(handlerStart).toBeGreaterThanOrEqual(0);
    expect(handlerEnd).toBeGreaterThan(handlerStart);
    expect(handlerSource).toContain('resolveCompletedResearchNotification(');
    expect(handlerSource).toContain('resolveModelBlockUnlockPresentation(');
    expect(handlerSource).toContain('this.showResearchCompletionNotification(notification)');
    expect(handlerSource).toContain('this.showModelBlockUnlockPopup(modelUnlock)');
  });

  it('keeps the simulation running while the unlock popup is open', () => {
    const rendererStart = uiSceneSource.indexOf('private showModelBlockUnlockPopup');
    const rendererEnd = uiSceneSource.indexOf('private clearModelBlockUnlockPopup', rendererStart);
    const rendererSource = uiSceneSource.slice(rendererStart, rendererEnd);

    expect(rendererStart).toBeGreaterThanOrEqual(0);
    expect(rendererEnd).toBeGreaterThan(rendererStart);
    expect(rendererSource).not.toContain('runtime.dispatch');
    expect(rendererSource).not.toContain('simulationPulseTimer');
    expect(rendererSource).not.toContain('time/set-speed');
  });

  it('blocks pointer input behind the modal and provides page navigation for multi-block unlocks', () => {
    const rendererStart = uiSceneSource.indexOf('private showModelBlockUnlockPopup');
    const rendererEnd = uiSceneSource.indexOf('private clearModelBlockUnlockPopup', rendererStart);
    const rendererSource = uiSceneSource.slice(rendererStart, rendererEnd);

    expect(rendererSource).toContain('.setInteractive()');
    expect(rendererSource).toContain('this.modelBlockUnlockPageIndex - 1');
    expect(rendererSource).toContain('this.modelBlockUnlockPageIndex + 1');
  });

  it('closes from Escape before other overlays and cleans up on scene shutdown', () => {
    const escapeStart = uiSceneSource.indexOf('private handleEscape');
    const escapeEnd = uiSceneSource.indexOf('private openPauseMenu', escapeStart);
    const escapeSource = uiSceneSource.slice(escapeStart, escapeEnd);
    const popupGuard = escapeSource.indexOf('this.modelBlockUnlockPresentation !== null');
    const tutorialGuard = escapeSource.indexOf("tutorial.status === 'active'");

    expect(popupGuard).toBeGreaterThanOrEqual(0);
    expect(tutorialGuard).toBeGreaterThan(popupGuard);
    expect(escapeSource).toContain('this.clearModelBlockUnlockPopup()');
    expect(escapeSource).toContain('event.stopPropagation()');

    const disposeStart = uiSceneSource.indexOf('private dispose');
    const disposeEnd = uiSceneSource.indexOf('private handleTimeToggle', disposeStart);
    expect(uiSceneSource.slice(disposeStart, disposeEnd)).toContain('this.clearModelBlockUnlockPopup()');
  });

  it('captures gameplay shortcuts without issuing a time command while the popup is open', () => {
    const timeStart = uiSceneSource.indexOf('private handleTimeToggle');
    const timeEnd = uiSceneSource.indexOf('private handlePrimaryMenuShortcut', timeStart);
    const timeSource = uiSceneSource.slice(timeStart, timeEnd);
    const popupGuard = timeSource.indexOf('this.modelBlockUnlockPresentation !== null');
    const timeDispatch = timeSource.indexOf("type: 'time/toggle-pause'");

    expect(popupGuard).toBeGreaterThanOrEqual(0);
    expect(timeDispatch).toBeGreaterThan(popupGuard);
    expect(timeSource.slice(popupGuard, timeDispatch)).toContain('return');
    expect(timeSource.slice(popupGuard, timeDispatch)).toContain('event.stopPropagation()');

    const menuStart = uiSceneSource.indexOf('private handlePrimaryMenuShortcut');
    const menuEnd = uiSceneSource.indexOf('private registerTutorialTarget', menuStart);
    const menuSource = uiSceneSource.slice(menuStart, menuEnd);
    expect(menuSource).toContain('this.modelBlockUnlockPresentation !== null');
  });

  it('renders the unlock preview from the same visual presentation used by the editable model graph', () => {
    const previewStart = uiSceneSource.indexOf('private renderModelBlockUnlockPreview');
    const previewEnd = uiSceneSource.indexOf('private renderModelBlockUnlockDetails', previewStart);
    const previewSource = uiSceneSource.slice(previewStart, previewEnd);

    expect(previewSource).toContain('page.graphVisual.headerLabel');
    expect(previewSource).toContain('page.accent.borderColor');
    expect(uiSceneSource.match(/getModelBlockGraphVisualPresentation/g)?.length).toBeGreaterThanOrEqual(4);
  });

  it('renders preview titles and two-line stats inside reserved non-overlapping regions', () => {
    const previewStart = uiSceneSource.indexOf('private renderModelBlockUnlockPreview');
    const previewEnd = uiSceneSource.indexOf('private renderModelBlockUnlockDetails', previewStart);
    const previewSource = uiSceneSource.slice(previewStart, previewEnd);

    expect(previewSource).toContain('getModelBlockUnlockPreviewLayout(bounds, page.kind)');
    expect(previewSource).toContain('previewLayout.title.width');
    expect(previewSource).toContain('previewLayout.stats.width');
    expect(previewSource).toContain('previewLayout.stats.bottom');
    expect(previewSource).toContain('setFixedSize(previewLayout.stats.width, 0).setOrigin(0, 1)');
    expect(previewSource).toContain('previewLayout.installationRole.width');
    expect(previewSource.match(/maxLines: 2/g)?.length).toBe(2);
  });
});
