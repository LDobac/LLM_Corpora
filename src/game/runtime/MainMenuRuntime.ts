import type { DomainDependencies } from '../domain/DomainDependencies';
import { GAME_TEXT } from '../content/GameText';
import type { GameState } from '../domain/GameState';
import {
  AUDIO_CHANNELS,
  DEFAULT_PLAYER_SETTINGS,
  getPlayerAudioVolume,
  setPlayerAudioVolume,
  type AudioChannel,
  type PlayerSettings,
} from '../domain/PlayerSettings';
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
  readonly masterVolume: number;
  readonly bgmVolume: number;
  readonly sfxVolume: number;
  readonly soundVolumeMessage: string | null;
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
  initialize(): Promise<void>;
  setAudioVolume(channel: AudioChannel, volume: number): Promise<void>;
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
  let playerSettings: PlayerSettings = DEFAULT_PLAYER_SETTINGS;
  let initialization: Promise<void> | null = null;
  let initialized = false;
  let nextAudioVolumeRevision = 1;
  const latestPendingAudioVolumeRevision: Record<AudioChannel, number | null> = {
    master: null,
    bgm: null,
    sfx: null,
  };
  let settingsSaveQueue = Promise.resolve();
  let view: MainMenuDisplayModel = {
    screen: 'main',
    busy: false,
    slots: [],
    message: null,
    confirmingDeleteSlotId: null,
    masterVolume: playerSettings.masterVolume,
    bgmVolume: playerSettings.bgmVolume,
    sfxVolume: playerSettings.sfxVolume,
    soundVolumeMessage: null,
  };

  const getDisplayAudioVolume = (
    display: MainMenuDisplayModel,
    channel: AudioChannel,
  ): number => display[`${channel}Volume`];

  const withDisplayAudioVolume = (
    display: MainMenuDisplayModel,
    channel: AudioChannel,
    volume: number,
  ): MainMenuDisplayModel => (
    getDisplayAudioVolume(display, channel) === volume
      ? display
      : { ...display, [`${channel}Volume`]: volume }
  );

  const update = (next: MainMenuDisplayModel) => {
    view = next;
    for (const listener of listeners) listener();
  };

  const refreshSlots = async (message: string | null = null) => {
    const slots = await listSaveSlots(repository);
    update({ ...view, screen: 'slots', busy: false, slots, message, confirmingDeleteSlotId: null });
  };

  const initialize = () => {
    initialization ??= repository.loadPlayerSettings()
      .then((settings) => {
        playerSettings = settings;
        initialized = true;
        let nextView = view;
        for (const channel of AUDIO_CHANNELS) {
          if (latestPendingAudioVolumeRevision[channel] === null) {
            nextView = withDisplayAudioVolume(
              nextView,
              channel,
              getPlayerAudioVolume(settings, channel),
            );
          }
        }
        if (nextView !== view) update(nextView);
      })
      .catch(() => {
        initialized = true;
        update({
          ...view,
          soundVolumeMessage: GAME_TEXT.mainMenu.messages.soundVolumeLoadFailed,
        });
      });
    return initialization;
  };

  return {
    getDisplayModel: () => view,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    initialize,
    setAudioVolume(channel, volume) {
      const nextSettings = setPlayerAudioVolume(playerSettings, channel, volume);
      if (
        initialized
        && latestPendingAudioVolumeRevision[channel] === null
        && view.soundVolumeMessage === null
        && nextSettings === playerSettings
      ) {
        return Promise.resolve();
      }

      const revision = nextAudioVolumeRevision;
      nextAudioVolumeRevision += 1;
      latestPendingAudioVolumeRevision[channel] = revision;
      const optimisticView = withDisplayAudioVolume(view, channel, volume);
      if (optimisticView !== view) update(optimisticView);
      const saving = settingsSaveQueue.then(async () => {
        if (!initialized) await initialize();
        try {
          playerSettings = await repository.updatePlayerSettings((settings) => (
            setPlayerAudioVolume(settings, channel, volume)
          ));
          if (latestPendingAudioVolumeRevision[channel] === revision) {
            latestPendingAudioVolumeRevision[channel] = null;
            const savedVolume = getPlayerAudioVolume(playerSettings, channel);
            if (getDisplayAudioVolume(view, channel) !== savedVolume || view.soundVolumeMessage !== null) {
              update({
                ...withDisplayAudioVolume(view, channel, savedVolume),
                soundVolumeMessage: null,
              });
            }
          }
        } catch {
          if (latestPendingAudioVolumeRevision[channel] === revision) {
            latestPendingAudioVolumeRevision[channel] = null;
            update({
              ...withDisplayAudioVolume(
                view,
                channel,
                getPlayerAudioVolume(playerSettings, channel),
              ),
              soundVolumeMessage: GAME_TEXT.mainMenu.messages.soundVolumeSaveFailed,
            });
          }
        }
      });
      settingsSaveQueue = saving;
      return saving;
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
