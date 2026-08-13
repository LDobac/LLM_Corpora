import type { DomainDependencies } from '../domain/DomainDependencies';
import type { GameState } from '../domain/GameState';
import {
  createNewGameInSlot,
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
}

export type SelectSaveSlotResult =
  | { readonly ok: true; readonly slotId: SaveSlotId; readonly state: GameState }
  | { readonly ok: false; readonly reason: 'busy' | 'game-over' | 'slot-unavailable' };

export interface MainMenuRuntime {
  getDisplayModel(): MainMenuDisplayModel;
  subscribe(listener: () => void): () => void;
  openSaveSlots(): Promise<void>;
  selectSaveSlot(slotId: SaveSlotId): Promise<SelectSaveSlotResult>;
  openOptions(): void;
  openCredits(): void;
  backToMain(): void;
}

export function createMainMenuRuntime(
  repository: SaveRepository,
  dependencies: Pick<DomainDependencies, 'clock' | 'random'>,
): MainMenuRuntime {
  const listeners = new Set<() => void>();
  let view: MainMenuDisplayModel = { screen: 'main', busy: false, slots: [], message: null };

  const update = (next: MainMenuDisplayModel) => {
    view = next;
    for (const listener of listeners) listener();
  };

  const refreshSlots = async () => {
    const slots = await listSaveSlots(repository);
    update({ screen: 'slots', busy: false, slots, message: null });
  };

  return {
    getDisplayModel: () => view,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    async openSaveSlots() {
      if (view.busy) return;
      update({ ...view, screen: 'slots', busy: true, message: null });
      await refreshSlots();
    },
    async selectSaveSlot(slotId) {
      if (view.busy) return { ok: false, reason: 'busy' };
      update({ ...view, busy: true, message: null });
      const slot = view.slots.find((candidate) => candidate.id === slotId);
      if (slot === undefined) {
        update({ ...view, busy: false, message: '세이브 슬롯을 다시 불러와 주세요.' });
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
      update({ ...view, busy: false, message: loaded.reason === 'game-over' ? '종료된 게임은 계속할 수 없습니다.' : '비어 있는 슬롯입니다.' });
      return { ok: false, reason: loaded.reason === 'game-over' ? 'game-over' : 'slot-unavailable' };
    },
    openOptions() { update({ ...view, screen: 'options', busy: false, message: null }); },
    openCredits() { update({ ...view, screen: 'credits', busy: false, message: null }); },
    backToMain() { update({ ...view, screen: 'main', busy: false, message: null }); },
  };
}
