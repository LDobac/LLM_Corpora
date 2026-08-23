import { DEVELOPER_RUNNING_GAME_SPEEDS } from '../game/domain/GameTime';

export const DEVELOPER_CHEAT_BUTTON_WIDTH = 64;
export const DEVELOPER_CHEAT_BUTTON_HEIGHT = 24;
export const DEVELOPER_CHEAT_BUTTON_MARGIN = 20;
export const DEVELOPER_CHEAT_TIME_SPEEDS = DEVELOPER_RUNNING_GAME_SPEEDS;
export const DEVELOPER_CHEAT_CASH_PRESETS = [
  { label: '+1,000 C', amount: 1_000, x: 101, width: 124 },
  { label: '+10,000 C', amount: 10_000, x: 247, width: 144 },
] as const;

export type DeveloperFullResetState = 'idle' | 'confirming' | 'resetting' | 'failed';
export type DeveloperFullResetEvent = 'request' | 'confirm' | 'cancel' | 'succeed' | 'fail';

export const DEVELOPER_FULL_RESET_COPY = {
  action: '완전 초기화',
  retry: '초기화 다시 시도',
  confirmationTitle: '모든 진행 데이터를 초기화할까요?',
  warning: '저장 슬롯 3개와 튜토리얼 완료 기록을 모두 삭제합니다. 삭제한 데이터는 복구할 수 없습니다.',
  confirm: '모두 삭제하고 초기화',
  cancel: '취소',
  resetting: '초기화 중…',
  failed: '초기화에 실패했습니다. 다시 시도해 주세요.',
} as const;

export interface DeveloperCheatButtonLayout {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export function createDeveloperCheatButtonLayout(
  _canvasWidth: number,
  canvasHeight: number,
): DeveloperCheatButtonLayout {
  return {
    x: DEVELOPER_CHEAT_BUTTON_MARGIN + DEVELOPER_CHEAT_BUTTON_WIDTH / 2,
    y: canvasHeight - DEVELOPER_CHEAT_BUTTON_MARGIN - DEVELOPER_CHEAT_BUTTON_HEIGHT / 2,
    width: DEVELOPER_CHEAT_BUTTON_WIDTH,
    height: DEVELOPER_CHEAT_BUTTON_HEIGHT,
  };
}

export function getNextDeveloperFullResetState(
  state: DeveloperFullResetState,
  event: DeveloperFullResetEvent,
): DeveloperFullResetState {
  if (state === 'idle' && event === 'request') return 'confirming';
  if (state === 'confirming' && event === 'confirm') return 'resetting';
  if (state === 'confirming' && event === 'cancel') return 'idle';
  if (state === 'resetting' && event === 'succeed') return 'idle';
  if (state === 'resetting' && event === 'fail') return 'failed';
  if (state === 'failed' && event === 'request') return 'confirming';
  if (state === 'failed' && event === 'cancel') return 'idle';
  return state;
}
