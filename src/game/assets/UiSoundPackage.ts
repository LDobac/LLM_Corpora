export type UiSoundCue =
  | 'activate'
  | 'navigate'
  | 'warning'
  | 'fixed-cost-warning'
  | 'furniture-delete'
  | 'placement-check'
  | 'save-slot-expand'
  | 'research-complete'
  | 'model-service-checkout';

export interface UiSoundSource {
  readonly url: string;
  readonly sha256: string;
}

export interface UiSoundDefinition {
  readonly cue: UiSoundCue;
  readonly pack: 'zen' | 'minimal';
  readonly semanticCue:
    | 'press'
    | 'select'
    | 'warning'
    | 'delete'
    | 'check'
    | 'expand'
    | 'complete'
    | 'checkout';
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

const UI_SOUND_BASE_URL = '/assets/runtime/audio/third-party/uisfx/v0.4.0';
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
      cue: 'warning',
      semanticCue: 'warning',
      volume: 0.22,
      cooldownMs: 180,
      oggSha256: '3E378E9EBBF171DC896F00280AC4DAFF2D867E4FB8F70A7F1626E9BF6839A436',
      mp3Sha256: '5EC4D697C5FF0873182471D80F446BF57BFD2AD0872EB0A4E3BF5009C85B7B6A',
    }),
    definition({
      cue: 'fixed-cost-warning',
      semanticCue: 'warning',
      pack: 'minimal',
      cacheKeyCue: 'fixed-cost-warning',
      volume: 0.33,
      cooldownMs: 500,
      oggSha256: 'B163569E8805040A5BBBC66D1C01B3BCF86087705690EF48140AA89ACEDD46D5',
      mp3Sha256: '61157399C2F92CABC0F891D3007EE6EF031F90C4164D9AD8AE960F6532A4921B',
    }),
    definition({
      cue: 'furniture-delete',
      semanticCue: 'delete',
      volume: 0.22,
      cooldownMs: 140,
      oggSha256: 'DE251A80ABB2CD4AF11BB740FD803B27D906D087B155FF28EA89F20685584576',
      mp3Sha256: '1E97CF77558134CA7D2B28F4AE08883F8E82438C96012D0886C4C220B4708D3F',
    }),
    definition({
      cue: 'placement-check',
      semanticCue: 'check',
      volume: 0.17,
      cooldownMs: 90,
      oggSha256: 'E6BC42CD0A14016550E5E29D144CF90096C633872B7C79B48D35D73AC868C49D',
      mp3Sha256: 'B1E0D611B585760E83FC5661D287460251768D1262D08CFBE075847A074A4609',
    }),
    definition({
      cue: 'save-slot-expand',
      semanticCue: 'expand',
      volume: 0.16,
      cooldownMs: 120,
      oggSha256: '30DFDFE3F524DC66C296A4096DA50E673D5D4DDA472FDADE94A6072F413ACADF',
      mp3Sha256: '8B4B0FC8161B882AACC126C6B8E4E4F164728B4137F40A646E0F60911885287E',
    }),
    definition({
      cue: 'research-complete',
      semanticCue: 'complete',
      volume: 0.24,
      cooldownMs: 500,
      oggSha256: '5EAD4ACCC6E997AEA2C98FDB3B34469AC1AE3240041DCDF590540BDD12CC2778',
      mp3Sha256: '50C332E62DB4FFB1B08B3ED5481AC14CC0CD086309C69313A58E2540BF9A59CC',
    }),
    definition({
      cue: 'model-service-checkout',
      semanticCue: 'checkout',
      volume: 0.2,
      cooldownMs: 200,
      oggSha256: '125444D3063C42A06E069A20E3DC67A8EF07B5785CB9698F6CA049618419FC32',
      mp3Sha256: '243FB96B90487CE340AE816F843AFA0FC80B6871E73CA0A057ABAA107BDE40CC',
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
  readonly pack?: UiSoundDefinition['pack'];
  readonly cacheKeyCue?: string;
  readonly volume: number;
  readonly cooldownMs: number;
  readonly oggSha256: string;
  readonly mp3Sha256: string;
}): UiSoundDefinition {
  const pack = input.pack ?? 'zen';
  const fileBase = `${UI_SOUND_BASE_URL}/${pack}/${input.semanticCue}`;
  return Object.freeze({
    cue: input.cue,
    pack,
    semanticCue: input.semanticCue,
    key: `ui-sfx.v0.4.0.${pack}.${input.cacheKeyCue ?? input.semanticCue}`,
    volume: input.volume,
    cooldownMs: input.cooldownMs,
    sources: Object.freeze({
      ogg: Object.freeze({ url: `${fileBase}.ogg`, sha256: input.oggSha256 }),
      mp3: Object.freeze({ url: `${fileBase}.mp3`, sha256: input.mp3Sha256 }),
    }),
  });
}
