import type { FacilitySelectorIconId } from '../game/domain/Facilities';
import { BOTTOM_DOCK_BUTTON_LAYOUT } from './OverlayUiPresentation';

export const FACILITY_SELECTOR_LAYOUT = {
  scale: 0.75,
  diameter: BOTTOM_DOCK_BUTTON_LAYOUT.diameter * 0.75,
  gap: BOTTOM_DOCK_BUTTON_LAYOUT.gap * 0.75,
  bottomGap: 10,
} as const;

interface FacilitySelectorInput {
  readonly id: string;
  readonly label: string;
  readonly selectorIcon: FacilitySelectorIconId;
}

interface BottomDockBounds {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly top: number;
}

export function createFacilitySelectorPresentation(
  facilities: readonly FacilitySelectorInput[],
  activeFacilityId: string | null,
  bottomDock: BottomDockBounds,
) {
  if (facilities.length < 2) return null;
  const { diameter, gap, bottomGap } = FACILITY_SELECTOR_LAYOUT;
  const groupWidth = facilities.length * diameter + (facilities.length - 1) * gap;
  const centerY = bottomDock.top - bottomGap - diameter / 2;
  const groupLeft = bottomDock.x + (bottomDock.width - groupWidth) / 2;

  return {
    buttons: facilities.map((facility, index) => ({
      id: facility.id,
      accessibleLabel: facility.label,
      renderedLabel: null,
      icon: facility.selectorIcon,
      active: facility.id === activeFacilityId,
      shape: 'circle' as const,
      diameter,
      centerX: groupLeft + diameter / 2 + index * (diameter + gap),
      centerY,
    })),
  } as const;
}
