export interface StoppableInputEvent {
  stopPropagation(): void;
}

export function stopPanelInputPropagation(event: StoppableInputEvent): void {
  event.stopPropagation();
}
