import { describe, expect, it } from 'vitest';
import officeSceneSource from './OfficeScene.ts?raw';

describe('OfficeScene world chrome', () => {
  it('does not render the redundant facility-name title over the office world', () => {
    expect(officeSceneSource).not.toContain('· 시설 화면');
    expect(officeSceneSource).not.toMatch(/add\.text\(FLOOR_ORIGIN\.x,\s*52/);
  });
});
