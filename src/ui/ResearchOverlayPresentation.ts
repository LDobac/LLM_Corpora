import type { ResearchTreeDisplayItemWithRewards } from '../game/runtime/ResearchRewardPresentation';
import { SINGULARITY_RESEARCH_ID } from '../game/domain/GameCompletion';

export type ResearchOverlayNode = ResearchTreeDisplayItemWithRewards;

export const RESEARCH_WORKSPACE_HEADER = {
  title: '연구',
} as const;

const PHASE_LABELS: Readonly<Record<string, string>> = {
  introduction: '도입',
  foundation: '기반',
  growth: '성장',
  survival: '확장',
  maturity: '성숙',
  singularity: '특이점',
};

const BRANCH_LABELS: Readonly<Record<string, string>> = {
  common: '공통',
  efficiency: '효율',
  trust: '신뢰',
  scale: '확장',
  cross: '융합',
  convergence: '수렴',
  singularity: '특이점',
};

const PHASE_DESCRIPTIONS: Readonly<Record<string, string>> = {
  introduction: '회사 운영과 첫 연구 파이프라인을 세우는 단계입니다.',
  foundation: '핵심 인프라와 모델 기반을 다져 이후 성장 경로를 엽니다.',
  growth: '연구 생산성과 서비스 경쟁력을 함께 끌어올리는 단계입니다.',
  survival: '증가한 수요를 견디도록 운영 규모와 안정성을 확장합니다.',
  maturity: '축적한 기술을 정교하게 결합해 고도화된 성능을 만듭니다.',
  singularity: '모든 연구 흐름을 통합해 최종 지능 도약을 완성합니다.',
};

const BRANCH_DESCRIPTIONS: Readonly<Record<string, string>> = {
  common: '회사 전체가 공유하는 기반 역량을 강화합니다.',
  efficiency: '같은 자원으로 더 높은 처리량과 연구 효율을 확보합니다.',
  trust: '정확성과 신뢰도를 높여 지속 가능한 서비스를 만듭니다.',
  scale: '시설과 연산 자원을 확장해 더 큰 수요에 대응합니다.',
  cross: '서로 다른 연구 성과를 연결해 새로운 시너지를 만듭니다.',
  convergence: '분기별 전문성을 하나의 고성능 체계로 수렴시킵니다.',
  singularity: '완성된 연구망을 특이점 단계의 단일 목표로 집중합니다.',
};

export interface ResearchNodeLayout extends ResearchOverlayNode {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface ResearchConnectionLayout {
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

type ResearchLaneBranch = 'efficiency' | 'trust' | 'scale';

const RESEARCH_LANE_X: Readonly<Record<ResearchLaneBranch, number>> = {
  efficiency: -RESEARCH_LANE_PITCH,
  trust: 0,
  scale: RESEARCH_LANE_PITCH,
};

const RESEARCH_LANES: readonly ResearchLaneBranch[] = ['efficiency', 'trust', 'scale'];

export const RESEARCH_CANVAS_ZOOM = Object.freeze({
  default: 0.6,
  min: 0.6,
  max: 1.4,
  step: 0.1,
});

export function isResearchNodeConcealed(
  node: ResearchOverlayNode,
  tree: readonly ResearchOverlayNode[],
): boolean {
  if (node.id !== SINGULARITY_RESEARCH_ID) return false;
  return node.prerequisiteIds.some((prerequisiteId) => tree.find((item) => item.id === prerequisiteId)?.status !== 'completed');
}

export interface ResearchNodeVisualEmphasis {
  readonly mainGateway: boolean;
  readonly subdued: boolean;
  readonly bodyAlpha: number;
  readonly borderAlpha: number;
  readonly contentAlpha: number;
}

export function createResearchNodeVisualEmphasis(
  node: Pick<ResearchOverlayNode, 'branch' | 'unlocksMainBlock'>,
): ResearchNodeVisualEmphasis {
  const subdued = node.branch === 'cross';
  return {
    mainGateway: node.unlocksMainBlock,
    subdued,
    bodyAlpha: subdued ? 0.82 : 0.96,
    borderAlpha: subdued ? 0.68 : 1,
    contentAlpha: subdued ? 0.78 : 1,
  };
}

export function createResearchDescription(
  node: Pick<ResearchOverlayNode, 'label' | 'description' | 'phase' | 'branch'>,
): string {
  if (node.description !== undefined) return node.description;
  const phaseLabel = PHASE_LABELS[node.phase ?? ''] ?? node.phase ?? '다음';
  const branchLabel = BRANCH_LABELS[node.branch ?? ''] ?? node.branch ?? '공통';
  const phaseDescription = PHASE_DESCRIPTIONS[node.phase ?? '']
    ?? `${phaseLabel} 단계에서 회사의 다음 기술 기반을 구축합니다.`;
  const branchDescription = BRANCH_DESCRIPTIONS[node.branch ?? '']
    ?? `${branchLabel} 역량을 중심으로 새로운 운영 선택지를 확장합니다.`;
  return `‘${node.label}’ 연구는 ${phaseDescription} ${branchDescription}`;
}

export function createResearchTreeLayout(
  nodes: readonly ResearchOverlayNode[],
  bounds: { readonly width: number; readonly height: number },
) {
  const stableNodes = [...nodes].sort((left, right) => left.id.localeCompare(right.id));
  const nodesById = new Map(stableNodes.map((item) => [item.id, item]));
  const depths = new Map<string, number>();
  const visiting = new Set<string>();
  const getDepth = (item: ResearchOverlayNode): number => {
    const cached = depths.get(item.id);
    if (cached !== undefined) return cached;
    if (visiting.has(item.id)) return 0;
    visiting.add(item.id);
    const prerequisiteDepths = item.prerequisiteIds
      .map((id) => nodesById.get(id))
      .filter((prerequisite): prerequisite is ResearchOverlayNode => prerequisite !== undefined)
      .map(getDepth);
    visiting.delete(item.id);
    const depth = prerequisiteDepths.length === 0 ? 0 : Math.max(...prerequisiteDepths) + 1;
    depths.set(item.id, depth);
    return depth;
  };
  for (const item of stableNodes) getDepth(item);

  const maxDepth = Math.max(0, ...depths.values());
  const rawXById = new Map<string, number>();
  const roots = stableNodes.filter((item) => item.prerequisiteIds.every((id) => !nodesById.has(id)));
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

    for (let distance = 0; distance <= RESEARCH_LANE_PITCH * 8; distance += RESEARCH_COLUMN_PITCH) {
      const fallbackCandidates = distance === 0 ? [ideal] : [ideal - distance, ideal + distance];
      const fallback = fallbackCandidates.find((x) => isAvailable(x, occupied));
      if (fallback !== undefined) return fallback;
    }
    return ideal;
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
  const sideOffset = (index: number, lane: ResearchLaneBranch): number => {
    if (index === 0) return 0;
    const distance = Math.ceil(index / 2) * RESEARCH_COLUMN_PITCH;
    const inwardDirection = lane === 'efficiency' ? 1 : -1;
    return (index % 2 === 1 ? inwardDirection : -inwardDirection) * distance;
  };

  for (let depth = 0; depth <= maxDepth; depth += 1) {
    const row = stableNodes.filter((item) => depths.get(item.id) === depth);
    const occupied: number[] = [];

    for (const lane of RESEARCH_LANES) {
      const laneNodes = row
        .filter((item) => item.branch === lane)
        .sort((left, right) => Number(right.unlocksMainBlock) - Number(left.unlocksMainBlock) || left.id.localeCompare(right.id));
      laneNodes.forEach((item, index) => {
        const ideal = RESEARCH_LANE_X[lane] + sideOffset(index, lane);
        const x = placeNear(ideal, occupied);
        rawXById.set(item.id, x);
        occupied.push(x);
      });
    }

    const commonNodes = row.filter((item) => (
      item.branch === 'common'
      || (item.branch === undefined && (item.phase === 'introduction' || item.phase === 'foundation'))
    ));
    placeCenteredGroup(commonNodes, occupied);

    const remainingNodes = row.filter((item) => !rawXById.has(item.id));
    for (const item of remainingNodes) {
      const parentXs = [...item.prerequisiteIds]
        .sort()
        .map((id) => rawXById.get(id))
        .filter((x): x is number => x !== undefined);
      const openingX = openingNode === undefined ? 0 : (rawXById.get(openingNode.id) ?? 0);
      const ideal = item.phase === 'singularity' || item.branch === 'singularity'
        ? openingX
        : parentXs.length === 0 ? 0 : parentXs.reduce((sum, x) => sum + x, 0) / parentXs.length;
      const interval = item.branch === 'cross' && parentXs.length > 1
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
    label: isResearchNodeConcealed(item, nodes) ? CONCEALED_RESEARCH_LABEL : item.label,
    x: treeLeft + (rawXById.get(item.id) ?? 0),
    y: RESEARCH_VERTICAL_PADDING + RESEARCH_NODE_HEIGHT / 2 + (depths.get(item.id) ?? 0) * RESEARCH_ROW_GAP,
    width: RESEARCH_NODE_WIDTH,
    height: RESEARCH_NODE_HEIGHT,
  }));
  const byId = new Map(positioned.map((item) => [item.id, item]));
  const connections: ResearchConnectionLayout[] = [];
  for (const item of positioned) {
    for (const prerequisiteId of item.prerequisiteIds) {
      const prerequisite = byId.get(prerequisiteId);
      if (prerequisite === undefined) continue;
      connections.push({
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

export function getResearchCanvasZoomAfterWheel(currentZoom: number, wheelDeltaY: number): number {
  if (wheelDeltaY === 0) return currentZoom;
  const direction = wheelDeltaY < 0 ? 1 : -1;
  const zoom = Math.min(RESEARCH_CANVAS_ZOOM.max, Math.max(RESEARCH_CANVAS_ZOOM.min, currentZoom + direction * RESEARCH_CANVAS_ZOOM.step));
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
  const concealed = isResearchNodeConcealed(node, tree);
  const showRewardSection = node.hideRewardsInUi !== true;
  const canStart = !concealed && node.status === 'available' && !input.researchInProgress && input.cash >= node.cost;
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
  const estimatedGameHours = input.availableResearchPower > 0
    ? Math.ceil(node.requiredResearchPoints / input.availableResearchPower)
    : null;
  const phaseLabel = PHASE_LABELS[node.phase ?? ''] ?? node.phase ?? '기타';
  const branchLabel = BRANCH_LABELS[node.branch ?? ''] ?? node.branch ?? '공통';
  return {
    title: concealed ? CONCEALED_RESEARCH_LABEL : node.label,
    statusLabel,
    phaseLabel: concealed ? CONCEALED_RESEARCH_LABEL : phaseLabel,
    branchLabel: concealed ? CONCEALED_RESEARCH_LABEL : branchLabel,
    description: concealed ? CONCEALED_RESEARCH_LABEL : createResearchDescription(node),
    costLabel: concealed ? CONCEALED_RESEARCH_LABEL : `${node.cost.toLocaleString()} C`,
    requirementLabel: concealed ? CONCEALED_RESEARCH_LABEL : `${node.requiredResearchPoints.toLocaleString()} RP`,
    estimatedTimeLabel: concealed
      ? CONCEALED_RESEARCH_LABEL
      : estimatedGameHours === null ? '예상 시간 —' : `예상 ${estimatedGameHours.toLocaleString()}시간`,
    prerequisites: node.prerequisiteIds.map((id) => {
      const prerequisite = tree.find((item) => item.id === id);
      return { id, label: prerequisite?.label ?? id, completed: prerequisite?.status === 'completed' };
    }),
    rewards: !showRewardSection ? [] : concealed ? [CONCEALED_RESEARCH_LABEL] : node.rewardLabels,
    rewardPresentations: !showRewardSection
      ? []
      : concealed
      ? [{ title: CONCEALED_RESEARCH_LABEL, statChanges: [] }]
      : node.rewardPresentations ?? node.rewardLabels.map((title) => ({ title, statChanges: [] })),
    showRewardSection,
    canStart,
    actionLabel,
  } as const;
}
