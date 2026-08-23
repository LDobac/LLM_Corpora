import { describe, expect, it } from 'vitest';
import buttonSource from '../ui/Button.ts?raw';
import overlaySurfaceSource from '../ui/OverlaySurface.ts?raw';
import workspaceActionButtonSource from '../ui/WorkspaceActionButton.ts?raw';
import uiSceneSource from './UIScene.ts?raw';

function methodSource(startMarker: string, endMarker: string): string {
  const start = uiSceneSource.indexOf(startMarker);
  const end = uiSceneSource.indexOf(endMarker, start);
  expect(start).toBeGreaterThanOrEqual(0);
  expect(end).toBeGreaterThan(start);
  return uiSceneSource.slice(start, end);
}

describe('UIScene runtime HUD refresh integration', () => {
  it('keeps the input-only HUD root and replaces only its passive visual sibling', () => {
    const source = methodSource('private flushRuntimeHudRefresh', 'private renderRuntimeHudPassiveVisuals');

    expect(source).toContain('layers.replaceVisual(refreshRoot)');
    expect(source).toContain('hudRoot.addAt(refreshRoot, Math.max(0, tooltipIndex))');
    expect(source).not.toContain('layers.interactiveRoot.destroy');
    expect(source).not.toContain('this.renderRuntimeHud(');
  });

  it('renders drag-time HUD updates through the non-interactive path', () => {
    const source = methodSource('private renderRuntimeHudPassiveVisuals', 'private cancelRuntimeHudRefresh');

    expect(source).toContain('this.renderTopBar(root, view, false)');
    expect(source).toContain('this.renderTimeControls(root, view, false)');
    expect(source).not.toContain('.setInteractive(');
    expect(source).not.toContain(".on('pointer");
  });

  it('lets passive HUD primitives omit input objects instead of disabling them after creation', () => {
    expect(overlaySurfaceSource).toContain('if (interactive) {');
    expect(overlaySurfaceSource).toContain('.setInteractive()');
    expect(buttonSource).toContain('config.interactive === false');
    expect(workspaceActionButtonSource).toContain('options.interactive === false');

    const topBarAndMetrics = methodSource('private renderTopBar', 'private openTopBarWorkspace');
    expect(topBarAndMetrics.match(/\.setInteractive\s*\(/g)).toHaveLength(8);
    expect(topBarAndMetrics.match(/if \(interactive\)/g)?.length).toBeGreaterThanOrEqual(8);
    expect(topBarAndMetrics).not.toContain('disableInteractive');

    const calendar = methodSource('private renderCalendarOverlay', 'private renderFacilitySelector');
    expect(calendar).toContain("'chrome',\n      interactive,");
    expect(calendar.match(/interactive,/g)).toHaveLength(3);
  });

  it('separates initial inputs from replaceable visuals and toggles conditional hit targets in place', () => {
    const initialRender = methodSource('private renderRuntimeHud(', 'private requestRuntimeHudRefresh');

    expect(initialRender).toContain('hudRoot.add([inputRoot, visualRoot, tooltipRoot])');
    expect(initialRender).toContain('this.makeRuntimeHudInputOnly(inputRoot)');
    expect(initialRender).toContain('this.renderRuntimeHudPassiveVisuals(visualRoot, view)');
    expect(initialRender).toContain('this.syncRuntimeHudConditionalInputs()');

    const sync = methodSource('private syncRuntimeHudConditionalInputs', 'private cancelRuntimeHudRefresh');
    expect(sync).toContain("['calendar', this.calendarOpen]");
    expect(sync).toContain('const stableInputData = !this.hasPrimaryPointerDown()');
    expect(sync).toContain('volatileInput.onDisable?.()');
    expect(sync).toContain('this.input.disable(gameObject, true)');
    expect(sync).toContain('this.input.enable(gameObject)');
    expect(sync).not.toContain('.setInteractive(');

    const chart = methodSource('private renderCustomerDemandChart', 'private createCustomerDemandChartTooltip');
    expect(chart).toContain('activeTooltip?.destroy(true)');
    expect(chart).toContain("condition: 'customer-details'");
    const tooltip = methodSource('private createCustomerDemandChartTooltip', 'private renderResearchWorkforceMetric');
    expect(tooltip).toContain('(this.runtimeHudTooltipRoot ?? root).add(tooltip)');
  });

  it('refreshes the cash warning pulse on the scene timer even while game time is paused', () => {
    const simulationPulse = methodSource('private startSimulationPulse', 'private scheduleTutorialStart');
    expect(simulationPulse).toContain('this.updateCashUpkeepPulse()');

    const cashPulse = methodSource('private updateCashUpkeepPulse', 'private scheduleTutorialStart');
    expect(cashPulse).toContain('getCashUpkeepWarningPulseAlpha(this.time.now)');
    expect(cashPulse).toContain('this.cashUpkeepText.setAlpha');

    const cashStatus = methodSource('private renderCashStatus', 'private renderResearchWorkforceMetric');
    expect(cashStatus).toContain('this.cashUpkeepFlashing = cashUpkeep.flashing');
    expect(cashStatus).toContain('this.cashUpkeepText =');
  });
});
