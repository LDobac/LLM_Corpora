import type { ResearchCatalog, ResearchState } from './Research';
import { getModelOperatingMetrics, type ModelOperationsCatalog } from './ModelOperations';

export type ModelSlotKind = 'main';
export type ModelBlockKind = 'main' | 'auxiliary' | 'socket-enhancement';

export const MODEL_MAIN_SLOT_COUNT = 3;
export const MODEL_MAIN_BLOCK_SOCKET_SIDES = ['top', 'bottom'] as const;

export interface ModelBlockStats {
  readonly quality: number;
  readonly hallucinationRate: number;
  readonly generationSpeed: number;
  readonly contextWindow: number;
}

const MODEL_BLOCK_STAT_KEYS = ['quality', 'hallucinationRate', 'generationSpeed', 'contextWindow'] as const satisfies readonly (keyof ModelBlockStats)[];

export interface ModelPerformanceDisplay extends ModelBlockStats {
  readonly serverBurden: number;
}

export interface ModelSlotDefinition {
  readonly id: string;
  readonly kind: ModelSlotKind;
  readonly label: string;
  readonly presentation: {
    /** Stable ordering for graph flow, independent of the slot id or declaration order. */
    readonly displayOrder: number;
    readonly accentColor: number;
    readonly node: ModelCanvasPosition & {
      readonly width: number;
      readonly height: number;
    };
  };
}

/** The two definitions on a main block are rendered as its top and bottom sub-block ports. */
export interface ModelSocketDefinition {
  readonly id: string;
  readonly label: string;
  readonly compatibleEnhancementBlockIds: readonly string[];
}

export interface ModelBlockDefinition {
  readonly id: string;
  readonly contentId: string;
  readonly label: string;
  /** Short player-facing explanation of the block's gameplay role and tradeoffs. */
  readonly roleDescription: string;
  /** Plain-language explanation of the real technical concept represented by the block. */
  readonly technicalDescription: string;
  readonly visualKey: string;
  readonly kind: ModelBlockKind;
  /** Main blocks name their fixed slot; auxiliary blocks name compatible main slots. */
  readonly compatibleSlotIds: readonly string[];
  /** Optional data-defined parent-main compatibility for an auxiliary sub block. */
  readonly compatibleParentBlockIds?: readonly string[];
  readonly sockets?: readonly ModelSocketDefinition[];
  /** Research enhancement id to direct stat delta, both fully content-driven. */
  readonly enhancementStatsById?: Readonly<Record<string, ModelBlockStats>>;
  readonly stats: ModelBlockStats;
}

export interface ModelBlockCatalog {
  readonly slotsById: Readonly<Record<string, ModelSlotDefinition>>;
  readonly blocksById: Readonly<Record<string, ModelBlockDefinition>>;
  readonly mainSlotIds: readonly string[];
}

export interface ModelInstallation {
  readonly slotId: string;
  readonly blockId: string;
}

export interface ModelCanvasPosition {
  readonly x: number;
  readonly y: number;
}

export interface ModelSubBlockNode {
  readonly nodeId: string;
  readonly blockId: string;
  readonly position: ModelCanvasPosition;
}

export interface ModelSubBlockConnection {
  readonly nodeId: string;
  readonly mainSlotId: string;
  readonly portId: string;
}

export interface ModelConfiguration {
  /** Only fixed main-slot installations live here. */
  readonly installations: readonly ModelInstallation[];
  /** Auxiliary and socket-enhancement content share this free-placement collection. */
  readonly subBlocks: readonly ModelSubBlockNode[];
  readonly subConnections: readonly ModelSubBlockConnection[];
  /** Service captures research enhancements only when the player applies editing. */
  readonly enhancementSnapshotByContentId: Readonly<Record<string, readonly string[]>>;
}

export interface ModelGraphState {
  readonly editing: ModelConfiguration;
  readonly service: ModelConfiguration | null;
}

export interface ModelMainSlotDisplay extends ModelSlotDefinition {
  readonly blockId: string | null;
  readonly compatibleBlockIds: readonly string[];
}

export interface ModelSubBlockPortDisplay {
  readonly id: string;
  readonly portId: string;
  readonly mainSlotId: string;
  readonly label: string;
  readonly side: 'top' | 'bottom';
  readonly connectedNodeId: string | null;
  readonly compatibleBlockIds: readonly string[];
}

export interface ModelSubBlockDisplay extends ModelSubBlockNode {
  readonly connection: { readonly mainSlotId: string; readonly portId: string } | null;
}

export type ModelGraphConnectionDisplay =
  | { readonly kind: 'main'; readonly fromId: string; readonly toId: string }
  | { readonly kind: 'sub'; readonly fromId: string; readonly toId: string };

export interface ModelConfigurationDisplay {
  readonly slots: readonly ModelMainSlotDisplay[];
  readonly ports: readonly ModelSubBlockPortDisplay[];
  readonly subBlocks: readonly ModelSubBlockDisplay[];
  readonly connections: readonly ModelGraphConnectionDisplay[];
  readonly performance: ModelPerformanceDisplay;
}

export interface ModelAvailableBlockDisplay extends ModelBlockDefinition {
  readonly isInstalled: boolean;
  readonly placementPreview: ModelBlockPlacementPreview | null;
  /** Main blocks receive their sole compatible slot; non-main blocks receive null. */
  readonly mainSlot: ModelSlotDefinition | null;
}

export interface ModelGraphDisplay {
  readonly editing: ModelConfigurationDisplay;
  readonly service: ModelConfigurationDisplay | null;
  readonly apply: ModelApplyDisplay;
  readonly availableBlocks: readonly ModelAvailableBlockDisplay[];
}

export type ModelApplyDisabledReason = 'model-graph-incomplete' | 'model-unchanged';

export interface ModelApplyDisplay {
  readonly canApply: boolean;
  readonly disabledReason: ModelApplyDisabledReason | null;
  readonly hasChanges: boolean;
  readonly performanceDelta: ModelPerformanceDisplay;
}

export interface ModelBlockPlacementPreview {
  readonly targetSlotId: string;
  readonly before: ModelPerformanceDisplay;
  readonly after: ModelPerformanceDisplay;
  readonly delta: ModelPerformanceDisplay;
}

export type ModelGraphResult =
  | { readonly status: 'success'; readonly state: ModelGraphState }
  | { readonly status: 'rejected'; readonly reason: string; readonly state: ModelGraphState };

export function createModelBlockCatalog(input: {
  readonly slots: readonly ModelSlotDefinition[];
  readonly blocks: readonly ModelBlockDefinition[];
}): ModelBlockCatalog {
  const slotsById: Record<string, ModelSlotDefinition> = {};
  const slotDisplayOrders = new Set<number>();
  for (const slot of input.slots) {
    if (slot.id.trim() === '' || slot.label.trim() === '' || slot.kind !== 'main' || slotsById[slot.id] !== undefined) throw new Error(`Invalid or duplicate model slot '${slot.id}'.`);
    if (!isValidModelSlotPresentation(slot.presentation) || slotDisplayOrders.has(slot.presentation.displayOrder)) {
      throw new Error(`Invalid model slot presentation '${slot.id}'.`);
    }
    slotsById[slot.id] = Object.freeze({
      ...slot,
      presentation: Object.freeze({
        ...slot.presentation,
        node: Object.freeze({ ...slot.presentation.node }),
      }),
    });
    slotDisplayOrders.add(slot.presentation.displayOrder);
  }
  const mainSlotIds = Object.values(slotsById)
    .sort((left, right) => left.presentation.displayOrder - right.presentation.displayOrder)
    .map((slot) => slot.id);
  if (mainSlotIds.length !== MODEL_MAIN_SLOT_COUNT) throw new Error('A model graph requires exactly three main slots.');

  const blocksById: Record<string, ModelBlockDefinition> = {};
  const contentIds = new Set<string>();
  const declaredBlockIds = new Set(input.blocks.map((block) => block.id));
  const declaredMainBlockIds = new Set(input.blocks.filter((block) => block.kind === 'main').map((block) => block.id));
  for (const block of input.blocks) {
    if (block.id.trim() === '' || block.contentId.trim() === '' || block.label.trim() === '' || block.visualKey.trim() === '' || blocksById[block.id] !== undefined || contentIds.has(block.contentId)) throw new Error(`Invalid or duplicate model block '${block.id}'.`);
    if (block.roleDescription.trim() === '' || block.technicalDescription.trim() === '') throw new Error(`Invalid model block descriptions '${block.id}'.`);
    const validCompatibleSlots = block.kind === 'socket-enhancement'
      ? block.compatibleSlotIds.length === 0
      : block.compatibleSlotIds.length > 0
        && (block.kind !== 'main' || block.compatibleSlotIds.length === 1)
        && block.compatibleSlotIds.every((slotId) => slotsById[slotId]?.kind === 'main');
    if (!validCompatibleSlots) throw new Error(`Invalid model block compatibility '${block.id}'.`);
    if (block.compatibleParentBlockIds?.some((id) => id === block.id || !declaredBlockIds.has(id) || !declaredMainBlockIds.has(id))) throw new Error(`Invalid model block parent compatibility '${block.id}'.`);
    validateStats(block);
    const sockets = block.sockets ?? [];
    if (block.kind === 'main' && sockets.length !== MODEL_MAIN_BLOCK_SOCKET_SIDES.length) throw new Error(`A main model block requires exactly two sockets '${block.id}'.`);
    if (block.kind !== 'main' && sockets.length > 0) throw new Error(`Only main model blocks can own sockets '${block.id}'.`);
    if (new Set(sockets.map((socket) => socket.id)).size !== sockets.length || sockets.some((socket) => socket.id.trim() === '' || socket.label.trim() === '' || socket.compatibleEnhancementBlockIds.length === 0 || socket.compatibleEnhancementBlockIds.some((id) => input.blocks.find((item) => item.id === id)?.kind !== 'socket-enhancement'))) throw new Error(`Invalid model socket '${block.id}'.`);
    blocksById[block.id] = Object.freeze({
      ...block,
      compatibleSlotIds: Object.freeze([...block.compatibleSlotIds]),
      ...(block.compatibleParentBlockIds === undefined ? {} : { compatibleParentBlockIds: Object.freeze([...block.compatibleParentBlockIds]) }),
      sockets: Object.freeze(sockets.map((socket) => Object.freeze({ ...socket, compatibleEnhancementBlockIds: Object.freeze([...socket.compatibleEnhancementBlockIds]) }))),
      enhancementStatsById: Object.freeze(Object.fromEntries(Object.entries(block.enhancementStatsById ?? {}).map(([id, values]) => [id, Object.freeze({ ...values })]))),
      stats: Object.freeze({ ...block.stats }),
    });
    contentIds.add(block.contentId);
  }
  return Object.freeze({ slotsById: Object.freeze(slotsById), blocksById: Object.freeze(blocksById), mainSlotIds: Object.freeze(mainSlotIds) });
}

export function createModelGraphState(): ModelGraphState {
  return { editing: emptyConfiguration(), service: null };
}

/** Rejects malformed persisted graph references before commands or presentation can hide them. */
export function assertValidModelGraphState(state: ModelGraphState, catalog: ModelBlockCatalog): void {
  assertValidModelConfiguration(state.editing, catalog);
  if (state.service !== null) assertValidModelConfiguration(state.service, catalog);
}

function assertValidModelConfiguration(
  configuration: ModelConfiguration,
  catalog: ModelBlockCatalog,
): void {
  const installedSlotIds = new Set<string>();
  const installedBlockIds = new Set<string>();
  for (const installation of configuration.installations) {
    const slot = catalog.slotsById[installation.slotId];
    const block = catalog.blocksById[installation.blockId];
    if (slot === undefined
      || block === undefined
      || block.kind !== 'main'
      || !block.compatibleSlotIds.includes(slot.id)
      || installedSlotIds.has(slot.id)
      || installedBlockIds.has(block.id)) {
      throw new Error(`Invalid model installation '${installation.slotId}:${installation.blockId}'.`);
    }
    installedSlotIds.add(slot.id);
    installedBlockIds.add(block.id);
  }

  const nodesById = new Map<string, ModelSubBlockNode>();
  for (const node of configuration.subBlocks) {
    const block = catalog.blocksById[node.blockId];
    if (node.nodeId.trim() === ''
      || block === undefined
      || block.kind === 'main'
      || !isFinitePosition(node.position)
      || nodesById.has(node.nodeId)
      || installedBlockIds.has(node.blockId)) {
      throw new Error(`Invalid model sub-block '${node.nodeId}:${node.blockId}'.`);
    }
    nodesById.set(node.nodeId, node);
    installedBlockIds.add(node.blockId);
  }

  const connectedNodeIds = new Set<string>();
  const occupiedPorts = new Set<string>();
  for (const connection of configuration.subConnections) {
    const node = nodesById.get(connection.nodeId);
    const subBlock = node === undefined ? undefined : catalog.blocksById[node.blockId];
    const mainInstallation = configuration.installations.find((item) => item.slotId === connection.mainSlotId);
    const mainBlock = mainInstallation === undefined ? undefined : catalog.blocksById[mainInstallation.blockId];
    const socket = mainBlock?.sockets?.find((candidate) => candidate.id === connection.portId);
    const portKey = `${connection.mainSlotId}:${connection.portId}`;
    if (node === undefined
      || subBlock === undefined
      || mainBlock === undefined
      || socket === undefined
      || connectedNodeIds.has(connection.nodeId)
      || occupiedPorts.has(portKey)
      || !isSubBlockCompatibleWithPort(subBlock, mainBlock, connection.mainSlotId, socket)) {
      throw new Error(`Invalid model sub-block connection '${connection.nodeId}:${connection.mainSlotId}:${connection.portId}'.`);
    }
    connectedNodeIds.add(connection.nodeId);
    occupiedPorts.add(portKey);
  }

  const blocksByContentId = new Map(
    Object.values(catalog.blocksById).map((block) => [block.contentId, block]),
  );
  for (const [contentId, enhancementIds] of Object.entries(configuration.enhancementSnapshotByContentId)) {
    const block = blocksByContentId.get(contentId);
    const invalidEnhancementId = enhancementIds.find((enhancementId) => (
      block?.enhancementStatsById?.[enhancementId] === undefined
    ));
    if (block === undefined
      || new Set(enhancementIds).size !== enhancementIds.length
      || invalidEnhancementId !== undefined) {
      throw new Error(`Invalid model enhancement snapshot '${contentId}:${invalidEnhancementId ?? ''}'.`);
    }
  }
}

function isValidModelSlotPresentation(presentation: ModelSlotDefinition['presentation']): boolean {
  return Number.isInteger(presentation.displayOrder)
    && presentation.displayOrder >= 0
    && Number.isInteger(presentation.accentColor)
    && presentation.accentColor >= 0
    && presentation.accentColor <= 0xffffff
    && Number.isFinite(presentation.node.x)
    && Number.isFinite(presentation.node.y)
    && Number.isFinite(presentation.node.width)
    && presentation.node.width > 0
    && Number.isFinite(presentation.node.height)
    && presentation.node.height > 0;
}

function getCompatibleMainSlot(
  block: ModelBlockDefinition,
  catalog: ModelBlockCatalog,
): ModelSlotDefinition | null {
  if (block.kind !== 'main') return null;
  const slot = catalog.slotsById[block.compatibleSlotIds[0]!];
  if (slot === undefined) throw new Error(`Missing compatible model slot '${block.id}'.`);
  return slot;
}

export function getModelGraphDisplay(state: ModelGraphState, research: ResearchState, catalog: ModelBlockCatalog, modelOperations: ModelOperationsCatalog): ModelGraphDisplay {
  assertValidModelGraphState(state, catalog);
  const editing = toConfigurationDisplay(state.editing, catalog, research.enhancementsByContentId, modelOperations);
  const service = state.service === null
    ? null
    : toConfigurationDisplay(state.service, catalog, state.service.enhancementSnapshotByContentId, modelOperations);
  const availableBlocks = Object.values(catalog.blocksById)
    .filter((block) => research.unlockedContentIds.includes(block.contentId))
    .map((block) => ({
      ...block,
      isInstalled: isBlockInstalled(state.editing, block.id),
      placementPreview: createModelBlockPlacementPreview(state.editing, editing, catalog, research.enhancementsByContentId, modelOperations, block),
      mainSlot: getCompatibleMainSlot(block, catalog),
    }));
  return {
    editing,
    service,
    apply: createModelApplyDisplay(state, catalog, editing, service),
    availableBlocks,
  };
}

function createModelBlockPlacementPreview(
  configuration: ModelConfiguration,
  display: ModelConfigurationDisplay,
  catalog: ModelBlockCatalog,
  enhancements: Readonly<Record<string, readonly string[]>>,
  modelOperations: ModelOperationsCatalog,
  block: ModelBlockDefinition,
): ModelBlockPlacementPreview | null {
  if (block.kind !== 'main') return null;
  const slot = display.slots.find((candidate) => candidate.blockId === null && candidate.compatibleBlockIds.includes(block.id));
  if (slot === undefined) return null;
  const before = display.performance;
  const afterConfiguration = configurationAfterMainPlacement(configuration, catalog, block, slot.id);
  const after = getConfigurationPerformanceDisplay(afterConfiguration, catalog, enhancements, modelOperations);
  return { targetSlotId: slot.id, before, after, delta: subtractPerformance(after, before) };
}

/** The only model performance that customer simulation may consume. */
export function getServiceModelPerformance(state: ModelGraphState, catalog: ModelBlockCatalog): ModelBlockStats | null {
  assertValidModelGraphState(state, catalog);
  return state.service === null ? null : getConfigurationPerformance(state.service, catalog, state.service.enhancementSnapshotByContentId);
}

export function getMaximumResearchModelPerformance(catalog: ModelBlockCatalog, researchCatalog: ResearchCatalog, modelOperations: ModelOperationsCatalog): ModelPerformanceDisplay {
  const allResearchRewards = getAllResearchRewards(researchCatalog);
  const direct = {
    quality: getMaximumStatValue(catalog, allResearchRewards, 'quality'),
    hallucinationRate: getMaximumStatValue(catalog, allResearchRewards, 'hallucinationRate'),
    generationSpeed: getMaximumStatValue(catalog, allResearchRewards, 'generationSpeed'),
    contextWindow: getMaximumStatValue(catalog, allResearchRewards, 'contextWindow'),
  };
  const display = toPerformanceDisplay(direct, modelOperations);
  const maximumServerBurdenContribution = getMaximumConfigurationValue(catalog, allResearchRewards, (stats) => (
    stats.quality * modelOperations.qualityServerBurdenPerPoint
    - stats.hallucinationRate * modelOperations.hallucinationServerBurdenReductionPerPoint
    - stats.generationSpeed * modelOperations.generationSpeedServerBurdenReductionPerPoint
    + stats.contextWindow * modelOperations.contextWindowServerBurdenPerPoint
  ));
  return {
    ...display,
    serverBurden: Math.max(modelOperations.minimumServerBurden, modelOperations.baseServerBurden + maximumServerBurdenContribution),
  };
}

export function placeModelBlock(state: ModelGraphState, research: ResearchState, catalog: ModelBlockCatalog, command: { readonly blockId: string; readonly slotId: string }): ModelGraphResult {
  assertValidModelGraphState(state, catalog);
  const block = catalog.blocksById[command.blockId];
  const slot = catalog.slotsById[command.slotId];
  if (block === undefined || slot === undefined) return reject(state, 'unknown-model-block-or-slot');
  if (!research.unlockedContentIds.includes(block.contentId)) return reject(state, 'model-block-not-unlocked');
  if (block.kind !== 'main' || !block.compatibleSlotIds.includes(slot.id)) return reject(state, 'incompatible-model-slot');
  const installed = state.editing.installations.find((installation) => installation.blockId === block.id);
  if (installed?.slotId === slot.id) return { status: 'success', state };
  if (installed !== undefined) return reject(state, 'model-block-already-installed');
  const nextEditing = configurationAfterMainPlacement(state.editing, catalog, block, slot.id);
  return { status: 'success', state: { ...state, editing: nextEditing } };
}

export function addModelSubBlock(state: ModelGraphState, research: ResearchState, catalog: ModelBlockCatalog, command: { readonly nodeId: string; readonly blockId: string; readonly position: ModelCanvasPosition }): ModelGraphResult {
  assertValidModelGraphState(state, catalog);
  const block = catalog.blocksById[command.blockId];
  if (block === undefined) return reject(state, 'unknown-model-block');
  if (!research.unlockedContentIds.includes(block.contentId)) return reject(state, 'model-block-not-unlocked');
  if (block.kind === 'main') return reject(state, 'main-block-requires-fixed-slot');
  if (command.nodeId.trim() === '' || state.editing.subBlocks.some((node) => node.nodeId === command.nodeId)) return reject(state, 'invalid-or-duplicate-model-node');
  if (isBlockInstalled(state.editing, block.id)) return reject(state, 'model-block-already-installed');
  if (!isFinitePosition(command.position)) return reject(state, 'invalid-model-node-position');
  return {
    status: 'success',
    state: {
      ...state,
      editing: { ...state.editing, subBlocks: [...state.editing.subBlocks, { nodeId: command.nodeId, blockId: block.id, position: { ...command.position } }] },
    },
  };
}

export function moveModelSubBlock(state: ModelGraphState, catalog: ModelBlockCatalog, command: { readonly nodeId: string; readonly position: ModelCanvasPosition }): ModelGraphResult {
  assertValidModelGraphState(state, catalog);
  if (!isFinitePosition(command.position)) return reject(state, 'invalid-model-node-position');
  if (!state.editing.subBlocks.some((node) => node.nodeId === command.nodeId)) return reject(state, 'unknown-model-node');
  return {
    status: 'success',
    state: {
      ...state,
      editing: {
        ...state.editing,
        subBlocks: state.editing.subBlocks.map((node) => node.nodeId === command.nodeId ? { ...node, position: { ...command.position } } : node),
      },
    },
  };
}

export function connectModelSubBlock(state: ModelGraphState, research: ResearchState, catalog: ModelBlockCatalog, command: { readonly nodeId: string; readonly mainSlotId: string; readonly portId: string }): ModelGraphResult {
  assertValidModelGraphState(state, catalog);
  const node = state.editing.subBlocks.find((candidate) => candidate.nodeId === command.nodeId);
  const subBlock = node === undefined ? undefined : catalog.blocksById[node.blockId];
  const mainBlock = getInstalledMainBlock(state.editing, catalog, command.mainSlotId);
  const socket = mainBlock?.sockets?.find((candidate) => candidate.id === command.portId);
  if (node === undefined || subBlock === undefined) return reject(state, 'unknown-model-node');
  if (!research.unlockedContentIds.includes(subBlock.contentId)) return reject(state, 'model-block-not-unlocked');
  if (mainBlock === undefined || socket === undefined) return reject(state, 'unknown-model-port');
  if (!isSubBlockCompatibleWithPort(subBlock, mainBlock, command.mainSlotId, socket)) return reject(state, 'incompatible-model-port');
  const nextEditing: ModelConfiguration = {
    ...state.editing,
    subConnections: [
      ...state.editing.subConnections.filter((connection) => connection.nodeId !== command.nodeId && !(connection.mainSlotId === command.mainSlotId && connection.portId === command.portId)),
      { nodeId: command.nodeId, mainSlotId: command.mainSlotId, portId: command.portId },
    ],
  };
  return { status: 'success', state: { ...state, editing: nextEditing } };
}

export function removeModelBlock(state: ModelGraphState, catalog: ModelBlockCatalog, command: { readonly slotId: string }): ModelGraphResult {
  assertValidModelGraphState(state, catalog);
  if (catalog.slotsById[command.slotId] === undefined) return reject(state, 'unknown-model-slot');
  if (!state.editing.installations.some((installation) => installation.slotId === command.slotId)) return reject(state, 'model-slot-empty');
  return {
    status: 'success',
    state: {
      ...state,
      editing: {
        ...state.editing,
        installations: state.editing.installations.filter((installation) => installation.slotId !== command.slotId),
        subConnections: state.editing.subConnections.filter((connection) => connection.mainSlotId !== command.slotId),
      },
    },
  };
}

export function removeModelSubBlock(state: ModelGraphState, catalog: ModelBlockCatalog, command: { readonly nodeId: string }): ModelGraphResult {
  assertValidModelGraphState(state, catalog);
  if (!state.editing.subBlocks.some((node) => node.nodeId === command.nodeId)) return reject(state, 'unknown-model-node');
  return {
    status: 'success',
    state: {
      ...state,
      editing: {
        ...state.editing,
        subBlocks: state.editing.subBlocks.filter((node) => node.nodeId !== command.nodeId),
        subConnections: state.editing.subConnections.filter((connection) => connection.nodeId !== command.nodeId),
      },
    },
  };
}

export function applyEditingModel(state: ModelGraphState, research: ResearchState, catalog: ModelBlockCatalog): ModelGraphResult {
  assertValidModelGraphState(state, catalog);
  if (!catalog.mainSlotIds.every((slotId) => state.editing.installations.some((installation) => installation.slotId === slotId))) return reject(state, 'model-graph-incomplete');
  const editingPerformance = getConfigurationPerformance(state.editing, catalog, research.enhancementsByContentId);
  const servicePerformance = state.service === null
    ? zeroStats()
    : getConfigurationPerformance(state.service, catalog, state.service.enhancementSnapshotByContentId);
  if (configurationsAreSemanticallyEqual(state.editing, state.service ?? emptyConfiguration()) && statsAreEqual(editingPerformance, servicePerformance)) return reject(state, 'model-unchanged');
  return { status: 'success', state: { ...state, service: { ...copyConfiguration(state.editing), enhancementSnapshotByContentId: copyEnhancements(research.enhancementsByContentId) } } };
}

function createModelApplyDisplay(
  state: ModelGraphState,
  catalog: ModelBlockCatalog,
  editing: ModelConfigurationDisplay,
  service: ModelConfigurationDisplay | null,
): ModelApplyDisplay {
  const complete = catalog.mainSlotIds.every((slotId) => state.editing.installations.some((installation) => installation.slotId === slotId));
  const servicePerformance = service?.performance ?? zeroPerformance();
  const performanceDelta = subtractPerformance(editing.performance, servicePerformance);
  const hasChanges = !configurationsAreSemanticallyEqual(state.editing, state.service ?? emptyConfiguration())
    || !performanceIsEqual(editing.performance, servicePerformance);
  return {
    canApply: complete && hasChanges,
    disabledReason: !complete ? 'model-graph-incomplete' : !hasChanges ? 'model-unchanged' : null,
    hasChanges,
    performanceDelta,
  };
}

function toConfigurationDisplay(configuration: ModelConfiguration, catalog: ModelBlockCatalog, enhancements: Readonly<Record<string, readonly string[]>>, modelOperations: ModelOperationsCatalog): ModelConfigurationDisplay {
  const slots = catalog.mainSlotIds.map<ModelMainSlotDisplay>((slotId) => ({
    ...catalog.slotsById[slotId]!,
    blockId: configuration.installations.find((installation) => installation.slotId === slotId)?.blockId ?? null,
    compatibleBlockIds: Object.values(catalog.blocksById).filter((block) => block.kind === 'main' && block.compatibleSlotIds.includes(slotId)).map((block) => block.id),
  }));
  const ports: ModelSubBlockPortDisplay[] = [];
  for (const mainSlotId of catalog.mainSlotIds) {
    const mainBlock = getInstalledMainBlock(configuration, catalog, mainSlotId);
    mainBlock?.sockets?.forEach((socket, index) => {
      const connection = configuration.subConnections.find((candidate) => candidate.mainSlotId === mainSlotId && candidate.portId === socket.id);
      ports.push({
        id: dynamicPortId(mainSlotId, socket.id),
        portId: socket.id,
        mainSlotId,
        label: socket.label,
        side: MODEL_MAIN_BLOCK_SOCKET_SIDES[index]!,
        connectedNodeId: connection?.nodeId ?? null,
        compatibleBlockIds: Object.values(catalog.blocksById).filter((block) => isSubBlockCompatibleWithPort(block, mainBlock, mainSlotId, socket)).map((block) => block.id),
      });
    });
  }
  const subBlocks = configuration.subBlocks.map<ModelSubBlockDisplay>((node) => {
    const connection = configuration.subConnections.find((candidate) => candidate.nodeId === node.nodeId);
    return { ...node, connection: connection === undefined ? null : { mainSlotId: connection.mainSlotId, portId: connection.portId } };
  });
  const connections: ModelGraphConnectionDisplay[] = catalog.mainSlotIds.slice(0, -1).flatMap((fromId, index) => isInstalled(configuration, fromId) && isInstalled(configuration, catalog.mainSlotIds[index + 1]!) ? [{ kind: 'main' as const, fromId, toId: catalog.mainSlotIds[index + 1]! }] : []);
  configuration.subConnections.forEach((connection) => connections.push({ kind: 'sub', fromId: connection.nodeId, toId: dynamicPortId(connection.mainSlotId, connection.portId) }));
  return { slots, ports, subBlocks, connections, performance: getConfigurationPerformanceDisplay(configuration, catalog, enhancements, modelOperations) };
}

function configurationAfterMainPlacement(configuration: ModelConfiguration, catalog: ModelBlockCatalog, block: ModelBlockDefinition, slotId: string): ModelConfiguration {
  const installations = [...configuration.installations.filter((installation) => installation.slotId !== slotId), { slotId, blockId: block.id }];
  const candidate = { ...configuration, installations };
  return {
    ...candidate,
    subConnections: candidate.subConnections.filter((connection) => isSubConnectionValid(candidate, catalog, connection)),
  };
}

function isSubConnectionValid(configuration: ModelConfiguration, catalog: ModelBlockCatalog, connection: ModelSubBlockConnection): boolean {
  const node = configuration.subBlocks.find((candidate) => candidate.nodeId === connection.nodeId);
  const subBlock = node === undefined ? undefined : catalog.blocksById[node.blockId];
  const mainBlock = getInstalledMainBlock(configuration, catalog, connection.mainSlotId);
  const socket = mainBlock?.sockets?.find((candidate) => candidate.id === connection.portId);
  return subBlock !== undefined && mainBlock !== undefined && socket !== undefined && isSubBlockCompatibleWithPort(subBlock, mainBlock, connection.mainSlotId, socket);
}

function isSubBlockCompatibleWithPort(block: ModelBlockDefinition, mainBlock: ModelBlockDefinition, mainSlotId: string, socket: ModelSocketDefinition): boolean {
  if (block.kind === 'main') return false;
  if (block.kind === 'socket-enhancement') return socket.compatibleEnhancementBlockIds.includes(block.id);
  return block.compatibleSlotIds.includes(mainSlotId)
    && (block.compatibleParentBlockIds === undefined || block.compatibleParentBlockIds.includes(mainBlock.id));
}

function getConfigurationPerformance(configuration: ModelConfiguration, catalog: ModelBlockCatalog, enhancements: Readonly<Record<string, readonly string[]>>): ModelBlockStats {
  return getEffectiveBlockIds(configuration).reduce<ModelBlockStats>((sum, blockId) => {
    const block = catalog.blocksById[blockId];
    if (block === undefined) throw new Error(`Unknown installed model block '${blockId}'.`);
    return addStats(sum, getEnhancedBlockStats(block, enhancements));
  }, zeroStats());
}

function getConfigurationPerformanceDisplay(
  configuration: ModelConfiguration,
  catalog: ModelBlockCatalog,
  enhancements: Readonly<Record<string, readonly string[]>>,
  modelOperations: ModelOperationsCatalog,
): ModelPerformanceDisplay {
  if (getEffectiveBlockIds(configuration).length === 0) return zeroPerformance();
  return toPerformanceDisplay(getConfigurationPerformance(configuration, catalog, enhancements), modelOperations);
}

function getEffectiveBlockIds(configuration: ModelConfiguration): readonly string[] {
  const connectedSubNodeIds = new Set(configuration.subConnections.map((connection) => connection.nodeId));
  return [
    ...configuration.installations.map((installation) => installation.blockId),
    ...configuration.subBlocks.filter((node) => connectedSubNodeIds.has(node.nodeId)).map((node) => node.blockId),
  ];
}

interface AllResearchRewards {
  readonly unlockedContentIds: ReadonlySet<string>;
  readonly enhancementsByContentId: Readonly<Record<string, readonly string[]>>;
}

function getAllResearchRewards(researchCatalog: ResearchCatalog): AllResearchRewards {
  const unlockedContentIds = new Set<string>();
  const enhancements: Record<string, string[]> = {};
  Object.values(researchCatalog.definitionsById).forEach((definition) => definition.rewards.forEach((reward) => {
    if (reward.type === 'unlock-content') unlockedContentIds.add(reward.contentId);
    if (reward.type === 'enhance-content') (enhancements[reward.contentId] ??= []).push(reward.enhancementId);
  }));
  return { unlockedContentIds, enhancementsByContentId: enhancements };
}

function getMaximumStatValue(catalog: ModelBlockCatalog, allResearchRewards: AllResearchRewards, stat: keyof ModelBlockStats): number {
  return getMaximumConfigurationValue(catalog, allResearchRewards, (stats) => stats[stat]);
}

function getMaximumConfigurationValue(
  catalog: ModelBlockCatalog,
  allResearchRewards: AllResearchRewards,
  getValue: (stats: ModelBlockStats) => number,
): number {
  const { unlockedContentIds, enhancementsByContentId } = allResearchRewards;
  const mainOptions = catalog.mainSlotIds.map((slotId) => Object.values(catalog.blocksById)
    .filter((block) => block.kind === 'main' && unlockedContentIds.has(block.contentId) && block.compatibleSlotIds.includes(slotId)));
  let maximum = Number.NEGATIVE_INFINITY;
  const visitMainChoices = (index: number, selected: readonly ModelBlockDefinition[], total: number): void => {
    if (index < mainOptions.length) {
      for (const block of mainOptions[index] ?? []) {
        if (selected.some((candidate) => candidate.id === block.id)) continue;
        visitMainChoices(index + 1, [...selected, block], total + getValue(getEnhancedBlockStats(block, enhancementsByContentId)));
      }
      return;
    }
    const portOptions = selected.flatMap((mainBlock, mainIndex) => {
      const mainSlotId = catalog.mainSlotIds[mainIndex]!;
      return (mainBlock.sockets ?? []).map((socket) => Object.values(catalog.blocksById)
        .filter((block) => unlockedContentIds.has(block.contentId) && isSubBlockCompatibleWithPort(block, mainBlock, mainSlotId, socket)));
    });
    const configurationTotal = total + getMaximumUniqueSubBlockContribution(portOptions, enhancementsByContentId, getValue);
    maximum = Math.max(maximum, configurationTotal);
  };
  visitMainChoices(0, [], 0);
  return maximum;
}

function getMaximumUniqueSubBlockContribution(
  portOptions: readonly (readonly ModelBlockDefinition[])[],
  enhancements: Readonly<Record<string, readonly string[]>>,
  getValue: (stats: ModelBlockStats) => number,
): number {
  let maximum = 0;
  const visit = (portIndex: number, usedBlockIds: ReadonlySet<string>, total: number): void => {
    if (portIndex >= portOptions.length) {
      maximum = Math.max(maximum, total);
      return;
    }
    visit(portIndex + 1, usedBlockIds, total);
    for (const block of portOptions[portIndex] ?? []) {
      if (usedBlockIds.has(block.id)) continue;
      visit(
        portIndex + 1,
        new Set([...usedBlockIds, block.id]),
        total + getValue(getEnhancedBlockStats(block, enhancements)),
      );
    }
  };
  visit(0, new Set(), 0);
  return maximum;
}

function getEnhancedBlockStats(block: ModelBlockDefinition, enhancements: Readonly<Record<string, readonly string[]>>): ModelBlockStats {
  return (enhancements[block.contentId] ?? []).reduce<ModelBlockStats>((values, enhancementId) => {
    const enhancementStats = block.enhancementStatsById?.[enhancementId];
    if (enhancementStats === undefined) {
      throw new Error(`Unknown model enhancement '${block.contentId}:${enhancementId}'.`);
    }
    return addStats(values, enhancementStats);
  }, block.stats);
}

function getInstalledMainBlock(configuration: ModelConfiguration, catalog: ModelBlockCatalog, slotId: string): ModelBlockDefinition | undefined {
  const installed = configuration.installations.find((installation) => installation.slotId === slotId);
  return installed === undefined ? undefined : catalog.blocksById[installed.blockId];
}

function emptyConfiguration(): ModelConfiguration {
  return { installations: [], subBlocks: [], subConnections: [], enhancementSnapshotByContentId: {} };
}

function configurationsAreSemanticallyEqual(left: ModelConfiguration, right: ModelConfiguration): boolean {
  return left.installations.length === right.installations.length
    && left.installations.every((installation) => right.installations.some((candidate) => candidate.slotId === installation.slotId && candidate.blockId === installation.blockId))
    && left.subBlocks.length === right.subBlocks.length
    && left.subBlocks.every((node) => right.subBlocks.some((candidate) => candidate.nodeId === node.nodeId
      && candidate.blockId === node.blockId
      && candidate.position.x === node.position.x
      && candidate.position.y === node.position.y))
    && left.subConnections.length === right.subConnections.length
    && left.subConnections.every((connection) => right.subConnections.some((candidate) => candidate.nodeId === connection.nodeId
      && candidate.mainSlotId === connection.mainSlotId
      && candidate.portId === connection.portId));
}

function statsAreEqual(left: ModelBlockStats, right: ModelBlockStats): boolean {
  return left.quality === right.quality
    && left.hallucinationRate === right.hallucinationRate
    && left.generationSpeed === right.generationSpeed
    && left.contextWindow === right.contextWindow;
}

function performanceIsEqual(left: ModelPerformanceDisplay, right: ModelPerformanceDisplay): boolean {
  return statsAreEqual(left, right)
    && left.serverBurden === right.serverBurden;
}

function dynamicPortId(mainSlotId: string, portId: string): string { return `${mainSlotId}/port/${portId}`; }
function isInstalled(configuration: ModelConfiguration, slotId: string): boolean { return configuration.installations.some((installation) => installation.slotId === slotId); }
function isBlockInstalled(configuration: ModelConfiguration, blockId: string): boolean { return configuration.installations.some((installation) => installation.blockId === blockId) || configuration.subBlocks.some((node) => node.blockId === blockId); }
function isFinitePosition(position: ModelCanvasPosition): boolean { return Number.isFinite(position.x) && Number.isFinite(position.y); }
function addStats(left: ModelBlockStats, right: ModelBlockStats): ModelBlockStats { return { quality: left.quality + right.quality, hallucinationRate: left.hallucinationRate + right.hallucinationRate, generationSpeed: left.generationSpeed + right.generationSpeed, contextWindow: left.contextWindow + right.contextWindow }; }
function zeroStats(): ModelBlockStats { return { quality: 0, hallucinationRate: 0, generationSpeed: 0, contextWindow: 0 }; }
function zeroPerformance(): ModelPerformanceDisplay { return { ...zeroStats(), serverBurden: 0 }; }
function toPerformanceDisplay(stats: ModelBlockStats, modelOperations: ModelOperationsCatalog): ModelPerformanceDisplay {
  const operating = getModelOperatingMetrics(stats, modelOperations);
  return { ...stats, serverBurden: operating.serverBurden };
}
function subtractPerformance(after: ModelPerformanceDisplay, before: ModelPerformanceDisplay): ModelPerformanceDisplay {
  return {
    quality: after.quality - before.quality,
    hallucinationRate: after.hallucinationRate - before.hallucinationRate,
    generationSpeed: after.generationSpeed - before.generationSpeed,
    contextWindow: after.contextWindow - before.contextWindow,
    serverBurden: after.serverBurden - before.serverBurden,
  };
}
function copyConfiguration(configuration: ModelConfiguration): ModelConfiguration { return { installations: configuration.installations.map((item) => ({ ...item })), subBlocks: configuration.subBlocks.map((node) => ({ ...node, position: { ...node.position } })), subConnections: configuration.subConnections.map((connection) => ({ ...connection })), enhancementSnapshotByContentId: copyEnhancements(configuration.enhancementSnapshotByContentId) }; }
function copyEnhancements(source: Readonly<Record<string, readonly string[]>>): Readonly<Record<string, readonly string[]>> { return Object.fromEntries(Object.entries(source).map(([id, values]) => [id, [...values]])); }
function validateStats(block: ModelBlockDefinition): void {
  const stats = [block.stats, ...Object.values(block.enhancementStatsById ?? {})];
  if (stats.some((values) => Object.keys(values).length !== MODEL_BLOCK_STAT_KEYS.length
    || MODEL_BLOCK_STAT_KEYS.some((key) => !Object.hasOwn(values, key) || !Number.isFinite(values[key])))) {
    throw new Error(`Invalid model block stats '${block.id}'.`);
  }
}
function reject(state: ModelGraphState, reason: string): ModelGraphResult { return { status: 'rejected', reason, state }; }
