import type { PrimaryMenuId, UiIconId } from './OverlayUiPresentation';

export type ResearchWorkforceMetricTarget = 'base' | 'researcher-popover';
export type ResearchWorkforceMetricWorkspace = Extract<PrimaryMenuId, 'research' | 'staff'>;

export interface ResearchWorkforceMetricState {
  readonly baseHovered: boolean;
  readonly researcherPopoverHovered: boolean;
  /** Explicit disclosure state for keyboard focus and touch input. */
  readonly researcherPopoverExpanded: boolean;
}

export type ResearchWorkforceMetricEvent =
  | { readonly type: 'hover-enter' | 'hover-leave'; readonly target: ResearchWorkforceMetricTarget }
  | { readonly type: 'toggle-researcher-popover' | 'dismiss-researcher-popover' };

export interface ResearchWorkforceMetricInput {
  readonly totalResearchPower: number;
  readonly researcherCount: number;
  readonly hiringCapacity: number;
  readonly interaction: ResearchWorkforceMetricState;
}

interface ResearchWorkforceMetricActionPresentation {
  readonly id: 'research-power' | 'researcher';
  readonly label: string;
  readonly value: string;
  readonly icon: Extract<UiIconId, 'research-power' | 'researcher'>;
  readonly workspace: ResearchWorkforceMetricWorkspace;
  readonly accessibleLabel: string;
}

export interface ResearchWorkforceMetricPresentation {
  /** The combined control replaces the old standalone researcher metric. */
  readonly slot: 'researcher';
  readonly base: ResearchWorkforceMetricActionPresentation;
  readonly researcherPopover: ResearchWorkforceMetricActionPresentation & { readonly visible: boolean };
}

export function createResearchWorkforceMetricState(): ResearchWorkforceMetricState {
  return {
    baseHovered: false,
    researcherPopoverHovered: false,
    researcherPopoverExpanded: false,
  };
}

export function updateResearchWorkforceMetricState(
  state: ResearchWorkforceMetricState,
  event: ResearchWorkforceMetricEvent,
): ResearchWorkforceMetricState {
  switch (event.type) {
    case 'hover-enter':
    case 'hover-leave': {
      const hovered = event.type === 'hover-enter';
      return event.target === 'base'
        ? { ...state, baseHovered: hovered }
        : { ...state, researcherPopoverHovered: hovered };
    }
    case 'toggle-researcher-popover':
      return { ...state, researcherPopoverExpanded: !state.researcherPopoverExpanded };
    case 'dismiss-researcher-popover':
      return createResearchWorkforceMetricState();
  }
}

export function getResearchWorkforceMetricWorkspace(
  target: ResearchWorkforceMetricTarget,
): ResearchWorkforceMetricWorkspace {
  return target === 'base' ? 'research' : 'staff';
}

export function createResearchWorkforceMetricPresentation(
  input: ResearchWorkforceMetricInput,
): ResearchWorkforceMetricPresentation {
  const researchPower = input.totalResearchPower.toLocaleString();
  const researcherCapacity = `${input.researcherCount.toLocaleString()} / ${input.hiringCapacity.toLocaleString()}`;
  const popoverVisible = input.interaction.baseHovered
    || input.interaction.researcherPopoverHovered
    || input.interaction.researcherPopoverExpanded;

  return {
    slot: 'researcher',
    base: {
      id: 'research-power',
      label: '연구력',
      value: researchPower,
      icon: 'research-power',
      workspace: getResearchWorkforceMetricWorkspace('base'),
      accessibleLabel: `연구력 ${researchPower}, 연구 트리 열기`,
    },
    researcherPopover: {
      visible: popoverVisible,
      id: 'researcher',
      label: '연구원',
      value: researcherCapacity,
      icon: 'researcher',
      workspace: getResearchWorkforceMetricWorkspace('researcher-popover'),
      accessibleLabel: `연구원 ${researcherCapacity}, 연구원 관리 열기`,
    },
  };
}
