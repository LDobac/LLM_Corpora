import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../game/config';
import { UI_THEME } from '../ui/UiTheme';
import { resolveAssetResolution, resolveRuntimeAssetFailure, type RuntimeAssetResolution } from '../game/assets/RuntimeAssetContract';
import { assertSha256, assertTextSha256 } from '../game/assets/RuntimeAssetIntegrity';
import { resolveRuntimeAssetRequestUrl } from '../game/assets/RuntimeAssetRequestUrl';
import {
  resolveBootAssetLoadingPolicy,
  type BootAssetLoadingPolicy,
} from '../game/assets/BootAssetLoadingPolicy';
import {
  RUNTIME_ASSET_RESIDENCY_REGISTRY_KEY,
  createRuntimeAssetResidency,
  mergeRuntimeAssetResidency,
  verifyAndReleaseRuntimeCacheEntry,
  type RuntimeAssetResidency,
} from '../game/assets/RuntimeIntegrityCacheLifecycle';
import {
  STARTUP_SPLASH_PACKAGE,
  assertStartupSplashTextureDimensions,
  createStartupSplashIntegrityPreloadPlan,
  createStartupSplashScenePack,
} from '../game/assets/StartupSplashPackage';
import { createTutorialAiTutorLogoPreloadPlan } from '../game/assets/TutorialAiTutorLogoPackage';
import {
  createBridgeBayRuntimePackageFromItemAtlas,
  type ParsedBridgeBayRuntimePackage,
} from '../game/assets/BridgeBayRuntimePackage';
import { RESEARCH_SEAT_RUNTIME_PACKAGE_KEY, RUNTIME_ASSET_DEV_FALLBACK_KEY, RUNTIME_ASSET_DIAGNOSTIC_KEY, RUNTIME_ASSET_RESOLUTION_KEY } from '../game/runtime/RegistryKeys';
import { createRuntimeAssetDiagnostic } from '../game/assets/RuntimeAssetDiagnostic';
import {
  STANDALONE_RUNTIME_PACKAGE_REGISTRY_KEY,
  createStandaloneRuntimePackagesFromItemAtlas,
  type ParsedStandaloneRuntimePackages,
} from '../game/assets/StandaloneRuntimePackages';
import {
  VISUAL_PRODUCTION_PACKAGE_REGISTRY_KEY,
  createVisualProductionPackageFromItemAtlas,
  type VisualProductionPackage,
} from '../game/assets/VisualProductionPackage';
import {
  PERSONAL_PC_DESK_PACKAGE_REGISTRY_KEY,
  createPersonalPcDeskPackageFromItemAtlas,
  type PersonalPcDeskPackage,
} from '../game/assets/PersonalPcDeskPackage';
import {
  PERSONAL_PC_DESK_R03_PROVISIONAL_ACTIVATION_AUTHORIZATION,
  PERSONAL_PC_DESK_R03_PROVISIONAL_ACTIVATION_REGISTRY_KEY,
  createPersonalPcDeskR03SemanticActivation,
  type PersonalPcDeskR03ProvisionalActivation,
} from '../game/assets/PersonalPcDeskR03ProvisionalActivation';
import {
  RUNTIME_ITEM_ATLAS_MANIFEST_CACHE_KEY,
  RUNTIME_ITEM_ATLAS_MANIFEST_SHA256,
  RUNTIME_ITEM_ATLAS_MANIFEST_URL,
  RUNTIME_ITEM_ATLAS_PACKAGE_REGISTRY_KEY,
  assertRuntimeItemAtlasTextureContract,
  createRuntimeItemAtlasPreloadPlan,
  parseRuntimeItemAtlasPackage,
  type RuntimeItemAtlasPackage,
  type RuntimeItemAtlasPreloadPlan,
} from '../game/assets/RuntimeItemAtlasPackage';
import {
  CHARACTER_APPEARANCE_POOL_MANIFEST_CACHE_KEY,
  CHARACTER_APPEARANCE_POOL_MANIFEST_SHA256,
  CHARACTER_APPEARANCE_POOL_MANIFEST_URL,
  CHARACTER_APPEARANCE_POOL_REGISTRY_KEY,
  createCharacterAppearanceRolePreloadPlan,
  parseCharacterAppearancePoolPackage,
  type CharacterAppearancePoolPackage,
  type CharacterAppearancePreloadPlan,
  type CharacterRuntimeAtlasPreload,
} from '../game/assets/CharacterAppearancePoolPackage';
import {
  CHARACTER_APPEARANCE_RESEARCH_SEAT_MANIFEST_CACHE_KEY,
  CHARACTER_APPEARANCE_RESEARCH_SEAT_MANIFEST_SHA256,
  CHARACTER_APPEARANCE_RESEARCH_SEAT_MANIFEST_URL,
  CHARACTER_APPEARANCE_RESEARCH_SEAT_REGISTRY_KEY,
  createCharacterAppearanceResearchSeatPreloadPlan,
  parseCharacterAppearanceResearchSeatPackage,
  type CharacterAppearanceResearchSeatPackage,
} from '../game/assets/CharacterAppearanceResearchSeatPackage';
import {
  CHARACTER_THUMBNAIL_MANIFEST_CACHE_KEY,
  CHARACTER_THUMBNAIL_MANIFEST_SHA256,
  CHARACTER_THUMBNAIL_MANIFEST_URL,
  CHARACTER_THUMBNAIL_PACKAGE_REGISTRY_KEY,
  createCharacterThumbnailPreloadPlan,
  parseCharacterThumbnailPackage,
  type CharacterThumbnailPackage,
} from '../game/assets/CharacterThumbnailPackage';
import {
  FACILITY_TILE_ATLAS_MANIFEST_CACHE_KEY,
  FACILITY_TILE_ATLAS_MANIFEST_SHA256,
  FACILITY_TILE_ATLAS_MANIFEST_URL,
  FACILITY_TILE_ATLAS_PACKAGE_REGISTRY_KEY,
  assertFacilityTileAtlasTextureContract,
  createFacilityTileAtlasPreloadPlan,
  parseFacilityTileAtlasPackage,
  type FacilityTileAtlasPackage,
  type FacilityTileAtlasPreloadPlan,
} from '../game/assets/FacilityTileAtlasPackage';
import {
  MONITOR_META_MANIFEST_CACHE_KEY,
  MONITOR_META_MANIFEST_SHA256,
  MONITOR_META_MANIFEST_URL,
  MONITOR_META_PACKAGE_REGISTRY_KEY,
  assertMonitorMetaTextureDimensions,
  createMonitorMetaTitlePreloadPlan,
  parseMonitorMetaPackage,
  type MonitorMetaPackage,
  type MonitorMetaTitlePreloadPlan,
} from '../game/assets/MonitorMetaPackage';
import { getMonitorRoomAsset } from './MonitorPresentation';
import { applyTextRenderQuality, configureSceneLogicalViewport, getSceneRenderQuality } from './SceneRenderQuality';
import {
  BOOT_LOADING_LAYOUT,
  createBootLoadingPresentation,
  type BootLoadingPhase,
} from './BootLoadingPresentation';
import { removeStartupLoadingShellAfterFirstRender } from './StartupLoadingShell';
import { createStartupSplashImage } from './StartupSplashPresentation';

const STARTUP_LOADING_ELEMENT_ID = 'startup-loading';
const BOOT_LOADING_BACKGROUND_COLOR = 0x071018;
const BOOT_LOADING_PANEL_COLOR = 0x071018;
const BOOT_LOADING_PANEL_BORDER_COLOR = 0x285064;
const BOOT_LOADING_TRACK_COLOR = 0x183341;
const BOOT_LOADING_FILL_COLOR = 0x58cce9;

type CharacterAtlasPreload = Pick<CharacterRuntimeAtlasPreload,
  | 'key'
  | 'imageUrl'
  | 'imageSha256'
  | 'atlasUrl'
  | 'atlasSha256'
  | 'dimensions'
  | 'imageBinaryKey'
  | 'atlasTextKey'
>;

export class BootScene extends Phaser.Scene {
  private loadingPolicy: BootAssetLoadingPolicy = resolveBootAssetLoadingPolicy();
  private loadFailed = false;
  private resolution: RuntimeAssetResolution = '1x';
  private runtimeItemAtlasPackage?: RuntimeItemAtlasPackage;
  private runtimeItemAtlasPlan?: RuntimeItemAtlasPreloadPlan;
  private runtimeItemAtlasContractError?: Error;
  private characterAppearancePool?: CharacterAppearancePoolPackage;
  private characterAppearancePlan?: CharacterAppearancePreloadPlan;
  private characterAppearanceContractError?: Error;
  private characterAppearanceResearchSeat?: CharacterAppearanceResearchSeatPackage;
  private characterAppearanceResearchSeatPlan?: ReturnType<typeof createCharacterAppearanceResearchSeatPreloadPlan>;
  private characterAppearanceResearchSeatContractError?: Error;
  private characterThumbnailPackage?: CharacterThumbnailPackage;
  private characterThumbnailPlan?: ReturnType<typeof createCharacterThumbnailPreloadPlan>;
  private characterThumbnailContractError?: Error;
  private readonly queuedCharacterAtlasKeys = new Set<string>();
  private facilityTileAtlasPackage?: FacilityTileAtlasPackage;
  private facilityTileAtlasPlan?: FacilityTileAtlasPreloadPlan;
  private facilityTileAtlasContractError?: Error;
  private monitorMetaPackage?: MonitorMetaPackage;
  private monitorMetaPlan?: MonitorMetaTitlePreloadPlan;
  private monitorMetaContractError?: Error;
  private readonly queuedRuntimeTextureKeys = new Set<string>();
  private readonly preexistingRuntimeTextureKeys = new Set<string>();
  private readonly transientBinaryCacheKeys = new Set<string>();
  private readonly transientTextCacheKeys = new Set<string>();
  private readonly validatedCharacterAtlasKeys = new Set<string>();
  private loadingGraphics?: Phaser.GameObjects.Graphics;
  private loadingStatusText?: Phaser.GameObjects.Text;
  private loadingPercentageText?: Phaser.GameObjects.Text;
  private displayedLoadProgress = 0;

  constructor() {
    super({ key: SCENE_KEYS.boot, pack: createStartupSplashScenePack(resolveRuntimeAssetRequestUrl) });
  }

  init(data?: unknown): void {
    this.loadingPolicy = resolveBootAssetLoadingPolicy(data);
    this.loadFailed = false;
    this.runtimeItemAtlasPackage = undefined;
    this.runtimeItemAtlasPlan = undefined;
    this.runtimeItemAtlasContractError = undefined;
    this.characterAppearancePool = undefined;
    this.characterAppearancePlan = undefined;
    this.characterAppearanceContractError = undefined;
    this.characterAppearanceResearchSeat = undefined;
    this.characterAppearanceResearchSeatPlan = undefined;
    this.characterAppearanceResearchSeatContractError = undefined;
    this.characterThumbnailPackage = undefined;
    this.characterThumbnailPlan = undefined;
    this.characterThumbnailContractError = undefined;
    this.facilityTileAtlasPackage = undefined;
    this.facilityTileAtlasPlan = undefined;
    this.facilityTileAtlasContractError = undefined;
    this.monitorMetaPackage = undefined;
    this.monitorMetaPlan = undefined;
    this.monitorMetaContractError = undefined;
    this.queuedCharacterAtlasKeys.clear();
    this.queuedRuntimeTextureKeys.clear();
    this.preexistingRuntimeTextureKeys.clear();
    this.transientBinaryCacheKeys.clear();
    this.transientTextCacheKeys.clear();
    this.validatedCharacterAtlasKeys.clear();
    this.loadingGraphics = undefined;
    this.loadingStatusText = undefined;
    this.loadingPercentageText = undefined;
    this.displayedLoadProgress = 0;
  }

  preload(): void {
    this.resolution = resolveAssetResolution(this.registry.get(RUNTIME_ASSET_RESOLUTION_KEY));
    this.createLoadingScreen();
    this.load.on(Phaser.Loader.Events.PROGRESS, this.handleLoadProgress, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.load.off(Phaser.Loader.Events.PROGRESS, this.handleLoadProgress, this);
    });
    this.load.once(Phaser.Loader.Events.FILE_LOAD_ERROR, () => { this.loadFailed = true; });
    if (this.loadingPolicy.loadTitleBundle) this.queueTitleBundle();
    if (this.loadingPolicy.loadGameBundle) this.queueGameBundle();
  }

  private queueTitleBundle(): void {
    const splash = createStartupSplashIntegrityPreloadPlan();
    this.queueBinary(splash.binaryKey, splash.url);
    this.queueMonitorMetaManifest();
  }

  private queueGameBundle(): void {
    const tutorialTutorLogo = createTutorialAiTutorLogoPreloadPlan(this.resolution);
    this.trackRuntimeTexture(tutorialTutorLogo.key);
    this.load.atlas(tutorialTutorLogo.key, resolveRuntimeAssetRequestUrl(tutorialTutorLogo.url), tutorialTutorLogo.atlasData);
    this.queueBinary(tutorialTutorLogo.binaryKey, tutorialTutorLogo.url);
    this.queueRuntimeItemAtlasManifest();
    this.queueCharacterAppearanceManifest();
    this.queueCharacterAppearanceResearchSeatManifest();
    this.queueCharacterThumbnailManifest();
    this.queueFacilityTileAtlasManifest();
  }

  private queueRuntimeItemAtlasManifest(): void {
    const cachedItemAtlasManifest = this.cache.text.get(RUNTIME_ITEM_ATLAS_MANIFEST_CACHE_KEY) as string | undefined;
    this.transientTextCacheKeys.add(RUNTIME_ITEM_ATLAS_MANIFEST_CACHE_KEY);
    if (cachedItemAtlasManifest !== undefined) {
      this.queueRuntimeItemAtlasAssets(cachedItemAtlasManifest);
    } else {
      this.load.once(`filecomplete-text-${RUNTIME_ITEM_ATLAS_MANIFEST_CACHE_KEY}`, (_key: string, _type: string, data: unknown) => {
        if (typeof data !== 'string') {
          this.runtimeItemAtlasContractError = new Error('Runtime item atlas manifest did not load as text.');
          return;
        }
        this.queueRuntimeItemAtlasAssets(data);
      });
      this.load.text(RUNTIME_ITEM_ATLAS_MANIFEST_CACHE_KEY, resolveRuntimeAssetRequestUrl(RUNTIME_ITEM_ATLAS_MANIFEST_URL));
    }
  }

  private queueCharacterAppearanceManifest(): void {
    const cachedAppearanceManifest = this.cache.text.get(CHARACTER_APPEARANCE_POOL_MANIFEST_CACHE_KEY) as string | undefined;
    this.transientTextCacheKeys.add(CHARACTER_APPEARANCE_POOL_MANIFEST_CACHE_KEY);
    if (cachedAppearanceManifest !== undefined) {
      this.queueCharacterAppearanceAssets(cachedAppearanceManifest);
    } else {
      this.load.once(`filecomplete-text-${CHARACTER_APPEARANCE_POOL_MANIFEST_CACHE_KEY}`, (_key: string, _type: string, data: unknown) => {
        if (typeof data !== 'string') {
          this.characterAppearanceContractError = new Error('Character appearance manifest did not load as text.');
          return;
        }
        this.queueCharacterAppearanceAssets(data);
      });
      this.load.text(CHARACTER_APPEARANCE_POOL_MANIFEST_CACHE_KEY, resolveRuntimeAssetRequestUrl(CHARACTER_APPEARANCE_POOL_MANIFEST_URL));
    }
  }

  private queueCharacterAppearanceResearchSeatManifest(): void {
    const cachedResearchSeatAppearanceManifest = this.cache.text.get(CHARACTER_APPEARANCE_RESEARCH_SEAT_MANIFEST_CACHE_KEY) as string | undefined;
    this.transientTextCacheKeys.add(CHARACTER_APPEARANCE_RESEARCH_SEAT_MANIFEST_CACHE_KEY);
    if (cachedResearchSeatAppearanceManifest !== undefined) {
      this.queueCharacterAppearanceResearchSeatAssets(cachedResearchSeatAppearanceManifest);
    } else {
      this.load.once(`filecomplete-text-${CHARACTER_APPEARANCE_RESEARCH_SEAT_MANIFEST_CACHE_KEY}`, (_key: string, _type: string, data: unknown) => {
        if (typeof data !== 'string') {
          this.characterAppearanceResearchSeatContractError = new Error('Research-seat appearance manifest did not load as text.');
          return;
        }
        this.queueCharacterAppearanceResearchSeatAssets(data);
      });
      this.load.text(CHARACTER_APPEARANCE_RESEARCH_SEAT_MANIFEST_CACHE_KEY, resolveRuntimeAssetRequestUrl(CHARACTER_APPEARANCE_RESEARCH_SEAT_MANIFEST_URL));
    }
  }

  private queueCharacterThumbnailManifest(): void {
    const cachedCharacterThumbnailManifest = this.cache.text.get(CHARACTER_THUMBNAIL_MANIFEST_CACHE_KEY) as string | undefined;
    this.transientTextCacheKeys.add(CHARACTER_THUMBNAIL_MANIFEST_CACHE_KEY);
    if (cachedCharacterThumbnailManifest !== undefined) {
      this.queueCharacterThumbnailAssets(cachedCharacterThumbnailManifest);
    } else {
      this.load.once(`filecomplete-text-${CHARACTER_THUMBNAIL_MANIFEST_CACHE_KEY}`, (_key: string, _type: string, data: unknown) => {
        if (typeof data !== 'string') {
          this.characterThumbnailContractError = new Error('Character thumbnail manifest did not load as text.');
          return;
        }
        this.queueCharacterThumbnailAssets(data);
      });
      this.load.text(CHARACTER_THUMBNAIL_MANIFEST_CACHE_KEY, resolveRuntimeAssetRequestUrl(CHARACTER_THUMBNAIL_MANIFEST_URL));
    }
  }

  private queueFacilityTileAtlasManifest(): void {
    const cachedFacilityAtlasManifest = this.cache.text.get(FACILITY_TILE_ATLAS_MANIFEST_CACHE_KEY) as string | undefined;
    this.transientTextCacheKeys.add(FACILITY_TILE_ATLAS_MANIFEST_CACHE_KEY);
    if (cachedFacilityAtlasManifest !== undefined) {
      this.queueFacilityTileAtlasAssets(cachedFacilityAtlasManifest);
    } else {
      this.load.once(`filecomplete-text-${FACILITY_TILE_ATLAS_MANIFEST_CACHE_KEY}`, (_key: string, _type: string, data: unknown) => {
        if (typeof data !== 'string') {
          this.facilityTileAtlasContractError = new Error('Facility tile atlas manifest did not load as text.');
          return;
        }
        this.queueFacilityTileAtlasAssets(data);
      });
      this.load.text(FACILITY_TILE_ATLAS_MANIFEST_CACHE_KEY, resolveRuntimeAssetRequestUrl(FACILITY_TILE_ATLAS_MANIFEST_URL));
    }
  }

  private queueMonitorMetaManifest(): void {
    const cachedMonitorMetaManifest = this.cache.text.get(MONITOR_META_MANIFEST_CACHE_KEY) as string | undefined;
    this.transientTextCacheKeys.add(MONITOR_META_MANIFEST_CACHE_KEY);
    if (cachedMonitorMetaManifest !== undefined) {
      this.queueMonitorMetaAssets(cachedMonitorMetaManifest);
    } else {
      this.load.once(`filecomplete-text-${MONITOR_META_MANIFEST_CACHE_KEY}`, (_key: string, _type: string, data: unknown) => {
        if (typeof data !== 'string') {
          this.monitorMetaContractError = new Error('Monitor meta manifest did not load as text.');
          return;
        }
        this.queueMonitorMetaAssets(data);
      });
      this.load.text(MONITOR_META_MANIFEST_CACHE_KEY, resolveRuntimeAssetRequestUrl(MONITOR_META_MANIFEST_URL));
    }
  }

  create(): void {
    configureSceneLogicalViewport(this);
    this.renderLoadingScreen(1, 'validating');
    void this.validateAndContinue();
  }

  private createLoadingScreen(): void {
    configureSceneLogicalViewport(this);
    if (this.loadingPolicy.loadStartupSplash) {
      this.cameras.main.setBackgroundColor(BOOT_LOADING_BACKGROUND_COLOR);
      createStartupSplashImage(this);
    } else {
      this.add.rectangle(
        GAME_WIDTH / 2,
        GAME_HEIGHT / 2,
        GAME_WIDTH,
        GAME_HEIGHT,
        BOOT_LOADING_BACKGROUND_COLOR,
        0.88,
      ).setDepth(0);
    }
    this.loadingGraphics = this.add.graphics().setDepth(1);
    this.loadingStatusText = this.add.text(BOOT_LOADING_LAYOUT.centerX, BOOT_LOADING_LAYOUT.statusY, '', {
      color: '#9fc5d1',
      fontFamily: UI_THEME.typography.fontFamily,
      fontSize: '13px',
    }).setOrigin(0.5).setDepth(2);
    this.loadingPercentageText = this.add.text(
      BOOT_LOADING_LAYOUT.centerX,
      BOOT_LOADING_LAYOUT.percentageY,
      '',
      { color: '#58cce9', fontFamily: 'monospace', fontSize: '12px' },
    ).setOrigin(0.5).setDepth(2);
    this.renderLoadingScreen(0, 'loading');
    const renderQuality = getSceneRenderQuality(this);
    applyTextRenderQuality(this.loadingStatusText, renderQuality);
    applyTextRenderQuality(this.loadingPercentageText, renderQuality);
    if (this.loadingPolicy.loadStartupSplash) this.dismissStartupLoadingShell();
  }

  private handleLoadProgress(progress: number): void {
    this.displayedLoadProgress = Math.max(this.displayedLoadProgress, progress);
    this.renderLoadingScreen(this.displayedLoadProgress, 'loading');
  }

  private renderLoadingScreen(progress: number, phase: BootLoadingPhase): void {
    const presentation = createBootLoadingPresentation(progress, phase);
    this.loadingStatusText?.setText(presentation.statusLabel);
    this.loadingPercentageText?.setText(presentation.percentageLabel);
    this.loadingGraphics?.clear();
    this.loadingGraphics?.fillStyle(BOOT_LOADING_PANEL_COLOR, 0.88);
    this.loadingGraphics?.fillRoundedRect(
      BOOT_LOADING_LAYOUT.panelX,
      BOOT_LOADING_LAYOUT.panelY,
      BOOT_LOADING_LAYOUT.panelWidth,
      BOOT_LOADING_LAYOUT.panelHeight,
      12,
    );
    this.loadingGraphics?.lineStyle(1, BOOT_LOADING_PANEL_BORDER_COLOR, 0.9);
    this.loadingGraphics?.strokeRoundedRect(
      BOOT_LOADING_LAYOUT.panelX,
      BOOT_LOADING_LAYOUT.panelY,
      BOOT_LOADING_LAYOUT.panelWidth,
      BOOT_LOADING_LAYOUT.panelHeight,
      12,
    );
    this.loadingGraphics?.fillStyle(BOOT_LOADING_TRACK_COLOR, 1);
    this.loadingGraphics?.fillRoundedRect(
      BOOT_LOADING_LAYOUT.barX,
      BOOT_LOADING_LAYOUT.barY,
      BOOT_LOADING_LAYOUT.barWidth,
      BOOT_LOADING_LAYOUT.barHeight,
      BOOT_LOADING_LAYOUT.barHeight / 2,
    );
    if (presentation.filledWidth > 0) {
      this.loadingGraphics?.fillStyle(BOOT_LOADING_FILL_COLOR, 1);
      this.loadingGraphics?.fillRoundedRect(
        BOOT_LOADING_LAYOUT.barX,
        BOOT_LOADING_LAYOUT.barY,
        presentation.filledWidth,
        BOOT_LOADING_LAYOUT.barHeight,
        BOOT_LOADING_LAYOUT.barHeight / 2,
      );
    }
  }

  private dismissStartupLoadingShell(): void {
    const shell = document.getElementById(STARTUP_LOADING_ELEMENT_ID);
    if (shell === null) return;
    removeStartupLoadingShellAfterFirstRender(this.game.events, Phaser.Core.Events.POST_RENDER, shell);
  }

  private async validateAndContinue(): Promise<void> {
    try {
      if (this.loadFailed) throw new Error('One or more accepted runtime package files failed to load.');
      if (this.loadingPolicy.loadTitleBundle) await this.validateTitleBundle();
      if (this.loadingPolicy.loadGameBundle) await this.validateGameBundle();
      this.cleanupTransientIntegrityCaches();
      this.registry.remove(RUNTIME_ASSET_DIAGNOSTIC_KEY);
      if (this.loadingPolicy.continuation === 'main-menu') {
        this.scene.start(SCENE_KEYS.mainMenu);
      } else {
        this.scene.stop(SCENE_KEYS.boot);
        this.loadingPolicy.onReady();
      }
    } catch (error) {
      const rejection = error instanceof Error ? error : new Error(String(error));
      this.cleanupTransientIntegrityCaches();
      this.removeNewlyQueuedRuntimeTextures();
      if (this.loadingPolicy.continuation === 'callback') {
        this.loadingPolicy.onFailure(rejection);
        this.showFailClosedRejection(rejection);
        return;
      }
      const policy = resolveRuntimeAssetFailure({
        production: !import.meta.env.DEV,
        explicitDevelopmentFallback: this.registry.get(RUNTIME_ASSET_DEV_FALLBACK_KEY) === true,
      });
      if (policy === 'graphics-fallback') {
        const diagnostic = createRuntimeAssetDiagnostic(this.registry, rejection);
        console.warn(diagnostic, rejection);
        this.registry.remove(MONITOR_META_PACKAGE_REGISTRY_KEY);
        this.scene.start(SCENE_KEYS.mainMenu);
        return;
      }
      this.showFailClosedRejection(rejection);
    }
  }

  private async validateTitleBundle(): Promise<void> {
    const monitorMeta = await this.validateMonitorMetaPackage();
    await this.validateStartupSplash();
    this.registry.set(MONITOR_META_PACKAGE_REGISTRY_KEY, monitorMeta);
    this.publishRuntimeAssetResidency(
      [STARTUP_SPLASH_PACKAGE.textureKey, ...(this.monitorMetaPlan?.images.map(({ key }) => key) ?? [])],
      [MONITOR_META_PACKAGE_REGISTRY_KEY],
    );
  }

  private async validateGameBundle(): Promise<void> {
    const runtimeItemAtlas = await this.validateRuntimeItemAtlasPackage();
    const bridgeBay: ParsedBridgeBayRuntimePackage = createBridgeBayRuntimePackageFromItemAtlas(runtimeItemAtlas);
    const standalone: ParsedStandaloneRuntimePackages = createStandaloneRuntimePackagesFromItemAtlas(runtimeItemAtlas);
    const visualProduction: VisualProductionPackage = createVisualProductionPackageFromItemAtlas(runtimeItemAtlas);
    const personalPcDesk: PersonalPcDeskPackage = createPersonalPcDeskPackageFromItemAtlas(runtimeItemAtlas);
    const personalPcDeskR03: PersonalPcDeskR03ProvisionalActivation = createPersonalPcDeskR03SemanticActivation(
      runtimeItemAtlas,
      PERSONAL_PC_DESK_R03_PROVISIONAL_ACTIVATION_AUTHORIZATION,
    );
    const characterAppearancePool = await this.validateCharacterAppearancePool();
    const characterAppearanceResearchSeat = await this.validateCharacterAppearanceResearchSeat();
    const characterThumbnails = await this.validateCharacterThumbnailPackage();
    const facilityTileAtlas = await this.validateFacilityTileAtlasPackage();
    await this.validateTutorialAiTutorLogo();
    this.registry.set(RESEARCH_SEAT_RUNTIME_PACKAGE_KEY, bridgeBay);
    this.registry.set(STANDALONE_RUNTIME_PACKAGE_REGISTRY_KEY, standalone);
    this.registry.set(VISUAL_PRODUCTION_PACKAGE_REGISTRY_KEY, visualProduction);
    this.registry.set(PERSONAL_PC_DESK_PACKAGE_REGISTRY_KEY, personalPcDesk);
    this.registry.set(PERSONAL_PC_DESK_R03_PROVISIONAL_ACTIVATION_REGISTRY_KEY, personalPcDeskR03);
    this.registry.set(RUNTIME_ITEM_ATLAS_PACKAGE_REGISTRY_KEY, runtimeItemAtlas);
    this.registry.set(CHARACTER_APPEARANCE_POOL_REGISTRY_KEY, characterAppearancePool);
    this.registry.set(CHARACTER_APPEARANCE_RESEARCH_SEAT_REGISTRY_KEY, characterAppearanceResearchSeat);
    this.registry.set(CHARACTER_THUMBNAIL_PACKAGE_REGISTRY_KEY, characterThumbnails);
    this.registry.set(FACILITY_TILE_ATLAS_PACKAGE_REGISTRY_KEY, facilityTileAtlas);
    this.publishRuntimeAssetResidency([...this.queuedRuntimeTextureKeys], [
      RESEARCH_SEAT_RUNTIME_PACKAGE_KEY,
      STANDALONE_RUNTIME_PACKAGE_REGISTRY_KEY,
      VISUAL_PRODUCTION_PACKAGE_REGISTRY_KEY,
      PERSONAL_PC_DESK_PACKAGE_REGISTRY_KEY,
      PERSONAL_PC_DESK_R03_PROVISIONAL_ACTIVATION_REGISTRY_KEY,
      RUNTIME_ITEM_ATLAS_PACKAGE_REGISTRY_KEY,
      CHARACTER_APPEARANCE_POOL_REGISTRY_KEY,
      CHARACTER_APPEARANCE_RESEARCH_SEAT_REGISTRY_KEY,
      CHARACTER_THUMBNAIL_PACKAGE_REGISTRY_KEY,
      FACILITY_TILE_ATLAS_PACKAGE_REGISTRY_KEY,
    ]);
  }

  private showFailClosedRejection(error: Error): void {
    const failureText = this.add.text(32, 32, `Runtime package rejected\n${error.message}`, {
      color: '#ffb1bc',
      fontFamily: 'monospace',
      fontSize: '16px',
      wordWrap: { width: 900 },
    });
    applyTextRenderQuality(failureText, getSceneRenderQuality(this));
    console.error('Runtime package rejected (fail-closed).', error);
  }

  private queueRuntimeItemAtlasAssets(manifestText: string): void {
    try {
      this.runtimeItemAtlasPackage = parseRuntimeItemAtlasPackage(JSON.parse(manifestText) as unknown);
      this.runtimeItemAtlasPlan = createRuntimeItemAtlasPreloadPlan(this.runtimeItemAtlasPackage, this.resolution);
      for (const atlas of this.runtimeItemAtlasPlan.atlases) {
        this.trackRuntimeTexture(atlas.key);
        this.load.atlas(atlas.key, resolveRuntimeAssetRequestUrl(atlas.imageUrl), resolveRuntimeAssetRequestUrl(atlas.atlasUrl));
        this.queueBinary(atlas.imageBinaryKey, atlas.imageUrl);
        this.queueText(atlas.atlasTextKey, atlas.atlasUrl);
      }
    } catch (error) {
      this.runtimeItemAtlasContractError = error instanceof Error ? error : new Error(String(error));
    }
  }

  private queueCharacterAppearanceAssets(manifestText: string): void {
    try {
      this.characterAppearancePool = parseCharacterAppearancePoolPackage(JSON.parse(manifestText) as unknown);
      this.characterAppearancePlan = createCharacterAppearanceRolePreloadPlan(
        this.characterAppearancePool,
        'founder',
        this.resolution,
      );
      this.characterAppearancePlan.atlases.forEach((atlas) => this.queueCharacterAtlas(atlas));
    } catch (error) {
      this.characterAppearanceContractError = error instanceof Error ? error : new Error(String(error));
    }
  }

  private queueCharacterAppearanceResearchSeatAssets(manifestText: string): void {
    try {
      this.characterAppearanceResearchSeat = parseCharacterAppearanceResearchSeatPackage(JSON.parse(manifestText) as unknown);
      this.characterAppearanceResearchSeatPlan = createCharacterAppearanceResearchSeatPreloadPlan(this.characterAppearanceResearchSeat, this.resolution);
      this.characterAppearanceResearchSeatPlan.atlases.forEach((atlas) => this.queueCharacterAtlas(atlas));
    } catch (error) {
      this.characterAppearanceResearchSeatContractError = error instanceof Error ? error : new Error(String(error));
    }
  }

  private queueCharacterThumbnailAssets(manifestText: string): void {
    try {
      this.characterThumbnailPackage = parseCharacterThumbnailPackage(JSON.parse(manifestText) as unknown);
      this.characterThumbnailPlan = createCharacterThumbnailPreloadPlan(this.characterThumbnailPackage);
      this.characterThumbnailPlan.atlases.forEach((atlas) => this.queueCharacterAtlas(atlas));
    } catch (error) {
      this.characterThumbnailContractError = error instanceof Error ? error : new Error(String(error));
    }
  }

  private queueFacilityTileAtlasAssets(manifestText: string): void {
    try {
      this.facilityTileAtlasPackage = parseFacilityTileAtlasPackage(JSON.parse(manifestText) as unknown);
      this.facilityTileAtlasPlan = createFacilityTileAtlasPreloadPlan(this.facilityTileAtlasPackage, this.resolution);
      for (const atlas of this.facilityTileAtlasPlan.atlases) {
        this.trackRuntimeTexture(atlas.key);
        this.load.atlas(atlas.key, resolveRuntimeAssetRequestUrl(atlas.imageUrl), resolveRuntimeAssetRequestUrl(atlas.atlasUrl));
        this.queueBinary(atlas.imageBinaryKey, atlas.imageUrl);
        this.queueText(atlas.atlasTextKey, atlas.atlasUrl);
      }
    } catch (error) {
      this.facilityTileAtlasContractError = error instanceof Error ? error : new Error(String(error));
    }
  }

  private queueMonitorMetaAssets(manifestText: string): void {
    try {
      this.monitorMetaPackage = parseMonitorMetaPackage(JSON.parse(manifestText) as unknown);
      this.monitorMetaPlan = createMonitorMetaTitlePreloadPlan(this.monitorMetaPackage, this.resolution);
      const expectedTitleRoom = getMonitorRoomAsset(this.resolution);
      const actualTitleRoom = this.monitorMetaPlan.titleRoom;
      if (actualTitleRoom.key !== expectedTitleRoom.textureKey
        || actualTitleRoom.url !== expectedTitleRoom.publicUrl
        || actualTitleRoom.dimensions[0] !== expectedTitleRoom.dimensions[0]
        || actualTitleRoom.dimensions[1] !== expectedTitleRoom.dimensions[1]) {
        throw new Error('Monitor meta title-room representation does not match MonitorPresentation.');
      }
      for (const image of this.monitorMetaPlan.images) {
        this.trackRuntimeTexture(image.key);
        this.load.image(image.key, resolveRuntimeAssetRequestUrl(image.url));
        this.queueBinary(image.binaryKey, image.url);
      }
    } catch (error) {
      this.monitorMetaContractError = error instanceof Error ? error : new Error(String(error));
    }
  }

  private async validateRuntimeItemAtlasPackage(): Promise<RuntimeItemAtlasPackage> {
    if (this.runtimeItemAtlasContractError !== undefined) throw this.runtimeItemAtlasContractError;
    const manifestText = await this.verifyRequiredText(
      RUNTIME_ITEM_ATLAS_MANIFEST_CACHE_KEY,
      RUNTIME_ITEM_ATLAS_MANIFEST_SHA256,
    );
    const runtimePackage = this.runtimeItemAtlasPackage
      ?? parseRuntimeItemAtlasPackage(JSON.parse(manifestText) as unknown);
    const plan = this.runtimeItemAtlasPlan ?? createRuntimeItemAtlasPreloadPlan(runtimePackage, this.resolution);
    await Promise.all(plan.atlases.flatMap((atlas) => [
      this.assertRequiredBinarySha256(atlas.imageBinaryKey, atlas.imageSha256, atlas.key),
      this.verifyRequiredText(atlas.atlasTextKey, atlas.atlasSha256),
    ]));
    assertRuntimeItemAtlasTextureContract(plan, (textureKey) => {
      if (!this.textures.exists(textureKey)) return undefined;
      const texture = this.textures.get(textureKey);
      const source = texture.getSourceImage() as HTMLImageElement;
      const expectedAtlas = plan.atlases.find((atlas) => atlas.key === textureKey);
      if (expectedAtlas === undefined) return undefined;
      return {
        dimensions: [source.width, source.height],
        frames: Object.fromEntries(Object.keys(expectedAtlas.frames).map((frameName) => {
          if (!texture.has(frameName)) throw new Error(`Missing runtime item atlas frame '${frameName}'.`);
          const frame = texture.get(frameName);
          return [frameName, {
            frame: { x: frame.cutX, y: frame.cutY, width: frame.cutWidth, height: frame.cutHeight },
            trimmed: frame.trimmed,
            spriteSourceSize: { x: frame.x, y: frame.y, width: frame.width, height: frame.height },
            sourceSize: [frame.realWidth, frame.realHeight] as const,
          }] as const;
        })),
      };
    });
    return runtimePackage;
  }

  private async validateCharacterAppearancePool(): Promise<CharacterAppearancePoolPackage> {
    if (this.characterAppearanceContractError !== undefined) throw this.characterAppearanceContractError;
    const manifestText = await this.verifyRequiredText(
      CHARACTER_APPEARANCE_POOL_MANIFEST_CACHE_KEY,
      CHARACTER_APPEARANCE_POOL_MANIFEST_SHA256,
    );
    const runtimePackage = this.characterAppearancePool ?? parseCharacterAppearancePoolPackage(JSON.parse(manifestText) as unknown);
    const plan = this.characterAppearancePlan
      ?? createCharacterAppearanceRolePreloadPlan(runtimePackage, 'founder', this.resolution);
    await this.validateCharacterAtlas(plan.atlases[0]!, plan.frames, 'founder appearance');
    return runtimePackage;
  }

  private async validateCharacterAppearanceResearchSeat(): Promise<CharacterAppearanceResearchSeatPackage> {
    if (this.characterAppearanceResearchSeatContractError !== undefined) throw this.characterAppearanceResearchSeatContractError;
    const manifestText = await this.verifyRequiredText(
      CHARACTER_APPEARANCE_RESEARCH_SEAT_MANIFEST_CACHE_KEY,
      CHARACTER_APPEARANCE_RESEARCH_SEAT_MANIFEST_SHA256,
    );
    const runtimePackage = this.characterAppearanceResearchSeat ?? parseCharacterAppearanceResearchSeatPackage(JSON.parse(manifestText) as unknown);
    const plan = this.characterAppearanceResearchSeatPlan ?? createCharacterAppearanceResearchSeatPreloadPlan(runtimePackage, this.resolution);
    await this.validateCharacterAtlas(plan.atlases[0]!, plan.frames, 'research-seat appearance');
    return runtimePackage;
  }

  private async validateCharacterThumbnailPackage(): Promise<CharacterThumbnailPackage> {
    if (this.characterThumbnailContractError !== undefined) throw this.characterThumbnailContractError;
    const manifestText = await this.verifyRequiredText(
      CHARACTER_THUMBNAIL_MANIFEST_CACHE_KEY,
      CHARACTER_THUMBNAIL_MANIFEST_SHA256,
    );
    const runtimePackage = this.characterThumbnailPackage
      ?? parseCharacterThumbnailPackage(JSON.parse(manifestText) as unknown);
    const plan = this.characterThumbnailPlan ?? createCharacterThumbnailPreloadPlan(runtimePackage);
    const atlas = plan.atlases[0];
    await this.validateCharacterAtlas(atlas, runtimePackage.thumbnails.map((thumbnail) => ({
      key: thumbnail.textureKey,
      frame: thumbnail.frameName,
      dimensions: thumbnail.dimensions,
    })), 'character thumbnail');
    return runtimePackage;
  }

  private queueCharacterAtlas(atlas: CharacterAtlasPreload): void {
    if (this.queuedCharacterAtlasKeys.has(atlas.key)) return;
    this.queuedCharacterAtlasKeys.add(atlas.key);
    this.trackRuntimeTexture(atlas.key);
    this.load.atlas(atlas.key, resolveRuntimeAssetRequestUrl(atlas.imageUrl), resolveRuntimeAssetRequestUrl(atlas.atlasUrl));
    this.queueBinary(atlas.imageBinaryKey, atlas.imageUrl);
    this.queueText(atlas.atlasTextKey, atlas.atlasUrl);
  }

  private async validateCharacterAtlas(
    atlas: CharacterAtlasPreload,
    frames: readonly {
      readonly key: string;
      readonly frame: string;
      readonly dimensions: readonly [number, number];
    }[],
    label: string,
  ): Promise<void> {
    if (!this.validatedCharacterAtlasKeys.has(atlas.key)) {
      await this.assertRequiredBinarySha256(atlas.imageBinaryKey, atlas.imageSha256, atlas.key);
      await this.verifyRequiredText(atlas.atlasTextKey, atlas.atlasSha256);
      this.validatedCharacterAtlasKeys.add(atlas.key);
    }
    if (!this.textures.exists(atlas.key)) throw new Error(`Missing ${label} atlas texture '${atlas.key}'.`);
    const texture = this.textures.get(atlas.key);
    const source = texture.getSourceImage() as HTMLImageElement;
    if (source.width !== atlas.dimensions[0] || source.height !== atlas.dimensions[1]) {
      throw new Error(`${atlas.key} dimensions do not match the ${label} atlas manifest.`);
    }
    for (const frameContract of frames) {
      if (frameContract.key !== atlas.key || !texture.has(frameContract.frame)) {
        throw new Error(`Missing ${label} atlas frame '${frameContract.frame}'.`);
      }
      const frame = texture.get(frameContract.frame);
      if (frame.realWidth !== frameContract.dimensions[0] || frame.realHeight !== frameContract.dimensions[1]) {
        throw new Error(`${label} atlas frame '${frameContract.frame}' does not preserve its source canvas.`);
      }
    }
  }

  private async validateFacilityTileAtlasPackage(): Promise<FacilityTileAtlasPackage> {
    if (this.facilityTileAtlasContractError !== undefined) throw this.facilityTileAtlasContractError;
    const manifestText = await this.verifyRequiredText(
      FACILITY_TILE_ATLAS_MANIFEST_CACHE_KEY,
      FACILITY_TILE_ATLAS_MANIFEST_SHA256,
    );
    const runtimePackage = this.facilityTileAtlasPackage ?? parseFacilityTileAtlasPackage(JSON.parse(manifestText) as unknown);
    const plan = this.facilityTileAtlasPlan ?? createFacilityTileAtlasPreloadPlan(runtimePackage, this.resolution);
    await Promise.all(plan.atlases.flatMap((atlas) => [
      this.assertRequiredBinarySha256(atlas.imageBinaryKey, atlas.imageSha256, atlas.key),
      this.verifyRequiredText(atlas.atlasTextKey, atlas.atlasSha256),
    ]));
    assertFacilityTileAtlasTextureContract(plan, (textureKey) => {
      if (!this.textures.exists(textureKey)) return undefined;
      const texture = this.textures.get(textureKey);
      const source = texture.getSourceImage() as HTMLImageElement;
      const expectedAtlas = plan.atlases.find((atlas) => atlas.key === textureKey);
      if (expectedAtlas === undefined) return undefined;
      return {
        dimensions: [source.width, source.height],
        frames: Object.fromEntries(Object.keys(expectedAtlas.frames).map((frameName) => {
          if (!texture.has(frameName)) return [frameName, undefined];
          const frame = texture.get(frameName);
          return [frameName, {
            frame: { x: frame.cutX, y: frame.cutY, width: frame.cutWidth, height: frame.cutHeight },
            trimmed: frame.trimmed as true,
            spriteSourceSize: { x: frame.x, y: frame.y, width: frame.width, height: frame.height },
            sourceSize: [frame.realWidth, frame.realHeight],
          }];
        })),
      };
    });
    return runtimePackage;
  }

  private async validateMonitorMetaPackage(): Promise<MonitorMetaPackage> {
    if (this.monitorMetaContractError !== undefined) throw this.monitorMetaContractError;
    const manifestText = await this.verifyRequiredText(
      MONITOR_META_MANIFEST_CACHE_KEY,
      MONITOR_META_MANIFEST_SHA256,
    );
    const runtimePackage = this.monitorMetaPackage ?? parseMonitorMetaPackage(JSON.parse(manifestText) as unknown);
    const plan = this.monitorMetaPlan ?? createMonitorMetaTitlePreloadPlan(runtimePackage, this.resolution);
    await Promise.all(plan.images.map((image) => this.assertRequiredBinarySha256(image.binaryKey, image.sha256, image.key)));
    assertMonitorMetaTextureDimensions(plan, (textureKey) => {
      if (!this.textures.exists(textureKey)) return undefined;
      const source = this.textures.get(textureKey).getSourceImage() as HTMLImageElement;
      return [source.width, source.height];
    });
    return runtimePackage;
  }

  private async validateTutorialAiTutorLogo(): Promise<void> {
    const image = createTutorialAiTutorLogoPreloadPlan(this.resolution);
    await this.assertRequiredBinarySha256(image.binaryKey, image.imageSha256, image.key);
    if (!this.textures.exists(image.key)) throw new Error(`Missing tutorial AI tutor logo texture '${image.key}'.`);
    const texture = this.textures.get(image.key);
    const source = texture.getSourceImage() as HTMLImageElement;
    if (source.width !== image.pageDimensions[0] || source.height !== image.pageDimensions[1]) {
      throw new Error(`${image.key} page dimensions do not match the tutorial AI tutor logo package.`);
    }
    if (!texture.has(image.frameName)) {
      throw new Error(`Missing tutorial AI tutor logo frame '${image.frameName}'.`);
    }
    const frame = texture.get(image.frameName);
    if (!frame.trimmed
      || frame.cutX !== image.paddingPixels
      || frame.cutY !== image.paddingPixels
      || frame.cutWidth !== image.trim.w
      || frame.cutHeight !== image.trim.h
      || frame.x !== image.trim.x
      || frame.y !== image.trim.y
      || frame.width !== image.trim.w
      || frame.height !== image.trim.h
      || frame.realWidth !== image.sourceDimensions[0]
      || frame.realHeight !== image.sourceDimensions[1]) {
      throw new Error(`${image.key} frame trim does not preserve the tutorial AI tutor logo source canvas.`);
    }
  }

  private async validateStartupSplash(): Promise<void> {
    const splash = createStartupSplashIntegrityPreloadPlan();
    await this.assertRequiredBinarySha256(splash.binaryKey, splash.sha256, 'startup splash');
    assertStartupSplashTextureDimensions((textureKey) => {
      if (!this.textures.exists(textureKey)) return undefined;
      const source = this.textures.get(textureKey).getSourceImage() as HTMLImageElement;
      return [source.width, source.height];
    });
  }

  private async assertRequiredBinarySha256(binaryKey: string, sha256: string, label: string): Promise<void> {
    try {
      await verifyAndReleaseRuntimeCacheEntry<ArrayBuffer>(
        {
          get: (key) => this.cache.binary.get(key) as ArrayBuffer | undefined,
          remove: (key) => this.cache.binary.remove(key),
        },
        binaryKey,
        label,
        (bytes) => assertSha256(bytes, sha256, label),
      );
    } finally {
      this.transientBinaryCacheKeys.delete(binaryKey);
    }
  }

  private async verifyRequiredText(key: string, sha256: string): Promise<string> {
    try {
      return await verifyAndReleaseRuntimeCacheEntry<string>(
        {
          get: (cacheKey) => this.cache.text.get(cacheKey) as string | undefined,
          remove: (cacheKey) => this.cache.text.remove(cacheKey),
        },
        key,
        key,
        (text) => assertTextSha256(text, sha256, key),
      );
    } finally {
      this.transientTextCacheKeys.delete(key);
    }
  }

  private queueBinary(key: string, url: string): void {
    this.transientBinaryCacheKeys.add(key);
    this.load.binary(key, resolveRuntimeAssetRequestUrl(url));
  }

  private queueText(key: string, url: string): void {
    this.transientTextCacheKeys.add(key);
    this.load.text(key, resolveRuntimeAssetRequestUrl(url));
  }

  private trackRuntimeTexture(key: string): void {
    this.queuedRuntimeTextureKeys.add(key);
    if (this.textures.exists(key)) this.preexistingRuntimeTextureKeys.add(key);
  }

  private publishRuntimeAssetResidency(textureKeys: readonly string[], registryKeys: readonly string[]): void {
    const current = this.registry.get(RUNTIME_ASSET_RESIDENCY_REGISTRY_KEY) as RuntimeAssetResidency | undefined;
    const incoming = createRuntimeAssetResidency({
      resolution: this.resolution,
      textureKeys,
      registryKeys,
    });
    this.registry.set(
      RUNTIME_ASSET_RESIDENCY_REGISTRY_KEY,
      mergeRuntimeAssetResidency(current, incoming),
    );
  }

  private cleanupTransientIntegrityCaches(): void {
    this.transientBinaryCacheKeys.forEach((key) => this.cache.binary.remove(key));
    this.transientTextCacheKeys.forEach((key) => this.cache.text.remove(key));
    this.transientBinaryCacheKeys.clear();
    this.transientTextCacheKeys.clear();
  }

  private removeNewlyQueuedRuntimeTextures(): void {
    for (const key of this.queuedRuntimeTextureKeys) {
      if (!this.preexistingRuntimeTextureKeys.has(key) && this.textures.exists(key)) this.textures.remove(key);
    }
  }
}
