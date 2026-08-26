import { describe, expect, it } from 'vitest';
import {
  MONITOR_META_ROOM_SCREEN_APERTURE_1X,
  MONITOR_META_ROOM_TEXTURE_KEYS,
  MONITOR_TITLE_RETURN_TIMING,
  createMonitorEntryPresentation,
  createMonitorScanlinePresentation,
  createMonitorStaticFrame,
  createMonitorStaticSequence,
  createMonitorTitleReturnPresentation,
  getMonitorRoomAsset,
  getMonitorScreenGeometry,
} from './MonitorPresentation';

describe('monitor presentation', () => {
  it('pins one structurally identical monitor-room render for each runtime quality tier', () => {
    expect(getMonitorRoomAsset('1x')).toEqual({
      resolution: '1x',
      pixelScale: 1,
      textureKey: MONITOR_META_ROOM_TEXTURE_KEYS['1x'],
      publicUrl: '/assets/runtime/monitor-meta/r02/monitor-meta-room_1x.webp',
      dimensions: [1280, 720],
      displayScale: 1,
    });
    expect(getMonitorRoomAsset('2x')).toEqual({
      resolution: '2x',
      pixelScale: 2,
      textureKey: MONITOR_META_ROOM_TEXTURE_KEYS['2x'],
      publicUrl: '/assets/runtime/monitor-meta/r02/monitor-meta-room_2x.webp',
      dimensions: [2560, 1440],
      displayScale: 0.5,
    });
    expect(MONITOR_META_ROOM_SCREEN_APERTURE_1X).toEqual({ x: 190, y: 107, width: 900, height: 506 });
  });

  it('scales the approved screen aperture with the logical viewport', () => {
    expect(getMonitorScreenGeometry(1280, 720)).toEqual({
      aperture: { x: 190, y: 107, width: 900, height: 506 },
      center: { x: 640, y: 360 },
      scale: 1,
    });
    expect(getMonitorScreenGeometry(640, 360)).toEqual({
      aperture: { x: 95, y: 53.5, width: 450, height: 253 },
      center: { x: 320, y: 180 },
      scale: 0.5,
    });
  });

  it('creates deterministic scanlines and static samples that remain inside the emitting screen', () => {
    const geometry = getMonitorScreenGeometry(1280, 720);
    const scanlines = createMonitorScanlinePresentation(geometry.aperture);
    expect(scanlines[0]).toBe(109);
    expect(scanlines.at(-1)).toBeLessThan(geometry.aperture.y + geometry.aperture.height);

    const first = createMonitorStaticFrame(17, geometry.aperture, 36);
    expect(createMonitorStaticFrame(17, geometry.aperture, 36)).toEqual(first);
    expect(createMonitorStaticFrame(18, geometry.aperture, 36)).not.toEqual(first);
    expect(first.segments).toHaveLength(36);
    expect(first.flickerAlpha).toBeGreaterThanOrEqual(0.018);
    expect(first.flickerAlpha).toBeLessThanOrEqual(0.05);
    for (const segment of first.segments) {
      expect(segment.x).toBeGreaterThanOrEqual(geometry.aperture.x);
      expect(segment.x + segment.width).toBeLessThanOrEqual(geometry.aperture.x + geometry.aperture.width);
      expect(segment.y).toBeGreaterThanOrEqual(geometry.aperture.y);
      expect(segment.y + segment.height).toBeLessThanOrEqual(geometry.aperture.y + geometry.aperture.height);
      expect(segment.alpha).toBeGreaterThan(0);
      expect(segment.alpha).toBeLessThanOrEqual(0.2);
    }
  });

  it('invalidates a static render generation before a destroyed menu root can be touched again', () => {
    const aperture = getMonitorScreenGeometry(1280, 720).aperture;
    const sequence = createMonitorStaticSequence(41);
    expect(sequence.next(aperture, 2)).toEqual(createMonitorStaticFrame(41, aperture, 2));
    expect(sequence.isActive()).toBe(true);

    sequence.stop();

    expect(sequence.isActive()).toBe(false);
    expect(sequence.next(aperture, 2)).toBeNull();
  });

  it('zooms beyond the monitor aperture before handing control to the office', () => {
    const entry = createMonitorEntryPresentation(1280, 720);
    expect(entry.from).toEqual({ x: 0, y: 0, scale: 1 });
    expect(entry.to.scale).toBeCloseTo((720 / 506) * 1.08, 6);
    expect(entry.to.x).toBeCloseTo(640 - 640 * entry.to.scale, 6);
    expect(entry.to.y).toBeCloseTo(360 - 360 * entry.to.scale, 6);
    expect(entry.timeline).toEqual({
      interfaceFade: { startMs: 0, endMs: 180, durationMs: 180 },
      staticSurge: { startMs: 0, endMs: 240, durationMs: 240 },
      zoom: { startMs: 90, endMs: 1010, durationMs: 920 },
      fullStatic: { startMs: 1010, endMs: 1170, durationMs: 160 },
      staticFadeOut: { startMs: 1170, endMs: 1990, durationMs: 820 },
      inGameFadeIn: { startMs: 1170, endMs: 1990, durationMs: 820 },
      completionAtMs: 1990,
      totalDurationMs: 1990,
    });
    expect(entry.timeline.staticFadeOut.durationMs).toBeGreaterThanOrEqual(700);
    expect(entry.timeline.staticFadeOut.durationMs).toBeLessThanOrEqual(900);
    expect(entry.timeline.inGameFadeIn).toEqual(entry.timeline.staticFadeOut);
    expect(entry.timeline.completionAtMs).toBe(entry.timeline.staticFadeOut.endMs);
  });

  it('returns from full-screen monitor static with a four-second zoom-out before fading in title UI', () => {
    const entry = createMonitorEntryPresentation(1280, 720);
    const titleReturn = createMonitorTitleReturnPresentation(1280, 720);

    expect(MONITOR_TITLE_RETURN_TIMING).toEqual({
      zoomOutDurationMs: 4_000,
      interfaceFadeInDurationMs: 1_500,
    });
    expect(titleReturn.from).toEqual(entry.to);
    expect(titleReturn.to).toEqual(entry.from);
    expect(titleReturn.timeline).toEqual({
      zoomOut: { startMs: 0, endMs: 4_000, durationMs: 4_000 },
      interfaceFadeIn: { startMs: 4_000, endMs: 5_500, durationMs: 1_500 },
      completionAtMs: 5_500,
      totalDurationMs: 5_500,
    });
  });
});
