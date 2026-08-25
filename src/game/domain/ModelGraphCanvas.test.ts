import { describe, expect, it } from 'vitest';
import { createResearchState } from './Research';
import {
  addModelSubBlock,
  applyEditingModel,
  connectModelSubBlock,
  createModelBlockCatalog,
  createModelGraphState,
  getModelGraphDisplay,
  moveModelSubBlock,
  placeModelBlock,
  removeModelBlock,
  removeModelSubBlock,
} from './ModelGraph';
import { createModelOperationsCatalog } from './ModelOperations';

const operations = createModelOperationsCatalog({
  baseRequestSalePrice: 2, qualityRequestSalePricePerPoint: 0.5, minimumRequestSalePrice: 1, maximumRequestSalePrice: 25,
  baseServerBurden: 0.6, qualityServerBurdenPerPoint: 0.15, hallucinationServerBurdenReductionPerPoint: 0.05,
  generationSpeedServerBurdenReductionPerPoint: 0.05, contextWindowServerBurdenPerPoint: 0.1, minimumServerBurden: 0.25,
  baseGenerationSpeedCapacityMultiplier: 0.9, generationSpeedCapacityMultiplierPerPoint: 0.1,
  minimumGenerationSpeedCapacityMultiplier: 0.25, maximumGenerationSpeedCapacityMultiplier: 3,
});

const stats = (quality = 0, generationSpeed = 0) => ({
  quality,
  hallucinationRate: 0,
  generationSpeed,
  contextWindow: 0,
});

const testDescriptions = {
  roleDescription: '테스트용 역할 설명',
  technicalDescription: '테스트용 기술 설명',
} as const;

const slotPresentation = (displayOrder: number) => ({
  displayOrder,
  accentColor: 0x102030 + displayOrder,
  node: { x: 100 + displayOrder * 200, y: displayOrder === 1 ? 115 : 76, width: 124, height: 112 },
});

const catalog = createModelBlockCatalog({
  slots: [
    { id: 'input', kind: 'main', label: '입력 표현', presentation: slotPresentation(0) },
    { id: 'core', kind: 'main', label: '핵심 아키텍처', presentation: slotPresentation(1) },
    { id: 'output', kind: 'main', label: '출력 생성', presentation: slotPresentation(2) },
  ],
  blocks: [
    {
      ...testDescriptions, id: 'starter-input', contentId: 'model/starter-input', label: '입력', visualKey: 'input', kind: 'main', compatibleSlotIds: ['input'],
      sockets: [
        { id: 'top', label: '상단', compatibleEnhancementBlockIds: ['cache'] },
        { id: 'bottom', label: '하단', compatibleEnhancementBlockIds: ['cache'] },
      ],
      stats: stats(1),
    },
    {
      ...testDescriptions, id: 'alternate-input', contentId: 'model/alternate-input', label: '대체 입력', visualKey: 'alternate-input', kind: 'main', compatibleSlotIds: ['input'],
      sockets: [
        { id: 'top', label: '상단', compatibleEnhancementBlockIds: ['cache'] },
        { id: 'bottom', label: '하단', compatibleEnhancementBlockIds: ['cache'] },
      ],
      stats: stats(2),
    },
    {
      ...testDescriptions, id: 'starter-core', contentId: 'model/starter-core', label: '코어', visualKey: 'core', kind: 'main', compatibleSlotIds: ['core'],
      sockets: [
        { id: 'top', label: '상단', compatibleEnhancementBlockIds: ['cache'] },
        { id: 'bottom', label: '하단', compatibleEnhancementBlockIds: ['cache'] },
      ],
      stats: stats(2),
    },
    {
      ...testDescriptions, id: 'starter-output', contentId: 'model/starter-output', label: '출력', visualKey: 'output', kind: 'main', compatibleSlotIds: ['output'],
      sockets: [
        { id: 'top', label: '상단', compatibleEnhancementBlockIds: ['cache'] },
        { id: 'bottom', label: '하단', compatibleEnhancementBlockIds: ['cache'] },
      ],
      stats: stats(1),
    },
    {
      ...testDescriptions, id: 'context-module', contentId: 'model/context-module', label: '문맥 모듈', visualKey: 'context', kind: 'auxiliary', compatibleSlotIds: ['input'],
      compatibleParentBlockIds: ['starter-input'],
      stats: stats(1),
    },
    {
      ...testDescriptions, id: 'cache', contentId: 'model/cache', label: '캐시', visualKey: 'cache', kind: 'socket-enhancement', compatibleSlotIds: [],
      stats: stats(0, 2),
    },
  ],
});

const research = {
  ...createResearchState(),
  unlockedContentIds: Object.values(catalog.blocksById).map((block) => block.contentId),
};

function placeMain(state: ReturnType<typeof createModelGraphState>, blockId: string, slotId: string) {
  const result = placeModelBlock(state, research, catalog, { blockId, slotId });
  if (result.status !== 'success') throw new Error('test setup failed');
  return result.state;
}

function addSub(state: ReturnType<typeof createModelGraphState>, nodeId: string, blockId: string, x: number, y: number) {
  const result = addModelSubBlock(state, research, catalog, { nodeId, blockId, position: { x, y } });
  if (result.status !== 'success') throw new Error('test setup failed');
  return result.state;
}

describe('free-placement model sub blocks', () => {
  it('allows each unlocked block only once in the editing graph and returns it to the library after removal', () => {
    const first = addModelSubBlock(createModelGraphState(), research, catalog, {
      nodeId: 'sub-cache-1', blockId: 'cache', position: { x: 100, y: 100 },
    });
    expect(first.status).toBe('success');
    if (first.status !== 'success') return;

    expect(getModelGraphDisplay(first.state, research, catalog, operations).availableBlocks.find((block) => block.id === 'cache'))
      .toMatchObject({ isInstalled: true });
    expect(addModelSubBlock(first.state, research, catalog, {
      nodeId: 'sub-cache-2', blockId: 'cache', position: { x: 240, y: 160 },
    })).toEqual(expect.objectContaining({ status: 'rejected', reason: 'model-block-already-installed' }));

    const removed = removeModelSubBlock(first.state, catalog, { nodeId: 'sub-cache-1' });
    expect(removed.status).toBe('success');
    if (removed.status !== 'success') return;
    expect(getModelGraphDisplay(removed.state, research, catalog, operations).availableBlocks.find((block) => block.id === 'cache'))
      .toMatchObject({ isInstalled: false });
    expect(addModelSubBlock(removed.state, research, catalog, {
      nodeId: 'sub-cache-3', blockId: 'cache', position: { x: 320, y: 220 },
    }).status).toBe('success');
  });

  it('keeps sub blocks inert on the canvas until the player connects them to a compatible main port', () => {
    let state = placeMain(createModelGraphState(), 'starter-input', 'input');
    state = addSub(state, 'sub-context-1', 'context-module', 180, 90);

    const before = getModelGraphDisplay(state, research, catalog, operations);
    expect(before.editing.subBlocks).toEqual([
      expect.objectContaining({ nodeId: 'sub-context-1', blockId: 'context-module', position: { x: 180, y: 90 }, connection: null }),
    ]);
    expect(before.editing.performance.quality).toBe(1);
    expect(before.editing.ports.find((port) => port.id === 'input/port/top')?.compatibleBlockIds).toEqual(['context-module', 'cache']);

    const connected = connectModelSubBlock(state, research, catalog, {
      nodeId: 'sub-context-1', mainSlotId: 'input', portId: 'top',
    });
    expect(connected.status).toBe('success');
    if (connected.status !== 'success') return;
    const after = getModelGraphDisplay(connected.state, research, catalog, operations);
    expect(after.editing.performance.quality).toBe(2);
    expect(after.editing.connections).toEqual([
      { kind: 'sub', fromId: 'sub-context-1', toId: 'input/port/top' },
    ]);
  });

  it('replaces an occupied sub-block port immediately and leaves the previous node on the canvas', () => {
    let state = placeMain(createModelGraphState(), 'starter-input', 'input');
    state = addSub(state, 'sub-context-1', 'context-module', 180, 90);
    state = addSub(state, 'sub-cache-1', 'cache', 320, 140);
    const connected = connectModelSubBlock(state, research, catalog, {
      nodeId: 'sub-context-1', mainSlotId: 'input', portId: 'top',
    });
    if (connected.status !== 'success') throw new Error('test setup failed');

    const replaced = connectModelSubBlock(connected.state, research, catalog, {
      nodeId: 'sub-cache-1', mainSlotId: 'input', portId: 'top',
    });
    expect(replaced.status).toBe('success');
    if (replaced.status !== 'success') return;
    expect(replaced.state.editing.subConnections).toEqual([
      { nodeId: 'sub-cache-1', mainSlotId: 'input', portId: 'top' },
    ]);
    expect(replaced.state.editing.subBlocks).toEqual(expect.arrayContaining([
      expect.objectContaining({ nodeId: 'sub-context-1', position: { x: 180, y: 90 } }),
      expect.objectContaining({ nodeId: 'sub-cache-1', position: { x: 320, y: 140 } }),
    ]));
  });

  it('moves connected sub blocks freely without changing their connection or performance', () => {
    let state = placeMain(createModelGraphState(), 'starter-input', 'input');
    state = addSub(state, 'sub-cache-1', 'cache', 80, 240);
    const connected = connectModelSubBlock(state, research, catalog, {
      nodeId: 'sub-cache-1', mainSlotId: 'input', portId: 'bottom',
    });
    if (connected.status !== 'success') throw new Error('test setup failed');

    const moved = moveModelSubBlock(connected.state, catalog, { nodeId: 'sub-cache-1', position: { x: -120, y: -80 } });
    expect(moved.status).toBe('success');
    if (moved.status !== 'success') return;
    const display = getModelGraphDisplay(moved.state, research, catalog, operations);
    expect(display.editing.subBlocks[0]).toMatchObject({
      position: { x: -120, y: -80 },
      connection: { mainSlotId: 'input', portId: 'bottom' },
    });
    expect(display.editing.performance.generationSpeed).toBe(2);
  });

  it('automatically connects installed main blocks but requires explicit sub-block connections', () => {
    let state = createModelGraphState();
    state = placeMain(state, 'starter-input', 'input');
    state = placeMain(state, 'starter-core', 'core');
    state = placeMain(state, 'starter-output', 'output');
    state = addSub(state, 'sub-cache-1', 'cache', 100, 100);

    expect(getModelGraphDisplay(state, research, catalog, operations).editing.connections).toEqual([
      { kind: 'main', fromId: 'input', toId: 'core' },
      { kind: 'main', fromId: 'core', toId: 'output' },
    ]);
  });

  it('disconnects incompatible sub blocks on main replacement while preserving their canvas positions', () => {
    let state = placeMain(createModelGraphState(), 'starter-input', 'input');
    state = addSub(state, 'sub-context-1', 'context-module', 180, 90);
    const connected = connectModelSubBlock(state, research, catalog, {
      nodeId: 'sub-context-1', mainSlotId: 'input', portId: 'top',
    });
    if (connected.status !== 'success') throw new Error('test setup failed');

    const replaced = placeModelBlock(connected.state, research, catalog, {
      blockId: 'alternate-input', slotId: 'input',
    });
    expect(replaced.status).toBe('success');
    if (replaced.status !== 'success') return;
    expect(replaced.state.editing.subBlocks).toEqual([
      { nodeId: 'sub-context-1', blockId: 'context-module', position: { x: 180, y: 90 } },
    ]);
    expect(replaced.state.editing.subConnections).toEqual([]);

    const removed = removeModelBlock(replaced.state, catalog, { slotId: 'input' });
    expect(removed.status).toBe('success');
    if (removed.status !== 'success') return;
    expect(removed.state.editing.subBlocks).toEqual(replaced.state.editing.subBlocks);
  });

  it('snapshots the connected graph only when the player applies it to service', () => {
    let state = createModelGraphState();
    state = placeMain(state, 'starter-input', 'input');
    state = placeMain(state, 'starter-core', 'core');
    state = placeMain(state, 'starter-output', 'output');
    state = addSub(state, 'sub-cache-1', 'cache', 100, 100);
    const connected = connectModelSubBlock(state, research, catalog, {
      nodeId: 'sub-cache-1', mainSlotId: 'input', portId: 'top',
    });
    if (connected.status !== 'success') throw new Error('test setup failed');

    const applied = applyEditingModel(connected.state, research, catalog);
    expect(applied.status).toBe('success');
    if (applied.status !== 'success') return;
    const moved = moveModelSubBlock(applied.state, catalog, { nodeId: 'sub-cache-1', position: { x: 500, y: 500 } });
    if (moved.status !== 'success') throw new Error('test setup failed');
    expect(moved.state.service?.subBlocks[0]?.position).toEqual({ x: 100, y: 100 });
    expect(moved.state.editing.subBlocks[0]?.position).toEqual({ x: 500, y: 500 });
  });
});
