import { describe, expect, it } from 'vitest';
import {
  createTutorialBlockers,
  createTutorialCustomerGrowthTarget,
  createTutorialOverlayPresentation,
  getTutorialSpotlightPulse,
  TUTORIAL_SPOTLIGHT_PADDING,
  TUTORIAL_SPOTLIGHT_PULSE,
} from './TutorialOverlayPresentation';

const TUTORIAL_CONTENT = {
  basicResearchLabel: '기초 언어 모델 연구',
  serverLabel: '기본 서버',
  researchSeatLabel: '연구 좌석',
  researcherRank: 1,
} as const;

describe('tutorial overlay presentation', () => {
  it('formats content-aware instructions from catalog-owned labels and rank', () => {
    const content = {
      basicResearchLabel: '맞춤 기초 연구',
      serverLabel: '맞춤 서버',
      researchSeatLabel: '맞춤 연구 좌석',
      researcherRank: 3,
    } as const;

    expect(createTutorialOverlayPresentation({
      state: { status: 'active', step: 'start-basic-research', resumeOnExit: true },
      workspaceOpen: false,
      tab: 'overview',
      pendingConfirmationType: null,
      selectedModelMainSlotId: null,
      nextModelPlacement: null,
      content,
    })?.instruction).toBe('연구 메뉴에서 맞춤 기초 연구를 선택하고 시작을 확인하세요.');
    expect(createTutorialOverlayPresentation({
      state: { status: 'active', step: 'purchase-server', resumeOnExit: true },
      workspaceOpen: false,
      tab: 'overview',
      pendingConfirmationType: null,
      selectedModelMainSlotId: null,
      nextModelPlacement: null,
      serverRackPopupOpen: false,
      content,
    })?.instruction).toBe('시작 서버랙을 클릭하고 서버 설치 팝업에서 맞춤 서버를 구매하세요.');
    expect(createTutorialOverlayPresentation({
      state: { status: 'active', step: 'resume-research-team-funds', resumeOnExit: true },
      workspaceOpen: false,
      tab: 'overview',
      pendingConfirmationType: null,
      selectedModelMainSlotId: null,
      nextModelPlacement: null,
      content,
    })?.instruction).toBe('시간을 재생해 맞춤 연구 좌석 구매비와 3등급 연구원 고용비를 모두 낼 자금을 모으세요.');
  });

  it('routes a research step through the menu, action, and confirmation targets', () => {
    const state = { status: 'active', step: 'start-basic-research', resumeOnExit: true } as const;

    expect(createTutorialOverlayPresentation({ state, workspaceOpen: false, tab: 'overview', pendingConfirmationType: null, selectedModelMainSlotId: null, nextModelPlacement: null, content: TUTORIAL_CONTENT })?.targetKey).toBe('menu:research');
    expect(createTutorialOverlayPresentation({ state, workspaceOpen: true, tab: 'research', pendingConfirmationType: null, selectedModelMainSlotId: null, nextModelPlacement: null, content: TUTORIAL_CONTENT })?.targetKey).toBe('research:start');
    expect(createTutorialOverlayPresentation({ state, workspaceOpen: true, tab: 'research', pendingConfirmationType: 'research/start', selectedModelMainSlotId: null, nextModelPlacement: null, content: TUTORIAL_CONTENT })?.targetKey).toBe('confirmation:confirm');
  });

  it('routes the next-research step through the same deliberate selection and confirmation path', () => {
    const state = { status: 'active', step: 'start-next-research', resumeOnExit: true } as const;

    expect(createTutorialOverlayPresentation({ state, workspaceOpen: false, tab: 'overview', pendingConfirmationType: null, selectedModelMainSlotId: null, nextModelPlacement: null })?.targetKey).toBe('menu:research');
    expect(createTutorialOverlayPresentation({ state, workspaceOpen: true, tab: 'research', pendingConfirmationType: null, selectedModelMainSlotId: null, nextModelPlacement: null })?.targetKey).toBe('research:start');
    expect(createTutorialOverlayPresentation({ state, workspaceOpen: true, tab: 'research', pendingConfirmationType: 'research/start', selectedModelMainSlotId: null, nextModelPlacement: null })?.targetKey).toBe('confirmation:confirm');
  });

  it('keeps the starter model card and its fixed destination slot actionable during drag-and-drop', () => {
    const state = { status: 'active', step: 'place-starter-model', resumeOnExit: true } as const;
    const nextModelPlacement = { slotId: 'core-architecture', blockId: 'starter-core' };

    expect(createTutorialOverlayPresentation({ state, workspaceOpen: true, tab: 'model', pendingConfirmationType: null, selectedModelMainSlotId: null, nextModelPlacement })).toMatchObject({
      targetKey: 'model:slot:core-architecture',
      interactionTargetKeys: ['model:slot:core-architecture'],
    });
    expect(createTutorialOverlayPresentation({ state, workspaceOpen: true, tab: 'model', pendingConfirmationType: null, selectedModelMainSlotId: 'core-architecture', nextModelPlacement })).toMatchObject({
      targetKey: 'model:block:starter-core',
      interactionTargetKeys: ['model:block:starter-core', 'model:slot:core-architecture'],
    });
  });

  it('routes researcher hiring through the placed empty desk and its dedicated popup', () => {
    const state = { status: 'active', step: 'hire-researcher', resumeOnExit: true } as const;

    expect(createTutorialOverlayPresentation({ state, workspaceOpen: false, tab: 'facility', pendingConfirmationType: null, selectedModelMainSlotId: null, nextModelPlacement: null, researcherSeatPopupOpen: false, content: TUTORIAL_CONTENT })?.targetKey).toBe('world:research-seat');
    expect(createTutorialOverlayPresentation({ state, workspaceOpen: false, tab: 'facility', pendingConfirmationType: null, selectedModelMainSlotId: null, nextModelPlacement: null, researcherSeatPopupOpen: true, content: TUTORIAL_CONTENT })?.targetKey).toBe('workforce:hire');
  });

  it.each(['purchase-server', 'install-server'] as const)(
    'routes %s through the placed rack and its dedicated popup',
    (step) => {
      const state = { status: 'active', step, resumeOnExit: true } as const;
      const targetPrefix = step === 'purchase-server' ? 'purchase' : 'install';

      expect(createTutorialOverlayPresentation({
        state,
        workspaceOpen: false,
        tab: 'facility',
        pendingConfirmationType: null,
        selectedModelMainSlotId: null,
        nextModelPlacement: null,
        serverDefinitionId: 'beginner-server',
        serverRackPopupOpen: false,
        content: TUTORIAL_CONTENT,
      })?.targetKey).toBe('world:server-rack');
      expect(createTutorialOverlayPresentation({
        state,
        workspaceOpen: false,
        tab: 'facility',
        pendingConfirmationType: null,
        selectedModelMainSlotId: null,
        nextModelPlacement: null,
        serverDefinitionId: 'beginner-server',
        serverRackPopupOpen: true,
        content: TUTORIAL_CONTENT,
      })?.targetKey).toBe(`server:${targetPrefix}:beginner-server`);
    },
  );

  it('rejects a missing content id when an active step needs a content-specific target', () => {
    const state = { status: 'active', step: 'purchase-server', resumeOnExit: true } as const;

    expect(() => createTutorialOverlayPresentation({
      state,
      workspaceOpen: false,
      tab: 'facility',
      pendingConfirmationType: null,
      selectedModelMainSlotId: null,
      nextModelPlacement: null,
      serverRackPopupOpen: true,
    })).toThrow("Missing tutorial content id 'serverDefinitionId'.");
  });

  it('keeps time controls actionable while explaining the research progress bar', () => {
    const state = { status: 'active', step: 'resume-basic-research', resumeOnExit: true } as const;

    expect(createTutorialOverlayPresentation({ state, workspaceOpen: true, tab: 'research', pendingConfirmationType: null, selectedModelMainSlotId: null, nextModelPlacement: null })).toMatchObject({
      targetKey: 'time-controls',
      focusTargetKeys: ['research:progress'],
    });
  });

  it('focuses customer growth and cash before starting the passive server-pressure wait', () => {
    const state = { status: 'active', step: 'resume-customer-growth', resumeOnExit: true } as const;

    expect(createTutorialOverlayPresentation({ state, workspaceOpen: false, tab: 'overview', pendingConfirmationType: null, selectedModelMainSlotId: null, nextModelPlacement: null })).toMatchObject({
      targetKey: 'time-controls',
      focusTargetKeys: ['status:customers', 'status:cash'],
    });
  });

  it('presents the server shortage explanation as a read-only server-usage focus with a next action', () => {
    const state = {
      status: 'active',
      step: 'explain-server-shortage',
      resumeOnExit: true,
    } as const;

    expect(createTutorialOverlayPresentation({
      state,
      workspaceOpen: false,
      tab: 'overview',
      pendingConfirmationType: null,
      selectedModelMainSlotId: null,
      nextModelPlacement: null,
      content: TUTORIAL_CONTENT,
    })).toMatchObject({
      step: 'explain-server-shortage',
      targetKey: null,
      interactionTargetKeys: [],
      focusTargetKeys: ['status:server-usage'],
      showNext: true,
      finish: false,
    });
  });

  it('explains the researcher benefit against the running research before advancing by its named action', () => {
    const state = { status: 'active', step: 'explain-researcher-need', resumeOnExit: true } as const;

    expect(createTutorialOverlayPresentation({
      state,
      workspaceOpen: true,
      tab: 'research',
      pendingConfirmationType: null,
      selectedModelMainSlotId: null,
      nextModelPlacement: null,
      content: TUTORIAL_CONTENT,
    })).toMatchObject({
      targetKey: null,
      interactionTargetKeys: [],
      focusTargetKeys: ['research:progress'],
      nextCommandType: 'tutorial/acknowledge-researcher-need',
    });
  });

  it.each(['resume-next-research-funds', 'resume-research-team-funds'] as const)(
    'keeps time controls actionable and cash visible during %s',
    (step) => {
      const state = { status: 'active', step, resumeOnExit: true } as const;

      expect(createTutorialOverlayPresentation({
        state,
        workspaceOpen: false,
        tab: 'overview',
        pendingConfirmationType: null,
        selectedModelMainSlotId: null,
        nextModelPlacement: null,
        content: TUTORIAL_CONTENT,
      })).toMatchObject({
        targetKey: 'time-controls',
        focusTargetKeys: ['status:cash'],
      });
    },
  );

  it.each(['wait-basic-research', 'wait-server-pressure', 'wait-next-research-funds', 'wait-research-team-funds'] as const)(
    'removes the tutorial layer during the passive %s step',
    (step) => {
      const state = { status: 'active', step, resumeOnExit: true } as const;

      expect(createTutorialOverlayPresentation({
        state,
        workspaceOpen: false,
        tab: 'overview',
        pendingConfirmationType: null,
        selectedModelMainSlotId: null,
        nextModelPlacement: null,
      })).toBeNull();
    },
  );

  it('focuses the customer count without exposing the integrated server-usage bar', () => {
    const target = createTutorialCustomerGrowthTarget(
      { x: 450, y: 10, width: 212, height: 60 },
      { centerY: 54, height: 8 },
    );
    const serverBarTop = 50;

    expect(target.y + target.height + TUTORIAL_SPOTLIGHT_PADDING).toBeLessThanOrEqual(serverBarTop);
  });

  it('builds four input-blocking rectangles around the spotlight without covering it', () => {
    const target = { x: 100, y: 200, width: 80, height: 40 };
    const blockers = createTutorialBlockers({ width: 1280, height: 720 }, target, 8);

    expect(blockers).toHaveLength(4);
    expect(blockers).toEqual([
      { x: 0, y: 0, width: 1280, height: 192 },
      { x: 0, y: 192, width: 92, height: 56 },
      { x: 188, y: 192, width: 1092, height: 56 },
      { x: 0, y: 248, width: 1280, height: 472 },
    ]);
  });

  it('leaves multiple spotlight rectangles visible while blocking the rest of the viewport', () => {
    const targets = [
      { x: 10, y: 10, width: 30, height: 20 },
      { x: 80, y: 60, width: 40, height: 30 },
    ];
    const blockers = createTutorialBlockers({ width: 160, height: 120 }, targets, 0);

    const covers = (x: number, y: number) => blockers.some((blocker) => (
      x >= blocker.x && x < blocker.x + blocker.width && y >= blocker.y && y < blocker.y + blocker.height
    ));
    expect(covers(20, 20)).toBe(false);
    expect(covers(100, 75)).toBe(false);
    expect(covers(60, 40)).toBe(true);
  });

  it('breathes from its resting scale to the expanded scale and back', () => {
    expect(getTutorialSpotlightPulse(0)).toEqual({
      scale: TUTORIAL_SPOTLIGHT_PULSE.minScale,
      alpha: TUTORIAL_SPOTLIGHT_PULSE.minAlpha,
    });
    expect(getTutorialSpotlightPulse(TUTORIAL_SPOTLIGHT_PULSE.cycleMilliseconds / 2)).toEqual({
      scale: TUTORIAL_SPOTLIGHT_PULSE.maxScale,
      alpha: TUTORIAL_SPOTLIGHT_PULSE.maxAlpha,
    });
    expect(getTutorialSpotlightPulse(TUTORIAL_SPOTLIGHT_PULSE.cycleMilliseconds)).toEqual({
      scale: TUTORIAL_SPOTLIGHT_PULSE.minScale,
      alpha: TUTORIAL_SPOTLIGHT_PULSE.minAlpha,
    });
  });
});
