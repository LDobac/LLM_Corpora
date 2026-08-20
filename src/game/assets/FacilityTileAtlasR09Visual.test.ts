import { describe, expect, it } from 'vitest';
import manifestRaw from '../../../public/assets/runtime/facility-tile-atlas/r09/facility-tile-atlas-r09.manifest.json?raw';
import validationRaw from '../../../public/assets/runtime/facility-tile-atlas/r09/facility-tile-atlas-r09.technical-validation.json?raw';
import { parseFacilityTileAtlasPackage } from './FacilityTileAtlasPackage';

interface R09VisualValidation {
  readonly status: string;
  readonly checks: Readonly<Record<string, boolean>>;
  readonly measured: {
    readonly homeSeamlessGeometry: {
      readonly windowWhiteSashMaximumTopWorld: number;
      readonly windowWhiteSashTopClearanceWorld: number;
      readonly windowTopSashTangentOverscanWorld: number;
      readonly windowTopSashInternalOverlapWorld: number;
      readonly windowTopSashFrontPlaneClearanceWorld: number;
      readonly windowWhiteUpperBevelModifierCount: number;
      readonly windowWhiteUpperDepthWorld: number;
      readonly windowHeaderTangentOverscanWorld: number;
      readonly windowHeaderBevelModifierCount: number;
      readonly windowHeaderDepthWorld: number;
      readonly windowHeaderUsesTopMouldingMaterial: boolean;
      readonly windowSkyVerticalCompensationWorld: number;
      readonly windowSkyBackdropCount: number;
      readonly windowTopRevealMaximumTopWorld: number;
      readonly windowTopMouldingTangentOverscanWorld: number;
      readonly windowTopMouldingBevelModifierCount: number;
      readonly windowTopProfileExcessWorld: number;
      readonly windowTopMouldingAlignmentDeltaWorld: number;
      readonly windowBaseboardAlignmentDeltaWorld: number;
    };
  };
}

describe('facility tile atlas R09 seamless window top contract', () => {
  const runtimePackage = parseFacilityTileAtlasPackage(JSON.parse(manifestRaw) as unknown);
  const validation = JSON.parse(validationRaw) as R09VisualValidation;

  it('publishes the white-sash projection correction as an isolated R09 revision', () => {
    expect(runtimePackage.packageRevision).toBe('facility-tile-atlas-r09');
    expect(runtimePackage.atlasesByVisualKey.home.layoutStyle.variantSeed).toBe('home-seamless-window-cap-r09');
  });

  it('keeps every white sash component safely below the continuous beige wall moulding', () => {
    const geometry = validation.measured.homeSeamlessGeometry;
    expect(geometry.windowWhiteSashMaximumTopWorld).toBeLessThanOrEqual(2.07);
    expect(geometry.windowWhiteSashTopClearanceWorld).toBeGreaterThanOrEqual(0.17);
    expect(geometry.windowTopSashTangentOverscanWorld).toBe(0);
    expect(geometry.windowTopSashInternalOverlapWorld).toBeCloseTo(0.08, 6);
    expect(geometry.windowTopSashFrontPlaneClearanceWorld).toBeGreaterThanOrEqual(0.015);
    expect(geometry.windowWhiteUpperBevelModifierCount).toBe(0);
    expect(geometry.windowWhiteUpperDepthWorld).toBeCloseTo(0.01, 6);
    expect(geometry.windowHeaderTangentOverscanWorld).toBe(0);
    expect(geometry.windowHeaderBevelModifierCount).toBe(0);
    expect(geometry.windowHeaderDepthWorld).toBeCloseTo(0.01, 6);
    expect(geometry.windowHeaderUsesTopMouldingMaterial).toBe(true);
    expect(geometry.windowSkyVerticalCompensationWorld).toBeGreaterThanOrEqual(0.3);
    expect(geometry.windowSkyBackdropCount).toBe(2);
    expect(geometry.windowTopRevealMaximumTopWorld).toBeLessThanOrEqual(1.92);
    expect(geometry.windowTopMouldingTangentOverscanWorld).toBe(0);
    expect(geometry.windowTopMouldingBevelModifierCount).toBe(0);
    expect(geometry.windowTopProfileExcessWorld).toBe(0);
    expect(geometry.windowTopMouldingAlignmentDeltaWorld).toBe(0);
    expect(geometry.windowBaseboardAlignmentDeltaWorld).toBe(0);
    expect(validation.checks.home_window_white_sash_stays_visually_below_wall_moulding).toBe(true);
    expect(validation.status).toBe('pass');
  });
});
