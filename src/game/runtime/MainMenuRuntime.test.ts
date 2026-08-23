import { describe, expect, it } from 'vitest';
import { createCashState } from '../domain/Cash';
import { createInitialGameState } from '../domain/GameState';
import { InMemorySaveRepository } from '../testing/InMemorySaveRepository';
import { createFixedDomainDependencies } from '../testing/builders';
import { createMainMenuRuntime } from './MainMenuRuntime';

describe('createMainMenuRuntime', () => {
  it('opens the three-slot selector and creates a new game in an empty selected slot', async () => {
    const repository = new InMemorySaveRepository();
    const runtime = createMainMenuRuntime(repository, createFixedDomainDependencies({ now: 1_234 }));

    expect(runtime.getDisplayModel()).toEqual({ screen: 'main', busy: false, slots: [], message: null, confirmingDeleteSlotId: null });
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
    });

    const selected = await runtime.selectSaveSlot('slot-2');

    expect(selected).toEqual({ ok: true, slotId: 'slot-2', state: expect.objectContaining({ cash: { current: 1_500, history: [] } }) });
    expect(await repository.loadSlot('slot-2')).toEqual({
      state: expect.objectContaining({ cash: { current: 1_500, history: [] } }),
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
    });
  });
});
