import { describe, expect, it } from 'vitest';

interface ReadFileSync {
  (path: URL, encoding: 'utf8'): string;
}

const nodeRuntime = (globalThis as typeof globalThis & {
  readonly process?: { readonly getBuiltinModule?: (name: string) => unknown };
}).process;
if (nodeRuntime?.getBuiltinModule === undefined) {
  throw new Error('Game host style tests require a Node.js Vitest environment.');
}
const { readFileSync } = nodeRuntime.getBuiltinModule('node:fs') as { readonly readFileSync: ReadFileSync };
const mainCss = readFileSync(new URL('./main.css', import.meta.url), 'utf8');

describe('game host styles', () => {
  it('leaves FIT canvas centering to the Phaser ScaleManager', () => {
    const appRules = [...mainCss.matchAll(/#app\s*\{([^}]*)\}/g)].map((match) => match[1]);

    expect(appRules).not.toEqual([]);
    expect(appRules.join('\n')).not.toMatch(/display\s*:\s*grid|place-items\s*:/);
  });
});
