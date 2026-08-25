import { describe, expect, it } from 'vitest';
import officeSceneSource from './OfficeScene.ts?raw';

describe('OfficeScene space starfield integration', () => {
  it('projects the semantic facility effect through a direct Phaser 4 particle emitter', () => {
    expect(officeSceneSource).toContain('createSpaceStarfieldPresentation');
    expect(officeSceneSource).toContain('this.add.particles(');
    expect(officeSceneSource).toContain('.setScrollFactor(0)');
    expect(officeSceneSource).toContain('SPACE_STARFIELD_CONFIG.texture.key');
    expect(officeSceneSource).not.toMatch(/facility\.visualKey\s*===\s*['"]space-facility['"]/);
  });

  it('destroys the emitter when the effect is inactive and on scene shutdown', () => {
    expect(officeSceneSource).toContain('this.disposeSpaceStarfield();');
    expect(officeSceneSource).toContain('this.spaceStarfield?.destroy();');
  });

  it('keeps the existing emitter alive across routine scene reprojections', () => {
    expect(officeSceneSource).toContain('if (this.spaceStarfield !== undefined)');
    expect(officeSceneSource).toContain('this.spaceStarfield.particleX =');
    expect(officeSceneSource).toContain('this.spaceStarfield.particleY =');

    const renderBody = officeSceneSource.slice(
      officeSceneSource.indexOf('private render(display'),
      officeSceneSource.indexOf('private renderWindowMorningLight'),
    );
    expect(renderBody).not.toContain('this.disposeSpaceStarfield();');
  });
});
