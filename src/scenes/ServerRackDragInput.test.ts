import { describe, expect, it, vi } from 'vitest';
import { bindServerRackDragInput, type ServerRackDragCandidate } from './ServerRackDragInput';

interface TestPointer {
  readonly id: number;
}

function createDragTarget() {
  const handlers = new Map<string, (pointer: TestPointer) => void>();
  return {
    handlers,
    target: {
      on: (event: 'dragstart' | 'drag' | 'dragend', handler: (pointer: TestPointer) => void) => {
        handlers.set(event, handler);
      },
    },
  };
}

describe('bindServerRackDragInput', () => {
  it('executes one exact-U drop only after a valid drag candidate reaches dragend', () => {
    const { handlers, target } = createDragTarget();
    const events: string[] = [];
    const candidates = new Map<number, ServerRackDragCandidate | null>([
      [1, { startU: 3, valid: true }],
    ]);
    const onDrop = vi.fn((startU: number) => events.push(`drop:${startU}`));

    bindServerRackDragInput(target, {
      onStart: (pointer) => events.push(`start:${pointer.id}`),
      onDrag: (pointer) => {
        events.push(`drag:${pointer.id}`);
        return candidates.get(pointer.id) ?? null;
      },
      onFinishVisuals: () => events.push('cleanup'),
      onDrop,
      onComplete: () => events.push('complete'),
    });

    const pointer = { id: 1 };
    handlers.get('dragstart')?.(pointer);
    handlers.get('drag')?.(pointer);
    handlers.get('dragend')?.(pointer);
    handlers.get('dragend')?.(pointer);

    expect(onDrop).toHaveBeenCalledOnce();
    expect(onDrop).toHaveBeenCalledWith(3);
    expect(events).toEqual([
      'start:1',
      'drag:1',
      'cleanup',
      'drop:3',
      'complete',
    ]);
  });

  it('cleans up without dispatching when the latest rack candidate is absent or invalid', () => {
    const { handlers, target } = createDragTarget();
    const onDrop = vi.fn();
    let candidate: ServerRackDragCandidate | null = { startU: 2, valid: true };
    let cleanupCount = 0;
    let completionCount = 0;

    bindServerRackDragInput(target, {
      onStart: () => undefined,
      onDrag: () => candidate,
      onFinishVisuals: () => { cleanupCount += 1; },
      onDrop,
      onComplete: () => { completionCount += 1; },
    });

    handlers.get('dragstart')?.({ id: 1 });
    handlers.get('drag')?.({ id: 1 });
    candidate = { startU: 4, valid: false };
    handlers.get('drag')?.({ id: 1 });
    handlers.get('dragend')?.({ id: 1 });
    handlers.get('dragstart')?.({ id: 2 });
    candidate = null;
    handlers.get('drag')?.({ id: 2 });
    handlers.get('dragend')?.({ id: 2 });

    expect(onDrop).not.toHaveBeenCalled();
    expect(cleanupCount).toBe(2);
    expect(completionCount).toBe(2);
  });
});
