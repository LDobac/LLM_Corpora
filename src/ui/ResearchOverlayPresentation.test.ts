import { describe, expect, it } from 'vitest';
import {
  INITIAL_MODEL_BLOCK_CATALOG,
  INITIAL_RESEARCH_CATALOG,
  INITIAL_TUTORIAL_DEFINITION,
} from '../game/content/InitialGameContent';
import { createResearchState, getResearchTreeDisplay } from '../game/domain/Research';
import { createResearchTreeRewardLabels } from '../game/runtime/ResearchRewardPresentation';
import {
  RESEARCH_CANVAS_ZOOM,
  RESEARCH_PRESENTATION_TAXONOMY,
  RESEARCH_WORKSPACE_HEADER,
  createResearchDescription,
  createResearchInspectorPresentation,
  createResearchNodeEffectBadges,
  createResearchNodeVisualEmphasis,
  createResearchTreeLayout,
  getRequiredResearchIds,
  getResearchConfirmationPanelHeight,
  getResearchCanvasZoomAfterWheel,
  getResearchCanvasFitZoom,
  getCenteredResearchCanvasPan,
  getResearchCanvasPanLimits,
  isEndingResearchNode,
  isResearchNodeConcealed,
  moveResearchCanvasPan,
  resolveResearchCanvasViewPan,
  zoomResearchCanvasAtPoint,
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
  rewardPresentations: [],
  unlocksMainBlock: false,
  phase: 'foundation',
  branch: 'common',
  ...input,
});

describe('research overlay presentation', () => {
  it('uses a Korean-only research workspace header without a subtitle', () => {
    expect(RESEARCH_WORKSPACE_HEADER).toEqual({ title: '연구' });
    expect('kicker' in RESEARCH_WORKSPACE_HEADER).toBe(false);
    expect('description' in RESEARCH_WORKSPACE_HEADER).toBe(false);
  });

  it('expands research confirmation panels instead of truncating reward rows', () => {
    expect(getResearchConfirmationPanelHeight(0)).toBe(380);
    expect(getResearchConfirmationPanelHeight(3)).toBe(380);
    expect(getResearchConfirmationPanelHeight(5)).toBe(470);
  });

  it('builds durable player-facing research copy from content, phase, and branch data', () => {
    expect(createResearchDescription(node({ id: 'foundation-common', label: '연구 프로토콜', phase: 'foundation', branch: 'common' }))).toBe(
      "‘연구 프로토콜’ 연구는 핵심 인프라와 모델 기반을 다져 이후 성장 경로를 엽니다. 회사 전체가 공유하는 기반 역량을 강화합니다.",
    );
    expect(createResearchDescription(node({ id: 'maturity-trust', label: '검증 자동화', phase: 'maturity', branch: 'trust' }))).toBe(
      "‘검증 자동화’ 연구는 축적한 기술을 정교하게 결합해 고도화된 성능을 만듭니다. 정확성과 신뢰도를 높여 지속 가능한 서비스를 만듭니다.",
    );
  });

  it('centralizes phase copy and branch lane ordering in a validated presentation taxonomy', () => {
    expect(RESEARCH_PRESENTATION_TAXONOMY.phases.foundation).toMatchObject({
      order: 1,
      label: '기반',
      description: '핵심 인프라와 모델 기반을 다져 이후 성장 경로를 엽니다.',
    });
    expect(Object.entries(RESEARCH_PRESENTATION_TAXONOMY.branches)
      .filter(([, presentation]) => presentation.layoutRole === 'lane')
      .sort((left, right) => left[1].order - right[1].order)
      .map(([branch]) => branch)).toEqual(['efficiency', 'trust', 'scale']);
  });

  it('rejects missing or unknown phase and branch taxonomy instead of generating fallback copy', () => {
    expect(() => createResearchDescription(node({
      id: 'custom-phase', label: '새 연구', phase: 'custom-phase', branch: 'common',
    }))).toThrow("Unknown research phase 'custom-phase'.");
    expect(() => createResearchDescription(node({
      id: 'custom-branch', label: '새 연구', phase: 'foundation', branch: 'custom-branch',
    }))).toThrow("Unknown research branch 'custom-branch'.");
  });

  it('identifies ending research from its semantic completion effect instead of its content id', () => {
    const completed = node({ id: 'completed-path', label: '완료 경로', status: 'completed' });
    const ending = node({
      id: 'final-frontier',
      label: '마지막 연구',
      phase: 'maturity',
      branch: 'convergence',
      prerequisiteIds: [completed.id],
      completionEffect: { type: 'start-game-ending', ending: 'singularity' },
    });

    expect(isEndingResearchNode(ending)).toBe(true);
    expect(isEndingResearchNode(node({ id: 'singularity', label: '이름만 같은 일반 연구' }))).toBe(false);
    expect(isResearchNodeConcealed(ending, [completed, ending])).toBe(false);
    expect([...getRequiredResearchIds([completed, ending])]).toEqual([ending.id, completed.id]);
  });

  it('fails fast when a required path or connection references a missing prerequisite', () => {
    const ending = node({
      id: 'final-frontier',
      label: '마지막 연구',
      phase: 'singularity',
      branch: 'singularity',
      prerequisiteIds: ['missing-prerequisite'],
      completionEffect: { type: 'start-game-ending', ending: 'singularity' },
    });
    const expectedMessage = "Missing research prerequisite 'missing-prerequisite' referenced by 'final-frontier'.";

    expect(() => isResearchNodeConcealed(ending, [ending])).toThrow(expectedMessage);
    expect(() => getRequiredResearchIds([ending])).toThrow(expectedMessage);
    expect(() => createResearchTreeLayout([ending], { width: 760, height: 240 })).toThrow(expectedMessage);
  });

  it('lays the common trunk into three stable semantic lanes using prerequisite depth', () => {
    const nodes = [
      node({ id: 'start', label: '시작', phase: 'introduction', status: 'completed' }),
      node({ id: 'foundation-a', label: '공통 기반 A', prerequisiteIds: ['start'] }),
      node({ id: 'foundation-b', label: '공통 기반 B', prerequisiteIds: ['start'] }),
      node({ id: 'foundation-c', label: '공통 기반 C', prerequisiteIds: ['start'] }),
      node({ id: 'efficiency-gateway', label: '효율 주력', branch: 'efficiency', prerequisiteIds: ['foundation-a'], unlocksMainBlock: true }),
      node({ id: 'trust-gateway', label: '신뢰 주력', branch: 'trust', prerequisiteIds: ['foundation-b'], unlocksMainBlock: true }),
      node({ id: 'scale-gateway', label: '확장 주력', branch: 'scale', prerequisiteIds: ['foundation-c'], unlocksMainBlock: true }),
      node({ id: 'efficiency-next', label: '효율 강화', branch: 'efficiency', prerequisiteIds: ['efficiency-gateway'] }),
      node({ id: 'trust-next', label: '신뢰 강화', branch: 'trust', prerequisiteIds: ['trust-gateway'] }),
      node({ id: 'scale-next', label: '확장 강화', branch: 'scale', prerequisiteIds: ['scale-gateway'] }),
      node({ id: 'cross', label: '효율-신뢰 융합', branch: 'cross', prerequisiteIds: ['trust-next', 'efficiency-next'] }),
    ];
    const layout = createResearchTreeLayout(nodes, { width: 760, height: 240 });
    const byId = new Map(layout.nodes.map((item) => [item.id, item]));
    const foundations = ['foundation-a', 'foundation-b', 'foundation-c'].map((id) => byId.get(id)!);
    const efficiency = byId.get('efficiency-gateway')!;
    const trust = byId.get('trust-gateway')!;
    const scale = byId.get('scale-gateway')!;

    expect(layout.nodes).toHaveLength(nodes.length);
    expect('phaseColumns' in layout).toBe(false);
    expect(layout.laneGuides.map((guide) => ({ branch: guide.branch, x: guide.x }))).toEqual([
      { branch: 'efficiency', x: efficiency.x },
      { branch: 'trust', x: trust.x },
      { branch: 'scale', x: scale.x },
    ]);
    expect(layout.laneGuides.every((guide) => !('label' in guide) && !('labelY' in guide))).toBe(true);
    expect(layout.laneGuides.every((guide) => guide.topY < guide.bottomY)).toBe(true);
    expect(layout.contentWidth).toBeGreaterThan(760);
    expect(layout.nodes.every((item) => item.width === 132 && item.height === 40)).toBe(true);
    const leftEdge = Math.min(...layout.nodes.map((item) => item.x - item.width / 2));
    const rightEdge = Math.max(...layout.nodes.map((item) => item.x + item.width / 2));
    expect(leftEdge).toBeGreaterThanOrEqual(132);
    expect(layout.contentWidth - rightEdge).toBeGreaterThanOrEqual(132);
    expect(layout.nodes.every((item) => item.y - item.height / 2 >= 0 && item.y + item.height / 2 <= layout.contentHeight)).toBe(true);
    expect(efficiency.x).toBeLessThan(trust.x);
    expect(trust.x).toBeLessThan(scale.x);
    expect(efficiency.y).toBe(trust.y);
    expect(trust.y).toBe(scale.y);
    expect(byId.get('efficiency-next')!.x).toBe(efficiency.x);
    expect(byId.get('trust-next')!.x).toBe(trust.x);
    expect(byId.get('scale-next')!.x).toBe(scale.x);
    expect(byId.get('start')!.x).toBe(trust.x);
    expect((Math.min(...foundations.map((item) => item.x)) + Math.max(...foundations.map((item) => item.x))) / 2).toBe(byId.get('start')!.x);
    expect(byId.get('cross')!.x).toBeGreaterThan(efficiency.x);
    expect(byId.get('cross')!.x).toBeLessThan(trust.x);
    expect(byId.get('foundation-a')!.y - byId.get('start')!.y).toBe(112);
    expect(efficiency.y - byId.get('foundation-a')!.y).toBe(112);
    expect(layout.connections.every((connection) => connection.fromY < connection.toY)).toBe(true);
  });

  it('keeps same-row side nodes separated without moving the main gateway off its lane spine', () => {
    const nodes = [
      node({ id: 'start', label: '시작', phase: 'introduction', status: 'completed' }),
      node({ id: 'gateway', label: '주력 효율 모델', branch: 'efficiency', prerequisiteIds: ['start'], unlocksMainBlock: true }),
      node({ id: 'side', label: '효율 보조 노드', branch: 'efficiency', prerequisiteIds: ['start'] }),
      node({ id: 'next', label: '다음 주력 연구', branch: 'efficiency', prerequisiteIds: ['gateway'], unlocksMainBlock: true }),
      node({
        id: 'singularity',
        label: '특이점',
        phase: 'singularity',
        branch: 'singularity',
        prerequisiteIds: ['next'],
        completionEffect: { type: 'start-game-ending', ending: 'singularity' },
      }),
    ];
    const layout = createResearchTreeLayout(nodes, { width: 760, height: 240 });
    const byId = new Map(layout.nodes.map((item) => [item.id, item]));

    expect(byId.get('gateway')!.x).toBe(byId.get('next')!.x);
    expect(Math.abs(byId.get('gateway')!.x - byId.get('side')!.x)).toBeGreaterThanOrEqual(204);
    expect(byId.get('gateway')!.pathKind).toBe('required');
    expect(byId.get('side')!.pathKind).toBe('side');
  });

  it('packs any number of same-depth side nodes outward from stable strategy anchors', () => {
    const nodes = [
      node({ id: 'start', label: '시작', phase: 'introduction', status: 'completed' }),
      node({ id: 'efficiency-gateway', label: '효율 필수', branch: 'efficiency', prerequisiteIds: ['start'] }),
      node({ id: 'trust-gateway', label: '신뢰 필수', branch: 'trust', prerequisiteIds: ['start'] }),
      node({ id: 'scale-gateway', label: '확장 필수', branch: 'scale', prerequisiteIds: ['start'] }),
      ...Array.from({ length: 4 }, (_, index) => node({
        id: `efficiency-side-${index + 1}`,
        label: `효율 사이드 ${index + 1}`,
        branch: 'efficiency',
        prerequisiteIds: ['start'],
      })),
      ...Array.from({ length: 4 }, (_, index) => node({
        id: `trust-side-${index + 1}`,
        label: `신뢰 사이드 ${index + 1}`,
        branch: 'trust',
        prerequisiteIds: ['start'],
      })),
      ...Array.from({ length: 4 }, (_, index) => node({
        id: `scale-side-${index + 1}`,
        label: `확장 사이드 ${index + 1}`,
        branch: 'scale',
        prerequisiteIds: ['start'],
      })),
      node({
        id: 'singularity',
        label: '특이점',
        phase: 'singularity',
        branch: 'singularity',
        prerequisiteIds: ['efficiency-gateway', 'trust-gateway', 'scale-gateway'],
        completionEffect: { type: 'start-game-ending', ending: 'singularity' },
      }),
    ];
    const layout = createResearchTreeLayout(nodes, { width: 760, height: 240 });
    const byId = new Map(layout.nodes.map((item) => [item.id, item]));
    const strategyRow = layout.nodes.filter((item) => item.y === byId.get('efficiency-gateway')!.y);
    const sorted = [...strategyRow].sort((left, right) => left.x - right.x);

    expect(strategyRow).toHaveLength(15);
    expect(sorted.slice(1).every((item, index) => item.x - sorted[index]!.x >= 204)).toBe(true);
    expect(layout.nodes.filter((item) => item.id.startsWith('efficiency-side-')).every((item) => (
      item.x < byId.get('efficiency-gateway')!.x
    ))).toBe(true);
    expect(layout.nodes.filter((item) => item.id.startsWith('scale-side-')).every((item) => (
      item.x > byId.get('scale-gateway')!.x
    ))).toBe(true);
    const trustSideXs = layout.nodes
      .filter((item) => item.id.startsWith('trust-side-'))
      .map((item) => item.x);
    expect(Math.min(...trustSideXs)).toBeLessThan(byId.get('trust-gateway')!.x);
    expect(Math.max(...trustSideXs)).toBeGreaterThan(byId.get('trust-gateway')!.x);
    expect(byId.get('efficiency-gateway')!.x).toBeLessThan(byId.get('trust-gateway')!.x);
    expect(byId.get('trust-gateway')!.x).toBeLessThan(byId.get('scale-gateway')!.x);
    expect(layout.contentWidth).toBeGreaterThan(2_500);
  });

  it('produces identical coordinates when node and prerequisite input order changes', () => {
    const nodes = [
      node({ id: 'root', label: '시작', phase: 'introduction' }),
      node({ id: 'e', label: '효율', branch: 'efficiency', prerequisiteIds: ['root'] }),
      node({ id: 't', label: '신뢰', branch: 'trust', prerequisiteIds: ['root'] }),
      node({ id: 's', label: '확장', branch: 'scale', prerequisiteIds: ['root'] }),
      node({ id: 'cross', label: '융합', branch: 'cross', prerequisiteIds: ['s', 'e', 't'] }),
      node({
        id: 'singularity',
        label: '특이점',
        phase: 'singularity',
        branch: 'singularity',
        prerequisiteIds: ['s', 'cross', 'e'],
        completionEffect: { type: 'start-game-ending', ending: 'singularity' },
      }),
    ];
    const shuffled = [...nodes].reverse().map((item) => ({ ...item, prerequisiteIds: [...item.prerequisiteIds].reverse() }));
    const positions = (items: readonly ResearchOverlayNode[]) => Object.fromEntries(
      createResearchTreeLayout(items, { width: 760, height: 240 }).nodes.map((item) => [item.id, { x: item.x, y: item.y }]),
    );

    expect(positions(shuffled)).toEqual(positions(nodes));
  });

  it('keeps the full 63-node catalog legible across fifteen levels with a required spine and thirty-six side studies', () => {
    const tree = createResearchTreeRewardLabels(
      getResearchTreeDisplay(createResearchState(), INITIAL_RESEARCH_CATALOG),
      INITIAL_MODEL_BLOCK_CATALOG,
    );
    const layout = createResearchTreeLayout(tree, { width: 866, height: 480 });
    const byId = new Map(layout.nodes.map((item) => [item.id, item]));
    const efficiency = byId.get('compact-representation')!;
    const trust = byId.get('curated-training-data')!;
    const scale = byId.get('long-context')!;

    expect(layout.nodes).toHaveLength(63);
    expect(layout.nodes.filter((item) => item.pathKind === 'required')).toHaveLength(27);
    expect(layout.nodes.filter((item) => item.pathKind === 'side')).toHaveLength(36);
    expect(new Set(layout.nodes.map((item) => item.y)).size).toBe(15);
    expect(Array.from(new Set(layout.nodes.map((item) => item.y))).sort((left, right) => left - right).map((y) => (
      layout.nodes.filter((item) => item.y === y).length
    ))).toEqual([1, 4, 4, 4, 4, 5, 5, 4, 6, 6, 4, 5, 5, 5, 1]);
    expect(layout.contentHeight).toBe(1_704);
    expect(efficiency.unlocksMainBlock).toBe(true);
    expect(trust.unlocksMainBlock).toBe(true);
    expect(scale.unlocksMainBlock).toBe(true);
    expect(efficiency.y).toBe(trust.y);
    expect(trust.y).toBe(scale.y);
    expect(efficiency.x).toBeLessThan(trust.x);
    expect(trust.x).toBeLessThan(scale.x);
    for (const branch of ['efficiency', 'trust', 'scale'] as const) {
      expect(new Set(layout.nodes.filter((item) => item.branch === branch && item.pathKind === 'required').map((item) => item.x)).size).toBe(1);
    }
    const rows = new Map<number, typeof layout.nodes[number][]>();
    for (const item of layout.nodes) rows.set(item.y, [...(rows.get(item.y) ?? []), item]);
    for (const row of rows.values()) {
      const sorted = [...row].sort((left, right) => left.x - right.x);
      expect(sorted.slice(1).every((item, index) => item.x - sorted[index]!.x >= 204)).toBe(true);
    }
    for (const cross of layout.nodes.filter((item) => item.branch === 'cross')) {
      const parentXs = cross.prerequisiteIds.map((id) => byId.get(id)!.x);
      expect(cross.x, cross.id).toBeGreaterThan(Math.min(...parentXs));
      expect(cross.x, cross.id).toBeLessThan(Math.max(...parentXs));
    }
    for (const side of layout.nodes.filter((item) => item.pathKind === 'side' && ['efficiency', 'trust', 'scale'].includes(item.branch ?? ''))) {
      const requiredInLane = layout.nodes.find((item) => item.y === side.y && item.branch === side.branch && item.pathKind === 'required');
      if (requiredInLane !== undefined) expect(Math.abs(requiredInLane.x - side.x)).toBeGreaterThanOrEqual(204);
    }
    expect(layout.connections.every((connection) => connection.fromY < connection.toY)).toBe(true);
    const commonRequiredSpine = [
      'tutorial-basic',
      'data-foundations',
      'serving-foundations',
      'evaluation-foundations',
      'scaling-foundations',
      'singularity',
    ].map((id) => byId.get(id)!.x);
    expect(new Set(commonRequiredSpine).size).toBe(1);
    expect(layout.connections.find((item) => (
      item.fromId === 'tutorial-basic' && item.toId === 'data-foundations'
    ))?.pathKind).toBe('required');
    expect(layout.connections.find((item) => (
      item.fromId === 'tutorial-basic' && item.toId === 'starter-core-refinement'
    ))?.pathKind).toBe('side');
    const leftEdge = Math.min(...layout.nodes.map((item) => item.x - item.width / 2));
    const rightEdge = Math.max(...layout.nodes.map((item) => item.x + item.width / 2));
    expect(leftEdge).toBeGreaterThanOrEqual(132);
    expect(layout.contentWidth - rightEdge).toBeGreaterThanOrEqual(132);
    const openingViewport = { width: 360, height: 480 };
    const fitZoom = getResearchCanvasFitZoom(
      { width: layout.contentWidth, height: layout.contentHeight },
      openingViewport,
    );
    const overviewPan = getCenteredResearchCanvasPan(
      {
        width: layout.contentWidth * fitZoom,
        height: layout.contentHeight * fitZoom,
      },
      openingViewport,
    );
    expect(RESEARCH_CANVAS_ZOOM).toMatchObject({ default: 0.6, min: 0.2 });
    expect(RESEARCH_CANVAS_ZOOM.default).toBeGreaterThan(RESEARCH_CANVAS_ZOOM.min);
    expect(fitZoom).toBeLessThan(RESEARCH_CANVAS_ZOOM.min);
    for (const item of layout.nodes) {
      const left = (item.x - item.width / 2) * fitZoom - overviewPan.x;
      const right = (item.x + item.width / 2) * fitZoom - overviewPan.x;
      const top = (item.y - item.height / 2) * fitZoom - overviewPan.y;
      const bottom = (item.y + item.height / 2) * fitZoom - overviewPan.y;
      expect(left, `${item.id} left`).toBeGreaterThanOrEqual(0);
      expect(right, `${item.id} right`).toBeLessThanOrEqual(openingViewport.width);
      expect(top, `${item.id} top`).toBeGreaterThanOrEqual(0);
      expect(bottom, `${item.id} bottom`).toBeLessThanOrEqual(openingViewport.height);
    }
    expect(getResearchCanvasPanLimits({
      width: layout.contentWidth * fitZoom,
      height: layout.contentHeight * fitZoom,
    }, openingViewport)).toEqual({ x: 0, y: 0 });

    const basic = byId.get(INITIAL_TUTORIAL_DEFINITION.basicResearchId)!;
    const openingPan = resolveResearchCanvasViewPan(
      null,
      basic,
      RESEARCH_CANVAS_ZOOM.default,
      { width: layout.contentWidth, height: layout.contentHeight },
      openingViewport,
    );
    expect(RESEARCH_CANVAS_ZOOM.default).toBe(0.6);
    expect(basic.x * RESEARCH_CANVAS_ZOOM.default - openingPan.x).toBe(openingViewport.width / 2);
    expect(openingPan.y).toBe(0);
    expect((basic.x - basic.width / 2) * RESEARCH_CANVAS_ZOOM.default - openingPan.x).toBeGreaterThanOrEqual(0);
    expect((basic.x + basic.width / 2) * RESEARCH_CANVAS_ZOOM.default - openingPan.x).toBeLessThanOrEqual(openingViewport.width);
    expect((basic.y - basic.height / 2) * RESEARCH_CANVAS_ZOOM.default - openingPan.y).toBeGreaterThanOrEqual(0);
    expect((basic.y + basic.height / 2) * RESEARCH_CANVAS_ZOOM.default - openingPan.y).toBeLessThanOrEqual(openingViewport.height);
    expect((byId.get('singularity')!.y + byId.get('singularity')!.height / 2) * RESEARCH_CANVAS_ZOOM.default - openingPan.y)
      .toBeGreaterThan(openingViewport.height);
  });

  it('aligns the singularity node to the opening research node x axis', () => {
    const nodes = [
      node({ id: 'start', label: '기초 언어 모델 연구', phase: 'introduction', status: 'completed' }),
      node({ id: 'left', label: '왼쪽 기반', prerequisiteIds: ['start'] }),
      node({ id: 'right', label: '오른쪽 기반', prerequisiteIds: ['start'] }),
      node({ id: 'left-result', label: '왼쪽 수렴', prerequisiteIds: ['left'] }),
      node({ id: 'right-result', label: '오른쪽 수렴', prerequisiteIds: ['right'] }),
      node({
        id: 'singularity',
        label: '특이점',
        phase: 'singularity',
        branch: 'singularity',
        prerequisiteIds: ['left-result', 'right-result'],
        completionEffect: { type: 'start-game-ending', ending: 'singularity' },
      }),
    ];
    const layout = createResearchTreeLayout(nodes, { width: 760, height: 240 });
    const byId = new Map(layout.nodes.map((item) => [item.id, item]));

    expect(byId.get('singularity')!.x).toBe(byId.get('start')!.x);
  });

  it('marks main-block gateways while keeping every side node visually subordinate to required research', () => {
    expect(createResearchNodeVisualEmphasis({ ...node({
      id: 'gateway',
      label: '주력 모델',
      branch: 'efficiency',
      unlocksMainBlock: true,
      status: 'available',
    }), pathKind: 'required' })).toEqual({ mainGateway: true, subdued: false, bodyAlpha: 0.96, borderAlpha: 1, contentAlpha: 1 });
    expect(createResearchNodeVisualEmphasis({ ...node({
      id: 'side',
      label: '사이드 융합',
      branch: 'efficiency',
      status: 'available',
    }), pathKind: 'side' })).toEqual({ mainGateway: false, subdued: true, bodyAlpha: 0.82, borderAlpha: 0.68, contentAlpha: 0.78 });
    expect(createResearchNodeVisualEmphasis({ ...node({
      id: 'required-cross',
      label: '필수 융합',
      branch: 'cross',
      status: 'available',
    }), pathKind: 'required' }).subdued).toBe(false);
  });

  it('summarizes every research effect as stable unlock, enhancement, research, and server badges', () => {
    const badges = createResearchNodeEffectBadges(node({
      id: 'mixed-effects',
      label: '복합 연구',
      rewardPresentations: [
        { kind: 'enhancement', kindLabel: '강화', title: '출력 강화', statChanges: [] },
        { kind: 'server-capacity', kindLabel: '서버', title: '서버 용량 증가', statChanges: [] },
        { kind: 'unlock', kindLabel: '해금', title: '새 블럭 해금', statChanges: [] },
        { kind: 'enhancement', kindLabel: '강화', title: '입력 강화', statChanges: [] },
        { kind: 'research-power', kindLabel: '연구력', title: '연구력 증가', statChanges: [] },
      ],
    }));

    expect(badges).toEqual([
      { kind: 'unlock', label: '해금', count: 1, displayLabel: '해금' },
      { kind: 'enhancement', label: '강화', count: 2, displayLabel: '강화 ×2' },
      { kind: 'research-power', label: '연구력', count: 1, displayLabel: '연구력' },
      { kind: 'server-capacity', label: '서버', count: 1, displayLabel: '서버' },
    ]);
  });

  it('does not expose effect badges for research whose rewards are hidden', () => {
    expect(createResearchNodeEffectBadges(node({
      id: 'hidden-ending',
      label: '???',
      hideRewardsInUi: true,
      rewardPresentations: [
        { kind: 'unlock', kindLabel: '해금', title: '숨겨진 보상', statChanges: [] },
      ],
    }))).toEqual([]);
  });

  it('centers the opening view and clamps mouse-drag panning on both axes', () => {
    const content = { width: 1_200, height: 800 };
    const viewport = { width: 760, height: 240 };
    expect(getResearchCanvasPanLimits(content, viewport)).toEqual({ x: 440, y: 560 });
    expect(getCenteredResearchCanvasPan(content, viewport)).toEqual({ x: 220, y: 0 });
    expect(moveResearchCanvasPan({ x: 220, y: 280 }, { x: 100, y: -200 }, content, viewport)).toEqual({ x: 120, y: 480 });
    expect(moveResearchCanvasPan({ x: 0, y: 0 }, { x: 100, y: 100 }, content, viewport)).toEqual({ x: 0, y: 0 });
    expect(moveResearchCanvasPan({ x: 440, y: 560 }, { x: -100, y: -100 }, content, viewport)).toEqual({ x: 440, y: 560 });
  });

  it('restores the last research canvas pan and only focuses the basic research when no view history exists', () => {
    const layoutSize = { width: 1_620, height: 1_704 };
    const viewport = { width: 360, height: 480 };
    const basicResearch = { x: 810, y: 68 };
    const lastPan = { x: 312, y: 420 };

    expect(resolveResearchCanvasViewPan(lastPan, basicResearch, 0.6, layoutSize, viewport)).toEqual(lastPan);
    expect(resolveResearchCanvasViewPan(null, basicResearch, 0.6, layoutSize, viewport)).toEqual({ x: 306, y: 0 });
  });

  it('uses the mouse wheel for bounded zoom while preserving the content point under the pointer', () => {
    expect(getResearchCanvasZoomAfterWheel(1, -120)).toBe(1.1);
    expect(getResearchCanvasZoomAfterWheel(1, 120)).toBe(0.9);
    expect(getResearchCanvasZoomAfterWheel(0.3, 120)).toBe(0.2);
    expect(getResearchCanvasZoomAfterWheel(0.2, 120)).toBe(0.2);
    expect(getResearchCanvasZoomAfterWheel(1.4, -120)).toBe(1.4);
    expect(getResearchCanvasZoomAfterWheel(1, 0)).toBe(1);
    expect(zoomResearchCanvasAtPoint(
      { x: 100, y: 80 },
      1,
      1.2,
      { x: 200, y: 100 },
      { width: 1_200, height: 800 },
      { width: 760, height: 240 },
    )).toEqual({ x: 160, y: 116 });
  });

  it('derives the full-tree overview zoom from the current content boundary', () => {
    const viewport = { width: 360, height: 480 };

    expect(getResearchCanvasFitZoom({ width: 3_600, height: 1_704 }, viewport)).toBe(0.1);
    expect(getResearchCanvasFitZoom({ width: 1_200, height: 800 }, viewport)).toBe(0.3);
    expect(getResearchCanvasFitZoom({ width: 400, height: 400 }, viewport)).toBe(0.6);
    const wideTreeFit = getResearchCanvasFitZoom({ width: 3_600, height: 1_704 }, viewport);
    expect(getResearchCanvasZoomAfterWheel(wideTreeFit, 120, wideTreeFit)).toBe(wideTreeFit);
    expect(getResearchCanvasZoomAfterWheel(wideTreeFit, -120, wideTreeFit)).toBe(0.2);
    expect(getResearchCanvasZoomAfterWheel(0.1666, 120, 0.1666)).toBe(0.1666);
    expect(() => getResearchCanvasFitZoom({ width: 0, height: 1_704 }, viewport)).toThrow(
      'Research canvas layout and viewport dimensions must be positive finite numbers.',
    );
    expect(() => getResearchCanvasFitZoom({ width: 3_600, height: 1_704 }, { width: Number.NaN, height: 480 })).toThrow(
      'Research canvas layout and viewport dimensions must be positive finite numbers.',
    );
  });

  it('rejects an inspector tree that omits a referenced prerequisite', () => {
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

    expect(() => createResearchInspectorPresentation(selected, [prerequisite, selected], {
      cash: 1_000,
      availableResearchPower: 3,
      researchInProgress: false,
    })).toThrow("Missing research prerequisite 'missing' referenced by 'advanced'.");
  });

  it('rejects missing structured reward presentations instead of rebuilding label-only rows', () => {
    const malformed = node({
      id: 'missing-structured-rewards',
      label: '구조화 보상 누락',
      status: 'available',
      rewards: [{ type: 'increase-research-power', amount: 2 }],
      rewardLabels: ['연구력 +2'],
      rewardPresentations: undefined,
    } as unknown as Partial<ResearchOverlayNode> & Pick<ResearchOverlayNode, 'id' | 'label'>);

    expect(() => createResearchInspectorPresentation(malformed, [malformed], {
      cash: 1_000,
      availableResearchPower: 3,
      researchInProgress: false,
    })).toThrow("Missing reward presentations for research 'missing-structured-rewards'.");
  });

  it('conceals only the singularity node and its inspector details until every prerequisite is completed', () => {
    const completed = node({ id: 'completed-path', label: '완료 경로', status: 'completed' });
    const incomplete = node({ id: 'incomplete-path', label: '미완료 경로', status: 'locked' });
    const singularity = node({
      id: 'singularity',
      label: '특이점',
      description: '축적된 연구가 하나로 수렴하며, 인간의 예측과 통제를 넘어서는 새로운 지능의 경계에 다가갑니다.',
      hideRewardsInUi: true,
      phase: 'singularity',
      branch: 'singularity',
      status: 'locked',
      completionEffect: { type: 'start-game-ending', ending: 'singularity' },
      cost: 80_000,
      requiredResearchPoints: 10_000,
      prerequisiteIds: [completed.id, incomplete.id],
      rewardLabels: [],
    });
    const tree = [completed, incomplete, singularity];

    expect(createResearchTreeLayout(tree, { width: 760, height: 240 }).nodes.find((item) => item.id === 'singularity')?.label).toBe('???');
    expect(createResearchInspectorPresentation(singularity, tree, {
      cash: 100_000,
      availableResearchPower: 10,
      researchInProgress: false,
    })).toMatchObject({
      title: '???',
      phaseLabel: '???',
      branchLabel: '???',
      description: '???',
      costLabel: '???',
      requirementLabel: '???',
      estimatedTimeLabel: '???',
      rewards: [],
      rewardPresentations: [],
      showRewardSection: false,
      canStart: false,
      actionLabel: '선행 연구 필요',
      prerequisites: [
        { id: completed.id, label: completed.label, completed: true },
        { id: incomplete.id, label: incomplete.label, completed: false },
      ],
    });

    const revealedTree = [completed, { ...incomplete, status: 'completed' as const }, { ...singularity, status: 'available' as const }];
    const revealed = revealedTree[2]!;
    expect(createResearchTreeLayout(revealedTree, { width: 760, height: 240 }).nodes.find((item) => item.id === 'singularity')?.label).toBe('특이점');
    expect(createResearchInspectorPresentation(revealed, revealedTree, {
      cash: 100_000,
      availableResearchPower: 10,
      researchInProgress: false,
    })).toMatchObject({
      title: '특이점',
      description: '축적된 연구가 하나로 수렴하며, 인간의 예측과 통제를 넘어서는 새로운 지능의 경계에 다가갑니다.',
      costLabel: '80,000 C',
      requirementLabel: '10,000 RP',
      rewards: [],
      rewardPresentations: [],
      showRewardSection: false,
      canStart: true,
      actionLabel: '연구 시작',
    });
  });

  it('starts only an available, affordable node while no other research is running', () => {
    const available = node({ id: 'available', label: '연구 가능', status: 'available', cost: 500 });
    const inspect = (cash: number, researchInProgress: boolean) => createResearchInspectorPresentation(available, [available], {
      cash, availableResearchPower: 2, researchInProgress,
    });

    expect(inspect(500, false)).toMatchObject({ canStart: true, actionLabel: '연구 시작', disabledReason: null });
    expect(inspect(499, false)).toMatchObject({
      canStart: false,
      actionLabel: '자금 부족',
      disabledReason: 'insufficient-cash',
    });
    expect(inspect(499, true)).toMatchObject({
      canStart: false,
      actionLabel: '다른 연구 진행 중',
      disabledReason: 'research-in-progress',
    });
  });
});
