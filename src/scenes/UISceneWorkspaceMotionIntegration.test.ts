import { describe, expect, it } from 'vitest';
import uiSceneSource from './UIScene.ts?raw';

function sourceBetween(startMarker: string, endMarker: string): string {
  const start = uiSceneSource.indexOf(startMarker);
  const end = uiSceneSource.indexOf(endMarker, start);
  expect(start).toBeGreaterThanOrEqual(0);
  expect(end).toBeGreaterThan(start);
  return uiSceneSource.slice(start, end);
}

describe('UI workspace motion integration', () => {
  it('blocks wheel-driven workspace changes for the lifetime of a transition', () => {
    const wheelHandler = sourceBetween("this.input.on('wheel'", 'if (entryFadeActive)');

    expect(wheelHandler).toContain("this.workspaceMotion.activeMode !== null");
    expect(wheelHandler).toContain('this.input.stopPropagation()');
  });

  it('invalidates external viewport masks after following the panel position', () => {
    const clip = sourceBetween('private clipContainerToViewport', 'private managementContentHeight');

    expect(uiSceneSource).toContain('applyWorkspaceMotionFollowerFrame(follower, frame.x)');
    expect(clip).toContain('this.workspaceMotionFollowers.push({');
    expect(clip).toContain('mask.needsUpdate = true');
  });

  it('discards workspace transitions before entering the ending flow', () => {
    const endingPreparation = sourceBetween('private prepareEndingPresentation', 'private renderEndingMonitor');
    const stopMotion = sourceBetween('private stopWorkspaceMotion', 'private closeWorkspaceImmediately');

    expect(endingPreparation).toContain('this.closeWorkspaceImmediately()');
    expect(stopMotion.indexOf('this.workspaceMotion.detach('))
      .toBeLessThan(stopMotion.indexOf('this.workspaceMotion.cancel()'));
  });

  it('starts every scene run with the workspace closed', () => {
    const initialization = sourceBetween('init(data:', 'create(): void');

    expect(initialization).toContain('this.workspaceOpen = false');
  });

  it('cancels canvas ownership and handles pointer release before any drag can commit during motion', () => {
    const startMotion = sourceBetween('private startWorkspaceMotion', 'private completeWorkspaceMotion');
    const release = sourceBetween('private handlePointerRelease(', 'private isModelCanvasPointerInside');

    expect(startMotion).toContain('this.cancelWorkspaceCanvasGestures()');
    expect(release).toContain("this.workspaceMotion.activeMode !== null");
    expect(release.indexOf("this.workspaceMotion.activeMode !== null"))
      .toBeLessThan(release.indexOf('const researchOwnsPointer'));
    expect(release.indexOf("this.workspaceMotion.activeMode !== null"))
      .toBeLessThan(release.indexOf('this.releaseModelCanvasPointer'));
  });

  it('stops object and scene-level pointer movement while the motion blocker is active', () => {
    const blocker = sourceBetween('private ensureWorkspaceMotionInputBlocker', 'private clearWorkspaceMotionInputBlocker');
    const researchMove = sourceBetween('private handleResearchCanvasPointerMove', 'private handleModelStatusPointerMove');
    const modelMove = sourceBetween('private handleModelCanvasPointerMove', 'private releaseModelCanvasPointer');

    expect(blocker).toContain("blocker.on('pointermove'");
    expect(blocker).toContain('event?.stopPropagation?.()');
    expect(researchMove).toContain("this.workspaceMotion.activeMode !== null");
    expect(modelMove).toContain("this.workspaceMotion.activeMode !== null");
  });

  it('does not rebuild passive HUD or social-feed state from pointer movement during motion', () => {
    const statusMoves = sourceBetween('private handleModelStatusPointerMove', 'private releaseResearchCanvasPointer');
    const emptySocialPointer = sourceBetween(
      'private handleCustomerSocialFeedEmptyPointerDown',
      'private showCustomerSocialActivityFeedback',
    );

    expect(statusMoves.match(/this\.workspaceMotion\.activeMode !== null/g)).toHaveLength(3);
    expect(emptySocialPointer).toContain("this.workspaceMotion.activeMode !== null");
  });
});
