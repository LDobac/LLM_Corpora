import { describe, expect, it } from 'vitest';
import { createRuntimeAssetDiagnostic, readRuntimeAssetDiagnostic } from './RuntimeAssetDiagnostic';
import { RUNTIME_ASSET_DIAGNOSTIC_KEY } from '../runtime/RegistryKeys';

describe('development runtime asset diagnostic', () => {
  it('stores a persistent user-visible fallback message in the registry', () => {
    const values = new Map<string, unknown>();
    createRuntimeAssetDiagnostic({ set: (key, value) => values.set(key, value) }, new Error('PNG hash mismatch'));
    expect(readRuntimeAssetDiagnostic({ get: (key) => values.get(key) })).toBe('DEV ASSET FALLBACK: PNG hash mismatch');
    expect(values.has(RUNTIME_ASSET_DIAGNOSTIC_KEY)).toBe(true);
  });
});
