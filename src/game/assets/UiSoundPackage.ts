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

const UI_SOUND_BASE_URL = '/assets/runtime/audio/third-party/uisfx/v0.4.0/minimal';
const UI_SOUND_HTML5_INSTANCES = 4;

export const UI_SOUND_PACKAGE = Object.freeze({
  library: 'UI SFX',
  version: '0.4.0',
  revision: 'c80bb9f',
  pack: 'minimal',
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
      oggSha256: '174B27587E2BD6A26CD5AF32CAECD13BA73CC30DF9B0C03250175D76848CA647',
      mp3Sha256: 'D3DE9C403511A1EE7E8C2877ABB00F4718105D1C5DD8C15D115DB49FC5A01AA0',
    }),
    definition({
      cue: 'navigate',
      semanticCue: 'select',
      volume: 0.2,
      cooldownMs: 50,
      oggSha256: 'C26F9C43C4A7EFD908F06E73D0117B43BA74714574E00D8EFF4CA770ABD31D4A',
      mp3Sha256: '4800158D8879420358E003BECE28C83BFB80C4E70D78C398EE2F39BFED6BD92D',
    }),
    definition({
      cue: 'caution',
      semanticCue: 'warning',
      volume: 0.22,
      cooldownMs: 180,
      oggSha256: 'B163569E8805040A5BBBC66D1C01B3BCF86087705690EF48140AA89ACEDD46D5',
      mp3Sha256: '61157399C2F92CABC0F891D3007EE6EF031F90C4164D9AD8AE960F6532A4921B',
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
    key: `ui-sfx.v0.4.0.minimal.${input.semanticCue}`,
    volume: input.volume,
    cooldownMs: input.cooldownMs,
    sources: Object.freeze({
      ogg: Object.freeze({ url: `${fileBase}.ogg`, sha256: input.oggSha256 }),
      mp3: Object.freeze({ url: `${fileBase}.mp3`, sha256: input.mp3Sha256 }),
    }),
  });
}
