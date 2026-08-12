import { describe, expect, it } from 'vitest';
import { createResearchCatalog } from '../domain/Research';
import { createGameContent } from './GameContent';
import {
  INITIAL_COST_CATALOG,
  INITIAL_GAME_CONTENT,
} from './InitialGameContent';

describe('createGameContent', () => {
  it('accepts a data-defined starting facility instead of requiring the home id', () => {
    const content = createGameContent({
      ...INITIAL_GAME_CONTENT,
      setup: {
        ...INITIAL_GAME_CONTENT.setup,
        startingFacilityDefinitionId: 'starter-office',
        startingEquipment: INITIAL_GAME_CONTENT.setup.startingEquipment.map((equipment) => ({
          ...equipment,
          facilityId: 'starter-office',
        })),
      },
    });

    expect(content.setup.startingFacilityDefinitionId).toBe('starter-office');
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
    const researchCatalog = createResearchCatalog([{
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
});
