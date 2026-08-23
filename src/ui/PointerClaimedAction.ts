export interface ClaimedActionPointer {
  readonly id: number;
  readonly downTime: number;
  readonly button: number;
  readonly wasCanceled: boolean;
}

export interface ClaimedActionTarget<TPointer extends ClaimedActionPointer> {
  on(event: 'pointerdown' | 'pointerup' | 'pointerout', listener: (pointer: TPointer) => void): unknown;
}

/** Runs an action only when its pointer press began on the same control. */
export function bindPointerClaimedAction<TPointer extends ClaimedActionPointer>(
  target: ClaimedActionTarget<TPointer>,
  action: (pointer: TPointer) => void,
  feedback?: (pointer: TPointer) => void,
): void {
  const claims = new Map<number, number>();
  target.on('pointerdown', (pointer) => {
    if (pointer.button === 0) claims.set(pointer.id, pointer.downTime);
  });
  target.on('pointerout', (pointer) => claims.delete(pointer.id));
  target.on('pointerup', (pointer) => {
    if (pointer.button !== 0) return;
    const claimedDownTime = claims.get(pointer.id);
    claims.delete(pointer.id);
    if (pointer.wasCanceled || claimedDownTime !== pointer.downTime) return;
    feedback?.(pointer);
    action(pointer);
  });
}
