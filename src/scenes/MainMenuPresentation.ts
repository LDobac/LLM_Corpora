import type { SaveSlotDisplayModel } from '../game/domain/SaveSlotService';
import type { RuntimeAssetResolution } from '../game/assets/RuntimeAssetContract';
import { UI_SOUND_PACKAGE } from '../game/assets/UiSoundPackage';
import { BACKGROUND_MUSIC_PACKAGE } from '../game/assets/BackgroundMusicPackage';
import { MONITOR_TITLE_RETURN_TIMING } from './MonitorPresentation';

export interface AssetQualityOption {
  readonly resolution: RuntimeAssetResolution;
  readonly label: string;
  readonly active: boolean;
}

export interface MainMenuCredit {
  readonly label: string;
  readonly value: string;
}

export interface SaveSlotDeletePresentation {
  readonly label: '삭제' | '삭제 확정';
  readonly confirming: boolean;
  readonly enabled: boolean;
}

export interface SaveSlotDeleteLayout {
  readonly deleteButton: { readonly centerX: number; readonly width: number };
  readonly cancelButton: { readonly centerX: number; readonly width: number } | null;
}

export interface MainMenuEntryTransitionData {
  readonly entryFadeInDurationMs?: number;
  readonly endingStaticCarryOver?: boolean;
}

export interface MainMenuEntryPresentation {
  readonly fadeInDurationMs: number;
  readonly cameraInitialAlpha: 1;
  readonly blackCoverInitialAlpha: 0 | 1;
  readonly fullScreenStaticInitialAlpha: 0 | 1;
  readonly interfaceInitialAlpha: 0 | 1;
  readonly inputEnabledInitially: boolean;
}

export interface MainMenuTitleFadeCover {
  readonly active: boolean;
  destroy(): void;
}

const MAIN_MENU_PROJECT_NAME = 'LLM CORPORA';

export const MAIN_MENU_SECTION_HEADERS = {
  main: { kicker: 'SIMULATION CONTROL', title: '회사를 관측합니다' },
  slots: { kicker: 'SIMULATION ARCHIVE', title: '세이브 파일 선택' },
  options: { kicker: 'DISPLAY SYSTEM', title: '옵션 설정' },
  credits: { kicker: 'PRODUCTION RECORD', title: '크레딧' },
} as const;

const ASSET_QUALITY_LABELS: Readonly<Record<RuntimeAssetResolution, string>> = {
  '1x': '저사양 1× · 1280×720',
  '2x': '고사양 2× · 1920×1080',
};

const MAIN_MENU_CREDITS: readonly MainMenuCredit[] = [
  { label: 'PROJECT', value: 'LLM Corpora' },
  { label: 'RUNTIME', value: 'Phaser 4.2.1 (MIT) · Dexie 4.4.4 (Apache-2.0)' },
  { label: 'ASSET PIPELINE', value: 'Blender 5.1 (GPL-2.0-or-later) · 3D → 2D' },
  { label: 'TOOLCHAIN', value: 'TypeScript 5.9.3 (Apache-2.0) · Vite 7.3.6 (MIT)' },
  {
    label: 'SFX',
    value: `${UI_SOUND_PACKAGE.library} ${UI_SOUND_PACKAGE.version} (${UI_SOUND_PACKAGE.license})`,
  },
  {
    label: 'BGM',
    value: `${BACKGROUND_MUSIC_PACKAGE.title} (${BACKGROUND_MUSIC_PACKAGE.variant}) · ${BACKGROUND_MUSIC_PACKAGE.author} (${BACKGROUND_MUSIC_PACKAGE.license})`,
  },
];

const SLOT_STATUS_LABELS: Readonly<Record<SaveSlotDisplayModel['status'], string>> = {
  empty: '새 게임',
  active: '진행 중',
  'bankruptcy-pending': '파산 대응 대기',
  ending: '엔딩 연출 중',
  completed: '완료됨',
  bankrupt: '파산',
};

export function createMainMenuEntryPresentation(
  data: MainMenuEntryTransitionData = {},
): MainMenuEntryPresentation {
  const endingStaticCarryOver = data.endingStaticCarryOver === true;
  const fadeInDurationMs = endingStaticCarryOver
    ? MONITOR_TITLE_RETURN_TIMING.zoomOutDurationMs + MONITOR_TITLE_RETURN_TIMING.interfaceFadeInDurationMs
    : data.entryFadeInDurationMs ?? 0;
  if (!Number.isFinite(fadeInDurationMs) || fadeInDurationMs < 0) {
    throw new Error('Main menu fade-in duration must be a non-negative finite number.');
  }
  const fadeInActive = fadeInDurationMs > 0;
  return {
    fadeInDurationMs,
    cameraInitialAlpha: 1,
    blackCoverInitialAlpha: fadeInActive && !endingStaticCarryOver ? 1 : 0,
    fullScreenStaticInitialAlpha: 0,
    interfaceInitialAlpha: endingStaticCarryOver ? 0 : 1,
    inputEnabledInitially: !fadeInActive,
  };
}

export function disposeMainMenuTitleFadeCover(
  cover: MainMenuTitleFadeCover | undefined,
  killTweensOf: (target: object) => void,
): void {
  if (cover === undefined) return;
  killTweensOf(cover);
  if (cover.active) cover.destroy();
}

export function getSaveSlotLabel(slot: SaveSlotDisplayModel): string {
  const number = slot.id.slice('slot-'.length);
  const statusLabel = `세이브 파일 ${number} · ${SLOT_STATUS_LABELS[slot.status]}`;
  return slot.status === 'empty' ? statusLabel : `${statusLabel} · ${slot.currentDay}일차`;
}

export function isSaveSlotSelectable(slot: SaveSlotDisplayModel): boolean {
  return slot.status !== 'completed' && slot.status !== 'bankrupt';
}

export function getSaveSlotDeletePresentation(
  slot: SaveSlotDisplayModel,
  confirmingDeleteSlotId: SaveSlotDisplayModel['id'] | null,
  busy: boolean,
): SaveSlotDeletePresentation | null {
  if (slot.status === 'empty') return null;
  const confirming = confirmingDeleteSlotId === slot.id;
  return {
    label: confirming ? '삭제 확정' : '삭제',
    confirming,
    enabled: !busy,
  };
}

export function getSaveSlotDeleteLayout(confirming: boolean): SaveSlotDeleteLayout {
  return {
    deleteButton: { centerX: 955, width: 170 },
    cancelButton: confirming ? { centerX: 820, width: 80 } : null,
  };
}

export function getMainMenuProjectName(): string {
  return MAIN_MENU_PROJECT_NAME;
}

export function getAssetQualityOptions(activeResolution: RuntimeAssetResolution): readonly AssetQualityOption[] {
  return (['1x', '2x'] as const).map((resolution) => ({
    resolution,
    label: ASSET_QUALITY_LABELS[resolution],
    active: resolution === activeResolution,
  }));
}

export function getMainMenuCredits(): readonly MainMenuCredit[] {
  return MAIN_MENU_CREDITS;
}
