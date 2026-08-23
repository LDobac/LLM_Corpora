import { describe, expect, it } from 'vitest';
import {
  createDeveloperCheatButtonLayout,
  DEVELOPER_CHEAT_CASH_PRESETS,
  DEVELOPER_CHEAT_BUTTON_MARGIN,
  DEVELOPER_CHEAT_TIME_SPEEDS,
  DEVELOPER_FULL_RESET_COPY,
  getNextDeveloperFullResetState,
} from './DeveloperCheatPresentation';

describe('developer cheat button', () => {
  it('anchors the button to the bottom-left corner', () => {
    const layout = createDeveloperCheatButtonLayout(1280, 720);

    expect(layout.x - layout.width / 2).toBe(DEVELOPER_CHEAT_BUTTON_MARGIN);
    expect(layout.y + layout.height / 2).toBe(720 - DEVELOPER_CHEAT_BUTTON_MARGIN);
  });

  it('offers the requested fast-forward speeds in ascending order', () => {
    expect(DEVELOPER_CHEAT_TIME_SPEEDS).toEqual([10, 20, 30]);
  });

  it('defines cash cheats as named presentation presets', () => {
    expect(DEVELOPER_CHEAT_CASH_PRESETS).toEqual([
      { label: '+1,000 C', amount: 1_000, x: 101, width: 124 },
      { label: '+10,000 C', amount: 10_000, x: 247, width: 144 },
    ]);
  });

  it('requires a separate confirmation before the destructive full reset starts', () => {
    expect(getNextDeveloperFullResetState('idle', 'request')).toBe('confirming');
    expect(getNextDeveloperFullResetState('confirming', 'cancel')).toBe('idle');
    expect(getNextDeveloperFullResetState('confirming', 'confirm')).toBe('resetting');
    expect(DEVELOPER_FULL_RESET_COPY.warning).toContain('저장 슬롯 3개');
    expect(DEVELOPER_FULL_RESET_COPY.warning).toContain('튜토리얼 완료 기록');
  });

  it('allows a failed full reset to be retried without skipping confirmation', () => {
    expect(getNextDeveloperFullResetState('resetting', 'fail')).toBe('failed');
    expect(getNextDeveloperFullResetState('failed', 'request')).toBe('confirming');
    expect(getNextDeveloperFullResetState('resetting', 'succeed')).toBe('idle');
  });
});
