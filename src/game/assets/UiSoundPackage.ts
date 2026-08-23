export type UiSoundCue = 'activate' | 'navigate' | 'caution';

export interface UiSoundSource {
  readonly url: string;
  readonly sha256: string;
}

export interface UiSoundDefinition {
  readonly cue: UiSoundCue;
  readonly semanticCue: 'press' | 'select' | 'warning';
  readonly key: string;
  readonly volume: number;
  readonly cooldownMs: number;
  readonly sources: Readonly<Record<'ogg' | 'mp3', UiSoundSource>>;
}

export interface UiSoundPreloadItem {
  readonly key: string;
  readonly urls: readonly [string, string];
  readonly instances: number;
}

const UI_SOUND_BASE_URL = '/assets/runtime/audio/third-party/uisfx/v0.4.0/zen';
const UI_SOUND_HTML5_INSTANCES = 4;

export const UI_SOUND_PACKAGE = Object.freeze({
  library: 'UI SFX',
  version: '0.4.0',
  revision: 'c80bb9f',
  pack: 'zen',
  license: 'CC0-1.0',
  sourceUrl: 'https://github.com/romainsimon/uisfx/tree/v0.4.0',
  licenseUrl: 'https://github.com/romainsimon/uisfx/blob/v0.4.0/LICENSE-AUDIO',
  retrievedOn: '2026-08-24',
  definitions: Object.freeze([
    definition({
      cue: 'activate',
      semanticCue: 'press',
      volume: 0.2,
      cooldownMs: 35,
      oggSha256: '207FD9FD465261A9BE86A0466B6069BCF0873B29FAFBAEB0BB09FA13E2938A91',
      mp3Sha256: 'E323F95066734D3FCCBB369D18699ABA97AC4CEA62F09A3FCFA5B27E7C9843A2',
    }),
    definition({
      cue: 'navigate',
      semanticCue: 'select',
      volume: 0.2,
      cooldownMs: 50,
      oggSha256: '6FC6623B108AF37767FC2C08CAFC99B6281E7C9B65FB21A0979254102EF77DD0',
      mp3Sha256: '7FC8A7319161E3CF1FFBE84D38C0200D710F07DC6860B1001DE4A15822ACBAC1',
    }),
    definition({
      cue: 'caution',
      semanticCue: 'warning',
      volume: 0.22,
      cooldownMs: 180,
      oggSha256: '3E378E9EBBF171DC896F00280AC4DAFF2D867E4FB8F70A7F1626E9BF6839A436',
      mp3Sha256: '5EC4D697C5FF0873182471D80F446BF57BFD2AD0872EB0A4E3BF5009C85B7B6A',
    }),
  ]),
} as const);

const definitionsByCue = new Map<UiSoundCue, UiSoundDefinition>(
  UI_SOUND_PACKAGE.definitions.map((item) => [item.cue, item]),
);

export function getUiSoundDefinition(cue: UiSoundCue): UiSoundDefinition {
  const item = definitionsByCue.get(cue);
  if (item === undefined) throw new Error(`Unknown UI sound cue '${cue}'.`);
  return item;
}

export function createUiSoundPreloadPlan(): readonly UiSoundPreloadItem[] {
  const keys = new Set<string>();
  return UI_SOUND_PACKAGE.definitions.map((item) => {
    if (keys.has(item.key)) throw new Error(`Duplicate UI sound cache key '${item.key}'.`);
    if (item.volume < 0 || item.volume > 1) throw new Error(`UI sound '${item.cue}' has an invalid volume.`);
    if (item.cooldownMs < 0) throw new Error(`UI sound '${item.cue}' has an invalid cooldown.`);
    if (!item.sources.ogg.url.endsWith('.ogg') || !item.sources.mp3.url.endsWith('.mp3')) {
      throw new Error(`UI sound '${item.cue}' must provide Ogg and MP3 fallback sources.`);
    }
    for (const source of Object.values(item.sources)) {
      if (!/^[A-F0-9]{64}$/.test(source.sha256)) {
        throw new Error(`UI sound '${item.cue}' has an invalid SHA-256.`);
      }
    }
    keys.add(item.key);
    return Object.freeze({
      key: item.key,
      urls: Object.freeze([item.sources.ogg.url, item.sources.mp3.url]) as readonly [string, string],
      instances: UI_SOUND_HTML5_INSTANCES,
    });
  });
}

function definition(input: {
  readonly cue: UiSoundCue;
  readonly semanticCue: UiSoundDefinition['semanticCue'];
  readonly volume: number;
  readonly cooldownMs: number;
  readonly oggSha256: string;
  readonly mp3Sha256: string;
}): UiSoundDefinition {
  const fileBase = `${UI_SOUND_BASE_URL}/${input.semanticCue}`;
  return Object.freeze({
    cue: input.cue,
    semanticCue: input.semanticCue,
    key: `ui-sfx.v0.4.0.zen.${input.semanticCue}`,
    volume: input.volume,
    cooldownMs: input.cooldownMs,
    sources: Object.freeze({
      ogg: Object.freeze({ url: `${fileBase}.ogg`, sha256: input.oggSha256 }),
      mp3: Object.freeze({ url: `${fileBase}.mp3`, sha256: input.mp3Sha256 }),
    }),
  });
}
