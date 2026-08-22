import { describe, expect, it } from 'vitest';
import { assertSha256, assertTextSha256, sha256Hex } from './RuntimeAssetIntegrity';

describe('runtime asset integrity', () => {
  it('produces uppercase SHA-256 and rejects changed bytes', async () => {
    const bytes = new TextEncoder().encode('accepted-runtime-payload');
    const hash = await sha256Hex(bytes);
    expect(hash).toMatch(/^[A-F0-9]{64}$/);
    await expect(assertSha256(bytes, hash, 'payload')).resolves.toBeUndefined();
    await expect(assertSha256(new TextEncoder().encode('changed'), hash, 'payload')).rejects.toThrow(/SHA-256 mismatch/);
  });

  it('accepts hash-locked text across LF and CRLF checkouts without accepting content changes', async () => {
    const lfText = '{\n  "status": "accepted"\n}\n';
    const crlfText = lfText.replace(/\n/g, '\r\n');
    const lfHash = await sha256Hex(new TextEncoder().encode(lfText));
    const crlfHash = await sha256Hex(new TextEncoder().encode(crlfText));

    await expect(assertTextSha256(lfText, crlfHash, 'runtime contract')).resolves.toBeUndefined();
    await expect(assertTextSha256(crlfText, lfHash, 'runtime contract')).resolves.toBeUndefined();
    await expect(assertTextSha256(lfText.replace('accepted', 'changed'), crlfHash, 'runtime contract'))
      .rejects.toThrow(/SHA-256 mismatch/);
  });
});
