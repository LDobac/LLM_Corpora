export interface ServerRackDragCandidate {
  readonly startU: number;
  readonly valid: boolean;
}

export interface ServerRackDragTarget<TPointer> {
  on(
    event: 'dragstart' | 'drag' | 'dragend',
    listener: (pointer: TPointer) => void,
  ): unknown;
}

/** Owns the drag lifetime so a rack drop can execute at most once per accepted drag. */
export function bindServerRackDragInput<TPointer>(
  target: ServerRackDragTarget<TPointer>,
  input: {
    readonly onStart: (pointer: TPointer) => void;
    readonly onDrag: (pointer: TPointer) => ServerRackDragCandidate | null;
    readonly onFinishVisuals: () => void;
    readonly onDrop: (startU: number) => void;
    readonly onComplete: () => void;
  },
): void {
  let active = false;
  let dropCandidate: ServerRackDragCandidate | null = null;

  target.on('dragstart', (pointer) => {
    active = true;
    dropCandidate = null;
    input.onStart(pointer);
  });
  target.on('drag', (pointer) => {
    if (!active) return;
    dropCandidate = input.onDrag(pointer);
  });
  target.on('dragend', () => {
    if (!active) return;
    active = false;
    const acceptedCandidate = dropCandidate?.valid === true ? dropCandidate : null;
    dropCandidate = null;
    input.onFinishVisuals();
    if (acceptedCandidate !== null) input.onDrop(acceptedCandidate.startU);
    input.onComplete();
  });
}
