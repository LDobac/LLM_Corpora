import { describe, expect, it } from 'vitest';
import uiSceneSource from './UIScene.ts?raw';

describe('UI scene finance status integration', () => {
  it('renders the finance status from structured presentation and layout models', () => {
    const overviewStart = uiSceneSource.indexOf('private overview(');
    const overviewEnd = uiSceneSource.indexOf('private renderFinanceHistoryChart', overviewStart);
    const overviewSource = uiSceneSource.slice(overviewStart, overviewEnd);

    expect(overviewSource).toContain('createFinanceOverviewStatusPresentation(');
    expect(overviewSource).toContain('renderFinanceOverviewStatus(');
    expect(overviewSource).toContain('view.economy.nextScheduledPayment');
    expect(overviewSource).toContain('loanMaturityRisks: view.loanMaturityRisks');
    expect(overviewSource).not.toContain('GAME_TEXT.workspace.financeSummary(');
    expect(overviewSource).not.toContain('GAME_TEXT.workspace.operatingSummary(');
    expect(overviewSource).not.toContain('const riskTop');
    expect(overviewSource).not.toContain('layout.riskTopOffset');
    expect(overviewSource).not.toContain('GAME_TEXT.workspace.financeRiskAlert');
    expect(overviewSource).not.toContain('view.loanMaturityRisks.map');
  });

  it('keeps the status renderer legible and driven by its pure layout model', () => {
    const rendererStart = uiSceneSource.indexOf('private renderFinanceOverviewStatus(');
    const rendererEnd = uiSceneSource.indexOf('private renderFinanceHistoryChart', rendererStart);
    const rendererSource = uiSceneSource.slice(rendererStart, rendererEnd);

    expect(rendererSource).toContain('createFinanceOverviewStatusLayout(');
    expect(rendererSource).toContain('presentation.primaryMetrics');
    expect(rendererSource).toContain('presentation.operatingMetrics');
    expect(rendererSource).toContain('presentation.riskAlert');
    expect(rendererSource).toContain('layout.riskAlert');
    expect(rendererSource).toContain('presentation.riskAlert.tone');
    expect(rendererSource).not.toMatch(/fontSize:\s*['"](?:9|10)px['"]/);
  });
});
