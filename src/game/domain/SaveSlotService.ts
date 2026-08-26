import { createInitialGameState, type GameState } from './GameState';
import { GAME_HOURS_PER_DAY } from './GameTime';
import type { DomainDependencies } from './DomainDependencies';
import { assertSaveSlotId, SAVE_SLOT_IDS, type SaveSlotId } from './SaveSlots';
import type { SaveRepository } from '../persistence/SaveRepository';

export type SaveSlotStatus = 'empty' | GameState['status'];

export type SaveSlotDisplayModel =
  | { readonly id: SaveSlotId; readonly status: 'empty' }
  | {
    readonly id: SaveSlotId;
    readonly status: GameState['status'];
    readonly currentDay: number;
    readonly lastSavedAt: number;
  };

export type CreateNewGameResult =
  | { readonly ok: true; readonly state: GameState }
  | { readonly ok: false; readonly reason: 'slot-occupied' };

export type LoadGameResult =
  | { readonly ok: true; readonly state: GameState; readonly lastSavedAt: number }
  | { readonly ok: false; readonly reason: 'slot-empty' | 'game-over' };

export type DeleteGameResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly reason: 'slot-empty' };

export async function listSaveSlots(
  repository: SaveRepository,
): Promise<readonly SaveSlotDisplayModel[]> {
  return Promise.all(
    SAVE_SLOT_IDS.map(async (id) => {
      const savedGame = await repository.loadSlot(id);
      if (savedGame === null) return { id, status: 'empty' };
      return {
        id,
        status: savedGame.state.status,
        currentDay: Math.floor(savedGame.state.time.elapsedGameHours / GAME_HOURS_PER_DAY) + 1,
        lastSavedAt: savedGame.lastSavedAt,
      };
    }),
  );
}

export async function createNewGameInSlot(
  repository: SaveRepository,
  slotId: SaveSlotId,
  dependencies: Pick<DomainDependencies, 'clock' | 'random'>,
): Promise<CreateNewGameResult> {
  assertSaveSlotId(slotId);

  if ((await repository.loadSlot(slotId)) !== null) {
    return { ok: false, reason: 'slot-occupied' };
  }

  const playerSettings = await repository.loadPlayerSettings();
  const state = createInitialGameState(playerSettings, () => dependencies.random.next());
  await repository.saveSlot(slotId, state, dependencies.clock.now());
  if (!playerSettings.tutorialCompleted) {
    await repository.updatePlayerSettings((settings) => (
      settings.tutorialCompleted ? settings : { ...settings, tutorialCompleted: true }
    ));
  }
  return { ok: true, state };
}

export async function loadGameFromSlot(
  repository: SaveRepository,
  slotId: SaveSlotId,
): Promise<LoadGameResult> {
  assertSaveSlotId(slotId);
  const savedGame = await repository.loadSlot(slotId);

  if (savedGame === null) {
    return { ok: false, reason: 'slot-empty' };
  }

  if (savedGame.state.status === 'completed' || savedGame.state.status === 'bankrupt') {
    return { ok: false, reason: 'game-over' };
  }

  return {
    ok: true,
    state: savedGame.state,
    lastSavedAt: savedGame.lastSavedAt,
  };
}

export async function deleteGameFromSlot(
  repository: SaveRepository,
  slotId: SaveSlotId,
): Promise<DeleteGameResult> {
  assertSaveSlotId(slotId);
  if ((await repository.loadSlot(slotId)) === null) return { ok: false, reason: 'slot-empty' };
  await repository.deleteSlot(slotId);
  return { ok: true };
}
