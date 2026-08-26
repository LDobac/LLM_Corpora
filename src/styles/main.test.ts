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
const indexHtml = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');

describe('game host styles', () => {
  it('leaves FIT canvas centering to the Phaser ScaleManager', () => {
    const appRules = [...mainCss.matchAll(/#app\s*\{([^}]*)\}/g)].map((match) => match[1]);

    expect(appRules).not.toEqual([]);
    expect(appRules.join('\n')).not.toMatch(/display\s*:\s*grid|place-items\s*:/);
  });

  it('contains ScaleManager centering margins without making the page scroll', () => {
    const appRules = [...mainCss.matchAll(/#app\s*\{([^}]*)\}/g)].map((match) => match[1]);

    expect(appRules.join('\n')).toMatch(/overflow\s*:\s*hidden/);
  });

  it('renders an accessible loading indicator before the game bundle starts', () => {
    expect(indexHtml).toContain('id="startup-loading"');
    expect(indexHtml).toContain('role="progressbar"');
    expect(indexHtml).toContain('aria-label="게임 초기 로딩"');
    expect(indexHtml).toContain('rel="preload" as="image"');
    expect(indexHtml.match(/%BASE_URL%assets\/runtime\/ui\/startup-splash\/r02\/llm-corpora-startup-splash-r02\.webp/g))
      .toHaveLength(2);
    expect(indexHtml).toContain('class="startup-loading__image"');
    expect(indexHtml).toContain('alt="" aria-hidden="true"');
    expect(indexHtml.indexOf('id="startup-loading"')).toBeLessThan(indexHtml.indexOf('src="/src/main.ts"'));
    expect(mainCss).toContain('#startup-loading');
    expect(mainCss).toContain('.startup-loading__image');
    expect(mainCss).toMatch(/object-fit\s*:\s*contain/);
  });
});
