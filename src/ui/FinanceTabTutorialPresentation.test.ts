import { describe, expect, it } from 'vitest';
import { createFinanceTabTutorialsState, startFinanceTabTutorial } from '../game/domain/FinanceTabTutorial';
import {
  createFinanceTabTutorialPresentation,
  getFinanceTabTutorialCommandForTabEntry,
  getFinanceTabTutorialPanelLayout,
} from './FinanceTabTutorialPresentation';

describe('finance tab tutorial presentation', () => {
  it('formats the availability instruction from catalog-owned loan product labels', () => {
    const availability = startFinanceTabTutorial(createFinanceTabTutorialsState(), 'loans');

    expect(createFinanceTabTutorialPresentation('loans', availability, [
      '소형 금융사',
      '중형 금융사',
      '대형 금융사',
    ])?.instruction).toBe('소형 금융사·중형 금융사·대형 금융사의 대출 상품은 게임 시작부터 모두 열려 있습니다. 상품별로 한 건씩, 최대 세 건을 동시에 보유할 수 있으며 전액 상환한 상품은 다시 이용할 수 있습니다.');
  });

  it('focuses the loan products for all loan explanations', () => {
    const availability = startFinanceTabTutorial(createFinanceTabTutorialsState(), 'loans');
    expect(createFinanceTabTutorialPresentation('loans', availability, [
      '지역 신용조합',
      '시중은행',
      '기업전문금융사',
    ])).toMatchObject({
      tutorial: 'loans',
      step: 'availability',
      targetKey: 'loans:products',
      action: 'next',
    });
  });

  it('starts only the pending tutorial belonging to the entered tab', () => {
    const pending = createFinanceTabTutorialsState();

    expect(getFinanceTabTutorialCommandForTabEntry('overview', pending)).toBeNull();
    expect(getFinanceTabTutorialCommandForTabEntry('campaign', pending)).toBeNull();
    expect(getFinanceTabTutorialCommandForTabEntry('loans', pending)).toEqual({
      type: 'finance-tab-tutorial/start',
      tutorial: 'loans',
    });
  });

  it('does not render a pending, completed, or different-tab tutorial', () => {
    const pending = createFinanceTabTutorialsState();
    const loans = startFinanceTabTutorial(pending, 'loans');

    expect(createFinanceTabTutorialPresentation('loans', pending)).toBeNull();
    expect(createFinanceTabTutorialPresentation('overview', loans)).toBeNull();
    expect(createFinanceTabTutorialPresentation('campaign', loans)).toBeNull();
  });

  it('places the tutorial panel beside the highlighted loan products when horizontal room is available', () => {
    const target = { x: 90, y: 234, width: 604, height: 374 };
    const layout = getFinanceTabTutorialPanelLayout({
      viewport: { width: 1280, height: 720 },
      target,
      instructionHeight: 48,
    });

    expect(layout.panel.left).toBeGreaterThanOrEqual(target.x + target.width + 20);
    expect(layout.panel.right).toBeLessThanOrEqual(1260);
    expect(layout.panel.top).toBeGreaterThanOrEqual(20);
    expect(layout.panel.bottom).toBeLessThanOrEqual(700);
  });

  it.each([16, 32, 48])('reserves a gap between a %ipx instruction and the action row', (instructionHeight) => {
    const layout = getFinanceTabTutorialPanelLayout({
      viewport: { width: 1280, height: 720 },
      target: { x: 90, y: 234, width: 604, height: 374 },
      instructionHeight,
    });

    expect(layout.actions.top - (layout.instruction.top + instructionHeight)).toBeGreaterThanOrEqual(12);
    expect(layout.panel.bottom - layout.actions.bottom).toBeGreaterThanOrEqual(13);
  });
});
