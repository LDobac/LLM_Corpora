import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const manifestPath = fileURLToPath(new URL(
  '../../public/assets/runtime/monitor-meta/r01/monitor-meta-r01.manifest.json',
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
  packageRevision: 'monitor-meta-r01';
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
      packageRevision: 'monitor-meta-r01',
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
      publicUrl: '/assets/runtime/monitor-meta/r01/monitor-meta-room_1x.png',
      textureKey: 'llm.presentation::monitor-meta/room::monitor-meta-r01::1x',
    });
    expect(twoX).toMatchObject({
      publicUrl: '/assets/runtime/monitor-meta/r01/monitor-meta-room_2x.png',
      textureKey: 'llm.presentation::monitor-meta/room::monitor-meta-r01::2x',
      displayScale: 0.5,
    });
  });

  it('provides exact live/black and 1x/2x representation pairs with locked bytes', () => {
    for (const view of manifest.views) {
      expect(view.representations).toHaveLength(4);
      expect(new Set(view.representations.map(({ state }) => state))).toEqual(new Set(['live', 'black']));
      for (const state of ['live', 'black'] as const) {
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
