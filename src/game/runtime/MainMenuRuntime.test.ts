import { describe, expect, it, vi } from 'vitest';
import { createCashState } from '../domain/Cash';
import { createInitialGameState } from '../domain/GameState';
import { DEFAULT_PLAYER_SETTINGS, type PlayerSettings } from '../domain/PlayerSettings';
import { InMemorySaveRepository } from '../testing/InMemorySaveRepository';
import { createFixedDomainDependencies } from '../testing/builders';
import { createMainMenuRuntime } from './MainMenuRuntime';

describe('createMainMenuRuntime', () => {
  it('opens the three-slot selector and creates a new game in an empty selected slot', async () => {
    const repository = new InMemorySaveRepository();
    const runtime = createMainMenuRuntime(repository, createFixedDomainDependencies({ now: 1_234 }));

    expect(runtime.getDisplayModel()).toEqual({
      screen: 'main',
      busy: false,
      slots: [],
      message: null,
      confirmingDeleteSlotId: null,
      masterVolume: 1,
      bgmVolume: 1,
      sfxVolume: 1,
      soundVolumeMessage: null,
    });
    await runtime.openSaveSlots();
    expect(runtime.getDisplayModel()).toEqual({
      screen: 'slots',
      busy: false,
      slots: [
        { id: 'slot-1', status: 'empty' },
        { id: 'slot-2', status: 'empty' },
        { id: 'slot-3', status: 'empty' },
      ],
      message: null,
      confirmingDeleteSlotId: null,
      masterVolume: 1,
      bgmVolume: 1,
      sfxVolume: 1,
      soundVolumeMessage: null,
    });

    const selected = await runtime.selectSaveSlot('slot-2');

    expect(selected).toEqual({ ok: true, slotId: 'slot-2', state: expect.objectContaining({ cash: { current: 1_100, history: [] } }) });
    expect(await repository.loadSlot('slot-2')).toEqual({
      state: expect.objectContaining({ cash: { current: 1_100, history: [] } }),
      lastSavedAt: 1_234,
    });
  });

  it('loads the selected occupied slot and rejects completed or bankrupt slots', async () => {
    const repository = new InMemorySaveRepository();
    await repository.saveSlot('slot-1', { ...createInitialGameState(), cash: createCashState(900) }, 100);
    await repository.saveSlot('slot-2', { ...createInitialGameState(), status: 'completed', endReason: 'singularity' }, 200);
    await repository.saveSlot('slot-3', { ...createInitialGameState(), status: 'bankrupt', endReason: 'bankruptcy' }, 300);
    const runtime = createMainMenuRuntime(repository, createFixedDomainDependencies());

    await runtime.openSaveSlots();
    expect(await runtime.selectSaveSlot('slot-1')).toEqual({
      ok: true,
      slotId: 'slot-1',
      state: expect.objectContaining({ cash: { current: 900, history: [] } }),
    });
    expect(await runtime.selectSaveSlot('slot-2')).toEqual({ ok: false, reason: 'game-over' });
    expect(await runtime.selectSaveSlot('slot-3')).toEqual({ ok: false, reason: 'game-over' });
  });

  it('loads a pending bankruptcy slot so its decision presentation can resume', async () => {
    const initial = createInitialGameState();
    const pending = {
      ...initial,
      status: 'bankruptcy-pending' as const,
      time: { ...initial.time, speed: 0 as const },
      economy: {
        ...initial.economy,
        bankruptcy: {
          reason: 'monthly-upkeep' as const,
          date: { year: 2026, month: 1, day: 4, weekday: 'sunday' as const },
          amountDue: 3_000,
        },
      },
    };
    const repository = new InMemorySaveRepository();
    await repository.saveSlot('slot-1', pending, 100);
    const runtime = createMainMenuRuntime(repository, createFixedDomainDependencies());

    await runtime.openSaveSlots();
    expect(await runtime.selectSaveSlot('slot-1')).toEqual({ ok: true, slotId: 'slot-1', state: pending });
  });

  it('opens options and credits screens and returns to the main menu', () => {
    const runtime = createMainMenuRuntime(new InMemorySaveRepository(), createFixedDomainDependencies());

    runtime.openOptions();
    expect(runtime.getDisplayModel().screen).toBe('options');
    runtime.backToMain();
    expect(runtime.getDisplayModel().screen).toBe('main');
    runtime.openCredits();
    expect(runtime.getDisplayModel().screen).toBe('credits');
    runtime.backToMain();
    expect(runtime.getDisplayModel().screen).toBe('main');
  });

  it('prevents duplicate slot selection while repository work is in progress', async () => {
    const repository = new InMemorySaveRepository();
    const runtime = createMainMenuRuntime(repository, createFixedDomainDependencies());
    await runtime.openSaveSlots();

    const first = runtime.selectSaveSlot('slot-1');
    const duplicate = await runtime.selectSaveSlot('slot-1');

    expect(duplicate).toEqual({ ok: false, reason: 'busy' });
    expect(await first).toEqual(expect.objectContaining({ ok: true, slotId: 'slot-1' }));
  });

  it('requires two explicit actions on the same occupied slot, deletes completed games, and refreshes all slots', async () => {
    const repository = new InMemorySaveRepository();
    await repository.saveSlot('slot-1', createInitialGameState(), 100);
    await repository.saveSlot('slot-2', { ...createInitialGameState(), status: 'completed', endReason: 'singularity' }, 200);
    await repository.saveSlot('slot-3', { ...createInitialGameState(), status: 'bankrupt', endReason: 'bankruptcy' }, 300);
    const runtime = createMainMenuRuntime(repository, createFixedDomainDependencies());
    await runtime.openSaveSlots();

    expect(runtime.requestDeleteSaveSlot('slot-2')).toEqual({ ok: true });
    expect(runtime.getDisplayModel()).toMatchObject({ confirmingDeleteSlotId: 'slot-2', busy: false });
    expect(await runtime.confirmDeleteSaveSlot('slot-3')).toEqual({ ok: false, reason: 'confirmation-required' });
    expect(await repository.loadSlot('slot-2')).not.toBeNull();

    runtime.cancelDeleteSaveSlot('slot-3');
    expect(runtime.getDisplayModel().confirmingDeleteSlotId).toBe('slot-2');
    runtime.cancelDeleteSaveSlot('slot-2');
    expect(runtime.getDisplayModel()).toMatchObject({ screen: 'slots', confirmingDeleteSlotId: null });
    expect(await runtime.confirmDeleteSaveSlot('slot-2')).toEqual({ ok: false, reason: 'confirmation-required' });
    expect(runtime.requestDeleteSaveSlot('slot-2')).toEqual({ ok: true });

    expect(await runtime.confirmDeleteSaveSlot('slot-2')).toEqual({ ok: true });
    expect(runtime.getDisplayModel()).toEqual({
      screen: 'slots',
      busy: false,
      slots: [
        { id: 'slot-1', status: 'active', currentDay: 1, lastSavedAt: 100 },
        { id: 'slot-2', status: 'empty' },
        { id: 'slot-3', status: 'bankrupt', currentDay: 1, lastSavedAt: 300 },
      ],
      message: '세이브 파일 2를 삭제했습니다.',
      confirmingDeleteSlotId: null,
      masterVolume: 1,
      bgmVolume: 1,
      sfxVolume: 1,
      soundVolumeMessage: null,
    });

    expect(runtime.requestDeleteSaveSlot('slot-3')).toEqual({ ok: true });
    expect(await runtime.confirmDeleteSaveSlot('slot-3')).toEqual({ ok: true });
    expect(await repository.loadSlot('slot-3')).toBeNull();
  });

  it('blocks duplicate deletion while busy and keeps confirmation armed after a failure so it can be retried', async () => {
    class RetryDeleteRepository extends InMemorySaveRepository {
      attempts = 0;

      override async deleteSlot(slotId: 'slot-1' | 'slot-2' | 'slot-3'): Promise<void> {
        this.attempts += 1;
        await Promise.resolve();
        if (this.attempts === 1) throw new Error('delete failed');
        await super.deleteSlot(slotId);
      }
    }
    const repository = new RetryDeleteRepository();
    await repository.saveSlot('slot-1', createInitialGameState(), 100);
    const runtime = createMainMenuRuntime(repository, createFixedDomainDependencies());
    await runtime.openSaveSlots();
    runtime.requestDeleteSaveSlot('slot-1');

    const failed = runtime.confirmDeleteSaveSlot('slot-1');
    expect(await runtime.confirmDeleteSaveSlot('slot-1')).toEqual({ ok: false, reason: 'busy' });
    expect(await failed).toEqual({ ok: false, reason: 'delete-failed' });
    expect(runtime.getDisplayModel()).toMatchObject({
      busy: false,
      confirmingDeleteSlotId: 'slot-1',
      message: '삭제하지 못했습니다. 같은 슬롯에서 다시 시도해 주세요.',
    });

    expect(await runtime.confirmDeleteSaveSlot('slot-1')).toEqual({ ok: true });
    expect(await repository.loadSlot('slot-1')).toBeNull();
  });

  it('keeps a successfully deleted slot empty and clears confirmation when the follow-up refresh fails', async () => {
    class RefreshFailureAfterDeleteRepository extends InMemorySaveRepository {
      private failNextLoad = false;

      override async deleteSlot(slotId: 'slot-1' | 'slot-2' | 'slot-3'): Promise<void> {
        await super.deleteSlot(slotId);
        this.failNextLoad = true;
      }

      override async loadSlot(slotId: 'slot-1' | 'slot-2' | 'slot-3') {
        if (this.failNextLoad) {
          this.failNextLoad = false;
          throw new Error('refresh failed');
        }
        return super.loadSlot(slotId);
      }
    }
    const repository = new RefreshFailureAfterDeleteRepository();
    await repository.saveSlot('slot-1', createInitialGameState(), 100);
    await repository.saveSlot('slot-2', createInitialGameState(), 200);
    const runtime = createMainMenuRuntime(repository, createFixedDomainDependencies());
    await runtime.openSaveSlots();
    runtime.requestDeleteSaveSlot('slot-2');

    expect(await runtime.confirmDeleteSaveSlot('slot-2')).toEqual({ ok: true });
    expect(await repository.loadSlot('slot-2')).toBeNull();
    expect(runtime.getDisplayModel()).toEqual({
      screen: 'slots',
      busy: false,
      slots: [
        { id: 'slot-1', status: 'active', currentDay: 1, lastSavedAt: 100 },
        { id: 'slot-2', status: 'empty' },
        { id: 'slot-3', status: 'empty' },
      ],
      message: '세이브 파일 2는 삭제됐지만 슬롯 목록을 새로 불러오지 못했습니다. 슬롯 화면을 다시 열어 주세요.',
      confirmingDeleteSlotId: null,
      masterVolume: 1,
      bgmVolume: 1,
      sfxVolume: 1,
      soundVolumeMessage: null,
    });
  });

  it('loads all player-wide audio channel volumes during initialization', async () => {
    const repository = new InMemorySaveRepository();
    await repository.savePlayerSettings({
      ...DEFAULT_PLAYER_SETTINGS,
      masterVolume: 0.35,
      bgmVolume: 0.45,
      sfxVolume: 0.55,
      tutorialCompleted: true,
    });
    const runtime = createMainMenuRuntime(repository, createFixedDomainDependencies());

    await runtime.initialize();

    expect(runtime.getDisplayModel()).toMatchObject({
      masterVolume: 0.35,
      bgmVolume: 0.45,
      sfxVolume: 0.55,
    });
  });

  it('updates one audio channel immediately and persists the complete player settings', async () => {
    class DeferredSettingsRepository extends InMemorySaveRepository {
      savedSettings: PlayerSettings | null = null;
      releaseSave: (() => void) | null = null;

      override async updatePlayerSettings(
        updater: (settings: PlayerSettings) => PlayerSettings,
      ): Promise<PlayerSettings> {
        const settings = updater(await this.loadPlayerSettings());
        this.savedSettings = settings;
        await new Promise<void>((resolve) => { this.releaseSave = resolve; });
        await super.savePlayerSettings(settings);
        return settings;
      }
    }
    const repository = new DeferredSettingsRepository();
    await InMemorySaveRepository.prototype.savePlayerSettings.call(repository, {
      ...DEFAULT_PLAYER_SETTINGS,
      tutorialCompleted: true,
      promotionTutorial: { status: 'completed' },
    });
    const runtime = createMainMenuRuntime(repository, createFixedDomainDependencies());
    await runtime.initialize();

    const saving = runtime.setAudioVolume('bgm', 0.4);

    expect(runtime.getDisplayModel()).toMatchObject({ masterVolume: 1, bgmVolume: 0.4, sfxVolume: 1 });
    await vi.waitFor(() => {
      expect(repository.savedSettings).toEqual({
        ...DEFAULT_PLAYER_SETTINGS,
        tutorialCompleted: true,
        promotionTutorial: { status: 'completed' },
        bgmVolume: 0.4,
      });
    });
    repository.releaseSave?.();
    await saving;
    await expect(repository.loadPlayerSettings()).resolves.toEqual(repository.savedSettings);
  });

  it('serializes saves across channels so every latest value is preserved', async () => {
    class OrderedSettingsRepository extends InMemorySaveRepository {
      readonly startedSettings: PlayerSettings[] = [];
      readonly releases: Array<() => void> = [];

      override async updatePlayerSettings(
        updater: (settings: PlayerSettings) => PlayerSettings,
      ): Promise<PlayerSettings> {
        const settings = updater(await this.loadPlayerSettings());
        this.startedSettings.push(settings);
        await new Promise<void>((resolve) => { this.releases.push(resolve); });
        await super.savePlayerSettings(settings);
        return settings;
      }
    }
    const repository = new OrderedSettingsRepository();
    const runtime = createMainMenuRuntime(repository, createFixedDomainDependencies());
    await runtime.initialize();

    const masterSave = runtime.setAudioVolume('master', 0.2);
    const bgmSave = runtime.setAudioVolume('bgm', 0.4);
    const sfxSave = runtime.setAudioVolume('sfx', 0.8);

    expect(runtime.getDisplayModel()).toMatchObject({ masterVolume: 0.2, bgmVolume: 0.4, sfxVolume: 0.8 });
    await vi.waitFor(() => { expect(repository.startedSettings).toHaveLength(1); });
    repository.releases[0]?.();
    await masterSave;
    await vi.waitFor(() => { expect(repository.startedSettings).toHaveLength(2); });
    repository.releases[1]?.();
    await bgmSave;
    await vi.waitFor(() => { expect(repository.startedSettings).toHaveLength(3); });
    repository.releases[2]?.();
    await sfxSave;

    await expect(repository.loadPlayerSettings()).resolves.toMatchObject({
      masterVolume: 0.2,
      bgmVolume: 0.4,
      sfxVolume: 0.8,
    });
  });

  it('does not notify or save when the selected audio channel is unchanged', async () => {
    class CountingSettingsRepository extends InMemorySaveRepository {
      saves = 0;

      override async updatePlayerSettings(
        updater: (settings: PlayerSettings) => PlayerSettings,
      ): Promise<PlayerSettings> {
        this.saves += 1;
        return super.updatePlayerSettings(updater);
      }
    }
    const repository = new CountingSettingsRepository();
    const runtime = createMainMenuRuntime(repository, createFixedDomainDependencies());
    await runtime.initialize();
    let notifications = 0;
    runtime.subscribe(() => { notifications += 1; });

    await runtime.setAudioVolume('sfx', 1);

    expect(repository.saves).toBe(0);
    expect(notifications).toBe(0);
  });

  it('preserves loaded channels when one channel changes before explicit initialization completes', async () => {
    const repository = new InMemorySaveRepository();
    await repository.savePlayerSettings({
      ...DEFAULT_PLAYER_SETTINGS,
      masterVolume: 0.65,
      bgmVolume: 0.55,
      sfxVolume: 0.45,
      tutorialCompleted: true,
      promotionTutorial: { status: 'completed' },
    });
    const runtime = createMainMenuRuntime(repository, createFixedDomainDependencies());

    const saving = runtime.setAudioVolume('bgm', 0.25);

    expect(runtime.getDisplayModel().bgmVolume).toBe(0.25);
    await saving;
    await expect(repository.loadPlayerSettings()).resolves.toEqual({
      ...DEFAULT_PLAYER_SETTINGS,
      masterVolume: 0.65,
      bgmVolume: 0.25,
      sfxVolume: 0.45,
      tutorialCompleted: true,
      promotionTutorial: { status: 'completed' },
    });
    expect(runtime.getDisplayModel()).toMatchObject({ masterVolume: 0.65, bgmVolume: 0.25, sfxVolume: 0.45 });
  });

  it('preserves settings written by another runtime when atomically changing one channel', async () => {
    const repository = new InMemorySaveRepository();
    const runtime = createMainMenuRuntime(repository, createFixedDomainDependencies());
    await runtime.initialize();
    await repository.savePlayerSettings({
      ...DEFAULT_PLAYER_SETTINGS,
      sfxVolume: 0.31,
      tutorialCompleted: true,
      promotionTutorial: { status: 'completed' },
    });

    await runtime.setAudioVolume('master', 0.46);

    await expect(repository.loadPlayerSettings()).resolves.toEqual({
      ...DEFAULT_PLAYER_SETTINGS,
      masterVolume: 0.46,
      sfxVolume: 0.31,
      tutorialCompleted: true,
      promotionTutorial: { status: 'completed' },
    });
  });

  it('rolls back only a failed channel while preserving another pending channel', async () => {
    class FailFirstThenDeferRepository extends InMemorySaveRepository {
      attempts = 0;
      releaseSecond: (() => void) | null = null;

      override async updatePlayerSettings(
        updater: (settings: PlayerSettings) => PlayerSettings,
      ): Promise<PlayerSettings> {
        this.attempts += 1;
        if (this.attempts === 1) throw new Error('save failed');
        const settings = updater(await this.loadPlayerSettings());
        await new Promise<void>((resolve) => { this.releaseSecond = resolve; });
        await super.savePlayerSettings(settings);
        return settings;
      }
    }
    const repository = new FailFirstThenDeferRepository();
    await repository.savePlayerSettings({
      ...DEFAULT_PLAYER_SETTINGS,
      masterVolume: 0.6,
      bgmVolume: 0.7,
    });
    const runtime = createMainMenuRuntime(repository, createFixedDomainDependencies());
    await runtime.initialize();

    const failedMaster = runtime.setAudioVolume('master', 0.2);
    const pendingBgm = runtime.setAudioVolume('bgm', 0.3);
    await failedMaster;

    expect(runtime.getDisplayModel()).toMatchObject({
      masterVolume: 0.6,
      bgmVolume: 0.3,
      sfxVolume: 1,
      soundVolumeMessage: '사운드 설정을 저장하지 못했습니다. 이전 볼륨으로 되돌렸습니다.',
    });
    await vi.waitFor(() => { expect(repository.releaseSecond).not.toBeNull(); });
    repository.releaseSecond?.();
    await pendingBgm;
    expect(runtime.getDisplayModel()).toMatchObject({ masterVolume: 0.6, bgmVolume: 0.3, soundVolumeMessage: null });
  });

  it('does not roll back a newer pending revision of the same channel when an older save fails', async () => {
    class DeferredFailureRepository extends InMemorySaveRepository {
      calls = 0;
      rejectFirst: (() => void) | null = null;
      releaseSecond: (() => void) | null = null;

      override async updatePlayerSettings(
        updater: (settings: PlayerSettings) => PlayerSettings,
      ): Promise<PlayerSettings> {
        this.calls += 1;
        if (this.calls === 1) {
          await new Promise<void>((_resolve, reject) => {
            this.rejectFirst = () => reject(new Error('first save failed'));
          });
        } else {
          await new Promise<void>((resolve) => { this.releaseSecond = resolve; });
        }
        return super.updatePlayerSettings(updater);
      }
    }
    const repository = new DeferredFailureRepository();
    const runtime = createMainMenuRuntime(repository, createFixedDomainDependencies());
    await runtime.initialize();

    const firstSave = runtime.setAudioVolume('sfx', 0.2);
    const secondSave = runtime.setAudioVolume('sfx', 0.8);
    await Promise.resolve();
    repository.rejectFirst?.();
    await firstSave;
    await Promise.resolve();

    expect(repository.calls).toBe(2);
    expect(runtime.getDisplayModel()).toMatchObject({ sfxVolume: 0.8, soundVolumeMessage: null });
    repository.releaseSecond?.();
    await secondSave;
    await expect(repository.loadPlayerSettings()).resolves.toMatchObject({ sfxVolume: 0.8 });
  });

  it('handles an initial settings load failure and can later save one channel atomically', async () => {
    class FailFirstSettingsLoadRepository extends InMemorySaveRepository {
      loadAttempts = 0;

      override async loadPlayerSettings(): Promise<PlayerSettings> {
        this.loadAttempts += 1;
        if (this.loadAttempts === 1) throw new Error('load failed');
        return super.loadPlayerSettings();
      }
    }
    const repository = new FailFirstSettingsLoadRepository();
    await repository.savePlayerSettings({
      ...DEFAULT_PLAYER_SETTINGS,
      bgmVolume: 0.7,
      tutorialCompleted: true,
    });
    const runtime = createMainMenuRuntime(repository, createFixedDomainDependencies());

    await expect(runtime.initialize()).resolves.toBeUndefined();
    expect(runtime.getDisplayModel()).toMatchObject({
      masterVolume: 1,
      bgmVolume: 1,
      sfxVolume: 1,
      soundVolumeMessage: '사운드 설정을 불러오지 못했습니다. 기본 볼륨을 사용합니다.',
    });

    await runtime.setAudioVolume('bgm', 0.3);

    expect(runtime.getDisplayModel()).toMatchObject({ bgmVolume: 0.3, soundVolumeMessage: null });
    await expect(repository.loadPlayerSettings()).resolves.toEqual({
      ...DEFAULT_PLAYER_SETTINGS,
      bgmVolume: 0.3,
      tutorialCompleted: true,
    });
  });
});
