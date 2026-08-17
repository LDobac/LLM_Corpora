export const TIME_STOP_BUTTON_ICON = '■';

export function shouldHandleTimeToggleShortcut(event: Pick<KeyboardEvent, 'repeat'>): boolean {
  return !event.repeat;
}
