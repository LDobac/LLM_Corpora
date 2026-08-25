import { describe, expect, it } from 'vitest';
import uiSceneSource from './UIScene.ts?raw';

function sourceBetween(startMarker: string, endMarker: string): string {
  const start = uiSceneSource.indexOf(startMarker);
  const end = uiSceneSource.indexOf(endMarker, start);
  expect(start).toBeGreaterThanOrEqual(0);
  expect(end).toBeGreaterThan(start);
  return uiSceneSource.slice(start, end);
}

describe('UI model sub-block drag integration', () => {
  it('makes the full visible card draggable while preserving close and connector controls above it', () => {
    const workspace = sourceBetween('private model(', 'private renderModelStatusBar');

    expect(workspace).toContain(
      'this.add.rectangle(0, 0, MODEL_GRAPH_SUB_BLOCK_SIZE.width, MODEL_GRAPH_SUB_BLOCK_SIZE.height',
    );
    expect(workspace.indexOf('nodeRoot.add(dragTarget)'))
      .toBeLessThan(workspace.indexOf('nodeRoot.add(removeTarget)'));
    expect(workspace.indexOf('nodeRoot.add(removeTarget)'))
      .toBeLessThan(workspace.indexOf('nodeRoot.add(connectorTarget)'));
  });

  it('raises an exposed overlapped card before moving it across the full visible canvas', () => {
    const workspace = sourceBetween('private model(', 'private renderModelStatusBar');
    const dragStart = sourceBetween("dragTarget.on('dragstart'", "dragTarget.on('drag',");
    const drag = sourceBetween("dragTarget.on('drag',", "dragTarget.on('dragend'");

    expect(dragStart).toContain('graph.bringToTop(nodeRoot)');
    expect(drag).toContain('clampModelGraphSubBlockDragPosition(');
    expect(workspace).not.toContain('layout.canvas.x + MODEL_GRAPH_SUB_BLOCK_SIZE.width / 2');
    expect(workspace).not.toContain('layout.canvas.y + MODEL_GRAPH_SUB_BLOCK_SIZE.height / 2');
  });

  it('shares the full-card world boundary between moving and installing a sub-block', () => {
    const workspace = sourceBetween('private model(', 'private renderModelStatusBar');
    const library = sourceBetween('private renderModelBlockLibrary(', 'private campaign(');

    expect(workspace).toContain('getModelGraphSubBlockWorldPosition(');
    expect(library).toContain('getModelGraphSubBlockWorldPosition(');
    expect(workspace).not.toContain('Phaser.Math.Clamp(nodeRoot.x - layout.canvas.x + this.modelPan.x, 0');
  });
});
