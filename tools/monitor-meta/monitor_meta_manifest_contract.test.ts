import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const manifestPath = fileURLToPath(new URL(
  '../../public/assets/runtime/monitor-meta/r02/monitor-meta-r02.manifest.json',
  import.meta.url,
));

interface Rectangle {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Representation {
  state: 'live' | 'black';
  resolution: '1x' | '2x';
  pixelScale: 1 | 2;
  displayScale: 1 | 0.5;
  textureKey: string;
  publicUrl: string;
  sha256: string;
  dimensions: [number, number];
}

interface ViewRecord {
  viewId: 'monitor-close' | 'monitor-mid' | 'room-wide';
  narrativeRole: 'title-and-screen-threshold' | 'entry-ending-transition-bridge' | 'bright-starter-home-workstation-reveal';
  camera: {
    location: [number, number, number];
    target: [number, number, number];
    lensMm: number;
  };
  screenQuad1x: [[number, number], [number, number], [number, number], [number, number]];
  screenRect1x: Rectangle;
  safeAreaRect1x: Rectangle;
  powerLed1x: { center: [number, number]; radius: number };
  representations: Representation[];
}

interface MonitorMetaManifest {
  schemaVersion: '1.0.0';
  recordType: 'monitor-meta-package';
  packageRevision: 'monitor-meta-r02';
  status: 'first-pass-integrated';
  authoritySha256: string;
  logicalCanvas1x: [1280, 720];
  cameraPath: {
    type: 'perspective-dolly';
    viewOrder: ['monitor-close', 'monitor-mid', 'room-wide'];
    sharedLensMm: number;
  };
  proceduralOverlay: {
    staticNoiseBaked: false;
    screenUiBaked: false;
    liveSignal: 'procedural-static';
    blackSignal: 'unlit-black';
  };
  bezelGeometry: {
    construction: 'single-continuous-rectangular-ring';
    objectName: 'Bezel_Continuous_Rail';
    cornerJoin: 'coplanar-continuous';
    continuousCorners: ['top-left', 'top-right', 'bottom-right', 'bottom-left'];
    innerBoundsWorld: { left: number; right: number; bottom: number; top: number };
    railWidthWorld: number;
    depthWorld: number;
    centerY: number;
  };
  environmentDesign: {
    setting: 'bright-warm-starter-home-office';
    recognitionPriority: 'first-pass-broad-silhouettes';
    monitorRole: 'physical-counterpart-of-founder-workstation';
    observerCue: 'empty-chair-facing-starter-workstation';
    humanPresence: 'absent';
    readableText: false;
    requiredCues: string[];
    palette: string[];
    spatialComposition: {
      rackSide: 'screen-left-of-workstation';
      relationVisibleInViews: ['monitor-mid', 'room-wide'];
      scaleAuthority: 'starter-home-runtime-assets';
      ratioContracts: {
        rackWidthToDeskWidth: [number, number];
        rackHeightToDesktopTowerHeight: [number, number];
        rackTopToMonitorTop: [number, number];
        monitorWidthToDeskWidth: [number, number];
        chairSeatTopToDeskTop: [number, number];
        chairBackTopToDeskTop: [number, number];
      };
    };
    lightingDesign: {
      mode: 'bright-warm-starter-home';
      windowState: 'soft-daylight';
      exposureEv: number;
      blackScreenRemainsUnlit: true;
    };
    continuityReference: {
      facilityId: 'home';
      fixedItems: ['home-personal-pc-desk:o000@(0,0)', 'home-compact-rack:o000@(0,2)'];
      formPackages: ['personal-pc-desk-r02', 'compact-rack-c3-b-r01p02'];
      interpretation: 'real-world-counterpart-not-exact-copy';
    };
  };
  views: ViewRecord[];
}

function sha256(data: Buffer): string {
  return createHash('sha256').update(data).digest('hex').toUpperCase();
}

function isInside(inner: Rectangle, outer: Rectangle): boolean {
  return inner.x >= outer.x
    && inner.y >= outer.y
    && inner.x + inner.width <= outer.x + outer.width
    && inner.y + inner.height <= outer.y + outer.height;
}

describe('generated monitor-meta R01 manifest', () => {
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as MonitorMetaManifest;

  it('defines one deterministic three-stop monitor dolly with code-native screen overlays', () => {
    expect(manifest).toMatchObject({
      schemaVersion: '1.0.0',
      recordType: 'monitor-meta-package',
      packageRevision: 'monitor-meta-r02',
      status: 'first-pass-integrated',
      logicalCanvas1x: [1280, 720],
      cameraPath: {
        type: 'perspective-dolly',
        viewOrder: ['monitor-close', 'monitor-mid', 'room-wide'],
      },
      proceduralOverlay: {
        staticNoiseBaked: false,
        screenUiBaked: false,
        liveSignal: 'procedural-static',
        blackSignal: 'unlit-black',
      },
    });
    expect(manifest.authoritySha256).toMatch(/^[A-F0-9]{64}$/);
    expect(manifest.views.map(({ viewId }) => viewId)).toEqual([
      'monitor-close',
      'monitor-mid',
      'room-wide',
    ]);
  });

  it('reveals a bright, correctly scaled physical expansion of the starter home workstation', () => {
    expect(manifest.environmentDesign).toEqual({
      setting: 'bright-warm-starter-home-office',
      recognitionPriority: 'first-pass-broad-silhouettes',
      monitorRole: 'physical-counterpart-of-founder-workstation',
      observerCue: 'empty-chair-facing-starter-workstation',
      humanPresence: 'absent',
      readableText: false,
      requiredCues: [
        'starter-personal-pc-desk-form',
        'side-desktop-tower',
        'empty-chair',
        'adjacent-compact-rack',
        'warm-paneled-home-shell',
      ],
      palette: ['warm-cream', 'light-natural-wood', 'home-tile', 'sage', 'steel-blue', 'monitor-cyan'],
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
        exposureEv: -0.25,
        blackScreenRemainsUnlit: true,
      },
      continuityReference: {
        facilityId: 'home',
        fixedItems: ['home-personal-pc-desk:o000@(0,0)', 'home-compact-rack:o000@(0,2)'],
        formPackages: ['personal-pc-desk-r02', 'compact-rack-c3-b-r01p02'],
        interpretation: 'real-world-counterpart-not-exact-copy',
      },
    });
    expect(manifest.views.find(({ viewId }) => viewId === 'room-wide')?.narrativeRole)
      .toBe('bright-starter-home-workstation-reveal');
  });

  it('keeps every UI safe area inside its measured monitor screen', () => {
    for (const view of manifest.views) {
      expect(view.camera.lensMm).toBe(manifest.cameraPath.sharedLensMm);
      expect(view.screenQuad1x).toHaveLength(4);
      expect(view.screenRect1x.width).toBeGreaterThan(0);
      expect(view.screenRect1x.height).toBeGreaterThan(0);
      expect(isInside(view.safeAreaRect1x, view.screenRect1x)).toBe(true);
      expect(view.powerLed1x.radius).toBeGreaterThan(0);
      for (const [x, y] of view.screenQuad1x) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(1280);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(y).toBeLessThanOrEqual(720);
      }
    }
  });

  it('preserves the title integration key and exact close-screen aperture', () => {
    const close = manifest.views.find(({ viewId }) => viewId === 'monitor-close')!;
    expect(close.screenRect1x).toEqual({ x: 190, y: 107, width: 900, height: 506 });
    expect(close.screenQuad1x).toEqual([
      [190, 107],
      [1090, 107],
      [1090, 613],
      [190, 613],
    ]);
    const oneX = close.representations.find(({ state, resolution }) => state === 'live' && resolution === '1x')!;
    const twoX = close.representations.find(({ state, resolution }) => state === 'live' && resolution === '2x')!;
    expect(oneX).toMatchObject({
      publicUrl: '/assets/runtime/monitor-meta/r02/monitor-meta-room_1x.webp',
      textureKey: 'llm.presentation::monitor-meta/room::monitor-meta-r02::1x',
    });
    expect(twoX).toMatchObject({
      publicUrl: '/assets/runtime/monitor-meta/r02/monitor-meta-room_2x.webp',
      textureKey: 'llm.presentation::monitor-meta/room::monitor-meta-r02::2x',
      displayScale: 0.5,
    });
  });

  it('locks the close-screen bezel to one coplanar ring with four continuous corners', () => {
    expect(manifest.bezelGeometry).toEqual({
      construction: 'single-continuous-rectangular-ring',
      objectName: 'Bezel_Continuous_Rail',
      cornerJoin: 'coplanar-continuous',
      continuousCorners: ['top-left', 'top-right', 'bottom-right', 'bottom-left'],
      innerBoundsWorld: {
        left: -0.22,
        right: 0.22,
        bottom: expect.closeTo(1.096311111, 9),
        top: expect.closeTo(1.343688889, 9),
      },
      railWidthWorld: 0.022,
      depthWorld: 0.012,
      centerY: -0.075,
    });
  });

  it('ships only reachable monitor states with exact 1x/2x locked bytes', () => {
    for (const view of manifest.views) {
      const shippingStates = view.viewId === 'room-wide' ? ['live', 'black'] as const : ['live'] as const;
      expect(view.representations).toHaveLength(shippingStates.length * 2);
      expect(new Set(view.representations.map(({ state }) => state))).toEqual(new Set(shippingStates));
      for (const state of shippingStates) {
        const stateRecords = view.representations.filter((record) => record.state === state);
        expect(stateRecords.map(({ resolution }) => resolution).sort()).toEqual(['1x', '2x']);
        const oneX = stateRecords.find(({ resolution }) => resolution === '1x')!;
        const twoX = stateRecords.find(({ resolution }) => resolution === '2x')!;
        expect(oneX.dimensions).toEqual([1280, 720]);
        expect(twoX.dimensions).toEqual([2560, 1440]);
        expect(oneX.displayScale).toBe(1);
        expect(twoX.displayScale).toBe(0.5);
        expect(twoX.dimensions).toEqual(oneX.dimensions.map((value) => value * 2));
        for (const representation of stateRecords) {
          const filePath = fileURLToPath(new URL(`../../public${representation.publicUrl}`, import.meta.url));
          const bytes = readFileSync(filePath);
          expect(sha256(bytes)).toBe(representation.sha256);
          if (!(view.viewId === 'monitor-close' && state === 'live')) {
            expect(representation.textureKey).toContain(`${view.viewId}/${state}`);
          }
        }
      }
    }
  });
});
