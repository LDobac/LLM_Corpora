import { describe, expect, it } from 'vitest';
import {
  getAssetQualityOptions,
  getMainMenuCredits,
  getMainMenuProjectName,
  getSaveSlotLabel,
  isSaveSlotSelectable,
} from './MainMenuPresentation';

describe('main menu presentation', () => {
  it('labels all fixed save slots and exposes only resumable states as selectable', () => {
    expect(getSaveSlotLabel({ id: 'slot-1', status: 'empty' })).toBe('세이브 파일 1 · 새 게임');
    expect(getSaveSlotLabel({ id: 'slot-2', status: 'active', lastSavedAt: 100 })).toBe('세이브 파일 2 · 진행 중');
    expect(getSaveSlotLabel({ id: 'slot-3', status: 'ending', lastSavedAt: 100 })).toBe('세이브 파일 3 · 엔딩 연출 중');
    expect(isSaveSlotSelectable({ id: 'slot-1', status: 'completed' })).toBe(false);
    expect(isSaveSlotSelectable({ id: 'slot-2', status: 'bankrupt' })).toBe(false);
    expect(isSaveSlotSelectable({ id: 'slot-3', status: 'active' })).toBe(true);
  });

  it('presents the approved project identity', () => {
    expect(getMainMenuProjectName()).toBe('LLM CORPORA');
  });

  it('labels both runtime quality tiers and marks the active session tier', () => {
    expect(getAssetQualityOptions('1x')).toEqual([
      { resolution: '1x', label: '표준 1×', active: true },
      { resolution: '2x', label: '고해상도 2×', active: false },
    ]);
    expect(getAssetQualityOptions('2x')).toEqual([
      { resolution: '1x', label: '표준 1×', active: false },
      { resolution: '2x', label: '고해상도 2×', active: true },
    ]);
  });

  it('exposes concise credits without inventing contributors', () => {
    expect(getMainMenuCredits()).toEqual([
      { label: 'PROJECT', value: 'LLM Corpora' },
      { label: 'ENGINE', value: 'Phaser 4.2.1' },
      { label: 'ASSET PIPELINE', value: 'Blender 5.1 · 3D → 2D' },
      { label: 'TOOLCHAIN', value: 'TypeScript · Vite' },
      { label: 'INTERFACE', value: 'Procedural code-native UI' },
    ]);
  });
});
