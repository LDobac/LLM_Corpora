import Phaser from 'phaser';
import { SCENE_KEYS } from '../game/config';
import { resolveAssetResolution, resolveRuntimeAssetFailure, type RuntimeAssetResolution } from '../game/assets/RuntimeAssetContract';
import { assertSha256 } from '../game/assets/RuntimeAssetIntegrity';
import {
  BRIDGE_BAY_RUNTIME_BOOTSTRAP,
  createBridgeBayPreloadPlan,
  parseBridgeBayRuntimePackage,
  type BridgeBayRuntimePackageSource,
  type ParsedBridgeBayRuntimePackage,
} from '../game/assets/BridgeBayRuntimePackage';
import { RESEARCH_SEAT_RUNTIME_PACKAGE_KEY, RUNTIME_ASSET_DEV_FALLBACK_KEY, RUNTIME_ASSET_DIAGNOSTIC_KEY, RUNTIME_ASSET_RESOLUTION_KEY } from '../game/runtime/RegistryKeys';
import { createRuntimeAssetDiagnostic } from '../game/assets/RuntimeAssetDiagnostic';

export class BootScene extends Phaser.Scene {
  private loadFailed = false;
  private resolution: RuntimeAssetResolution = '1x';

  constructor() {
    super(SCENE_KEYS.boot);
  }

  preload(): void {
    this.resolution = resolveAssetResolution(this.registry.get(RUNTIME_ASSET_RESOLUTION_KEY));
    const plan = createBridgeBayPreloadPlan(BRIDGE_BAY_RUNTIME_BOOTSTRAP, this.resolution);
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, () => { this.loadFailed = true; });
    for (const file of plan.texts) this.load.text(file.key, file.url);
    for (const image of plan.images) {
      this.load.image(image.key, image.url);
      this.load.binary(image.binaryKey, image.url);
    }
  }

  create(): void {
    void this.validateAndContinue();
  }

  private async validateAndContinue(): Promise<void> {
    try {
      if (this.loadFailed) throw new Error('One or more accepted runtime package files failed to load.');
      const parsed = await this.validatePackage();
      this.registry.set(RESEARCH_SEAT_RUNTIME_PACKAGE_KEY, parsed);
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
        this.scene.start(SCENE_KEYS.mainMenu);
        return;
      }
      const message = error instanceof Error ? error.message : String(error);
      this.add.text(32, 32, `Runtime package rejected\n${message}`, { color: '#ffb1bc', fontFamily: 'monospace', fontSize: '16px', wordWrap: { width: 900 } });
      console.error('Runtime package rejected (fail-closed).', error);
    }
  }

  private async validatePackage(): Promise<ParsedBridgeBayRuntimePackage> {
    const bootstrap = BRIDGE_BAY_RUNTIME_BOOTSTRAP;
    const acceptanceText = this.requiredText(bootstrap.acceptance.key);
    const indexText = this.requiredText(bootstrap.index.key);
    const componentTexts = bootstrap.components.map((component) => ({
      manifest: this.requiredText(component.manifest.key),
      metadataByOrientation: Object.fromEntries(component.metadata.map((pointer) => [
        pointer.orientation,
        this.requiredText(pointer.key),
      ])) as Record<'o000' | 'o090', string>,
    }));
    const plan = createBridgeBayPreloadPlan(bootstrap, this.resolution);
    await Promise.all(plan.texts.map((pointer) => assertSha256(
      new TextEncoder().encode(this.requiredText(pointer.key)),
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
      components: componentTexts.map((component) => ({
        manifest: JSON.parse(component.manifest) as unknown,
        metadataByOrientation: {
          o000: JSON.parse(component.metadataByOrientation.o000) as unknown,
          o090: JSON.parse(component.metadataByOrientation.o090) as unknown,
        },
      })) as unknown as BridgeBayRuntimePackageSource['components'],
    });
  }

  private requiredText(key: string): string {
    const value = this.cache.text.get(key) as string | undefined;
    if (value === undefined) throw new Error(`Missing runtime contract document '${key}'.`);
    return value;
  }
}
