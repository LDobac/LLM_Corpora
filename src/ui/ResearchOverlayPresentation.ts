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

export function createResearchDescription(
  node: Pick<ResearchOverlayNode, 'label' | 'phase' | 'branch'>,
): string {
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
    description: createResearchDescription(node),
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
