import { describe, expect, it } from 'vitest';
import { assertTextSha256 } from './RuntimeAssetIntegrity';
import {
  MONITOR_META_MANIFEST_CACHE_KEY,
  MONITOR_META_MANIFEST_SHA256,
  MONITOR_META_MANIFEST_URL,
  assertMonitorMetaTextureDimensions,
  createMonitorMetaPreloadPlan,
  parseMonitorMetaPackage,
  resolveMonitorMetaProjection,
} from './MonitorMetaPackage';
import { getMonitorRoomAsset } from '../../scenes/MonitorPresentation';
import manifestRaw from '../../../public/assets/runtime/monitor-meta/r01/monitor-meta-r01.manifest.json?raw';

describe('monitor meta runtime package', () => {
  it('pins and strictly parses the generated monitor camera-path manifest', async () => {
    expect(MONITOR_META_MANIFEST_URL).toBe('/assets/runtime/monitor-meta/r01/monitor-meta-r01.manifest.json');
    expect(MONITOR_META_MANIFEST_CACHE_KEY).toBe('llm.monitor-meta::manifest::monitor-meta-r01');
    await expect(assertTextSha256(
      manifestRaw,
      MONITOR_META_MANIFEST_SHA256,
      MONITOR_META_MANIFEST_CACHE_KEY,
    )).resolves.toBeUndefined();

    const runtimePackage = parseMonitorMetaPackage(JSON.parse(manifestRaw) as unknown);
    expect(Object.keys(runtimePackage.viewsById)).toEqual(['monitor-close', 'monitor-mid', 'room-wide']);
    expect(runtimePackage.viewsById['monitor-close'].screenRect1x).toEqual({ x: 190, y: 107, width: 900, height: 506 });
    expect((JSON.parse(manifestRaw) as any).environmentDesign).toMatchObject({
      setting: 'bright-warm-starter-home-office',
      observerCue: 'empty-chair-facing-starter-workstation',
      humanPresence: 'absent',
      readableText: false,
      spatialComposition: {
        rackSide: 'screen-left-of-workstation',
        relationVisibleInViews: ['monitor-mid', 'room-wide'],
        scaleAuthority: 'starter-home-runtime-assets',
        ratioContracts: {
          rackWidthToDeskWidth: [0.45, 0.60],
          rackHeightToDesktopTowerHeight: [2.2, 2.9],
          rackTopToMonitorTop: [1.15, 1.45],
          monitorWidthToDeskWidth: [0.30, 0.45],
          chairSeatTopToDeskTop: [0.45, 0.55],
          chairBackTopToDeskTop: [0.95, 1.15],
        },
      },
      lightingDesign: {
        mode: 'bright-warm-starter-home',
        windowState: 'soft-daylight',
        blackScreenRemainsUnlit: true,
      },
      continuityReference: {
        facilityId: 'home',
        fixedItems: ['home-personal-pc-desk:o000@(0,0)', 'home-compact-rack:o000@(0,2)'],
        formPackages: ['personal-pc-desk-r02', 'compact-rack-c3-b-r01p02'],
      },
    });
  });

  it('preloads only title and ending frames for one resolution and keeps the title-room identity exact', () => {
    const runtimePackage = parseMonitorMetaPackage(JSON.parse(manifestRaw) as unknown);
    const plan = createMonitorMetaPreloadPlan(runtimePackage, '2x');
    const titleAsset = getMonitorRoomAsset('2x');

    expect(plan.images.map(({ viewId, state }) => `${viewId}/${state}`)).toEqual([
      'monitor-close/live',
      'monitor-mid/live',
      'room-wide/live',
      'room-wide/black',
    ]);
    expect(plan.images.every((image) => image.resolution === '2x' && image.displayScale === 0.5)).toBe(true);
    expect(plan.titleRoom).toMatchObject({
      key: titleAsset.textureKey,
      url: titleAsset.publicUrl,
      dimensions: titleAsset.dimensions,
    });
    expect(resolveMonitorMetaProjection(runtimePackage, 'room-wide', 'black', '2x')).toMatchObject({
      displayScale: 0.5,
      view: { viewId: 'room-wide' },
      representation: { state: 'black', resolution: '2x' },
    });
    const dimensions = new Map(plan.images.map((image) => [image.key, image.dimensions]));
    expect(() => assertMonitorMetaTextureDimensions(plan, (key) => dimensions.get(key))).not.toThrow();
    expect(() => assertMonitorMetaTextureDimensions(plan, (key) => key === plan.titleRoom.key ? [1, 1] : dimensions.get(key))).toThrow(/dimensions/i);
  });

  it('rejects unknown fields, missing views, identity drift, incomplete home-office cues, disconnected bezel geometry, and duplicate state representations', () => {
    const manifest = JSON.parse(manifestRaw) as any;
    expect(() => parseMonitorMetaPackage({ ...manifest, surprise: true })).toThrow(/keys.*exactly/i);
    expect(() => parseMonitorMetaPackage({ ...manifest, views: manifest.views.slice(1) })).toThrow(/exactly.*monitor-close/i);

    const wrongTitle = structuredClone(manifest);
    wrongTitle.views[0].representations[0].textureKey = 'llm.presentation::wrong';
    expect(() => parseMonitorMetaPackage(wrongTitle)).toThrow(/textureKey/i);

    const steppedBezel = structuredClone(manifest);
    steppedBezel.bezelGeometry.construction = 'four-independent-box-rails';
    expect(() => parseMonitorMetaPackage(steppedBezel)).toThrow(/bezelGeometry\.construction/i);

    const missingHomeOfficeCue = structuredClone(manifest);
    missingHomeOfficeCue.environmentDesign.requiredCues = missingHomeOfficeCue.environmentDesign.requiredCues.slice(1);
    expect(() => parseMonitorMetaPackage(missingHomeOfficeCue)).toThrow(/environmentDesign\.requiredCues/i);

    const rackOnWrongSide = structuredClone(manifest);
    rackOnWrongSide.environmentDesign.spatialComposition.rackSide = 'screen-right-of-workstation';
    expect(() => parseMonitorMetaPackage(rackOnWrongSide)).toThrow(/spatialComposition\.rackSide/i);

    const duplicate = structuredClone(manifest);
    duplicate.views[0].representations[1] = structuredClone(duplicate.views[0].representations[0]);
    expect(() => parseMonitorMetaPackage(duplicate)).toThrow(/unique.*state.*resolution/i);
  });
});
