import Phaser from 'phaser';
import { SCENE_KEYS } from '../game/config';
import { UI_THEME } from '../ui/UiTheme';
import { resolveAssetResolution, resolveRuntimeAssetFailure, type RuntimeAssetResolution } from '../game/assets/RuntimeAssetContract';
import { assertSha256, assertTextSha256 } from '../game/assets/RuntimeAssetIntegrity';
import {
  assertStartupSplashTextureDimensions,
  createStartupSplashIntegrityPreloadPlan,
  createStartupSplashScenePack,
} from '../game/assets/StartupSplashPackage';
import { createTutorialAiTutorLogoPreloadPlan } from '../game/assets/TutorialAiTutorLogoPackage';
import {
  BRIDGE_BAY_RUNTIME_BOOTSTRAP,
  createBridgeBayPreloadPlan,
  parseBridgeBayRuntimePackage,
  type BridgeBayRuntimePackageSource,
  type ParsedBridgeBayRuntimePackage,
} from '../game/assets/BridgeBayRuntimePackage';
import { RESEARCH_SEAT_RUNTIME_PACKAGE_KEY, RUNTIME_ASSET_DEV_FALLBACK_KEY, RUNTIME_ASSET_DIAGNOSTIC_KEY, RUNTIME_ASSET_RESOLUTION_KEY } from '../game/runtime/RegistryKeys';
import { createRuntimeAssetDiagnostic } from '../game/assets/RuntimeAssetDiagnostic';
import {
  STANDALONE_RUNTIME_BOOTSTRAPS,
  STANDALONE_RUNTIME_PACKAGE_REGISTRY_KEY,
  createStandaloneRuntimePreloadPlan,
  parseStandaloneRuntimePackages,
  type ParsedStandaloneRuntimePackages,
} from '../game/assets/StandaloneRuntimePackages';
import {
  VISUAL_PRODUCTION_MANIFEST_CACHE_KEY,
  VISUAL_PRODUCTION_MANIFEST_SHA256,
  VISUAL_PRODUCTION_MANIFEST_URL,
  VISUAL_PRODUCTION_PACKAGE_REGISTRY_KEY,
  assertVisualProductionTextureDimensions,
  createVisualProductionPreloadPlan,
  parseVisualProductionPackage,
  type VisualProductionPackage,
  type VisualProductionPreloadPlan,
} from '../game/assets/VisualProductionPackage';
import {
  PERSONAL_PC_DESK_MANIFEST_CACHE_KEY,
  PERSONAL_PC_DESK_MANIFEST_SHA256,
  PERSONAL_PC_DESK_MANIFEST_URL,
  PERSONAL_PC_DESK_PACKAGE_REGISTRY_KEY,
  assertPersonalPcDeskTextureDimensions,
  createPersonalPcDeskPreloadPlan,
  parsePersonalPcDeskPackage,
  type PersonalPcDeskPackage,
  type PersonalPcDeskPreloadPlan,
} from '../game/assets/PersonalPcDeskPackage';
import {
  PERSONAL_PC_DESK_R03_CANDIDATE_MANIFEST_CACHE_KEY,
  PERSONAL_PC_DESK_R03_CANDIDATE_MANIFEST_URL,
  assertPersonalPcDeskR03CandidateTextureDimensions,
  createPersonalPcDeskR03CandidatePreloadPlan,
  parsePersonalPcDeskR03CandidatePackage,
  type PersonalPcDeskR03PreloadImage,
} from '../game/assets/PersonalPcDeskR03CandidatePackage';
import {
  PERSONAL_PC_DESK_R03_PROVISIONAL_ACTIVATION_AUTHORIZATION,
  PERSONAL_PC_DESK_R03_PROVISIONAL_ACTIVATION_REGISTRY_KEY,
  PERSONAL_PC_DESK_R03_TECHNICAL_VALIDATION_CACHE_KEY,
  PERSONAL_PC_DESK_R03_TECHNICAL_VALIDATION_URL,
  validatePersonalPcDeskR03ProvisionalActivation,
  type PersonalPcDeskR03ProvisionalActivation,
} from '../game/assets/PersonalPcDeskR03ProvisionalActivation';
import {
  CHARACTER_APPEARANCE_POOL_MANIFEST_CACHE_KEY,
  CHARACTER_APPEARANCE_POOL_MANIFEST_SHA256,
  CHARACTER_APPEARANCE_POOL_MANIFEST_URL,
  CHARACTER_APPEARANCE_POOL_REGISTRY_KEY,
  createCharacterAppearanceRolePreloadPlan,
  parseCharacterAppearancePoolPackage,
  type CharacterAppearancePoolPackage,
  type CharacterAppearancePreloadImage,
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
  FACILITY_TILE_FRAME_NAMES,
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
  createMonitorMetaPreloadPlan,
  parseMonitorMetaPackage,
  type MonitorMetaPackage,
  type MonitorMetaPreloadPlan,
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

export class BootScene extends Phaser.Scene {
  private loadFailed = false;
  private resolution: RuntimeAssetResolution = '1x';
  private visualProductionPackage?: VisualProductionPackage;
  private visualProductionPlan?: VisualProductionPreloadPlan;
  private visualProductionContractError?: Error;
  private personalPcDeskPackage?: PersonalPcDeskPackage;
  private personalPcDeskPlan?: PersonalPcDeskPreloadPlan;
  private personalPcDeskContractError?: Error;
  private personalPcDeskR03Plan?: { readonly images: readonly PersonalPcDeskR03PreloadImage[] };
  private personalPcDeskR03ContractError?: Error;
  private characterAppearancePool?: CharacterAppearancePoolPackage;
  private characterAppearancePlan?: { readonly images: readonly CharacterAppearancePreloadImage[] };
  private characterAppearanceContractError?: Error;
  private characterAppearanceResearchSeat?: CharacterAppearanceResearchSeatPackage;
  private characterAppearanceResearchSeatPlan?: ReturnType<typeof createCharacterAppearanceResearchSeatPreloadPlan>;
  private characterAppearanceResearchSeatContractError?: Error;
  private characterThumbnailPackage?: CharacterThumbnailPackage;
  private characterThumbnailPlan?: ReturnType<typeof createCharacterThumbnailPreloadPlan>;
  private characterThumbnailContractError?: Error;
  private facilityTileAtlasPackage?: FacilityTileAtlasPackage;
  private facilityTileAtlasPlan?: FacilityTileAtlasPreloadPlan;
  private facilityTileAtlasContractError?: Error;
  private monitorMetaPackage?: MonitorMetaPackage;
  private monitorMetaPlan?: MonitorMetaPreloadPlan;
  private monitorMetaContractError?: Error;
  private loadingGraphics?: Phaser.GameObjects.Graphics;
  private loadingStatusText?: Phaser.GameObjects.Text;
  private loadingPercentageText?: Phaser.GameObjects.Text;
  private displayedLoadProgress = 0;

  constructor() {
    super({ key: SCENE_KEYS.boot, pack: createStartupSplashScenePack() });
  }

  preload(): void {
    this.resolution = resolveAssetResolution(this.registry.get(RUNTIME_ASSET_RESOLUTION_KEY));
    this.displayedLoadProgress = 0;
    this.createLoadingScreen();
    this.load.on(Phaser.Loader.Events.PROGRESS, this.handleLoadProgress, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.load.off(Phaser.Loader.Events.PROGRESS, this.handleLoadProgress, this);
    });
    this.load.once(Phaser.Loader.Events.FILE_LOAD_ERROR, () => { this.loadFailed = true; });
    const splash = createStartupSplashIntegrityPreloadPlan();
    this.load.binary(splash.binaryKey, splash.url);
    const plans = [
      createBridgeBayPreloadPlan(BRIDGE_BAY_RUNTIME_BOOTSTRAP, this.resolution),
      createStandaloneRuntimePreloadPlan(STANDALONE_RUNTIME_BOOTSTRAPS, this.resolution),
    ];
    for (const plan of plans) {
      for (const file of plan.texts) this.load.text(file.key, file.url);
      for (const image of plan.images) {
        this.load.image(image.key, image.url);
        this.load.binary(image.binaryKey, image.url);
      }
    }
    const tutorialTutorLogo = createTutorialAiTutorLogoPreloadPlan(this.resolution);
    this.load.image(tutorialTutorLogo.key, tutorialTutorLogo.url);
    this.load.binary(tutorialTutorLogo.binaryKey, tutorialTutorLogo.url);
    const cachedManifest = this.cache.text.get(VISUAL_PRODUCTION_MANIFEST_CACHE_KEY) as string | undefined;
    if (cachedManifest !== undefined) {
      this.queueVisualProductionAssets(cachedManifest);
    } else {
      this.load.once(`filecomplete-text-${VISUAL_PRODUCTION_MANIFEST_CACHE_KEY}`, (_key: string, _type: string, data: unknown) => {
        if (typeof data !== 'string') {
          this.visualProductionContractError = new Error('Visual-production manifest did not load as text.');
          return;
        }
        this.queueVisualProductionAssets(data);
      });
      this.load.text(VISUAL_PRODUCTION_MANIFEST_CACHE_KEY, VISUAL_PRODUCTION_MANIFEST_URL);
    }
    const cachedPersonalPcDeskManifest = this.cache.text.get(PERSONAL_PC_DESK_MANIFEST_CACHE_KEY) as string | undefined;
    if (cachedPersonalPcDeskManifest !== undefined) {
      this.queuePersonalPcDeskAssets(cachedPersonalPcDeskManifest);
    } else {
      this.load.once(`filecomplete-text-${PERSONAL_PC_DESK_MANIFEST_CACHE_KEY}`, (_key: string, _type: string, data: unknown) => {
        if (typeof data !== 'string') {
          this.personalPcDeskContractError = new Error('Personal PC desk manifest did not load as text.');
          return;
        }
        this.queuePersonalPcDeskAssets(data);
      });
      this.load.text(PERSONAL_PC_DESK_MANIFEST_CACHE_KEY, PERSONAL_PC_DESK_MANIFEST_URL);
    }
    const cachedPersonalPcDeskR03Manifest = this.cache.text.get(
      PERSONAL_PC_DESK_R03_CANDIDATE_MANIFEST_CACHE_KEY,
    ) as string | undefined;
    if (cachedPersonalPcDeskR03Manifest !== undefined) {
      this.queuePersonalPcDeskR03Assets(cachedPersonalPcDeskR03Manifest);
    } else {
      this.load.once(
        `filecomplete-text-${PERSONAL_PC_DESK_R03_CANDIDATE_MANIFEST_CACHE_KEY}`,
        (_key: string, _type: string, data: unknown) => {
          if (typeof data !== 'string') {
            this.personalPcDeskR03ContractError = new Error('Personal PC desk r03 manifest did not load as text.');
            return;
          }
          this.queuePersonalPcDeskR03Assets(data);
        },
      );
      this.load.text(
        PERSONAL_PC_DESK_R03_CANDIDATE_MANIFEST_CACHE_KEY,
        PERSONAL_PC_DESK_R03_CANDIDATE_MANIFEST_URL,
      );
    }
    if (!this.cache.text.exists(PERSONAL_PC_DESK_R03_TECHNICAL_VALIDATION_CACHE_KEY)) {
      this.load.text(
        PERSONAL_PC_DESK_R03_TECHNICAL_VALIDATION_CACHE_KEY,
        PERSONAL_PC_DESK_R03_TECHNICAL_VALIDATION_URL,
      );
    }
    const cachedAppearanceManifest = this.cache.text.get(CHARACTER_APPEARANCE_POOL_MANIFEST_CACHE_KEY) as string | undefined;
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
      this.load.text(CHARACTER_APPEARANCE_POOL_MANIFEST_CACHE_KEY, CHARACTER_APPEARANCE_POOL_MANIFEST_URL);
    }
    const cachedResearchSeatAppearanceManifest = this.cache.text.get(CHARACTER_APPEARANCE_RESEARCH_SEAT_MANIFEST_CACHE_KEY) as string | undefined;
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
      this.load.text(CHARACTER_APPEARANCE_RESEARCH_SEAT_MANIFEST_CACHE_KEY, CHARACTER_APPEARANCE_RESEARCH_SEAT_MANIFEST_URL);
    }
    const cachedCharacterThumbnailManifest = this.cache.text.get(CHARACTER_THUMBNAIL_MANIFEST_CACHE_KEY) as string | undefined;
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
      this.load.text(CHARACTER_THUMBNAIL_MANIFEST_CACHE_KEY, CHARACTER_THUMBNAIL_MANIFEST_URL);
    }
    const cachedFacilityAtlasManifest = this.cache.text.get(FACILITY_TILE_ATLAS_MANIFEST_CACHE_KEY) as string | undefined;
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
      this.load.text(FACILITY_TILE_ATLAS_MANIFEST_CACHE_KEY, FACILITY_TILE_ATLAS_MANIFEST_URL);
    }
    const cachedMonitorMetaManifest = this.cache.text.get(MONITOR_META_MANIFEST_CACHE_KEY) as string | undefined;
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
      this.load.text(MONITOR_META_MANIFEST_CACHE_KEY, MONITOR_META_MANIFEST_URL);
    }
  }

  create(): void {
    configureSceneLogicalViewport(this);
    this.renderLoadingScreen(1, 'validating');
    void this.validateAndContinue();
  }

  private createLoadingScreen(): void {
    configureSceneLogicalViewport(this);
    this.cameras.main.setBackgroundColor(BOOT_LOADING_BACKGROUND_COLOR);
    createStartupSplashImage(this);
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
    this.dismissStartupLoadingShell();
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
      const bridgeBay = await this.validatePackage();
      const standalone = await this.validateStandalonePackages();
      const visualProduction = await this.validateVisualProductionPackage();
      const personalPcDesk = await this.validatePersonalPcDeskPackage();
      const personalPcDeskR03 = await this.validatePersonalPcDeskR03ProvisionalActivation();
      const characterAppearancePool = await this.validateCharacterAppearancePool();
      const characterAppearanceResearchSeat = await this.validateCharacterAppearanceResearchSeat();
      const characterThumbnails = await this.validateCharacterThumbnailPackage();
      const facilityTileAtlas = await this.validateFacilityTileAtlasPackage();
      const monitorMeta = await this.validateMonitorMetaPackage();
      await this.validateTutorialAiTutorLogo();
      await this.validateStartupSplash();
      this.registry.set(RESEARCH_SEAT_RUNTIME_PACKAGE_KEY, bridgeBay);
      this.registry.set(STANDALONE_RUNTIME_PACKAGE_REGISTRY_KEY, standalone);
      this.registry.set(VISUAL_PRODUCTION_PACKAGE_REGISTRY_KEY, visualProduction);
      this.registry.set(PERSONAL_PC_DESK_PACKAGE_REGISTRY_KEY, personalPcDesk);
      this.registry.set(PERSONAL_PC_DESK_R03_PROVISIONAL_ACTIVATION_REGISTRY_KEY, personalPcDeskR03);
      this.registry.set(CHARACTER_APPEARANCE_POOL_REGISTRY_KEY, characterAppearancePool);
      this.registry.set(CHARACTER_APPEARANCE_RESEARCH_SEAT_REGISTRY_KEY, characterAppearanceResearchSeat);
      this.registry.set(CHARACTER_THUMBNAIL_PACKAGE_REGISTRY_KEY, characterThumbnails);
      this.registry.set(FACILITY_TILE_ATLAS_PACKAGE_REGISTRY_KEY, facilityTileAtlas);
      this.registry.set(MONITOR_META_PACKAGE_REGISTRY_KEY, monitorMeta);
      this.registry.remove(RUNTIME_ASSET_DIAGNOSTIC_KEY);
      this.scene.start(SCENE_KEYS.mainMenu);
    } catch (error) {
      const policy = resolveRuntimeAssetFailure({
        production: !import.meta.env.DEV,
        explicitDevelopmentFallback: this.registry.get(RUNTIME_ASSET_DEV_FALLBACK_KEY) === true,
      });
      if (policy === 'graphics-fallback') {
        const diagnostic = createRuntimeAssetDiagnostic(this.registry, error);
        console.warn(diagnostic, error);
        this.registry.remove(RESEARCH_SEAT_RUNTIME_PACKAGE_KEY);
        this.registry.remove(STANDALONE_RUNTIME_PACKAGE_REGISTRY_KEY);
        this.registry.remove(VISUAL_PRODUCTION_PACKAGE_REGISTRY_KEY);
        this.registry.remove(PERSONAL_PC_DESK_PACKAGE_REGISTRY_KEY);
        this.registry.remove(PERSONAL_PC_DESK_R03_PROVISIONAL_ACTIVATION_REGISTRY_KEY);
        this.registry.remove(CHARACTER_APPEARANCE_POOL_REGISTRY_KEY);
        this.registry.remove(CHARACTER_APPEARANCE_RESEARCH_SEAT_REGISTRY_KEY);
        this.registry.remove(CHARACTER_THUMBNAIL_PACKAGE_REGISTRY_KEY);
        this.registry.remove(FACILITY_TILE_ATLAS_PACKAGE_REGISTRY_KEY);
        this.registry.remove(MONITOR_META_PACKAGE_REGISTRY_KEY);
        this.scene.start(SCENE_KEYS.mainMenu);
        return;
      }
      const message = error instanceof Error ? error.message : String(error);
      const failureText = this.add.text(32, 32, `Runtime package rejected\n${message}`, { color: '#ffb1bc', fontFamily: 'monospace', fontSize: '16px', wordWrap: { width: 900 } });
      applyTextRenderQuality(failureText, getSceneRenderQuality(this));
      console.error('Runtime package rejected (fail-closed).', error);
    }
  }

  private async validatePackage(): Promise<ParsedBridgeBayRuntimePackage> {
    const bootstrap = BRIDGE_BAY_RUNTIME_BOOTSTRAP;
    const acceptanceText = this.requiredText(bootstrap.acceptance.key);
    const indexText = this.requiredText(bootstrap.index.key);
    const authoritySyncManifestText = this.requiredText(bootstrap.authoritySync.manifest.key);
    const authoritySyncAcceptanceText = this.requiredText(bootstrap.authoritySync.acceptance.key);
    const componentTexts = bootstrap.components.map((component) => ({
      manifest: this.requiredText(component.manifest.key),
      metadataByOrientation: Object.fromEntries(component.metadata.map((pointer) => [
        pointer.orientation,
        this.requiredText(pointer.key),
      ])) as Record<'o000' | 'o090', string>,
    }));
    const plan = createBridgeBayPreloadPlan(bootstrap, this.resolution);
    await Promise.all(plan.texts.map((pointer) => assertTextSha256(
      this.requiredText(pointer.key),
      pointer.sha256,
      pointer.key,
    )));
    for (const image of plan.images) {
      const bytes = this.cache.binary.get(image.binaryKey) as ArrayBuffer | undefined;
      if (bytes === undefined) throw new Error(`Missing integrity bytes for ${image.key}.`);
      await assertSha256(bytes, image.sha256, image.key);
      const expected = bootstrap.components.flatMap((component) => component.images)
        .find((candidate) => candidate.texture_key === image.key);
      const source = this.textures.get(image.key).getSourceImage() as HTMLImageElement;
      if (expected === undefined || source.width !== expected.dimensions[0] || source.height !== expected.dimensions[1]) throw new Error(`${image.key} dimensions do not match the accepted manifest.`);
    }
    return parseBridgeBayRuntimePackage({
      acceptance: JSON.parse(acceptanceText) as unknown,
      index: JSON.parse(indexText) as unknown,
      authoritySyncManifest: JSON.parse(authoritySyncManifestText) as unknown,
      authoritySyncAcceptance: JSON.parse(authoritySyncAcceptanceText) as unknown,
      components: componentTexts.map((component) => ({
        manifest: JSON.parse(component.manifest) as unknown,
        metadataByOrientation: {
          o000: JSON.parse(component.metadataByOrientation.o000) as unknown,
          o090: JSON.parse(component.metadataByOrientation.o090) as unknown,
        },
      })) as unknown as BridgeBayRuntimePackageSource['components'],
    });
  }

  private async validateStandalonePackages(): Promise<ParsedStandaloneRuntimePackages> {
    const plan = createStandaloneRuntimePreloadPlan(STANDALONE_RUNTIME_BOOTSTRAPS, this.resolution);
    await Promise.all(plan.texts.map((pointer) => assertTextSha256(
      this.requiredText(pointer.key),
      pointer.sha256,
      pointer.key,
    )));
    for (const image of plan.images) {
      const bytes = this.cache.binary.get(image.binaryKey) as ArrayBuffer | undefined;
      if (bytes === undefined) throw new Error(`Missing integrity bytes for ${image.key}.`);
      await assertSha256(bytes, image.sha256, image.key);
      const source = this.textures.get(image.key).getSourceImage() as HTMLImageElement;
      if (source.width !== image.dimensions[0] || source.height !== image.dimensions[1]) throw new Error(`${image.key} dimensions do not match the accepted manifest.`);
    }
    return parseStandaloneRuntimePackages(STANDALONE_RUNTIME_BOOTSTRAPS.map((bootstrap) => {
      JSON.parse(this.requiredText(bootstrap.authoritySync.key)) as unknown;
      JSON.parse(this.requiredText(bootstrap.index.key)) as unknown;
      return {
        bootstrap,
        acceptance: JSON.parse(this.requiredText(bootstrap.acceptance.key)) as unknown,
        manifest: JSON.parse(this.requiredText(bootstrap.manifest.key)) as unknown,
        metadataByOrientation: {
          o000: JSON.parse(this.requiredText(bootstrap.metadata.find((pointer) => pointer.orientation === 'o000')!.key)) as unknown,
          o090: JSON.parse(this.requiredText(bootstrap.metadata.find((pointer) => pointer.orientation === 'o090')!.key)) as unknown,
        },
      };
    }));
  }

  private queueVisualProductionAssets(manifestText: string): void {
    try {
      this.visualProductionPackage = parseVisualProductionPackage(JSON.parse(manifestText) as unknown);
      this.visualProductionPlan = createVisualProductionPreloadPlan(this.visualProductionPackage, this.resolution);
      for (const image of this.visualProductionPlan.images) {
        this.load.image(image.key, image.url);
        this.load.binary(image.binaryKey, image.url);
      }
      for (const spriteSheet of this.visualProductionPlan.spriteSheets) {
        this.load.spritesheet(spriteSheet.key, spriteSheet.url, {
          frameWidth: spriteSheet.frameWidth,
          frameHeight: spriteSheet.frameHeight,
          endFrame: spriteSheet.endFrame,
        });
        this.load.binary(spriteSheet.binaryKey, spriteSheet.url);
      }
    } catch (error) {
      this.visualProductionContractError = error instanceof Error ? error : new Error(String(error));
    }
  }

  private queuePersonalPcDeskAssets(manifestText: string): void {
    try {
      this.personalPcDeskPackage = parsePersonalPcDeskPackage(JSON.parse(manifestText) as unknown);
      this.personalPcDeskPlan = createPersonalPcDeskPreloadPlan(this.personalPcDeskPackage, this.resolution);
      for (const image of this.personalPcDeskPlan.images) {
        this.load.image(image.key, image.url);
        this.load.binary(image.binaryKey, image.url);
      }
    } catch (error) {
      this.personalPcDeskContractError = error instanceof Error ? error : new Error(String(error));
    }
  }

  private queuePersonalPcDeskR03Assets(manifestText: string): void {
    try {
      const runtimePackage = parsePersonalPcDeskR03CandidatePackage(JSON.parse(manifestText) as unknown);
      const candidatePlan = createPersonalPcDeskR03CandidatePreloadPlan(runtimePackage, this.resolution);
      this.personalPcDeskR03Plan = {
        images: candidatePlan.images.filter(({ component }) => component === 'actor'),
      };
      if (this.personalPcDeskR03Plan.images.length !== 8) {
        throw new Error('Personal PC desk r03 provisional runtime must preload exactly eight actor images.');
      }
      for (const image of this.personalPcDeskR03Plan.images) {
        this.load.image(image.key, image.url);
        this.load.binary(image.binaryKey, image.url);
      }
    } catch (error) {
      this.personalPcDeskR03ContractError = error instanceof Error ? error : new Error(String(error));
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
      for (const image of this.characterAppearancePlan.images) {
        this.load.image(image.key, image.url);
        this.load.binary(image.binaryKey, image.url);
      }
    } catch (error) {
      this.characterAppearanceContractError = error instanceof Error ? error : new Error(String(error));
    }
  }

  private queueCharacterAppearanceResearchSeatAssets(manifestText: string): void {
    try {
      this.characterAppearanceResearchSeat = parseCharacterAppearanceResearchSeatPackage(JSON.parse(manifestText) as unknown);
      this.characterAppearanceResearchSeatPlan = createCharacterAppearanceResearchSeatPreloadPlan(this.characterAppearanceResearchSeat, this.resolution);
      for (const image of this.characterAppearanceResearchSeatPlan.images) {
        this.load.image(image.key, image.url);
        this.load.binary(image.binaryKey, image.url);
      }
    } catch (error) {
      this.characterAppearanceResearchSeatContractError = error instanceof Error ? error : new Error(String(error));
    }
  }

  private queueCharacterThumbnailAssets(manifestText: string): void {
    try {
      this.characterThumbnailPackage = parseCharacterThumbnailPackage(JSON.parse(manifestText) as unknown);
      this.characterThumbnailPlan = createCharacterThumbnailPreloadPlan(this.characterThumbnailPackage);
      for (const image of this.characterThumbnailPlan.images) {
        this.load.image(image.key, image.url);
        this.load.binary(image.binaryKey, image.url);
      }
    } catch (error) {
      this.characterThumbnailContractError = error instanceof Error ? error : new Error(String(error));
    }
  }

  private queueFacilityTileAtlasAssets(manifestText: string): void {
    try {
      this.facilityTileAtlasPackage = parseFacilityTileAtlasPackage(JSON.parse(manifestText) as unknown);
      this.facilityTileAtlasPlan = createFacilityTileAtlasPreloadPlan(this.facilityTileAtlasPackage, this.resolution);
      for (const atlas of this.facilityTileAtlasPlan.atlases) {
        this.load.atlas(atlas.key, atlas.imageUrl, atlas.atlasUrl);
        this.load.binary(atlas.imageBinaryKey, atlas.imageUrl);
        this.load.text(atlas.atlasTextKey, atlas.atlasUrl);
      }
    } catch (error) {
      this.facilityTileAtlasContractError = error instanceof Error ? error : new Error(String(error));
    }
  }

  private queueMonitorMetaAssets(manifestText: string): void {
    try {
      this.monitorMetaPackage = parseMonitorMetaPackage(JSON.parse(manifestText) as unknown);
      this.monitorMetaPlan = createMonitorMetaPreloadPlan(this.monitorMetaPackage, this.resolution);
      const expectedTitleRoom = getMonitorRoomAsset(this.resolution);
      const actualTitleRoom = this.monitorMetaPlan.titleRoom;
      if (actualTitleRoom.key !== expectedTitleRoom.textureKey
        || actualTitleRoom.url !== expectedTitleRoom.publicUrl
        || actualTitleRoom.dimensions[0] !== expectedTitleRoom.dimensions[0]
        || actualTitleRoom.dimensions[1] !== expectedTitleRoom.dimensions[1]) {
        throw new Error('Monitor meta title-room representation does not match MonitorPresentation.');
      }
      for (const image of this.monitorMetaPlan.images) {
        this.load.image(image.key, image.url);
        this.load.binary(image.binaryKey, image.url);
      }
    } catch (error) {
      this.monitorMetaContractError = error instanceof Error ? error : new Error(String(error));
    }
  }

  private async validateVisualProductionPackage(): Promise<VisualProductionPackage> {
    if (this.visualProductionContractError !== undefined) throw this.visualProductionContractError;
    const manifestText = this.requiredText(VISUAL_PRODUCTION_MANIFEST_CACHE_KEY);
    await assertTextSha256(
      manifestText,
      VISUAL_PRODUCTION_MANIFEST_SHA256,
      VISUAL_PRODUCTION_MANIFEST_CACHE_KEY,
    );
    const runtimePackage = this.visualProductionPackage ?? parseVisualProductionPackage(JSON.parse(manifestText) as unknown);
    const plan = this.visualProductionPlan ?? createVisualProductionPreloadPlan(runtimePackage, this.resolution);
    const assets = [...plan.images, ...plan.spriteSheets];
    await Promise.all(assets.map(async (asset) => {
      const bytes = this.cache.binary.get(asset.binaryKey) as ArrayBuffer | undefined;
      if (bytes === undefined) throw new Error(`Missing integrity bytes for ${asset.key}.`);
      await assertSha256(bytes, asset.sha256, asset.key);
    }));
    assertVisualProductionTextureDimensions(plan, (textureKey) => {
      if (!this.textures.exists(textureKey)) return undefined;
      const source = this.textures.get(textureKey).getSourceImage() as HTMLImageElement;
      return [source.width, source.height];
    });
    return runtimePackage;
  }

  private async validatePersonalPcDeskPackage(): Promise<PersonalPcDeskPackage> {
    if (this.personalPcDeskContractError !== undefined) throw this.personalPcDeskContractError;
    const manifestText = this.requiredText(PERSONAL_PC_DESK_MANIFEST_CACHE_KEY);
    await assertTextSha256(
      manifestText,
      PERSONAL_PC_DESK_MANIFEST_SHA256,
      PERSONAL_PC_DESK_MANIFEST_CACHE_KEY,
    );
    const runtimePackage = this.personalPcDeskPackage ?? parsePersonalPcDeskPackage(JSON.parse(manifestText) as unknown);
    const plan = this.personalPcDeskPlan ?? createPersonalPcDeskPreloadPlan(runtimePackage, this.resolution);
    await Promise.all(plan.images.map((image) => this.assertRequiredBinarySha256(image.binaryKey, image.sha256, image.key)));
    assertPersonalPcDeskTextureDimensions(plan, (textureKey) => {
      if (!this.textures.exists(textureKey)) return undefined;
      const source = this.textures.get(textureKey).getSourceImage() as HTMLImageElement;
      return [source.width, source.height];
    });
    return runtimePackage;
  }

  private async validatePersonalPcDeskR03ProvisionalActivation(): Promise<PersonalPcDeskR03ProvisionalActivation> {
    if (this.personalPcDeskR03ContractError !== undefined) throw this.personalPcDeskR03ContractError;
    const activation = await validatePersonalPcDeskR03ProvisionalActivation({
      manifestText: this.requiredText(PERSONAL_PC_DESK_R03_CANDIDATE_MANIFEST_CACHE_KEY),
      technicalValidationText: this.requiredText(PERSONAL_PC_DESK_R03_TECHNICAL_VALIDATION_CACHE_KEY),
      resolution: this.resolution,
      authorization: PERSONAL_PC_DESK_R03_PROVISIONAL_ACTIVATION_AUTHORIZATION,
      getImageBytes: (image) => this.cache.binary.get(image.binaryKey) as ArrayBuffer | undefined,
    });
    assertPersonalPcDeskR03CandidateTextureDimensions(activation.preloadPlan, (textureKey) => {
      if (!this.textures.exists(textureKey)) return undefined;
      const source = this.textures.get(textureKey).getSourceImage() as HTMLImageElement;
      return [source.width, source.height];
    });
    return activation;
  }

  private async validateCharacterAppearancePool(): Promise<CharacterAppearancePoolPackage> {
    if (this.characterAppearanceContractError !== undefined) throw this.characterAppearanceContractError;
    const manifestText = this.requiredText(CHARACTER_APPEARANCE_POOL_MANIFEST_CACHE_KEY);
    await assertTextSha256(manifestText, CHARACTER_APPEARANCE_POOL_MANIFEST_SHA256, CHARACTER_APPEARANCE_POOL_MANIFEST_CACHE_KEY);
    const runtimePackage = this.characterAppearancePool ?? parseCharacterAppearancePoolPackage(JSON.parse(manifestText) as unknown);
    const plan = this.characterAppearancePlan
      ?? createCharacterAppearanceRolePreloadPlan(runtimePackage, 'founder', this.resolution);
    await Promise.all(plan.images.map((image) => this.assertRequiredBinarySha256(image.binaryKey, image.sha256, image.key)));
    for (const image of plan.images) {
      const source = this.textures.get(image.key).getSourceImage() as HTMLImageElement;
      if (source.width !== image.dimensions[0] || source.height !== image.dimensions[1]) throw new Error(`${image.key} dimensions do not match the appearance manifest.`);
    }
    return runtimePackage;
  }

  private async validateCharacterAppearanceResearchSeat(): Promise<CharacterAppearanceResearchSeatPackage> {
    if (this.characterAppearanceResearchSeatContractError !== undefined) throw this.characterAppearanceResearchSeatContractError;
    const manifestText = this.requiredText(CHARACTER_APPEARANCE_RESEARCH_SEAT_MANIFEST_CACHE_KEY);
    await assertTextSha256(manifestText, CHARACTER_APPEARANCE_RESEARCH_SEAT_MANIFEST_SHA256, CHARACTER_APPEARANCE_RESEARCH_SEAT_MANIFEST_CACHE_KEY);
    const runtimePackage = this.characterAppearanceResearchSeat ?? parseCharacterAppearanceResearchSeatPackage(JSON.parse(manifestText) as unknown);
    const plan = this.characterAppearanceResearchSeatPlan ?? createCharacterAppearanceResearchSeatPreloadPlan(runtimePackage, this.resolution);
    await Promise.all(plan.images.map((image) => this.assertRequiredBinarySha256(image.binaryKey, image.sha256, image.key)));
    for (const image of plan.images) {
      const source = this.textures.get(image.key).getSourceImage() as HTMLImageElement;
      if (source.width !== image.dimensions[0] || source.height !== image.dimensions[1]) throw new Error(`${image.key} dimensions do not match the research-seat appearance manifest.`);
    }
    return runtimePackage;
  }

  private async validateCharacterThumbnailPackage(): Promise<CharacterThumbnailPackage> {
    if (this.characterThumbnailContractError !== undefined) throw this.characterThumbnailContractError;
    const manifestText = this.requiredText(CHARACTER_THUMBNAIL_MANIFEST_CACHE_KEY);
    await assertTextSha256(
      manifestText,
      CHARACTER_THUMBNAIL_MANIFEST_SHA256,
      CHARACTER_THUMBNAIL_MANIFEST_CACHE_KEY,
    );
    const runtimePackage = this.characterThumbnailPackage
      ?? parseCharacterThumbnailPackage(JSON.parse(manifestText) as unknown);
    const plan = this.characterThumbnailPlan ?? createCharacterThumbnailPreloadPlan(runtimePackage);
    await Promise.all(plan.images.map((image) => this.assertRequiredBinarySha256(image.binaryKey, image.sha256, image.key)));
    for (const image of plan.images) {
      if (!this.textures.exists(image.key)) throw new Error(`Missing character thumbnail texture '${image.key}'.`);
      const source = this.textures.get(image.key).getSourceImage() as HTMLImageElement;
      if (source.width !== image.dimensions[0] || source.height !== image.dimensions[1]) {
        throw new Error(`${image.key} dimensions do not match the thumbnail manifest.`);
      }
    }
    return runtimePackage;
  }

  private async validateFacilityTileAtlasPackage(): Promise<FacilityTileAtlasPackage> {
    if (this.facilityTileAtlasContractError !== undefined) throw this.facilityTileAtlasContractError;
    const manifestText = this.requiredText(FACILITY_TILE_ATLAS_MANIFEST_CACHE_KEY);
    await assertTextSha256(
      manifestText,
      FACILITY_TILE_ATLAS_MANIFEST_SHA256,
      FACILITY_TILE_ATLAS_MANIFEST_CACHE_KEY,
    );
    const runtimePackage = this.facilityTileAtlasPackage ?? parseFacilityTileAtlasPackage(JSON.parse(manifestText) as unknown);
    const plan = this.facilityTileAtlasPlan ?? createFacilityTileAtlasPreloadPlan(runtimePackage, this.resolution);
    await Promise.all(plan.atlases.flatMap((atlas) => [
      this.assertRequiredBinarySha256(atlas.imageBinaryKey, atlas.imageSha256, atlas.key),
      assertTextSha256(
        this.requiredText(atlas.atlasTextKey),
        atlas.atlasSha256,
        atlas.atlasTextKey,
      ),
    ]));
    assertFacilityTileAtlasTextureContract(plan, (textureKey) => {
      if (!this.textures.exists(textureKey)) return undefined;
      const texture = this.textures.get(textureKey);
      const source = texture.getSourceImage() as HTMLImageElement;
      return {
        dimensions: [source.width, source.height],
        frames: Object.fromEntries(FACILITY_TILE_FRAME_NAMES.map((frameName) => {
          if (!texture.has(frameName)) return [frameName, undefined];
          const frame = texture.get(frameName);
          return [frameName, { x: frame.cutX, y: frame.cutY, width: frame.cutWidth, height: frame.cutHeight }];
        })),
      };
    });
    return runtimePackage;
  }

  private async validateMonitorMetaPackage(): Promise<MonitorMetaPackage> {
    if (this.monitorMetaContractError !== undefined) throw this.monitorMetaContractError;
    const manifestText = this.requiredText(MONITOR_META_MANIFEST_CACHE_KEY);
    await assertTextSha256(
      manifestText,
      MONITOR_META_MANIFEST_SHA256,
      MONITOR_META_MANIFEST_CACHE_KEY,
    );
    const runtimePackage = this.monitorMetaPackage ?? parseMonitorMetaPackage(JSON.parse(manifestText) as unknown);
    const plan = this.monitorMetaPlan ?? createMonitorMetaPreloadPlan(runtimePackage, this.resolution);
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
    await this.assertRequiredBinarySha256(image.binaryKey, image.sha256, image.key);
    if (!this.textures.exists(image.key)) throw new Error(`Missing tutorial AI tutor logo texture '${image.key}'.`);
    const source = this.textures.get(image.key).getSourceImage() as HTMLImageElement;
    if (source.width !== image.dimensions[0] || source.height !== image.dimensions[1]) {
      throw new Error(`${image.key} dimensions do not match the tutorial AI tutor logo package.`);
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
    const bytes = this.cache.binary.get(binaryKey) as ArrayBuffer | undefined;
    if (bytes === undefined) throw new Error(`Missing integrity bytes for ${label}.`);
    await assertSha256(bytes, sha256, label);
  }

  private requiredText(key: string): string {
    const value = this.cache.text.get(key) as string | undefined;
    if (value === undefined) throw new Error(`Missing runtime contract document '${key}'.`);
    return value;
  }
}
