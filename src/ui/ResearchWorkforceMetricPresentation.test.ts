import { describe, expect, it } from 'vitest';
import {
  createResearchWorkforceMetricPresentation,
  createResearchWorkforceMetricState,
  getResearchWorkforceMetricPointerTargets,
  getResearchWorkforceMetricWorkspace,
  updateResearchWorkforceMetricState,
} from './ResearchWorkforceMetricPresentation';

describe('combined research and workforce status metric', () => {
  it('keeps research power in the former researcher slot and routes its base click to research', () => {
    const presentation = createResearchWorkforceMetricPresentation({
      totalResearchPower: 1_250,
      researcherCount: 3,
      hiringCapacity: 8,
      interaction: createResearchWorkforceMetricState(),
    });

    expect(presentation.slot).toBe('researcher');
    expect(presentation.base).toEqual({
      id: 'research-power',
      label: '연구력',
      value: '1,250',
      icon: 'research-power',
      workspace: 'research',
      accessibleLabel: '연구력 1,250, 연구 트리 열기',
    });
    expect(getResearchWorkforceMetricWorkspace('base')).toBe('research');
  });

  it('reveals a clickable researcher popover while the base is hovered', () => {
    const interaction = updateResearchWorkforceMetricState(
      createResearchWorkforceMetricState(),
      { type: 'hover-enter', target: 'base' },
    );
    const presentation = createResearchWorkforceMetricPresentation({
      totalResearchPower: 7,
      researcherCount: 3,
      hiringCapacity: 8,
      interaction,
    });

    expect(presentation.researcherPopover).toEqual({
      visible: true,
      id: 'researcher',
      label: '연구원',
      value: '3 / 8',
      icon: 'researcher',
      workspace: 'staff',
      accessibleLabel: '연구원 3 / 8, 연구원 관리 열기',
    });
    expect(getResearchWorkforceMetricWorkspace('researcher-popover')).toBe('staff');
  });

  it('tracks both hover surfaces so moving into the popover can keep it visible', () => {
    let interaction = createResearchWorkforceMetricState();
    interaction = updateResearchWorkforceMetricState(interaction, { type: 'hover-enter', target: 'base' });
    interaction = updateResearchWorkforceMetricState(interaction, { type: 'hover-enter', target: 'researcher-popover' });
    interaction = updateResearchWorkforceMetricState(interaction, { type: 'hover-leave', target: 'base' });

    expect(createResearchWorkforceMetricPresentation({
      totalResearchPower: 7,
      researcherCount: 3,
      hiringCapacity: 8,
      interaction,
    }).researcherPopover.visible).toBe(true);

    interaction = updateResearchWorkforceMetricState(interaction, { type: 'hover-leave', target: 'researcher-popover' });
    expect(createResearchWorkforceMetricPresentation({
      totalResearchPower: 7,
      researcherCount: 3,
      hiringCapacity: 8,
      interaction,
    }).researcherPopover.visible).toBe(false);
  });

  it('supports a focus or touch disclosure toggle without changing base-click routing', () => {
    let interaction = updateResearchWorkforceMetricState(
      createResearchWorkforceMetricState(),
      { type: 'toggle-researcher-popover' },
    );
    expect(interaction.researcherPopoverExpanded).toBe(true);
    expect(createResearchWorkforceMetricPresentation({
      totalResearchPower: 7,
      researcherCount: 0,
      hiringCapacity: 0,
      interaction,
    }).researcherPopover.visible).toBe(true);
    expect(getResearchWorkforceMetricWorkspace('base')).toBe('research');

    interaction = updateResearchWorkforceMetricState(interaction, { type: 'toggle-researcher-popover' });
    expect(interaction.researcherPopoverExpanded).toBe(false);
  });

  it('dismisses an expanded popover and ignores stale hover-leave events', () => {
    let interaction = updateResearchWorkforceMetricState(
      createResearchWorkforceMetricState(),
      { type: 'hover-enter', target: 'base' },
    );
    interaction = updateResearchWorkforceMetricState(interaction, { type: 'hover-leave', target: 'researcher-popover' });
    expect(interaction.baseHovered).toBe(true);

    interaction = updateResearchWorkforceMetricState(interaction, { type: 'toggle-researcher-popover' });
    interaction = updateResearchWorkforceMetricState(interaction, { type: 'dismiss-researcher-popover' });
    expect(interaction.researcherPopoverExpanded).toBe(false);
  });

  it('keeps the researcher popover hovered while the pointer crosses the visual gap', () => {
    const bounds = {
      base: { x: 904, y: 10, width: 132, height: 60 },
      popover: { x: 896, y: 76, width: 158, height: 62 },
    };

    expect(getResearchWorkforceMetricPointerTargets({ x: 970, y: 73 }, bounds, true)).toEqual({
      baseHovered: false,
      researcherPopoverHovered: true,
    });
    expect(getResearchWorkforceMetricPointerTargets({ x: 970, y: 104 }, bounds, true)).toEqual({
      baseHovered: false,
      researcherPopoverHovered: true,
    });
    expect(getResearchWorkforceMetricPointerTargets({ x: 970, y: 145 }, bounds, true)).toEqual({
      baseHovered: false,
      researcherPopoverHovered: false,
    });
    expect(getResearchWorkforceMetricPointerTargets({ x: 970, y: 73 }, bounds, false)).toEqual({
      baseHovered: false,
      researcherPopoverHovered: false,
    });
  });
});
