import type { DomainDependencies } from '../domain/DomainDependencies';
import { GAME_TEXT } from '../content/GameText';
import type { GameState } from '../domain/GameState';
import {
  createNewGameInSlot,
  deleteGameFromSlot,
  listSaveSlots,
  loadGameFromSlot,
  type SaveSlotDisplayModel,
} from '../domain/SaveSlotService';
import type { SaveSlotId } from '../domain/SaveSlots';
import type { SaveRepository } from '../persistence/SaveRepository';

export type MainMenuScreen = 'main' | 'slots' | 'options' | 'credits';

export interface MainMenuDisplayModel {
  readonly screen: MainMenuScreen;
  readonly busy: boolean;
  readonly slots: readonly SaveSlotDisplayModel[];
  readonly message: string | null;
  readonly confirmingDeleteSlotId: SaveSlotId | null;
}

export type SelectSaveSlotResult =
  | { readonly ok: true; readonly slotId: SaveSlotId; readonly state: GameState }
  | { readonly ok: false; readonly reason: 'busy' | 'game-over' | 'slot-unavailable' };

export type RequestDeleteSaveSlotResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly reason: 'busy' | 'slot-unavailable' };

export type ConfirmDeleteSaveSlotResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly reason: 'busy' | 'confirmation-required' | 'slot-unavailable' | 'delete-failed' };

export interface MainMenuRuntime {
  getDisplayModel(): MainMenuDisplayModel;
  subscribe(listener: () => void): () => void;
  openSaveSlots(): Promise<void>;
  selectSaveSlot(slotId: SaveSlotId): Promise<SelectSaveSlotResult>;
  requestDeleteSaveSlot(slotId: SaveSlotId): RequestDeleteSaveSlotResult;
  confirmDeleteSaveSlot(slotId: SaveSlotId): Promise<ConfirmDeleteSaveSlotResult>;
  cancelDeleteSaveSlot(slotId: SaveSlotId): void;
  openOptions(): void;
  openCredits(): void;
  backToMain(): void;
}

export function createMainMenuRuntime(
  repository: SaveRepository,
  dependencies: Pick<DomainDependencies, 'clock' | 'random'>,
): MainMenuRuntime {
  const listeners = new Set<() => void>();
  let view: MainMenuDisplayModel = { screen: 'main', busy: false, slots: [], message: null, confirmingDeleteSlotId: null };

  const update = (next: MainMenuDisplayModel) => {
    view = next;
    for (const listener of listeners) listener();
  };

  const refreshSlots = async (message: string | null = null) => {
    const slots = await listSaveSlots(repository);
    update({ screen: 'slots', busy: false, slots, message, confirmingDeleteSlotId: null });
  };

  return {
    getDisplayModel: () => view,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    async openSaveSlots() {
      if (view.busy) return;
      update({ ...view, screen: 'slots', busy: true, message: null, confirmingDeleteSlotId: null });
      await refreshSlots();
    },
    async selectSaveSlot(slotId) {
      if (view.busy) return { ok: false, reason: 'busy' };
      update({ ...view, busy: true, message: null, confirmingDeleteSlotId: null });
      const slot = view.slots.find((candidate) => candidate.id === slotId);
      if (slot === undefined) {
        update({ ...view, busy: false, message: GAME_TEXT.mainMenu.messages.reloadSlots });
        return { ok: false, reason: 'slot-unavailable' };
      }

      if (slot.status === 'empty') {
        const created = await createNewGameInSlot(repository, slotId, dependencies);
        if (created.ok) {
          update({ ...view, busy: false });
          return { ok: true, slotId, state: created.state };
        }
        await refreshSlots();
        return { ok: false, reason: 'slot-unavailable' };
      }

      const loaded = await loadGameFromSlot(repository, slotId);
      if (loaded.ok) {
        update({ ...view, busy: false });
        return { ok: true, slotId, state: loaded.state };
      }
      update({ ...view, busy: false, message: loaded.reason === 'game-over' ? GAME_TEXT.mainMenu.messages.completedGameUnavailable : GAME_TEXT.mainMenu.messages.emptySlot });
      return { ok: false, reason: loaded.reason === 'game-over' ? 'game-over' : 'slot-unavailable' };
    },
    requestDeleteSaveSlot(slotId) {
      if (view.busy) return { ok: false, reason: 'busy' };
      const slot = view.slots.find((candidate) => candidate.id === slotId);
      if (slot === undefined || slot.status === 'empty') {
        update({ ...view, confirmingDeleteSlotId: null, message: GAME_TEXT.mainMenu.messages.noSaveToDelete });
        return { ok: false, reason: 'slot-unavailable' };
      }
      const number = slotId.slice('slot-'.length);
      update({
        ...view,
        confirmingDeleteSlotId: slotId,
        message: GAME_TEXT.mainMenu.messages.confirmDelete(number),
      });
      return { ok: true };
    },
    async confirmDeleteSaveSlot(slotId) {
      if (view.busy) return { ok: false, reason: 'busy' };
      if (view.confirmingDeleteSlotId !== slotId) return { ok: false, reason: 'confirmation-required' };
      const slot = view.slots.find((candidate) => candidate.id === slotId);
      if (slot === undefined || slot.status === 'empty') {
        update({ ...view, confirmingDeleteSlotId: null, message: GAME_TEXT.mainMenu.messages.noSaveToDelete });
        return { ok: false, reason: 'slot-unavailable' };
      }

      update({ ...view, busy: true, message: null });
      try {
        const deleted = await deleteGameFromSlot(repository, slotId);
        if (!deleted.ok) {
          update({ ...view, busy: false, confirmingDeleteSlotId: null, message: GAME_TEXT.mainMenu.messages.noSaveToDelete });
          return { ok: false, reason: 'slot-unavailable' };
        }
      } catch {
        update({ ...view, busy: false, confirmingDeleteSlotId: slotId, message: GAME_TEXT.mainMenu.messages.deleteFailed });
        return { ok: false, reason: 'delete-failed' };
      }

      const number = slotId.slice('slot-'.length);
      try {
        await refreshSlots(GAME_TEXT.mainMenu.messages.deleted(number));
      } catch {
        update({
          ...view,
          busy: false,
          slots: view.slots.map((candidate) => candidate.id === slotId ? { id: slotId, status: 'empty' as const } : candidate),
          message: GAME_TEXT.mainMenu.messages.deletedRefreshFailed(number),
          confirmingDeleteSlotId: null,
        });
      }
      return { ok: true };
    },
    cancelDeleteSaveSlot(slotId) {
      if (view.busy || view.confirmingDeleteSlotId !== slotId) return;
      update({ ...view, confirmingDeleteSlotId: null, message: null });
    },
    openOptions() { update({ ...view, screen: 'options', busy: false, message: null, confirmingDeleteSlotId: null }); },
    openCredits() { update({ ...view, screen: 'credits', busy: false, message: null, confirmingDeleteSlotId: null }); },
    backToMain() { update({ ...view, screen: 'main', busy: false, message: null, confirmingDeleteSlotId: null }); },
  };
}
