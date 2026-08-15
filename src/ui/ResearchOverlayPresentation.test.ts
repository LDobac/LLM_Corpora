import { describe, expect, it } from 'vitest';
import {
  createResearchDescription,
  createResearchInspectorPresentation,
  createResearchTreeLayout,
  type ResearchOverlayNode,
} from './ResearchOverlayPresentation';

const node = (input: Partial<ResearchOverlayNode> & Pick<ResearchOverlayNode, 'id' | 'label'>): ResearchOverlayNode => ({
  status: 'locked',
  costContentId: `research/${input.id}`,
  cost: 100,
  requiredResearchPoints: 20,
  prerequisiteIds: [],
  rewards: [],
  rewardLabels: [],
  phase: 'foundation',
  branch: 'common',
  ...input,
});

describe('research overlay presentation', () => {
  it('builds durable player-facing research copy from content, phase, and branch data', () => {
    expect(createResearchDescription(node({ id: 'foundation-common', label: '연구 프로토콜', phase: 'foundation', branch: 'common' }))).toBe(
      "‘연구 프로토콜’ 연구는 핵심 인프라와 모델 기반을 다져 이후 성장 경로를 엽니다. 회사 전체가 공유하는 기반 역량을 강화합니다.",
    );
    expect(createResearchDescription(node({ id: 'maturity-trust', label: '검증 자동화', phase: 'maturity', branch: 'trust' }))).toBe(
      "‘검증 자동화’ 연구는 축적한 기술을 정교하게 결합해 고도화된 성능을 만듭니다. 정확성과 신뢰도를 높여 지속 가능한 서비스를 만듭니다.",
    );
    expect(createResearchDescription(node({ id: 'custom', label: '새 연구', phase: 'custom-phase', branch: 'custom-branch' }))).not.toContain('교체');
  });

  it('lays out every phase in columns, keeps nodes in bounds, and preserves prerequisite connections', () => {
    const nodes = [
      node({ id: 'start', label: '시작', phase: 'introduction', status: 'completed' }),
      node({ id: 'a', label: 'A', prerequisiteIds: ['start'] }),
      node({ id: 'b', label: 'B', prerequisiteIds: ['start'], branch: 'efficiency' }),
      node({ id: 'c', label: 'C', phase: 'growth', prerequisiteIds: ['a', 'b'] }),
      node({ id: 'end', label: '특이점', phase: 'singularity', branch: 'singularity', prerequisiteIds: ['c'] }),
    ];
    const layout = createResearchTreeLayout(nodes, { width: 760, height: 420 });

    expect(layout.nodes).toHaveLength(nodes.length);
    expect(layout.phaseColumns.map((phase) => phase.id)).toEqual(['introduction', 'foundation', 'growth', 'singularity']);
    expect(layout.connections.map((connection) => [connection.fromId, connection.toId])).toEqual([
      ['start', 'a'], ['start', 'b'], ['a', 'c'], ['b', 'c'], ['c', 'end'],
    ]);
    expect(layout.nodes.every((item) => item.x - item.width / 2 >= 0 && item.x + item.width / 2 <= 760)).toBe(true);
    expect(layout.nodes.every((item) => item.y - item.height / 2 >= 0 && item.y + item.height / 2 <= 420)).toBe(true);
    const foundation = layout.nodes.filter((item) => item.phase === 'foundation');
    expect(Math.abs(foundation[0]!.y - foundation[1]!.y)).toBeGreaterThanOrEqual(foundation[0]!.height);
  });

  it('shows locked-node costs, prerequisites, rewards, and a specific disabled reason', () => {
    const prerequisite = node({ id: 'start', label: '기초 연구', status: 'completed' });
    const selected = node({
      id: 'advanced',
      label: '고급 연구',
      status: 'locked',
      cost: 600,
      requiredResearchPoints: 30,
      prerequisiteIds: ['start', 'missing'],
      rewards: [{ type: 'increase-server-capacity', mode: 'percent', amount: 10 }],
      rewardLabels: ['서버 용량 +10%'],
    });

    expect(createResearchInspectorPresentation(selected, [prerequisite, selected], {
      cash: 1_000,
      availableResearchPower: 3,
      researchInProgress: false,
    })).toMatchObject({
      statusLabel: '잠김',
      costLabel: '600 C',
      requirementLabel: '30 RP',
      estimatedTimeLabel: '예상 10시간',
      canStart: false,
      actionLabel: '선행 연구 필요',
      prerequisites: [
        { id: 'start', label: '기초 연구', completed: true },
        { id: 'missing', label: 'missing', completed: false },
      ],
      rewards: ['서버 용량 +10%'],
      description: "‘고급 연구’ 연구는 핵심 인프라와 모델 기반을 다져 이후 성장 경로를 엽니다. 회사 전체가 공유하는 기반 역량을 강화합니다.",
    });
  });

  it('starts only an available, affordable node while no other research is running', () => {
    const available = node({ id: 'available', label: '연구 가능', status: 'available', cost: 500 });
    const inspect = (cash: number, researchInProgress: boolean) => createResearchInspectorPresentation(available, [available], {
      cash, availableResearchPower: 2, researchInProgress,
    });

    expect(inspect(500, false)).toMatchObject({ canStart: true, actionLabel: '연구 시작' });
    expect(inspect(499, false)).toMatchObject({ canStart: false, actionLabel: '자금 부족' });
    expect(inspect(500, true)).toMatchObject({ canStart: false, actionLabel: '다른 연구 진행 중' });
  });
});
