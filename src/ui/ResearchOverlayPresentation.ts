import type { ResearchTreeDisplayItemWithRewards } from '../game/runtime/ResearchRewardPresentation';

export type ResearchOverlayNode = ResearchTreeDisplayItemWithRewards;

export const RESEARCH_WORKSPACE_HEADER = {
  title: '연구',
} as const;

export const RESEARCH_PRESENTATION_TAXONOMY = {
  phases: {
    introduction: { order: 0, label: '도입', description: '회사 운영과 첫 연구 파이프라인을 세우는 단계입니다.' },
    foundation: { order: 1, label: '기반', description: '핵심 인프라와 모델 기반을 다져 이후 성장 경로를 엽니다.' },
    growth: { order: 2, label: '성장', description: '연구 생산성과 서비스 경쟁력을 함께 끌어올리는 단계입니다.' },
    survival: { order: 3, label: '확장', description: '증가한 수요를 견디도록 운영 규모와 안정성을 확장합니다.' },
    maturity: { order: 4, label: '성숙', description: '축적한 기술을 정교하게 결합해 고도화된 성능을 만듭니다.' },
    singularity: { order: 5, label: '특이점', description: '모든 연구 흐름을 통합해 최종 지능 도약을 완성합니다.' },
  },
  branches: {
    common: { order: 0, label: '공통', description: '회사 전체가 공유하는 기반 역량을 강화합니다.', layoutRole: 'trunk' },
    efficiency: { order: 1, label: '효율', description: '같은 자원으로 더 높은 처리량과 연구 효율을 확보합니다.', layoutRole: 'lane', laneOffsetMultiplier: -1 },
    trust: { order: 2, label: '신뢰', description: '정확성과 신뢰도를 높여 지속 가능한 서비스를 만듭니다.', layoutRole: 'lane', laneOffsetMultiplier: 0 },
    scale: { order: 3, label: '확장', description: '시설과 연산 자원을 확장해 더 큰 수요에 대응합니다.', layoutRole: 'lane', laneOffsetMultiplier: 1 },
    cross: { order: 4, label: '융합', description: '서로 다른 연구 성과를 연결해 새로운 시너지를 만듭니다.', layoutRole: 'cross' },
    convergence: { order: 5, label: '수렴', description: '분기별 전문성을 하나의 고성능 체계로 수렴시킵니다.', layoutRole: 'convergence' },
    singularity: { order: 6, label: '특이점', description: '완성된 연구망을 특이점 단계의 단일 목표로 집중합니다.', layoutRole: 'ending' },
  },
} as const;

export interface ResearchNodeLayout extends ResearchOverlayNode {
  readonly pathKind: ResearchPathKind;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface ResearchConnectionLayout {
  readonly pathKind: ResearchPathKind;
  readonly fromId: string;
  readonly toId: string;
  readonly fromX: number;
  readonly fromY: number;
  readonly toX: number;
  readonly toY: number;
}

export interface ResearchLaneGuideLayout {
  readonly branch: ResearchLaneBranch;
  readonly x: number;
  readonly topY: number;
  readonly bottomY: number;
}

const RESEARCH_NODE_HEIGHT = 40;
const RESEARCH_NODE_WIDTH = 132;
const RESEARCH_COLUMN_GAP = 72;
const RESEARCH_COLUMN_PITCH = RESEARCH_NODE_WIDTH + RESEARCH_COLUMN_GAP;
const RESEARCH_LANE_PITCH = RESEARCH_COLUMN_PITCH * 3;
const RESEARCH_ROW_GAP = 112;
const RESEARCH_HORIZONTAL_PADDING = RESEARCH_NODE_WIDTH;
const RESEARCH_VERTICAL_PADDING = 48;
const CONCEALED_RESEARCH_LABEL = '???';

type ResearchPhaseId = keyof typeof RESEARCH_PRESENTATION_TAXONOMY.phases;
type ResearchBranchId = keyof typeof RESEARCH_PRESENTATION_TAXONOMY.branches;
type ResearchLaneBranch = 'efficiency' | 'trust' | 'scale';
export type ResearchPathKind = 'required' | 'side';

const RESEARCH_LANES: readonly ResearchLaneBranch[] = (Object.keys(
  RESEARCH_PRESENTATION_TAXONOMY.branches,
) as ResearchBranchId[])
  .filter((branch): branch is ResearchLaneBranch => (
    RESEARCH_PRESENTATION_TAXONOMY.branches[branch].layoutRole === 'lane'
  ))
  .sort((left, right) => (
    RESEARCH_PRESENTATION_TAXONOMY.branches[left].order
      - RESEARCH_PRESENTATION_TAXONOMY.branches[right].order
  ));

const RESEARCH_LANE_X: Readonly<Record<ResearchLaneBranch, number>> = Object.fromEntries(
  RESEARCH_LANES.map((branch) => [
    branch,
    RESEARCH_PRESENTATION_TAXONOMY.branches[branch].laneOffsetMultiplier * RESEARCH_LANE_PITCH,
  ]),
) as Readonly<Record<ResearchLaneBranch, number>>;

export const RESEARCH_CANVAS_ZOOM = Object.freeze({
  default: 0.6,
  min: 0.2,
  max: 1.4,
  step: 0.1,
  fitPrecision: 4,
});

const RESEARCH_CONFIRMATION_PANEL_LAYOUT = Object.freeze({
  minimumHeight: 380,
  rewardRowsAtMinimumHeight: 3,
  rewardRowHeight: 45,
});

export function getResearchConfirmationPanelHeight(rewardRowCount: number): number {
  const normalizedRowCount = Math.max(0, Math.floor(rewardRowCount));
  const extraRows = Math.max(
    0,
    normalizedRowCount - RESEARCH_CONFIRMATION_PANEL_LAYOUT.rewardRowsAtMinimumHeight,
  );
  return RESEARCH_CONFIRMATION_PANEL_LAYOUT.minimumHeight
    + extraRows * RESEARCH_CONFIRMATION_PANEL_LAYOUT.rewardRowHeight;
}

export function isEndingResearchNode(
  node: Pick<ResearchOverlayNode, 'completionEffect'>,
): boolean {
  return node.completionEffect?.type === 'start-game-ending';
}

export function isResearchNodeConcealed(
  node: ResearchOverlayNode,
  tree: readonly ResearchOverlayNode[],
): boolean {
  const nodesById = createValidatedResearchNodeIndex(tree);
  assertResearchNodePrerequisites(node, nodesById);
  return isResearchNodeConcealedWithIndex(node, nodesById);
}

function isResearchNodeConcealedWithIndex(
  node: ResearchOverlayNode,
  nodesById: ReadonlyMap<string, ResearchOverlayNode>,
): boolean {
  if (!isEndingResearchNode(node)) return false;
  return node.prerequisiteIds.some((prerequisiteId) => (
    requireResearchPrerequisite(nodesById, prerequisiteId, node.id).status !== 'completed'
  ));
}

export interface ResearchNodeVisualEmphasis {
  readonly mainGateway: boolean;
  readonly subdued: boolean;
  readonly bodyAlpha: number;
  readonly borderAlpha: number;
  readonly contentAlpha: number;
}

export type ResearchNodeEffectKind = ResearchOverlayNode['rewardPresentations'][number]['kind'];

export interface ResearchNodeEffectBadge {
  readonly kind: ResearchNodeEffectKind;
  readonly label: string;
  readonly count: number;
  readonly displayLabel: string;
}

const RESEARCH_NODE_EFFECT_KIND_ORDER: readonly ResearchNodeEffectKind[] = [
  'unlock',
  'enhancement',
  'research-power',
  'server-capacity',
];

export function createResearchNodeEffectBadges(
  node: Pick<ResearchOverlayNode, 'hideRewardsInUi' | 'rewardPresentations'>,
): readonly ResearchNodeEffectBadge[] {
  if (node.hideRewardsInUi === true) return [];
  const summaries = new Map<ResearchNodeEffectKind, { label: string; count: number }>();
  for (const reward of node.rewardPresentations) {
    if (!RESEARCH_NODE_EFFECT_KIND_ORDER.includes(reward.kind)) {
      throw new Error(`Unknown research reward presentation kind '${String(reward.kind)}'.`);
    }
    const existing = summaries.get(reward.kind);
    if (existing !== undefined && existing.label !== reward.kindLabel) {
      throw new Error(`Inconsistent research reward label for '${reward.kind}'.`);
    }
    summaries.set(reward.kind, {
      label: reward.kindLabel,
      count: (existing?.count ?? 0) + 1,
    });
  }
  return RESEARCH_NODE_EFFECT_KIND_ORDER.flatMap((kind) => {
    const summary = summaries.get(kind);
    if (summary === undefined) return [];
    return [{
      kind,
      label: summary.label,
      count: summary.count,
      displayLabel: summary.count === 1 ? summary.label : `${summary.label} ×${summary.count}`,
    }];
  });
}

export function createResearchNodeVisualEmphasis(
  node: Pick<ResearchOverlayNode, 'branch' | 'unlocksMainBlock'> & { readonly pathKind?: ResearchPathKind },
): ResearchNodeVisualEmphasis {
  const branch = requireResearchBranchPresentation(node.branch);
  const subdued = node.pathKind === 'side'
    || (node.pathKind === undefined && branch.layoutRole === 'cross');
  return {
    mainGateway: node.unlocksMainBlock,
    subdued,
    bodyAlpha: subdued ? 0.82 : 0.96,
    borderAlpha: subdued ? 0.68 : 1,
    contentAlpha: subdued ? 0.78 : 1,
  };
}

export function getRequiredResearchIds(nodes: readonly ResearchOverlayNode[]): ReadonlySet<string> {
  const byId = createValidatedResearchNodeIndex(nodes);
  const endingResearch = nodes.find(isEndingResearchNode);
  if (endingResearch === undefined) return new Set(nodes.map((item) => item.id));
  const required = new Set<string>();
  const includePrerequisites = (id: string): void => {
    if (required.has(id)) return;
    required.add(id);
    const research = byId.get(id);
    if (research === undefined) throw new Error(`Missing required research '${id}'.`);
    research.prerequisiteIds.forEach(includePrerequisites);
  };
  includePrerequisites(endingResearch.id);
  return required;
}

export function createResearchDescription(
  node: Pick<ResearchOverlayNode, 'label' | 'description' | 'phase' | 'branch'>,
): string {
  const phase = requireResearchPhasePresentation(node.phase);
  const branch = requireResearchBranchPresentation(node.branch);
  if (node.description !== undefined) return node.description;
  return `‘${node.label}’ 연구는 ${phase.description} ${branch.description}`;
}

export function createResearchTreeLayout(
  nodes: readonly ResearchOverlayNode[],
  bounds: { readonly width: number; readonly height: number },
) {
  const stableNodes = [...nodes].sort((left, right) => left.id.localeCompare(right.id));
  const nodesById = createValidatedResearchNodeIndex(stableNodes);
  const requiredResearchIds = getRequiredResearchIds(stableNodes);
  const depths = new Map<string, number>();
  const visiting = new Set<string>();
  const getDepth = (item: ResearchOverlayNode): number => {
    const cached = depths.get(item.id);
    if (cached !== undefined) return cached;
    if (visiting.has(item.id)) return 0;
    visiting.add(item.id);
    const prerequisiteDepths = item.prerequisiteIds
      .map((id) => requireResearchPrerequisite(nodesById, id, item.id))
      .map(getDepth);
    visiting.delete(item.id);
    const depth = prerequisiteDepths.length === 0 ? 0 : Math.max(...prerequisiteDepths) + 1;
    depths.set(item.id, depth);
    return depth;
  };
  for (const item of stableNodes) getDepth(item);

  const maxDepth = Math.max(0, ...depths.values());
  const rawXById = new Map<string, number>();
  const roots = stableNodes.filter((item) => item.prerequisiteIds.length === 0);
  const openingNode = roots[0];

  const isAvailable = (candidate: number, occupied: readonly number[]): boolean => (
    occupied.every((x) => Math.abs(x - candidate) >= RESEARCH_COLUMN_PITCH)
  );
  const placeNear = (
    ideal: number,
    occupied: readonly number[],
    interval?: { readonly min: number; readonly max: number },
  ): number => {
    const minimum = interval === undefined ? ideal - RESEARCH_LANE_PITCH * 4 : interval.min;
    const maximum = interval === undefined ? ideal + RESEARCH_LANE_PITCH * 4 : interval.max;
    const firstGridIndex = Math.ceil(minimum / RESEARCH_COLUMN_PITCH);
    const lastGridIndex = Math.floor(maximum / RESEARCH_COLUMN_PITCH);
    const candidates = Array.from(
      { length: Math.max(0, lastGridIndex - firstGridIndex + 1) },
      (_, index) => (firstGridIndex + index) * RESEARCH_COLUMN_PITCH,
    ).sort((left, right) => Math.abs(left - ideal) - Math.abs(right - ideal) || left - right);
    const candidate = candidates.find((x) => isAvailable(x, occupied));
    if (candidate !== undefined) return candidate;

    for (let distance = 0; ; distance += RESEARCH_COLUMN_PITCH) {
      const fallbackCandidates = distance === 0 ? [ideal] : [ideal - distance, ideal + distance];
      const fallback = fallbackCandidates.find((x) => isAvailable(x, occupied));
      if (fallback !== undefined) return fallback;
    }
  };
  const placeCenteredGroup = (
    items: readonly ResearchOverlayNode[],
    occupied: number[],
  ): void => {
    items.forEach((item, index) => {
      const ideal = (index - (items.length - 1) / 2) * RESEARCH_COLUMN_PITCH;
      const x = placeNear(ideal, occupied);
      rawXById.set(item.id, x);
      occupied.push(x);
    });
  };
  const placeOutwardFromLane = (
    lane: ResearchLaneBranch,
    occupied: readonly number[],
    startingIndex: number,
  ): number => {
    for (let index = startingIndex; ; index += 1) {
      const distance = (Math.floor(index / (lane === 'trust' ? 2 : 1)) + 1) * RESEARCH_COLUMN_PITCH;
      const direction = lane === 'efficiency'
        ? -1
        : lane === 'scale'
          ? 1
          : index % 2 === 0 ? -1 : 1;
      const candidate = RESEARCH_LANE_X[lane] + direction * distance;
      if (isAvailable(candidate, occupied)) return candidate;
    }
  };

  for (let depth = 0; depth <= maxDepth; depth += 1) {
    const row = stableNodes.filter((item) => (
      requireResearchLayoutValue(depths, item.id, 'depth') === depth
    ));
    const occupied: number[] = [];

    const laneNodesByBranch = new Map<ResearchLaneBranch, readonly ResearchOverlayNode[]>();
    for (const lane of RESEARCH_LANES) {
      const laneNodes = row
        .filter((item) => item.branch === lane)
        .sort((left, right) => (
          Number(requiredResearchIds.has(right.id)) - Number(requiredResearchIds.has(left.id))
          || Number(right.unlocksMainBlock) - Number(left.unlocksMainBlock)
          || left.id.localeCompare(right.id)
        ));
      laneNodesByBranch.set(lane, laneNodes);
      const requiredAnchor = laneNodes.find((item) => requiredResearchIds.has(item.id));
      if (requiredAnchor === undefined) continue;
      rawXById.set(requiredAnchor.id, RESEARCH_LANE_X[lane]);
      occupied.push(RESEARCH_LANE_X[lane]);
    }

    const commonNodes = row.filter((item) => (
      requireResearchBranchPresentation(item.branch).layoutRole === 'trunk'
    ));
    placeCenteredGroup(commonNodes, occupied);

    for (const lane of RESEARCH_LANES) {
      const laneNodes = laneNodesByBranch.get(lane) ?? [];
      let outwardIndex = 0;
      laneNodes.filter((item) => !rawXById.has(item.id)).forEach((item) => {
        const x = placeOutwardFromLane(lane, occupied, outwardIndex);
        rawXById.set(item.id, x);
        occupied.push(x);
        outwardIndex += 1;
      });
    }

    const remainingNodes = row.filter((item) => !rawXById.has(item.id));
    for (const item of remainingNodes) {
      const parentXs = [...item.prerequisiteIds]
        .sort()
        .map((id) => requireResearchLayoutValue(rawXById, id, 'horizontal position'));
      const openingX = openingNode === undefined
        ? 0
        : requireResearchLayoutValue(rawXById, openingNode.id, 'horizontal position');
      const ideal = isEndingResearchNode(item)
        ? openingX
        : parentXs.length === 0 ? 0 : parentXs.reduce((sum, x) => sum + x, 0) / parentXs.length;
      const interval = requireResearchBranchPresentation(item.branch).layoutRole === 'cross'
        && parentXs.length > 1
        ? { min: Math.min(...parentXs), max: Math.max(...parentXs) }
        : undefined;
      const x = placeNear(ideal, occupied, interval);
      rawXById.set(item.id, x);
      occupied.push(x);
    }
  }

  const minimumRawX = Math.min(-RESEARCH_LANE_PITCH, ...rawXById.values());
  const maximumRawX = Math.max(RESEARCH_LANE_PITCH, ...rawXById.values());
  const naturalTreeWidth = maximumRawX - minimumRawX + RESEARCH_NODE_WIDTH;
  const contentWidth = Math.max(bounds.width, RESEARCH_HORIZONTAL_PADDING * 2 + naturalTreeWidth);
  const contentHeight = Math.max(
    bounds.height,
    RESEARCH_VERTICAL_PADDING * 2 + RESEARCH_NODE_HEIGHT + maxDepth * RESEARCH_ROW_GAP,
  );
  const treeLeft = (contentWidth - (maximumRawX - minimumRawX)) / 2 - minimumRawX;
  const positioned: ResearchNodeLayout[] = nodes.map((item) => ({
    ...item,
    pathKind: requiredResearchIds.has(item.id) ? 'required' : 'side',
    label: isResearchNodeConcealedWithIndex(item, nodesById) ? CONCEALED_RESEARCH_LABEL : item.label,
    x: treeLeft + requireResearchLayoutValue(rawXById, item.id, 'horizontal position'),
    y: RESEARCH_VERTICAL_PADDING + RESEARCH_NODE_HEIGHT / 2
      + requireResearchLayoutValue(depths, item.id, 'depth') * RESEARCH_ROW_GAP,
    width: RESEARCH_NODE_WIDTH,
    height: RESEARCH_NODE_HEIGHT,
  }));
  const byId = new Map(positioned.map((item) => [item.id, item]));
  const connections: ResearchConnectionLayout[] = [];
  for (const item of positioned) {
    for (const prerequisiteId of item.prerequisiteIds) {
      const prerequisite = byId.get(prerequisiteId);
      if (prerequisite === undefined) {
        throw new Error(`Missing research prerequisite layout '${prerequisiteId}' referenced by '${item.id}'.`);
      }
      connections.push({
        pathKind: requiredResearchIds.has(prerequisite.id) && requiredResearchIds.has(item.id) ? 'required' : 'side',
        fromId: prerequisite.id,
        toId: item.id,
        fromX: prerequisite.x,
        fromY: prerequisite.y + prerequisite.height / 2,
        toX: item.x,
        toY: item.y - item.height / 2,
      });
    }
  }
  const laneGuides = RESEARCH_LANES.flatMap((branch): readonly ResearchLaneGuideLayout[] => {
    const laneNodes = positioned.filter((item) => item.branch === branch);
    if (laneNodes.length === 0) return [];
    const topY = Math.max(
      RESEARCH_VERTICAL_PADDING,
      Math.min(...laneNodes.map((item) => item.y - item.height / 2)) - 28,
    );
    return [{
      branch,
      x: treeLeft + RESEARCH_LANE_X[branch],
      topY,
      bottomY: Math.max(...laneNodes.map((item) => item.y + item.height / 2)),
    }];
  });
  return { nodes: positioned, laneGuides, connections, contentWidth, contentHeight } as const;
}

interface ResearchCanvasSize {
  readonly width: number;
  readonly height: number;
}

export interface ResearchCanvasPan {
  readonly x: number;
  readonly y: number;
}

export function getResearchCanvasFitZoom(
  layout: ResearchCanvasSize,
  viewport: ResearchCanvasSize,
): number {
  const dimensions = [layout.width, layout.height, viewport.width, viewport.height];
  if (dimensions.some((dimension) => !Number.isFinite(dimension) || dimension <= 0)) {
    throw new Error('Research canvas layout and viewport dimensions must be positive finite numbers.');
  }
  const fitZoom = Math.min(
    RESEARCH_CANVAS_ZOOM.default,
    viewport.width / layout.width,
    viewport.height / layout.height,
  );
  const precisionMultiplier = 10 ** RESEARCH_CANVAS_ZOOM.fitPrecision;
  const stableFitZoom = Math.floor(fitZoom * precisionMultiplier) / precisionMultiplier;
  return stableFitZoom > 0 ? stableFitZoom : fitZoom;
}

export function getResearchCanvasPanLimits(content: ResearchCanvasSize, viewport: ResearchCanvasSize): ResearchCanvasPan {
  return {
    x: Math.max(0, content.width - viewport.width),
    y: Math.max(0, content.height - viewport.height),
  };
}

export function getCenteredResearchCanvasPan(content: ResearchCanvasSize, viewport: ResearchCanvasSize): ResearchCanvasPan {
  const limits = getResearchCanvasPanLimits(content, viewport);
  return { x: limits.x / 2, y: 0 };
}

export function resolveResearchCanvasViewPan(
  previousPan: ResearchCanvasPan | null,
  initialFocus: Pick<ResearchNodeLayout, 'x' | 'y'> | undefined,
  zoom: number,
  layout: ResearchCanvasSize,
  viewport: ResearchCanvasSize,
): ResearchCanvasPan {
  const content = {
    width: layout.width * zoom,
    height: layout.height * zoom,
  };
  if (previousPan !== null) {
    return moveResearchCanvasPan(previousPan, { x: 0, y: 0 }, content, viewport);
  }
  if (initialFocus === undefined) return getCenteredResearchCanvasPan(content, viewport);
  return moveResearchCanvasPan({
    x: initialFocus.x * zoom - viewport.width / 2,
    y: initialFocus.y * zoom - viewport.height / 2,
  }, { x: 0, y: 0 }, content, viewport);
}

export function moveResearchCanvasPan(
  current: ResearchCanvasPan,
  pointerDelta: ResearchCanvasPan,
  content: ResearchCanvasSize,
  viewport: ResearchCanvasSize,
): ResearchCanvasPan {
  const limits = getResearchCanvasPanLimits(content, viewport);
  return {
    x: Math.min(limits.x, Math.max(0, current.x - pointerDelta.x)),
    y: Math.min(limits.y, Math.max(0, current.y - pointerDelta.y)),
  };
}

export function getResearchCanvasZoomAfterWheel(
  currentZoom: number,
  wheelDeltaY: number,
  minimumZoom: number = RESEARCH_CANVAS_ZOOM.min,
): number {
  if (wheelDeltaY === 0) return currentZoom;
  const direction = wheelDeltaY < 0 ? 1 : -1;
  const zoom = Math.min(
    RESEARCH_CANVAS_ZOOM.max,
    Math.max(minimumZoom, currentZoom + direction * RESEARCH_CANVAS_ZOOM.step),
  );
  if (zoom === minimumZoom) return minimumZoom;
  return Number(zoom.toFixed(2));
}

export function zoomResearchCanvasAtPoint(
  currentPan: ResearchCanvasPan,
  currentZoom: number,
  nextZoom: number,
  pointer: ResearchCanvasPan,
  content: ResearchCanvasSize,
  viewport: ResearchCanvasSize,
): ResearchCanvasPan {
  const candidate = {
    x: ((currentPan.x + pointer.x) / currentZoom) * nextZoom - pointer.x,
    y: ((currentPan.y + pointer.y) / currentZoom) * nextZoom - pointer.y,
  };
  return moveResearchCanvasPan(candidate, { x: 0, y: 0 }, {
    width: content.width * nextZoom,
    height: content.height * nextZoom,
  }, viewport);
}

export function createResearchInspectorPresentation(
  node: ResearchOverlayNode,
  tree: readonly ResearchOverlayNode[],
  input: { readonly cash: number; readonly availableResearchPower: number; readonly researchInProgress: boolean },
) {
  const nodesById = createValidatedResearchNodeIndex(tree);
  assertResearchNodePrerequisites(node, nodesById);
  const phase = requireResearchPhasePresentation(node.phase);
  const branch = requireResearchBranchPresentation(node.branch);
  const concealed = isResearchNodeConcealed(node, tree);
  const showRewardSection = node.hideRewardsInUi !== true;
  const canStart = !concealed && node.status === 'available' && !input.researchInProgress && input.cash >= node.cost;
  const disabledReason = canStart
    ? null
    : concealed || node.status === 'locked'
      ? 'research-prerequisites-not-met'
      : node.status === 'completed'
        ? 'research-completed'
        : node.status === 'active'
          ? 'research-active'
          : input.researchInProgress
            ? 'research-in-progress'
            : input.cash < node.cost
              ? 'insufficient-cash'
              : 'research-unavailable';
  const actionLabel = concealed
    ? '선행 연구 필요'
    : node.status === 'completed'
    ? '연구 완료'
    : node.status === 'active'
      ? '연구 진행 중'
      : node.status === 'locked'
        ? '선행 연구 필요'
        : input.researchInProgress
          ? '다른 연구 진행 중'
          : input.cash < node.cost ? '자금 부족' : '연구 시작';
  const statusLabel = node.status === 'completed'
    ? '완료'
    : node.status === 'active'
      ? '진행 중'
      : node.status === 'available' ? '연구 가능' : '잠김';
  const pathLabel = getRequiredResearchIds(tree).has(node.id) ? '필수 연구' : '사이드 연구';
  const estimatedGameHours = input.availableResearchPower > 0
    ? Math.ceil(node.requiredResearchPoints / input.availableResearchPower)
    : null;
  return {
    title: concealed ? CONCEALED_RESEARCH_LABEL : node.label,
    statusLabel: `${statusLabel} · ${pathLabel}`,
    phaseLabel: concealed ? CONCEALED_RESEARCH_LABEL : phase.label,
    branchLabel: concealed ? CONCEALED_RESEARCH_LABEL : branch.label,
    description: concealed ? CONCEALED_RESEARCH_LABEL : createResearchDescription(node),
    costLabel: concealed ? CONCEALED_RESEARCH_LABEL : `${node.cost.toLocaleString()} C`,
    requirementLabel: concealed ? CONCEALED_RESEARCH_LABEL : `${node.requiredResearchPoints.toLocaleString()} RP`,
    estimatedTimeLabel: concealed
      ? CONCEALED_RESEARCH_LABEL
      : estimatedGameHours === null ? '예상 시간 —' : `예상 ${estimatedGameHours.toLocaleString()}시간`,
    prerequisites: node.prerequisiteIds.map((id) => {
      const prerequisite = requireResearchPrerequisite(nodesById, id, node.id);
      return { id, label: prerequisite.label, completed: prerequisite.status === 'completed' };
    }),
    rewards: !showRewardSection ? [] : concealed ? [CONCEALED_RESEARCH_LABEL] : node.rewardLabels,
    rewardPresentations: !showRewardSection
      ? []
      : concealed
      ? [{ title: CONCEALED_RESEARCH_LABEL, statChanges: [] }]
      : node.rewardPresentations,
    showRewardSection,
    canStart,
    actionLabel,
    disabledReason,
  } as const;
}

function createValidatedResearchNodeIndex(
  nodes: readonly ResearchOverlayNode[],
): ReadonlyMap<string, ResearchOverlayNode> {
  const nodesById = new Map<string, ResearchOverlayNode>();
  for (const node of nodes) {
    if (nodesById.has(node.id)) throw new Error(`Duplicate research display id '${node.id}'.`);
    if (!Array.isArray(node.rewardPresentations)) {
      throw new Error(`Missing reward presentations for research '${node.id}'.`);
    }
    requireResearchPhasePresentation(node.phase);
    requireResearchBranchPresentation(node.branch);
    nodesById.set(node.id, node);
  }
  for (const node of nodes) assertResearchNodePrerequisites(node, nodesById);
  return nodesById;
}

function assertResearchNodePrerequisites(
  node: Pick<ResearchOverlayNode, 'id' | 'prerequisiteIds'>,
  nodesById: ReadonlyMap<string, ResearchOverlayNode>,
): void {
  for (const prerequisiteId of node.prerequisiteIds) {
    requireResearchPrerequisite(nodesById, prerequisiteId, node.id);
  }
}

function requireResearchPrerequisite(
  nodesById: ReadonlyMap<string, ResearchOverlayNode>,
  prerequisiteId: string,
  researchId: string,
): ResearchOverlayNode {
  const prerequisite = nodesById.get(prerequisiteId);
  if (prerequisite === undefined) {
    throw new Error(`Missing research prerequisite '${prerequisiteId}' referenced by '${researchId}'.`);
  }
  return prerequisite;
}

function requireResearchPhasePresentation(phase: string | undefined) {
  if (phase === undefined) throw new Error('Missing research phase.');
  if (!Object.prototype.hasOwnProperty.call(RESEARCH_PRESENTATION_TAXONOMY.phases, phase)) {
    throw new Error(`Unknown research phase '${phase}'.`);
  }
  return RESEARCH_PRESENTATION_TAXONOMY.phases[phase as ResearchPhaseId];
}

function requireResearchBranchPresentation(branch: string | undefined) {
  if (branch === undefined) throw new Error('Missing research branch.');
  if (!Object.prototype.hasOwnProperty.call(RESEARCH_PRESENTATION_TAXONOMY.branches, branch)) {
    throw new Error(`Unknown research branch '${branch}'.`);
  }
  return RESEARCH_PRESENTATION_TAXONOMY.branches[branch as ResearchBranchId];
}

function requireResearchLayoutValue(
  values: ReadonlyMap<string, number>,
  researchId: string,
  valueLabel: string,
): number {
  const value = values.get(researchId);
  if (value === undefined) throw new Error(`Missing research ${valueLabel} for '${researchId}'.`);
  return value;
}
