import { RUNTIME_ASSET_DIAGNOSTIC_KEY } from '../runtime/RegistryKeys';

export function createRuntimeAssetDiagnostic(
  registry: { set(key: string, value: unknown): unknown },
  error: unknown,
): string {
  const reason = error instanceof Error ? error.message : String(error);
  const message = `DEV ASSET FALLBACK: ${reason}`;
  registry.set(RUNTIME_ASSET_DIAGNOSTIC_KEY, message);
  return message;
}

export function readRuntimeAssetDiagnostic(registry: { get(key: string): unknown }): string | null {
  const value = registry.get(RUNTIME_ASSET_DIAGNOSTIC_KEY);
  return typeof value === 'string' && value.length > 0 ? value : null;
}
