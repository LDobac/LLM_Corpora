import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  RUNTIME_ITEM_ATLAS_MANIFEST_SHA256,
  createRuntimeItemAtlasPreloadPlan,
  parseRuntimeItemAtlasPackage,
  resolveRuntimeItemAtlasFrame,
} from '../../src/game/assets/RuntimeItemAtlasPackage';

type Resolution = '1x' | '2x';

interface PersonalPcDeskR02Catalog {
  readonly packageRevision: string;
  readonly status: string;
  readonly orientation: string;
  readonly actorAttachment: {
    readonly offset1x: readonly [number, number];
    readonly direction: string;
    readonly state: string;
  };
  readonly layers: readonly {
    readonly layer: string;
    readonly representations: readonly {
      readonly resolution: Resolution;
      readonly sourceTextureKey: string;
      readonly sourceSha256: string;
      readonly sourceSize: readonly [number, number];
    }[];
  }[];
}

interface PersonalPcDeskR03Catalog {
  readonly schemaVersion: string;
  readonly recordType: string;
  readonly packageRevision: string;
  readonly status: string;
  readonly runtimeAccepted: boolean;
  readonly semanticComposition: {
    readonly layerOrder: readonly string[];
    readonly sharedCanvas: boolean;
    readonly alphaBottomPlacement: string;
    readonly magicScreenOffset: string;
  };
  readonly technicalAcceptance: {
    readonly status: string;
    readonly validationSha256: string;
    readonly runtimePromotionGate: string;
  };
  readonly workstationAuthority: { readonly attachmentProfileSha256: string };
  readonly workstationAttachmentProfile: { readonly sha256: string };
  readonly poseProfile: { readonly sha256: string };
  readonly actorAttachment: { readonly poseProfileSha256: string };
}

interface PhaserAtlasJson {
  readonly frames: Readonly<Record<string, {
    readonly frame: { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
    readonly rotated: boolean;
    readonly trimmed: boolean;
    readonly spriteSourceSize: {
      readonly x: number;
      readonly y: number;
      readonly w: number;
      readonly h: number;
    };
    readonly sourceSize: { readonly w: number; readonly h: number };
  }>>;
}

const runtimeRoot = fileURLToPath(new URL(
  '../../public/assets/runtime/item-atlas/r01/',
  import.meta.url,
));
const manifestPath = `${runtimeRoot}runtime-item-atlas-r01.manifest.json`;
const legacyRuntimePath = fileURLToPath(new URL(
  '../../public/assets/runtime/equipment/personal-pc-desk/',
  import.meta.url,
));

describe('generated personal PC desk item-atlas overlay', () => {
  it('preserves the immutable r02 source authority in the hashed r01 atlas manifest', () => {
    const manifestBytes = readFileSync(manifestPath);
    const runtimePackage = parseRuntimeItemAtlasPackage(JSON.parse(manifestBytes.toString('utf8')));

    expect(sha256(manifestBytes)).toBe(RUNTIME_ITEM_ATLAS_MANIFEST_SHA256);
    expect(runtimePackage.sourceAuthorities.find(({ sourceId }) => sourceId === 'personal-pc-desk/r02')).toEqual({
      sourceId: 'personal-pc-desk/r02',
      family: 'personal-pc-desk',
      packageRevision: 'personal-pc-desk-r02',
      manifestSha256: 'DFE325F60E3C69A713F8039E7A9791AE17493BAA552AD97B328DBDE20F7FDAD7',
    });
    expect(runtimePackage.semanticCatalog.personalPcDeskR02).toMatchObject({
      packageRevision: 'personal-pc-desk-r02',
      status: 'runtime-ready',
      orientation: 'o000',
      actorAttachment: { offset1x: [-2, 13], direction: 'right', state: 'work' },
    });
  });

  it('ships restorable 1x and 2x atlas frames for both r02 composition layers', () => {
    const runtimePackage = parseRuntimeItemAtlasPackage(JSON.parse(readFileSync(manifestPath, 'utf8')));
    const r02 = runtimePackage.semanticCatalog.personalPcDeskR02 as PersonalPcDeskR02Catalog;
    expect(r02.layers.map(({ layer }) => layer).sort()).toEqual(['chair-in', 'static']);

    for (const resolution of ['1x', '2x'] as const) {
      const plan = createRuntimeItemAtlasPreloadPlan(runtimePackage, resolution);
      expect(plan.atlases).toHaveLength(1);
      for (const page of plan.atlases) {
        expect(sha256(readPublicRuntimeUrl(page.imageUrl))).toBe(page.imageSha256);
        expect(sha256(readPublicRuntimeUrl(page.atlasUrl))).toBe(page.atlasSha256);
      }

      for (const layer of r02.layers) {
        const representation = layer.representations.find((candidate) => candidate.resolution === resolution);
        expect(representation, `${layer.layer} ${resolution} representation`).toBeDefined();
        if (representation === undefined) continue;

        const projection = resolveRuntimeItemAtlasFrame(
          runtimePackage,
          representation.sourceTextureKey,
          resolution,
        );
        expect(projection).toMatchObject({
          frameName: representation.sourceTextureKey,
          sourceTextureKey: representation.sourceTextureKey,
          sourceSha256: representation.sourceSha256,
          sourceSize: representation.sourceSize,
        });

        const page = plan.atlases.find(({ textureKey }) => textureKey === projection.textureKey);
        expect(page, `${layer.layer} ${resolution} atlas page`).toBeDefined();
        if (page === undefined) continue;
        const derivedFrame = page.frames[projection.frameName];
        expect(derivedFrame, `${layer.layer} ${resolution} derived frame`).toBeDefined();
        if (derivedFrame === undefined) continue;

        const atlas = JSON.parse(readPublicRuntimeUrl(page.atlasUrl).toString('utf8')) as PhaserAtlasJson;
        expect(atlas.frames[projection.frameName]).toEqual({
          frame: {
            x: derivedFrame.frame.x,
            y: derivedFrame.frame.y,
            w: derivedFrame.frame.width,
            h: derivedFrame.frame.height,
          },
          rotated: false,
          trimmed: derivedFrame.trimmed,
          spriteSourceSize: {
            x: derivedFrame.spriteSourceSize.x,
            y: derivedFrame.spriteSourceSize.y,
            w: derivedFrame.spriteSourceSize.width,
            h: derivedFrame.spriteSourceSize.height,
          },
          sourceSize: { w: derivedFrame.sourceSize[0], h: derivedFrame.sourceSize[1] },
        });
        expect(derivedFrame.spriteSourceSize.x + derivedFrame.spriteSourceSize.width)
          .toBeLessThanOrEqual(derivedFrame.sourceSize[0]);
        expect(derivedFrame.spriteSourceSize.y + derivedFrame.spriteSourceSize.height)
          .toBeLessThanOrEqual(derivedFrame.sourceSize[1]);
      }
    }
  });

  it('preserves r03 semantic and technical acceptance without shipping the legacy public package', () => {
    const manifestText = readFileSync(manifestPath, 'utf8');
    const runtimePackage = parseRuntimeItemAtlasPackage(JSON.parse(manifestText));
    const r03 = runtimePackage.semanticCatalog.personalPcDeskR03 as PersonalPcDeskR03Catalog;

    expect(r03).toMatchObject({
      schemaVersion: '2.0.0',
      recordType: 'personal-pc-desk-semantic-character-package',
      packageRevision: 'personal-pc-desk-r03',
      status: 'candidate-awaiting-user-work-pose-visual-review',
      runtimeAccepted: false,
      semanticComposition: {
        layerOrder: ['static', 'actor', 'chair-in'],
        sharedCanvas: true,
        alphaBottomPlacement: 'forbidden',
        magicScreenOffset: 'forbidden',
      },
      technicalAcceptance: {
        status: 'pass',
        validationSha256: '285ED7D985554C7A32CA0006A7DB64B64AC2BAEFEEF67C552CD3D64F12AE2B89',
        runtimePromotionGate: 'status-runtime-ready-and-runtimeAccepted-true-required',
      },
    });
    expect(r03.workstationAttachmentProfile.sha256)
      .toBe(r03.workstationAuthority.attachmentProfileSha256);
    expect(r03.poseProfile.sha256).toBe(r03.actorAttachment.poseProfileSha256);
    expect(existsSync(legacyRuntimePath)).toBe(false);
    expect(manifestText).not.toContain('/assets/runtime/equipment/personal-pc-desk/r02');
  });
});

function readPublicRuntimeUrl(publicUrl: string): Buffer {
  return readFileSync(fileURLToPath(new URL(`../../public${publicUrl}`, import.meta.url)));
}

function sha256(bytes: Buffer): string {
  return createHash('sha256').update(bytes).digest('hex').toUpperCase();
}
