import type { RuntimeAssetResolution } from './RuntimeAssetContract';

export const RUNTIME_ASSET_RESIDENCY_REGISTRY_KEY = 'runtime-asset-residency';

export interface RuntimeIntegrityCache<T> {
  get(key: string): T | undefined;
  remove(key: string): unknown;
}

export async function verifyAndReleaseRuntimeCacheEntry<T>(
  cache: RuntimeIntegrityCache<T>,
  key: string,
  label: string,
  verify: (value: T) => void | Promise<void>,
): Promise<T> {
  const value = cache.get(key);
  if (value === undefined) throw new Error(`Missing transient integrity cache entry for ${label} ('${key}').`);
  try {
    await verify(value);
    return value;
  } finally {
    cache.remove(key);
  }
}

export interface RuntimeAssetResidencyInput {
  readonly resolution: RuntimeAssetResolution;
  readonly textureKeys: readonly string[];
  readonly registryKeys: readonly string[];
  readonly binaryCacheKeys?: readonly string[];
  readonly textCacheKeys?: readonly string[];
}

export interface RuntimeAssetResidency {
  readonly resolution: RuntimeAssetResolution;
  readonly textureKeys: readonly string[];
  readonly registryKeys: readonly string[];
  readonly binaryCacheKeys: readonly string[];
  readonly textCacheKeys: readonly string[];
}

export function createRuntimeAssetResidency(input: RuntimeAssetResidencyInput): RuntimeAssetResidency {
  return {
    resolution: input.resolution,
    textureKeys: unique(input.textureKeys),
    registryKeys: unique(input.registryKeys),
    binaryCacheKeys: unique(input.binaryCacheKeys ?? []),
    textCacheKeys: unique(input.textCacheKeys ?? []),
  };
}

export function mergeRuntimeAssetResidency(
  current: RuntimeAssetResidency | undefined,
  incoming: RuntimeAssetResidency,
): RuntimeAssetResidency {
  if (current === undefined) return createRuntimeAssetResidency(incoming);
  if (current.resolution !== incoming.resolution) {
    throw new Error(`Cannot merge runtime asset residency across resolutions (${current.resolution} and ${incoming.resolution}).`);
  }
  return createRuntimeAssetResidency({
    resolution: current.resolution,
    textureKeys: [...current.textureKeys, ...incoming.textureKeys],
    registryKeys: [...current.registryKeys, ...incoming.registryKeys],
    binaryCacheKeys: [...current.binaryCacheKeys, ...incoming.binaryCacheKeys],
    textCacheKeys: [...current.textCacheKeys, ...incoming.textCacheKeys],
  });
}

export interface RuntimeAssetReleasePort {
  getAnimationKeysForTexture(textureKey: string): readonly string[];
  removeAnimation(animationKey: string): void;
  removeTexture(textureKey: string): void;
  removeRegistry(registryKey: string): void;
  removeBinaryCache(cacheKey: string): void;
  removeTextCache(cacheKey: string): void;
}

export interface ReleasedRuntimeAssetResidency extends RuntimeAssetResidency {
  readonly animationKeys: readonly string[];
}

export function releaseRuntimeAssetResidency(
  residency: RuntimeAssetResidency,
  port: RuntimeAssetReleasePort,
): ReleasedRuntimeAssetResidency {
  const animationKeys = unique(residency.textureKeys.flatMap((key) => port.getAnimationKeysForTexture(key)));
  animationKeys.forEach((key) => port.removeAnimation(key));
  residency.textureKeys.forEach((key) => port.removeTexture(key));
  residency.registryKeys.forEach((key) => port.removeRegistry(key));
  residency.binaryCacheKeys.forEach((key) => port.removeBinaryCache(key));
  residency.textCacheKeys.forEach((key) => port.removeTextCache(key));
  return { ...residency, animationKeys };
}

function unique(values: readonly string[]): string[] {
  return [...new Set(values)];
}
