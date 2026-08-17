import type { ResearchCatalog, ResearchState } from './Research';

export type ModelSlotKind = 'main' | 'auxiliary' | 'socket';
export type ModelBlockKind = 'main' | 'auxiliary' | 'socket-enhancement';

export interface ModelBlockStats {
  readonly quality: number;
  readonly hallucinationRate: number;
  readonly generationSpeed: number;
  readonly contextWindow: number;
  readonly serverLoad: number;
}

export interface ModelSlotDefinition {
  readonly id: string;
  readonly kind: Exclude<ModelSlotKind, 'socket'>;
  readonly label: string;
  readonly mainSlotId?: string;
}

/** Socket definitions belong to a specific main block, never to a bare graph slot. */
export interface ModelSocketDefinition {
  readonly id: string;
  readonly label: string;
  readonly compatibleEnhancementBlockIds: readonly string[];
}

export interface ModelBlockDefinition {
  readonly id: string;
  readonly contentId: string;
  readonly label: string;
  readonly visualKey: string;
  readonly kind: ModelBlockKind;
  /** Main/auxiliary target slots. Socket blocks are accepted by a main block's socket data. */
  readonly compatibleSlotIds: readonly string[];
  /** Optional data-defined parent-main compatibility for an auxiliary block. */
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

export interface ModelConfiguration {
  readonly installations: readonly ModelInstallation[];
  /** Service captures research enhancements only when the player applies editing. */
  readonly enhancementSnapshotByContentId: Readonly<Record<string, readonly string[]>>;
}

export interface ModelGraphState {
  readonly editing: ModelConfiguration;
  readonly service: ModelConfiguration | null;
}

export interface ModelConfigurationDisplay {
  readonly slots: readonly ({ readonly id: string; readonly kind: ModelSlotKind; readonly label: string; readonly mainSlotId?: string; readonly blockId: string | null; readonly compatibleBlockIds: readonly string[] })[];
  readonly connections: readonly { readonly fromSlotId: string; readonly toSlotId: string }[];
  readonly performance: ModelBlockStats;
}

export interface ModelGraphDisplay {
  readonly editing: ModelConfigurationDisplay;
  readonly service: ModelConfigurationDisplay | null;
  readonly availableBlocks: readonly (ModelBlockDefinition & { readonly placementPreview: ModelBlockPlacementPreview | null })[];
}

export interface ModelBlockPlacementPreview {
  readonly targetSlotId: string;
  readonly before: ModelBlockStats;
  readonly after: ModelBlockStats;
  readonly delta: ModelBlockStats;
}

export type ModelGraphResult =
  | { readonly status: 'success'; readonly state: ModelGraphState }
  | { readonly status: 'confirmation-required'; readonly state: ModelGraphState; readonly comparison: ModelBlockReplacementComparison }
  | { readonly status: 'rejected'; readonly reason: string; readonly state: ModelGraphState };

export interface ModelBlockReplacementComparison {
  readonly previousBlockId: string;
  readonly nextBlockId: string;
  readonly previousStats: ModelBlockStats;
  readonly nextStats: ModelBlockStats;
  readonly serverLoadChange: number;
}

export function createModelBlockCatalog(input: {
  readonly slots: readonly ModelSlotDefinition[];
  readonly blocks: readonly ModelBlockDefinition[];
}): ModelBlockCatalog {
  const slotsById: Record<string, ModelSlotDefinition> = {};
  for (const slot of input.slots) {
    if (slot.id.trim() === '' || slot.label.trim() === '' || slotsById[slot.id] !== undefined) throw new Error(`Invalid or duplicate model slot '${slot.id}'.`);
    if (slot.kind === 'main' ? slot.mainSlotId !== undefined : slot.mainSlotId === undefined) throw new Error(`Invalid model slot parent '${slot.id}'.`);
    slotsById[slot.id] = Object.freeze({ ...slot });
  }
  const mainSlotIds = Object.values(slotsById).filter((slot) => slot.kind === 'main').map((slot) => slot.id);
  if (mainSlotIds.length !== 3) throw new Error('A model graph requires exactly three main slots.');
  for (const slot of Object.values(slotsById)) if (slot.mainSlotId !== undefined && slotsById[slot.mainSlotId]?.kind !== 'main') throw new Error(`Unknown main slot '${slot.id}'.`);

  const blocksById: Record<string, ModelBlockDefinition> = {};
  const contentIds = new Set<string>();
  const declaredBlockIds = new Set(input.blocks.map((block) => block.id));
  const declaredMainBlockIds = new Set(input.blocks.filter((block) => block.kind === 'main').map((block) => block.id));
  for (const block of input.blocks) {
    if (block.id.trim() === '' || block.contentId.trim() === '' || block.label.trim() === '' || block.visualKey.trim() === '' || blocksById[block.id] !== undefined || contentIds.has(block.contentId)) throw new Error(`Invalid or duplicate model block '${block.id}'.`);
    const expected = block.kind === 'main' ? 'main' : block.kind === 'auxiliary' ? 'auxiliary' : 'socket';
    if (block.kind === 'socket-enhancement' ? block.compatibleSlotIds.length !== 0 : block.compatibleSlotIds.length === 0 || block.compatibleSlotIds.some((slotId) => slotsById[slotId]?.kind !== expected)) throw new Error(`Invalid model block compatibility '${block.id}'.`);
    if (block.compatibleParentBlockIds?.some((id) => id === block.id || !declaredBlockIds.has(id) || !declaredMainBlockIds.has(id))) throw new Error(`Invalid model block parent compatibility '${block.id}'.`);
    validateStats(block);
    const sockets = block.sockets ?? [];
    if (block.kind === 'main' && sockets.length !== 2) throw new Error(`A main model block requires exactly two sockets '${block.id}'.`);
    if (block.kind !== 'main' && sockets.length > 0) throw new Error(`Only main model blocks can own sockets '${block.id}'.`);
    if (new Set(sockets.map((socket) => socket.id)).size !== sockets.length || sockets.some((socket) => socket.id.trim() === '' || socket.label.trim() === '' || socket.compatibleEnhancementBlockIds.length === 0 || socket.compatibleEnhancementBlockIds.some((id) => input.blocks.find((item) => item.id === id)?.kind !== 'socket-enhancement'))) throw new Error(`Invalid model socket '${block.id}'.`);
    blocksById[block.id] = Object.freeze({
      ...block,
      compatibleSlotIds: Object.freeze([...block.compatibleSlotIds]),
      ...(block.compatibleParentBlockIds === undefined ? {} : { compatibleParentBlockIds: Object.freeze([...block.compatibleParentBlockIds]) }),
      sockets: Object.freeze(sockets.map((socket) => Object.freeze({ ...socket, compatibleEnhancementBlockIds: Object.freeze([...socket.compatibleEnhancementBlockIds]) }))),
      enhancementStatsById: Object.freeze(Object.fromEntries(Object.entries(block.enhancementStatsById ?? {}).map(([id, stats]) => [id, Object.freeze({ ...stats })]))),
      stats: Object.freeze({ ...block.stats }),
    });
    contentIds.add(block.contentId);
  }
  return Object.freeze({ slotsById: Object.freeze(slotsById), blocksById: Object.freeze(blocksById), mainSlotIds: Object.freeze(mainSlotIds) });
}

export function createModelGraphState(): ModelGraphState {
  return { editing: { installations: [], enhancementSnapshotByContentId: {} }, service: null };
}

export function getModelGraphDisplay(state: ModelGraphState, research: ResearchState, catalog: ModelBlockCatalog): ModelGraphDisplay {
  const editing = toConfigurationDisplay(state.editing, catalog, research.enhancementsByContentId);
  const availableBlocks = Object.values(catalog.blocksById)
    .filter((block) => research.unlockedContentIds.includes(block.contentId))
    .map((block) => ({
      ...block,
      placementPreview: createModelBlockPlacementPreview(state.editing, editing, catalog, research.enhancementsByContentId, block),
    }));
  return {
    editing,
    service: state.service === null ? null : toConfigurationDisplay(state.service, catalog, state.service.enhancementSnapshotByContentId),
    availableBlocks,
  };
}

function createModelBlockPlacementPreview(
  configuration: ModelConfiguration,
  display: ModelConfigurationDisplay,
  catalog: ModelBlockCatalog,
  enhancements: Readonly<Record<string, readonly string[]>>,
  block: ModelBlockDefinition,
): ModelBlockPlacementPreview | null {
  const slot = display.slots.find((candidate) => candidate.blockId === null && candidate.compatibleBlockIds.includes(block.id));
  if (slot === undefined) return null;
  const target = resolveTargetSlot(configuration, catalog, slot.id);
  if (target === undefined) return null;
  const before = display.performance;
  const after = getConfigurationPerformance({
    ...configuration,
    installations: installationsAfterPlacement(configuration.installations, catalog, target, block, slot.id),
  }, catalog, enhancements);
  return { targetSlotId: slot.id, before, after, delta: subtractStats(after, before) };
}

/** The only model performance that customer simulation may consume. */
export function getServiceModelPerformance(state: ModelGraphState, catalog: ModelBlockCatalog): ModelBlockStats | null {
  return state.service === null ? null : getConfigurationPerformance(state.service, catalog, state.service.enhancementSnapshotByContentId);
}

/**
 * Returns the best attainable value for each stat after every research reward
 * has been collected. Each stat may use a different legal build; this is a UI
 * scale reference, not a recommended single model configuration.
 */
export function getMaximumResearchModelPerformance(catalog: ModelBlockCatalog, researchCatalog: ResearchCatalog): ModelBlockStats {
  const allResearchRewards = getAllResearchRewards(researchCatalog);
  return {
    quality: getMaximumStatValue(catalog, allResearchRewards, 'quality'),
    hallucinationRate: getMaximumStatValue(catalog, allResearchRewards, 'hallucinationRate'),
    generationSpeed: getMaximumStatValue(catalog, allResearchRewards, 'generationSpeed'),
    contextWindow: getMaximumStatValue(catalog, allResearchRewards, 'contextWindow'),
    serverLoad: getMaximumStatValue(catalog, allResearchRewards, 'serverLoad'),
  };
}

export function placeModelBlock(state: ModelGraphState, research: ResearchState, catalog: ModelBlockCatalog, command: { readonly blockId: string; readonly slotId: string; readonly confirmed?: boolean }): ModelGraphResult {
  const block = catalog.blocksById[command.blockId];
  if (block === undefined || !research.unlockedContentIds.includes(block.contentId)) return reject(state, block === undefined ? 'unknown-model-block-or-slot' : 'model-block-not-unlocked');
  const target = resolveTargetSlot(state.editing, catalog, command.slotId);
  if (target === undefined) return reject(state, 'unknown-model-block-or-slot');
  if (target.kind !== (block.kind === 'socket-enhancement' ? 'socket' : block.kind)) return reject(state, 'incompatible-model-slot');
  if (target.kind === 'socket' && !target.socket.compatibleEnhancementBlockIds.includes(block.id)) return reject(state, 'incompatible-model-slot');
  if (target.kind !== 'socket' && !block.compatibleSlotIds.includes(target.id)) return reject(state, 'incompatible-model-slot');
  if (target.kind === 'auxiliary') {
    const parent = getInstalledBlock(state.editing, catalog, target.mainSlotId!);
    if (parent === undefined) return reject(state, 'model-parent-slot-empty');
    if (block.compatibleParentBlockIds !== undefined && !block.compatibleParentBlockIds.includes(parent.id)) return reject(state, 'incompatible-parent-model-block');
  }
  const previous = state.editing.installations.find((installation) => installation.slotId === command.slotId);
  const nextInstallations = installationsAfterPlacement(state.editing.installations, catalog, target, block, command.slotId);
  if (previous !== undefined && previous.blockId !== block.id && command.confirmed !== true) {
    const old = catalog.blocksById[previous.blockId];
    if (old === undefined) throw new Error(`Unknown installed model block '${previous.blockId}'.`);
    const previousStats = getConfigurationPerformance(state.editing, catalog, research.enhancementsByContentId);
    const nextStats = getConfigurationPerformance({ ...state.editing, installations: nextInstallations }, catalog, research.enhancementsByContentId);
    return { status: 'confirmation-required', state, comparison: { previousBlockId: old.id, nextBlockId: block.id, previousStats, nextStats, serverLoadChange: nextStats.serverLoad - previousStats.serverLoad } };
  }
  if (previous?.blockId === block.id) return { status: 'success', state };
  return { status: 'success', state: { ...state, editing: { ...state.editing, installations: nextInstallations } } };
}

export function removeModelBlock(state: ModelGraphState, catalog: ModelBlockCatalog, command: { readonly slotId: string }): ModelGraphResult {
  const target = resolveTargetSlot(state.editing, catalog, command.slotId);
  if (target === undefined) return reject(state, 'unknown-model-slot');
  if (!state.editing.installations.some((installation) => installation.slotId === command.slotId)) return reject(state, 'model-slot-empty');
  const installations = target.kind === 'main'
    ? state.editing.installations.filter((installation) => installation.slotId !== command.slotId && !isDependentOnMainSlot(installation, catalog, target.id, undefined))
    : state.editing.installations.filter((installation) => installation.slotId !== command.slotId);
  return { status: 'success', state: { ...state, editing: { ...state.editing, installations } } };
}

export function applyEditingModel(state: ModelGraphState, research: ResearchState, catalog: ModelBlockCatalog): ModelGraphResult {
  if (!catalog.mainSlotIds.every((slotId) => state.editing.installations.some((installation) => installation.slotId === slotId))) return reject(state, 'model-graph-incomplete');
  return { status: 'success', state: { ...state, service: { ...copyConfiguration(state.editing), enhancementSnapshotByContentId: copyEnhancements(research.enhancementsByContentId) } } };
}

function resolveTargetSlot(configuration: ModelConfiguration, catalog: ModelBlockCatalog, slotId: string): (ModelSlotDefinition & { readonly kind: Exclude<ModelSlotKind, 'socket'> }) | { readonly id: string; readonly kind: 'socket'; readonly label: string; readonly mainSlotId: string; readonly socket: ModelSocketDefinition } | undefined {
  const staticSlot = catalog.slotsById[slotId];
  if (staticSlot !== undefined) return staticSlot;
  for (const mainSlotId of catalog.mainSlotIds) {
    const main = getInstalledBlock(configuration, catalog, mainSlotId);
    const socket = main?.sockets?.find((candidate) => dynamicSocketId(mainSlotId, candidate.id) === slotId);
    if (socket !== undefined) return { id: slotId, kind: 'socket', label: socket.label, mainSlotId, socket };
  }
  return undefined;
}

function toConfigurationDisplay(configuration: ModelConfiguration, catalog: ModelBlockCatalog, enhancements: Readonly<Record<string, readonly string[]>>): ModelConfigurationDisplay {
  const slots: ModelConfigurationDisplay['slots'][number][] = Object.values(catalog.slotsById).map((slot) => {
    const parentBlock = slot.mainSlotId === undefined ? undefined : getInstalledBlock(configuration, catalog, slot.mainSlotId);
    const compatibleBlockIds = Object.values(catalog.blocksById)
      .filter((block) => block.kind === slot.kind && block.compatibleSlotIds.includes(slot.id))
      .filter((block) => slot.kind !== 'auxiliary' || parentBlock !== undefined && (block.compatibleParentBlockIds === undefined || block.compatibleParentBlockIds.includes(parentBlock.id)))
      .map((block) => block.id);
    return { ...slot, blockId: configuration.installations.find((installation) => installation.slotId === slot.id)?.blockId ?? null, compatibleBlockIds };
  });
  for (const mainSlotId of catalog.mainSlotIds) {
    const main = getInstalledBlock(configuration, catalog, mainSlotId);
    for (const socket of main?.sockets ?? []) {
      const id = dynamicSocketId(mainSlotId, socket.id);
      slots.push({ id, kind: 'socket', label: socket.label, mainSlotId, blockId: configuration.installations.find((installation) => installation.slotId === id)?.blockId ?? null, compatibleBlockIds: socket.compatibleEnhancementBlockIds });
    }
  }
  const connections = catalog.mainSlotIds.slice(0, -1).flatMap((fromSlotId, index) => isInstalled(configuration, fromSlotId) && isInstalled(configuration, catalog.mainSlotIds[index + 1]) ? [{ fromSlotId, toSlotId: catalog.mainSlotIds[index + 1] }] : []);
  for (const slot of slots) if (slot.mainSlotId !== undefined && slot.blockId !== null) connections.push({ fromSlotId: slot.mainSlotId, toSlotId: slot.id });
  return { slots, connections, performance: getConfigurationPerformance(configuration, catalog, enhancements) };
}

function getConfigurationPerformance(configuration: ModelConfiguration, catalog: ModelBlockCatalog, enhancements: Readonly<Record<string, readonly string[]>>): ModelBlockStats {
  const total = configuration.installations.reduce<ModelBlockStats>((sum, installation) => {
    const block = catalog.blocksById[installation.blockId];
    if (block === undefined) throw new Error(`Unknown installed model block '${installation.blockId}'.`);
    const enhanced = (enhancements[block.contentId] ?? []).reduce<ModelBlockStats>((value, enhancementId) => addStats(value, block.enhancementStatsById?.[enhancementId] ?? zeroStats()), block.stats);
    return addStats(sum, enhanced);
  }, zeroStats());
  return { ...total, serverLoad: Math.max(0, total.serverLoad) };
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

function getMaximumStatValue(
  catalog: ModelBlockCatalog,
  allResearchRewards: AllResearchRewards,
  stat: keyof ModelBlockStats,
): number {
  const { unlockedContentIds, enhancementsByContentId } = allResearchRewards;
  const mainOptions = catalog.mainSlotIds.map((slotId) => Object.values(catalog.blocksById)
    .filter((block) => block.kind === 'main' && unlockedContentIds.has(block.contentId) && block.compatibleSlotIds.includes(slotId)));
  let maximum = Number.NEGATIVE_INFINITY;

  const visitMainChoices = (index: number, selected: readonly ModelBlockDefinition[], total: number): void => {
    if (index < mainOptions.length) {
      for (const block of mainOptions[index] ?? []) visitMainChoices(index + 1, [...selected, block], total + getEnhancedBlockStats(block, enhancementsByContentId)[stat]);
      return;
    }
    const configurationTotal = selected.reduce((value, mainBlock, mainIndex) => {
      const mainSlotId = catalog.mainSlotIds[mainIndex]!;
      const auxiliarySlot = Object.values(catalog.slotsById).find((slot) => slot.kind === 'auxiliary' && slot.mainSlotId === mainSlotId);
      const auxiliaryMaximum = auxiliarySlot === undefined ? 0 : getMaximumOptionalContribution(
        Object.values(catalog.blocksById).filter((block) => block.kind === 'auxiliary'
          && unlockedContentIds.has(block.contentId)
          && block.compatibleSlotIds.includes(auxiliarySlot.id)
          && (block.compatibleParentBlockIds === undefined || block.compatibleParentBlockIds.includes(mainBlock.id))),
        enhancementsByContentId,
        stat,
      );
      const socketMaximum = (mainBlock.sockets ?? []).reduce((socketTotal, socket) => socketTotal + getMaximumOptionalContribution(
        socket.compatibleEnhancementBlockIds.map((blockId) => catalog.blocksById[blockId]!).filter((block) => block !== undefined && unlockedContentIds.has(block.contentId)),
        enhancementsByContentId,
        stat,
      ), 0);
      return value + auxiliaryMaximum + socketMaximum;
    }, total);
    maximum = Math.max(maximum, stat === 'serverLoad' ? Math.max(0, configurationTotal) : configurationTotal);
  };

  visitMainChoices(0, [], 0);
  return maximum;
}

function getMaximumOptionalContribution(
  blocks: readonly ModelBlockDefinition[],
  enhancements: Readonly<Record<string, readonly string[]>>,
  stat: keyof ModelBlockStats,
): number {
  return Math.max(0, ...blocks.map((block) => getEnhancedBlockStats(block, enhancements)[stat]));
}

function getEnhancedBlockStats(block: ModelBlockDefinition, enhancements: Readonly<Record<string, readonly string[]>>): ModelBlockStats {
  return (enhancements[block.contentId] ?? []).reduce<ModelBlockStats>(
    (stats, enhancementId) => addStats(stats, block.enhancementStatsById?.[enhancementId] ?? zeroStats()),
    block.stats,
  );
}

function subtractStats(after: ModelBlockStats, before: ModelBlockStats): ModelBlockStats {
  return {
    quality: after.quality - before.quality,
    hallucinationRate: after.hallucinationRate - before.hallucinationRate,
    generationSpeed: after.generationSpeed - before.generationSpeed,
    contextWindow: after.contextWindow - before.contextWindow,
    serverLoad: after.serverLoad - before.serverLoad,
  };
}

function isDependentOnMainSlot(installation: ModelInstallation, catalog: ModelBlockCatalog, mainSlotId: string, nextMainBlockId: string | undefined): boolean {
  if (installation.slotId.startsWith(`${mainSlotId}/socket/`)) return true;
  const slot = catalog.slotsById[installation.slotId];
  if (slot?.kind !== 'auxiliary' || slot.mainSlotId !== mainSlotId) return false;
  const auxiliary = catalog.blocksById[installation.blockId];
  return nextMainBlockId === undefined || auxiliary?.compatibleParentBlockIds !== undefined && !auxiliary.compatibleParentBlockIds.includes(nextMainBlockId);
}

function installationsAfterPlacement(
  installations: readonly ModelInstallation[],
  catalog: ModelBlockCatalog,
  target: ReturnType<typeof resolveTargetSlot>,
  block: ModelBlockDefinition,
  slotId: string,
): readonly ModelInstallation[] {
  if (target === undefined) throw new Error('Unknown model slot.');
  const withoutTarget = installations.filter((installation) => installation.slotId !== slotId);
  const withoutInvalidDependents = target.kind === 'main'
    ? withoutTarget.filter((installation) => !isDependentOnMainSlot(installation, catalog, target.id, block.id))
    : withoutTarget;
  return [...withoutInvalidDependents, { slotId, blockId: block.id }];
}

function getInstalledBlock(configuration: ModelConfiguration, catalog: ModelBlockCatalog, slotId: string): ModelBlockDefinition | undefined {
  const installed = configuration.installations.find((installation) => installation.slotId === slotId);
  return installed === undefined ? undefined : catalog.blocksById[installed.blockId];
}

function isInstalled(configuration: ModelConfiguration, slotId: string): boolean { return configuration.installations.some((installation) => installation.slotId === slotId); }
function dynamicSocketId(mainSlotId: string, socketId: string): string { return `${mainSlotId}/socket/${socketId}`; }
function addStats(left: ModelBlockStats, right: ModelBlockStats): ModelBlockStats { return { quality: left.quality + right.quality, hallucinationRate: left.hallucinationRate + right.hallucinationRate, generationSpeed: left.generationSpeed + right.generationSpeed, contextWindow: left.contextWindow + right.contextWindow, serverLoad: left.serverLoad + right.serverLoad }; }
function zeroStats(): ModelBlockStats { return { quality: 0, hallucinationRate: 0, generationSpeed: 0, contextWindow: 0, serverLoad: 0 }; }
function copyConfiguration(configuration: ModelConfiguration): ModelConfiguration { return { installations: configuration.installations.map((item) => ({ ...item })), enhancementSnapshotByContentId: copyEnhancements(configuration.enhancementSnapshotByContentId) }; }
function copyEnhancements(source: Readonly<Record<string, readonly string[]>>): Readonly<Record<string, readonly string[]>> { return Object.fromEntries(Object.entries(source).map(([id, values]) => [id, [...values]])); }
function validateStats(block: ModelBlockDefinition): void { if ([block.stats, ...Object.values(block.enhancementStatsById ?? {})].some((stats) => Object.values(stats).some((value) => !Number.isFinite(value)))) throw new Error(`Invalid model block stats '${block.id}'.`); }
function reject(state: ModelGraphState, reason: string): ModelGraphResult { return { status: 'rejected', reason, state }; }
