import type { ResearchTreeDisplayItemWithRewards } from '../game/runtime/ResearchRewardPresentation';

export type ResearchOverlayNode = ResearchTreeDisplayItemWithRewards;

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

export function createResearchTreeLayout(
  nodes: readonly ResearchOverlayNode[],
  bounds: { readonly width: number; readonly height: number },
) {
  const phaseIds = [...new Set(nodes.map((item) => item.phase ?? 'other'))];
  const columnWidth = bounds.width / Math.max(1, phaseIds.length);
  const nodeWidth = Math.min(112, Math.max(76, columnWidth - 14));
  const nodeHeight = 36;
  const top = 54;
  const bottom = bounds.height - nodeHeight / 2 - 10;
  const positioned: ResearchNodeLayout[] = [];
  const phaseColumns = phaseIds.map((phaseId, phaseIndex) => {
    const phaseNodes = nodes.filter((item) => (item.phase ?? 'other') === phaseId);
    const x = columnWidth * (phaseIndex + 0.5);
    const usableHeight = Math.max(0, bottom - top);
    phaseNodes.forEach((item, itemIndex) => {
      const y = phaseNodes.length === 1
        ? top + usableHeight / 2
        : top + (usableHeight * itemIndex) / (phaseNodes.length - 1);
      positioned.push({ ...item, x, y, width: nodeWidth, height: nodeHeight });
    });
    return { id: phaseId, label: PHASE_LABELS[phaseId] ?? phaseId, x };
  });
  const byId = new Map(positioned.map((item) => [item.id, item]));
  const connections: ResearchConnectionLayout[] = [];
  for (const item of positioned) {
    for (const prerequisiteId of item.prerequisiteIds) {
      const prerequisite = byId.get(prerequisiteId);
      if (prerequisite === undefined) continue;
      connections.push({
        fromId: prerequisite.id,
        toId: item.id,
        fromX: prerequisite.x + prerequisite.width / 2,
        fromY: prerequisite.y,
        toX: item.x - item.width / 2,
        toY: item.y,
      });
    }
  }
  return { nodes: positioned, phaseColumns, connections } as const;
}

export function createResearchInspectorPresentation(
  node: ResearchOverlayNode,
  tree: readonly ResearchOverlayNode[],
  input: { readonly cash: number; readonly availableResearchPower: number; readonly researchInProgress: boolean },
) {
  const canStart = node.status === 'available' && !input.researchInProgress && input.cash >= node.cost;
  const actionLabel = node.status === 'completed'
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
    title: node.label,
    statusLabel,
    phaseLabel,
    branchLabel,
    description: `${phaseLabel} · ${branchLabel} 계열 연구입니다. 세부 설명 문구는 콘텐츠 확정 후 교체됩니다.`,
    costLabel: `${node.cost.toLocaleString()} C`,
    requirementLabel: `${node.requiredResearchPoints.toLocaleString()} RP`,
    estimatedTimeLabel: estimatedGameHours === null ? '예상 시간 —' : `예상 ${estimatedGameHours.toLocaleString()}시간`,
    prerequisites: node.prerequisiteIds.map((id) => {
      const prerequisite = tree.find((item) => item.id === id);
      return { id, label: prerequisite?.label ?? id, completed: prerequisite?.status === 'completed' };
    }),
    rewards: node.rewardLabels,
    canStart,
    actionLabel,
  } as const;
}
