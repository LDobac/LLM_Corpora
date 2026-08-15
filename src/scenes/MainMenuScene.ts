import Phaser from 'phaser';
import { resolveAssetResolution, type RuntimeAssetResolution } from '../game/assets/RuntimeAssetContract';
import { GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../game/config';
import type { SaveSlotId } from '../game/domain/SaveSlots';
import type { SaveRepository } from '../game/persistence/SaveRepository';
import { createMainMenuRuntime, type MainMenuDisplayModel, type MainMenuRuntime } from '../game/runtime/MainMenuRuntime';
import { createSlotBoundOfficeGameRuntime } from '../game/runtime/SlotBoundOfficeGameRuntime';
import {
  ACTIVE_SAVE_SLOT_KEY,
  OFFICE_GAME_RUNTIME_KEY,
  RUNTIME_ASSET_RESOLUTION_KEY,
  SAVE_REPOSITORY_KEY,
} from '../game/runtime/RegistryKeys';
import { Button } from '../ui/Button';
import { UI_THEME } from '../ui/UiTheme';
import {
  getAssetQualityOptions,
  getMainMenuCredits,
  getMainMenuProjectName,
  getSaveSlotLabel,
  isSaveSlotSelectable,
} from './MainMenuPresentation';
import {
  MONITOR_STATIC_REFRESH_MS,
  createMonitorEntryPresentation,
  createMonitorScanlinePresentation,
  createMonitorStaticSequence,
  getMonitorRoomAsset,
  getMonitorScreenGeometry,
  type MonitorRectangle,
  type MonitorStaticSequence,
} from './MonitorPresentation';
import { addRuntimeAssetDiagnosticBanner } from './RuntimeAssetDiagnosticBanner';

const MENU_BUTTON_WIDTH = 320;
const CONTENT_CENTER_X = GAME_WIDTH / 2;
const CONTENT_LEFT_X = 240;
const CONTENT_RIGHT_X = 1_040;
const FONT_FAMILY = 'system-ui, sans-serif';

export class MainMenuScene extends Phaser.Scene {
  private menu!: MainMenuRuntime;
  private root?: Phaser.GameObjects.Container;
  private interfaceLayer?: Phaser.GameObjects.Container;
  private staticGraphics?: Phaser.GameObjects.Graphics;
  private staticTimer?: Phaser.Time.TimerEvent;
  private staticSequence?: MonitorStaticSequence;
  private entrySettleTimer?: Phaser.Time.TimerEvent;
  private unsubscribe?: () => void;
  private staticSeed = 0;
  private entryTransitionActive = false;

  constructor() {
    super(SCENE_KEYS.mainMenu);
  }

  create(): void {
    this.entryTransitionActive = false;
    this.staticSeed = 0;
    this.input.enabled = true;
    const repository = this.registry.get(SAVE_REPOSITORY_KEY) as SaveRepository;
    this.menu = createMainMenuRuntime(repository, {
      clock: { now: Date.now },
      random: { next: Math.random },
    });
    this.unsubscribe = this.menu.subscribe(() => this.render());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.dispose());
    this.render();
  }

  private dispose(): void {
    this.unsubscribe?.();
    this.unsubscribe = undefined;
    const staticGraphics = this.staticGraphics;
    this.entrySettleTimer?.remove(false);
    this.entrySettleTimer = undefined;
    if (this.root !== undefined) this.tweens.killTweensOf(this.root);
    if (this.interfaceLayer !== undefined) this.tweens.killTweensOf(this.interfaceLayer);
    if (staticGraphics !== undefined) this.tweens.killTweensOf(staticGraphics);
    this.stopStaticTimer();
    this.entryTransitionActive = false;
    this.input.enabled = true;
    this.root = undefined;
    this.interfaceLayer = undefined;
    this.staticGraphics = undefined;
  }

  private render(): void {
    if (this.entryTransitionActive) return;
    this.stopStaticTimer();
    this.root?.destroy(true);

    const root = this.add.container(0, 0);
    const screen = getMonitorScreenGeometry(GAME_WIDTH, GAME_HEIGHT);
    this.root = root;
    this.renderMonitorRoom(root, screen.aperture);

    const interfaceLayer = this.add.container(0, 0);
    this.interfaceLayer = interfaceLayer;
    root.add(interfaceLayer);
    this.renderMonitorHeader(interfaceLayer);

    const view = this.menu.getDisplayModel();
    switch (view.screen) {
      case 'main': this.renderMain(interfaceLayer); break;
      case 'slots': this.renderSlots(interfaceLayer, view); break;
      case 'options': this.renderOptions(interfaceLayer); break;
      case 'credits': this.renderCredits(interfaceLayer); break;
    }

    this.renderMonitorGlass(root, screen.aperture);
    this.startStatic(root, screen.aperture);
    addRuntimeAssetDiagnosticBanner(this, root, this.registry, GAME_WIDTH, GAME_HEIGHT);
  }

  private renderMonitorRoom(root: Phaser.GameObjects.Container, aperture: MonitorRectangle): void {
    const resolution = resolveAssetResolution(this.registry.get(RUNTIME_ASSET_RESOLUTION_KEY));
    const asset = getMonitorRoomAsset(resolution);
    if (!this.textures.exists(asset.textureKey)) {
      throw new Error(`Required monitor-room texture '${asset.textureKey}' was not preloaded.`);
    }

    root.add(this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x020407, 1));
    root.add(this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, asset.textureKey).setScale(asset.displayScale));

    const screenSurface = this.add.graphics();
    screenSurface.fillStyle(0x030b11, 0.92);
    screenSurface.fillRect(aperture.x, aperture.y, aperture.width, aperture.height);
    screenSurface.fillStyle(0x0a2130, 0.3);
    screenSurface.fillRect(aperture.x + 1, aperture.y + 1, aperture.width - 2, 88);
    screenSurface.fillStyle(0x0b1722, 0.22);
    screenSurface.fillRect(aperture.x + 1, aperture.y + aperture.height - 82, aperture.width - 2, 81);
    screenSurface.lineStyle(2, 0x6db9d3, 0.22);
    screenSurface.strokeRect(aperture.x, aperture.y, aperture.width, aperture.height);
    root.add(screenSurface);
  }

  private renderMonitorHeader(root: Phaser.GameObjects.Container): void {
    root.add(this.add.text(CONTENT_LEFT_X, 137, getMainMenuProjectName(), {
      fontFamily: FONT_FAMILY,
      fontSize: '42px',
      color: '#d9f5fb',
      fontStyle: 'bold',
      letterSpacing: 4,
    }));
    root.add(this.add.text(CONTENT_LEFT_X + 2, 191, 'OMNISCIENT COMPANY SIMULATION', {
      fontFamily: FONT_FAMILY,
      fontSize: '10px',
      color: '#77a9b7',
      fontStyle: 'bold',
      letterSpacing: 2.2,
    }));
    root.add(this.add.text(CONTENT_RIGHT_X, 151, 'OBSERVER LINK  /  ONLINE', {
      fontFamily: FONT_FAMILY,
      fontSize: '10px',
      color: '#58cce9',
      fontStyle: 'bold',
      letterSpacing: 1.5,
    }).setOrigin(1, 0));
    root.add(this.add.text(CONTENT_RIGHT_X, 174, 'SIMULATION HOST · LOCAL', {
      fontFamily: FONT_FAMILY,
      fontSize: '9px',
      color: '#648491',
      letterSpacing: 1.1,
    }).setOrigin(1, 0));

    const divider = this.add.graphics();
    divider.lineStyle(1, 0x4c8495, 0.42);
    divider.lineBetween(CONTENT_LEFT_X, 226, CONTENT_RIGHT_X, 226);
    divider.lineStyle(2, UI_THEME.color.accentCyan, 0.72);
    divider.lineBetween(CONTENT_LEFT_X, 226, CONTENT_LEFT_X + 78, 226);
    root.add(divider);
  }

  private renderMonitorGlass(root: Phaser.GameObjects.Container, aperture: MonitorRectangle): void {
    const scanlines = this.add.graphics();
    scanlines.lineStyle(1, 0x071018, 0.34);
    for (const y of createMonitorScanlinePresentation(aperture)) {
      scanlines.lineBetween(aperture.x + 1, y, aperture.x + aperture.width - 1, y);
    }
    scanlines.fillStyle(0xb9f3ff, 0.025);
    scanlines.fillRect(aperture.x + 4, aperture.y + 4, aperture.width - 8, 22);
    scanlines.lineStyle(1, 0xbce8f3, 0.1);
    scanlines.strokeRect(aperture.x + 3, aperture.y + 3, aperture.width - 6, aperture.height - 6);
    root.add(scanlines);
  }

  private startStatic(root: Phaser.GameObjects.Container, aperture: MonitorRectangle): void {
    const graphics = this.add.graphics().setAlpha(0.72).setBlendMode(Phaser.BlendModes.ADD);
    const sequence = createMonitorStaticSequence(this.staticSeed);
    this.staticSeed = (this.staticSeed + 0x9e37_79b9) >>> 0;
    this.staticGraphics = graphics;
    this.staticSequence = sequence;
    root.add(graphics);
    const draw = () => {
      if (this.staticGraphics !== graphics || this.staticSequence !== sequence || !graphics.active) return;
      const frame = sequence.next(aperture);
      if (frame === null) return;
      graphics.clear();
      graphics.fillStyle(0x9ed7e4, frame.flickerAlpha);
      graphics.fillRect(aperture.x + 1, aperture.y + 1, aperture.width - 2, aperture.height - 2);
      for (const segment of frame.segments) {
        graphics.fillStyle(segment.tone === 'cool' ? 0x50c7e8 : 0xe7f6f8, segment.alpha);
        graphics.fillRect(segment.x, segment.y, segment.width, segment.height);
      }
    };
    draw();
    this.staticTimer = this.time.addEvent({ delay: MONITOR_STATIC_REFRESH_MS, loop: true, callback: draw });
  }

  private stopStaticTimer(): void {
    this.staticSequence?.stop();
    this.staticSequence = undefined;
    this.staticTimer?.remove(false);
    this.staticTimer = undefined;
    this.staticGraphics = undefined;
  }

  private renderSectionHeader(root: Phaser.GameObjects.Container, kicker: string, title: string, description: string): void {
    root.add(this.text(CONTENT_LEFT_X, 253, kicker, 10, UI_THEME.text.accent).setOrigin(0, 0));
    root.add(this.add.text(CONTENT_LEFT_X, 272, title, {
      fontFamily: FONT_FAMILY,
      fontSize: '24px',
      color: '#d9f5fb',
      fontStyle: 'bold',
    }));
    root.add(this.add.text(CONTENT_RIGHT_X, 285, description, {
      fontFamily: FONT_FAMILY,
      fontSize: '12px',
      color: '#829ba5',
      align: 'right',
    }).setOrigin(1, 0));
    this.renderDivider(root, 327);
  }

  private renderDivider(root: Phaser.GameObjects.Container, y: number): void {
    const divider = this.add.graphics();
    divider.lineStyle(1, 0x315566, 0.46);
    divider.lineBetween(CONTENT_LEFT_X, y, CONTENT_RIGHT_X, y);
    divider.lineStyle(2, UI_THEME.color.primary600, 0.74);
    divider.lineBetween(CONTENT_LEFT_X, y, CONTENT_LEFT_X + 48, y);
    root.add(divider);
  }

  private renderQualityCard(root: Phaser.GameObjects.Container, x: number, y: number, active: boolean): void {
    const card = this.add.graphics();
    card.fillStyle(active ? 0x12354a : 0x0c1a24, active ? 0.68 : 0.66);
    card.fillRoundedRect(x - 132, y - 36, 264, 96, 8);
    card.lineStyle(active ? 2 : 1, active ? UI_THEME.color.accentCyan : 0x315566, active ? 0.68 : 0.5);
    card.strokeRoundedRect(x - 132, y - 36, 264, 96, 8);
    root.add(card);
  }

  private renderControlHint(root: Phaser.GameObjects.Container, x: number, y: number, input: string, action: string): void {
    const card = this.add.graphics();
    card.fillStyle(0x0c1a24, 0.7);
    card.fillRoundedRect(x - 96, y - 15, 192, 30, 5);
    card.lineStyle(1, 0x315566, 0.42);
    card.strokeRoundedRect(x - 96, y - 15, 192, 30, 5);
    card.fillStyle(UI_THEME.color.primary600, 0.76);
    card.fillRoundedRect(x - 88, y - 10, 54, 20, 4);
    root.add(card);
    root.add(this.text(x - 61, y, input, 10, UI_THEME.text.onDark).setOrigin(0.5));
    root.add(this.text(x - 25, y, action, 11, UI_THEME.text.onDark).setOrigin(0, 0.5));
  }

  private renderMain(root: Phaser.GameObjects.Container): void {
    this.renderSectionHeader(root, 'SIMULATION CONTROL', '회사를 관측합니다', '컴퓨터 속 LLM 기업을 설계하고 운영하세요.');
    this.button(root, CONTENT_CENTER_X, 374, '게임 시작', () => { void this.menu.openSaveSlots(); }, 'accent');
    this.button(root, CONTENT_CENTER_X, 429, '옵션 설정', () => this.menu.openOptions(), 'normal');
    this.button(root, CONTENT_CENTER_X, 484, '크레딧', () => this.menu.openCredits(), 'normal');
    root.add(this.text(CONTENT_CENTER_X, 558, 'LOCAL SIMULATION READY  ·  SELECT AN OPERATION', 10, '#6f8e99').setOrigin(0.5));
  }

  private renderSlots(root: Phaser.GameObjects.Container, view: MainMenuDisplayModel): void {
    this.renderSectionHeader(root, 'SIMULATION ARCHIVE', '세이브 파일 선택', '관측할 독립 시뮬레이션을 선택하세요.');
    if (view.busy && view.slots.length === 0) {
      root.add(this.text(CONTENT_CENTER_X, 425, '세이브 파일을 불러오는 중...', 14, UI_THEME.text.mutedDark).setOrigin(0.5));
    } else {
      view.slots.forEach((slot, index) => {
        const selectable = isSaveSlotSelectable(slot) && !view.busy;
        this.button(root, CONTENT_CENTER_X, 365 + index * 54, getSaveSlotLabel(slot), () => { void this.selectSlot(slot.id); }, slot.status === 'empty' ? 'accent' : 'normal', selectable);
      });
    }
    if (view.message !== null) root.add(this.text(CONTENT_CENTER_X, 522, view.message, 12, UI_THEME.text.danger).setOrigin(0.5));
    this.button(root, CONTENT_CENTER_X, 562, '뒤로가기', () => this.menu.backToMain(), 'normal', !view.busy, 176);
  }

  private renderOptions(root: Phaser.GameObjects.Container): void {
    this.renderSectionHeader(root, 'DISPLAY SYSTEM', '옵션 설정', '시뮬레이션 자산 해상도와 조작 체계를 선택합니다.');
    const activeResolution = resolveAssetResolution(this.registry.get(RUNTIME_ASSET_RESOLUTION_KEY));
    const options = getAssetQualityOptions(activeResolution);
    options.forEach((option, index) => {
      const x = 500 + index * 280;
      this.renderQualityCard(root, x, 371, option.active);
      this.button(root, x, 386, option.label, () => this.applyAssetResolution(option.resolution), option.active ? 'accent' : 'normal', !option.active, 238);
      root.add(this.text(x, 418, option.active ? '현재 사용 중' : '선택하여 다시 적재', 10, option.active ? UI_THEME.text.accent : UI_THEME.text.mutedDark).setOrigin(0.5));
    });

    this.renderDivider(root, 447);
    this.renderControlHint(root, 360, 478, '휠', '카메라 줌');
    this.renderControlHint(root, 560, 478, '중클릭', '화면 이동');
    this.renderControlHint(root, 760, 478, 'R', '배치 회전');
    this.renderControlHint(root, 960, 478, 'ESC', '패널 닫기');
    root.add(this.text(CONTENT_CENTER_X, 520, '품질 변경 시 런타임 에셋 패키지를 다시 적재합니다.', 10, UI_THEME.text.mutedDark).setOrigin(0.5));
    this.button(root, CONTENT_CENTER_X, 562, '뒤로가기', () => this.menu.backToMain(), 'normal', true, 176);
  }

  private renderCredits(root: Phaser.GameObjects.Container): void {
    this.renderSectionHeader(root, 'PRODUCTION RECORD', '크레딧', '구조적 제작 기반과 실행 환경입니다.');
    const credits = getMainMenuCredits();
    credits.forEach((credit, index) => {
      const y = 354 + index * 39;
      const card = this.add.graphics();
      card.fillStyle(0x0c1a24, index % 2 === 0 ? 0.72 : 0.5);
      card.fillRoundedRect(CONTENT_LEFT_X, y - 15, CONTENT_RIGHT_X - CONTENT_LEFT_X, 30, 5);
      card.lineStyle(1, 0x315566, 0.3);
      card.strokeRoundedRect(CONTENT_LEFT_X, y - 15, CONTENT_RIGHT_X - CONTENT_LEFT_X, 30, 5);
      root.add(card);
      root.add(this.text(CONTENT_LEFT_X + 14, y, credit.label, 9, UI_THEME.text.mutedDark).setOrigin(0, 0.5));
      root.add(this.text(CONTENT_RIGHT_X - 14, y, credit.value, 11, UI_THEME.text.onDark).setOrigin(1, 0.5));
    });
    this.button(root, CONTENT_CENTER_X, 566, '뒤로가기', () => this.menu.backToMain(), 'normal', true, 176);
  }

  private applyAssetResolution(resolution: RuntimeAssetResolution): void {
    const activeResolution = resolveAssetResolution(this.registry.get(RUNTIME_ASSET_RESOLUTION_KEY));
    if (resolution === activeResolution) return;
    this.registry.set(RUNTIME_ASSET_RESOLUTION_KEY, resolution);
    this.scene.start(SCENE_KEYS.boot);
  }

  private async selectSlot(slotId: SaveSlotId): Promise<void> {
    if (this.entryTransitionActive) return;
    const selected = await this.menu.selectSaveSlot(slotId);
    if (!selected.ok || this.entryTransitionActive) return;
    const repository = this.registry.get(SAVE_REPOSITORY_KEY) as SaveRepository;
    this.registry.set(ACTIVE_SAVE_SLOT_KEY, selected.slotId);
    this.registry.set(OFFICE_GAME_RUNTIME_KEY, createSlotBoundOfficeGameRuntime({
      repository,
      slotId: selected.slotId,
      initialState: selected.state,
      developmentCheatsEnabled: import.meta.env.DEV,
    }));
    this.playMonitorEntry(() => {
      this.scene.start(SCENE_KEYS.office);
      this.scene.launch(SCENE_KEYS.ui);
    });
  }

  private playMonitorEntry(onComplete: () => void): void {
    if (this.entryTransitionActive) return;
    const root = this.root;
    const interfaceLayer = this.interfaceLayer;
    if (root === undefined || interfaceLayer === undefined) throw new Error('Monitor entry requires a rendered menu root.');

    this.entryTransitionActive = true;
    this.input.enabled = false;
    const entry = createMonitorEntryPresentation(GAME_WIDTH, GAME_HEIGHT);
    this.tweens.add({
      targets: interfaceLayer,
      alpha: 0,
      duration: entry.timeline.interfaceFadeDurationMs,
      ease: 'Sine.easeIn',
    });
    if (this.staticGraphics !== undefined) {
      this.tweens.add({
        targets: this.staticGraphics,
        alpha: 1,
        duration: entry.timeline.staticSurgeDurationMs / 2,
        yoyo: true,
        ease: 'Sine.easeInOut',
      });
    }
    this.tweens.add({
      targets: root,
      x: entry.to.x,
      y: entry.to.y,
      scaleX: entry.to.scale,
      scaleY: entry.to.scale,
      delay: entry.timeline.zoomDelayMs,
      duration: entry.timeline.zoomDurationMs,
      ease: 'Cubic.easeInOut',
      onComplete: () => {
        this.entrySettleTimer = this.time.delayedCall(entry.timeline.settleDurationMs, () => {
          this.entrySettleTimer = undefined;
          if (!this.entryTransitionActive) return;
          onComplete();
        });
      },
    });
  }

  private button(
    root: Phaser.GameObjects.Container,
    x: number,
    y: number,
    label: string,
    onClick: () => void,
    tone: 'normal' | 'accent' | 'danger',
    enabled = true,
    width = MENU_BUTTON_WIDTH,
  ): void {
    root.add(new Button(this, x, y, { label, onClick, tone, enabled, width, height: 38 }));
  }

  private text(x: number, y: number, value: string, size: number, color: string): Phaser.GameObjects.Text {
    return this.add.text(x, y, value, { fontFamily: FONT_FAMILY, fontSize: `${size}px`, color, align: 'center' });
  }
}
