export interface EllipseShadowContract {
  readonly centerPixels1x: readonly [number, number];
  readonly radiusPixels1x: readonly [number, number];
  readonly softRadiusPixels1x: number;
  readonly alpha: number;
  readonly color: number;
  readonly ringCount: number;
}

export interface EllipseShadowRing {
  readonly centerX: number;
  readonly centerY: number;
  readonly radiusX: number;
  readonly radiusY: number;
  readonly alpha: number;
  readonly color: number;
}

export interface GroundAttachmentShadowRings {
  readonly cast: readonly EllipseShadowRing[];
  readonly contact: readonly EllipseShadowRing[];
}

export const GROUND_ATTACHMENT_SHADOW_PROFILE = {
  castAlphaShare: 0.2,
  contactCenterInsetPixels1x: 1,
  contactHorizontalRadiusScale: 0.75,
  contactCoreRadiusPixels1x: 1,
  contactSoftRadiusPixels1x: 1,
} as const;

export function createEllipseShadowRings(contract: EllipseShadowContract): readonly EllipseShadowRing[] {
  if (!Number.isInteger(contract.ringCount) || contract.ringCount < 1) throw new Error('Shadow ring count must be a positive integer.');
  const ringAlpha = 1 - ((1 - contract.alpha) ** (1 / contract.ringCount));
  return Array.from({ length: contract.ringCount }, (_, index) => {
    const progress = contract.ringCount === 1 ? 1 : index / (contract.ringCount - 1);
    const extension = contract.softRadiusPixels1x * (1 - progress);
    return {
      centerX: contract.centerPixels1x[0],
      centerY: contract.centerPixels1x[1],
      radiusX: contract.radiusPixels1x[0] + extension,
      radiusY: contract.radiusPixels1x[1] + extension,
      alpha: ringAlpha,
      color: contract.color,
    };
  });
}

/**
 * Preserves the authored wide ellipse as a subtle cast while concentrating the
 * remaining opacity into a compact core centered on the measured support edge.
 * Contact opacity compensates for only the cast rings present at that edge, so
 * their spatially combined center remains at the asset contract's alpha.
 */
export function createGroundAttachmentShadowRings(
  contract: EllipseShadowContract,
  supportPixels1x: readonly [number, number],
): GroundAttachmentShadowRings {
  const castAlpha = contract.alpha * GROUND_ATTACHMENT_SHADOW_PROFILE.castAlphaShare;
  const cast = createEllipseShadowRings({ ...contract, alpha: castAlpha });
  const contactCenterX = supportPixels1x[0];
  const contactCenterY = supportPixels1x[1] - GROUND_ATTACHMENT_SHADOW_PROFILE.contactCenterInsetPixels1x;
  const castAlphaAtContact = getCompositeAlpha(cast
    .filter((ring) => (
      ((contactCenterX - ring.centerX) / ring.radiusX) ** 2
        + ((contactCenterY - ring.centerY) / ring.radiusY) ** 2
    ) <= 1)
    .map((ring) => ring.alpha));
  const contactAlpha = 1 - ((1 - contract.alpha) / (1 - castAlphaAtContact));
  return {
    cast,
    contact: createEllipseShadowRings({
      ...contract,
      centerPixels1x: [contactCenterX, contactCenterY],
      radiusPixels1x: [
        contract.radiusPixels1x[0] * GROUND_ATTACHMENT_SHADOW_PROFILE.contactHorizontalRadiusScale,
        GROUND_ATTACHMENT_SHADOW_PROFILE.contactCoreRadiusPixels1x,
      ],
      softRadiusPixels1x: GROUND_ATTACHMENT_SHADOW_PROFILE.contactSoftRadiusPixels1x,
      alpha: contactAlpha,
    }),
  };
}

export function getCompositeAlpha(alphas: readonly number[]): number {
  return 1 - alphas.reduce((transparency, alpha) => transparency * (1 - alpha), 1);
}
