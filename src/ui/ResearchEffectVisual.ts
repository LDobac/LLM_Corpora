import type { ResearchRewardPresentationKind } from '../game/runtime/ResearchRewardPresentation';
import { UI_THEME } from './UiTheme';

export interface ResearchEffectPalette {
  readonly fill: number;
  readonly symbol: number;
  readonly text: string;
}

export interface ResearchEffectSymbolGraphics {
  lineStyle(lineWidth: number, color: number, alpha?: number): unknown;
  strokeCircle(x: number, y: number, radius: number): unknown;
  lineBetween(x1: number, y1: number, x2: number, y2: number): unknown;
  strokeRoundedRect(x: number, y: number, width: number, height: number, radius: number): unknown;
}

export function getResearchEffectPalette(kind: ResearchRewardPresentationKind): ResearchEffectPalette {
  switch (kind) {
    case 'unlock':
      return { fill: UI_THEME.color.accentCyan, symbol: UI_THEME.color.primary700, text: UI_THEME.text.strong };
    case 'enhancement':
      return { fill: UI_THEME.color.warning, symbol: 0xffffff, text: '#FFFFFF' };
    case 'research-power':
      return { fill: UI_THEME.color.primary600, symbol: 0xffffff, text: '#FFFFFF' };
    case 'server-capacity':
      return { fill: UI_THEME.color.cashPositive, symbol: 0xffffff, text: '#FFFFFF' };
  }
}

export function drawResearchEffectSymbol(
  graphics: ResearchEffectSymbolGraphics,
  kind: ResearchRewardPresentationKind,
  x: number,
  y: number,
  color: number,
): void {
  graphics.lineStyle(1.25, color, 1);
  switch (kind) {
    case 'unlock':
      graphics.strokeCircle(x - 2, y, 2.4);
      graphics.lineBetween(x + 0.5, y, x + 4, y);
      graphics.lineBetween(x + 2.2, y, x + 2.2, y + 2);
      return;
    case 'enhancement':
      graphics.lineBetween(x - 3, y + 2.5, x, y - 0.5);
      graphics.lineBetween(x, y - 0.5, x + 3, y + 2.5);
      graphics.lineBetween(x - 3, y - 1, x, y - 4);
      graphics.lineBetween(x, y - 4, x + 3, y - 1);
      return;
    case 'research-power':
      graphics.strokeCircle(x, y, 3.5);
      graphics.lineBetween(x - 2, y, x + 2, y);
      graphics.lineBetween(x, y - 2, x, y + 2);
      return;
    case 'server-capacity':
      graphics.strokeRoundedRect(x - 4, y - 3.5, 8, 3, 1);
      graphics.strokeRoundedRect(x - 4, y + 0.5, 8, 3, 1);
  }
}
