import type { ManagementTab, PrimaryMenuId, DockIconId } from './OverlayUiPresentation';
import type { ModelBlockPlacementPreview, ModelBlockStats } from '../game/domain/ModelGraph';

export type SystemWorkspaceMenu = Exclude<PrimaryMenuId, 'research'>;

export interface SystemWorkspaceMeta {
  readonly menu: SystemWorkspaceMenu;
  readonly icon: DockIconId;
  readonly kicker: string;
  readonly title: string;
  readonly description: string;
}

const SYSTEM_WORKSPACE_META: Readonly<Record<SystemWorkspaceMenu, SystemWorkspaceMeta>> = {
  staff: { menu: 'staff', icon: 'staff-group', kicker: 'PEOPLE WORKSPACE', title: '연구원', description: '연구 인력을 채용하고 좌석 배치와 연구력을 관리하세요.' },
  servers: { menu: 'servers', icon: 'server-rack', kicker: 'COMPUTE WORKSPACE', title: '서버', description: '랙과 서버를 구성하고 회사의 추론 처리량을 확장하세요.' },
  model: { menu: 'model', icon: 'connected-nodes', kicker: 'MODEL WORKSPACE', title: '모델', description: '해금한 블록을 연결하고 서비스 모델의 성능을 설계하세요.' },
  finance: { menu: 'finance', icon: 'bar-chart', kicker: 'FINANCE WORKSPACE', title: '재정', description: '현금 흐름과 프로모션, 계약, 대출을 한곳에서 운영하세요.' },
  facility: { menu: 'facility', icon: 'building', kicker: 'FACILITY WORKSPACE', title: '시설', description: '사무실을 확장하고 장비를 구매·배치·회수하세요.' },
};

export const FINANCE_WORKSPACE_TABS: readonly { readonly tab: Extract<ManagementTab, 'overview' | 'campaign' | 'contracts' | 'loans'>; readonly label: string }[] = [
  { tab: 'overview', label: '운영 요약' },
  { tab: 'campaign', label: '프로모션' },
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

export function createModelBlockCardStatLines(stats: ModelBlockStats, preview: ModelBlockPlacementPreview | null): readonly string[] {
  const line = (prefix: string, values: ModelBlockStats, signed: boolean) => `${prefix} 품${formatStat(values.quality, signed)} · 환${formatStat(values.hallucinationRate, signed)} · 속${formatStat(values.generationSpeed, signed)} · 문${formatStat(values.contextWindow, signed)} · 부${formatStat(values.serverLoad, signed)}`;
  if (preview === null) return [line('기본', stats, false), '호환되는 빈 슬롯 없음'];
  return [line('기본', stats, false), line('장착 후', preview.after, false), line('증감', preview.delta, true)];
}

function formatStat(value: number, signed: boolean): string {
  return signed && value > 0 ? `+${value}` : String(value);
}
