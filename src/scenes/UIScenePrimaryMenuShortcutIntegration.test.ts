import { describe, expect, it } from 'vitest';
import uiSceneSource from './UIScene.ts?raw';

function sourceBetween(startMarker: string, endMarker: string): string {
  const start = uiSceneSource.indexOf(startMarker);
  const end = uiSceneSource.indexOf(endMarker, start);
  expect(start).toBeGreaterThanOrEqual(0);
  expect(end).toBeGreaterThan(start);
  return uiSceneSource.slice(start, end);
}

describe('UI primary menu shortcut integration', () => {
  it('registers the shared keydown handler and removes it on shutdown', () => {
    const creation = sourceBetween('create(): void', 'private startSimulationPulse');

    expect(creation).toContain("this.input.keyboard?.on('keydown', this.handlePrimaryMenuShortcut, this)");
    expect(creation).toContain("this.input.keyboard?.off('keydown', this.handlePrimaryMenuShortcut, this)");
  });

  it('routes recognized keys through every modal, tutorial, and terminal-state gate', () => {
    const handler = sourceBetween('private handlePrimaryMenuShortcut', 'private registerTutorialTarget');

    expect(handler).toContain('getPrimaryMenuShortcut(event)');
    expect(handler).toContain('tutorialBlocksKeyboard');
    expect(handler).toContain("this.pauseMenu !== 'closed'");
    expect(handler).toContain('view.pendingConfirmation !== null');
    expect(handler).toContain('this.researcherSeatPopupItemId !== null');
    expect(handler).toContain('this.serverRackPopupItemId !== null');
    expect(handler).toContain("this.developerFullResetState !== 'idle'");
    expect(handler).toContain("view.status !== 'active'");
    expect(handler).toContain('this.togglePrimaryMenu(menu)');
  });

  it('uses the same open, switch, reselect-close, and exit-reversal path as rail clicks', () => {
    const toggle = sourceBetween('private togglePrimaryMenu', 'private ensureResearchCanvasPan');

    expect(toggle).toContain('getWorkspaceTransition(');
    expect(toggle).toContain("this.workspaceMotion.activeMode !== 'exit'");
    expect(toggle).toContain('this.requestWorkspaceClose()');
    expect(toggle).toContain('this.prepareWorkspaceOpen()');
    expect(toggle).toContain('this.workspaceOpen = true');
    expect(toggle).toContain('this.render()');
  });

  it('uses the menu-and-badge hit area for tutorial targeting', () => {
    const rail = sourceBetween('private renderLeftRail', 'private togglePrimaryMenu');

    expect(rail).toContain('getLeftRailMenuItemLayout(layout.y, index)');
    expect(rail).toContain('y: menuLayout.interaction.top');
    expect(rail).toContain('height: menuLayout.interaction.height');
  });

  it('renders decorative separators between menu groups without adding input', () => {
    const rail = sourceBetween('private renderLeftRail', 'private togglePrimaryMenu');

    expect(rail).toContain('getLeftRailSeparatorLayouts(layout)');
    expect(rail).toContain('UI_THEME.color.surface300');
    expect(rail).toContain('separator.width');
    expect(rail).toContain('separator.height');
    expect(rail).not.toContain('separator.setInteractive');
  });
});
