import { describe, expect, it } from 'vitest';
import { createCashState } from '../domain/Cash';
import { advanceResearch, createResearchState, startResearch } from '../domain/Research';
import { getModelGraphDisplay, createModelGraphState } from '../domain/ModelGraph';
import { INITIAL_MODEL_BLOCK_CATALOG, INITIAL_RESEARCH_CATALOG } from './InitialGameContent';

const date = { year: 2026, month: 1, day: 3, weekday: 'saturday' } as const;

describe('initial model block content', () => {
  it('keeps editable placeholder main, auxiliary, and socket block templates in data', () => {
    expect(Object.values(INITIAL_MODEL_BLOCK_CATALOG.blocksById)).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: 'starter-input', kind: 'main', compatibleSlotIds: ['input-representation'] }),
      expect.objectContaining({ id: 'placeholder-context-module', kind: 'auxiliary' }),
      expect.objectContaining({ id: 'placeholder-cache-enhancement', kind: 'socket-enhancement' }),
    ]));
    expect(INITIAL_MODEL_BLOCK_CATALOG.mainSlotIds).toEqual(['input-representation', 'core-architecture', 'output-generation']);
  });

  it('unlocks exactly the three data-defined starter blocks when tutorial research completes', () => {
    const started = startResearch(createResearchState(), createCashState(1_500), INITIAL_RESEARCH_CATALOG, {
      researchId: 'tutorial-basic', date, confirmed: true,
    });
    if (started.status !== 'success') throw new Error('test setup failed');
    const research = advanceResearch(started.state, INITIAL_RESEARCH_CATALOG, {
      elapsedGameHours: 120, totalResearchPower: 1, reservedForContracts: 0,
    });
    const display = getModelGraphDisplay(createModelGraphState(), research, INITIAL_MODEL_BLOCK_CATALOG);

    expect(display.availableBlocks.map((block) => block.id)).toEqual(['starter-input', 'starter-core', 'starter-output']);
  });
});
