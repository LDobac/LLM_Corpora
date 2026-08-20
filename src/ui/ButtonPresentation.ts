import { UI_THEME } from './UiTheme';

export type ButtonTone = 'normal' | 'accent' | 'danger';
export type ButtonAppearance = 'light' | 'dark';

export interface PointLike {
  readonly x: number;
  readonly y: number;
}

export interface RectangleLike {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

export function getButtonSurfaceAlpha(surfaceVisible: boolean, enabled: boolean, hovered: boolean) {
  if (!surfaceVisible) return { fill: 0, border: 0 } as const;
  return {
    fill: enabled ? hovered ? 1 : 0.96 : 0.5,
    border: 0.8,
  } as const;
}

export function getButtonPresentation(tone: ButtonTone, appearance: ButtonAppearance, hovered: boolean) {
  if (tone === 'danger') return {
    fill: hovered ? 0x9f4650 : UI_THEME.color.danger,
    border: 0x9f4650,
    label: '#FFFFFF',
  } as const;
  if (tone === 'accent') return {
    fill: hovered ? UI_THEME.color.primary700 : UI_THEME.color.primary600,
    border: UI_THEME.color.primary700,
    label: '#FFFFFF',
  } as const;
  if (appearance === 'light') return {
    fill: hovered ? UI_THEME.color.surface200 : UI_THEME.color.surface100,
    border: hovered ? UI_THEME.color.primary600 : UI_THEME.color.line,
    label: hovered ? UI_THEME.text.strong : UI_THEME.text.body,
  } as const;
  return {
    fill: hovered ? UI_THEME.color.chromeBorder : UI_THEME.color.chrome800,
    border: UI_THEME.color.chromeBorder,
    label: UI_THEME.text.onDark,
  } as const;
}

/** Retains hover feedback when an event-driven UI projection is rebuilt under a stationary pointer. */
export function isPointInsideRectangle(point: PointLike, rectangle: RectangleLike): boolean {
  return point.x >= rectangle.left
    && point.x <= rectangle.right
    && point.y >= rectangle.top
    && point.y <= rectangle.bottom;
}
