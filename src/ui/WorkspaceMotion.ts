export const WORKSPACE_MOTION = {
  offsetX: -24,
  enterDurationMs: 160,
  exitDurationMs: 140,
  enterEase: 'Cubic.easeOut',
  exitEase: 'Cubic.easeIn',
} as const;

export type WorkspaceMotionMode = 'enter' | 'exit';

export interface WorkspaceMotionFrame {
  readonly x: number;
  readonly alpha: number;
}

export interface WorkspaceMotionRun {
  readonly token: number;
  readonly mode: WorkspaceMotionMode;
  readonly progress: { value: number };
  readonly to: number;
  readonly durationMs: number;
  readonly ease: string;
}

export function getWorkspaceMotionFrame(openness: number): WorkspaceMotionFrame {
  const normalized = Math.max(0, Math.min(1, openness));
  return {
    x: normalized === 1 ? 0 : WORKSPACE_MOTION.offsetX * (1 - normalized),
    alpha: normalized,
  };
}

export function getWorkspaceMotionFollowerPosition(
  base: { readonly x: number; readonly y: number },
  frameOffsetX: number,
) {
  return { x: base.x + frameOffsetX, y: base.y } as const;
}

export interface WorkspaceMotionFollower {
  readonly base: { readonly x: number; readonly y: number };
  readonly setPosition: (x: number, y: number) => void;
  readonly invalidate: () => void;
}

export function applyWorkspaceMotionFollowerFrame(
  follower: WorkspaceMotionFollower,
  frameOffsetX: number,
): void {
  const position = getWorkspaceMotionFollowerPosition(follower.base, frameOffsetX);
  follower.setPosition(position.x, position.y);
  follower.invalidate();
}

export class WorkspaceMotionController<TTarget> {
  private target: TTarget | undefined;
  private openness = 1;
  private mode: WorkspaceMotionMode | null = null;
  private runToken = 0;

  constructor(private readonly applyFrame: (target: TTarget, frame: WorkspaceMotionFrame) => void) {}

  get activeMode(): WorkspaceMotionMode | null {
    return this.mode;
  }

  attach(target: TTarget): void {
    this.target = target;
    this.applyCurrentFrame();
  }

  detach(target?: TTarget): void {
    if (target !== undefined && this.target !== target) return;
    this.target = undefined;
  }

  begin(
    mode: WorkspaceMotionMode,
    options: { readonly preserveOpenness?: boolean } = {},
  ): WorkspaceMotionRun {
    this.runToken += 1;
    this.mode = mode;
    if (mode === 'enter' && options.preserveOpenness !== true) this.openness = 0;
    this.applyCurrentFrame();
    const to = mode === 'enter' ? 1 : 0;
    const fullDurationMs = mode === 'enter' ? WORKSPACE_MOTION.enterDurationMs : WORKSPACE_MOTION.exitDurationMs;
    return {
      token: this.runToken,
      mode,
      progress: { value: this.openness },
      to,
      durationMs: fullDurationMs * Math.abs(to - this.openness),
      ease: mode === 'enter' ? WORKSPACE_MOTION.enterEase : WORKSPACE_MOTION.exitEase,
    };
  }

  update(token: number, openness: number): boolean {
    if (token !== this.runToken || this.mode === null) return false;
    this.openness = Math.max(0, Math.min(1, openness));
    this.applyCurrentFrame();
    return true;
  }

  complete(token: number): 'entered' | 'exited' | null {
    if (token !== this.runToken || this.mode === null) return null;
    const completedMode = this.mode;
    this.openness = completedMode === 'enter' ? 1 : 0;
    this.mode = null;
    this.runToken += 1;
    this.applyCurrentFrame();
    return completedMode === 'enter' ? 'entered' : 'exited';
  }

  cancel(): void {
    this.runToken += 1;
    this.mode = null;
    this.openness = 1;
    this.applyCurrentFrame();
  }

  private applyCurrentFrame(): void {
    if (this.target !== undefined) this.applyFrame(this.target, getWorkspaceMotionFrame(this.openness));
  }
}
