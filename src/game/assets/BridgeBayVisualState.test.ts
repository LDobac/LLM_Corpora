import { describe, expect, it } from 'vitest';
import {
  BRIDGE_BAY_VISUAL_PHASE_DURATION_MS,
  BridgeBayVisualStateController,
  createBridgeBaySeatAssignmentProjections,
  type BridgeBayVisualPhase,
} from './BridgeBayVisualState';

describe('Bridge Bay non-persistent visual state', () => {
  it('derives one actor per seat from separate furniture and researcher domain projections', () => {
    expect(createBridgeBaySeatAssignmentProjections(
      [{ itemId: 'seat-1', visualKey: 'research-seat' }, { itemId: 'sofa-1', visualKey: 'sofa' }, { itemId: 'seat-2', visualKey: 'research-seat' }],
      [{ id: 'researcher-1', assignment: { seatItemId: 'seat-1' } }, { id: 'researcher-2', assignment: null }],
    )).toEqual([
      { seatItemId: 'seat-1', assignedResearcherId: 'researcher-1' },
      { seatItemId: 'seat-2', assignedResearcherId: null },
    ]);

    expect(() => createBridgeBaySeatAssignmentProjections(
      [{ itemId: 'seat-1', visualKey: 'research-seat' }],
      [
        { id: 'researcher-1', assignment: { seatItemId: 'seat-1' } },
        { id: 'researcher-2', assignment: { seatItemId: 'seat-1' } },
      ],
    )).toThrow(/more than one researcher/);
  });

  it('rebuilds directly to work for assigned seats and empty for unassigned seats', () => {
    const scheduler = createScheduler();
    const controller = new BridgeBayVisualStateController(scheduler.schedule, () => undefined);

    controller.rebuild([
      { seatItemId: 'assigned-seat', assignedResearcherId: 'researcher-1' },
      { seatItemId: 'empty-seat', assignedResearcherId: null },
    ]);

    expect(controller.get('assigned-seat')).toEqual({ phase: 'work', actorResearcherId: 'researcher-1' });
    expect(controller.get('empty-seat')).toEqual({ phase: 'empty', actorResearcherId: null });
    expect(scheduler.pending()).toHaveLength(0);
  });

  it('advances an assignment through approach, pre_sit, sit_out, then work using named visual durations', () => {
    const scheduler = createScheduler();
    const changes: BridgeBayVisualPhase[] = [];
    const controller = new BridgeBayVisualStateController(scheduler.schedule, (seatItemId, state) => {
      expect(seatItemId).toBe('seat-1');
      changes.push(state.phase);
    });
    controller.rebuild([{ seatItemId: 'seat-1', assignedResearcherId: null }]);

    controller.reconcile([{ seatItemId: 'seat-1', assignedResearcherId: 'researcher-1' }]);
    expect(controller.get('seat-1')?.phase).toBe('approach');
    expect(scheduler.pending()[0]?.delay).toBe(BRIDGE_BAY_VISUAL_PHASE_DURATION_MS.approach);

    scheduler.runNext();
    expect(controller.get('seat-1')?.phase).toBe('pre_sit');
    expect(scheduler.pending()[0]?.delay).toBe(BRIDGE_BAY_VISUAL_PHASE_DURATION_MS.pre_sit);
    scheduler.runNext();
    expect(controller.get('seat-1')?.phase).toBe('sit_out');
    scheduler.runNext();

    expect(controller.get('seat-1')).toEqual({ phase: 'work', actorResearcherId: 'researcher-1' });
    expect(changes).toEqual(['pre_sit', 'sit_out', 'work']);
    expect(scheduler.pending()).toHaveLength(0);
  });

  it('advances an unassignment through exit_sit and depart before becoming empty', () => {
    const scheduler = createScheduler();
    const controller = new BridgeBayVisualStateController(scheduler.schedule, () => undefined);
    controller.rebuild([{ seatItemId: 'seat-1', assignedResearcherId: 'researcher-1' }]);

    controller.reconcile([{ seatItemId: 'seat-1', assignedResearcherId: null }]);
    expect(controller.get('seat-1')).toEqual({ phase: 'exit_sit', actorResearcherId: 'researcher-1' });
    scheduler.runNext();
    expect(controller.get('seat-1')).toEqual({ phase: 'depart', actorResearcherId: 'researcher-1' });
    scheduler.runNext();

    expect(controller.get('seat-1')).toEqual({ phase: 'empty', actorResearcherId: null });
  });

  it('preserves the current phase when orientation-only rendering reconciles the same assignment', () => {
    const scheduler = createScheduler();
    const controller = new BridgeBayVisualStateController(scheduler.schedule, () => undefined);
    controller.rebuild([{ seatItemId: 'seat-1', assignedResearcherId: null }]);
    controller.reconcile([{ seatItemId: 'seat-1', assignedResearcherId: 'researcher-1' }]);
    scheduler.runNext();
    expect(controller.get('seat-1')?.phase).toBe('pre_sit');

    controller.reconcile([{ seatItemId: 'seat-1', assignedResearcherId: 'researcher-1' }]);

    expect(controller.get('seat-1')?.phase).toBe('pre_sit');
    expect(scheduler.pending()).toHaveLength(1);
  });

  it('cancels timers for removed seats and on disposal', () => {
    const scheduler = createScheduler();
    const controller = new BridgeBayVisualStateController(scheduler.schedule, () => undefined);
    controller.rebuild([
      { seatItemId: 'removed', assignedResearcherId: null },
      { seatItemId: 'kept', assignedResearcherId: null },
    ]);
    controller.reconcile([
      { seatItemId: 'removed', assignedResearcherId: 'researcher-1' },
      { seatItemId: 'kept', assignedResearcherId: 'researcher-2' },
    ]);

    controller.reconcile([{ seatItemId: 'kept', assignedResearcherId: 'researcher-2' }]);
    expect(controller.get('removed')).toBeUndefined();
    expect(scheduler.cancelledCount()).toBe(1);

    controller.dispose();
    expect(scheduler.cancelledCount()).toBe(2);
    expect(controller.get('kept')).toBeUndefined();
  });

  it('keeps one package actor when a researcher is reassigned before the previous depart finishes', () => {
    const scheduler = createScheduler();
    const controller = new BridgeBayVisualStateController(scheduler.schedule, () => undefined);
    controller.rebuild([
      { seatItemId: 'old-seat', assignedResearcherId: 'researcher-1' },
      { seatItemId: 'new-seat', assignedResearcherId: null },
    ]);

    controller.reconcile([
      { seatItemId: 'old-seat', assignedResearcherId: null },
      { seatItemId: 'new-seat', assignedResearcherId: null },
    ]);
    expect(controller.get('old-seat')).toEqual({ phase: 'exit_sit', actorResearcherId: 'researcher-1' });

    controller.reconcile([
      { seatItemId: 'old-seat', assignedResearcherId: null },
      { seatItemId: 'new-seat', assignedResearcherId: 'researcher-1' },
    ]);

    expect(controller.get('old-seat')).toEqual({ phase: 'empty', actorResearcherId: null });
    expect(controller.get('new-seat')).toEqual({ phase: 'approach', actorResearcherId: 'researcher-1' });
    expect([
      controller.get('old-seat'),
      controller.get('new-seat'),
    ].filter((state) => state?.actorResearcherId === 'researcher-1')).toHaveLength(1);
  });
});

function createScheduler() {
  const queue: { delay: number; callback: () => void; cancelled: boolean }[] = [];
  return {
    schedule(delay: number, callback: () => void) {
      const item = { delay, callback, cancelled: false };
      queue.push(item);
      return { cancel: () => { item.cancelled = true; } };
    },
    pending: () => queue.filter((item) => !item.cancelled),
    cancelledCount: () => queue.filter((item) => item.cancelled).length,
    runNext() {
      const index = queue.findIndex((item) => !item.cancelled);
      if (index < 0) throw new Error('No scheduled visual transition.');
      const [item] = queue.splice(index, 1);
      item!.callback();
    },
  };
}
