import type { SaveSlotDisplayModel } from '../game/domain/SaveSlotService';
import type { RuntimeAssetResolution } from '../game/assets/RuntimeAssetContract';

export interface AssetQualityOption {
  readonly resolution: RuntimeAssetResolution;
  readonly label: string;
  readonly active: boolean;
}

export interface MainMenuCredit {
  readonly label: string;
  readonly value: string;
}

const MAIN_MENU_PROJECT_NAME = 'LLM CORPORA';

const ASSET_QUALITY_LABELS: Readonly<Record<RuntimeAssetResolution, string>> = {
  '1x': '표준 1×',
  '2x': '고해상도 2×',
};

const MAIN_MENU_CREDITS: readonly MainMenuCredit[] = [
  { label: 'PROJECT', value: 'LLM Corpora' },
  { label: 'ENGINE', value: 'Phaser 4.2.1' },
  { label: 'ASSET PIPELINE', value: 'Blender 5.1 · 3D → 2D' },
  { label: 'TOOLCHAIN', value: 'TypeScript · Vite' },
  { label: 'INTERFACE', value: 'Procedural code-native UI' },
];

const SLOT_STATUS_LABELS: Readonly<Record<SaveSlotDisplayModel['status'], string>> = {
  empty: '새 게임',
  active: '진행 중',
  ending: '엔딩 연출 중',
  completed: '완료됨',
  bankrupt: '파산',
};

export function getSaveSlotLabel(slot: SaveSlotDisplayModel): string {
  const number = slot.id.slice('slot-'.length);
  return `세이브 파일 ${number} · ${SLOT_STATUS_LABELS[slot.status]}`;
}

export function isSaveSlotSelectable(slot: SaveSlotDisplayModel): boolean {
  return slot.status !== 'completed' && slot.status !== 'bankrupt';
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
