import { GAME_TEXT } from '../game/content/GameText';
import type {
  ModelAvailableBlockDisplay,
  ModelBlockKind,
  ModelBlockStats,
} from '../game/domain/ModelGraph';
import type { ResearchTreeDisplayItem } from '../game/domain/Research';
import {
  resolveCompletedResearchTransitionTarget,
  type ActiveResearchNotificationSource,
} from './ResearchCompletionNotificationPresentation';
import { UI_LAYER_DEPTH } from './UiLayerDepth';
import { UI_THEME } from './UiTheme';
import {
  getModelBlockGraphVisualPresentation,
  type ModelBlockGraphVisualPresentation,
} from './ModelBlockVisualPresentation';

export const MODEL_BLOCK_UNLOCK_TITLE = '새로운 모델 해금!' as const;

export const MODEL_BLOCK_UNLOCK_SECTION_LABELS = {
  installationRole: '장착 역할',
  baseEffects: '기본 능력치 효과',
  role: '게임 내 역할',
  technicalDescription: '기술 설명',
} as const;

export type ModelBlockUnlockSource = Pick<
  ModelAvailableBlockDisplay,
  | 'id'
  | 'contentId'
  | 'label'
  | 'visualKey'
  | 'kind'
  | 'compatibleSlotIds'
  | 'stats'
  | 'roleDescription'
  | 'technicalDescription'
  | 'mainSlot'
>;

export type ModelBlockStatKey = keyof ModelBlockStats;
export type ModelBlockStatEffectTone = 'beneficial' | 'detrimental' | 'neutral';

export interface ModelBlockStatEffectPresentation {
  readonly key: ModelBlockStatKey;
  readonly label: string;
  readonly value: number;
  readonly formattedValue: string;
  readonly tone: ModelBlockStatEffectTone;
}

export interface ModelBlockKindPresentation {
  readonly kindLabel: string;
  readonly installationRoleLabel: string;
  readonly accent: {
    readonly fillColor: number;
    readonly borderColor: number;
    readonly textColor: string;
  };
}

export interface ModelBlockUnlockPage extends ModelBlockKindPresentation {
  readonly pageIndex: number;
  readonly blockId: string;
  readonly contentId: string;
  readonly label: string;
  readonly visualKey: string;
  readonly kind: ModelBlockKind;
  readonly compatibleSlotIds: readonly string[];
  readonly graphVisual: ModelBlockGraphVisualPresentation;
  readonly stats: ModelBlockStats;
  readonly statEffects: readonly ModelBlockStatEffectPresentation[];
  readonly roleDescription: string;
  readonly technicalDescription: string;
}

export interface ModelBlockUnlockNavigationItem {
  readonly label: string;
  readonly enabled: boolean;
  readonly targetPageIndex: number | null;
}

export interface ModelBlockUnlockNavigation {
  readonly pageLabel: string;
  readonly previous: ModelBlockUnlockNavigationItem;
  readonly next: ModelBlockUnlockNavigationItem;
  readonly closeLabel: string;
}

export interface ModelBlockUnlockPresentation {
  readonly researchId: string;
  readonly researchLabel: string;
  readonly title: typeof MODEL_BLOCK_UNLOCK_TITLE;
  readonly sectionLabels: typeof MODEL_BLOCK_UNLOCK_SECTION_LABELS;
  readonly pages: readonly ModelBlockUnlockPage[];
  readonly pageIndex: number;
  readonly currentPage: ModelBlockUnlockPage;
  readonly navigation: ModelBlockUnlockNavigation;
}

export interface ModelBlockUnlockModalLayout {
  readonly depth: number;
  readonly backdrop: {
    readonly centerX: number;
    readonly centerY: number;
    readonly width: number;
    readonly height: number;
    readonly alpha: number;
  };
  readonly panel: {
    readonly centerX: number;
    readonly centerY: number;
    readonly width: number;
    readonly height: number;
    readonly radius: number;
  };
  readonly header: {
    readonly left: number;
    readonly top: number;
    readonly width: number;
    readonly height: number;
    readonly dividerY: number;
  };
  readonly closeButton: {
    readonly centerX: number;
    readonly centerY: number;
    readonly size: number;
  };
  readonly preview: {
    readonly left: number;
    readonly top: number;
    readonly width: number;
    readonly height: number;
  };
  readonly details: {
    readonly left: number;
    readonly top: number;
    readonly width: number;
    readonly height: number;
  };
  readonly navigation: {
    readonly previousButton: {
      readonly centerX: number;
      readonly centerY: number;
      readonly width: number;
      readonly height: number;
    };
    readonly pageIndicator: {
      readonly centerX: number;
      readonly centerY: number;
    };
    readonly nextButton: {
      readonly centerX: number;
      readonly centerY: number;
      readonly width: number;
      readonly height: number;
    };
  };
}

const STAT_ENTRIES: readonly [ModelBlockStatKey, string][] = [
  ['quality', GAME_TEXT.research.quality],
  ['hallucinationRate', GAME_TEXT.research.hallucinationRate],
  ['generationSpeed', GAME_TEXT.research.generationSpeed],
  ['contextWindow', GAME_TEXT.research.contextWindow],
];

type ModelBlockKindPresentationBase = Omit<ModelBlockKindPresentation, 'accent'> & {
  readonly accent: Omit<ModelBlockKindPresentation['accent'], 'borderColor'>;
};

const KIND_PRESENTATIONS: Readonly<Record<ModelBlockKind, ModelBlockKindPresentationBase>> = {
  main: {
    kindLabel: '메인 블럭',
    installationRoleLabel: '고정 메인 슬롯에 장착',
    accent: {
      fillColor: UI_THEME.color.primarySoft,
      textColor: UI_THEME.text.primary,
    },
  },
  auxiliary: {
    kindLabel: '보조 블럭',
    installationRoleLabel: '호환 메인 블럭 포트에 연결',
    accent: {
      fillColor: 0xdff2e9,
      textColor: '#16745E',
    },
  },
  'socket-enhancement': {
    kindLabel: '소켓 강화',
    installationRoleLabel: '호환 메인 블럭 소켓에 연결',
    accent: {
      fillColor: 0xe9e2fa,
      textColor: '#644EA8',
    },
  },
};

/**
 * Detects only the just-finished active research. The regular completion
 * notification is intentionally resolved elsewhere so both can be shown.
 */
export function resolveModelBlockUnlockPresentation(
  previousActiveResearch: ActiveResearchNotificationSource | null,
  currentTree: readonly ResearchTreeDisplayItem[],
  availableBlocks: readonly ModelBlockUnlockSource[],
): ModelBlockUnlockPresentation | null {
  const completedResearch = resolveCompletedResearchTransitionTarget(previousActiveResearch, currentTree);
  if (completedResearch === null) return null;

  const availableBlocksByContentId = new Map(
    availableBlocks.map((block) => [block.contentId, block] as const),
  );
  const unlockedBlocks = completedResearch.rewards.flatMap((reward) => {
    if (reward.type !== 'unlock-content') return [];
    const block = availableBlocksByContentId.get(reward.contentId);
    if (block === undefined) {
      throw new Error(`Missing model block display for unlocked content '${reward.contentId}'.`);
    }
    return [block];
  });
  if (unlockedBlocks.length === 0) return null;

  const pages = unlockedBlocks.map(createModelBlockUnlockPage);
  return createPresentationAtPage(
    completedResearch.id,
    completedResearch.label,
    pages,
    0,
  );
}

export function setModelBlockUnlockPresentationPage(
  presentation: ModelBlockUnlockPresentation,
  requestedPageIndex: number,
): ModelBlockUnlockPresentation {
  const safeRequestedIndex = Number.isFinite(requestedPageIndex)
    ? Math.trunc(requestedPageIndex)
    : presentation.pageIndex;
  const pageIndex = clamp(safeRequestedIndex, 0, presentation.pages.length - 1);
  if (pageIndex === presentation.pageIndex) return presentation;
  return createPresentationAtPage(
    presentation.researchId,
    presentation.researchLabel,
    presentation.pages,
    pageIndex,
  );
}

export function getModelBlockKindPresentation(
  kind: ModelBlockKind,
  borderColor: number,
): ModelBlockKindPresentation {
  const presentation = KIND_PRESENTATIONS[kind];
  return {
    ...presentation,
    accent: { ...presentation.accent, borderColor },
  };
}

export function getModelBlockUnlockModalLayout(
  viewportWidth: number,
  viewportHeight: number,
): ModelBlockUnlockModalLayout {
  const panelWidth = Math.min(760, Math.max(0, viewportWidth - 48));
  const panelHeight = Math.min(480, Math.max(0, viewportHeight - 48));
  const centerX = viewportWidth / 2;
  const centerY = viewportHeight / 2;
  const panelLeft = centerX - panelWidth / 2;
  const panelTop = centerY - panelHeight / 2;
  const horizontalPadding = 32;
  const bodyTop = panelTop + 98;
  const bodyHeight = Math.max(0, panelHeight - 188);
  const previewWidth = Math.min(276, Math.max(0, panelWidth - horizontalPadding * 2));
  const columnGap = 24;
  const detailsLeft = panelLeft + horizontalPadding + previewWidth + columnGap;
  const detailsWidth = Math.max(0, panelWidth - horizontalPadding * 2 - previewWidth - columnGap);
  const navigationCenterY = panelTop + panelHeight - 38;

  return {
    depth: UI_LAYER_DEPTH.modelBlockUnlockPopup,
    backdrop: {
      centerX,
      centerY,
      width: viewportWidth,
      height: viewportHeight,
      alpha: 0.72,
    },
    panel: {
      centerX,
      centerY,
      width: panelWidth,
      height: panelHeight,
      radius: UI_THEME.radius.panel,
    },
    header: {
      left: panelLeft + horizontalPadding,
      top: panelTop + 22,
      width: Math.max(0, panelWidth - horizontalPadding * 2),
      height: 54,
      dividerY: panelTop + 82,
    },
    closeButton: {
      centerX: panelLeft + panelWidth - 30,
      centerY: panelTop + 30,
      size: 36,
    },
    preview: {
      left: panelLeft + horizontalPadding,
      top: bodyTop,
      width: previewWidth,
      height: bodyHeight,
    },
    details: {
      left: detailsLeft,
      top: bodyTop,
      width: detailsWidth,
      height: bodyHeight,
    },
    navigation: {
      previousButton: {
        centerX: panelLeft + 92,
        centerY: navigationCenterY,
        width: 104,
        height: 38,
      },
      pageIndicator: { centerX, centerY: navigationCenterY },
      nextButton: {
        centerX: panelLeft + panelWidth - 92,
        centerY: navigationCenterY,
        width: 104,
        height: 38,
      },
    },
  };
}

function createModelBlockUnlockPage(
  block: ModelBlockUnlockSource,
  pageIndex: number,
): ModelBlockUnlockPage {
  const graphVisual = getModelBlockGraphVisualPresentation(block);
  const kindPresentation = getModelBlockKindPresentation(block.kind, graphVisual.accentColor);
  return {
    pageIndex,
    blockId: block.id,
    contentId: block.contentId,
    label: block.label,
    visualKey: block.visualKey,
    kind: block.kind,
    compatibleSlotIds: [...block.compatibleSlotIds],
    graphVisual,
    stats: { ...block.stats },
    statEffects: createStatEffects(block.stats),
    roleDescription: block.roleDescription,
    technicalDescription: block.technicalDescription,
    ...kindPresentation,
    accent: {
      ...kindPresentation.accent,
      borderColor: graphVisual.accentColor,
    },
  };
}

function createStatEffects(stats: ModelBlockStats): readonly ModelBlockStatEffectPresentation[] {
  return STAT_ENTRIES.flatMap(([key, label]) => {
    const value = stats[key];
    if (value === 0) return [];
    return [{
      key,
      label,
      value,
      formattedValue: formatSignedNumber(value),
      tone: getStatEffectTone(key, value),
    }];
  });
}

function getStatEffectTone(key: ModelBlockStatKey, value: number): ModelBlockStatEffectTone {
  if (value === 0) return 'neutral';
  const beneficial = key === 'hallucinationRate' ? value < 0 : value > 0;
  return beneficial ? 'beneficial' : 'detrimental';
}

function createPresentationAtPage(
  researchId: string,
  researchLabel: string,
  pages: readonly ModelBlockUnlockPage[],
  pageIndex: number,
): ModelBlockUnlockPresentation {
  const currentPage = pages[pageIndex];
  if (currentPage === undefined) throw new Error('A model block unlock presentation requires at least one page.');
  return {
    researchId,
    researchLabel,
    title: MODEL_BLOCK_UNLOCK_TITLE,
    sectionLabels: MODEL_BLOCK_UNLOCK_SECTION_LABELS,
    pages,
    pageIndex,
    currentPage,
    navigation: createNavigation(pageIndex, pages.length),
  };
}

function createNavigation(pageIndex: number, pageCount: number): ModelBlockUnlockNavigation {
  const previousPageIndex = pageIndex > 0 ? pageIndex - 1 : null;
  const nextPageIndex = pageIndex + 1 < pageCount ? pageIndex + 1 : null;
  return {
    pageLabel: `${pageIndex + 1} / ${pageCount}`,
    previous: {
      label: GAME_TEXT.common.previous,
      enabled: previousPageIndex !== null,
      targetPageIndex: previousPageIndex,
    },
    next: {
      label: GAME_TEXT.common.next,
      enabled: nextPageIndex !== null,
      targetPageIndex: nextPageIndex,
    },
    closeLabel: GAME_TEXT.common.close,
  };
}

function formatSignedNumber(value: number): string {
  const formatted = Math.abs(value).toLocaleString('en-US', { maximumFractionDigits: 2 });
  return `${value > 0 ? '+' : '-'}${formatted}`;
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.max(minimum, Math.min(maximum, value));
}
