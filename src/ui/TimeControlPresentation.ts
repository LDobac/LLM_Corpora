export const TIME_STOP_BUTTON_ICON = '❚❚';
export const TIME_CONTROL_WIDTH_SCALE = 0.7;
export const TIME_CONTROL_HEIGHT_SCALE = 0.7;
export const TIME_STOP_BUTTON_WIDTH = 42 * TIME_CONTROL_WIDTH_SCALE;
export const TIME_SPEED_BUTTON_WIDTH = 44 * TIME_CONTROL_WIDTH_SCALE;
export const TIME_STOP_BUTTON_HEIGHT = 34 * TIME_CONTROL_HEIGHT_SCALE;
export const TIME_SPEED_BUTTON_HEIGHT = 34 * TIME_CONTROL_HEIGHT_SCALE;
export const TIME_CONTROL_GAP = 4;
export const TIME_CONTROL_RIGHT_MARGIN = 20;
export const TIME_CONTROL_Y = 92;
export const TIME_CONTROL_SURFACE_PADDING = 4;

export interface TimeControlLayout {
  readonly stopButtonX: number;
  readonly speedButtonXs: readonly [number, number, number];
  readonly surface: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
    readonly left: number;
    readonly right: number;
  };
}

export function createTimeControlLayout(canvasWidth: number): TimeControlLayout {
  const thirdSpeedX = canvasWidth - TIME_CONTROL_RIGHT_MARGIN - TIME_SPEED_BUTTON_WIDTH / 2;
  const secondSpeedX = thirdSpeedX - TIME_SPEED_BUTTON_WIDTH - TIME_CONTROL_GAP;
  const firstSpeedX = secondSpeedX - TIME_SPEED_BUTTON_WIDTH - TIME_CONTROL_GAP;
  const stopButtonX = firstSpeedX
    - TIME_SPEED_BUTTON_WIDTH / 2
    - TIME_CONTROL_GAP
    - TIME_STOP_BUTTON_WIDTH / 2;
  const surfaceLeft = stopButtonX - TIME_STOP_BUTTON_WIDTH / 2 - TIME_CONTROL_SURFACE_PADDING;
  const surfaceRight = thirdSpeedX + TIME_SPEED_BUTTON_WIDTH / 2 + TIME_CONTROL_SURFACE_PADDING;
  const surfaceWidth = surfaceRight - surfaceLeft;

  return {
    stopButtonX,
    speedButtonXs: [firstSpeedX, secondSpeedX, thirdSpeedX],
    surface: {
      x: surfaceLeft + surfaceWidth / 2,
      y: TIME_CONTROL_Y,
      width: surfaceWidth,
      height: TIME_SPEED_BUTTON_HEIGHT + TIME_CONTROL_SURFACE_PADDING * 2,
      left: surfaceLeft,
      right: surfaceRight,
    },
  };
}

export function shouldHandleTimeToggleShortcut(event: Pick<KeyboardEvent, 'repeat'>): boolean {
  return !event.repeat;
}
