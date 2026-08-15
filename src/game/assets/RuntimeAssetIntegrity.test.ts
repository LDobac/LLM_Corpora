import { describe, expect, it } from 'vitest';
import { assertSha256, sha256Hex } from './RuntimeAssetIntegrity';

describe('runtime asset integrity', () => {
  it('produces uppercase SHA-256 and rejects changed bytes', async () => {
    const bytes = new TextEncoder().encode('accepted-runtime-payload');
    const hash = await sha256Hex(bytes);
    expect(hash).toMatch(/^[A-F0-9]{64}$/);
    await expect(assertSha256(bytes, hash, 'payload')).resolves.toBeUndefined();
    await expect(assertSha256(new TextEncoder().encode('changed'), hash, 'payload')).rejects.toThrow(/SHA-256 mismatch/);
  });
});
