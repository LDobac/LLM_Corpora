import { describe, expect, it } from 'vitest';
import type { ResearchTreeDisplayItem } from '../game/domain/Research';
import {
  resolveCompletedResearchNotification,
  type ActiveResearchNotificationSource,
} from './ResearchCompletionNotificationPresentation';
import {
  getModelBlockKindPresentation,
  getModelBlockUnlockModalLayout,
  getModelBlockUnlockPreviewLayout,
  resolveModelBlockUnlockPresentation,
  setModelBlockUnlockPresentationPage,
  type ModelBlockUnlockSource,
} from './ModelBlockUnlockPresentation';
import { UI_LAYER_DEPTH } from './UiLayerDepth';
import { MODEL_BLOCK_GRAPH_ACCENT } from './ModelBlockVisualPresentation';

const previousActiveResearch: ActiveResearchNotificationSource = {
  researchId: 'starter-models',
  researchLabel: '시작 모델 구성',
};

const tree: readonly ResearchTreeDisplayItem[] = [
  {
    id: 'starter-models',
    label: '시작 모델 구성',
    status: 'completed',
    costContentId: 'research/starter-models',
    cost: 100,
    requiredResearchPoints: 10,
    prerequisiteIds: [],
    rewards: [
      { type: 'unlock-content', contentId: 'model-block/starter-input' },
      { type: 'increase-research-power', amount: 1 },
      { type: 'unlock-content', contentId: 'model-block/starter-core' },
      { type: 'enhance-content', contentId: 'model-block/starter-core', enhancementId: 'tuning' },
    ],
  },
];

const mainSlot = (id: string, label: string, accentColor: number, displayOrder: number) => ({
  id,
  kind: 'main' as const,
  label,
  presentation: {
    displayOrder,
    accentColor,
    node: { x: 100 + displayOrder * 200, y: displayOrder === 1 ? 114.5 : 75.5, width: 124, height: 112 },
  },
});

const availableBlocks: readonly ModelBlockUnlockSource[] = [
  {
    id: 'starter-core',
    contentId: 'model-block/starter-core',
    label: '기초 순환형 코어',
    visualKey: 'block-starter-core',
    kind: 'main',
    compatibleSlotIds: ['core-architecture'],
    mainSlot: mainSlot('core-architecture', '핵심 아키텍처', 0x7957d5, 1),
    stats: { quality: 1, hallucinationRate: 0, generationSpeed: 0, contextWindow: 0 },
    roleDescription: '입력 표현을 처리해 모델의 기본 추론 흐름을 만듭니다.',
    technicalDescription: '순환 신경망은 이전 은닉 상태를 다음 토큰 처리에 재사용합니다.',
  },
  {
    id: 'starter-input',
    contentId: 'model-block/starter-input',
    label: '기초 토큰 표현',
    visualKey: 'block-starter-input',
    kind: 'main',
    compatibleSlotIds: ['input-representation'],
    mainSlot: mainSlot('input-representation', '입력 표현', 0x1fb6a6, 0),
    stats: { quality: 1, hallucinationRate: 0, generationSpeed: -0.5, contextWindow: 1 },
    roleDescription: '텍스트를 모델이 처리할 입력 표현으로 바꿉니다.',
    technicalDescription: '토큰 임베딩은 이산 토큰을 연속 벡터 공간에 사상합니다.',
  },
];

describe('model block unlock presentation', () => {
  it('resolves newly unlocked available model blocks in research reward order', () => {
    const presentation = resolveModelBlockUnlockPresentation(
      previousActiveResearch,
      tree,
      availableBlocks,
    );

    expect(presentation).not.toBeNull();
    expect(presentation?.title).toBe('새로운 모델 해금!');
    expect(presentation?.researchId).toBe('starter-models');
    expect(presentation?.pages.map((page) => page.blockId)).toEqual([
      'starter-input',
      'starter-core',
    ]);
    expect(presentation?.currentPage).toMatchObject({
      blockId: 'starter-input',
      contentId: 'model-block/starter-input',
      label: '기초 토큰 표현',
      visualKey: 'block-starter-input',
      kind: 'main',
      compatibleSlotIds: ['input-representation'],
      kindLabel: '메인 블럭',
      installationRoleLabel: '고정 메인 슬롯에 장착',
      graphVisual: {
        accentColor: 0x1fb6a6,
        headerLabel: '입력 표현',
      },
      stats: { quality: 1, hallucinationRate: 0, generationSpeed: -0.5, contextWindow: 1 },
      roleDescription: '텍스트를 모델이 처리할 입력 표현으로 바꿉니다.',
      technicalDescription: '토큰 임베딩은 이산 토큰을 연속 벡터 공간에 사상합니다.',
    });
    expect(presentation?.currentPage.statEffects).toEqual([
      { key: 'quality', label: '품질', value: 1, formattedValue: '+1', tone: 'beneficial' },
      { key: 'generationSpeed', label: '생성 속도', value: -0.5, formattedValue: '-0.5', tone: 'detrimental' },
      { key: 'contextWindow', label: '문맥', value: 1, formattedValue: '+1', tone: 'beneficial' },
    ]);
  });

  it('lets the regular completion notice and unlock modal resolve independently', () => {
    const completion = resolveCompletedResearchNotification(previousActiveResearch, tree);
    const unlock = resolveModelBlockUnlockPresentation(previousActiveResearch, tree, availableBlocks);

    expect(completion?.title).toBe('연구 완료');
    expect(unlock?.title).toBe('새로운 모델 해금!');
  });

  it('does not show a modal without an active-to-completed transition or available model reward', () => {
    expect(resolveModelBlockUnlockPresentation(null, tree, availableBlocks)).toBeNull();
    const unfinishedTree: readonly ResearchTreeDisplayItem[] = [
      ...tree,
      {
        id: 'still-running',
        label: '진행 중',
        status: 'active',
        costContentId: 'research/still-running',
        cost: 100,
        requiredResearchPoints: 10,
        prerequisiteIds: [],
        rewards: [],
      },
    ];
    expect(resolveModelBlockUnlockPresentation(
      { researchId: 'still-running', researchLabel: '진행 중' },
      unfinishedTree,
      availableBlocks,
    )).toBeNull();
    const treeWithoutModelReward = tree.map((research) => ({
      ...research,
      rewards: [{ type: 'increase-research-power' as const, amount: 1 }],
    }));
    expect(resolveModelBlockUnlockPresentation(previousActiveResearch, treeWithoutModelReward, [])).toBeNull();
  });

  it('fails fast when the previous active research id is absent from the current tree', () => {
    expect(() => resolveModelBlockUnlockPresentation(
      { researchId: 'missing-research', researchLabel: '누락 연구' },
      tree,
      availableBlocks,
    )).toThrow("Missing completed-research lookup target 'missing-research'.");
  });

  it('fails fast when an unlocked model content id has no display block', () => {
    const treeWithMissingBlock = tree.map((research) => ({
      ...research,
      rewards: [
        ...research.rewards,
        { type: 'unlock-content' as const, contentId: 'model-block/missing-display' },
      ],
    }));

    expect(() => resolveModelBlockUnlockPresentation(
      previousActiveResearch,
      treeWithMissingBlock,
      availableBlocks,
    )).toThrow("Missing model block display for unlocked content 'model-block/missing-display'.");
  });

  it('provides immutable page index and previous-next navigation data', () => {
    const first = resolveModelBlockUnlockPresentation(previousActiveResearch, tree, availableBlocks)!;

    expect(first.pageIndex).toBe(0);
    expect(first.navigation).toEqual({
      pageLabel: '1 / 2',
      previous: { label: '이전', enabled: false, targetPageIndex: null },
      next: { label: '다음', enabled: true, targetPageIndex: 1 },
      closeLabel: '닫기',
    });

    const second = setModelBlockUnlockPresentationPage(first, 1);
    expect(second).not.toBe(first);
    expect(first.pageIndex).toBe(0);
    expect(second.pageIndex).toBe(1);
    expect(second.currentPage.blockId).toBe('starter-core');
    expect(second.navigation).toEqual({
      pageLabel: '2 / 2',
      previous: { label: '이전', enabled: true, targetPageIndex: 0 },
      next: { label: '다음', enabled: false, targetPageIndex: null },
      closeLabel: '닫기',
    });
    expect(setModelBlockUnlockPresentationPage(first, 99).pageIndex).toBe(1);
    expect(setModelBlockUnlockPresentationPage(second, -99).pageIndex).toBe(0);
  });

  it('defines a distinct player-facing label, installation role, and accent for each block kind', () => {
    const main = getModelBlockKindPresentation('main', 0x123456);
    const auxiliary = getModelBlockKindPresentation('auxiliary', MODEL_BLOCK_GRAPH_ACCENT.auxiliary);
    const socket = getModelBlockKindPresentation('socket-enhancement', MODEL_BLOCK_GRAPH_ACCENT.socket);

    expect(main).toMatchObject({ kindLabel: '메인 블럭', installationRoleLabel: '고정 메인 슬롯에 장착' });
    expect(auxiliary).toMatchObject({ kindLabel: '보조 블럭', installationRoleLabel: '호환 메인 블럭 포트에 연결' });
    expect(socket).toMatchObject({ kindLabel: '소켓 강화', installationRoleLabel: '호환 메인 블럭 소켓에 연결' });
    expect(new Set([main.accent.borderColor, auxiliary.accent.borderColor, socket.accent.borderColor]).size).toBe(3);
    expect(main.accent.borderColor).toBe(0x123456);
    expect(auxiliary.accent.borderColor).toBe(MODEL_BLOCK_GRAPH_ACCENT.auxiliary);
    expect(socket.accent.borderColor).toBe(MODEL_BLOCK_GRAPH_ACCENT.socket);
  });

  it('centers a 760 by 480 detail modal over a full-screen dim layer at 1280 by 720', () => {
    const layout = getModelBlockUnlockModalLayout(1_280, 720);

    expect(layout.backdrop).toEqual({ centerX: 640, centerY: 360, width: 1_280, height: 720, alpha: 0.72 });
    expect(layout.panel).toEqual({ centerX: 640, centerY: 360, width: 760, height: 480, radius: 18 });
    expect(layout.depth).toBe(UI_LAYER_DEPTH.modelBlockUnlockPopup);
    expect(layout.depth).toBeLessThan(UI_LAYER_DEPTH.researchCompletionNotification);
    expect(layout.preview).toEqual({ left: 292, top: 218, width: 276, height: 292 });
    expect(layout.details).toEqual({ left: 592, top: 218, width: 396, height: 292 });
    expect(layout.navigation.pageIndicator).toEqual({ centerX: 640, centerY: 562 });
  });

  it('reserves non-overlapping title, stat, connector, and installation regions in the block preview', () => {
    const previewBounds = getModelBlockUnlockModalLayout(1_280, 720).preview;

    for (const kind of ['main', 'auxiliary', 'socket-enhancement'] as const) {
      const layout = getModelBlockUnlockPreviewLayout(previewBounds, kind);
      const nodeBottom = layout.node.top + layout.node.height;
      const statsBottom = layout.stats.bottom;

      expect(nodeBottom - statsBottom).toBeGreaterThanOrEqual(14);

      if (kind === 'main') {
        const bottomConnector = layout.connectors.find((connector) => connector.side === 'bottom')!;
        expect(bottomConnector.centerY - bottomConnector.radius - statsBottom).toBeGreaterThanOrEqual(7);
        expect(
          layout.installationRole.top - bottomConnector.centerY - bottomConnector.radius,
        ).toBeGreaterThanOrEqual(7);
      } else {
        expect(layout.installationRole.top - nodeBottom).toBeGreaterThanOrEqual(15);
      }

      if (layout.title !== null) {
        expect(layout.stats.top - (layout.title.top + layout.title.height)).toBeGreaterThanOrEqual(8);
      }
    }
  });

  it('contains no game-time control contract', () => {
    const presentation = resolveModelBlockUnlockPresentation(previousActiveResearch, tree, availableBlocks)!;
    const publicData = {
      ...presentation,
      layout: getModelBlockUnlockModalLayout(1_280, 720),
    } as Record<string, unknown>;

    expect(publicData).not.toHaveProperty('pause');
    expect(publicData).not.toHaveProperty('resume');
    expect(publicData).not.toHaveProperty('timeScale');
    expect(publicData).not.toHaveProperty('timeControl');
  });
});
