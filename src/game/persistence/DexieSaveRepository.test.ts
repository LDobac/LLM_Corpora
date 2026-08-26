import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';
import { createInitialGameState } from '../domain/GameState';
import { DEFAULT_PLAYER_SETTINGS } from '../domain/PlayerSettings';
import { createCashState } from '../domain/Cash';
import { createCostCatalog } from '../domain/CostCatalog';
import { createFacilityCatalog } from '../domain/Facilities';
import { createServerCatalog } from '../domain/ServerOperations';
import { executeGameTimeCommand } from '../domain/GameTime';
import { executeGameSimulationCommand } from '../domain/GameSimulation';
import { advanceResearch, createResearchCatalog, createResearchState, startResearch } from '../domain/Research';
import { applyEditingModel, placeModelBlock, removeModelBlock } from '../domain/ModelGraph';
import { startPromotionCampaign } from '../domain/PromotionCampaign';
import { takeLoan } from '../domain/Economy';
import { startDeveloperBankruptcyCrisis } from '../domain/Bankruptcy';
import {
  INITIAL_COMPANY_CONTRACT_CATALOG,
  INITIAL_CUSTOMER_SOCIAL_REVIEW_CATALOG,
  INITIAL_DEMAND_EVENT_CATALOG,
  INITIAL_GENERAL_CUSTOMER_CATALOG,
  INITIAL_LOAN_CATALOG,
  INITIAL_MODEL_BLOCK_CATALOG,
  INITIAL_MODEL_OPERATIONS_CATALOG,
  INITIAL_PROMOTION_CAMPAIGN_CATALOG,
  INITIAL_RESEARCH_CATALOG,
  INITIAL_TUTORIAL_DEFINITION,
  INITIAL_WORKFORCE_CATALOG,
} from '../content/InitialGameContent';
import { createOfficeGameRuntime } from '../runtime/OfficeGameRuntime';
import { DexieSaveRepository, SAVE_DATABASE_NAME } from './DexieSaveRepository';

afterEach(async () => {
  await Dexie.delete(SAVE_DATABASE_NAME);
  await Dexie.delete('office-tycoon-v2');
  await Dexie.delete('office-tycoon-v3');
  await Dexie.delete('office-tycoon-v4');
  await Dexie.delete('office-tycoon-v5');
  await Dexie.delete('office-tycoon-v6');
  await Dexie.delete('office-tycoon-v7');
  await Dexie.delete('office-tycoon-v8');
  await Dexie.delete('office-tycoon-v9');
  await Dexie.delete('office-tycoon-v10');
  await Dexie.delete('office-tycoon-v11');
  await Dexie.delete('office-tycoon-v12');
  await Dexie.delete('office-tycoon-v13');
  await Dexie.delete('office-tycoon-v14');
  await Dexie.delete('office-tycoon-v15');
  await Dexie.delete('office-tycoon-v16');
  await Dexie.delete('office-tycoon-v17');
  await Dexie.delete('office-tycoon-v18');
  await Dexie.delete('office-tycoon-v19');
  await Dexie.delete('office-tycoon-v20');
  await Dexie.delete('office-tycoon-v21');
  await Dexie.delete('office-tycoon-v22');
  await Dexie.delete('office-tycoon-v23');
  await Dexie.delete('office-tycoon-v24');
  await Dexie.delete('office-tycoon-v25');
  await Dexie.delete('office-tycoon-v26');
  await Dexie.delete('office-tycoon-v27');
  await Dexie.delete('office-tycoon-v28');
  await Dexie.delete('office-tycoon-v29');
  await Dexie.delete('office-tycoon-v30');
  await Dexie.delete('office-tycoon-v31');
  await Dexie.delete('office-tycoon-v32');
  await Dexie.delete('office-tycoon-v33');
  await Dexie.delete('office-tycoon-v34');
  await Dexie.delete('office-tycoon-v35');
});

describe('DexieSaveRepository', () => {
  it('starts with default settings instead of loading v35 settings with a single sound volume', async () => {
    const legacy = new Dexie('office-tycoon-v35');
    legacy.version(1).stores({ slots: 'id', playerSettings: 'id' });
    await legacy.table('playerSettings').put({
      id: 'player-settings',
      settings: {
        soundVolume: 0.42,
        tutorialCompleted: true,
        promotionTutorial: { status: 'completed' },
        financeTabTutorials: DEFAULT_PLAYER_SETTINGS.financeTabTutorials,
      },
    });

    expect(SAVE_DATABASE_NAME).toBe('office-tycoon-v36');
    expect(await new DexieSaveRepository().loadPlayerSettings()).toEqual(DEFAULT_PLAYER_SETTINGS);
  });

  it('starts empty instead of loading v33 demand-event posts without occurrence snapshots', async () => {
    const legacy = new Dexie('office-tycoon-v33');
    legacy.version(1).stores({ slots: 'id', playerSettings: 'id' });
    const current = createInitialGameState();
    await legacy.table('slots').put({
      id: 'slot-1',
      savedGame: {
        state: {
          ...current,
          demandEvents: {
            activePublicEvent: null,
            remainingGameHoursUntilNextPublicEvent: 0,
            nextPublicEventSequence: 1,
            history: [{
              occurrenceId: 'public-demand-event-1',
              definitionId: 'viral-work-trend',
              startedAt: { year: 2026, month: 1, day: 4, weekday: 'sunday', hour: 9 },
              endsAt: { year: 2026, month: 1, day: 6, weekday: 'tuesday', hour: 9 },
            }],
          },
        },
        lastSavedAt: 1000,
      },
    });

    expect(SAVE_DATABASE_NAME).toBe('office-tycoon-v36');
    expect(await new DexieSaveRepository().loadSlot('slot-1')).toBeNull();
  });

  it('starts empty instead of loading v32 saves without accumulated customer SNS history', async () => {
    const legacy = new Dexie('office-tycoon-v32');
    legacy.version(1).stores({ slots: 'id', playerSettings: 'id' });
    const { customerSocialReviews: _customerSocialReviews, ...legacyState } = createInitialGameState();
    await legacy.table('slots').put({
      id: 'slot-1',
      savedGame: { state: legacyState, lastSavedAt: 1000 },
    });

    expect(SAVE_DATABASE_NAME).toBe('office-tycoon-v36');
    expect(await new DexieSaveRepository().loadSlot('slot-1')).toBeNull();
  });

  it('starts empty instead of loading v31 contracted facilities without fixed fixtures', async () => {
    const legacy = new Dexie('office-tycoon-v31');
    legacy.version(1).stores({ slots: 'id', playerSettings: 'id' });
    const current = createInitialGameState();
    await legacy.table('slots').put({
      id: 'slot-1',
      savedGame: {
        state: {
          ...current,
          facilities: {
            ...current.facilities,
            facilities: [
              ...current.facilities.facilities,
              { id: 'data-center-1', definitionId: 'data-center', placedItems: [] },
            ],
          },
        },
        lastSavedAt: 1000,
      },
    });

    expect(SAVE_DATABASE_NAME).toBe('office-tycoon-v36');
    expect(await new DexieSaveRepository().loadSlot('slot-1')).toBeNull();
  });

  it('starts empty instead of loading v30 saves with removed research and model block ids', async () => {
    const legacy = new Dexie('office-tycoon-v30');
    legacy.version(1).stores({ slots: 'id', playerSettings: 'id' });
    const current = createInitialGameState();
    await legacy.table('slots').put({
      id: 'slot-1',
      savedGame: {
        state: {
          ...current,
          research: {
            ...current.research,
            completedResearchIds: ['response-cache'],
            unlockedContentIds: ['model-block/semantic-cache'],
          },
        },
        lastSavedAt: 1000,
      },
    });

    expect(SAVE_DATABASE_NAME).toBe('office-tycoon-v36');
    expect(await new DexieSaveRepository().loadSlot('slot-1')).toBeNull();
  });

  it('starts empty instead of loading v29 saves with execution-day interest schedules', async () => {
    const legacy = new Dexie('office-tycoon-v29');
    legacy.version(1).stores({ slots: 'id', playerSettings: 'id' });
    const current = createInitialGameState();
    await legacy.table('slots').put({
      id: 'slot-1',
      savedGame: {
        state: {
          ...current,
          economy: {
            ...current.economy,
            activeLoans: [{
              productId: 'small',
              principal: 2_000,
              billingDay: 3,
              earliestRepaymentDate: { year: 2026, month: 2, day: 3, weekday: 'tuesday' },
              nextInterestDate: { year: 2026, month: 2, day: 3, weekday: 'tuesday' },
              maturityDate: { year: 2027, month: 1, day: 3, weekday: 'sunday' },
            }],
          },
        },
        lastSavedAt: 1000,
      },
    });

    expect(SAVE_DATABASE_NAME).toBe('office-tycoon-v36');
    expect(await new DexieSaveRepository().loadSlot('slot-1')).toBeNull();
  });

  it('starts empty instead of loading v28 saves without a serializable bankruptcy decision state', async () => {
    const legacy = new Dexie('office-tycoon-v28');
    legacy.version(1).stores({ slots: 'id', playerSettings: 'id' });
    await legacy.table('slots').put({
      id: 'slot-1',
      savedGame: { state: createInitialGameState(), lastSavedAt: 1000 },
    });

    expect(SAVE_DATABASE_NAME).toBe('office-tycoon-v36');
    expect(await new DexieSaveRepository().loadSlot('slot-1')).toBeNull();
  });

  it('round-trips the complete pending bankruptcy decision state', async () => {
    const crisis = startDeveloperBankruptcyCrisis(createInitialGameState());
    if (crisis.status !== 'success') throw new Error(`test setup failed: ${crisis.reason}`);
    const repository = new DexieSaveRepository();

    await repository.saveSlot('slot-1', crisis.state, 1_234);

    expect(await repository.loadSlot('slot-1')).toEqual({ state: crisis.state, lastSavedAt: 1_234 });
  });

  it('starts empty instead of loading v27 installed servers without exact U positions', async () => {
    const legacy = new Dexie('office-tycoon-v27');
    legacy.version(1).stores({ slots: 'id', playerSettings: 'id' });
    const current = createInitialGameState();
    await legacy.table('slots').put({
      id: 'slot-1',
      savedGame: {
        state: {
          ...current,
          servers: {
            installedServers: [{ serverItemId: 'server-1', definitionId: 'beginner-server', rackItemId: 'home-compact-rack' }],
          },
        },
        lastSavedAt: 1000,
      },
    });

    expect(SAVE_DATABASE_NAME).toBe('office-tycoon-v36');
    expect(await new DexieSaveRepository().loadSlot('slot-1')).toBeNull();
  });

  it('starts empty instead of loading v26 player settings without finance-tab tutorial progress', async () => {
    const legacy = new Dexie('office-tycoon-v26');
    legacy.version(1).stores({ slots: 'id', playerSettings: 'id' });
    await legacy.table('slots').put({
      id: 'slot-1',
      savedGame: { state: createInitialGameState(), lastSavedAt: 1000 },
    });
    await legacy.table('playerSettings').put({
      id: 'player-settings',
      settings: { tutorialCompleted: true, promotionTutorial: { status: 'completed' } },
    });

    expect(SAVE_DATABASE_NAME).toBe('office-tycoon-v36');
    expect(await new DexieSaveRepository().loadSlot('slot-1')).toBeNull();
  });

  it('starts empty instead of loading v25 customer states without hourly demand history', async () => {
    const legacy = new Dexie('office-tycoon-v25');
    legacy.version(1).stores({ slots: 'id', playerSettings: 'id' });
    const current = createInitialGameState();
    const { hourlyDemandHistory: _hourlyDemandHistory, ...legacyCustomers } = current.customers;
    await legacy.table('slots').put({
      id: 'slot-1',
      savedGame: { state: { ...current, customers: legacyCustomers }, lastSavedAt: 1000 },
    });

    expect(SAVE_DATABASE_NAME).toBe('office-tycoon-v36');
    expect(await new DexieSaveRepository().loadSlot('slot-1')).toBeNull();
  });

  it('starts empty instead of loading v24 player settings without promotion tutorial progress', async () => {
    const legacy = new Dexie('office-tycoon-v24');
    legacy.version(1).stores({ slots: 'id', playerSettings: 'id' });
    await legacy.table('slots').put({
      id: 'slot-1',
      savedGame: { state: createInitialGameState(), lastSavedAt: 1000 },
    });

    expect(SAVE_DATABASE_NAME).toBe('office-tycoon-v36');
    expect(await new DexieSaveRepository().loadSlot('slot-1')).toBeNull();
  });

  it('starts empty instead of loading v23 games without demand-event state', async () => {
    const legacy = new Dexie('office-tycoon-v23');
    legacy.version(1).stores({ slots: 'id', playerSettings: 'id' });
    await legacy.table('slots').put({
      id: 'slot-1',
      savedGame: { state: createInitialGameState(), lastSavedAt: 1000 },
    });

    expect(SAVE_DATABASE_NAME).toBe('office-tycoon-v36');
    expect(await new DexieSaveRepository().loadSlot('slot-1')).toBeNull();
  });

  it('starts empty instead of loading v22 games with the previous tutorial step shape', async () => {
    const legacy = new Dexie('office-tycoon-v22');
    legacy.version(1).stores({ slots: 'id', playerSettings: 'id' });
    await legacy.table('slots').put({
      id: 'slot-1',
      savedGame: {
        state: { ...createInitialGameState(), tutorial: { status: 'active', step: 'check-starting-state' } },
        lastSavedAt: 1000,
      },
    });

    expect(SAVE_DATABASE_NAME).toBe('office-tycoon-v36');
    expect(await new DexieSaveRepository().loadSlot('slot-1')).toBeNull();
  });

  it('starts empty instead of loading v21 model graphs that may reuse one block multiple times', async () => {
    const legacy = new Dexie('office-tycoon-v21');
    legacy.version(1).stores({ slots: 'id', playerSettings: 'id' });
    const current = createInitialGameState();
    await legacy.table('slots').put({
      id: 'slot-1',
      savedGame: {
        state: {
          ...current,
          modelGraph: {
            ...current.modelGraph,
            editing: {
              ...current.modelGraph.editing,
              subBlocks: [
                { nodeId: 'cache-1', blockId: 'kv-cache-enhancement', position: { x: 100, y: 100 } },
                { nodeId: 'cache-2', blockId: 'kv-cache-enhancement', position: { x: 200, y: 100 } },
              ],
            },
          },
        },
        lastSavedAt: 1000,
      },
    });

    expect(SAVE_DATABASE_NAME).toBe('office-tycoon-v36');
    expect(await new DexieSaveRepository().loadSlot('slot-1')).toBeNull();
  });

  it('starts empty instead of loading v20 fixed-slot model-graph development saves', async () => {
    const legacy = new Dexie('office-tycoon-v20');
    legacy.version(1).stores({ slots: 'id', playerSettings: 'id' });
    await legacy.table('slots').put({ id: 'slot-1', savedGame: { state: createInitialGameState(), lastSavedAt: 1000 } });

    expect(SAVE_DATABASE_NAME).toBe('office-tycoon-v36');
    expect(await new DexieSaveRepository().loadSlot('slot-1')).toBeNull();
  });

  it('starts from empty slots instead of loading v18 candidates with unconstrained name and appearance genders', async () => {
    const legacy = new Dexie('office-tycoon-v18');
    legacy.version(1).stores({ slots: 'id', playerSettings: 'id' });
    const current = createInitialGameState();
    await legacy.table('slots').put({
      id: 'slot-1',
      savedGame: {
        state: current,
        lastSavedAt: 1000,
      },
    });

    expect(SAVE_DATABASE_NAME).toBe('office-tycoon-v36');
    expect(await new DexieSaveRepository().loadSlot('slot-1')).toBeNull();
  });

  it('starts from empty slots instead of loading v16 states with the immutable desk at o090', async () => {
    const legacy = new Dexie('office-tycoon-v16');
    legacy.version(1).stores({ slots: 'id', playerSettings: 'id' });
    const current = createInitialGameState();
    await legacy.table('slots').put({
      id: 'slot-1',
      savedGame: {
        state: {
          ...current,
          facilities: {
            ...current.facilities,
            facilities: current.facilities.facilities.map((facility) => ({
              ...facility,
              placedItems: facility.placedItems.map((item) => item.itemId === 'home-personal-pc-desk'
                ? { ...item, orientation: 'o090' as const }
                : item),
            })),
          },
        },
        lastSavedAt: 1000,
      },
    });

    expect(await new DexieSaveRepository().loadSlot('slot-1')).toBeNull();
  });

  it('starts from empty slots instead of loading v15 states with the fixed rack on the desk right', async () => {
    const legacy = new Dexie('office-tycoon-v15');
    legacy.version(1).stores({ slots: 'id', playerSettings: 'id' });
    const current = createInitialGameState();
    await legacy.table('slots').put({
      id: 'slot-1',
      savedGame: {
        state: {
          ...current,
          facilities: {
            ...current.facilities,
            facilities: current.facilities.facilities.map((facility) => ({
              ...facility,
              placedItems: facility.placedItems.map((item) => item.itemId === 'home-compact-rack'
                ? { ...item, origin: { x: 2, y: 0 } }
                : item),
            })),
          },
        },
        lastSavedAt: 1000,
      },
    });

    expect(await new DexieSaveRepository().loadSlot('slot-1')).toBeNull();
  });

  it('starts from empty slots instead of loading v14 states without fixed home fixtures', async () => {
    const legacy = new Dexie('office-tycoon-v14');
    legacy.version(1).stores({ slots: 'id', playerSettings: 'id' });
    const current = createInitialGameState();
    await legacy.table('slots').put({
      id: 'slot-1',
      savedGame: {
        state: {
          ...current,
          facilities: {
            ...current.facilities,
            facilities: [{ id: 'home', definitionId: 'home', placedItems: [] }],
          },
        },
        lastSavedAt: 1000,
      },
    });

    expect(await new DexieSaveRepository().loadSlot('slot-1')).toBeNull();
  });

  it('starts from empty slots instead of loading v13 time states without the last running speed', async () => {
    const legacy = new Dexie('office-tycoon-v13');
    legacy.version(1).stores({ slots: 'id', playerSettings: 'id' });
    const current = createInitialGameState();
    const { lastRunningSpeed: _lastRunningSpeed, ...legacyTime } = current.time;
    await legacy.table('slots').put({
      id: 'slot-1',
      savedGame: { state: { ...current, time: legacyTime }, lastSavedAt: 1000 },
    });

    expect(await new DexieSaveRepository().loadSlot('slot-1')).toBeNull();
  });

  it('starts from empty slots instead of loading v12 customer states without daily history', async () => {
    const legacy = new Dexie('office-tycoon-v12');
    legacy.version(1).stores({ slots: 'id', playerSettings: 'id' });
    const current = createInitialGameState();
    const { history: _history, ...legacyCustomers } = current.customers;
    await legacy.table('slots').put({
      id: 'slot-1',
      savedGame: { state: { ...current, customers: legacyCustomers }, lastSavedAt: 1000 },
    });

    expect(await new DexieSaveRepository().loadSlot('slot-1')).toBeNull();
  });

  it('starts from empty slots instead of loading v11 placement states without orientation', async () => {
    const legacy = new Dexie('office-tycoon-v11');
    legacy.version(1).stores({ slots: 'id', playerSettings: 'id' });
    const state = createInitialGameState();
    await legacy.table('slots').put({
      id: 'slot-1',
      savedGame: {
        state: {
          ...state,
          facilities: {
            facilities: [{ id: 'home', definitionId: 'home', placedItems: [{ itemId: 'seat-1', definitionId: 'research-seat', origin: { x: 0, y: 0 } }] }],
            inventory: [],
          },
        },
        lastSavedAt: 1000,
      },
    });

    expect(await new DexieSaveRepository().loadSlot('slot-1')).toBeNull();
  });
  it('starts from empty slots instead of loading incompatible v10 states without an ending reason', async () => {
    const legacy = new Dexie('office-tycoon-v10');
    legacy.version(1).stores({ slots: 'id', playerSettings: 'id' });
    const current = createInitialGameState();
    const { endReason: _endReason, ...legacyState } = current;
    await legacy.table('slots').put({ id: 'slot-1', savedGame: { state: legacyState, lastSavedAt: 1000 } });

    expect(await new DexieSaveRepository().loadSlot('slot-1')).toBeNull();
  });

  it('round-trips a normal completion distinctly from bankruptcy', async () => {
    const repository = new DexieSaveRepository();
    const completed = { ...createInitialGameState(), status: 'completed' as const, endReason: 'singularity' as const };

    await repository.saveSlot('slot-1', completed, 1000);

    expect(await repository.loadSlot('slot-1')).toEqual({ state: completed, lastSavedAt: 1000 });
  });

  it('starts from empty slots instead of loading incompatible v9 research without permanent bonuses', async () => {
    const legacy = new Dexie('office-tycoon-v9');
    legacy.version(1).stores({ slots: 'id', playerSettings: 'id' });
    const current = createInitialGameState();
    const { permanentBonuses: _permanentBonuses, ...legacyResearch } = current.research;
    await legacy.table('slots').put({
      id: 'slot-1',
      savedGame: { state: { ...current, research: legacyResearch }, lastSavedAt: 1000 },
    });

    expect(await new DexieSaveRepository().loadSlot('slot-1')).toBeNull();
  });

  it('starts from empty slots instead of loading incompatible v8 development loans without repayment dates', async () => {
    const legacy = new Dexie('office-tycoon-v8');
    legacy.version(1).stores({ slots: 'id', playerSettings: 'id' });
    await legacy.table('slots').put({
      id: 'slot-1',
      savedGame: {
        state: {
          ...createInitialGameState(),
          economy: {
            ...createInitialGameState().economy,
            activeLoans: [{ productId: 'small', principal: 2_000, billingDay: 3, nextInterestDate: { year: 2026, month: 2, day: 3, weekday: 'tuesday' }, maturityDate: { year: 2027, month: 1, day: 3, weekday: 'sunday' } }],
          },
        },
        lastSavedAt: 1000,
      },
    });

    expect(await new DexieSaveRepository().loadSlot('slot-1')).toBeNull();
  });

  it('persists slots independently from player-wide settings', async () => {
    const repository = new DexieSaveRepository();
    await repository.saveSlot('slot-1', { ...createInitialGameState(), cash: createCashState(700) }, 1000);
    await repository.saveSlot('slot-2', createInitialGameState(), 2000);
    await repository.savePlayerSettings({ ...DEFAULT_PLAYER_SETTINGS, tutorialCompleted: true, promotionTutorial: { status: 'completed' } });

    expect(await repository.loadSlot('slot-1')).toMatchObject({
      state: { cash: { current: 700 } },
      lastSavedAt: 1000,
    });
    expect(await repository.loadSlot('slot-2')).toMatchObject({
      state: { cash: { current: 1_100 } },
      lastSavedAt: 2000,
    });
    expect(await repository.loadPlayerSettings()).toEqual({ ...DEFAULT_PLAYER_SETTINGS, tutorialCompleted: true, promotionTutorial: { status: 'completed' } });
  });

  it('round-trips all player-wide audio channel volumes', async () => {
    const repository = new DexieSaveRepository();

    await repository.savePlayerSettings({
      ...DEFAULT_PLAYER_SETTINGS,
      masterVolume: 0.42,
      bgmVolume: 0.52,
      sfxVolume: 0.62,
    });

    await expect(repository.loadPlayerSettings()).resolves.toEqual({
      ...DEFAULT_PLAYER_SETTINGS,
      masterVolume: 0.42,
      bgmVolume: 0.52,
      sfxVolume: 0.62,
    });
  });

  it('atomically applies concurrent player-setting updates against the latest record', async () => {
    const repository = new DexieSaveRepository();

    await Promise.all([
      repository.updatePlayerSettings((settings) => ({
        ...settings,
        masterVolume: 0.42,
        bgmVolume: 0.52,
        sfxVolume: 0.62,
      })),
      repository.updatePlayerSettings((settings) => ({
        ...settings,
        tutorialCompleted: true,
        promotionTutorial: { status: 'completed' },
      })),
    ]);

    await expect(repository.loadPlayerSettings()).resolves.toEqual({
      ...DEFAULT_PLAYER_SETTINGS,
      masterVolume: 0.42,
      bgmVolume: 0.52,
      sfxVolume: 0.62,
      tutorialCompleted: true,
      promotionTutorial: { status: 'completed' },
    });
  });

  it('deletes only the requested slot while preserving other slots and player settings', async () => {
    const repository = new DexieSaveRepository();
    await repository.saveSlot('slot-1', { ...createInitialGameState(), cash: createCashState(700) }, 1000);
    await repository.saveSlot('slot-2', { ...createInitialGameState(), cash: createCashState(900) }, 2000);
    await repository.savePlayerSettings({ ...DEFAULT_PLAYER_SETTINGS, tutorialCompleted: true, promotionTutorial: { status: 'completed' } });

    await repository.deleteSlot('slot-1');

    expect(await repository.loadSlot('slot-1')).toBeNull();
    expect(await repository.loadSlot('slot-2')).toMatchObject({ state: { cash: { current: 900 } }, lastSavedAt: 2000 });
    expect(await repository.loadPlayerSettings()).toEqual({ ...DEFAULT_PLAYER_SETTINGS, tutorialCompleted: true, promotionTutorial: { status: 'completed' } });
  });

  it('fully resets every save slot and the player-wide tutorial completion record', async () => {
    const repository = new DexieSaveRepository();
    await repository.saveSlot('slot-1', { ...createInitialGameState(), cash: createCashState(700) }, 1000);
    await repository.saveSlot('slot-2', { ...createInitialGameState(), cash: createCashState(900) }, 2000);
    await repository.saveSlot('slot-3', createInitialGameState(), 3000);
    await repository.savePlayerSettings({ ...DEFAULT_PLAYER_SETTINGS, tutorialCompleted: true, promotionTutorial: { status: 'completed' } });

    await repository.resetAllProgress();

    await expect(Promise.all([
      repository.loadSlot('slot-1'),
      repository.loadSlot('slot-2'),
      repository.loadSlot('slot-3'),
    ])).resolves.toEqual([null, null, null]);
    await expect(repository.loadPlayerSettings()).resolves.toEqual(DEFAULT_PLAYER_SETTINGS);
  });

  it('round-trips the active server-shortage explanation and resumes its next action', async () => {
    const repository = new DexieSaveRepository();
    const initial = createInitialGameState();
    const explaining = {
      ...initial,
      time: executeGameTimeCommand(initial.time, { type: 'time/pause' }),
      tutorial: {
        status: 'active' as const,
        step: 'explain-server-shortage' as const,
        resumeOnExit: true,
      },
      facilities: {
        ...initial.facilities,
        inventory: [{ id: 'tutorial-server', definitionId: INITIAL_TUTORIAL_DEFINITION.serverDefinitionId }],
      },
    };

    await repository.saveSlot('slot-1', explaining, 1_000);
    const restored = await repository.loadSlot('slot-1');

    expect(restored).toMatchObject({
      state: {
        time: { speed: 0 },
        tutorial: { status: 'active', step: 'explain-server-shortage', resumeOnExit: true },
      },
      lastSavedAt: 1_000,
    });
    if (restored === null) throw new Error('Expected the active tutorial save to be restored.');
    const runtime = createOfficeGameRuntime({ initialState: restored.state });
    expect(runtime.dispatch({ type: 'tutorial/acknowledge-server-shortage' })).toEqual({ accepted: true });
    expect(runtime.getDisplayModel().tutorial).toMatchObject({ status: 'active', step: 'install-server' });
  });

  it('round-trips the passive research-team funding wait and resumes at the data-defined budget', async () => {
    const repository = new DexieSaveRepository();
    const initial = createInitialGameState();
    const waiting = {
      ...initial,
      cash: createCashState(0),
      tutorial: {
        status: 'active' as const,
        step: 'wait-research-team-funds' as const,
        resumeOnExit: true,
      },
      research: {
        ...initial.research,
        completedResearchIds: [INITIAL_TUTORIAL_DEFINITION.basicResearchId],
        activeResearch: { researchId: INITIAL_TUTORIAL_DEFINITION.nextResearchId, progress: 0 },
      },
      servers: {
        ...initial.servers,
        installedServers: [{
          serverItemId: 'tutorial-server',
          rackItemId: 'home-compact-rack',
          definitionId: INITIAL_TUTORIAL_DEFINITION.serverDefinitionId,
          startU: 1,
        }],
      },
    };

    await repository.saveSlot('slot-1', waiting, 1_000);
    const restored = await repository.loadSlot('slot-1');

    expect(restored).toMatchObject({
      state: {
        cash: { current: 0 },
        tutorial: { status: 'active', step: 'wait-research-team-funds', resumeOnExit: true },
      },
      lastSavedAt: 1_000,
    });
    if (restored === null) throw new Error('Expected the research-team funding wait to be restored.');
    const runtime = createOfficeGameRuntime({ initialState: restored.state, developmentCheatsEnabled: true });
    expect(runtime.dispatch({ type: 'cheat/add-cash', amount: 449 })).toEqual({ accepted: true });
    expect(runtime.getDisplayModel().tutorial).toMatchObject({ step: 'wait-research-team-funds' });
    expect(runtime.dispatch({ type: 'cheat/add-cash', amount: 1 })).toEqual({ accepted: true });
    expect(runtime.getDisplayModel()).toMatchObject({
      speed: 0,
      tutorial: { status: 'active', step: 'start-research-seat-placement' },
    });
  });

  it('round-trips independently placed equipment for every facility', async () => {
    const repository = new DexieSaveRepository();
    const state = {
      ...createInitialGameState(),
      facilities: {
        facilities: [
          {
            id: 'home',
            definitionId: 'home',
            placedItems: [
              { itemId: 'rack-home', definitionId: 'server-rack', origin: { x: 0, y: 0 }, orientation: 'o000' as const, placementPolicy: 'player-managed' as const },
            ],
          },
          {
            id: 'office-1',
            definitionId: 'office',
            placedItems: [
              { itemId: 'rack-office', definitionId: 'server-rack', origin: { x: 1, y: 1 }, orientation: 'o000' as const, placementPolicy: 'player-managed' as const },
              { itemId: 'seat-office', definitionId: 'research-seat', origin: { x: 2, y: 1 }, orientation: 'o090' as const, placementPolicy: 'player-managed' as const },
            ],
          },
        ],
        inventory: [{ id: 'rack-inventory', definitionId: 'server-rack' }],
      },
    };

    await repository.saveSlot('slot-1', state, 1000);

    expect(await repository.loadSlot('slot-1')).toMatchObject({
      state: {
        facilities: state.facilities,
      },
    });
  });

  it('round-trips installed server identifiers and exact U positions independently from facility projections', async () => {
    const repository = new DexieSaveRepository();
    const state = {
      ...createInitialGameState(),
      servers: {
        installedServers: [{ serverItemId: 'server-1', definitionId: 'beginner-server', rackItemId: 'rack-home', startU: 5 }],
      },
    };

    await repository.saveSlot('slot-1', state, 1000);

    expect(await repository.loadSlot('slot-1')).toMatchObject({ state: { servers: state.servers } });
  });

  it('round-trips valid active research and rewards, then resumes on the next simulation tick', async () => {
    const repository = new DexieSaveRepository();
    const costs = createCostCatalog([
      { contentId: 'research/first', amount: 50 },
      { contentId: 'research/second', amount: 50 },
    ]);
    const researchCatalog = createResearchCatalog([
      { id: 'first', label: 'First', costContentId: 'research/first', requiredResearchPoints: 1, prerequisiteIds: [], rewards: [
        { type: 'unlock-content', contentId: 'block/input-starter' },
        { type: 'increase-server-capacity', mode: 'flat', amount: 5 },
        { type: 'increase-server-capacity', mode: 'percent', amount: 10 },
        { type: 'increase-research-power', amount: 2 },
      ] },
      { id: 'second', label: 'Second', costContentId: 'research/second', requiredResearchPoints: 10, prerequisiteIds: ['first'], rewards: [{ type: 'enhance-content', contentId: 'block/input-starter', enhancementId: 'input-v2' }] },
    ], costs);
    const facilityCatalog = createFacilityCatalog({
      facilities: [{ id: 'home', visualKey: 'home', monthlyRent: 0, floorTiles: [{ x: 0, y: 0 }] }],
      inventoryItems: [],
    }, costs);
    const serverCatalog = createServerCatalog({ personalPcCapacityPerDay: 15, racks: [], servers: [] }, facilityCatalog);
    const simulationCatalogs = {
      researchCatalog,
      facilityCatalog,
      workforceCatalog: INITIAL_WORKFORCE_CATALOG,
      serverCatalog,
      loanCatalog: INITIAL_LOAN_CATALOG,
      customerCatalog: INITIAL_GENERAL_CUSTOMER_CATALOG,
      customerSocialReviewCatalog: INITIAL_CUSTOMER_SOCIAL_REVIEW_CATALOG,
      demandEventCatalog: INITIAL_DEMAND_EVENT_CATALOG,
      modelBlockCatalog: INITIAL_MODEL_BLOCK_CATALOG,
      modelOperationsCatalog: INITIAL_MODEL_OPERATIONS_CATALOG,
      promotionCampaignCatalog: INITIAL_PROMOTION_CAMPAIGN_CATALOG,
      companyContractCatalog: INITIAL_COMPANY_CONTRACT_CATALOG,
    };
    const date = { year: 2026, month: 1, day: 3, weekday: 'saturday' } as const;
    const first = startResearch(createResearchState(), createCashState(100), researchCatalog, { researchId: 'first', date, confirmed: true });
    if (first.status !== 'success') throw new Error('test setup failed');
    const initial = createInitialGameState();
    const firstDone = executeGameSimulationCommand({
      ...initial, cash: first.cash, research: first.state,
      time: executeGameTimeCommand(initial.time, { type: 'time/set-speed', speed: 1 }),
    }, simulationCatalogs, { type: 'simulation/advance-real-time', elapsedRealMilliseconds: 1_250, reservedForContracts: 0 });
    const second = startResearch(firstDone.state.research, firstDone.state.cash, researchCatalog, { researchId: 'second', date, confirmed: true });
    if (second.status !== 'success') throw new Error('test setup failed');
    const partial = executeGameSimulationCommand({ ...firstDone.state, cash: second.cash, research: second.state }, simulationCatalogs, {
      type: 'simulation/advance-real-time', elapsedRealMilliseconds: 1_250, reservedForContracts: 0,
    });

    await repository.saveSlot('slot-1', partial.state, 1000);
    const restored = await repository.loadSlot('slot-1');
    if (restored === null) throw new Error('test setup failed');
    const resumed = executeGameSimulationCommand(restored.state, simulationCatalogs, {
      type: 'simulation/advance-real-time', elapsedRealMilliseconds: 1_250, reservedForContracts: 0,
    });

    expect(restored.state.research).toEqual(partial.state.research);
    expect(restored.state.research).toMatchObject({
      unlockedContentIds: ['block/input-starter'],
      permanentBonuses: { serverCapacityPerDayFlat: 5, serverCapacityPercent: 10, researchPowerFlat: 2 },
      activeResearch: { researchId: 'second', progress: 3 },
    });
    expect(resumed.state.research.activeResearch).toEqual({ researchId: 'second', progress: 6 });
  });

  it('round-trips separate editing and applied representative model configurations', async () => {
    const repository = new DexieSaveRepository();
    const date = { year: 2026, month: 1, day: 3, weekday: 'saturday' } as const;
    const started = startResearch(createResearchState(), createCashState(1_500), INITIAL_RESEARCH_CATALOG, {
      researchId: 'tutorial-basic', date, confirmed: true,
    });
    if (started.status !== 'success') throw new Error('test setup failed');
    const research = advanceResearch(started.state, INITIAL_RESEARCH_CATALOG, {
      elapsedGameHours: 120, totalResearchPower: 1, reservedForContracts: 0,
    });
    let modelGraph = createInitialGameState().modelGraph;
    for (const command of [
      { blockId: 'starter-input', slotId: 'input-representation' },
      { blockId: 'starter-core', slotId: 'core-architecture' },
      { blockId: 'starter-output', slotId: 'output-generation' },
    ]) {
      const result = placeModelBlock(modelGraph, research, INITIAL_MODEL_BLOCK_CATALOG, command);
      if (result.status !== 'success') throw new Error('test setup failed');
      modelGraph = result.state;
    }
    const applied = applyEditingModel(modelGraph, research, INITIAL_MODEL_BLOCK_CATALOG);
    if (applied.status !== 'success') throw new Error('test setup failed');
    const edited = removeModelBlock(applied.state, INITIAL_MODEL_BLOCK_CATALOG, { slotId: 'core-architecture' });
    if (edited.status !== 'success') throw new Error('test setup failed');
    const state = { ...createInitialGameState(), research, modelGraph: edited.state };

    await repository.saveSlot('slot-1', state, 1000);

    expect(await repository.loadSlot('slot-1')).toMatchObject({ state: { research, modelGraph: edited.state } });
    expect(edited.state.editing).not.toEqual(edited.state.service);
  });

  it('round-trips individual researcher pay and seat assignment', async () => {
    const repository = new DexieSaveRepository();
    const state = {
      ...createInitialGameState(),
      workforce: {
        ...createInitialGameState().workforce,
        researchers: [{ id: 'researcher-1', displayName: '서윤아', appearanceProfileId: 'researcher-seo-yuna', rank: 2 as const, researchPower: 2, monthlySalary: 500, assignment: { seatItemId: 'seat-1' } }],
      },
    };

    await repository.saveSlot('slot-1', state, 1000);

    expect(await repository.loadSlot('slot-1')).toMatchObject({ state: { workforce: state.workforce } });
  });

  it('round-trips aggregate customer demand, trust, and overload state', async () => {
    const repository = new DexieSaveRepository();
    const state = {
      ...createInitialGameState(),
      customers: {
        customerCount: 24,
        trust: 42.5,
        history: [{
          date: { year: 2026, month: 1, day: 4, weekday: 'sunday' as const },
          customerCount: 24,
          trust: 42.5,
          demandRequestsPerDay: 24,
          processedRequestsPerDay: 15,
          unprocessedRequestsPerDay: 9,
          revenuePerDay: 45,
        }],
        hourlyDemandHistory: [{
          dateTime: { year: 2026, month: 1, day: 4, weekday: 'sunday' as const, hour: 9 },
          demandRequestsPerDay: 24,
          processedRequestsPerDay: 15,
          unprocessedRequestsPerDay: 9,
        }],
        overload: { consecutiveGameHours: 26, stage: 'response-delay' as const },
        lastDemandRequestsPerDay: 24,
        lastProcessedRequestsPerDay: 15,
        lastUnprocessedRequestsPerDay: 9,
        lastRevenuePerDay: 45,
      },
    };

    await repository.saveSlot('slot-1', state, 1000);

    expect(await repository.loadSlot('slot-1')).toMatchObject({ state: { customers: state.customers } });
  });

  it('round-trips accumulated customer SNS occurrence history and its monotonic sequence', async () => {
    const repository = new DexieSaveRepository();
    const initial = createInitialGameState();
    const state = {
      ...initial,
      customerSocialReviews: {
        nextOccurrenceSequence: 1,
        history: [{
          occurrenceId: 'customer-social-review-1',
          sequence: 0,
          definitionId: 'customer-review-answer',
          kind: 'answer' as const,
          postedAt: { year: 2026, month: 1, day: 4, weekday: 'sunday' as const, hour: 9 },
          socialPost: {
            displayName: '서윤아',
            handle: '@yuna_notes',
            body: '저장 시점에 확정된 실제 후기입니다.',
            appearanceProfileId: 'researcher-seo-yuna',
          },
        }],
      },
    };

    await repository.saveSlot('slot-1', state, 1000);

    expect(await repository.loadSlot('slot-1')).toMatchObject({
      state: { customerSocialReviews: state.customerSocialReviews },
    });
  });

  it('round-trips active and historical public demand events', async () => {
    const repository = new DexieSaveRepository();
    const initial = createInitialGameState();
    const occurrence = {
      occurrenceId: 'public-demand-event-1',
      definitionId: 'viral-work-trend',
      startedAt: { year: 2026, month: 1, day: 4, weekday: 'sunday' as const, hour: 9 },
      endsAt: { year: 2026, month: 1, day: 6, weekday: 'tuesday' as const, hour: 9 },
      socialPost: {
        displayName: '트렌드 데스크',
        handle: '@trend_desk',
        body: '저장 시점에 확정된 수요 이벤트 게시물입니다.',
        appearanceProfileId: 'researcher-seo-yuna',
      },
    };
    const state = {
      ...initial,
      demandEvents: {
        activePublicEvent: {
          occurrenceId: occurrence.occurrenceId,
          definitionId: occurrence.definitionId,
          remainingGameHours: 24,
        },
        remainingGameHoursUntilNextPublicEvent: 0,
        nextPublicEventSequence: 1,
        history: [occurrence],
      },
    };

    await repository.saveSlot('slot-1', state, 1000);

    expect(await repository.loadSlot('slot-1')).toMatchObject({ state: { demandEvents: state.demandEvents } });
  });

  it('round-trips an active data-defined promotion campaign', async () => {
    const repository = new DexieSaveRepository();
    const date = { year: 2026, month: 1, day: 3, weekday: 'saturday' } as const;
    const started = startPromotionCampaign(createInitialGameState().promotionCampaign, createCashState(1_500), INITIAL_PROMOTION_CAMPAIGN_CATALOG, {
      campaignId: 'local-launch', date,
    });
    if (started.status !== 'success') throw new Error('test setup failed');
    const state = { ...createInitialGameState(), cash: started.cash, promotionCampaign: started.state };

    await repository.saveSlot('slot-1', state, 1000);

    expect(await repository.loadSlot('slot-1')).toMatchObject({ state: { cash: started.cash, promotionCampaign: started.state } });
  });

  it('round-trips an active company contract and board refresh state', async () => {
    const repository = new DexieSaveRepository();
    const state = {
      ...createInitialGameState(),
      companyContracts: {
        board: { candidateContractIds: ['research-partner', 'server-scale', 'research-accelerator'], remainingGameHoursUntilRefresh: 120, refreshSequence: 1 },
        activeContract: { contractId: 'research-partner', remainingGameHours: 80 },
      },
    };

    await repository.saveSlot('slot-1', state, 1000);

    expect(await repository.loadSlot('slot-1')).toMatchObject({ state: { companyContracts: state.companyContracts } });
  });

  it('round-trips active loans and an accrued economy settlement state', async () => {
    const repository = new DexieSaveRepository();
    const date = { year: 2026, month: 1, day: 3, weekday: 'saturday' } as const;
    const initial = createInitialGameState();
    const borrowed = takeLoan(initial.economy, initial.cash, INITIAL_LOAN_CATALOG, { productId: 'small', date });
    if (borrowed.status !== 'success') throw new Error('test setup failed');
    const state = { ...initial, cash: borrowed.cash, economy: borrowed.state };

    await repository.saveSlot('slot-1', state, 1000);

    expect(await repository.loadSlot('slot-1')).toMatchObject({
      state: {
        cash: borrowed.cash,
        economy: {
          ...borrowed.state,
          activeLoans: [{
            productId: 'small',
            interestAccrualStartDate: date,
            nextInterestDate: { year: 2026, month: 2, day: 6, weekday: 'friday' },
          }],
        },
      },
    });
    expect('billingDay' in borrowed.state.activeLoans[0]!).toBe(false);
  });
});
