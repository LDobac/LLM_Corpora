import Phaser from 'phaser';
import { GAME_TEXT } from '../game/content/GameText';
import {
  BACKGROUND_MUSIC_PACKAGE,
  BackgroundMusicBackgroundLoadGate,
  createBackgroundMusicBackgroundLoadPlan,
} from '../game/assets/BackgroundMusicPackage';
import {
  retainBackgroundMusicObjectUrlForAudioCache,
  type BackgroundMusicObjectUrlLease,
} from '../game/assets/BackgroundMusicObjectUrlLifecycle';
import { createUiSoundPreloadPlan } from '../game/assets/UiSoundPackage';
import { applyGameAudioMix } from '../game/audio/AudioMix';
import {
  ensureBackgroundMusic,
  updateBackgroundMusicVolume,
} from '../game/audio/BackgroundMusic';
import { resolveAssetResolution, type RuntimeAssetResolution } from '../game/assets/RuntimeAssetContract';
import { BootGameBundleEntryGate } from '../game/assets/BootAssetLoadingPolicy';
import {
  RUNTIME_ASSET_RESIDENCY_REGISTRY_KEY,
  releaseRuntimeAssetResidency,
  verifyAndReleaseRuntimeCacheEntry,
  type RuntimeAssetResidency,
} from '../game/assets/RuntimeIntegrityCacheLifecycle';
import { assertSha256 } from '../game/assets/RuntimeAssetIntegrity';
import { resolveRuntimeAssetRequestUrl } from '../game/assets/RuntimeAssetRequestUrl';
import { GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../game/config';
import type { SaveSlotId } from '../game/domain/SaveSlots';
import {
  setPlayerAudioVolume,
  type AudioChannel,
  type PlayerAudioSettings,
} from '../game/domain/PlayerSettings';
import type { SaveRepository } from '../game/persistence/SaveRepository';
import { createMainMenuRuntime, type MainMenuDisplayModel, type MainMenuRuntime } from '../game/runtime/MainMenuRuntime';
import { createSlotBoundOfficeGameRuntime } from '../game/runtime/SlotBoundOfficeGameRuntime';
import { applyRuntimeRenderQuality } from '../game/RuntimeRenderQuality';
import {
  ACTIVE_SAVE_SLOT_KEY,
  OFFICE_GAME_RUNTIME_KEY,
  RUNTIME_ASSET_RESOLUTION_KEY,
  SAVE_REPOSITORY_KEY,
} from '../game/runtime/RegistryKeys';
import { Button } from '../ui/Button';
import type { UiSoundCue } from '../ui/UiSound';
import { UI_THEME } from '../ui/UiTheme';
import {
  MAIN_MENU_SECTION_HEADERS,
  createMainMenuEntryPresentation,
  disposeMainMenuTitleFadeCover,
  getAssetQualityOptions,
  getMainMenuCredits,
  getMainMenuProjectName,
  getSaveSlotDeleteLayout,
  getSaveSlotDeletePresentation,
  getSaveSlotLabel,
  isSaveSlotSelectable,
  type MainMenuEntryTransitionData,
} from './MainMenuPresentation';
import {
  MONITOR_ENTRY_FADE_EASE,
  MONITOR_STATIC_REFRESH_MS,
  createMonitorEntryPresentation,
  createMonitorScanlinePresentation,
  createMonitorStaticSequence,
  createMonitorTitleReturnPresentation,
  getMonitorRoomAsset,
  getMonitorScreenGeometry,
  type MonitorRectangle,
  type MonitorStaticSequence,
} from './MonitorPresentation';
import { addRuntimeAssetDiagnosticBanner } from './RuntimeAssetDiagnosticBanner';
import { configureLogicalViewportLayer } from './LogicalViewportLayer';
import {
  applyTextRenderQuality,
  configureSceneLogicalViewport,
  getLogicalPointerPosition,
  getSceneRenderQuality,
} from './SceneRenderQuality';
import { createStartupSplashImage } from './StartupSplashPresentation';
import {
  MAIN_MENU_AUDIO_VOLUME_SLIDER_LAYOUT,
  createMainMenuAudioVolumePresentation,
  getMainMenuAudioVolumeFromPointerX,
} from './MainMenuAudioVolumePresentation';

const MENU_BUTTON_WIDTH = 320;
const CONTENT_CENTER_X = GAME_WIDTH / 2;
const CONTENT_LEFT_X = 240;
const CONTENT_RIGHT_X = 1_040;
const TITLE_FADE_COVER_DEPTH = 10_000;

export class MainMenuScene extends Phaser.Scene {
  private menu!: MainMenuRuntime;
  private root?: Phaser.GameObjects.Container;
  private interfaceLayer?: Phaser.GameObjects.Container;
  private staticGraphics?: Phaser.GameObjects.Graphics;
  private staticTimer?: Phaser.Time.TimerEvent;
  private staticSequence?: MonitorStaticSequence;
  private unsubscribe?: () => void;
  private staticSeed = 0;
  private entryTransitionActive = false;
  private titleFadeInDurationMs = 0;
  private titleFadeInActive = false;
  private titleFadeCover?: Phaser.GameObjects.Rectangle | Phaser.GameObjects.Container;
  private endingStaticCarryOver = false;
  private titleStaticTimer?: Phaser.Time.TimerEvent;
  private titleStaticSequence?: MonitorStaticSequence;
  private startupSplash?: Phaser.GameObjects.Image;
  private gameBundleEntryGate = new BootGameBundleEntryGate();
  private mainMenuRunToken = 0;
  private pendingOfficeRuntime?: ReturnType<typeof createSlotBoundOfficeGameRuntime>;
  private pendingSaveSlotId?: SaveSlotId;
  private backgroundMusicLoadGate = new BackgroundMusicBackgroundLoadGate();
  private backgroundMusicLoadPromise?: Promise<void>;
  private cancelBackgroundMusicLoader?: () => void;

  constructor() {
    super(SCENE_KEYS.mainMenu);
  }

  init(data: MainMenuEntryTransitionData = {}): void {
    this.mainMenuRunToken += 1;
    const presentation = createMainMenuEntryPresentation(data);
    this.titleFadeInDurationMs = presentation.fadeInDurationMs;
    this.endingStaticCarryOver = data.endingStaticCarryOver === true;
    this.titleFadeCover = undefined;
    this.titleStaticTimer = undefined;
    this.titleStaticSequence = undefined;
    this.startupSplash = undefined;
    this.gameBundleEntryGate = new BootGameBundleEntryGate();
    this.pendingOfficeRuntime = undefined;
    this.pendingSaveSlotId = undefined;
    this.backgroundMusicLoadGate = new BackgroundMusicBackgroundLoadGate();
    this.backgroundMusicLoadPromise = undefined;
    this.cancelBackgroundMusicLoader = undefined;
  }

  preload(): void {
    configureSceneLogicalViewport(this);
    this.startupSplash = createStartupSplashImage(this);
    for (const item of createUiSoundPreloadPlan()) {
      if (this.cache.audio.exists(item.key)) continue;
      this.load.audio(item.key, item.urls.map((url) => resolveRuntimeAssetRequestUrl(url)), { instances: item.instances });
    }
  }

  create(): void {
    this.disposeStartupSplash();
    const titleEntry = createMainMenuEntryPresentation({
      entryFadeInDurationMs: this.titleFadeInDurationMs,
      endingStaticCarryOver: this.endingStaticCarryOver,
    });
    this.entryTransitionActive = false;
    this.titleFadeInActive = titleEntry.fadeInDurationMs > 0;
    this.staticSeed = 0;
    this.input.enabled = titleEntry.inputEnabledInitially;
    this.cameras.main.setAlpha(titleEntry.cameraInitialAlpha);
    configureSceneLogicalViewport(this);
    const repository = this.registry.get(SAVE_REPOSITORY_KEY) as SaveRepository;
    this.menu = createMainMenuRuntime(repository, {
      clock: { now: Date.now },
      random: { next: Math.random },
    });
    this.unsubscribe = this.menu.subscribe(() => {
      this.applyAudioMix(this.menu.getDisplayModel());
      if (!this.titleFadeInActive && !this.entryTransitionActive) this.render();
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.dispose());
    void this.menu.initialize().then(() => {
      this.applyAudioMix(this.menu.getDisplayModel());
      ensureBackgroundMusic(this);
    });
    this.render();
    void this.loadBackgroundMusicInBackground();
    this.interfaceLayer?.setAlpha(titleEntry.interfaceInitialAlpha);
    if (this.titleFadeInActive && this.endingStaticCarryOver) {
      this.playEndingMonitorReturn();
    } else if (this.titleFadeInActive) {
      const cover = configureLogicalViewportLayer(
        this.add.rectangle(
          GAME_WIDTH / 2,
          GAME_HEIGHT / 2,
          GAME_WIDTH,
          GAME_HEIGHT,
          0x000000,
          1,
        ).setAlpha(titleEntry.blackCoverInitialAlpha),
      ).setDepth(TITLE_FADE_COVER_DEPTH);
      this.titleFadeCover = cover;
      this.tweens.add({
        targets: cover,
        alpha: 0,
        duration: titleEntry.fadeInDurationMs,
        ease: 'Sine.easeInOut',
        onComplete: () => {
          if (!this.titleFadeInActive || this.titleFadeCover !== cover) return;
          this.titleFadeCover = undefined;
          if (cover.active) cover.destroy();
          this.titleFadeInActive = false;
          this.input.enabled = true;
        },
      });
    }
  }

  private dispose(): void {
    this.mainMenuRunToken += 1;
    this.cleanupPendingSlotRuntime();
    this.disposeStartupSplash();
    this.unsubscribe?.();
    this.unsubscribe = undefined;
    const staticGraphics = this.staticGraphics;
    if (this.root !== undefined) this.tweens.killTweensOf(this.root);
    if (this.interfaceLayer !== undefined) this.tweens.killTweensOf(this.interfaceLayer);
    if (staticGraphics !== undefined) this.tweens.killTweensOf(staticGraphics);
    disposeMainMenuTitleFadeCover(this.titleFadeCover, (target) => this.tweens.killTweensOf(target));
    this.stopTitleStaticTimer();
    this.stopStaticTimer();
    this.cancelBackgroundMusicLoader?.();
    this.cancelBackgroundMusicLoader = undefined;
    this.backgroundMusicLoadPromise = undefined;
    this.backgroundMusicLoadGate.fail();
    this.gameBundleEntryGate.fail();
    this.entryTransitionActive = false;
    this.titleFadeInActive = false;
    this.titleFadeCover = undefined;
    this.endingStaticCarryOver = false;
    this.input.enabled = true;
    this.root = undefined;
    this.interfaceLayer = undefined;
    this.staticGraphics = undefined;
  }

  private disposeStartupSplash(): void {
    if (this.startupSplash?.active === true) this.startupSplash.destroy();
    this.startupSplash = undefined;
  }

  private playEndingMonitorReturn(): void {
    const root = this.root;
    const interfaceLayer = this.interfaceLayer;
    if (root === undefined || interfaceLayer === undefined) {
      throw new Error('Ending title return requires a rendered monitor root and interface layer.');
    }
    const presentation = createMonitorTitleReturnPresentation(GAME_WIDTH, GAME_HEIGHT);
    root.setPosition(presentation.from.x, presentation.from.y).setScale(presentation.from.scale);
    interfaceLayer.setAlpha(0);
    const staticLayer = this.createEndingStaticCarryOverLayer(root, getMonitorScreenGeometry(GAME_WIDTH, GAME_HEIGHT).aperture);
    this.titleFadeCover = staticLayer;
    this.tweens.add({
      targets: root,
      x: presentation.to.x,
      y: presentation.to.y,
      scaleX: presentation.to.scale,
      scaleY: presentation.to.scale,
      duration: presentation.timeline.zoomOut.durationMs,
      ease: 'Cubic.easeInOut',
      onComplete: () => {
        if (!this.titleFadeInActive || this.titleFadeCover !== staticLayer) return;
        this.titleFadeCover = undefined;
        this.tweens.killTweensOf(staticLayer);
        this.stopTitleStaticTimer();
        if (staticLayer.active) staticLayer.destroy();
        this.tweens.add({
          targets: interfaceLayer,
          alpha: 1,
          duration: presentation.timeline.interfaceFadeIn.durationMs,
          ease: 'Sine.easeInOut',
          onComplete: () => {
            if (!this.titleFadeInActive || this.interfaceLayer !== interfaceLayer) return;
            this.titleFadeInActive = false;
            this.input.enabled = true;
          },
        });
      },
    });
    this.tweens.add({
      targets: staticLayer,
      alpha: 0,
      duration: presentation.timeline.zoomOut.durationMs,
      ease: 'Sine.easeInOut',
    });
  }

  private createEndingStaticCarryOverLayer(
    root: Phaser.GameObjects.Container,
    aperture: MonitorRectangle,
  ): Phaser.GameObjects.Container {
    const layer = this.add.container(0, 0);
    root.add(layer);
    layer.add(this.add.rectangle(
      aperture.x + aperture.width / 2,
      aperture.y + aperture.height / 2,
      aperture.width,
      aperture.height,
      0x071018,
      0.96,
    ));
    const graphics = this.add.graphics().setBlendMode(Phaser.BlendModes.ADD);
    layer.add(graphics);
    const sequence = createMonitorStaticSequence(0xe1d1_5eed);
    this.titleStaticSequence = sequence;
    const draw = () => {
      if (this.titleStaticSequence !== sequence || !graphics.active) return;
      const frame = sequence.next(aperture);
      if (frame === null) return;
      graphics.clear();
      graphics.fillStyle(0x9ed7e4, 0.14 + frame.flickerAlpha * 4);
      graphics.fillRect(aperture.x, aperture.y, aperture.width, aperture.height);
      for (const segment of frame.segments) {
        graphics.fillStyle(segment.tone === 'cool' ? 0x50c7e8 : 0xe7f6f8, Math.min(0.78, segment.alpha * 3.8));
        graphics.fillRect(segment.x, segment.y, segment.width, segment.height);
      }
    };
    draw();
    this.titleStaticTimer = this.time.addEvent({ delay: MONITOR_STATIC_REFRESH_MS, loop: true, callback: draw });
    return layer;
  }

  private stopTitleStaticTimer(): void {
    this.titleStaticSequence?.stop();
    this.titleStaticSequence = undefined;
    this.titleStaticTimer?.remove(false);
    this.titleStaticTimer = undefined;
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
    this.applyAudioMix(view);
    switch (view.screen) {
      case 'main': this.renderMain(interfaceLayer); break;
      case 'slots': this.renderSlots(interfaceLayer, view); break;
      case 'options': this.renderOptions(interfaceLayer, view); break;
      case 'credits': this.renderCredits(interfaceLayer); break;
    }

    this.renderMonitorGlass(root, screen.aperture);
    this.startStatic(root, screen.aperture);
    addRuntimeAssetDiagnosticBanner(this, interfaceLayer, this.registry, GAME_WIDTH, GAME_HEIGHT);
    applyTextRenderQuality(root, getSceneRenderQuality(this));
  }

  private applyAudioMix(settings: PlayerAudioSettings): void {
    applyGameAudioMix(this.sound, settings);
    updateBackgroundMusicVolume(this.sound);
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
      fontFamily: UI_THEME.typography.fontFamily,
      fontSize: '42px',
      color: '#d9f5fb',
      fontStyle: 'bold',
      letterSpacing: 4,
    }));
    root.add(this.add.text(CONTENT_LEFT_X + 2, 191, 'OMNISCIENT COMPANY SIMULATION', {
      fontFamily: UI_THEME.typography.fontFamily,
      fontSize: '10px',
      color: '#77a9b7',
      fontStyle: 'bold',
      letterSpacing: 2.2,
    }));
    root.add(this.add.text(CONTENT_RIGHT_X, 151, 'OBSERVER LINK  /  ONLINE', {
      fontFamily: UI_THEME.typography.fontFamily,
      fontSize: '10px',
      color: '#58cce9',
      fontStyle: 'bold',
      letterSpacing: 1.5,
    }).setOrigin(1, 0));
    root.add(this.add.text(CONTENT_RIGHT_X, 174, 'SIMULATION HOST · LOCAL', {
      fontFamily: UI_THEME.typography.fontFamily,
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

  private renderSectionHeader(
    root: Phaser.GameObjects.Container,
    header: (typeof MAIN_MENU_SECTION_HEADERS)[keyof typeof MAIN_MENU_SECTION_HEADERS],
  ): void {
    root.add(this.text(CONTENT_LEFT_X, 253, header.kicker, 10, UI_THEME.text.accent).setOrigin(0, 0));
    root.add(this.add.text(CONTENT_LEFT_X, 272, header.title, {
      fontFamily: UI_THEME.typography.fontFamily,
      fontSize: '24px',
      color: '#d9f5fb',
      fontStyle: 'bold',
    }));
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
    card.fillRoundedRect(x - 132, y - 34, 264, 68, 8);
    card.lineStyle(active ? 2 : 1, active ? UI_THEME.color.accentCyan : 0x315566, active ? 0.68 : 0.5);
    card.strokeRoundedRect(x - 132, y - 34, 264, 68, 8);
    root.add(card);
  }

  private renderMain(root: Phaser.GameObjects.Container): void {
    this.renderSectionHeader(root, MAIN_MENU_SECTION_HEADERS.main);
    this.button(root, CONTENT_CENTER_X, 374, GAME_TEXT.mainMenu.startGame, () => { void this.menu.openSaveSlots(); }, 'accent');
    this.button(root, CONTENT_CENTER_X, 429, GAME_TEXT.mainMenu.options, () => this.menu.openOptions(), 'normal');
    this.button(root, CONTENT_CENTER_X, 484, GAME_TEXT.mainMenu.credits, () => this.menu.openCredits(), 'normal');
    root.add(this.text(CONTENT_CENTER_X, 558, GAME_TEXT.mainMenu.ready, 10, '#6f8e99').setOrigin(0.5));
  }

  private renderSlots(root: Phaser.GameObjects.Container, view: MainMenuDisplayModel): void {
    this.renderSectionHeader(root, MAIN_MENU_SECTION_HEADERS.slots);
    if (view.busy && view.slots.length === 0) {
      root.add(this.text(CONTENT_CENTER_X, 425, GAME_TEXT.mainMenu.loadingSlots, 14, UI_THEME.text.mutedDark).setOrigin(0.5));
    } else {
      view.slots.forEach((slot, index) => {
        const selectable = isSaveSlotSelectable(slot) && !view.busy;
        const y = 365 + index * 54;
        const deletion = getSaveSlotDeletePresentation(slot, view.confirmingDeleteSlotId, view.busy);
        this.button(
          root,
          deletion === null ? CONTENT_CENTER_X : 510,
          y,
          getSaveSlotLabel(slot),
          () => { void this.selectSlot(slot.id); },
          slot.status === 'empty' ? 'accent' : 'normal',
          selectable && deletion?.confirming !== true,
          deletion === null ? MENU_BUTTON_WIDTH : 520,
          { soundCue: 'save-slot-expand' },
        );
        if (deletion !== null) {
          const layout = getSaveSlotDeleteLayout(deletion.confirming);
          this.button(root, layout.deleteButton.centerX, y, deletion.label, () => this.handleDeleteSlot(slot.id, deletion.confirming), 'danger', deletion.enabled, layout.deleteButton.width);
          if (layout.cancelButton !== null) {
            this.button(root, layout.cancelButton.centerX, y, GAME_TEXT.common.cancel, () => this.menu.cancelDeleteSaveSlot(slot.id), 'normal', deletion.enabled, layout.cancelButton.width);
          }
        }
      });
    }
    if (view.message !== null) root.add(this.text(CONTENT_CENTER_X, 522, view.message, 12, UI_THEME.text.danger).setOrigin(0.5));
    this.button(root, CONTENT_CENTER_X, 562, GAME_TEXT.mainMenu.back, () => this.menu.backToMain(), 'normal', !view.busy, 176);
  }

  private renderOptions(root: Phaser.GameObjects.Container, view: MainMenuDisplayModel): void {
    this.renderSectionHeader(root, MAIN_MENU_SECTION_HEADERS.options);
    const activeResolution = resolveAssetResolution(this.registry.get(RUNTIME_ASSET_RESOLUTION_KEY));
    const options = getAssetQualityOptions(activeResolution);
    options.forEach((option, index) => {
      const x = 500 + index * 280;
      this.renderQualityCard(root, x, 368, option.active);
      this.button(root, x, 359, option.label, () => this.applyAssetResolution(option.resolution), option.active ? 'accent' : 'normal', !option.active, 238);
      root.add(this.text(x, 394, option.active ? GAME_TEXT.mainMenu.activeSlot : GAME_TEXT.mainMenu.reloadSlot, 10, option.active ? UI_THEME.text.accent : UI_THEME.text.mutedDark).setOrigin(0.5));
    });

    this.renderDivider(root, 414);
    const persistedAudioSettings: PlayerAudioSettings = {
      masterVolume: view.masterVolume,
      bgmVolume: view.bgmVolume,
      sfxVolume: view.sfxVolume,
    };
    const sliders: readonly {
      readonly channel: AudioChannel;
      readonly label: string;
      readonly volume: number;
    }[] = [
      { channel: 'master', label: GAME_TEXT.mainMenu.masterVolume, volume: view.masterVolume },
      { channel: 'bgm', label: GAME_TEXT.mainMenu.bgmVolume, volume: view.bgmVolume },
      { channel: 'sfx', label: GAME_TEXT.mainMenu.sfxVolume, volume: view.sfxVolume },
    ];
    for (const slider of sliders) {
      this.renderAudioVolumeSlider(root, slider, persistedAudioSettings);
    }
    const optionsFooterMessage = view.soundVolumeMessage ?? GAME_TEXT.mainMenu.qualityReloadNotice;
    root.add(this.text(
      CONTENT_CENTER_X,
      550,
      optionsFooterMessage,
      10,
      view.soundVolumeMessage === null ? UI_THEME.text.mutedDark : UI_THEME.text.danger,
    ).setOrigin(0.5));
    this.button(root, CONTENT_CENTER_X, 584, GAME_TEXT.mainMenu.back, () => this.menu.backToMain(), 'normal', true, 176);
  }

  private renderAudioVolumeSlider(
    root: Phaser.GameObjects.Container,
    config: {
      readonly channel: AudioChannel;
      readonly label: string;
      readonly volume: number;
    },
    persistedAudioSettings: PlayerAudioSettings,
  ): void {
    const layout = MAIN_MENU_AUDIO_VOLUME_SLIDER_LAYOUT;
    const centerY = layout.rowCenterY[config.channel];
    const cardWidth = layout.card.right - layout.card.left;
    const card = this.add.graphics();
    card.fillStyle(0x0c1a24, 0.7);
    card.fillRoundedRect(
      layout.card.left,
      centerY - layout.card.height / 2,
      cardWidth,
      layout.card.height,
      layout.card.cornerRadius,
    );
    card.lineStyle(1, 0x315566, 0.5);
    card.strokeRoundedRect(
      layout.card.left,
      centerY - layout.card.height / 2,
      cardWidth,
      layout.card.height,
      layout.card.cornerRadius,
    );
    root.add(card);
    root.add(this.text(
      layout.label.x,
      centerY,
      config.label,
      11,
      UI_THEME.text.onDark,
    ).setOrigin(0, 0.5));

    const slider = this.add.graphics();
    const percentLabel = this.text(layout.percent.x, centerY, '', 12, UI_THEME.text.accent).setOrigin(1, 0.5);
    root.add([slider, percentLabel]);
    let previewVolume = config.volume;
    const draw = (volume: number): void => {
      const presentation = createMainMenuAudioVolumePresentation(volume);
      previewVolume = presentation.volume;
      slider.clear();
      slider.fillStyle(0x173647, 1);
      slider.fillRoundedRect(
        layout.track.left,
        centerY - layout.track.height / 2,
        layout.track.right - layout.track.left,
        layout.track.height,
        layout.track.height / 2,
      );
      if (presentation.filledTrackWidth > 0) {
        slider.fillStyle(UI_THEME.color.accentCyan, 0.92);
        slider.fillRoundedRect(
          layout.track.left,
          centerY - layout.track.height / 2,
          presentation.filledTrackWidth,
          layout.track.height,
          layout.track.height / 2,
        );
      }
      slider.fillStyle(UI_THEME.color.accentCyan, 1);
      slider.fillCircle(presentation.knobX, centerY, layout.knobRadius);
      slider.lineStyle(2, 0xd9f5fb, 0.8);
      slider.strokeCircle(presentation.knobX, centerY, layout.knobRadius);
      percentLabel.setText(presentation.percentLabel);
    };
    draw(previewVolume);

    const hitTarget = this.add.rectangle(
      (layout.track.left + layout.track.right) / 2,
      centerY,
      layout.track.right - layout.track.left + layout.knobRadius * 2,
      layout.track.hitHeight,
      0x000000,
      0.001,
    ).setInteractive({ cursor: 'pointer' });
    root.add(hitTarget);
    this.input.setDraggable(hitTarget);

    let activePointer: { readonly id: number; readonly downTime: number } | null = null;
    let dragged = false;
    const ownsGesture = (pointer: Phaser.Input.Pointer): boolean => activePointer?.id === pointer.id
      && activePointer.downTime === pointer.downTime;
    const previewAtPointer = (pointer: Phaser.Input.Pointer): void => {
      if (!ownsGesture(pointer)) return;
      const logicalPointer = getLogicalPointerPosition(pointer, this.cameras.main);
      const volume = getMainMenuAudioVolumeFromPointerX(logicalPointer.x);
      draw(volume);
      this.applyAudioMix(setPlayerAudioVolume(
        persistedAudioSettings,
        config.channel,
        volume,
      ));
    };
    const finishGesture = (pointer: Phaser.Input.Pointer): void => {
      if (!ownsGesture(pointer)) return;
      if (pointer.wasCanceled) {
        activePointer = null;
        draw(config.volume);
        this.applyAudioMix(persistedAudioSettings);
        return;
      }
      previewAtPointer(pointer);
      activePointer = null;
      this.applyAudioMix(setPlayerAudioVolume(
        persistedAudioSettings,
        config.channel,
        previewVolume,
      ));
      void this.menu.setAudioVolume(config.channel, previewVolume).catch(() => undefined);
    };
    const handlePointerUpOutside = (pointer: Phaser.Input.Pointer): void => finishGesture(pointer);

    hitTarget.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.button !== 0 || activePointer !== null) return;
      activePointer = { id: pointer.id, downTime: pointer.downTime };
      dragged = false;
      previewAtPointer(pointer);
    });
    hitTarget.on('dragstart', (pointer: Phaser.Input.Pointer) => {
      if (ownsGesture(pointer)) dragged = true;
    });
    hitTarget.on('drag', (pointer: Phaser.Input.Pointer) => previewAtPointer(pointer));
    hitTarget.on('dragend', (pointer: Phaser.Input.Pointer) => finishGesture(pointer));
    hitTarget.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (!dragged) finishGesture(pointer);
    });
    this.input.on('pointerupoutside', handlePointerUpOutside);
    hitTarget.once('destroy', () => {
      this.input.off('pointerupoutside', handlePointerUpOutside);
      if (activePointer === null) return;
      activePointer = null;
      this.applyAudioMix(persistedAudioSettings);
    });
  }

  private renderCredits(root: Phaser.GameObjects.Container): void {
    this.renderSectionHeader(root, MAIN_MENU_SECTION_HEADERS.credits);
    const credits = getMainMenuCredits();
    credits.forEach((credit, index) => {
      const y = 348 + index * 34;
      const card = this.add.graphics();
      card.fillStyle(0x0c1a24, index % 2 === 0 ? 0.72 : 0.5);
      card.fillRoundedRect(CONTENT_LEFT_X, y - 15, CONTENT_RIGHT_X - CONTENT_LEFT_X, 30, 5);
      card.lineStyle(1, 0x315566, 0.3);
      card.strokeRoundedRect(CONTENT_LEFT_X, y - 15, CONTENT_RIGHT_X - CONTENT_LEFT_X, 30, 5);
      root.add(card);
      root.add(this.text(CONTENT_LEFT_X + 14, y, credit.label, 9, UI_THEME.text.mutedDark).setOrigin(0, 0.5));
      root.add(this.text(CONTENT_RIGHT_X - 14, y, credit.value, 11, UI_THEME.text.onDark).setOrigin(1, 0.5));
    });
    this.button(root, CONTENT_CENTER_X, 580, GAME_TEXT.mainMenu.back, () => this.menu.backToMain(), 'normal', true, 176);
  }

  private async loadBackgroundMusicInBackground(): Promise<void> {
    const activeLoad = this.backgroundMusicLoadPromise;
    if (activeLoad !== undefined) {
      await activeLoad;
      return;
    }
    const operation = this.performBackgroundMusicLoad();
    this.backgroundMusicLoadPromise = operation;
    try {
      await operation;
    } finally {
      if (this.backgroundMusicLoadPromise === operation) this.backgroundMusicLoadPromise = undefined;
    }
  }

  private async performBackgroundMusicLoad(): Promise<void> {
    if (this.cache.audio.exists(BACKGROUND_MUSIC_PACKAGE.key)) {
      ensureBackgroundMusic(this);
      return;
    }
    if (!this.backgroundMusicLoadGate.begin()) return;
    let audioKey: string = BACKGROUND_MUSIC_PACKAGE.key;
    let binaryKey = `integrity.${BACKGROUND_MUSIC_PACKAGE.key}`;
    let objectUrlLease: BackgroundMusicObjectUrlLease | undefined;
    try {
      const plan = createBackgroundMusicBackgroundLoadPlan(this.sys.game.device.audio);
      audioKey = plan.key;
      binaryKey = plan.binaryKey;
      await this.startActiveLoaderBatch('background music bytes', () => {
        this.load.binary(plan.binaryKey, resolveRuntimeAssetRequestUrl(plan.url));
      });
      const verifiedBytes = await verifyAndReleaseRuntimeCacheEntry<ArrayBuffer>(
        {
          get: (key) => this.cache.binary.get(key) as ArrayBuffer | undefined,
          remove: (key) => this.cache.binary.remove(key),
        },
        plan.binaryKey,
        'background music source',
        (bytes) => assertSha256(bytes, plan.sha256, 'background music source'),
      );
      if (this.backgroundMusicLoadGate.state !== 'loading') {
        throw new Error('Background music loading was cancelled before audio decoding.');
      }

      const objectUrl = URL.createObjectURL(new Blob([verifiedBytes], { type: plan.mimeType }));
      let objectUrlOwnedByLifecycle = false;
      try {
        await this.startActiveLoaderBatch('background music audio', () => {
          this.load.audio(plan.key, objectUrl, { instances: plan.instances });
        });
        objectUrlLease = retainBackgroundMusicObjectUrlForAudioCache({
          objectUrl,
          html5Audio: this.sound instanceof Phaser.Sound.HTML5AudioSoundManager,
          audioCacheEntry: this.cache.audio.get(plan.key),
          gameEvents: this.sys.game.events,
          requestHtml5AudioUnlock: () => (this.sound as Phaser.Sound.HTML5AudioSoundManager).unlock(),
          revokeObjectUrl: (url) => URL.revokeObjectURL(url),
        });
        objectUrlOwnedByLifecycle = true;
      } finally {
        if (!objectUrlOwnedByLifecycle) URL.revokeObjectURL(objectUrl);
      }
      if (!this.backgroundMusicLoadGate.complete()) {
        objectUrlLease.release();
        this.cache.audio.remove(plan.key);
        return;
      }
      if (!ensureBackgroundMusic(this)) {
        throw new Error('Background music entered the audio loader cache but could not start.');
      }
      objectUrlLease = undefined;
    } catch (error) {
      objectUrlLease?.release();
      this.cache.binary.remove(binaryKey);
      this.cache.audio.remove(audioKey);
      this.backgroundMusicLoadGate.fail();
      console.error('Background music failed integrity-checked background loading; menu remains available.', error);
    }
  }

  private startActiveLoaderBatch(label: string, queue: () => void): Promise<void> {
    if (this.load.isLoading()) return Promise.reject(new Error(`Cannot start ${label} while another loader batch is active.`));
    return new Promise((resolve, reject) => {
      let loadError: Error | undefined;
      const cleanup = (): void => {
        this.load.off(Phaser.Loader.Events.FILE_LOAD_ERROR, handleFileLoadError);
        this.load.off(Phaser.Loader.Events.COMPLETE, handleComplete);
        this.cancelBackgroundMusicLoader = undefined;
      };
      const handleFileLoadError = (file: Phaser.Loader.File): void => {
        loadError ??= new Error(`${label} failed to load '${file.key}'.`);
      };
      const handleComplete = (): void => {
        cleanup();
        if (loadError !== undefined) reject(loadError);
        else resolve();
      };
      this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, handleFileLoadError);
      this.load.once(Phaser.Loader.Events.COMPLETE, handleComplete);
      this.cancelBackgroundMusicLoader = () => {
        cleanup();
        reject(new Error(`${label} was cancelled because the main menu shut down.`));
      };
      try {
        queue();
        this.load.start();
      } catch (error) {
        cleanup();
        reject(error);
      }
    });
  }

  private applyAssetResolution(resolution: RuntimeAssetResolution): void {
    const activeResolution = resolveAssetResolution(this.registry.get(RUNTIME_ASSET_RESOLUTION_KEY));
    if (resolution === activeResolution) return;
    this.stopStaticTimer();
    this.root?.destroy(true);
    this.root = undefined;
    this.interfaceLayer = undefined;
    this.releaseRuntimeAssetResidency();
    this.registry.set(RUNTIME_ASSET_RESOLUTION_KEY, resolution);
    applyRuntimeRenderQuality(this.scale, resolution);
    this.scene.start(SCENE_KEYS.boot);
  }

  private handleDeleteSlot(slotId: SaveSlotId, confirming: boolean): void {
    if (confirming) {
      void this.menu.confirmDeleteSaveSlot(slotId);
      return;
    }
    this.menu.requestDeleteSaveSlot(slotId);
  }

  private async selectSlot(slotId: SaveSlotId): Promise<void> {
    if (this.entryTransitionActive || !this.gameBundleEntryGate.beginSelection()) return;
    const gate = this.gameBundleEntryGate;
    const runToken = this.mainMenuRunToken;
    let runtime: ReturnType<typeof createSlotBoundOfficeGameRuntime> | undefined;
    try {
      const selected = await this.menu.selectSaveSlot(slotId);
      if (!this.isSlotSelectionRunCurrent(gate, runToken)) return;
      if (!selected.ok || this.entryTransitionActive) {
        gate.cancelSelection();
        return;
      }
      const repository = this.registry.get(SAVE_REPOSITORY_KEY) as SaveRepository;
      const playerSettings = await repository.loadPlayerSettings();
      if (!this.isSlotSelectionRunCurrent(gate, runToken)) return;
      runtime = createSlotBoundOfficeGameRuntime({
        repository,
        slotId: selected.slotId,
        initialState: selected.state,
        initialPlayerSettings: playerSettings,
        developmentCheatsEnabled: import.meta.env.DEV,
      });
      if (!this.isSlotSelectionRunCurrent(gate, runToken)) return;
      this.pendingOfficeRuntime = runtime;
      this.pendingSaveSlotId = selected.slotId;
      if (!this.isSlotSelectionRunCurrent(gate, runToken)) {
        this.cleanupPendingSlotRuntime(runtime);
        return;
      }
      this.registry.set(OFFICE_GAME_RUNTIME_KEY, runtime);
      if (!this.isSlotSelectionRunCurrent(gate, runToken)) {
        this.cleanupPendingSlotRuntime(runtime);
        return;
      }
      this.registry.set(ACTIVE_SAVE_SLOT_KEY, selected.slotId);
      if (!this.isSlotSelectionRunCurrent(gate, runToken)) {
        this.cleanupPendingSlotRuntime(runtime);
        return;
      }
      if (!gate.beginBundleLoad()) {
        this.cleanupPendingSlotRuntime(runtime);
        return;
      }
      const runtimeForCallbacks = runtime;
      this.input.enabled = false;
      this.scene.launch(SCENE_KEYS.boot, {
        phase: 'game-bundle',
        onReady: () => {
          if (this.gameBundleEntryGate !== gate || !gate.complete()) return;
          this.releasePendingSlotRuntimeOwnership(runtimeForCallbacks);
          this.playMonitorEntry(() => {
            this.stopMainMenuAfterBackgroundMusicSettles();
          });
        },
        onFailure: (error: Error) => {
          if (this.gameBundleEntryGate !== gate || !gate.fail()) return;
          this.cleanupPendingSlotRuntime(runtimeForCallbacks);
          console.error('Game bundle rejected before monitor entry (fail-closed).', error);
        },
      });
      this.scene.bringToTop(SCENE_KEYS.boot);
    } catch (error) {
      this.cleanupPendingSlotRuntime(runtime);
      if (this.isSlotSelectionRunCurrent(gate, runToken)) gate.cancelSelection();
      console.error('Save slot selection failed before game-bundle loading.', error);
    }
  }

  private isSlotSelectionRunCurrent(gate: BootGameBundleEntryGate, runToken: number): boolean {
    return this.mainMenuRunToken === runToken
      && this.gameBundleEntryGate === gate
      && gate.state === 'selecting'
      && this.sys.isActive();
  }

  private releasePendingSlotRuntimeOwnership(
    runtime: ReturnType<typeof createSlotBoundOfficeGameRuntime>,
  ): void {
    if (this.pendingOfficeRuntime !== runtime) return;
    this.pendingOfficeRuntime = undefined;
    this.pendingSaveSlotId = undefined;
  }

  private cleanupPendingSlotRuntime(
    runtime: ReturnType<typeof createSlotBoundOfficeGameRuntime> | undefined = this.pendingOfficeRuntime,
  ): void {
    if (runtime === undefined || this.pendingOfficeRuntime !== runtime) return;
    const slotId = this.pendingSaveSlotId;
    this.pendingOfficeRuntime = undefined;
    this.pendingSaveSlotId = undefined;
    if (this.registry.get(OFFICE_GAME_RUNTIME_KEY) !== runtime) return;
    if (slotId !== undefined && this.registry.get(ACTIVE_SAVE_SLOT_KEY) === slotId) {
      this.registry.remove(ACTIVE_SAVE_SLOT_KEY);
    }
    if (this.registry.get(OFFICE_GAME_RUNTIME_KEY) === runtime) {
      this.registry.remove(OFFICE_GAME_RUNTIME_KEY);
    }
  }

  private stopMainMenuAfterBackgroundMusicSettles(): void {
    const pendingLoad = this.backgroundMusicLoadPromise;
    if (pendingLoad === undefined) {
      this.scene.stop(SCENE_KEYS.mainMenu);
      return;
    }
    void pendingLoad.finally(() => {
      if (!this.entryTransitionActive) return;
      this.scene.stop(SCENE_KEYS.mainMenu);
    });
  }

  private releaseRuntimeAssetResidency(): void {
    const residency = this.registry.get(RUNTIME_ASSET_RESIDENCY_REGISTRY_KEY) as RuntimeAssetResidency | undefined;
    if (residency === undefined) return;
    releaseRuntimeAssetResidency(residency, {
      getAnimationKeysForTexture: (textureKey) => this.textures.exists(textureKey)
        ? this.anims.getAnimsFromTexture(textureKey)
        : [],
      removeAnimation: (animationKey) => {
        if (this.anims.exists(animationKey)) this.anims.remove(animationKey);
      },
      removeTexture: (textureKey) => {
        if (this.textures.exists(textureKey)) this.textures.remove(textureKey);
      },
      removeRegistry: (registryKey) => this.registry.remove(registryKey),
      removeBinaryCache: (cacheKey) => this.cache.binary.remove(cacheKey),
      removeTextCache: (cacheKey) => this.cache.text.remove(cacheKey),
    });
    this.registry.remove(RUNTIME_ASSET_RESIDENCY_REGISTRY_KEY);
  }

  private playMonitorEntry(onComplete: () => void): void {
    if (this.entryTransitionActive) return;
    const root = this.root;
    const interfaceLayer = this.interfaceLayer;
    const staticGraphics = this.staticGraphics;
    if (root === undefined || interfaceLayer === undefined || staticGraphics === undefined) {
      throw new Error('Monitor entry requires a rendered menu root and active static layer.');
    }

    this.entryTransitionActive = true;
    this.input.enabled = false;
    const entry = createMonitorEntryPresentation(GAME_WIDTH, GAME_HEIGHT);
    this.tweens.add({
      targets: interfaceLayer,
      alpha: 0,
      delay: entry.timeline.interfaceFade.startMs,
      duration: entry.timeline.interfaceFade.durationMs,
      ease: 'Sine.easeIn',
    });
    this.tweens.add({
      targets: staticGraphics,
      alpha: 1,
      delay: entry.timeline.staticSurge.startMs,
      duration: entry.timeline.staticSurge.durationMs,
      ease: 'Sine.easeInOut',
    });
    this.tweens.add({
      targets: root,
      x: entry.to.x,
      y: entry.to.y,
      scaleX: entry.to.scale,
      scaleY: entry.to.scale,
      delay: entry.timeline.zoom.startMs,
      duration: entry.timeline.zoom.durationMs,
      ease: 'Cubic.easeInOut',
    });
    this.tweens.add({
      targets: staticGraphics,
      alpha: 0,
      delay: entry.timeline.staticFadeOut.startMs,
      duration: entry.timeline.staticFadeOut.durationMs,
      ease: 'Sine.easeOut',
      onComplete: () => {
        if (!this.entryTransitionActive) return;
        onComplete();
      },
    });
    this.tweens.add({
      targets: root,
      alpha: 0,
      delay: entry.timeline.inGameFadeIn.startMs,
      duration: entry.timeline.inGameFadeIn.durationMs,
      ease: MONITOR_ENTRY_FADE_EASE,
    });
    this.time.delayedCall(entry.timeline.inGameFadeIn.startMs, () => {
      if (!this.entryTransitionActive) return;
      const transitionData = { entryFadeInDurationMs: entry.timeline.inGameFadeIn.durationMs };
      this.scene.launch(SCENE_KEYS.office, transitionData);
      this.scene.launch(SCENE_KEYS.ui, transitionData);
      this.scene.moveBelow(SCENE_KEYS.mainMenu, SCENE_KEYS.office);
      this.scene.moveBelow(SCENE_KEYS.mainMenu, SCENE_KEYS.ui);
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
    options: { readonly soundCue?: UiSoundCue | false } = {},
  ): void {
    root.add(new Button(this, x, y, {
      label,
      onClick,
      tone,
      enabled,
      width,
      height: 38,
      soundCue: options.soundCue,
    }));
  }

  private text(x: number, y: number, value: string, size: number, color: string): Phaser.GameObjects.Text {
    return this.add.text(x, y, value, { fontFamily: UI_THEME.typography.fontFamily, fontSize: `${size}px`, color, align: 'center' });
  }
}
