import { describe, expect, it } from 'vitest';
import uiSceneSource from './UIScene.ts?raw';

describe('UI scene tunable integration', () => {
  it('consumes centralized speed, cheat-cash, and typography data', () => {
    expect(uiSceneSource).toContain('STANDARD_RUNNING_GAME_SPEEDS');
    expect(uiSceneSource).toContain('DEVELOPER_CHEAT_CASH_PRESETS');
    expect(uiSceneSource).toContain('UI_THEME.typography.fontFamily');
    expect(uiSceneSource).not.toMatch(/\[1,\s*2,\s*3\]\s+as const/);
    expect(uiSceneSource).not.toContain("fontFamily: 'system-ui, sans-serif'");
    expect(uiSceneSource).not.toMatch(/amount:\s*(?:1_000|10_000)/);
  });

  it('does not identify ending research from a content id literal', () => {
    expect(uiSceneSource).not.toMatch(/selected\.id\s*===\s*['\"]singularity['\"]/);
  });
});
