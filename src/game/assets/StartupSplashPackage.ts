export interface StartupSplashPackage {
  readonly stableAssetId: 'ui/startup-splash';
  readonly packageRevision: 'startup-splash-r01';
  readonly sourceAssetId: 'marketing/store-thumbnail';
  readonly sourceRevision: 'r04';
  readonly textureKey: string;
  readonly publicUrl: string;
  readonly sha256: string;
  readonly bytes: number;
  readonly dimensions: readonly [1920, 1080];
  readonly logicalDimensions: readonly [1280, 720];
}

export interface StartupSplashIntegrityPreloadPlan {
  readonly binaryKey: string;
  readonly url: string;
  readonly sha256: string;
}

export const STARTUP_SPLASH_PACKAGE: StartupSplashPackage = Object.freeze({
  stableAssetId: 'ui/startup-splash',
  packageRevision: 'startup-splash-r01',
  sourceAssetId: 'marketing/store-thumbnail',
  sourceRevision: 'r04',
  textureKey: 'llm.presentation::startup-splash::startup-splash-r01',
  publicUrl: '/assets/runtime/ui/startup-splash/r01/llm-corpora-startup-splash-r01.jpg',
  sha256: '2F244F015456A0A5CBD4B02E89C786B71216C9719675E020DA3154252D1F6F02',
  bytes: 247_366,
  dimensions: Object.freeze([1920, 1080]) as readonly [1920, 1080],
  logicalDimensions: Object.freeze([1280, 720]) as readonly [1280, 720],
});

export function createStartupSplashScenePack(): Phaser.Types.Loader.FileTypes.PackFileSection {
  // Phaser's documented Scene pack shape is loader input, but its Phaser 4
  // declaration currently exposes the post-normalization FileConfig type.
  return {
    files: [{
      type: 'image',
      key: STARTUP_SPLASH_PACKAGE.textureKey,
      url: STARTUP_SPLASH_PACKAGE.publicUrl,
    }],
  } as unknown as Phaser.Types.Loader.FileTypes.PackFileSection;
}

export function createStartupSplashIntegrityPreloadPlan(): StartupSplashIntegrityPreloadPlan {
  return Object.freeze({
    binaryKey: `${STARTUP_SPLASH_PACKAGE.textureKey}::bytes`,
    url: STARTUP_SPLASH_PACKAGE.publicUrl,
    sha256: STARTUP_SPLASH_PACKAGE.sha256,
  });
}

export function assertStartupSplashTextureDimensions(
  getDimensions: (textureKey: string) => readonly [number, number] | undefined,
): void {
  const actual = getDimensions(STARTUP_SPLASH_PACKAGE.textureKey);
  if (actual === undefined) throw new Error(`Missing startup splash texture '${STARTUP_SPLASH_PACKAGE.textureKey}'.`);
  if (actual[0] !== STARTUP_SPLASH_PACKAGE.dimensions[0]
    || actual[1] !== STARTUP_SPLASH_PACKAGE.dimensions[1]) {
    throw new Error(
      `${STARTUP_SPLASH_PACKAGE.textureKey} dimensions ${actual[0]}x${actual[1]} do not match `
      + `${STARTUP_SPLASH_PACKAGE.dimensions[0]}x${STARTUP_SPLASH_PACKAGE.dimensions[1]}.`,
    );
  }
}
