import { describe, expect, it } from 'vitest';
import type { FacilitySelectorIconId } from '../game/domain/Facilities';
import { getOverlayChromeLayout } from './OverlayUiPresentation';
import {
  FACILITY_SELECTOR_LAYOUT,
  createFacilitySelectorPresentation,
} from './FacilitySelectorPresentation';

const facilities = [
  { id: 'home', label: '가정 사무실', selectorIcon: 'home-office' as const },
  { id: 'starter', label: '스타터 사무실', selectorIcon: 'city-office' as const },
  { id: 'ocean', label: '해양 연구 시설', selectorIcon: 'ocean-research' as const },
];

describe('facility selector presentation', () => {
  const chrome = getOverlayChromeLayout(1_280, 720);

  it('stays hidden until the player owns at least two facilities', () => {
    expect(createFacilitySelectorPresentation(facilities.slice(0, 1), 'home', chrome.bottomDock)).toBeNull();
    expect(createFacilitySelectorPresentation(facilities.slice(0, 2), 'home', chrome.bottomDock)).not.toBeNull();
  });

  it('centers 75%-scale circular buttons on the former facility dock button row', () => {
    const presentation = createFacilitySelectorPresentation(facilities, 'starter', chrome.bottomDock)!;
    const first = presentation.buttons[0]!;
    const last = presentation.buttons.at(-1)!;

    expect(first.diameter).toBe(50 * 0.75);
    expect(FACILITY_SELECTOR_LAYOUT.gap).toBe(14 * 0.75);
    expect((first.centerX + last.centerX) / 2).toBe(640);
    expect(first.centerY).toBe(chrome.bottomDock.y + chrome.bottomDock.height / 2);
    expect(presentation.buttons.every((button) => button.shape === 'circle')).toBe(true);
  });

  it('projects each data-defined icon without rendering a text label', () => {
    const presentation = createFacilitySelectorPresentation(facilities, 'starter', chrome.bottomDock)!;

    expect(presentation.buttons.map((button) => ({
      id: button.id,
      icon: button.icon,
      active: button.active,
      renderedLabel: button.renderedLabel,
    }))).toEqual([
      { id: 'home', icon: 'home-office', active: false, renderedLabel: null },
      { id: 'starter', icon: 'city-office', active: true, renderedLabel: null },
      { id: 'ocean', icon: 'ocean-research', active: false, renderedLabel: null },
    ] satisfies readonly {
      readonly id: string;
      readonly icon: FacilitySelectorIconId;
      readonly active: boolean;
      readonly renderedLabel: null;
    }[]);
  });
});
