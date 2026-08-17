import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  PERSONAL_PC_DESK_MANIFEST_SHA256,
  createPersonalPcDeskPreloadPlan,
  parsePersonalPcDeskPackage,
} from '../../src/game/assets/PersonalPcDeskPackage';

const runtimeRoot = fileURLToPath(new URL(
  '../../public/assets/runtime/equipment/personal-pc-desk/r02/',
  import.meta.url,
));
const manifestPath = `${runtimeRoot}personal-pc-desk-r02.manifest.json`;
const validationPath = `${runtimeRoot}personal-pc-desk-r02.technical-validation.json`;

describe('generated personal PC desk package', () => {
  it('matches the strict parser, immutable manifest hash, and two-tier preload contract', () => {
    const manifestBytes = readFileSync(manifestPath);
    const parsed = parsePersonalPcDeskPackage(JSON.parse(manifestBytes.toString('utf8')));

    expect(createHash('sha256').update(manifestBytes).digest('hex').toUpperCase()).toBe(PERSONAL_PC_DESK_MANIFEST_SHA256);
    expect(parsed.orientation).toBe('o000');
    expect(parsed.actorAttachment).toMatchObject({ offset1x: [-2, 13], direction: 'right', state: 'work' });
    expect(parsed.orientationIntent).toEqual({
      chairAdjacentBoundary: 'rear-y',
      deskToChairWorldDirection: [0, -1],
      chairToWorkSurfaceWorldDirection: [0, 1],
    });
    expect(createPersonalPcDeskPreloadPlan(parsed, '1x').images).toHaveLength(2);
    expect(createPersonalPcDeskPreloadPlan(parsed, '2x').images).toHaveLength(2);
  });

  it('ships RGBA 1x and 2x PNGs for both composition layers', () => {
    const parsed = parsePersonalPcDeskPackage(JSON.parse(readFileSync(manifestPath, 'utf8')));
    for (const layer of Object.values(parsed.layersById)) {
      for (const representation of layer.representations) {
        const file = readFileSync(fileURLToPath(new URL(`../../public${representation.publicUrl}`, import.meta.url)));
        expect(readPngHeader(file)).toEqual({
          width: representation.dimensions[0],
          height: representation.dimensions[1],
          bitDepth: 8,
          colorType: 6,
        });
        expect(createHash('sha256').update(file).digest('hex').toUpperCase()).toBe(representation.sha256);
      }
    }
  });

  it('records a passing Blender validation with visible PC details and separated chair pixels', () => {
    const validation = JSON.parse(readFileSync(validationPath, 'utf8')) as {
      status: string;
      checks: Record<string, boolean>;
      layers: Record<string, { visiblePixelCount1x: number; visibleBounds1x: { width: number; height: number } }>;
      orientationGeometry: {
        chairCenterWorld: [number, number];
        workSurfaceCenterWorld: [number, number];
        deskToChairWorldDelta: [number, number];
      };
      source: { objectNames: string[] };
    };

    expect(validation.status).toBe('pass');
    expect(Object.values(validation.checks).every(Boolean)).toBe(true);
    expect(validation.layers.static.visiblePixelCount1x).toBeGreaterThan(1_000);
    expect(validation.layers.static.visibleBounds1x.width).toBeGreaterThanOrEqual(65);
    expect(validation.layers['chair-in'].visiblePixelCount1x).toBeGreaterThan(300);
    expect(validation.checks.orientationMatchesExplicitO000Intent).toBe(true);
    expect(validation.orientationGeometry.chairCenterWorld[1])
      .toBeLessThan(validation.orientationGeometry.workSurfaceCenterWorld[1]);
    expect(validation.orientationGeometry.deskToChairWorldDelta[1]).toBeLessThan(0);
    expect(validation.source.objectNames).toEqual(expect.arrayContaining([
      'PC_Desktop_Tower',
      'B2_Monitor_Body',
      'B2_Keyboard',
    ]));
  });
});

function readPngHeader(file: Buffer) {
  expect(file.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  expect(file.subarray(12, 16).toString('ascii')).toBe('IHDR');
  return {
    width: file.readUInt32BE(16),
    height: file.readUInt32BE(20),
    bitDepth: file[24],
    colorType: file[25],
  };
}
