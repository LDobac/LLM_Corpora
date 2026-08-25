import { GAME_TEXT } from '../game/content/GameText';
import type { CommandResult } from '../game/domain/GameController';

export const ACTION_ALERT_TIMING = { holdMs: 1_000, fadeMs: 240 } as const;
export const ACTION_ALERT_SIZE = { width: 340, height: 48 } as const;
export const ACTION_ALERT_SCREEN_MARGIN = 12;
export const ACTION_ALERT_EDGE_GAP = 10;

export interface ActionAlertPresentation {
  readonly title: string;
  readonly message: string;
  readonly holdMs: number;
  readonly fadeMs: number;
}

export interface ActionAlertLayout {
  readonly centerX: number;
  readonly centerY: number;
  readonly width: number;
  readonly height: number;
}

export function createInsufficientCashAlertPresentation(): ActionAlertPresentation {
  return {
    title: GAME_TEXT.workspace.insufficientCashAlert.title,
    message: GAME_TEXT.workspace.insufficientCashAlert.message,
    ...ACTION_ALERT_TIMING,
  };
}

export function resolveCommandResultActionAlert(result: CommandResult): ActionAlertPresentation | null {
  return !result.accepted && result.reason === 'insufficient-cash'
    ? createInsufficientCashAlertPresentation()
    : null;
}

export function getActionAlertLayout(
  anchorX: number,
  boundaryY: number,
  screenWidth: number,
  placement: 'above' | 'below',
): ActionAlertLayout {
  const minimumCenterX = ACTION_ALERT_SCREEN_MARGIN + ACTION_ALERT_SIZE.width / 2;
  const maximumCenterX = screenWidth - ACTION_ALERT_SCREEN_MARGIN - ACTION_ALERT_SIZE.width / 2;
  const verticalOffset = ACTION_ALERT_EDGE_GAP + ACTION_ALERT_SIZE.height / 2;
  return {
    centerX: Math.max(minimumCenterX, Math.min(maximumCenterX, anchorX)),
    centerY: placement === 'above' ? boundaryY - verticalOffset : boundaryY + verticalOffset,
    ...ACTION_ALERT_SIZE,
  };
}
