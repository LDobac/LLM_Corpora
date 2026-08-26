import { describe, expect, it } from 'vitest';
import { createResearchCatalog } from '../domain/Research';
import { createGameContent } from './GameContent';
import {
  INITIAL_COST_CATALOG,
  INITIAL_GAME_CONTENT,
} from './InitialGameContent';

describe('createGameContent', () => {
  it('requires the configured next tutorial research to exist and follow the basic tutorial research directly', () => {
    expect(() => createGameContent({
      ...INITIAL_GAME_CONTENT,
      tutorial: { ...INITIAL_GAME_CONTENT.tutorial, nextResearchId: 'missing-research' },
    })).toThrow("Unknown tutorial next research 'missing-research'");

    expect(() => createGameContent({
      ...INITIAL_GAME_CONTENT,
      tutorial: { ...INITIAL_GAME_CONTENT.tutorial, nextResearchId: 'production-mastery' },
    })).toThrow("Tutorial next research 'production-mastery' must follow the basic tutorial research directly");
  });

  it('requires setup and workforce to share the canonical founder person id', () => {
    expect(() => createGameContent({
      ...INITIAL_GAME_CONTENT,
      setup: {
        ...INITIAL_GAME_CONTENT.setup,
        founder: { ...INITIAL_GAME_CONTENT.setup.founder, id: 'alternate-founder' },
      },
    } as unknown as typeof INITIAL_GAME_CONTENT)).toThrow('Invalid founder definition.');
  });

  it('accepts a data-defined starting facility instead of requiring the home id', () => {
    const facilityCatalog = INITIAL_GAME_CONTENT.facilityCatalog;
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

  it('rejects invalid starter fixture references, placement, overlap, and items outside the starting facility', () => {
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
        startingPlacedItems: [{ ...baseItem, facilityId: 'starter-office' }],
      },
    })).toThrow("Starting placed item 'home-personal-pc-desk' is outside the starting facility");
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
      ...Object.values(INITIAL_GAME_CONTENT.researchCatalog.definitionsById),
      {
        id: 'broken-unlock',
        label: '잘못된 해금 연구',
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

  it('requires exactly one singularity ending completion effect in assembled game content', () => {
    const definitions = Object.values(INITIAL_GAME_CONTENT.researchCatalog.definitionsById);
    const withoutEnding = createResearchCatalog(definitions.map((definition) => (
      definition.completionEffect === undefined
        ? definition
        : { ...definition, completionEffect: undefined }
    )), INITIAL_COST_CATALOG);
    const ending = definitions.find((definition) => definition.completionEffect?.ending === 'singularity')!;
    const withDuplicateEnding = {
      ...INITIAL_GAME_CONTENT.researchCatalog,
      definitionsById: {
        ...INITIAL_GAME_CONTENT.researchCatalog.definitionsById,
        'duplicate-ending': { ...ending, id: 'duplicate-ending', label: '중복 엔딩 연구' },
      },
    };

    expect(() => createGameContent({ ...INITIAL_GAME_CONTENT, researchCatalog: withoutEnding })).toThrow(
      "Game content must define exactly one 'singularity' research completion effect.",
    );
    expect(() => createGameContent({ ...INITIAL_GAME_CONTENT, researchCatalog: withDuplicateEnding })).toThrow(
      "Game content must define exactly one 'singularity' research completion effect.",
    );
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
      ...Object.values(INITIAL_GAME_CONTENT.researchCatalog.definitionsById),
      {
        id: 'broken-enhancement',
        label: '잘못된 강화 연구',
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

  it('rejects duplicate model unlock and enhancement rewards across the research graph', () => {
    const definitions = Object.values(INITIAL_GAME_CONTENT.researchCatalog.definitionsById);
    const duplicateUnlock = createResearchCatalog(definitions.map((definition) => (
      definition.id === 'data-foundations'
        ? { ...definition, rewards: [...definition.rewards, { type: 'unlock-content' as const, contentId: 'model-block/starter-input' }] }
        : definition
    )), INITIAL_COST_CATALOG);
    const duplicateEnhancement = createResearchCatalog(definitions.map((definition) => (
      definition.id === 'data-foundations'
        ? {
          ...definition,
          rewards: [...definition.rewards, {
            type: 'enhance-content' as const,
            contentId: 'model-block/starter-input',
            enhancementId: 'starter-input-refinement',
          }],
        }
        : definition
    )), INITIAL_COST_CATALOG);

    expect(() => createGameContent({ ...INITIAL_GAME_CONTENT, researchCatalog: duplicateUnlock })).toThrow(
      "Duplicate model unlock reward 'model-block/starter-input'",
    );
    expect(() => createGameContent({ ...INITIAL_GAME_CONTENT, researchCatalog: duplicateEnhancement })).toThrow(
      "Duplicate model enhancement reward 'model-block/starter-input:starter-input-refinement'",
    );
  });

  it('rejects model blocks and declared enhancements that cannot be reached through research', () => {
    const definitions = Object.values(INITIAL_GAME_CONTENT.researchCatalog.definitionsById);
    const missingUnlock = createResearchCatalog(definitions.map((definition) => (
      definition.id === 'compact-representation' ? { ...definition, rewards: [] } : definition
    )), INITIAL_COST_CATALOG);
    const orphanEnhancement = createResearchCatalog(definitions.map((definition) => (
      definition.id === 'starter-input-refinement' ? { ...definition, rewards: [] } : definition
    )), INITIAL_COST_CATALOG);
    const enhancementBeforeUnlock = createResearchCatalog(definitions.map((definition) => (
      definition.id === 'starter-input-refinement' ? { ...definition, prerequisiteIds: [] } : definition
    )), INITIAL_COST_CATALOG);

    expect(() => createGameContent({ ...INITIAL_GAME_CONTENT, researchCatalog: missingUnlock })).toThrow(
      "Missing model unlock reward 'model-block/compact-embedding'",
    );
    expect(() => createGameContent({ ...INITIAL_GAME_CONTENT, researchCatalog: orphanEnhancement })).toThrow(
      "Missing model enhancement reward 'model-block/starter-input:starter-input-refinement'",
    );
    expect(() => createGameContent({ ...INITIAL_GAME_CONTENT, researchCatalog: enhancementBeforeUnlock })).toThrow(
      "Model enhancement precedes unlock 'model-block/starter-input:starter-input-refinement'",
    );
  });

  it('accepts company-wide permanent rewards without treating them as model references', () => {
    const researchCatalog = createResearchCatalog([...Object.values(INITIAL_GAME_CONTENT.researchCatalog.definitionsById), {
      id: 'company-upgrade',
      label: '회사 업그레이드',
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
    const firstPost = first.socialPostVariants[0]!;
    const demandEventCatalog = {
      ...INITIAL_GAME_CONTENT.demandEventCatalog,
      publicEvents: [{
        ...first,
        socialPostVariants: [
          { ...firstPost, appearanceProfileId: 'missing-profile' },
          ...first.socialPostVariants.slice(1),
        ],
      }],
    };

    expect(() => createGameContent({ ...INITIAL_GAME_CONTENT, demandEventCatalog })).toThrow(
      `Unknown demand event appearance '${first.id}:missing-profile'`,
    );
  });

  it('rejects a customer review persona whose appearance is absent from workforce content', () => {
    const firstPersona = INITIAL_GAME_CONTENT.customerSocialReviewCatalog.personas[0]!;
    const customerSocialReviewCatalog = {
      ...INITIAL_GAME_CONTENT.customerSocialReviewCatalog,
      personas: [
        { ...firstPersona, appearanceProfileId: 'missing-profile' },
        ...INITIAL_GAME_CONTENT.customerSocialReviewCatalog.personas.slice(1),
      ],
    };

    expect(() => createGameContent({ ...INITIAL_GAME_CONTENT, customerSocialReviewCatalog })).toThrow(
      `Unknown customer social review appearance '${firstPersona.id}:missing-profile'`,
    );
  });
});
