import { describe, expect, it } from 'vitest';
import createGameSource from '../game/createGame.ts?raw';
import officeSceneSource from './OfficeScene.ts?raw';

describe('placed furniture context controls integration', () => {
  it('disables the browser context menu for right-click World controls', () => {
    expect(createGameSource).toContain('disableContextMenu: true');
  });

  it('binds placed objects to secondary-click context input', () => {
    expect(officeSceneSource).toContain('bindOfficeObjectInput<Phaser.Input.Pointer>(');
    expect(officeSceneSource).toContain('openFurnitureContext(');
  });

  it('routes context sale through the domain command and rotate or move through placement state', () => {
    expect(officeSceneSource).toContain("type: 'facility/sell-placed-item'");
    expect(officeSceneSource).toContain("mode: 'move'");
    expect(officeSceneSource).toContain('candidateOrigin: action === \'rotate\'');
  });
});
