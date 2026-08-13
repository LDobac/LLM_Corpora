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

    expect(runtime.getDisplayModel()).toEqual({ screen: 'main', busy: false, slots: [], message: null });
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

  it('shows placeholder options and credits screens and returns to the main menu', () => {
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
});
