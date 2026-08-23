import { describe, expect, it } from 'vitest';
import {
  BridgeBayVisualStateController,
  createBridgeBaySeatAssignmentProjections,
} from './BridgeBayVisualState';

describe('Bridge Bay non-persistent visual state', () => {
  it('derives one actor per seat from separate furniture and researcher domain projections', () => {
    expect(createBridgeBaySeatAssignmentProjections(
      [
        { itemId: 'seat-1', visualKey: 'custom-seat-a', workforceEffect: { type: 'research-seat' } as const },
        { itemId: 'sofa-1', visualKey: 'research-seat', workforceEffect: { type: 'research-bonus' } as const },
        { itemId: 'seat-2', visualKey: 'custom-seat-b', workforceEffect: { type: 'research-seat' } as const },
      ],
      [{ id: 'researcher-1', assignment: { seatItemId: 'seat-1' } }, { id: 'researcher-2', assignment: null }],
    )).toEqual([
      { seatItemId: 'seat-1', assignedResearcherId: 'researcher-1' },
      { seatItemId: 'seat-2', assignedResearcherId: null },
    ]);

    expect(() => createBridgeBaySeatAssignmentProjections(
      [{ itemId: 'seat-1', visualKey: 'custom-seat', workforceEffect: { type: 'research-seat' } as const }],
      [
        { id: 'researcher-1', assignment: { seatItemId: 'seat-1' } },
        { id: 'researcher-2', assignment: { seatItemId: 'seat-1' } },
      ],
    )).toThrow(/more than one researcher/);
  });

  it('rebuilds directly to work for assigned seats and empty for unassigned seats', () => {
    const controller = new BridgeBayVisualStateController();

    controller.rebuild([
      { seatItemId: 'assigned-seat', assignedResearcherId: 'researcher-1' },
      { seatItemId: 'empty-seat', assignedResearcherId: null },
    ]);

    expect(controller.get('assigned-seat')).toEqual({ phase: 'work', actorResearcherId: 'researcher-1' });
    expect(controller.get('empty-seat')).toEqual({ phase: 'empty', actorResearcherId: null });
  });

  it('changes an assignment immediately to seated work without scheduling approach states', () => {
    const controller = new BridgeBayVisualStateController();
    controller.rebuild([{ seatItemId: 'seat-1', assignedResearcherId: null }]);

    controller.reconcile([{ seatItemId: 'seat-1', assignedResearcherId: 'researcher-1' }]);
    expect(controller.get('seat-1')).toEqual({ phase: 'work', actorResearcherId: 'researcher-1' });
  });

  it('removes an unassigned researcher immediately without scheduling departure states', () => {
    const controller = new BridgeBayVisualStateController();
    controller.rebuild([{ seatItemId: 'seat-1', assignedResearcherId: 'researcher-1' }]);

    controller.reconcile([{ seatItemId: 'seat-1', assignedResearcherId: null }]);
    expect(controller.get('seat-1')).toEqual({ phase: 'empty', actorResearcherId: null });
  });

  it('drops removed seats and clears projections on disposal', () => {
    const controller = new BridgeBayVisualStateController();
    controller.rebuild([
      { seatItemId: 'removed', assignedResearcherId: 'researcher-1' },
      { seatItemId: 'kept', assignedResearcherId: 'researcher-2' },
    ]);

    controller.reconcile([{ seatItemId: 'kept', assignedResearcherId: 'researcher-2' }]);
    expect(controller.get('removed')).toBeUndefined();

    controller.dispose();
    expect(controller.get('kept')).toBeUndefined();
  });

  it('keeps one seated actor when a researcher is reassigned to another seat', () => {
    const controller = new BridgeBayVisualStateController();
    controller.rebuild([
      { seatItemId: 'old-seat', assignedResearcherId: 'researcher-1' },
      { seatItemId: 'new-seat', assignedResearcherId: null },
    ]);

    controller.reconcile([
      { seatItemId: 'old-seat', assignedResearcherId: null },
      { seatItemId: 'new-seat', assignedResearcherId: 'researcher-1' },
    ]);

    expect(controller.get('old-seat')).toEqual({ phase: 'empty', actorResearcherId: null });
    expect(controller.get('new-seat')).toEqual({ phase: 'work', actorResearcherId: 'researcher-1' });
    expect([
      controller.get('old-seat'),
      controller.get('new-seat'),
    ].filter((state) => state?.actorResearcherId === 'researcher-1')).toHaveLength(1);
  });
});
