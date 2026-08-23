import { describe, expect, it } from 'vitest';
import {
  WORKSPACE_MOTION,
  WorkspaceMotionController,
  applyWorkspaceMotionFollowerFrame,
  getWorkspaceMotionFrame,
  getWorkspaceMotionFollowerPosition,
} from './WorkspaceMotion';

interface MotionTarget {
  x: number;
  alpha: number;
}

function createController() {
  return new WorkspaceMotionController<MotionTarget>((target, frame) => {
    target.x = frame.x;
    target.alpha = frame.alpha;
  });
}

describe('workspace motion', () => {
  it('slides and fades between the left offset and the resting position', () => {
    expect(getWorkspaceMotionFrame(0)).toEqual({ x: WORKSPACE_MOTION.offsetX, alpha: 0 });
    expect(getWorkspaceMotionFrame(0.5)).toEqual({ x: WORKSPACE_MOTION.offsetX / 2, alpha: 0.5 });
    expect(getWorkspaceMotionFrame(1)).toEqual({ x: 0, alpha: 1 });
  });

  it('uses the confirmed enter and exit timing curves', () => {
    const controller = createController();
    const enter = controller.begin('enter');

    expect(enter).toMatchObject({
      to: 1,
      durationMs: 160,
      ease: 'Cubic.easeOut',
    });
    controller.complete(enter.token);

    const exit = controller.begin('exit');
    expect(exit).toMatchObject({
      to: 0,
      durationMs: 140,
      ease: 'Cubic.easeIn',
    });
  });

  it('moves fixed viewport masks by the same horizontal frame offset as the panel', () => {
    expect(getWorkspaceMotionFollowerPosition({ x: 72, y: 218 }, -24)).toEqual({ x: 48, y: 218 });
    expect(getWorkspaceMotionFollowerPosition({ x: 72, y: 218 }, 0)).toEqual({ x: 72, y: 218 });
  });

  it('invalidates a fixed viewport mask whenever its motion follower moves', () => {
    const positions: Array<{ x: number; y: number }> = [];
    let invalidations = 0;

    applyWorkspaceMotionFollowerFrame({
      base: { x: 72, y: 218 },
      setPosition: (x, y) => positions.push({ x, y }),
      invalidate: () => { invalidations += 1; },
    }, -12);

    expect(positions).toEqual([{ x: 60, y: 218 }]);
    expect(invalidations).toBe(1);
  });

  it('applies live progress to a replacement visual root without restarting the run', () => {
    const controller = createController();
    const first = { x: 0, alpha: 1 };
    const second = { x: 0, alpha: 1 };
    controller.attach(first);
    const run = controller.begin('enter');

    controller.update(run.token, 0.5);
    controller.detach(first);
    controller.attach(second);

    expect(first).toEqual(getWorkspaceMotionFrame(0.5));
    expect(second).toEqual(getWorkspaceMotionFrame(0.5));
    expect(controller.activeMode).toBe('enter');
  });

  it('completes an exit exactly once and rejects stale completion callbacks', () => {
    const controller = createController();
    const target = { x: 0, alpha: 1 };
    controller.attach(target);
    const exit = controller.begin('exit');

    expect(controller.complete(exit.token)).toBe('exited');
    expect(controller.complete(exit.token)).toBeNull();
    expect(target).toEqual(getWorkspaceMotionFrame(0));

    const stale = controller.begin('exit');
    const current = controller.begin('enter');
    expect(controller.complete(stale.token)).toBeNull();
    expect(controller.complete(current.token)).toBe('entered');
    expect(target).toEqual(getWorkspaceMotionFrame(1));
  });

  it('reverses a partial exit from its current frame without jumping back to hidden', () => {
    const controller = createController();
    const target = { x: 0, alpha: 1 };
    controller.attach(target);
    const exit = controller.begin('exit');
    controller.update(exit.token, 0.5);

    const enter = controller.begin('enter', { preserveOpenness: true });

    expect(enter.progress.value).toBe(0.5);
    expect(target).toEqual(getWorkspaceMotionFrame(0.5));
    expect(enter.durationMs).toBe(WORKSPACE_MOTION.enterDurationMs / 2);
  });

  it('invalidates a pending completion when motion is cancelled for scene shutdown', () => {
    const controller = createController();
    const first = { x: 0, alpha: 1 };
    const replacement = { x: 0, alpha: 0 };
    controller.attach(first);
    const run = controller.begin('exit');
    controller.update(run.token, 0.5);

    controller.cancel();
    controller.detach(first);
    controller.attach(replacement);

    expect(controller.complete(run.token)).toBeNull();
    expect(controller.activeMode).toBeNull();
    expect(first).toEqual(getWorkspaceMotionFrame(1));
    expect(replacement).toEqual(getWorkspaceMotionFrame(1));
  });

  it('keeps the last rendered frame frozen when a target is detached before cancellation', () => {
    const controller = createController();
    const target = { x: 0, alpha: 1 };
    controller.attach(target);
    const exit = controller.begin('exit');
    controller.update(exit.token, 0.5);

    controller.detach(target);
    controller.cancel();

    expect(target).toEqual(getWorkspaceMotionFrame(0.5));
    expect(controller.activeMode).toBeNull();
  });
});
