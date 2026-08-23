import { describe, expect, it } from 'vitest';
import { createResearchState } from './Research';
import {
  addModelSubBlock,
  applyEditingModel,
  assertValidModelGraphState,
  connectModelSubBlock,
  createModelBlockCatalog,
  createModelGraphState,
  getMaximumResearchModelPerformance,
  getModelGraphDisplay,
  placeModelBlock,
  removeModelBlock,
} from './ModelGraph';
import { createModelOperationsCatalog } from './ModelOperations';

const operations = createModelOperationsCatalog({
  baseRequestSalePrice: 2,
  qualityRequestSalePricePerPoint: 0.5,
  minimumRequestSalePrice: 1,
  maximumRequestSalePrice: 25,
  baseServerBurden: 0.6,
  qualityServerBurdenPerPoint: 0.15,
  hallucinationServerBurdenReductionPerPoint: 0.05,
  generationSpeedServerBurdenReductionPerPoint: 0.05,
  contextWindowServerBurdenPerPoint: 0.1,
  minimumServerBurden: 0.25,
  baseGenerationSpeedCapacityMultiplier: 0.9,
  generationSpeedCapacityMultiplierPerPoint: 0.1,
  minimumGenerationSpeedCapacityMultiplier: 0.25,
  maximumGenerationSpeedCapacityMultiplier: 3,
});

const testDescriptions = {
  roleDescription: '테스트용 역할 설명',
  technicalDescription: '테스트용 기술 설명',
} as const;

const slotPresentation = (
  displayOrder: number,
  accentColor: number,
  node: { readonly x: number; readonly y: number; readonly width: number; readonly height: number },
) => ({ displayOrder, accentColor, node });

const catalog = createModelBlockCatalog({
  slots: [
    { id: 'input', kind: 'main', label: '입력 표현', presentation: slotPresentation(0, 0x102030, { x: 100, y: 76, width: 124, height: 112 }) },
    { id: 'core', kind: 'main', label: '핵심 아키텍처', presentation: slotPresentation(1, 0x405060, { x: 302, y: 115, width: 144, height: 124 }) },
    { id: 'output', kind: 'main', label: '출력 생성', presentation: slotPresentation(2, 0x708090, { x: 504, y: 76, width: 124, height: 112 }) },
  ],
  blocks: [
    { ...testDescriptions, id: 'starter-input', contentId: 'model-block/starter-input', label: '시작 입력', visualKey: 'input', kind: 'main', compatibleSlotIds: ['input'], sockets: [{ id: 'top', label: '상단', compatibleEnhancementBlockIds: ['input-cache'] }, { id: 'bottom', label: '하단', compatibleEnhancementBlockIds: ['input-cache', 'core-efficiency'] }], stats: { quality: 1, hallucinationRate: 0, generationSpeed: 0, contextWindow: 1 } },
    { ...testDescriptions, id: 'input-alternative', contentId: 'model-block/input-alternative', label: '대체 입력', visualKey: 'input-alt', kind: 'main', compatibleSlotIds: ['input'], sockets: [{ id: 'top', label: '상단', compatibleEnhancementBlockIds: ['input-cache'] }, { id: 'bottom', label: '하단', compatibleEnhancementBlockIds: ['input-cache'] }], stats: { quality: 2, hallucinationRate: 0, generationSpeed: -1, contextWindow: 2 } },
    { ...testDescriptions, id: 'starter-core', contentId: 'model-block/starter-core', label: '시작 핵심', visualKey: 'core', kind: 'main', compatibleSlotIds: ['core'], sockets: [{ id: 'top', label: '상단', compatibleEnhancementBlockIds: ['core-efficiency'] }, { id: 'bottom', label: '하단', compatibleEnhancementBlockIds: ['core-efficiency'] }], enhancementStatsById: { 'core-v2': { quality: 2, hallucinationRate: 0, generationSpeed: 0, contextWindow: 0 } }, stats: { quality: 2, hallucinationRate: 0, generationSpeed: 0, contextWindow: 0 } },
    { ...testDescriptions, id: 'starter-output', contentId: 'model-block/starter-output', label: '시작 출력', visualKey: 'output', kind: 'main', compatibleSlotIds: ['output'], sockets: [{ id: 'top', label: '상단', compatibleEnhancementBlockIds: ['core-efficiency'] }, { id: 'bottom', label: '하단', compatibleEnhancementBlockIds: ['core-efficiency'] }], stats: { quality: 0, hallucinationRate: -1, generationSpeed: 1, contextWindow: 0 } },
    { ...testDescriptions, id: 'input-context', contentId: 'model-block/input-context', label: '문맥 보조', visualKey: 'context', kind: 'auxiliary', compatibleSlotIds: ['input'], compatibleParentBlockIds: ['starter-input'], stats: { quality: 0, hallucinationRate: 0, generationSpeed: 0, contextWindow: 2 } },
    { ...testDescriptions, id: 'input-cache', contentId: 'model-block/input-cache', label: '캐시 강화', visualKey: 'cache', kind: 'socket-enhancement', compatibleSlotIds: [], stats: { quality: 0, hallucinationRate: 0, generationSpeed: 1, contextWindow: 0 } },
    { ...testDescriptions, id: 'core-efficiency', contentId: 'model-block/core-efficiency', label: '핵심 효율', visualKey: 'efficiency', kind: 'socket-enhancement', compatibleSlotIds: [], stats: { quality: 0, hallucinationRate: 0, generationSpeed: 1, contextWindow: 0 } },
  ],
});

const unlocked = { ...createResearchState(), unlockedContentIds: Object.values(catalog.blocksById).map((block) => block.contentId) };
const enhanced = { ...unlocked, enhancementsByContentId: { 'model-block/starter-core': ['core-v2'] } };

function placeMain(state: ReturnType<typeof createModelGraphState>, blockId: string, slotId: string) {
  const result = placeModelBlock(state, unlocked, catalog, { blockId, slotId });
  if (result.status !== 'success') throw new Error('test setup failed');
  return result.state;
}

function display(state: ReturnType<typeof createModelGraphState>, research = unlocked) {
  return getModelGraphDisplay(state, research, catalog, operations);
}

describe('model graph', () => {
  it('rejects persisted model graph references that are not present or compatible in the catalog', () => {
    const unknownSlot = {
      ...createModelGraphState(),
      editing: {
        ...createModelGraphState().editing,
        installations: [{ slotId: 'missing-slot', blockId: 'starter-input' }],
      },
    };
    expect(() => assertValidModelGraphState(unknownSlot, catalog))
      .toThrow("Invalid model installation 'missing-slot:starter-input'.");

    const installed = placeMain(createModelGraphState(), 'starter-input', 'input');
    const danglingConnection = {
      ...installed,
      editing: {
        ...installed.editing,
        subConnections: [{ nodeId: 'missing-node', mainSlotId: 'input', portId: 'top' }],
      },
    };
    expect(() => assertValidModelGraphState(danglingConnection, catalog))
      .toThrow("Invalid model sub-block connection 'missing-node:input:top'.");

    const unknownEnhancementSnapshot = {
      ...createModelGraphState(),
      editing: {
        ...createModelGraphState().editing,
        enhancementSnapshotByContentId: {
          'model-block/starter-core': ['missing-enhancement'],
        },
      },
    };
    expect(() => assertValidModelGraphState(unknownEnhancementSnapshot, catalog))
      .toThrow("Invalid model enhancement snapshot 'model-block/starter-core:missing-enhancement'.");
  });

  it.each(['roleDescription', 'technicalDescription'] as const)('rejects a blank model block %s', (field) => {
    const blocks = Object.values(catalog.blocksById).map((block, index) => (index === 0
      ? { ...block, [field]: '   \n' }
      : block));

    expect(() => createModelBlockCatalog({
      slots: Object.values(catalog.slotsById),
      blocks,
    })).toThrow("Invalid model block descriptions 'starter-input'");
  });

  it('rejects the removed direct server-load field at the content validation boundary', () => {
    const blocks = Object.values(catalog.blocksById).map((block, index) => index === 0
      ? { ...block, stats: { ...block.stats, serverLoad: 1 } }
      : block);

    expect(() => createModelBlockCatalog({
      slots: Object.values(catalog.slotsById),
      blocks,
    })).toThrow("Invalid model block stats 'starter-input'");
  });

  it('uses exactly three fixed main slots and exposes two top-bottom ports from each installed main block', () => {
    let state = placeMain(createModelGraphState(), 'starter-input', 'input');
    const graphDisplay = display(state);

    expect(graphDisplay.editing.slots.map((slot) => slot.id)).toEqual(['input', 'core', 'output']);
    expect(graphDisplay.editing.ports.map((port) => [port.id, port.side])).toEqual([
      ['input/port/top', 'top'],
      ['input/port/bottom', 'bottom'],
    ]);
    expect(graphDisplay.editing.ports[0]?.compatibleBlockIds).toEqual(['input-context', 'input-cache']);
    expect(() => createModelBlockCatalog({ slots: graphDisplay.editing.slots.map(({ id, kind, label, presentation }) => ({ id, kind, label, presentation })), blocks: [{ ...testDescriptions, id: 'broken', contentId: 'broken', label: '잘못됨', visualKey: 'broken', kind: 'main', compatibleSlotIds: ['input'], stats: { quality: 0, hallucinationRate: 0, generationSpeed: 0, contextWindow: 0 } }] })).toThrow('exactly two sockets');
  });

  it('projects immutable slot presentation data in display order without depending on stable ids', () => {
    const graphDisplay = display(createModelGraphState());

    expect(graphDisplay.editing.slots.map((slot) => [
      slot.id,
      slot.presentation.displayOrder,
      slot.presentation.accentColor,
      slot.presentation.node,
    ])).toEqual([
      ['input', 0, 0x102030, { x: 100, y: 76, width: 124, height: 112 }],
      ['core', 1, 0x405060, { x: 302, y: 115, width: 144, height: 124 }],
      ['output', 2, 0x708090, { x: 504, y: 76, width: 124, height: 112 }],
    ]);
    expect(Object.isFrozen(graphDisplay.editing.slots[0]?.presentation)).toBe(true);
    expect(Object.isFrozen(graphDisplay.editing.slots[0]?.presentation.node)).toBe(true);
    expect(graphDisplay.availableBlocks.find((block) => block.id === 'starter-core')?.mainSlot?.id).toBe('core');
  });

  it('rejects duplicate display order and invalid graph presentation metadata', () => {
    const slots = Object.values(catalog.slotsById);

    expect(() => createModelBlockCatalog({
      slots: slots.map((slot, index) => index === 1
        ? { ...slot, presentation: { ...slot.presentation, displayOrder: 0 } }
        : slot),
      blocks: Object.values(catalog.blocksById),
    })).toThrow("Invalid model slot presentation 'core'.");
    expect(() => createModelBlockCatalog({
      slots: slots.map((slot, index) => index === 0
        ? { ...slot, presentation: { ...slot.presentation, node: { ...slot.presentation.node, width: 0 } } }
        : slot),
      blocks: Object.values(catalog.blocksById),
    })).toThrow("Invalid model slot presentation 'input'.");
  });

  it('rejects locked or incompatible main blocks and replaces an occupied main slot immediately', () => {
    const empty = createModelGraphState();
    expect(placeModelBlock(empty, createResearchState(), catalog, { blockId: 'starter-input', slotId: 'input' })).toEqual(expect.objectContaining({ status: 'rejected', reason: 'model-block-not-unlocked' }));
    expect(placeModelBlock(empty, unlocked, catalog, { blockId: 'starter-core', slotId: 'input' })).toEqual(expect.objectContaining({ status: 'rejected', reason: 'incompatible-model-slot' }));
    const input = placeMain(empty, 'starter-input', 'input');
    const replaced = placeModelBlock(input, unlocked, catalog, { blockId: 'input-alternative', slotId: 'input' });
    expect(replaced.status).toBe('success');
    if (replaced.status !== 'success') return;
    expect(replaced.state.editing.installations).toEqual([{ blockId: 'input-alternative', slotId: 'input' }]);
  });

  it('derives each status-bar scale from a legal all-research graph and its enhancements', () => {
    const allResearch = {
      costs: { amountsByContentId: {} },
      definitionsById: {
        complete: {
          id: 'complete', label: '전체 연구 완료', costContentId: 'research/complete', requiredResearchPoints: 1, prerequisiteIds: [],
          rewards: [
            ...Object.values(catalog.blocksById).map((block) => ({ type: 'unlock-content' as const, contentId: block.contentId })),
            { type: 'enhance-content' as const, contentId: 'model-block/starter-core', enhancementId: 'core-v2' },
          ],
        },
      },
    };

    const maximum = getMaximumResearchModelPerformance(catalog, allResearch, operations);
    expect(maximum).toMatchObject({
      quality: 6,
      hallucinationRate: -1,
      generationSpeed: 3,
      contextWindow: 3,
    });
    expect(maximum.serverBurden).toBeCloseTo(1.75);
  });

  it('keeps service isolated from later editing and snapshots research enhancements only on apply', () => {
    let state = createModelGraphState();
    state = placeMain(state, 'starter-input', 'input');
    state = placeMain(state, 'starter-core', 'core');
    state = placeMain(state, 'starter-output', 'output');
    const added = addModelSubBlock(state, unlocked, catalog, { nodeId: 'cache-1', blockId: 'input-cache', position: { x: 120, y: 100 } });
    if (added.status !== 'success') throw new Error('test setup failed');
    const connected = connectModelSubBlock(added.state, unlocked, catalog, { nodeId: 'cache-1', mainSlotId: 'input', portId: 'top' });
    if (connected.status !== 'success') throw new Error('test setup failed');
    const applied = applyEditingModel(connected.state, enhanced, catalog);
    if (applied.status !== 'success') throw new Error('test setup failed');
    const edited = removeModelBlock(applied.state, catalog, { slotId: 'core' });
    if (edited.status !== 'success') throw new Error('test setup failed');
    const graphDisplay = display(edited.state, enhanced);

    expect(graphDisplay.editing.performance.quality).toBe(1);
    expect(graphDisplay.service?.performance.quality).toBe(5);
    expect(edited.state.service).not.toEqual(edited.state.editing);
  });

  it('fails fast when research state references an enhancement missing from its model block definition', () => {
    const state = placeMain(createModelGraphState(), 'starter-core', 'core');
    const unknownEnhancement = {
      ...unlocked,
      enhancementsByContentId: { 'model-block/starter-core': ['missing-enhancement'] },
    };

    expect(() => display(state, unknownEnhancement))
      .toThrow("Unknown model enhancement 'model-block/starter-core:missing-enhancement'.");
  });

  it('enables service apply only for a complete graph that differs from the current service snapshot', () => {
    const emptyDisplay = display(createModelGraphState());
    expect(emptyDisplay.apply).toEqual({
      canApply: false,
      disabledReason: 'model-graph-incomplete',
      hasChanges: false,
      performanceDelta: { quality: 0, hallucinationRate: 0, generationSpeed: 0, contextWindow: 0, serverBurden: 0 },
    });

    let state = placeMain(createModelGraphState(), 'starter-input', 'input');
    expect(display(state).apply).toMatchObject({
      canApply: false,
      disabledReason: 'model-graph-incomplete',
      hasChanges: true,
      performanceDelta: { quality: 1, hallucinationRate: 0, generationSpeed: 0, contextWindow: 1, serverBurden: 0.85 },
    });

    state = placeMain(state, 'starter-core', 'core');
    state = placeMain(state, 'starter-output', 'output');
    expect(display(state).apply).toEqual({
      canApply: true,
      disabledReason: null,
      hasChanges: true,
      performanceDelta: { quality: 3, hallucinationRate: -1, generationSpeed: 1, contextWindow: 1, serverBurden: 1.15 },
    });

    const applied = applyEditingModel(state, unlocked, catalog);
    if (applied.status !== 'success') throw new Error('test setup failed');
    expect(display(applied.state).apply).toEqual({
      canApply: false,
      disabledReason: 'model-unchanged',
      hasChanges: false,
      performanceDelta: { quality: 0, hallucinationRate: 0, generationSpeed: 0, contextWindow: 0, serverBurden: 0 },
    });
    expect(applyEditingModel(applied.state, unlocked, catalog)).toEqual(expect.objectContaining({
      status: 'rejected',
      reason: 'model-unchanged',
    }));
  });

  it('treats graph structure changes as applyable even when performance is unchanged', () => {
    let state = placeMain(createModelGraphState(), 'starter-input', 'input');
    state = placeMain(state, 'starter-core', 'core');
    state = placeMain(state, 'starter-output', 'output');
    const applied = applyEditingModel(state, unlocked, catalog);
    if (applied.status !== 'success') throw new Error('test setup failed');

    const reordered = placeMain(applied.state, 'starter-input', 'input');
    expect(display(reordered).apply).toMatchObject({
      canApply: false,
      disabledReason: 'model-unchanged',
      hasChanges: false,
    });

    const added = addModelSubBlock(reordered, unlocked, catalog, {
      nodeId: 'unconnected-cache',
      blockId: 'input-cache',
      position: { x: 160, y: 120 },
    });
    if (added.status !== 'success') throw new Error('test setup failed');
    expect(display(added.state).apply).toEqual({
      canApply: true,
      disabledReason: null,
      hasChanges: true,
      performanceDelta: { quality: 0, hallucinationRate: 0, generationSpeed: 0, contextWindow: 0, serverBurden: 0 },
    });

    const removed = removeModelBlock(added.state, catalog, { slotId: 'core' });
    if (removed.status !== 'success') throw new Error('test setup failed');
    const removedDisplay = display(removed.state);
    expect(removedDisplay.apply).toMatchObject({
      canApply: false,
      disabledReason: 'model-graph-incomplete',
      hasChanges: true,
      performanceDelta: { quality: -2, hallucinationRate: 0, generationSpeed: 0, contextWindow: 0 },
    });
    expect(removedDisplay.apply.performanceDelta.serverBurden).toBeCloseTo(-0.3);
  });
});
