import { describe, expect, it } from 'vitest';
import customerSocialFeedSource from '../ui/CustomerSocialFeed.ts?raw';
import dockButtonSource from '../ui/DockButton.ts?raw';
import facilitySelectorButtonSource from '../ui/FacilitySelectorButton.ts?raw';
import researchNodeButtonSource from '../ui/ResearchNodeButton.ts?raw';
import uiSceneSource from './UIScene.ts?raw';

function methodSource(startMarker: string, endMarker: string): string {
  const start = uiSceneSource.indexOf(startMarker);
  const end = uiSceneSource.indexOf(endMarker, start);
  expect(start).toBeGreaterThanOrEqual(0);
  expect(end).toBeGreaterThan(start);
  return uiSceneSource.slice(start, end);
}

describe('UI canvas input ownership integration', () => {
  it('claims research canvas input from press through release', () => {
    expect(methodSource('private beginResearchCanvasPan', 'private handleResearchCanvasPointerMove'))
      .toContain('this.input.stopPropagation()');
    expect(methodSource('private handleResearchCanvasPointerMove', 'private handleModelStatusPointerMove'))
      .toContain('this.input.stopPropagation()');
    expect(methodSource('private releaseResearchCanvasPointer', 'private beginModelCanvasPan'))
      .toContain('this.input.stopPropagation()');
  });

  it('restores the research canvas view on reopen and uses the tutorial basic research when no view history exists', () => {
    const ensureResearchCanvasPan = methodSource('private ensureResearchCanvasPan', 'private beginResearchCanvasPan');
    const researchWorkspace = methodSource('private renderResearchWorkspace', 'private renderResearchInspector');
    const workspaceCloseAndReopen = methodSource('private closeWorkspaceImmediately', 'private ensureResearchCanvasPan');

    expect(ensureResearchCanvasPan).toContain('this.researchPanInitialized ? this.researchPan : null');
    expect(ensureResearchCanvasPan).toContain('resolveResearchCanvasViewPan');
    expect(researchWorkspace).toContain('view.tutorialDefinition.basicResearchId');
    expect(workspaceCloseAndReopen).not.toContain('this.researchZoom =');
    expect(workspaceCloseAndReopen).not.toContain('this.researchPanInitialized = false');
  });

  it('claims model canvas input from press through release', () => {
    expect(methodSource('private beginModelCanvasPan', 'private beginModelConnectionDrag'))
      .toContain('this.input.stopPropagation()');
    expect(methodSource('private handleModelCanvasPointerMove', 'private releaseModelCanvasPointer'))
      .toContain('this.input.stopPropagation()');
    expect(methodSource('private releaseModelCanvasPointer', 'private getResearchTreeViewport'))
      .toContain('this.input.stopPropagation()');
  });

  it('claims model connection drags before the office scene can start panning', () => {
    expect(methodSource('private beginModelConnectionDrag', 'private handleModelCanvasPointerMove'))
      .toContain('this.input.stopPropagation()');
  });

  it('bridges canvas releases that land on the blank left rail surface', () => {
    expect(methodSource('private renderLeftRail', 'private beginResearchCanvasPan'))
      .toContain('this.queueRuntimeHudBoundaryPointerRelease(pointer)');
  });

  it('requires graph controls to claim their own press instead of stealing a canvas release', () => {
    const modelWorkspace = methodSource('private model(', 'private renderModelStatusBar');

    expect(modelWorkspace).toContain('bindPointerClaimedAction(selectionTarget');
    expect(modelWorkspace).not.toContain("selectionTarget.on('pointerup'");
    expect(modelWorkspace.match(/bindPointerClaimedAction\(removeTarget/g)).toHaveLength(2);
    expect(modelWorkspace).not.toContain("removeTarget.on('pointerup'");
  });

  it('requires canvas-adjacent controls to claim the press that invokes their action', () => {
    for (const source of [
      dockButtonSource,
      facilitySelectorButtonSource,
      researchNodeButtonSource,
      customerSocialFeedSource,
    ]) {
      expect(source).toContain('bindPointerClaimedAction(hitTarget');
    }
    expect(dockButtonSource).not.toContain("hitTarget.on('pointerup', onClick)");
    expect(facilitySelectorButtonSource).not.toContain("hitTarget.on('pointerup', onClick)");
    expect(researchNodeButtonSource).not.toContain(".on('pointerup', onClick)");
    expect(customerSocialFeedSource).not.toContain("hitTarget.on('pointerup', options.onClick)");
  });

  it('bridges a canvas release captured by the open social feed panel', () => {
    expect(customerSocialFeedSource).toContain('options.onPointerRelease?.(pointer)');
    expect(methodSource('private renderCustomerSocialFeed', 'private handleCustomerSocialFeedEmptyPointerDown'))
      .toContain('onPointerRelease: (pointer) => this.queueRuntimeHudBoundaryPointerRelease(pointer)');
  });
});
