import { describe, expect, it, vi } from 'vitest';
import { addRuntimeAssetDiagnosticBanner } from './RuntimeAssetDiagnosticBanner';
import { RUNTIME_ASSET_DIAGNOSTIC_KEY } from '../game/runtime/RegistryKeys';

describe('runtime asset fallback banner', () => {
  it('adds a persistent bottom-screen diagnostic to the MainMenu render tree', () => {
    const rectangle = { kind: 'rectangle' };
    const textObject = { kind: 'text', setOrigin: vi.fn().mockReturnThis() };
    const added: unknown[] = [];
    const rendered = addRuntimeAssetDiagnosticBanner(
      {
        add: {
          rectangle: vi.fn(() => rectangle),
          text: vi.fn((_x, _y, value) => ({ ...textObject, value })),
        },
      },
      { add: (child) => { added.push(child); } },
      { get: (key) => key === RUNTIME_ASSET_DIAGNOSTIC_KEY ? 'DEV ASSET FALLBACK: PNG hash mismatch' : undefined },
      1280,
      720,
    );
    expect(rendered).toBe(true);
    expect(added).toHaveLength(2);
    expect(added[1]).toEqual(expect.objectContaining({ value: 'DEV ASSET FALLBACK: PNG hash mismatch' }));
  });
});
