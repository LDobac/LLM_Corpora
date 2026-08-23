import { describe, expect, it } from 'vitest';
import buttonSource from '../ui/Button.ts?raw';
import overlaySurfaceSource from '../ui/OverlaySurface.ts?raw';
import pointerClaimedActionSource from '../ui/PointerClaimedAction.ts?raw';
import workspaceActionButtonSource from '../ui/WorkspaceActionButton.ts?raw';
import officeSceneSource from './OfficeScene.ts?raw';
import uiSceneSource from './UIScene.ts?raw';

function sourceBetween(source: string, startMarker: string, endMarker: string): string {
  const start = source.indexOf(startMarker);
  const end = source.indexOf(endMarker, start);
  expect(start).toBeGreaterThanOrEqual(0);
  expect(end).toBeGreaterThan(start);
  return source.slice(start, end);
}

describe('pointer release bridge integration', () => {
  it('notifies the HUD release bridge before stopping lower-scene propagation', () => {
    const pointerUp = sourceBetween(
      overlaySurfaceSource,
      "inputBoundary.on('pointerup'",
      "inputBoundary.on('pointermove'",
    );

    expect(pointerUp).toContain('onPointerRelease?.(pointer)');
    expect(pointerUp.indexOf('onPointerRelease?.(pointer)'))
      .toBeLessThan(pointerUp.indexOf('blockWorldInput(pointer, ...args)'));
  });

  it('snapshots HUD-boundary releases and cancels gestures without replaying canvas actions', () => {
    const bridge = sourceBetween(
      uiSceneSource,
      'private queueRuntimeHudBoundaryPointerRelease',
      'private hasPrimaryPointerDown',
    );

    expect(bridge).toContain('if (pointer.button !== 0) return');
    expect(bridge).toContain('Phaser.Scenes.Events.POST_UPDATE');
    expect(bridge).toContain('const claim = { id: pointer.id, downTime: pointer.downTime }');
    expect(bridge).not.toContain('set(pointer.id, pointer)');
    expect(bridge).toContain('office.releasePrimaryPointerGesture(claim, { allowWorldAction: false })');
    expect(bridge).toContain('this.cancelResearchCanvasPointer(claim)');
    expect(bridge).toContain('this.cancelModelCanvasPointer(claim)');
    expect(bridge).not.toContain('this.releaseModelCanvasPointer(pointer)');
  });

  it('cancels Office world actions when a release lands on a HUD action target', () => {
    const release = sourceBetween(
      uiSceneSource,
      'private handlePointerRelease',
      'private queueRuntimeHudBoundaryPointerRelease',
    );

    expect(release).toContain('currentlyOver: readonly Phaser.GameObjects.GameObject[] = []');
    expect(release).toContain('if (pointer.button !== 0) return');
    expect(release).toContain('const hitsRuntimeHud = currentlyOver.some(');
    expect(release).toContain('this.runtimeHudInputObjects.has(target)');
    expect(release).toContain('if (pointer.wasCanceled || hitsRuntimeHud)');
    expect(release).toContain('if (currentlyOver.length > 0)');
    expect(release).toContain('office.releasePrimaryPointerGesture(pointer, { allowWorldAction: false })');
    expect(release).toContain('this.input.stopPropagation()');
    expect(release).toContain('this.cancelResearchCanvasPointer(pointer)');
    expect(release).toContain('this.cancelModelCanvasPointer(pointer)');
  });

  it('distinguishes runtime HUD hits from valid releases inside an owned model canvas', () => {
    const release = sourceBetween(
      uiSceneSource,
      'private handlePointerRelease',
      'private handlePointerReleaseOutside',
    );

    expect(release).toContain('const researchOwnsPointer =');
    expect(release).toContain('const modelOwnsPointer =');
    expect(release).toContain('this.researchCanvasDrag.downTime === pointer.downTime');
    expect(release).toContain('this.modelConnectionDrag.downTime === pointer.downTime');
    expect(release).toContain('this.modelCanvasDrag.downTime === pointer.downTime');
    expect(release.indexOf('if (pointer.wasCanceled || hitsRuntimeHud)'))
      .toBeLessThan(release.indexOf('if (researchOwnsPointer || modelOwnsPointer)'));
    const ownedRelease = release.slice(
      release.indexOf('if (researchOwnsPointer || modelOwnsPointer)'),
      release.indexOf('if (currentlyOver.length > 0)'),
    );
    expect(ownedRelease).toContain('this.releaseResearchCanvasPointer(pointer)');
    expect(ownedRelease).toContain('this.isModelCanvasPointerInside(pointer)');
    expect(ownedRelease).toContain('this.cancelModelCanvasPointer(pointer)');
  });

  it('records every stable runtime HUD hit target for release ownership checks', () => {
    const inputOnly = sourceBetween(
      uiSceneSource,
      'private makeRuntimeHudInputOnly',
      'private rememberRuntimeHudConditionalInputs',
    );

    expect(inputOnly).toContain('this.runtimeHudInputObjects.add(child)');
    expect(uiSceneSource).toContain('this.runtimeHudInputObjects.clear()');
  });

  it('cancels Office and canvas claims when the primary pointer is released outside the game', () => {
    const outsideRelease = sourceBetween(
      uiSceneSource,
      'private handlePointerReleaseOutside',
      'private queueRuntimeHudBoundaryPointerRelease',
    );

    expect(uiSceneSource).toContain("this.input.on('pointerupoutside', this.handlePointerReleaseOutside, this)");
    expect(outsideRelease).toContain('office.releasePrimaryPointerGesture(pointer, { allowWorldAction: false })');
    expect(outsideRelease).toContain('this.cancelResearchCanvasPointer(pointer)');
    expect(outsideRelease).toContain('this.cancelModelCanvasPointer(pointer)');
  });

  it('allows normal Office releases to complete world clicks through the same cleanup path', () => {
    const release = sourceBetween(
      officeSceneSource,
      'public releasePrimaryPointerGesture',
      'private configureCameraInput',
    );
    const cameraInput = sourceBetween(
      officeSceneSource,
      'private configureCameraInput',
      'private render(',
    );

    expect(release).toContain('completeOfficePointerGesture({');
    expect(release).toContain('if (result.placementOrigin !== null)');
    expect(cameraInput).toContain('pointer.button === 0 && pointer.leftButtonDown()');
    expect(cameraInput).toContain('this.releasePrimaryPointerGesture(pointer, { allowWorldAction: !pointer.wasCanceled })');
  });

  it('fires HUD actions only from a pointer press claimed by that same control', () => {
    const runtimeHudActions = sourceBetween(
      uiSceneSource,
      'private renderTopBar',
      'private openTopBarWorkspace',
    );

    expect(pointerClaimedActionSource).toContain("target.on('pointerdown'");
    expect(pointerClaimedActionSource).toContain('if (pointer.button === 0)');
    expect(pointerClaimedActionSource).toContain('pointer.wasCanceled');
    expect(pointerClaimedActionSource).toContain('claimedDownTime !== pointer.downTime');
    expect(buttonSource).toMatch(/bindPointerClaimedAction\(\s*hitTarget/);
    expect(workspaceActionButtonSource).toMatch(/bindPointerClaimedAction\(\s*hitTarget/);
    expect(runtimeHudActions).toContain('bindPointerClaimedAction(');
    expect(runtimeHudActions).not.toContain(".on('pointerup'");
  });
});
