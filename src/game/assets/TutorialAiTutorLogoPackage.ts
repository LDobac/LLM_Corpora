import type { RuntimeAssetResolution } from './RuntimeAssetContract';

export interface TutorialAiTutorLogoAtlasData {
  readonly frames: Readonly<Record<string, {
    readonly frame: { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
    readonly rotated: false;
    readonly trimmed: true;
    readonly spriteSourceSize: { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
    readonly sourceSize: { readonly w: number; readonly h: number };
  }>>;
  readonly meta: {
    readonly app: string;
    readonly version: '3.0';
    readonly image: string;
    readonly format: 'RGBA8888';
    readonly size: { readonly w: number; readonly h: number };
    readonly scale: '1';
  };
}

export interface TutorialAiTutorLogoRepresentation {
  readonly resolution: RuntimeAssetResolution;
  readonly pixelScale: 1 | 2;
  readonly displayScale: 1 | 0.5;
  readonly textureKey: string;
  readonly frameName: 'tutorial-ai-tutor-logo';
  readonly imageUrl: string;
  readonly imageSha256: string;
  readonly sourceDimensions: readonly [number, number];
  readonly pageDimensions: readonly [number, number];
  readonly paddingPixels: 2 | 4;
  readonly trim: { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
  readonly atlasData: TutorialAiTutorLogoAtlasData;
}

export interface TutorialAiTutorLogoPreloadItem extends TutorialAiTutorLogoRepresentation {
  readonly key: string;
  readonly url: string;
  readonly binaryKey: string;
}

export interface TutorialAiTutorLogoPackage {
  readonly stableAssetId: 'ui/tutorial-ai-tutor-logo';
  readonly packageRevision: 'tutorial-ai-tutor-r02';
  readonly logicalDimensions: readonly [96, 96];
  readonly representations: readonly TutorialAiTutorLogoRepresentation[];
}

const BASE_URL = '/assets/runtime/ui/tutorial-ai-tutor/r02';
const TEXTURE_KEY_PREFIX = 'llm.presentation::tutorial-tutor/logo::tutorial-tutor-r02';
const FRAME_NAME = 'tutorial-ai-tutor-logo';

export const TUTORIAL_AI_TUTOR_LOGO_PACKAGE: TutorialAiTutorLogoPackage = Object.freeze({
  stableAssetId: 'ui/tutorial-ai-tutor-logo',
  packageRevision: 'tutorial-ai-tutor-r02',
  logicalDimensions: Object.freeze([96, 96]) as readonly [96, 96],
  representations: Object.freeze([
    representation('1x', {
      imageSha256: '7FBC6844DAF74001ADAF82B2518E01B7C149ECB46D5EBB7B53A7E780CCE23E6D',
      sourceDimensions: [96, 96],
      pageDimensions: [78, 77],
      trim: { x: 11, y: 12, w: 74, h: 73 },
    }),
    representation('2x', {
      imageSha256: '122BE798B24C85769611D3316A777EADB9B8EA3EB3DC3E8A5204DEF853D8A9DA',
      sourceDimensions: [192, 192],
      pageDimensions: [167, 149],
      trim: { x: 24, y: 26, w: 159, h: 141 },
    }),
  ]),
});

export function resolveTutorialAiTutorLogo(
  resolution: RuntimeAssetResolution,
): TutorialAiTutorLogoRepresentation {
  const selected = TUTORIAL_AI_TUTOR_LOGO_PACKAGE.representations.find(
    (candidate) => candidate.resolution === resolution,
  );
  if (selected === undefined) {
    throw new Error(`Missing tutorial AI tutor logo '${resolution}' representation.`);
  }
  return selected;
}

export function createTutorialAiTutorLogoPreloadPlan(
  resolution: RuntimeAssetResolution,
): TutorialAiTutorLogoPreloadItem {
  const selected = resolveTutorialAiTutorLogo(resolution);
  return Object.freeze({
    ...selected,
    key: selected.textureKey,
    url: selected.imageUrl,
    binaryKey: `${selected.textureKey}::bytes`,
  });
}

function representation(
  resolution: RuntimeAssetResolution,
  values: {
    readonly imageSha256: string;
    readonly sourceDimensions: readonly [number, number];
    readonly pageDimensions: readonly [number, number];
    readonly trim: { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
  },
): TutorialAiTutorLogoRepresentation {
  const pixelScale = resolution === '1x' ? 1 : 2;
  const paddingPixels = resolution === '1x' ? 2 : 4;
  const imageName = `tutorial-ai-tutor-logo_${resolution}.webp`;
  const textureKey = `${TEXTURE_KEY_PREFIX}::${resolution}`;
  const frame = Object.freeze({
    frame: Object.freeze({
      x: paddingPixels,
      y: paddingPixels,
      w: values.trim.w,
      h: values.trim.h,
    }),
    rotated: false as const,
    trimmed: true as const,
    spriteSourceSize: Object.freeze({ ...values.trim }),
    sourceSize: Object.freeze({ w: values.sourceDimensions[0], h: values.sourceDimensions[1] }),
  });
  const atlasData: TutorialAiTutorLogoAtlasData = Object.freeze({
    frames: Object.freeze({ [FRAME_NAME]: frame }),
    meta: Object.freeze({
      app: 'LLM_Corpora deterministic tutorial-logo atlas builder',
      version: '3.0' as const,
      image: imageName,
      format: 'RGBA8888' as const,
      size: Object.freeze({ w: values.pageDimensions[0], h: values.pageDimensions[1] }),
      scale: '1' as const,
    }),
  });
  return Object.freeze({
    resolution,
    pixelScale,
    displayScale: resolution === '1x' ? 1 : 0.5,
    textureKey,
    frameName: FRAME_NAME,
    imageUrl: `${BASE_URL}/${imageName}`,
    imageSha256: values.imageSha256,
    sourceDimensions: Object.freeze([...values.sourceDimensions]) as readonly [number, number],
    pageDimensions: Object.freeze([...values.pageDimensions]) as readonly [number, number],
    paddingPixels,
    trim: Object.freeze({ ...values.trim }),
    atlasData,
  });
}
