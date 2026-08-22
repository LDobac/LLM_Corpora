import { describe, expect, it } from 'vitest';
import { createResearchCatalog } from '../domain/Research';
import { createGameContent } from './GameContent';
import {
  INITIAL_COST_CATALOG,
  INITIAL_GAME_CONTENT,
} from './InitialGameContent';

describe('createGameContent', () => {
  it('accepts a data-defined starting facility instead of requiring the home id', () => {
    const facilityCatalog = {
      ...INITIAL_GAME_CONTENT.facilityCatalog,
      facilitiesById: {
        ...INITIAL_GAME_CONTENT.facilityCatalog.facilitiesById,
        'starter-office': {
          ...INITIAL_GAME_CONTENT.facilityCatalog.facilitiesById['starter-office']!,
          releasable: false,
        },
      },
    };
    const content = createGameContent({
      ...INITIAL_GAME_CONTENT,
      facilityCatalog,
      serverCatalog: { ...INITIAL_GAME_CONTENT.serverCatalog, facilityCatalog },
      setup: {
        ...INITIAL_GAME_CONTENT.setup,
        startingFacilityDefinitionId: 'starter-office',
        startingEquipment: INITIAL_GAME_CONTENT.setup.startingEquipment.map((equipment) => ({
          ...equipment,
          facilityId: 'starter-office',
        })),
        startingPlacedItems: INITIAL_GAME_CONTENT.setup.startingPlacedItems.map((item) => ({
          ...item,
          facilityId: 'starter-office',
        })),
      },
    });

    expect(content.setup.startingFacilityDefinitionId).toBe('starter-office');
  });

  it('requires a selector icon for every production facility', () => {
    const facilityCatalog = {
      ...INITIAL_GAME_CONTENT.facilityCatalog,
      facilitiesById: {
        ...INITIAL_GAME_CONTENT.facilityCatalog.facilitiesById,
        home: {
          ...INITIAL_GAME_CONTENT.facilityCatalog.facilitiesById.home!,
          selectorIcon: undefined,
        },
      },
    };

    expect(() => createGameContent({
      ...INITIAL_GAME_CONTENT,
      facilityCatalog,
      serverCatalog: { ...INITIAL_GAME_CONTENT.serverCatalog, facilityCatalog },
    })).toThrow("Missing selector icon for facility 'home'");
  });

  it('rejects invalid starter fixture references, placement, overlap, and fixed fixtures in releasable facilities', () => {
    const baseItem = INITIAL_GAME_CONTENT.setup.startingPlacedItems[0]!;

    expect(() => createGameContent({
      ...INITIAL_GAME_CONTENT,
      setup: { ...INITIAL_GAME_CONTENT.setup, startingPlacedItems: [{ ...baseItem, definitionId: 'missing' }] },
    })).toThrow("Unknown starting placed item 'missing'");

    expect(() => createGameContent({
      ...INITIAL_GAME_CONTENT,
      setup: { ...INITIAL_GAME_CONTENT.setup, startingPlacedItems: [{ ...baseItem, definitionId: 'efficient-server' }] },
    })).toThrow("Starting item 'home-personal-pc-desk' is not placeable");

    expect(() => createGameContent({
      ...INITIAL_GAME_CONTENT,
      setup: { ...INITIAL_GAME_CONTENT.setup, startingPlacedItems: [{ ...baseItem, origin: { x: 99, y: 99 } }] },
    })).toThrow("Invalid placement for starting item 'home-personal-pc-desk'");

    expect(() => createGameContent({
      ...INITIAL_GAME_CONTENT,
      setup: { ...INITIAL_GAME_CONTENT.setup, startingPlacedItems: [baseItem, { ...baseItem, itemId: 'overlap' }] },
    })).toThrow("Overlapping starting item 'overlap'");

    expect(() => createGameContent({
      ...INITIAL_GAME_CONTENT,
      setup: {
        ...INITIAL_GAME_CONTENT.setup,
        startingPlacedItems: [
          INITIAL_GAME_CONTENT.setup.startingPlacedItems[0]!,
          { ...INITIAL_GAME_CONTENT.setup.startingPlacedItems[1]!, orientation: 'o090' },
        ],
      },
    })).not.toThrow();

    expect(() => createGameContent({
      ...INITIAL_GAME_CONTENT,
      setup: {
        ...INITIAL_GAME_CONTENT.setup,
        startingFacilityDefinitionId: 'starter-office',
        startingEquipment: INITIAL_GAME_CONTENT.setup.startingEquipment.map((item) => ({ ...item, facilityId: 'starter-office' })),
        startingPlacedItems: [{ ...baseItem, facilityId: 'starter-office' }],
      },
    })).toThrow("Fixed starting item 'home-personal-pc-desk' requires a non-releasable facility");
  });

  it('requires one fixed o000 founder workstation in the starting layout', () => {
    const [desk, rack] = INITIAL_GAME_CONTENT.setup.startingPlacedItems;

    expect(() => createGameContent({
      ...INITIAL_GAME_CONTENT,
      setup: { ...INITIAL_GAME_CONTENT.setup, startingPlacedItems: [rack!] },
    })).toThrow(/exactly one founder workstation/i);
    expect(() => createGameContent({
      ...INITIAL_GAME_CONTENT,
      setup: { ...INITIAL_GAME_CONTENT.setup, startingPlacedItems: [{ ...desk!, placementPolicy: 'player-managed' }, rack!] },
    })).toThrow(/founder workstation.*fixed/i);
    expect(() => createGameContent({
      ...INITIAL_GAME_CONTENT,
      setup: { ...INITIAL_GAME_CONTENT.setup, startingPlacedItems: [{ ...desk!, orientation: 'o090' }, rack!] },
    })).toThrow(/founder workstation.*o000/i);
  });

  it('rejects a research unlock that points at an unknown model block', () => {
    const researchCatalog = createResearchCatalog([
      {
        id: 'broken-unlock',
        costContentId: 'research/tutorial-basic',
        requiredResearchPoints: 1,
        prerequisiteIds: [],
        rewards: [{ type: 'unlock-content', contentId: 'model-block/missing' }],
      },
    ], INITIAL_COST_CATALOG);

    expect(() => createGameContent({ ...INITIAL_GAME_CONTENT, researchCatalog })).toThrow(
      "Unknown model content reward 'model-block/missing'",
    );
  });

  it('requires player-facing labels and render data in assembled production content', () => {
    const facilities = {
      ...INITIAL_GAME_CONTENT.facilityCatalog,
      facilitiesById: {
        ...INITIAL_GAME_CONTENT.facilityCatalog.facilitiesById,
        home: {
          ...INITIAL_GAME_CONTENT.facilityCatalog.facilitiesById.home!,
          label: undefined,
        },
      },
    };

    expect(() => createGameContent({
      ...INITIAL_GAME_CONTENT,
      facilityCatalog: facilities,
      serverCatalog: { ...INITIAL_GAME_CONTENT.serverCatalog, facilityCatalog: facilities },
    })).toThrow("Missing label for facility 'home'");
  });

  it('requires a background gradient for every production facility', () => {
    const facilities = {
      ...INITIAL_GAME_CONTENT.facilityCatalog,
      facilitiesById: {
        ...INITIAL_GAME_CONTENT.facilityCatalog.facilitiesById,
        home: {
          ...INITIAL_GAME_CONTENT.facilityCatalog.facilitiesById.home!,
          backgroundGradient: undefined,
        },
      },
    };

    expect(() => createGameContent({
      ...INITIAL_GAME_CONTENT,
      facilityCatalog: facilities,
      serverCatalog: { ...INITIAL_GAME_CONTENT.serverCatalog, facilityCatalog: facilities },
    })).toThrow("Missing background gradient for facility 'home'");
  });

  it('rejects a research enhancement that is absent from its model block data', () => {
    const researchCatalog = createResearchCatalog([
      {
        id: 'broken-enhancement',
        costContentId: 'research/tutorial-basic',
        requiredResearchPoints: 1,
        prerequisiteIds: [],
        rewards: [{
          type: 'enhance-content',
          contentId: 'model-block/starter-core',
          enhancementId: 'missing-enhancement',
        }],
      },
    ], INITIAL_COST_CATALOG);

    expect(() => createGameContent({ ...INITIAL_GAME_CONTENT, researchCatalog })).toThrow(
      "Unknown model enhancement 'model-block/starter-core:missing-enhancement'",
    );
  });

  it('accepts company-wide permanent rewards without treating them as model references', () => {
    const researchCatalog = createResearchCatalog([INITIAL_GAME_CONTENT.researchCatalog.definitionsById['tutorial-basic']!, {
      id: 'company-upgrade',
      costContentId: 'research/tutorial-basic',
      requiredResearchPoints: 1,
      prerequisiteIds: [],
      rewards: [
        { type: 'increase-server-capacity', mode: 'percent', amount: 10 },
        { type: 'increase-research-power', amount: 1 },
      ],
    }], INITIAL_COST_CATALOG);

    expect(createGameContent({ ...INITIAL_GAME_CONTENT, researchCatalog }).researchCatalog).toBe(researchCatalog);
  });

  it('rejects a public demand event whose SNS author has no character appearance', () => {
    const first = INITIAL_GAME_CONTENT.demandEventCatalog.publicEvents[0]!;
    const demandEventCatalog = {
      ...INITIAL_GAME_CONTENT.demandEventCatalog,
      publicEvents: [{
        ...first,
        socialPost: { ...first.socialPost, appearanceProfileId: 'missing-profile' },
      }],
    };

    expect(() => createGameContent({ ...INITIAL_GAME_CONTENT, demandEventCatalog })).toThrow(
      `Unknown demand event appearance '${first.id}:missing-profile'`,
    );
  });
});
