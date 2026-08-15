import Phaser from 'phaser';
import { OFFICE_GAME_RUNTIME_KEY } from '../game/runtime/RegistryKeys';
import { GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../game/config';
import type { OfficeGameDisplayModel, OfficeGameRuntime } from '../game/runtime/OfficeGameRuntime';
import { Button } from '../ui/Button';
import { Panel } from '../ui/Panel';
import {
  MANAGEMENT_CONTENT_START_Y,
  MANAGEMENT_HEADER_Y,
  MANAGEMENT_TAB_FIRST_Y,
  MANAGEMENT_TAB_ROW_GAP,
  MANAGEMENT_VIEWPORT_HEIGHT,
  MANAGEMENT_VIEWPORT_TOP,
  getManagementScrollLimit,
  isManagementControlFullyVisible,
} from './ManagementLayout';
import { captureManagementWheel } from './SceneInputPolicy';
import { shouldStartEndingPresentation } from './EndingPresentation';
import {
  getResearchContentHeight,
  getResearchNodeSectionLabel,
  RESEARCH_ROW_HEIGHT,
  RESEARCH_SECTION_ROW_HEIGHT,
} from './ResearchPresentation';
import { PointerSafeRenderGate } from './PointerSafeRenderGate';

type ManagementTab = 'overview' | 'facility' | 'servers' | 'staff' | 'research' | 'model' | 'campaign' | 'contracts' | 'loans';

/** Placeholder presentation timing only; it has no effect on game-time balance. */
export const ENDING_PLACEHOLDER_DURATION_MS = 1_800;
export const SIMULATION_PULSE_MILLISECONDS = 250;

export class UIScene extends Phaser.Scene {
  private runtime!: OfficeGameRuntime;
  private root?: Phaser.GameObjects.Container;
  private activeFacilityId: string | null = null;
  private tab: ManagementTab = 'overview';
  private selectedObjectLabel = '선택한 대상 없음';
  private selectedItem: { readonly facilityId: string; readonly itemId: string; readonly label: string } | null = null;
  private selectedResearcherId: string | null = null;
  private nextGeneratedId = 1;
  private managementScroll = 0;
  private managementContent?: Phaser.GameObjects.Container;
  private cheatPanelOpen = false;
  private unsubscribe?: () => void;
  private lastRenderedStatus: OfficeGameDisplayModel['status'] | null = null;
  private readonly renderGate = new PointerSafeRenderGate();

  constructor() { super(SCENE_KEYS.ui); }

  create(): void {
    this.runtime = this.registry.get(OFFICE_GAME_RUNTIME_KEY) as OfficeGameRuntime;
    const office = this.scene.get(SCENE_KEYS.office);
    office.events.on('office-selection', (selection: { readonly label: string; readonly facilityId: string; readonly itemId?: string; readonly researcherId?: string }) => {
      this.selectedObjectLabel = selection.label;
      this.selectedItem = selection.itemId === undefined ? null : { facilityId: selection.facilityId, itemId: selection.itemId, label: selection.label };
      this.selectedResearcherId = selection.researcherId ?? null;
      const view = this.runtime.getDisplayModel();
      const item = selection.itemId === undefined ? undefined : view.facilities.flatMap((facility) => facility.placedItems).find((candidate) => candidate.itemId === selection.itemId);
      if (item?.kind === 'server-rack') this.tab = 'servers';
      if (item?.workforceEffect?.type === 'research-seat' || selection.researcherId !== undefined) this.tab = 'staff';
      this.managementScroll = 0;
      this.render();
    });
    this.unsubscribe = this.runtime.subscribe(() => this.render());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.unsubscribe?.());
    this.time.addEvent({
      delay: SIMULATION_PULSE_MILLISECONDS,
      loop: true,
      callback: () => this.runtime.dispatch({ type: 'simulation/advance-real-time', elapsedRealMilliseconds: SIMULATION_PULSE_MILLISECONDS }),
    });
    this.input.on('pointerup', () => {
      if (this.renderGate.release()) this.render();
    });
    this.input.on('wheel', (pointer: Phaser.Input.Pointer, _objects: unknown, _dx: number, dy: number) => {
      if (!captureManagementWheel(this.input, pointer)) return;
      const view = this.runtime.getDisplayModel();
      this.managementScroll = Phaser.Math.Clamp(this.managementScroll + Math.sign(dy) * 48, 0, getManagementScrollLimit(this.managementContentHeight(view)));
      this.render();
    });
    this.render();
  }

  private render(): void {
    if (!this.renderGate.request(this.input.activePointer.primaryDown)) return;
    const view = this.runtime.getDisplayModel();
    const shouldStartEnding = shouldStartEndingPresentation(this.lastRenderedStatus, view.status);
    if (view.status === 'ending' && !shouldStartEnding) return;
    this.lastRenderedStatus = view.status;
    this.root?.destroy(true);
    const root = this.add.container(0, 0).setScrollFactor(0);
    this.root = root;
    if (view.status === 'ending') {
      this.renderEnding(root);
      return;
    }
    if (view.status === 'completed' || view.status === 'bankrupt') {
      this.renderTerminalState(root, view.status);
      return;
    }
    if (!view.facilities.some((facility) => facility.id === this.activeFacilityId)) this.activeFacilityId = view.facilities[0]?.id ?? null;
    this.renderTopBar(root, view);
    this.renderFacilityList(root, view);
    this.renderManager(root, view);
    if (view.developmentCheatsEnabled) this.renderCheatMenu(root, view);
    if (view.pendingConfirmation !== null) this.renderConfirmation(root, view);
  }

  private renderEnding(root: Phaser.GameObjects.Container): void {
    root.add(this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x07111c, 0.98).setInteractive());
    const glow = this.add.circle(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 40, 84, 0x4ee2c0, 0.22).setScale(0.2).setAlpha(0);
    const title = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 45, '특이점에 도달했습니다', {
      fontFamily: 'system-ui, sans-serif', fontSize: '36px', color: '#c9fff3', fontStyle: 'bold', align: 'center',
    }).setOrigin(0.5).setAlpha(0);
    const subtitle = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 25, '회사의 연구가 새로운 경계를 열었습니다.', {
      fontFamily: 'system-ui, sans-serif', fontSize: '17px', color: '#b7cae0', align: 'center',
    }).setOrigin(0.5).setAlpha(0);
    root.add([glow, title, subtitle]);
    this.tweens.add({
      targets: glow,
      alpha: 0.8,
      scale: 3.4,
      duration: ENDING_PLACEHOLDER_DURATION_MS,
      ease: 'Cubic.easeOut',
    });
    this.tweens.add({
      targets: [title, subtitle],
      alpha: 1,
      duration: ENDING_PLACEHOLDER_DURATION_MS,
      ease: 'Sine.easeInOut',
      onComplete: () => this.runtime.dispatch({ type: 'ending/complete' }),
    });
  }

  private renderTerminalState(root: Phaser.GameObjects.Container, status: 'completed' | 'bankrupt'): void {
    root.add(this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x07111c, 0.98).setInteractive());
    const title = status === 'completed' ? '정상 완료' : '파산';
    const description = status === 'completed' ? '특이점 연구를 완료했습니다.' : '회사를 더 이상 운영할 수 없습니다.';
    root.add(this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 25, title, {
      fontFamily: 'system-ui, sans-serif', fontSize: '38px', color: status === 'completed' ? '#c9fff3' : '#ffbdc6', fontStyle: 'bold', align: 'center',
    }).setOrigin(0.5));
    root.add(this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 30, description, {
      fontFamily: 'system-ui, sans-serif', fontSize: '17px', color: '#b7cae0', align: 'center',
    }).setOrigin(0.5));
  }

  private renderTopBar(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel): void {
    const panel = new Panel(this, GAME_WIDTH / 2, 27, GAME_WIDTH - 12, 48, 0.96);
    root.add(panel);
    root.add(this.text(18, 15, `현금  ${view.cash.toLocaleString()} C`, 17, '#b9f6d6'));
    root.add(this.text(235, 15, `${view.dateTime.year}-${String(view.dateTime.month).padStart(2, '0')}-${String(view.dateTime.day).padStart(2, '0')} ${String(view.dateTime.hour).padStart(2, '0')}:00`, 15));
    root.add(this.text(520, 15, `고객 ${Math.floor(view.customers.customerCount)} · 신뢰 ${view.customers.trust.toFixed(1)} · 서버 ${view.server.totalCapacityPerDay}/일`, 14));
    this.button(root, 1010, 27, '정지', () => this.runtime.dispatch({ type: 'time/pause' }), view.speed === 0 ? 'accent' : 'normal', 58);
    ([1, 2, 3] as const).forEach((speed, index) => this.button(root, 1075 + index * 58, 27, `${speed}×`, () => this.runtime.dispatch({ type: 'time/set-speed', speed }), view.speed === speed ? 'accent' : 'normal', 52));
  }

  private renderFacilityList(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel): void {
    const panel = new Panel(this, 122, 353, 232, 650);
    root.add(panel);
    root.add(this.text(20, 72, '시설 목록', 18, '#d6eaff'));
    let y = 110;
    for (const facility of view.facilities) {
      this.button(root, 122, y, facility.label, () => this.selectFacility(facility.id), facility.id === this.activeFacilityId ? 'accent' : 'normal', 190);
      y += 39;
    }
    root.add(this.text(20, y + 12, '선택', 13, '#92aec7'));
    root.add(this.text(20, y + 34, this.selectedObjectLabel, 13));
    root.add(this.text(20, 590, '조작', 13, '#92aec7'));
    root.add(this.text(20, 612, '휠: 확대/축소\n중간 버튼 드래그: 이동\n가구 배치 중 R: 90° 회전\n인벤토리 물건: 타일 클릭 배치', 12, '#d4e4f1'));
  }

  private renderManager(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel): void {
    const panel = new Panel(this, 1108, 380, 330, 630);
    root.add(panel);
    const tabs: readonly ManagementTab[] = ['overview', 'facility', 'servers', 'staff', 'research', 'model', 'campaign', 'contracts', 'loans'];
    const tabLabels: Record<ManagementTab, string> = { overview: '현황', facility: '시설', servers: '서버', staff: '직원', research: '연구', model: '모델', campaign: '홍보', contracts: '계약', loans: '대출' };
    tabs.forEach((tab, index) => this.button(root, 992 + (index % 3) * 114, MANAGEMENT_TAB_FIRST_Y + Math.floor(index / 3) * MANAGEMENT_TAB_ROW_GAP, tabLabels[tab], () => { this.tab = tab; this.managementScroll = 0; this.render(); }, this.tab === tab ? 'accent' : 'normal', 104, 26));
    root.add(this.text(962, MANAGEMENT_HEADER_Y, tabLabels[this.tab], 19, '#d6eaff'));
    const clip = this.add.graphics();
    clip.fillRect(946, MANAGEMENT_VIEWPORT_TOP, 324, MANAGEMENT_VIEWPORT_HEIGHT).setVisible(false);
    root.add(clip);
    const content = this.add.container(0, 0).setMask(new Phaser.Display.Masks.GeometryMask(this, clip));
    this.managementContent = content;
    root.add(content);
    const contentY = MANAGEMENT_CONTENT_START_Y - this.managementScroll;
    switch (this.tab) {
      case 'overview': this.overview(content, view, contentY); break;
      case 'facility': this.facility(content, view, contentY); break;
      case 'servers': this.servers(content, view, contentY); break;
      case 'staff': this.staff(content, view, contentY); break;
      case 'research': this.research(content, view, contentY); break;
      case 'model': this.model(content, view, contentY); break;
      case 'campaign': this.campaign(content, view, contentY); break;
      case 'contracts': this.contracts(content, view, contentY); break;
      case 'loans': this.loans(content, view, contentY); break;
    }
  }

  private overview(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel, y: number): void {
    const activeResearch = view.research.progress === null ? '없음' : `${view.research.progress.researchLabel} ${view.research.progress.progress}/${view.research.progress.requiredResearchPoints}`;
    const overload = view.customers.overload.stage;
    const upkeepRisk = view.cash < view.economy.nextMonthlyUpkeep.amount.total ? '\n경고: 다음 유지비를 낼 현금이 부족합니다.' : '';
    root.add(this.text(962, y, `고객 ${Math.floor(view.customers.customerCount)}\n요청 ${view.customers.lastDemandRequestsPerDay.toFixed(1)} / 처리 ${view.customers.lastProcessedRequestsPerDay.toFixed(1)}\n매출 ${view.customers.lastRevenuePerDay.toFixed(1)} C\n과부하 ${overload}\n연구력 ${view.workforce.totalResearchPower}\n진행 연구 ${activeResearch}\n다음 유지비 ${view.economy.nextMonthlyUpkeep.amount.total} C${upkeepRisk}`, 14));
    const loanRisk = view.loanMaturityRisks
      .map((risk) => `${risk.date.year}-${risk.date.month}-${risk.date.day} 만기, ${risk.shortfall} C 부족`)
      .join('\n');
    root.add(this.text(962, y + 190, `활성 캠페인: ${view.campaign.active?.campaignId ?? '없음'}\n활성 계약: ${view.contracts.active?.contractId ?? '없음'}\n대출: ${view.economy.activeLoans.length}건${loanRisk === '' ? '' : `\n만기 파산 위험:\n${loanRisk}`}`, 14, loanRisk === '' ? '#b7cae0' : '#ffbdc6'));
  }

  private facility(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel, y: number): void {
    root.add(this.text(962, y, '계약 가능한 시설', 14, '#b7cae0'));
    let cursor = y + 28;
    for (const template of view.facilityTemplates.filter((item) => item.contractCost !== null)) {
      this.button(root, 1026, cursor, `${template.label} · ${template.contractCost}C`, () => this.runtime.dispatch({ type: 'facility/contract', facilityDefinitionId: template.id, facilityId: `${template.id}-${this.nextGeneratedId++}` }), 'normal', 252);
      cursor += 34;
    }
    for (const facility of view.facilities.filter((item) => item.releasable)) {
      this.button(root, 1026, cursor, `해지: ${facility.label}`, () => this.runtime.dispatch({ type: 'facility/release', facilityId: facility.id }), 'danger', 252);
      cursor += 34;
    }
    root.add(this.text(962, cursor + 10, '구매 / 배치', 14, '#b7cae0'));
    cursor += 38;
    for (const item of view.purchasableItems) {
      this.button(root, 1026, cursor, `${item.label} ${item.cost}C`, () => this.runtime.dispatch({ type: 'facility/purchase-item', definitionId: item.definitionId, itemId: `${item.definitionId}-${this.nextGeneratedId++}` }), 'normal', 252);
      cursor += 32;
    }
    for (const item of view.inventory.filter((item) => item.footprint !== undefined)) {
      this.button(root, 1026, cursor, `배치: ${item.label}`, () => this.selectPlacement(item.id), 'accent', 252);
      cursor += 32;
    }
    if (this.selectedItem !== null) {
      this.button(root, 1026, cursor, `이동: ${this.selectedItem.label}`, () => this.selectMove(this.selectedItem!.itemId), 'accent', 252);
      cursor += 32;
      this.button(root, 1026, cursor, `회수: ${this.selectedItem.label}`, () => this.runtime.dispatch({ type: 'facility/remove-item', facilityId: this.selectedItem!.facilityId, itemId: this.selectedItem!.itemId }), 'danger', 252);
    }
    cursor += 34;
    for (const item of view.inventory) {
      this.button(root, 1026, cursor, `판매: ${item.label}`, () => this.runtime.dispatch({ type: 'facility/sell-item', itemId: item.id }), 'danger', 252);
      cursor += 32;
    }
  }

  private servers(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel, y: number): void {
    root.add(this.text(962, y, `전사 가용량 ${view.server.totalCapacityPerDay}/일 · 개인 PC ${view.server.personalPcCapacityPerDay}/일`, 13));
    let cursor = y + 32;
    root.add(this.text(962, cursor, '랙 구매 · 구매 후 시설 타일에 배치', 12, '#b7cae0'));
    cursor += 27;
    for (const rack of view.server.rackTemplates) {
      this.button(root, 1026, cursor, `${rack.label} ${rack.cost}C · ${rack.totalU}U · ${rack.footprint.width}×${rack.footprint.height}`, () => this.runtime.dispatch({ type: 'facility/purchase-item', definitionId: rack.definitionId, itemId: `${rack.definitionId}-${this.nextGeneratedId++}` }), 'normal', 252);
      cursor += 32;
    }
    root.add(this.text(962, cursor + 2, '서버 구매 · 랙 U 안에 설치', 12, '#b7cae0'));
    cursor += 31;
    for (const server of view.server.serverTemplates) {
      this.button(root, 1026, cursor, `${server.label} ${server.cost}C · ${server.requiredU}U · +${server.capacityPerDay}/일`, () => this.runtime.dispatch({ type: 'facility/purchase-item', definitionId: server.definitionId, itemId: `${server.definitionId}-${this.nextGeneratedId++}` }), 'normal', 252);
      root.add(this.text(962, cursor + 15, `전기 ${server.monthlyElectricity}C/월`, 10, '#9fb8cf'));
      cursor += 43;
    }
    const inventoryRacks = view.inventory.filter((item) => item.kind === 'server-rack');
    if (inventoryRacks.length > 0) {
      root.add(this.text(962, cursor + 2, `보유 랙 배치 · 현재 시설: ${this.activeFacilityId}`, 12, '#b7cae0'));
      cursor += 30;
      for (const rack of inventoryRacks) {
        this.button(root, 1026, cursor, `배치: ${rack.label}`, () => this.selectPlacement(rack.id), 'accent', 252);
        cursor += 32;
      }
    }
    root.add(this.text(962, cursor + 2, '설치된 랙', 12, '#b7cae0'));
    cursor += 28;
    for (const rack of view.server.racks) {
      root.add(this.text(962, cursor, `${rack.itemId} (${rack.facilityId}) · ${rack.usedU}/${rack.totalU}U`, 12, rack.itemId === this.selectedItem?.itemId ? '#b9f6d6' : '#e6f0f8'));
      cursor += 20;
    }
    const selectedRack = this.selectedItem === null ? undefined : view.server.racks.find((rack) => rack.itemId === this.selectedItem?.itemId);
    const firstRack = selectedRack ?? view.server.racks[0];
    if (selectedRack !== undefined) { root.add(this.text(962, cursor, `설치 대상: ${selectedRack.itemId}`, 12, '#b9f6d6')); cursor += 18; }
    for (const server of view.inventory.filter((item) => item.kind === 'server')) {
      this.button(root, 1026, cursor + 12, firstRack === undefined ? `먼저 랙 배치: ${server.label}` : `설치: ${server.label} → ${firstRack.itemId}`, () => firstRack === undefined ? undefined : this.runtime.dispatch({ type: 'server/install', serverItemId: server.id, rackItemId: firstRack.itemId }), 'accent', 252);
      cursor += 34;
    }
    for (const installed of view.server.installed.filter((item) => selectedRack === undefined || item.rackItemId === selectedRack.itemId)) {
      this.button(root, 1026, cursor + 12, `제거: ${installed.serverItemId}`, () => this.runtime.dispatch({ type: 'server/remove', serverItemId: installed.serverItemId }), 'danger', 252);
      cursor += 34;
    }
  }

  private staff(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel, y: number): void {
    root.add(this.text(962, y, `연구력 ${view.workforce.totalResearchPower} · 고용 ${view.workforce.researchers.length}/${view.workforce.hiringCapacity}\n리롤까지 ${Math.max(0, view.workforce.nextRerollAtElapsedGameHours - view.elapsedGameHours)}시간`, 14));
    this.button(root, 1026, y + 34, '모집 후보 리롤', () => this.runtime.dispatch({ type: 'workforce/reroll' }), 'normal', 252);
    let cursor = y + 82;
    for (const candidate of view.workforce.candidates) {
      this.button(root, 1026, cursor, `고용 R${candidate.rank} · ${candidate.researchPower}력 · ${candidate.monthlySalary}C/월`, () => this.runtime.dispatch({ type: 'workforce/hire', candidateId: candidate.id, researcherId: `researcher-${this.nextGeneratedId++}` }), 'accent', 252);
      cursor += 34;
    }
    const selectedSeat = this.selectedItem === null ? undefined : view.facilities.flatMap((facility) => facility.placedItems).find((item) => item.itemId === this.selectedItem?.itemId && item.workforceEffect?.type === 'research-seat');
    const firstSeat = selectedSeat ?? view.facilities.flatMap((facility) => facility.placedItems).find((item) => item.workforceEffect?.type === 'research-seat');
    if (selectedSeat !== undefined) root.add(this.text(962, cursor, `선택한 좌석: ${selectedSeat.itemId}`, 12, '#b9f6d6'));
    cursor += selectedSeat === undefined ? 0 : 18;
    for (const researcher of view.workforce.researchers.filter((item) => this.selectedResearcherId === null || item.id === this.selectedResearcherId)) {
      root.add(this.text(962, cursor, `${researcher.id} R${researcher.rank} · 연구력 ${researcher.researchPower} · 급여 ${researcher.monthlySalary}C\n${researcher.assignment === null ? '미배치' : `좌석 ${researcher.assignment.seatItemId}`}`, 12, researcher.id === this.selectedResearcherId ? '#b9f6d6' : '#e6f0f8'));
      this.button(root, 1072, cursor + 22, '해고', () => this.runtime.dispatch({ type: 'workforce/dismiss', researcherId: researcher.id }), 'danger', 72, 24);
      if (researcher.assignment === null && firstSeat !== undefined) this.button(root, 993, cursor + 22, '좌석 배치', () => this.runtime.dispatch({ type: 'workforce/assign-seat', researcherId: researcher.id, seatItemId: firstSeat.itemId }), 'normal', 80, 24);
      if (researcher.assignment !== null) this.button(root, 993, cursor + 22, '좌석 해제', () => this.runtime.dispatch({ type: 'workforce/unassign-seat', researcherId: researcher.id }), 'normal', 80, 24);
      cursor += 52;
    }
  }

  private research(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel, y: number): void {
    let cursor = y;
    for (const node of view.research.tree) {
      const sectionLabel = getResearchNodeSectionLabel(node);
      const sectionLine = sectionLabel === null ? '' : `[${sectionLabel}]\n`;
      root.add(this.text(962, cursor, `${sectionLine}${node.label}\n${node.status} · ${node.requiredResearchPoints} RP`, 12));
      if (node.status === 'available') this.button(root, 1130, cursor + (sectionLabel === null ? 12 : 20), '시작', () => this.runtime.dispatch({ type: 'research/start', researchId: node.id }), 'accent', 68, 24);
      cursor += sectionLabel === null ? RESEARCH_ROW_HEIGHT : RESEARCH_SECTION_ROW_HEIGHT;
    }
    if (view.research.progress !== null) root.add(this.text(962, cursor + 8, `진행 ${view.research.progress.progress}/${view.research.progress.requiredResearchPoints}\nETA ${view.research.progress.estimatedRemainingGameHours ?? '—'}시간`, 13, '#b9f6d6'));
  }

  private model(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel, y: number): void {
    let cursor = y;
    const performance = view.model.editing.performance;
    root.add(this.text(962, cursor, `편집 성능: Q ${performance.quality} · 환각 ${performance.hallucinationRate} · 속도 ${performance.generationSpeed} · 문맥 ${performance.contextWindow} · 부하 ${performance.serverLoad}`, 11, '#b9f6d6'));
    cursor += 28;
    for (const slot of view.model.editing.slots) {
      root.add(this.text(962, cursor, `${slot.label}: ${slot.blockId ?? '비어 있음'}`, 12));
      if (slot.blockId !== null) this.button(root, 1170, cursor + 8, '제거', () => this.runtime.dispatch({ type: 'model/remove-block', slotId: slot.id }), 'danger', 52, 20);
      cursor += 24;
    }
    cursor += 12;
    for (const block of view.model.availableBlocks) {
      this.button(root, 1026, cursor, `장착: ${block.label}`, () => {
        const target = view.model.editing.slots.find((slot) => slot.blockId === null && (block.kind === 'socket-enhancement' ? slot.kind === 'socket' : block.compatibleSlotIds.includes(slot.id)));
        if (target !== undefined) this.runtime.dispatch({ type: 'model/place-block', blockId: block.id, slotId: target.id });
      }, 'normal', 252);
      root.add(this.text(962, cursor + 15, `Q ${block.stats.quality} · 환각 ${block.stats.hallucinationRate} · 속도 ${block.stats.generationSpeed} · 문맥 ${block.stats.contextWindow} · 부하 ${block.stats.serverLoad}`, 10, '#9fb8cf'));
      cursor += 43;
    }
    this.button(root, 1026, cursor + 8, '변경 적용', () => this.runtime.dispatch({ type: 'model/apply' }), 'accent', 252);
  }

  private campaign(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel, y: number): void {
    root.add(this.text(962, y, `활성: ${view.campaign.active?.campaignId ?? '없음'} · 보너스 ${view.campaign.bonus}`, 14));
    let cursor = y + 34;
    for (const campaign of view.campaign.templates) { this.button(root, 1026, cursor, `${campaign.label} (+${campaign.promotionBonus})`, () => this.runtime.dispatch({ type: 'campaign/start', campaignId: campaign.id }), 'accent', 252); cursor += 34; }
    this.button(root, 1026, cursor + 6, '활성 캠페인 취소', () => this.runtime.dispatch({ type: 'campaign/cancel' }), 'danger', 252);
  }

  private contracts(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel, y: number): void {
    root.add(this.text(962, y, `활성: ${view.contracts.active?.contractId ?? '없음'}`, 14));
    let cursor = y + 34;
    for (const id of view.contracts.boardIds) {
      const contract = view.contracts.templates.find((candidate) => candidate.id === id);
      if (contract === undefined) continue;
      this.button(root, 1026, cursor, `${contract.label}`, () => this.runtime.dispatch({ type: 'contract/start', contractId: contract.id }), 'normal', 252);
      cursor += 34;
    }
  }

  private loans(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel, y: number): void {
    let cursor = y;
    for (const productId of view.economy.availableLoanProductIds) {
      this.button(root, 1026, cursor, `${productId} 대출`, () => this.runtime.dispatch({ type: 'loan/take', productId }), 'accent', 252);
      cursor += 34;
    }
    for (const loan of view.economy.activeLoans) {
      if (loan.repaymentAvailable) {
        this.button(root, 1026, cursor, `${loan.productId} 상환 ${loan.principal}C`, () => this.runtime.dispatch({ type: 'loan/repay', productId: loan.productId }), 'danger', 252);
      } else {
        root.add(this.text(962, cursor - 8, `${loan.productId} 상환 대기 · ${loan.earliestRepaymentDate.year}-${loan.earliestRepaymentDate.month}-${loan.earliestRepaymentDate.day}부터`, 12, '#9fb8cf'));
      }
      cursor += 34;
    }
    root.add(this.text(962, cursor + 16, `다음 유지비 ${view.economy.nextMonthlyUpkeep.amount.total} C\n${view.economy.nextMonthlyUpkeep.date.year}-${view.economy.nextMonthlyUpkeep.date.month}-${view.economy.nextMonthlyUpkeep.date.day}`, 13, '#b7cae0'));
  }

  private renderConfirmation(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel): void {
    const panel = new Panel(this, GAME_WIDTH / 2, GAME_HEIGHT / 2, 430, 130, 0.98);
    root.add(panel);
    const contractRisk = view.pendingBreaksCompanyContract;
    root.add(this.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 45, contractRisk ? '계약 조건을 깨면 활성 기업 계약이 즉시 실패합니다.' : '확인이 필요한 행동입니다. 계속하면 해당 변경이 적용됩니다.', 15, '#fff0bc').setOrigin(0.5));
    root.add(this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 16, view.confirmationDetails.join('\n'), { fontFamily: 'system-ui, sans-serif', fontSize: '12px', color: '#d8e8f6', align: 'center' }).setOrigin(0.5));
    this.button(root, GAME_WIDTH / 2 - 68, GAME_HEIGHT / 2 + 22, '확인', () => this.runtime.confirmPending(), 'danger', 110);
    this.button(root, GAME_WIDTH / 2 + 68, GAME_HEIGHT / 2 + 22, '취소', () => this.runtime.cancelPending(), 'normal', 110);
    root.add(this.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 52, `대상: ${view.pendingConfirmation?.type ?? ''}`, 11, '#c6d9ec').setOrigin(0.5));
  }

  private renderCheatMenu(root: Phaser.GameObjects.Container, view: OfficeGameDisplayModel): void {
    this.button(root, 834, 698, '치트 메뉴', () => { this.cheatPanelOpen = !this.cheatPanelOpen; this.render(); }, 'danger', 112, 28);
    if (!this.cheatPanelOpen) return;
    const panel = new Panel(this, 820, 575, 250, 190, 0.98);
    root.add(panel);
    root.add(this.text(710, 498, '개발용 치트 메뉴', 17, '#fff0bc'));
    root.add(this.text(710, 527, `현재 현금: ${view.cash.toLocaleString()} C`, 13));
    root.add(this.text(710, 552, '돈 추가', 14, '#d6eaff'));
    this.button(root, 753, 586, '+1,000 C', () => this.runtime.dispatch({ type: 'cheat/add-cash', amount: 1_000 }), 'accent', 100, 28);
    this.button(root, 872, 586, '+10,000 C', () => this.runtime.dispatch({ type: 'cheat/add-cash', amount: 10_000 }), 'accent', 110, 28);
    this.button(root, 820, 626, '닫기', () => { this.cheatPanelOpen = false; this.render(); }, 'normal', 80, 26);
  }

  private selectFacility(id: string): void { this.activeFacilityId = id; this.managementScroll = 0; this.scene.get(SCENE_KEYS.office).events.emit('facility-select', id); this.render(); }
  private selectPlacement(itemId: string): void { this.scene.get(SCENE_KEYS.office).events.emit('placement-select', { mode: 'place', itemId }); }
  private selectMove(itemId: string): void { this.scene.get(SCENE_KEYS.office).events.emit('placement-select', { mode: 'move', itemId }); }
  private button(root: Phaser.GameObjects.Container, x: number, y: number, label: string, onClick: () => void, tone: 'normal' | 'accent' | 'danger', width = 100, height = 28): void {
    const isContentButton = root === this.managementContent;
    const visible = !isContentButton || isManagementControlFullyVisible(y, height);
    root.add(new Button(this, x, y, { label, onClick, tone, width, height, enabled: visible }));
  }
  private managementContentHeight(view: OfficeGameDisplayModel): number {
    switch (this.tab) {
      case 'facility': return 150 + view.facilityTemplates.length * 34 + view.facilities.length * 34 + view.purchasableItems.length * 32 + view.inventory.filter((item) => item.footprint !== undefined).length * 32 + view.inventory.length * 32 + 110;
      case 'servers': return 180 + view.server.rackTemplates.length * 32 + view.server.serverTemplates.length * 43 + view.inventory.filter((item) => item.kind === 'server-rack').length * 32 + view.server.racks.length * 20 + view.inventory.filter((item) => item.kind === 'server').length * 34 + view.server.installed.length * 34;
      case 'staff': return 140 + view.workforce.candidates.length * 34 + view.workforce.researchers.length * 52;
      case 'research': return getResearchContentHeight(view.research.tree, view.research.progress !== null);
      case 'model': return 170 + view.model.editing.slots.length * 24 + view.model.availableBlocks.length * 43;
      case 'campaign': return 100 + view.campaign.templates.length * 34;
      case 'contracts': return 80 + view.contracts.boardIds.length * 34;
      case 'loans': return 100 + (view.economy.availableLoanProductIds.length + view.economy.activeLoans.length) * 34;
      default: return 360;
    }
  }
  private text(x: number, y: number, value: string, size: number, color = '#e6f0f8'): Phaser.GameObjects.Text { return this.add.text(x, y, value, { fontFamily: 'system-ui, sans-serif', fontSize: `${size}px`, color, lineSpacing: 4, wordWrap: { width: 286 } }); }
}
