export type CustomerSocialActivityKind = 'customers' | 'demand' | 'trust';
export type CustomerSocialActivityDirection = 'increase' | 'decrease';

export interface CustomerSocialActivitySnapshot {
  readonly customerCount: number;
  readonly demandRequestsPerDay: number;
  readonly trust: number;
}

export interface CustomerSocialActivityFeedbackPresentation {
  readonly kind: CustomerSocialActivityKind;
  readonly direction: CustomerSocialActivityDirection;
  readonly sign: '+' | '−';
  readonly x: number;
  readonly startY: number;
  readonly endY: number;
  readonly startAlpha: number;
  readonly endAlpha: number;
  readonly durationMs: number;
}

export const CUSTOMER_SOCIAL_ACTIVITY_ANIMATION = {
  entry: {
    startScale: 0.76,
    durationMs: 160,
    ease: 'Back.easeOut',
  },
  riseDistance: 20,
  durationMs: 900,
  swayDistance: 3,
  emitterGap: 6,
  slotOffsets: {
    customers: -60,
    demand: 0,
    trust: 60,
  },
} as const;

type CustomerSocialActivityInput = {
  readonly customerCount: number;
  readonly demandRequestsPerDay: number;
  readonly trust: number;
};

type CustomerSocialLauncherBounds = {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
};

export function createCustomerSocialActivitySnapshot(
  input: CustomerSocialActivityInput,
): CustomerSocialActivitySnapshot {
  return {
    customerCount: Math.floor(normalizeNonNegative(input.customerCount)),
    demandRequestsPerDay: roundToDisplayedTenth(input.demandRequestsPerDay),
    trust: roundToDisplayedTenth(input.trust),
  };
}

export function createCustomerSocialActivityFeedback(
  previous: CustomerSocialActivitySnapshot | null,
  current: CustomerSocialActivitySnapshot,
  launcher: CustomerSocialLauncherBounds,
): readonly CustomerSocialActivityFeedbackPresentation[] {
  if (previous === null) return [];
  const startY = launcher.y - launcher.height / 2 - CUSTOMER_SOCIAL_ACTIVITY_ANIMATION.emitterGap;
  const values = [
    { kind: 'customers', previous: previous.customerCount, current: current.customerCount },
    { kind: 'demand', previous: previous.demandRequestsPerDay, current: current.demandRequestsPerDay },
    { kind: 'trust', previous: previous.trust, current: current.trust },
  ] as const;

  return values.flatMap(({ kind, previous: previousValue, current: currentValue }) => {
    if (currentValue === previousValue) return [];
    const direction: CustomerSocialActivityDirection = currentValue > previousValue ? 'increase' : 'decrease';
    return [{
      kind,
      direction,
      sign: direction === 'increase' ? '+' : '−',
      x: launcher.x + CUSTOMER_SOCIAL_ACTIVITY_ANIMATION.slotOffsets[kind],
      startY,
      endY: startY - CUSTOMER_SOCIAL_ACTIVITY_ANIMATION.riseDistance,
      startAlpha: 1,
      endAlpha: 0,
      durationMs: CUSTOMER_SOCIAL_ACTIVITY_ANIMATION.durationMs,
    }];
  });
}

export function getCustomerSocialActivitySwayEndX(startX: number, randomUnit: number): number {
  const direction = randomUnit < 0.5 ? -1 : 1;
  return startX + direction * CUSTOMER_SOCIAL_ACTIVITY_ANIMATION.swayDistance;
}

function roundToDisplayedTenth(value: number): number {
  return Math.round(normalizeNonNegative(value) * 10) / 10;
}

function normalizeNonNegative(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0;
}
