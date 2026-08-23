import { describe, expect, it, vi } from 'vitest';
import { bindPointerClaimedAction, type ClaimedActionPointer } from './PointerClaimedAction';

function createTarget() {
  const handlers = new Map<string, (pointer: ClaimedActionPointer) => void>();
  return {
    handlers,
    target: { on: (event: string, listener: (pointer: ClaimedActionPointer) => void) => handlers.set(event, listener) },
  };
}

describe('bindPointerClaimedAction', () => {
  it('ignores a world drag that only releases over the control', () => {
    const { handlers, target } = createTarget();
    const action = vi.fn();
    bindPointerClaimedAction(target, action);

    handlers.get('pointerup')?.({ id: 4, downTime: 100, button: 0, wasCanceled: false });

    expect(action).not.toHaveBeenCalled();
  });

  it('runs once for the same pointer press and release', () => {
    const { handlers, target } = createTarget();
    const action = vi.fn();
    const feedback = vi.fn();
    bindPointerClaimedAction(target, action, feedback);
    const pointer = { id: 4, downTime: 100, button: 0, wasCanceled: false };

    handlers.get('pointerdown')?.(pointer);
    handlers.get('pointerup')?.(pointer);
    handlers.get('pointerup')?.(pointer);

    expect(action).toHaveBeenCalledOnce();
    expect(feedback).toHaveBeenCalledOnce();
    expect(feedback.mock.invocationCallOrder[0]).toBeLessThan(action.mock.invocationCallOrder[0]);
  });

  it('rejects stale claims and presses cancelled by leaving the control', () => {
    const { handlers, target } = createTarget();
    const action = vi.fn();
    bindPointerClaimedAction(target, action);

    handlers.get('pointerdown')?.({ id: 4, downTime: 100, button: 0, wasCanceled: false });
    handlers.get('pointerup')?.({ id: 4, downTime: 200, button: 0, wasCanceled: false });
    handlers.get('pointerdown')?.({ id: 5, downTime: 300, button: 0, wasCanceled: false });
    handlers.get('pointerout')?.({ id: 5, downTime: 300, button: 0, wasCanceled: false });
    handlers.get('pointerup')?.({ id: 5, downTime: 300, button: 0, wasCanceled: false });

    expect(action).not.toHaveBeenCalled();
  });

  it('ignores a secondary-button press and release', () => {
    const { handlers, target } = createTarget();
    const action = vi.fn();
    bindPointerClaimedAction(target, action);
    const pointer = { id: 0, downTime: 400, button: 2, wasCanceled: false };

    handlers.get('pointerdown')?.(pointer);
    handlers.get('pointerup')?.(pointer);

    expect(action).not.toHaveBeenCalled();
  });

  it('clears a touch claim without firing when the browser cancels the touch', () => {
    const { handlers, target } = createTarget();
    const action = vi.fn();
    const feedback = vi.fn();
    bindPointerClaimedAction(target, action, feedback);

    handlers.get('pointerdown')?.({ id: 2, downTime: 500, button: 0, wasCanceled: false });
    handlers.get('pointerup')?.({ id: 2, downTime: 500, button: 0, wasCanceled: true });
    handlers.get('pointerup')?.({ id: 2, downTime: 500, button: 0, wasCanceled: false });

    expect(action).not.toHaveBeenCalled();
    expect(feedback).not.toHaveBeenCalled();
  });
});
