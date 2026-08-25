import type { RuntimeAssetResolution } from './RuntimeAssetContract';

export interface TutorialAiTutorLogoRepresentation {
  readonly resolution: RuntimeAssetResolution;
  readonly pixelScale: 1 | 2;
  readonly displayScale: 1 | 0.5;
  readonly textureKey: string;
  readonly publicUrl: string;
  readonly sha256: string;
  readonly dimensions: readonly [number, number];
}

export interface TutorialAiTutorLogoPreloadItem extends TutorialAiTutorLogoRepresentation {
  readonly key: string;
  readonly url: string;
  readonly binaryKey: string;
}

export interface TutorialAiTutorLogoPackage {
  readonly stableAssetId: 'ui/tutorial-ai-tutor-logo';
  readonly packageRevision: 'tutorial-ai-tutor-r01';
  readonly logicalDimensions: readonly [96, 96];
  readonly representations: readonly TutorialAiTutorLogoRepresentation[];
}

const BASE_URL = '/assets/runtime/ui/tutorial-ai-tutor/r01';
const TEXTURE_KEY_PREFIX = 'llm.presentation::tutorial-tutor/logo::tutorial-tutor-r01';

export const TUTORIAL_AI_TUTOR_LOGO_PACKAGE: TutorialAiTutorLogoPackage = Object.freeze({
  stableAssetId: 'ui/tutorial-ai-tutor-logo',
  packageRevision: 'tutorial-ai-tutor-r01',
  logicalDimensions: Object.freeze([96, 96]) as readonly [96, 96],
  representations: Object.freeze([
    representation(
      '1x',
      '44610D88F02CF07E2EA34328A281BD61775100EB1C5B8A3F287DC03EFEF802EE',
    ),
    representation(
      '2x',
      '5A0E4694D39123567839C9966376CD6C789CB7BA76DB00297E280989C3DB5800',
    ),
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
    url: selected.publicUrl,
    binaryKey: `${selected.textureKey}::bytes`,
  });
}

function representation(
  resolution: RuntimeAssetResolution,
  sha256: string,
): TutorialAiTutorLogoRepresentation {
  const pixelScale = resolution === '1x' ? 1 : 2;
  return Object.freeze({
    resolution,
    pixelScale,
    displayScale: resolution === '1x' ? 1 : 0.5,
    textureKey: `${TEXTURE_KEY_PREFIX}::${resolution}`,
    publicUrl: `${BASE_URL}/tutorial-ai-tutor-logo_${resolution}.png`,
    sha256,
    dimensions: Object.freeze([96 * pixelScale, 96 * pixelScale]) as readonly [number, number],
  });
}
