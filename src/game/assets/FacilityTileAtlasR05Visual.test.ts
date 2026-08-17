import { describe, expect, it } from 'vitest';
import manifestRaw from '../../../public/assets/runtime/facility-tile-atlas/r05/facility-tile-atlas-r05.manifest.json?raw';
import validationRaw from '../../../public/assets/runtime/facility-tile-atlas/r05/facility-tile-atlas-r05.technical-validation.json?raw';
import { parseFacilityTileAtlasPackage } from './FacilityTileAtlasPackage';

interface R05VisualValidation {
  readonly status: string;
  readonly checks: Readonly<Record<string, boolean>>;
  readonly measured: {
    readonly homeSeamlessGeometry: {
      readonly floorExposedSeamWorld: number;
      readonly maximumFloorExposedSeamWorld: number;
      readonly wallJoinGapWorld: number;
      readonly wallTangentOverscanWorld: number;
      readonly windowApertureJoinGapWorld: number;
      readonly windowCenterMullionCount: number;
      readonly forestTreeCount: number;
      readonly forestCanopyCount: number;
    };
  };
}

describe('facility tile atlas R05 visual correction contract', () => {
  const runtimePackage = parseFacilityTileAtlasPackage(JSON.parse(manifestRaw) as unknown);
  const validation = JSON.parse(validationRaw) as R05VisualValidation;

  it('publishes the visual correction as an isolated R05 runtime revision', () => {
    expect(runtimePackage.packageRevision).toBe('facility-tile-atlas-r05');
    expect(runtimePackage.atlasesByVisualKey.home.layoutStyle.variantSeed).toBe('home-seamless-forest-r05');
  });

  it('caps the logical floor seam and removes straight-wall join gaps', () => {
    const geometry = validation.measured.homeSeamlessGeometry;
    expect(geometry.floorExposedSeamWorld).toBeLessThanOrEqual(geometry.maximumFloorExposedSeamWorld);
    expect(geometry.maximumFloorExposedSeamWorld).toBeLessThanOrEqual(0.025);
    expect(geometry.wallJoinGapWorld).toBe(0);
    expect(geometry.wallTangentOverscanWorld).toBeGreaterThan(0);
    expect(validation.checks.home_floor_seam_reduced).toBe(true);
    expect(validation.checks.home_straight_walls_join_without_gaps).toBe(true);
  });

  it('authors one continuous two-module window with a forest panorama', () => {
    const geometry = validation.measured.homeSeamlessGeometry;
    expect(geometry.windowApertureJoinGapWorld).toBe(0);
    expect(geometry.windowCenterMullionCount).toBe(1);
    expect(geometry.forestTreeCount).toBeGreaterThanOrEqual(6);
    expect(geometry.forestCanopyCount).toBeGreaterThanOrEqual(12);
    expect(validation.checks.home_window_pair_is_one_continuous_opening).toBe(true);
    expect(validation.checks.home_window_exterior_is_tree_forest_scenery).toBe(true);
    expect(validation.status).toBe('pass');
  });
});
