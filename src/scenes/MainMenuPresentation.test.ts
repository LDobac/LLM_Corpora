import { describe, expect, it, vi } from 'vitest';
import {
  MAIN_MENU_SECTION_HEADERS,
  createMainMenuEntryPresentation,
  disposeMainMenuTitleFadeCover,
  getAssetQualityOptions,
  getMainMenuCredits,
  getMainMenuProjectName,
  getSaveSlotLabel,
  getSaveSlotDeletePresentation,
  getSaveSlotDeleteLayout,
  isSaveSlotSelectable,
} from './MainMenuPresentation';

describe('main menu presentation', () => {
  it('uses title-only section headers without redundant descriptions', () => {
    expect(MAIN_MENU_SECTION_HEADERS).toEqual({
      main: { kicker: 'SIMULATION CONTROL', title: '회사를 관측합니다' },
      slots: { kicker: 'SIMULATION ARCHIVE', title: '세이브 파일 선택' },
      options: { kicker: 'DISPLAY SYSTEM', title: '옵션 설정' },
      credits: { kicker: 'PRODUCTION RECORD', title: '크레딧' },
    });
    expect(Object.values(MAIN_MENU_SECTION_HEADERS).every((header) => !('description' in header))).toBe(true);
  });

  it('cleans the title fade cover without requiring a camera that Phaser may already have released', () => {
    const killTweensOf = vi.fn();
    const destroy = vi.fn();
    const cover = { active: true, destroy };

    expect(() => disposeMainMenuTitleFadeCover(cover, killTweensOf)).not.toThrow();
    expect(killTweensOf).toHaveBeenCalledWith(cover);
    expect(destroy).toHaveBeenCalledOnce();
    expect(() => disposeMainMenuTitleFadeCover(undefined, killTweensOf)).not.toThrow();
  });

  it('keeps the title rendered under an opaque black cover while the accepted 3000ms fade-in gates input', () => {
    expect(createMainMenuEntryPresentation({
      entryFadeInDurationMs: 3_000,
    })).toEqual({
      fadeInDurationMs: 3_000,
      cameraInitialAlpha: 1,
      blackCoverInitialAlpha: 1,
      fullScreenStaticInitialAlpha: 0,
      interfaceInitialAlpha: 1,
      inputEnabledInitially: false,
    });
    expect(createMainMenuEntryPresentation()).toEqual({
      fadeInDurationMs: 0,
      cameraInitialAlpha: 1,
      blackCoverInitialAlpha: 0,
      fullScreenStaticInitialAlpha: 0,
      interfaceInitialAlpha: 1,
      inputEnabledInitially: true,
    });
  });

  it('keeps menu UI hidden and input gated throughout the ending-to-title monitor return', () => {
    expect(createMainMenuEntryPresentation({ endingStaticCarryOver: true })).toEqual({
      fadeInDurationMs: 5_500,
      cameraInitialAlpha: 1,
      blackCoverInitialAlpha: 0,
      fullScreenStaticInitialAlpha: 0,
      interfaceInitialAlpha: 0,
      inputEnabledInitially: false,
    });
  });

  it('labels all fixed save slots and exposes only resumable states as selectable', () => {
    expect(getSaveSlotLabel({ id: 'slot-1', status: 'empty' })).toBe('세이브 파일 1 · 새 게임');
    expect(getSaveSlotLabel({ id: 'slot-2', status: 'active', currentDay: 12, lastSavedAt: 100 })).toBe('세이브 파일 2 · 진행 중 · 12일차');
    expect(getSaveSlotLabel({ id: 'slot-3', status: 'ending', currentDay: 485, lastSavedAt: 100 })).toBe('세이브 파일 3 · 엔딩 연출 중 · 485일차');
    expect(getSaveSlotLabel({ id: 'slot-1', status: 'bankruptcy-pending', currentDay: 7, lastSavedAt: 100 }))
      .toBe('세이브 파일 1 · 파산 대응 대기 · 7일차');
    expect(isSaveSlotSelectable({ id: 'slot-1', status: 'completed', currentDay: 1, lastSavedAt: 100 })).toBe(false);
    expect(isSaveSlotSelectable({ id: 'slot-2', status: 'bankrupt', currentDay: 1, lastSavedAt: 100 })).toBe(false);
    expect(isSaveSlotSelectable({ id: 'slot-3', status: 'active', currentDay: 1, lastSavedAt: 100 })).toBe(true);
    expect(isSaveSlotSelectable({ id: 'slot-1', status: 'bankruptcy-pending', currentDay: 1, lastSavedAt: 100 })).toBe(true);
  });

  it('presents the approved project identity', () => {
    expect(getMainMenuProjectName()).toBe('LLM CORPORA');
  });

  it('labels both runtime quality tiers and marks the active session tier', () => {
    expect(getAssetQualityOptions('1x')).toEqual([
      { resolution: '1x', label: '저사양 1× · 1280×720', active: true },
      { resolution: '2x', label: '고사양 2× · 1920×1080', active: false },
    ]);
    expect(getAssetQualityOptions('2x')).toEqual([
      { resolution: '1x', label: '저사양 1× · 1280×720', active: false },
      { resolution: '2x', label: '고사양 2× · 1920×1080', active: true },
    ]);
  });

  it('omits the interface self-credit and presents factual third-party licenses', () => {
    expect(getMainMenuCredits()).toEqual([
      { label: 'PROJECT', value: 'LLM Corpora' },
      { label: 'RUNTIME', value: 'Phaser 4.2.1 (MIT) · Dexie 4.4.4 (Apache-2.0)' },
      { label: 'ASSET PIPELINE', value: 'Blender 5.1 (GPL-2.0-or-later) · 3D → 2D' },
      { label: 'TOOLCHAIN', value: 'TypeScript 5.9.3 (Apache-2.0) · Vite 7.3.6 (MIT)' },
      { label: 'SFX', value: 'UI SFX 0.4.0 (CC0-1.0)' },
      { label: 'BGM', value: 'Singularity (Calm) · Vitalezzz (CC0-1.0)' },
    ]);
  });

  it('offers deletion for every occupied status and changes only the armed slot to explicit confirmation', () => {
    expect(getSaveSlotDeletePresentation({ id: 'slot-1', status: 'empty' }, null, false)).toBeNull();
    expect(getSaveSlotDeletePresentation({ id: 'slot-1', status: 'active', currentDay: 1, lastSavedAt: 100 }, null, false)).toEqual({
      label: '삭제', confirming: false, enabled: true,
    });
    expect(getSaveSlotDeletePresentation({ id: 'slot-2', status: 'ending', currentDay: 1, lastSavedAt: 100 }, 'slot-2', false)).toEqual({
      label: '삭제 확정', confirming: true, enabled: true,
    });
    expect(getSaveSlotDeletePresentation({ id: 'slot-2', status: 'completed', currentDay: 1, lastSavedAt: 100 }, 'slot-1', true)).toEqual({
      label: '삭제', confirming: false, enabled: false,
    });
    expect(getSaveSlotDeletePresentation({ id: 'slot-3', status: 'bankrupt', currentDay: 1, lastSavedAt: 100 }, null, false)).not.toBeNull();
  });

  it('keeps delete confirmation under the same pointer and places cancel in the adjacent gap', () => {
    expect(getSaveSlotDeleteLayout(false)).toEqual({
      deleteButton: { centerX: 955, width: 170 },
      cancelButton: null,
    });
    expect(getSaveSlotDeleteLayout(true)).toEqual({
      deleteButton: { centerX: 955, width: 170 },
      cancelButton: { centerX: 820, width: 80 },
    });
  });
});
