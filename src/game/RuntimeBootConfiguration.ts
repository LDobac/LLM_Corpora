import type { RuntimeAssetResolution } from './assets/RuntimeAssetContract';
import { RUNTIME_ASSET_DEV_FALLBACK_KEY, RUNTIME_ASSET_RESOLUTION_KEY, SAVE_REPOSITORY_KEY } from './runtime/RegistryKeys';

export interface RuntimeBootOptions {
  readonly assetResolution?: RuntimeAssetResolution;
  readonly explicitDevelopmentAssetFallback?: boolean;
}

export function applyRuntimeBootConfiguration(
  registry: { set(key: string, value: unknown): unknown },
  saveRepository: unknown,
  options: RuntimeBootOptions,
): void {
  registry.set(SAVE_REPOSITORY_KEY, saveRepository);
  registry.set(RUNTIME_ASSET_RESOLUTION_KEY, options.assetResolution ?? '1x');
  registry.set(RUNTIME_ASSET_DEV_FALLBACK_KEY, options.explicitDevelopmentAssetFallback === true);
}
