import { describe, expect, it } from 'vitest';
import uiSceneSource from './UIScene.ts?raw';

function sourceBetween(startMarker: string, endMarker: string): string {
  const start = uiSceneSource.indexOf(startMarker);
  const end = uiSceneSource.indexOf(endMarker, start);
  expect(start).toBeGreaterThanOrEqual(0);
  expect(end).toBeGreaterThan(start);
  return uiSceneSource.slice(start, end);
}

describe('UI model graph component library integration', () => {
  it('renders the overflow scrollbar outside the clipped card layer', () => {
    const library = sourceBetween('private renderModelBlockLibrary(', 'private campaign(');

    expect(uiSceneSource).toContain('getModelGraphLibraryScrollIndicator,');
    expect(library).toContain('getModelGraphLibraryScrollIndicator(');
    expect(library).toContain('scrollIndicator.track');
    expect(library).toContain('scrollIndicator.thumb');
    expect(library).toContain('root.add(scrollBar)');
    expect(library).toContain('const scrollTrackTarget = this.add.rectangle(');
    expect(library).toContain('bindPointerClaimedAction(scrollTrackTarget');
    expect(library).toContain('getModelGraphLibraryScrollAfterTrackPress(');
    expect(library).toContain('root.add(scrollTrackTarget)');
    expect(library).not.toContain('libraryCards.add(scrollBar)');
    expect(library.indexOf('const scrollIndicator'))
      .toBeGreaterThan(library.indexOf('blocks.forEach'));
  });

  it('uses the dominant wheel axis so horizontal trackpad gestures scroll the component row', () => {
    const wheelHandler = sourceBetween("this.input.on('wheel'", 'private handleRuntimeNotification');

    expect(wheelHandler).toContain('getModelGraphLibraryWheelDelta(dx, dy)');
    expect(wheelHandler).toContain('getModelGraphLibraryScrollAfterWheel(');
  });
});
