import { describe, expect, it } from 'vitest';
import uiSceneSource from './UIScene.ts?raw';

function sourceBetween(startMarker: string, endMarker: string): string {
  const start = uiSceneSource.indexOf(startMarker);
  const end = uiSceneSource.indexOf(endMarker, start);
  expect(start).toBeGreaterThanOrEqual(0);
  expect(end).toBeGreaterThan(start);
  return uiSceneSource.slice(start, end);
}

describe('UI research inspector integration', () => {
  it('routes wheel input over the inspector to details scrolling before research-tree zoom', () => {
    const wheelHandler = sourceBetween("this.input.on('wheel'", 'if (entryFadeActive)');
    const researchWheel = sourceBetween("if (this.tab === 'research')", "if (this.tab === 'model')");

    expect(wheelHandler).toContain('this.researchInspectorViewport');
    expect(researchWheel).toContain('this.researchInspectorBounds');
    expect(researchWheel).toContain('getResearchInspectorScrollOffsetAfterWheel');
    expect(researchWheel.indexOf('this.researchInspectorBounds'))
      .toBeLessThan(researchWheel.indexOf('this.getResearchTreeViewport()'));
  });

  it('clips dynamic inspector details while keeping progress and action controls in the fixed root', () => {
    const inspector = sourceBetween('private renderResearchInspector(', 'private renderSystemWorkspace(');

    expect(inspector).toContain('const detailsRoot = this.add.container(0, 0)');
    expect(inspector).toContain('this.clipContainerToViewport(detailsRoot');
    expect(inspector).toMatch(/this\.clipContainerToViewport\(detailsRoot,[\s\S]*?\}, 0, true\);/);
    expect(inspector).toContain('detailsRoot.add(title)');
    expect(inspector).toContain('root.add(progressBar)');
    expect(inspector).toContain('root.add(new WorkspaceActionButton');
  });

  it('resets details scrolling when the selected research node changes', () => {
    const researchWorkspace = sourceBetween('private renderResearchWorkspace(', 'private renderResearchInspector(');

    expect(researchWorkspace).toContain('this.researchInspectorContentId !== selected.id');
    expect(researchWorkspace).toContain('this.researchInspectorScroll = 0');
  });

  it('clears inspector scroll hit areas between scene runs and render rebuilds', () => {
    const initialization = sourceBetween('init(data:', 'create(): void');
    const rebuild = sourceBetween('private render(force', 'private handleRuntimeNotification');

    expect(initialization).toContain('this.researchInspectorContentId = null');
    expect(initialization).toContain('this.researchInspectorViewport = null');
    expect(initialization).toContain('this.researchInspectorBounds = null');
    expect(rebuild).toContain('this.researchInspectorScrollLimit = 0');
    expect(rebuild).toContain('this.researchInspectorViewport = null');
    expect(rebuild).toContain('this.researchInspectorBounds = null');
  });

  it('renders every prerequisite and reward supplied by the research catalog', () => {
    const inspector = sourceBetween('private renderResearchInspector(', 'private renderSystemWorkspace(');

    expect(inspector).toContain('for (const item of prerequisites)');
    expect(inspector).toContain('for (const reward of rewards)');
    expect(inspector).not.toMatch(/(?:prerequisites|rewards)\.slice\(0,\s*3\)/);
    expect(uiSceneSource).not.toMatch(/rewards\.slice\(0,\s*3\)/);
  });

  it('uses the same semantic icon badge for inspector and confirmation reward rows', () => {
    const inspector = sourceBetween('private renderResearchInspector(', 'private renderSystemWorkspace(');
    const confirmation = sourceBetween('private renderConfirmation(', 'private renderCustomerSocialFeed(');
    const effectRow = sourceBetween('private renderResearchEffectRow(', 'private renderSystemWorkspace(');

    expect(inspector).toContain('this.renderResearchEffectRow(detailsRoot, reward');
    expect(confirmation).toContain('this.renderResearchEffectRow(root, reward');
    expect(effectRow).toContain('getResearchEffectPalette(reward.kind)');
    expect(effectRow).toContain('drawResearchEffectSymbol');
    expect(effectRow).toContain('reward.kindLabel');
    expect(effectRow).toContain('reward.title');
    expect(effectRow).toContain('reward.statChanges');
    expect(effectRow).not.toMatch(/(?:title|label)\.includes\(/);
  });
});
