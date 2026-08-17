import { describe, expect, it } from 'vitest';
import { createResearchState } from './Research';
import { applyEditingModel, createModelBlockCatalog, createModelGraphState, getMaximumResearchModelPerformance, getModelGraphDisplay, placeModelBlock, removeModelBlock } from './ModelGraph';

const catalog = createModelBlockCatalog({
  slots: [
    { id: 'input', kind: 'main', label: '입력 표현' }, { id: 'core', kind: 'main', label: '핵심 아키텍처' }, { id: 'output', kind: 'main', label: '출력 생성' },
    { id: 'input-aux', kind: 'auxiliary', mainSlotId: 'input', label: '입력 보조' },
  ],
  blocks: [
    { id: 'starter-input', contentId: 'model-block/starter-input', label: '시작 입력', visualKey: 'input', kind: 'main', compatibleSlotIds: ['input'], sockets: [{ id: 'cache-1', label: '캐시 1', compatibleEnhancementBlockIds: ['input-cache'] }, { id: 'cache-2', label: '캐시 2', compatibleEnhancementBlockIds: ['input-cache', 'core-efficiency'] }], stats: { quality: 1, hallucinationRate: 0, generationSpeed: 0, contextWindow: 1, serverLoad: 0 } },
    { id: 'input-alternative', contentId: 'model-block/input-alternative', label: '대체 입력', visualKey: 'input-alt', kind: 'main', compatibleSlotIds: ['input'], sockets: [{ id: 'alt-1', label: '대체 1', compatibleEnhancementBlockIds: ['input-cache'] }, { id: 'alt-2', label: '대체 2', compatibleEnhancementBlockIds: ['input-cache'] }], stats: { quality: 2, hallucinationRate: 0, generationSpeed: -1, contextWindow: 2, serverLoad: 1 } },
    { id: 'starter-core', contentId: 'model-block/starter-core', label: '시작 핵심', visualKey: 'core', kind: 'main', compatibleSlotIds: ['core'], sockets: [{ id: 'speed-1', label: '속도 1', compatibleEnhancementBlockIds: ['core-efficiency'] }, { id: 'speed-2', label: '속도 2', compatibleEnhancementBlockIds: ['core-efficiency'] }], enhancementStatsById: { 'core-v2': { quality: 2, hallucinationRate: 0, generationSpeed: 0, contextWindow: 0, serverLoad: 0 } }, stats: { quality: 2, hallucinationRate: 0, generationSpeed: 0, contextWindow: 0, serverLoad: 1 } },
    { id: 'starter-output', contentId: 'model-block/starter-output', label: '시작 출력', visualKey: 'output', kind: 'main', compatibleSlotIds: ['output'], sockets: [{ id: 'output-1', label: '출력 1', compatibleEnhancementBlockIds: ['core-efficiency'] }, { id: 'output-2', label: '출력 2', compatibleEnhancementBlockIds: ['core-efficiency'] }], stats: { quality: 0, hallucinationRate: -1, generationSpeed: 1, contextWindow: 0, serverLoad: 0 } },
    { id: 'input-context', contentId: 'model-block/input-context', label: '문맥 보조', visualKey: 'context', kind: 'auxiliary', compatibleSlotIds: ['input-aux'], compatibleParentBlockIds: ['starter-input'], stats: { quality: 0, hallucinationRate: 0, generationSpeed: 0, contextWindow: 2, serverLoad: 1 } },
    { id: 'input-cache', contentId: 'model-block/input-cache', label: '캐시 강화', visualKey: 'cache', kind: 'socket-enhancement', compatibleSlotIds: [], stats: { quality: 0, hallucinationRate: 0, generationSpeed: 1, contextWindow: 0, serverLoad: -0.5 } },
    { id: 'core-efficiency', contentId: 'model-block/core-efficiency', label: '핵심 효율', visualKey: 'efficiency', kind: 'socket-enhancement', compatibleSlotIds: [], stats: { quality: 0, hallucinationRate: 0, generationSpeed: 1, contextWindow: 0, serverLoad: -0.5 } },
  ],
});

const unlocked = { ...createResearchState(), unlockedContentIds: Object.values(catalog.blocksById).map((block) => block.contentId) };
const enhanced = { ...unlocked, enhancementsByContentId: { 'model-block/starter-core': ['core-v2'] } };

function place(state: ReturnType<typeof createModelGraphState>, blockId: string, slotId: string) {
  const result = placeModelBlock(state, unlocked, catalog, { blockId, slotId, confirmed: true });
  if (result.status !== 'success') throw new Error('test setup failed');
  return result.state;
}

describe('model graph', () => {
  it('derives each status-bar scale from a legal all-research build and its enhancements', () => {
    const allResearch = {
      costs: { amountsByContentId: {} },
      definitionsById: {
        complete: {
          id: 'complete',
          costContentId: 'research/complete',
          requiredResearchPoints: 1,
          prerequisiteIds: [],
          rewards: [
            ...Object.values(catalog.blocksById).map((block) => ({ type: 'unlock-content' as const, contentId: block.contentId })),
            { type: 'enhance-content' as const, contentId: 'model-block/starter-core', enhancementId: 'core-v2' },
          ],
        },
      },
    };

    expect(getMaximumResearchModelPerformance(catalog, allResearch)).toEqual({
      quality: 6,
      hallucinationRate: -1,
      generationSpeed: 7,
      contextWindow: 3,
      serverLoad: 2,
    });
  });

  it('uses data-defined slots and blocks, and requires two sockets on every main block', () => {
    expect(getModelGraphDisplay(createModelGraphState(), unlocked, catalog).availableBlocks).toEqual(expect.arrayContaining([expect.objectContaining({ id: 'starter-input', compatibleSlotIds: ['input'] })]));
    expect(() => createModelBlockCatalog({ slots: [{ id: 'input', kind: 'main', label: '입력' }, { id: 'core', kind: 'main', label: '핵심' }, { id: 'output', kind: 'main', label: '출력' }], blocks: [
      { id: 'one', contentId: 'one', label: '하나', visualKey: 'one', kind: 'main', compatibleSlotIds: ['input'], stats: { quality: 0, hallucinationRate: 0, generationSpeed: 0, contextWindow: 0, serverLoad: 0 } },
    ] })).toThrow('exactly two sockets');
  });

  it('rejects auxiliary content that names a non-main block as its compatible parent', () => {
    expect(() => createModelBlockCatalog({
      slots: Object.values(catalog.slotsById),
      blocks: [
        ...Object.values(catalog.blocksById),
        {
          id: 'broken-parent-module',
          contentId: 'model-block/broken-parent-module',
          label: '잘못된 부모 모듈',
          visualKey: 'broken-parent-module',
          kind: 'auxiliary',
          compatibleSlotIds: ['input-aux'],
          compatibleParentBlockIds: ['input-context'],
          stats: { quality: 0, hallucinationRate: 0, generationSpeed: 0, contextWindow: 1, serverLoad: 0 },
        },
      ],
    })).toThrow("Invalid model block parent compatibility 'broken-parent-module'");
  });

  it('requires unlocked compatible blocks, confirmation for replacement, and a parent main block for auxiliary and socket blocks', () => {
    const empty = createModelGraphState();
    expect(placeModelBlock(empty, createResearchState(), catalog, { blockId: 'starter-input', slotId: 'input', confirmed: true })).toEqual(expect.objectContaining({ status: 'rejected', reason: 'model-block-not-unlocked' }));
    expect(placeModelBlock(empty, unlocked, catalog, { blockId: 'input-cache', slotId: 'input/socket/cache-1', confirmed: true })).toEqual(expect.objectContaining({ status: 'rejected', reason: 'unknown-model-block-or-slot' }));
    expect(placeModelBlock(empty, unlocked, catalog, { blockId: 'input-context', slotId: 'input-aux', confirmed: true })).toEqual(expect.objectContaining({ status: 'rejected', reason: 'model-parent-slot-empty' }));
    const input = place(empty, 'starter-input', 'input');
    expect(placeModelBlock(input, unlocked, catalog, { blockId: 'input-alternative', slotId: 'input', confirmed: false })).toEqual(expect.objectContaining({ status: 'confirmation-required', comparison: expect.objectContaining({ previousBlockId: 'starter-input', nextBlockId: 'input-alternative' }) }));
    const withDependents = place(place(input, 'input-context', 'input-aux'), 'input-cache', 'input/socket/cache-1');
    const preview = placeModelBlock(withDependents, unlocked, catalog, { blockId: 'input-alternative', slotId: 'input', confirmed: false });
    const replaced = place(withDependents, 'input-alternative', 'input');
    expect(preview).toEqual(expect.objectContaining({ status: 'confirmation-required', comparison: expect.objectContaining({ previousStats: expect.objectContaining({ quality: 1, contextWindow: 3, serverLoad: 0.5 }), nextStats: expect.objectContaining({ quality: 2, contextWindow: 2, serverLoad: 1 }), serverLoadChange: 0.5 }) }));
    expect(replaced.editing.installations).toEqual([{ slotId: 'input', blockId: 'input-alternative' }]);
  });

  it('derives all main, auxiliary and per-block socket connections automatically', () => {
    let state = createModelGraphState();
    state = place(state, 'starter-input', 'input');
    state = place(state, 'starter-core', 'core');
    state = place(state, 'starter-output', 'output');
    state = place(state, 'input-context', 'input-aux');
    state = place(state, 'input-cache', 'input/socket/cache-1');
    const display = getModelGraphDisplay(state, unlocked, catalog);

    expect(display.editing.connections).toEqual([
      { fromSlotId: 'input', toSlotId: 'core' }, { fromSlotId: 'core', toSlotId: 'output' },
      { fromSlotId: 'input', toSlotId: 'input-aux' }, { fromSlotId: 'input', toSlotId: 'input/socket/cache-1' },
    ]);
  });

  it('projects exact compatible block ids for static and dynamic slots', () => {
    const state = place(createModelGraphState(), 'starter-input', 'input');
    const slots = getModelGraphDisplay(state, unlocked, catalog).editing.slots;

    expect(slots.find((slot) => slot.id === 'input')?.compatibleBlockIds).toEqual(['starter-input', 'input-alternative']);
    expect(slots.find((slot) => slot.id === 'input-aux')?.compatibleBlockIds).toEqual(['input-context']);
    expect(slots.find((slot) => slot.id === 'input/socket/cache-1')?.compatibleBlockIds).toEqual(['input-cache']);
    expect(slots.find((slot) => slot.id === 'input/socket/cache-2')?.compatibleBlockIds).toEqual(['input-cache', 'core-efficiency']);
  });

  it('projects the exact compatible target and clamped before-after delta for each available block', () => {
    const emptyDisplay = getModelGraphDisplay(createModelGraphState(), unlocked, catalog);
    expect(emptyDisplay.availableBlocks.find((block) => block.id === 'input-context')?.placementPreview).toBeNull();

    const state = place(createModelGraphState(), 'starter-input', 'input');
    const display = getModelGraphDisplay(state, unlocked, catalog);
    expect(display.availableBlocks.find((block) => block.id === 'input-context')?.placementPreview?.targetSlotId).toBe('input-aux');
    expect(display.availableBlocks.find((block) => block.id === 'core-efficiency')?.placementPreview?.targetSlotId).toBe('input/socket/cache-2');
    expect(display.availableBlocks.find((block) => block.id === 'input-cache')?.placementPreview).toEqual({
      targetSlotId: 'input/socket/cache-1',
      before: { quality: 1, hallucinationRate: 0, generationSpeed: 0, contextWindow: 1, serverLoad: 0 },
      after: { quality: 1, hallucinationRate: 0, generationSpeed: 1, contextWindow: 1, serverLoad: 0 },
      delta: { quality: 0, hallucinationRate: 0, generationSpeed: 1, contextWindow: 0, serverLoad: 0 },
    });
  });

  it('sums server load independent of installation order and snapshots research enhancements only on apply', () => {
    let first = createModelGraphState();
    first = place(first, 'starter-input', 'input');
    first = place(first, 'input-cache', 'input/socket/cache-1');
    first = place(first, 'starter-core', 'core');
    first = place(first, 'core-efficiency', 'core/socket/speed-1');
    first = place(first, 'starter-output', 'output');
    let second = createModelGraphState();
    second = place(second, 'starter-input', 'input'); second = place(second, 'starter-core', 'core'); second = place(second, 'starter-output', 'output'); second = place(second, 'input-cache', 'input/socket/cache-1'); second = place(second, 'core-efficiency', 'core/socket/speed-1');
    const applied = applyEditingModel(first, enhanced, catalog);
    if (applied.status !== 'success') throw new Error('test setup failed');
    const edited = removeModelBlock(applied.state, catalog, { slotId: 'core' });
    if (edited.status !== 'success') throw new Error('test setup failed');
    const display = getModelGraphDisplay(edited.state, enhanced, catalog);

    expect(getModelGraphDisplay(first, unlocked, catalog).editing.performance.serverLoad).toBe(getModelGraphDisplay(second, unlocked, catalog).editing.performance.serverLoad);
    expect(getModelGraphDisplay(first, unlocked, catalog).editing.performance.serverLoad).toBe(0);
    expect(display.editing.performance.quality).toBe(1);
    expect(display.service?.performance.quality).toBe(5);
    expect(edited.state.service).not.toEqual(edited.state.editing);
  });
});
