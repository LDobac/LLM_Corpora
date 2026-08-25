import { describe, expect, it } from 'vitest';
import uiSceneSource from './UIScene.ts?raw';

function methodSource(startMarker: string, endMarker: string): string {
  const start = uiSceneSource.indexOf(startMarker);
  const end = uiSceneSource.indexOf(endMarker, start);
  expect(start).toBeGreaterThanOrEqual(0);
  expect(end).toBeGreaterThan(start);
  return uiSceneSource.slice(start, end);
}

describe('UIScene fixed-cost warning integration', () => {
  it('primes a transient warning session from the loaded display model before subscribing', () => {
    expect(uiSceneSource).toContain("from '../ui/FixedCostWarningNotificationPresentation'");
    const createSource = methodSource('create(): void', 'private startSimulationPulse');

    expect(createSource).toContain('createFixedCostWarningSession');
    expect(createSource.indexOf('createFixedCostWarningSession'))
      .toBeLessThan(createSource.indexOf('this.runtime.subscribe'));
  });

  it('plays the dedicated cue and queues every resolved warning notice', () => {
    const notificationSource = methodSource(
      'private handleRuntimeNotification',
      'private getActiveResearchNotificationSource',
    );

    expect(notificationSource).toContain('updateFixedCostWarningSession');
    expect(notificationSource).toContain("playUiSound(this, 'fixed-cost-warning')");
    expect(notificationSource).toContain('this.enqueueFixedCostWarningNotifications');
    expect(notificationSource).toContain('fixedCostWarningTransition.notifications');

    const queueSource = methodSource(
      'private enqueueFixedCostWarningNotifications',
      'private showFixedCostWarningNotification',
    );
    expect(queueSource).toContain('this.fixedCostWarningNotificationQueue.push(...notifications)');
    expect(queueSource).toContain('this.fixedCostWarningNotificationQueue.shift()');
    expect(queueSource).toContain("playUiSound(this, 'fixed-cost-warning')");
  });

  it('uses the dedicated Minimal cue for an actual monthly-upkeep payment failure', () => {
    expect(uiSceneSource).toMatch(
      /crisis\.reason === 'monthly-upkeep'[\s\S]{0,180}playUiSound\(this, 'fixed-cost-warning'\)/,
    );
  });

  it('renders a non-blocking timed notice and clears its timer and tween on shutdown', () => {
    const rendererSource = methodSource(
      'private showFixedCostWarningNotification',
      'private getActiveResearchNotificationSource',
    );

    expect(rendererSource).toContain('getFixedCostWarningNotificationLayout');
    expect(rendererSource).toContain('FIXED_COST_WARNING_NOTIFICATION_MOTION');
    expect(rendererSource).toContain('this.time.delayedCall');
    expect(rendererSource).toContain('this.tweens.add');
    expect(rendererSource).toContain('this.showNextFixedCostWarningNotification');
    expect(rendererSource).not.toContain("dispatch({ type: 'time/");

    const disposeSource = methodSource('private dispose()', 'private handleTimeToggle');
    expect(disposeSource).toContain('this.clearFixedCostWarningNotifications()');
  });
});
