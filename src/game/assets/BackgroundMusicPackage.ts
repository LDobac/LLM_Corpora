export interface BackgroundMusicSource {
  readonly url: string;
  readonly sha256: string;
}

export interface BackgroundMusicPreloadItem {
  readonly key: string;
  readonly urls: readonly [string, string];
  readonly instances: 1;
}

const BACKGROUND_MUSIC_BASE_URL = '/assets/runtime/audio/third-party/singularity/oga-2023-06-23';

export const BACKGROUND_MUSIC_PACKAGE = Object.freeze({
  id: 'singularity',
  title: 'Singularity',
  variant: 'Calm',
  author: 'Vitalezzz',
  version: 'oga-2023-06-23',
  key: 'bgm.singularity.oga-2023-06-23.calm',
  license: 'CC0-1.0',
  licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
  sourceUrl: 'https://opengameart.org/content/singularity-0',
  retrievedOn: '2026-08-26',
  authoredVolume: 0.3,
  loop: true,
  sources: Object.freeze({
    ogg: Object.freeze({
      url: `${BACKGROUND_MUSIC_BASE_URL}/singularity-calm.ogg`,
      sha256: 'A786E265F3DE84A0BEECE20C171D445C5D376FAFFB05A9C5ECD66A9B5462DDDA',
    }),
    mp3: Object.freeze({
      url: `${BACKGROUND_MUSIC_BASE_URL}/singularity-calm.mp3`,
      sha256: '73F5628439C4EBB2A3242F1CF40A194CE3C552CAAD155646C32DCE8B02337D09',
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
