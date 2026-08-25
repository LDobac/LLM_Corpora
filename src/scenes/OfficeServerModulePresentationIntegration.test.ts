import { describe, expect, it } from 'vitest';
import officeSceneSource from './OfficeScene.ts?raw';

describe('OfficeScene rack-mounted server presentation integration', () => {
  it('draws installed servers as flush graphics instead of full server thumbnail images', () => {
    const helperStart = officeSceneSource.indexOf('private createServerModule');
    const helperEnd = officeSceneSource.indexOf('\n  private ', helperStart + 1);
    const helper = officeSceneSource.slice(helperStart, helperEnd);

    expect(helperStart).toBeGreaterThan(-1);
    expect(helperEnd).toBeGreaterThan(helperStart);
    expect(helper).toContain('this.add.graphics()');
    expect(helper).not.toContain('this.add.image(');
    expect(helper).not.toContain('resolveServerAssetProjection(');
  });

  it('keeps every installed server registered as an ending target', () => {
    const helperStart = officeSceneSource.indexOf('private createServerModule');
    const helperEnd = officeSceneSource.indexOf('\n  private ', helperStart + 1);
    const helper = officeSceneSource.slice(helperStart, helperEnd);

    expect(helper).toContain('this.registerEndingTarget({');
    expect(helper).toContain('id: `server:${module.serverItemId}`');
    expect(helper).toContain("kind: 'server'");
    expect(helper).toMatch(/},\s*(?:graphics|faceplate|moduleGraphic)\);/);
  });

  it('makes each installed server faceplate a direct single-click selection target', () => {
    const helperStart = officeSceneSource.indexOf('private createServerModule');
    const helperEnd = officeSceneSource.indexOf('\n  private ', helperStart + 1);
    const helper = officeSceneSource.slice(helperStart, helperEnd);

    expect(helper).toContain('moduleGraphic.setInteractive(');
    expect(helper).toContain('this.bindOfficeObjectSelection(moduleGraphic, {');
    expect(helper).toContain('serverItemId: module.serverItemId');
  });
});
