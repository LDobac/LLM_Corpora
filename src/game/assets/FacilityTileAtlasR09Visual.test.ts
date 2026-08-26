import { describe, expect, it } from 'vitest';
import manifestRaw from '../../../public/assets/runtime/facility-tile-atlas/r11/facility-tile-atlas-r11.manifest.json?raw';
import { parseFacilityTileAtlasPackage } from './FacilityTileAtlasPackage';

describe('facility tile atlas R11 preserves the accepted R09 home profile lineage', () => {
  const runtimePackage = parseFacilityTileAtlasPackage(JSON.parse(manifestRaw) as unknown);

  it('keeps the seamless residential window profile in the R10-derived optimized package', () => {
    expect(runtimePackage).toMatchObject({
      packageRevision: 'facility-tile-atlas-r11',
      sourcePackage: {
        packageRevision: 'facility-tile-atlas-r10',
        manifestSha256: '0DEB5256FE292F99BB7D33D9276E05C1DC276645BE7C6C7A76DA2937CA76904E',
      },
    });
    expect(runtimePackage.atlasesByVisualKey.home.layoutStyle).toMatchObject({
      variantSeed: 'home-seamless-window-cap-r09',
      floorFrames: ['floor-cable'],
      rearWallXFrames: ['rear-wall-x'],
      rearWallYFrames: ['rear-wall-y'],
      rightWallWindowPairs: [['rear-window-y-left', 'rear-window-y-right']],
    });
  });
});
