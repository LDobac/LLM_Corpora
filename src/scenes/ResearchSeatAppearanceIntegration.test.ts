import { describe, expect, it } from 'vitest';
import officeSceneSource from './OfficeScene.ts?raw';

describe('OfficeScene research-seat appearance integration', () => {
  it('binds the founder appearance to personal-PC semantic sockets and includes actor depth in sorting', () => {
    const start = officeSceneSource.indexOf('const founderAppearance =');
    const end = officeSceneSource.indexOf('const firstActorFrame =', start);
    expect(start).toBeGreaterThanOrEqual(0);
    expect(end).toBeGreaterThan(start);
    const founderPlacement = officeSceneSource.slice(start, end);

    expect(founderPlacement).toContain('resolveCharacterAppearanceSitWorkPresentation(');
    expect(founderPlacement).toContain("stationSeatSurface1x: runtimePackage.actorAttachment.stationSockets1x['seat-surface']");

    const depthStart = officeSceneSource.indexOf('const compositionDepthAnchor =', end);
    const depthEnd = officeSceneSource.indexOf('const key = createWorldDepthKey(', depthStart);
    const founderDepth = officeSceneSource.slice(depthStart, depthEnd);
    expect(founderDepth).toContain('selectFrontmostResearchSeatDepthAnchor([');
    expect(founderDepth).toContain('founderActorPresentation');
  });

  it('uses the r02 semantic socket presentation instead of furniture origin or screen offsets', () => {
    const start = officeSceneSource.indexOf('const appearanceClip =');
    const end = officeSceneSource.indexOf('actorPresentation = presentation;', start);
    expect(start).toBeGreaterThanOrEqual(0);
    expect(end).toBeGreaterThan(start);
    const appearancePlacement = officeSceneSource.slice(start, end);

    expect(appearancePlacement).toContain('resolveCharacterAppearanceResearchSeatPresentation(');
    expect(appearancePlacement).not.toContain('worldPosition: position');
    expect(appearancePlacement).not.toContain('worldDepthAnchor: position');
    expect(appearancePlacement).not.toContain('nativeDisplayOrigin: projection.nativeDisplayOrigin');
  });
});
