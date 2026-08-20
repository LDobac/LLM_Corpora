export const TIME_STOP_BUTTON_ICON = '❚❚';
export const TIME_CONTROL_WIDTH_SCALE = 0.7;
export const TIME_CONTROL_HEIGHT_SCALE = 0.7;
export const TIME_STOP_BUTTON_WIDTH = 42 * TIME_CONTROL_WIDTH_SCALE;
export const TIME_SPEED_BUTTON_WIDTH = 44 * TIME_CONTROL_WIDTH_SCALE;
export const TIME_STOP_BUTTON_HEIGHT = 34 * TIME_CONTROL_HEIGHT_SCALE;
export const TIME_SPEED_BUTTON_HEIGHT = 34 * TIME_CONTROL_HEIGHT_SCALE;
export const TIME_CONTROL_GAP = 4;
export const TIME_CONTROL_SURFACE_PADDING = 12;
export const TIME_CONTROL_TOP_MARGIN = 12;

export interface TimeControlPosition {
  readonly x: number;
  readonly y: number;
}

export interface TimeControlLayout {
  readonly stopButton: TimeControlPosition;
  readonly speedButtons: readonly [TimeControlPosition, TimeControlPosition, TimeControlPosition];
  readonly surface: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
    readonly left: number;
    readonly right: number;
    readonly top: number;
    readonly bottom: number;
  };
}

export function createTimeControlLayout(input: {
  readonly statusBarBottom: number;
  readonly leftRail: { readonly x: number; readonly y: number; readonly width: number };
}): TimeControlLayout {
  const surfaceLeft = input.leftRail.x;
  const surfaceTop = input.statusBarBottom + TIME_CONTROL_TOP_MARGIN;
  const surfaceWidth = input.leftRail.width;
  const surfaceHeight = TIME_STOP_BUTTON_HEIGHT
    + TIME_SPEED_BUTTON_HEIGHT * 3
    + TIME_CONTROL_GAP * 3
    + TIME_CONTROL_SURFACE_PADDING * 2;
  const buttonX = surfaceLeft + surfaceWidth / 2;
  const stopButtonY = surfaceTop + TIME_CONTROL_SURFACE_PADDING + TIME_STOP_BUTTON_HEIGHT / 2;
  const firstSpeedY = stopButtonY + TIME_STOP_BUTTON_HEIGHT / 2 + TIME_CONTROL_GAP + TIME_SPEED_BUTTON_HEIGHT / 2;
  const secondSpeedY = firstSpeedY + TIME_SPEED_BUTTON_HEIGHT + TIME_CONTROL_GAP;
  const thirdSpeedY = secondSpeedY + TIME_SPEED_BUTTON_HEIGHT + TIME_CONTROL_GAP;

  return {
    stopButton: { x: buttonX, y: stopButtonY },
    speedButtons: [
      { x: buttonX, y: firstSpeedY },
      { x: buttonX, y: secondSpeedY },
      { x: buttonX, y: thirdSpeedY },
    ],
    surface: {
      x: surfaceLeft + surfaceWidth / 2,
      y: surfaceTop + surfaceHeight / 2,
      width: surfaceWidth,
      height: surfaceHeight,
      left: surfaceLeft,
      right: surfaceLeft + surfaceWidth,
      top: surfaceTop,
      bottom: surfaceTop + surfaceHeight,
    },
  };
}

export function shouldHandleTimeToggleShortcut(event: Pick<KeyboardEvent, 'repeat'>): boolean {
  return !event.repeat;
}
