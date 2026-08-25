import { describe, expect, it } from 'vitest';
import officeSceneSource from './OfficeScene.ts?raw';

describe('OfficeScene rack-mounted server presentation integration', () => {
  it('renders installed servers from directional rack-faceplate images on authored mount bays', () => {
    const helperStart = officeSceneSource.indexOf('private createServerModule');
    const helperEnd = officeSceneSource.indexOf('\n  private ', helperStart + 1);
    const helper = officeSceneSource.slice(helperStart, helperEnd);

    expect(helperStart).toBeGreaterThan(-1);
    expect(helperEnd).toBeGreaterThan(helperStart);
    expect(helper).toContain('createRackMountedServerPresentation({');
    expect(helper).toContain('resolveServerRackFaceplateProjection(');
    expect(helper).toContain('this.add.image(');
    expect(helper).toContain('.setDisplaySize(');
    expect(helper).not.toContain('this.add.graphics()');
    expect(helper).not.toContain('fillRect(');
  });

  it('composes every supported rack as body, installed modules, then foreground frame', () => {
    expect(officeSceneSource).toContain('resolvePlaceableRackForegroundProjection(');
    expect(officeSceneSource).toContain('resolveStandaloneRackForegroundProjection(');
    expect(officeSceneSource.match(/const itemLayers: Phaser\.GameObjects\.Image\[\] = \[\s*image,\s*\.\.\.this\.createServerModuleImages\(/g)).toHaveLength(2);
    expect(officeSceneSource.match(/itemLayers\.push\(foregroundImage\)/g)).toHaveLength(2);
  });

  it('keeps every installed server registered as an ending target', () => {
    const helperStart = officeSceneSource.indexOf('private createServerModule');
    const helperEnd = officeSceneSource.indexOf('\n  private ', helperStart + 1);
    const helper = officeSceneSource.slice(helperStart, helperEnd);

    expect(helper).toContain('this.registerEndingTarget({');
    expect(helper).toContain('id: `server:${module.serverItemId}`');
    expect(helper).toContain("kind: 'server'");
    expect(helper).toMatch(/},\s*faceplate\);/);
  });

  it('makes each installed server faceplate a direct single-click selection target', () => {
    const helperStart = officeSceneSource.indexOf('private createServerModule');
    const helperEnd = officeSceneSource.indexOf('\n  private ', helperStart + 1);
    const helper = officeSceneSource.slice(helperStart, helperEnd);

    expect(helper).toContain('faceplate.setInteractive(');
    expect(helper).toContain('this.bindOfficeObjectSelection(faceplate, {');
    expect(helper).toContain('serverItemId: module.serverItemId');
  });
});
