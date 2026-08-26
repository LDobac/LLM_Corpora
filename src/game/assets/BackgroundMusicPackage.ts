export interface BackgroundMusicSource {
  readonly url: string;
  readonly sha256: string;
}

export interface BackgroundMusicPreloadItem {
  readonly key: string;
  readonly urls: readonly [string, string];
  readonly instances: 1;
}

export interface BackgroundMusicFormatSupport {
  readonly ogg: boolean;
  readonly mp3: boolean;
}

export interface BackgroundMusicBackgroundLoadItem {
  readonly key: string;
  readonly binaryKey: string;
  readonly url: string;
  readonly sha256: string;
  readonly mimeType: 'audio/ogg' | 'audio/mpeg';
  readonly instances: 1;
}

export type BackgroundMusicBackgroundLoadState = 'idle' | 'loading' | 'ready' | 'failed';

export class BackgroundMusicBackgroundLoadGate {
  private currentState: BackgroundMusicBackgroundLoadState = 'idle';

  get state(): BackgroundMusicBackgroundLoadState {
    return this.currentState;
  }

  begin(): boolean {
    if (this.currentState !== 'idle') return false;
    this.currentState = 'loading';
    return true;
  }

  complete(): boolean {
    if (this.currentState !== 'loading') return false;
    this.currentState = 'ready';
    return true;
  }

  fail(): boolean {
    if (this.currentState !== 'loading') return false;
    this.currentState = 'failed';
    return true;
  }
}

const BACKGROUND_MUSIC_BASE_URL = '/assets/runtime/audio/third-party/singularity/oga-2023-06-23/runtime-r02';

export const BACKGROUND_MUSIC_PACKAGE = Object.freeze({
  id: 'singularity',
  title: 'Singularity',
  variant: 'Calm',
  author: 'Vitalezzz',
  version: 'oga-2023-06-23-runtime-r02',
  key: 'bgm.singularity.oga-2023-06-23.runtime-r02.calm',
  license: 'CC0-1.0',
  licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
  sourceUrl: 'https://opengameart.org/content/singularity-0',
  retrievedOn: '2026-08-26',
  authoredVolume: 0.3,
  loop: true,
  sources: Object.freeze({
    ogg: Object.freeze({
      url: `${BACKGROUND_MUSIC_BASE_URL}/singularity-calm.ogg`,
      sha256: 'E5F8E3477582C1AC5E0399D637A2145F602DCD05C6B437F88EFB1829EB8CB444',
    }),
    mp3: Object.freeze({
      url: `${BACKGROUND_MUSIC_BASE_URL}/singularity-calm.mp3`,
      sha256: '63AA5AE31F1F08D40BF72D367480E6EE2572351F22D9ACB5937D70F74E8FC131',
    }),
  }),
} as const);

export function createBackgroundMusicPreloadPlan(): readonly BackgroundMusicPreloadItem[] {
  const { key, sources, authoredVolume } = BACKGROUND_MUSIC_PACKAGE;
  if (authoredVolume < 0 || authoredVolume > 1) {
    throw new Error(`Background music '${key}' has an invalid authored volume.`);
  }
  if (!sources.ogg.url.endsWith('.ogg') || !sources.mp3.url.endsWith('.mp3')) {
    throw new Error(`Background music '${key}' must provide Ogg and MP3 fallback sources.`);
  }
  for (const source of Object.values(sources)) {
    if (!/^[A-Fa-f0-9]{64}$/.test(source.sha256)) {
      throw new Error(`Background music '${key}' has an invalid SHA-256.`);
    }
  }
  return [Object.freeze({
    key,
    urls: Object.freeze([sources.ogg.url, sources.mp3.url]) as readonly [string, string],
    instances: 1,
  })];
}

export function createBackgroundMusicBackgroundLoadPlan(
  support: BackgroundMusicFormatSupport,
): BackgroundMusicBackgroundLoadItem {
  createBackgroundMusicPreloadPlan();
  const { key, sources } = BACKGROUND_MUSIC_PACKAGE;
  const selection = support.ogg
    ? { ...sources.ogg, mimeType: 'audio/ogg' as const }
    : support.mp3
      ? { ...sources.mp3, mimeType: 'audio/mpeg' as const }
      : undefined;
  if (selection === undefined) {
    throw new Error(`Background music '${key}' cannot load because this browser does not support an approved Ogg or MP3 source.`);
  }
  return Object.freeze({
    key,
    binaryKey: `integrity.${key}`,
    url: selection.url,
    sha256: selection.sha256,
    mimeType: selection.mimeType,
    instances: 1,
  });
}
