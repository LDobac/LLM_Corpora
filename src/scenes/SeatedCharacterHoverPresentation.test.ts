import { describe, expect, it } from 'vitest';
import {
  createSeatedCharacterHoverPresentation,
  projectCharacterAnchorToScreen,
  type SeatedCharacterHoverSource,
} from './SeatedCharacterHoverPresentation';

const researcher: SeatedCharacterHoverSource = {
  kind: 'researcher',
  displayName: '서윤아',
  appearanceProfileId: 'researcher-seo-yuna',
  rank: 2,
  researchPower: 7,
  monthlySalary: 1_250,
};

describe('seated character hover presentation', () => {
  it('projects the character anchor from the camera without any pointer position', () => {
    const anchor = projectCharacterAnchorToScreen({
      worldAnchor: { x: 200, y: 150 },
      screenWorldOrigin: { x: 100, y: 50 },
      screenWorldXAxis: { x: 100.5, y: 50 },
      screenWorldYAxis: { x: 100, y: 50.5 },
      renderScale: 2,
    });

    expect(anchor).toEqual({ x: 100, y: 100 });
  });

  it('formats a seated researcher thumbnail, identity, and stats', () => {
    const presentation = createSeatedCharacterHoverPresentation({
      source: researcher,
      thumbnailTextureKey: 'thumbnail-seo-yuna',
      characterAnchor: { x: 540, y: 330 },
      viewport: { width: 1280, height: 720 },
    });

    expect(presentation).toMatchObject({
      thumbnailTextureKey: 'thumbnail-seo-yuna',
      displayName: '서윤아',
      roleLabel: '연구원 · 랭크 2',
      statLines: ['연구력 7 RP', '월 급여 1,250 C'],
    });
    expect(presentation.panel.x + presentation.panel.width / 2).toBe(540);
    expect(presentation.panel.y + presentation.panel.height).toBe(330 - 12);
  });

  it('formats the founder without researcher-only salary and rank', () => {
    const presentation = createSeatedCharacterHoverPresentation({
      source: {
        kind: 'founder',
        displayName: '강도현',
        appearanceProfileId: 'founder-kang-dohyeon',
        researchPower: 1,
      },
      thumbnailTextureKey: 'thumbnail-founder',
      characterAnchor: { x: 540, y: 330 },
      viewport: { width: 1280, height: 720 },
    });

    expect(presentation.displayName).toBe('창업자');
    expect(presentation.roleLabel).toBe('');
    expect(presentation.statLines).toEqual(['연구력 1 RP']);
  });

  it('keeps the overlay inside every viewport edge', () => {
    const bottomRight = createSeatedCharacterHoverPresentation({
      source: researcher,
      thumbnailTextureKey: 'thumbnail-seo-yuna',
      characterAnchor: { x: 1278, y: 8 },
      viewport: { width: 1280, height: 720 },
    });

    expect(bottomRight.panel.x).toBeGreaterThanOrEqual(0);
    expect(bottomRight.panel.y).toBeGreaterThanOrEqual(0);
    expect(bottomRight.panel.x + bottomRight.panel.width).toBeLessThanOrEqual(1280);
    expect(bottomRight.panel.y + bottomRight.panel.height).toBeLessThanOrEqual(720);
  });
});
