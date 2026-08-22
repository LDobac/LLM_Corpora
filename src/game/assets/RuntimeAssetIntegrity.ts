export async function sha256Hex(data: BufferSource): Promise<string> {
  const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('').toUpperCase();
}

export async function assertSha256(data: BufferSource, expected: string, label: string): Promise<void> {
  const actual = await sha256Hex(data);
  if (actual !== expected) throw new Error(`${label} SHA-256 mismatch: expected ${expected}, received ${actual}.`);
}

export async function assertTextSha256(text: string, expected: string, label: string): Promise<void> {
  const encoder = new TextEncoder();
  const actual = await sha256Hex(encoder.encode(text));
  if (actual === expected) return;

  const lfText = text.replace(/\r\n?/g, '\n');
  const lineEndingVariants = [lfText, lfText.replace(/\n/g, '\r\n')];
  for (const variant of lineEndingVariants) {
    if (variant === text) continue;
    if (await sha256Hex(encoder.encode(variant)) === expected) return;
  }

  throw new Error(`${label} SHA-256 mismatch: expected ${expected}, received ${actual}.`);
}
