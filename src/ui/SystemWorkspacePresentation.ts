import type { ManagementTab, PrimaryMenuId, DockIconId } from './OverlayUiPresentation';
import type { ModelBlockPlacementPreview, ModelBlockStats, ModelPerformanceDisplay } from '../game/domain/ModelGraph';

export type SystemWorkspaceMenu = Exclude<PrimaryMenuId, 'research'>;

export interface SystemWorkspaceMeta {
  readonly menu: SystemWorkspaceMenu;
  readonly icon: DockIconId;
  readonly title: string;
}

const SYSTEM_WORKSPACE_META: Readonly<Record<SystemWorkspaceMenu, SystemWorkspaceMeta>> = {
  staff: { menu: 'staff', icon: 'staff-group', title: '연구원' },
  model: { menu: 'model', icon: 'connected-nodes', title: '모델' },
  finance: { menu: 'finance', icon: 'bar-chart', title: '재정' },
  facility: { menu: 'facility', icon: 'building', title: '시설' },
};

export const FINANCE_WORKSPACE_TABS: readonly { readonly tab: Extract<ManagementTab, 'overview' | 'campaign' | 'contracts' | 'loans'>; readonly label: string }[] = [
  { tab: 'overview', label: '운영 요약' },
  { tab: 'campaign', label: '홍보' },
  { tab: 'contracts', label: '기업 계약' },
  { tab: 'loans', label: '대출' },
];

export function getSystemWorkspaceMeta(menu: SystemWorkspaceMenu): SystemWorkspaceMeta {
  return SYSTEM_WORKSPACE_META[menu];
}

export function getOverloadStageLabel(stage: string): string {
  if (stage === 'normal') return '정상';
  if (stage === 'response-delay') return '응답 지연';
  if (stage === 'outage') return '서비스 중단';
  return '부하 경고';
}

export interface WorkforceRerollAction {
  readonly label: '후보 다시 찾기';
  readonly subLabel: string;
  readonly enabled: boolean;
}

export function getWorkforceRerollAction(
  elapsedGameHours: number,
  nextRerollAtElapsedGameHours: number,
): WorkforceRerollAction {
  const remainingGameHours = Math.max(0, Math.ceil(nextRerollAtElapsedGameHours - elapsedGameHours));
  return {
    label: '후보 다시 찾기',
    subLabel: `${remainingGameHours}시간`,
    enabled: remainingGameHours === 0,
  };
}

export type FacilityTemplateAction =
  | { readonly kind: 'contract'; readonly label: '계약'; readonly enabled: true }
  | { readonly kind: 'select'; readonly label: '보기'; readonly enabled: true; readonly facilityId: string }
  | { readonly kind: 'selected'; readonly label: '선택됨'; readonly enabled: false; readonly facilityId: string };

export function getFacilityTemplateAction(
  templateId: string,
  facilities: readonly { readonly id: string; readonly definitionId: string }[],
  activeFacilityId: string | null,
): FacilityTemplateAction {
  const owned = facilities.find((facility) => facility.definitionId === templateId);
  if (owned === undefined) return { kind: 'contract', label: '계약', enabled: true };
  return owned.id === activeFacilityId
    ? { kind: 'selected', label: '선택됨', enabled: false, facilityId: owned.id }
    : { kind: 'select', label: '보기', enabled: true, facilityId: owned.id };
}

export function createFacilityLeaseLines(monthlyRent: number, contractCost: number | null): readonly [string, string] {
  return [
    `월세 ${monthlyRent.toLocaleString()} C`,
    contractCost === null ? '기본 시설' : `계약 ${contractCost.toLocaleString()} C`,
  ];
}

export function createRecruitmentCandidateStatLines(candidate: { readonly researchPower: number; readonly monthlySalary: number }): readonly [string, string] {
  return [
    `연구력 ${candidate.researchPower} RP`,
    `월 급여 ${candidate.monthlySalary.toLocaleString()} C`,
  ];
}

export function createModelBlockCardStatLines(stats: ModelBlockStats, preview: ModelBlockPlacementPreview | null): readonly string[] {
  const directLine = (prefix: string, values: ModelBlockStats, signed: boolean) => `${prefix} 품${formatStat(values.quality, signed)} · 환${formatStat(values.hallucinationRate, signed)} · 속${formatStat(values.generationSpeed, signed)} · 문${formatStat(values.contextWindow, signed)}`;
  const performanceLine = (prefix: string, values: ModelPerformanceDisplay, signed: boolean) => `${directLine(prefix, values, signed)} · 부담${formatStat(values.serverBurden, signed)}`;
  if (preview === null) return [directLine('기본', stats, false), '호환되는 빈 슬롯 없음'];
  return [directLine('기본', stats, false), performanceLine('장착 후', preview.after, false), performanceLine('증감', preview.delta, true)];
}

function formatStat(value: number, signed: boolean): string {
  return signed && value > 0 ? `+${value}` : String(value);
}
