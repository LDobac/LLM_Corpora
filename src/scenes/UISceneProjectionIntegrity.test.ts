import { describe, expect, it } from 'vitest';
import uiSceneSource from './UIScene.ts?raw';

describe('UI scene projection integrity', () => {
  it('requires the active campaign template whenever active campaign state is present', () => {
    const overviewStart = uiSceneSource.indexOf('private overview(');
    const overviewEnd = uiSceneSource.indexOf('private renderFinanceHistoryChart', overviewStart);
    const campaignStart = uiSceneSource.indexOf('private campaign(');
    const campaignEnd = uiSceneSource.indexOf('private loans(', campaignStart);
    const overviewSource = uiSceneSource.slice(overviewStart, overviewEnd);
    const campaignSource = uiSceneSource.slice(campaignStart, campaignEnd);

    expect(overviewSource).toContain('requireActiveCampaignTemplate(');
    expect(campaignSource).toContain('requireActiveCampaignTemplate(');
    expect(overviewSource).not.toContain('?.label ?? GAME_TEXT.workspace.noActivePromotion');
    expect(campaignSource).not.toContain('active?.label ?? GAME_TEXT.workspace.noPromotionInProgress');
  });

  it('does not silently skip broken model graph projection references', () => {
    const modelStart = uiSceneSource.indexOf('private model(');
    const modelEnd = uiSceneSource.indexOf('private renderModelStatusBar', modelStart);
    const modelSource = uiSceneSource.slice(modelStart, modelEnd);

    expect(modelSource.match(/requireModelGraphProjectionReference\(/g)?.length).toBeGreaterThanOrEqual(12);
    expect(modelSource).not.toContain('if (worldPort === undefined) return;');
    expect(modelSource).not.toContain('if (fromLayout !== undefined && toLayout !== undefined && from !== undefined && to !== undefined)');
    expect(modelSource).not.toContain('if (from === undefined || target === undefined) return;');
    expect(modelSource).not.toContain('if (slot === undefined) return;');
    expect(modelSource).not.toContain('if (screen === undefined) return;');
    expect(modelSource).not.toContain('if (block === undefined) return;');
  });

  it('requires non-null drag and selected-slot references instead of degrading them to no selection', () => {
    const releaseStart = uiSceneSource.indexOf('private releaseModelCanvasPointer');
    const releaseEnd = uiSceneSource.indexOf('private getResearchTreeViewport', releaseStart);
    const libraryStart = uiSceneSource.indexOf('private renderModelBlockLibrary');
    const libraryEnd = uiSceneSource.indexOf('private campaign(', libraryStart);
    const releaseSource = uiSceneSource.slice(releaseStart, releaseEnd);
    const librarySource = uiSceneSource.slice(libraryStart, libraryEnd);

    expect(releaseSource).toContain('requireModelGraphProjectionReference(');
    expect(releaseSource).not.toContain('const target = node === undefined ? undefined');
    expect(librarySource).toContain('requireModelGraphProjectionReference(');
    expect(librarySource).not.toContain("this.selectedModelMainSlotId === null ? undefined : view.model.editing.slots.find");
  });

  it('does not silently skip broken server rack layout and presentation references', () => {
    const popupStart = uiSceneSource.indexOf('private renderServerRackManagementPopup');
    const popupEnd = uiSceneSource.indexOf('private renderServerRackScrollbar', popupStart);
    const popupSource = uiSceneSource.slice(popupStart, popupEnd);

    expect(popupSource.match(/requireServerRackProjectionReference\(/g)?.length).toBeGreaterThanOrEqual(7);
    expect(popupSource).not.toContain('if (server === undefined) continue;');
    expect(popupSource).not.toContain('if (entry === undefined) continue;');
    expect(popupSource).not.toContain('if (destination === undefined) continue;');
    expect(popupSource).not.toContain('moveDestinationsByServerItemId[movingServer.serverItemId] ?? []');
  });
});
