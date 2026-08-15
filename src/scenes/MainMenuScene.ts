import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../game/config';
import type { SaveSlotId } from '../game/domain/SaveSlots';
import type { SaveRepository } from '../game/persistence/SaveRepository';
import { createMainMenuRuntime, type MainMenuDisplayModel, type MainMenuRuntime } from '../game/runtime/MainMenuRuntime';
import { ACTIVE_SAVE_SLOT_KEY, OFFICE_GAME_RUNTIME_KEY, SAVE_REPOSITORY_KEY } from '../game/runtime/RegistryKeys';
import { createOfficeGameRuntime } from '../game/runtime/OfficeGameRuntime';
import { Button } from '../ui/Button';
import { Panel } from '../ui/Panel';
import { getSaveSlotLabel, isSaveSlotSelectable } from './MainMenuPresentation';
import { addRuntimeAssetDiagnosticBanner } from './RuntimeAssetDiagnosticBanner';

const MENU_PANEL_WIDTH = 460;
const MENU_PANEL_HEIGHT = 500;
const MENU_BUTTON_WIDTH = 300;

export class MainMenuScene extends Phaser.Scene {
  private menu!: MainMenuRuntime;
  private root?: Phaser.GameObjects.Container;
  private unsubscribe?: () => void;

  constructor() {
    super(SCENE_KEYS.mainMenu);
  }

  create(): void {
    const repository = this.registry.get(SAVE_REPOSITORY_KEY) as SaveRepository;
    this.menu = createMainMenuRuntime(repository, {
      clock: { now: Date.now },
      random: { next: Math.random },
    });
    this.unsubscribe = this.menu.subscribe(() => this.render());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.unsubscribe?.());
    this.render();
  }

  private render(): void {
    this.root?.destroy(true);
    const root = this.add.container(0, 0);
    this.root = root;
    root.add(this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x0b1722));
    root.add(new Panel(this, GAME_WIDTH / 2, GAME_HEIGHT / 2, MENU_PANEL_WIDTH, MENU_PANEL_HEIGHT, 0.97));
    root.add(this.add.text(GAME_WIDTH / 2, 145, 'OFFICE TYCOON', {
      fontFamily: 'system-ui, sans-serif', fontSize: '42px', color: '#c9fff3', fontStyle: 'bold', align: 'center',
    }).setOrigin(0.5));
    root.add(this.add.text(GAME_WIDTH / 2, 188, 'AI 회사를 경영하고 특이점을 향해 연구하세요', {
      fontFamily: 'system-ui, sans-serif', fontSize: '14px', color: '#91abc3', align: 'center',
    }).setOrigin(0.5));

    const view = this.menu.getDisplayModel();
    switch (view.screen) {
      case 'main': this.renderMain(root); break;
      case 'slots': this.renderSlots(root, view); break;
      case 'options': this.renderPlaceholder(root, '옵션 설정', '옵션 항목은 추후 추가될 예정입니다.'); break;
      case 'credits': this.renderPlaceholder(root, '크레딧', '크레딧 내용은 추후 추가될 예정입니다.'); break;
    }
    addRuntimeAssetDiagnosticBanner(this, root, this.registry, GAME_WIDTH, GAME_HEIGHT);
  }

  private renderMain(root: Phaser.GameObjects.Container): void {
    this.button(root, 640, 300, '게임 시작', () => { void this.menu.openSaveSlots(); }, 'accent');
    this.button(root, 640, 360, '옵션 설정', () => this.menu.openOptions(), 'normal');
    this.button(root, 640, 420, '크레딧', () => this.menu.openCredits(), 'normal');
  }

  private renderSlots(root: Phaser.GameObjects.Container, view: MainMenuDisplayModel): void {
    root.add(this.text(640, 242, '세이브 파일 선택', 22, '#d6eaff').setOrigin(0.5));
    if (view.busy && view.slots.length === 0) {
      root.add(this.text(640, 350, '세이브 파일을 불러오는 중...', 15, '#91abc3').setOrigin(0.5));
    } else {
      view.slots.forEach((slot, index) => {
        const selectable = isSaveSlotSelectable(slot) && !view.busy;
        this.button(root, 640, 300 + index * 58, getSaveSlotLabel(slot), () => { void this.selectSlot(slot.id); }, slot.status === 'empty' ? 'accent' : 'normal', selectable);
      });
    }
    if (view.message !== null) root.add(this.text(640, 480, view.message, 13, '#ffbdc6').setOrigin(0.5));
    this.button(root, 640, 525, '뒤로가기', () => this.menu.backToMain(), 'normal', !view.busy, 180);
  }

  private renderPlaceholder(root: Phaser.GameObjects.Container, title: string, description: string): void {
    root.add(this.text(640, 280, title, 24, '#d6eaff').setOrigin(0.5));
    root.add(this.text(640, 345, description, 15, '#91abc3').setOrigin(0.5));
    this.button(root, 640, 455, '뒤로가기', () => this.menu.backToMain(), 'normal', true, 180);
  }

  private async selectSlot(slotId: SaveSlotId): Promise<void> {
    const selected = await this.menu.selectSaveSlot(slotId);
    if (!selected.ok) return;
    this.registry.set(ACTIVE_SAVE_SLOT_KEY, selected.slotId);
    this.registry.set(OFFICE_GAME_RUNTIME_KEY, createOfficeGameRuntime({
      initialState: selected.state,
      developmentCheatsEnabled: import.meta.env.DEV,
    }));
    this.scene.start(SCENE_KEYS.office);
    this.scene.launch(SCENE_KEYS.ui);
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
    root.add(new Button(this, x, y, { label, onClick, tone, enabled, width, height: 40 }));
  }

  private text(x: number, y: number, value: string, size: number, color: string): Phaser.GameObjects.Text {
    return this.add.text(x, y, value, { fontFamily: 'system-ui, sans-serif', fontSize: `${size}px`, color, align: 'center' });
  }
}
