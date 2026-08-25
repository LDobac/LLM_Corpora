import { describe, expect, it } from 'vitest';
import {
  CHARACTER_VISUAL_STATES,
  FIRST_PASS_RESEARCH_SEAT_ACTOR_CONFIG,
  SERVER_FACEPLATE_APPEARANCES,
  SERVER_FACEPLATE_VISUAL_KEYS,
  SERVER_RACK_FRONT_PROJECTION_CONFIG,
  createAmbientOfficeProjection,
  createApprovedResearchSeatComposition,
  createAssignedResearchSeatActorProjections,
  createCharacterHitArea,
  createCharacterAnimationKey,
  createFounderWorkstationActorPresentation,
  createFounderWorkstationComposition,
  createProductionPlaceableProjection,
  createFounderWorkstationActorProjection,
  createResearchSeatActorPresentation,
  createServerFaceplatePresentation,
  createServerModuleProjections,
  createServerRackFrontBandPresentation,
  findSafeFootprintOrigin,
  resolveServerFaceplateAppearance,
} from './OfficeVisualProjection';

const rectangularTiles = (width: number, height: number) => Array.from(
  { length: width * height },
  (_, index) => ({ x: index % width, y: Math.floor(index / width) }),
);

describe('office visual projection', () => {
  it('finds the first candidate whose complete footprint is inside the facility and unoccupied', () => {
    expect(findSafeFootprintOrigin({
      floorTiles: rectangularTiles(4, 3),
      occupiedItems: [{ origin: { x: 0, y: 0 }, footprint: { width: 2, height: 2 } }],
      footprint: { width: 2, height: 2 },
      candidates: [{ x: 0, y: 0 }, { x: 3, y: 0 }, { x: 2, y: 1 }],
    })).toEqual({ x: 2, y: 1 });
  });

  it('binds the founder to the fixed workstation instead of creating projection-only PC decor', () => {
    const placedItems = [{
      itemId: 'home-personal-pc-desk',
      visualKey: 'personal-pc-desk',
      fixtureRole: 'founder-workstation' as const,
      origin: { x: 0, y: 0 },
      orientation: 'o090' as const,
      footprint: { width: 2, height: 2 },
    }];

    expect(createFounderWorkstationActorProjection({ placedItems })).toEqual({
      workstationItemId: 'home-personal-pc-desk',
      actorId: 'founder',
      kind: 'founder',
      stationOrigin: { x: 0, y: 0 },
      orientation: 'o090',
      state: 'work',
    });
    expect(createAmbientOfficeProjection({
      facilityVisualKey: 'home',
      floorTiles: rectangularTiles(6, 5),
      placedItems,
      researchers: [],
    })).toEqual({ characters: [] });
  });

  it('does not project unassigned researchers as ambient actors', () => {
    const input = {
      facilityVisualKey: 'home',
      floorTiles: rectangularTiles(6, 5),
      placedItems: [{ itemId: 'seat-1', visualKey: 'research-seat', origin: { x: 0, y: 0 }, footprint: { width: 2, height: 2 } }],
      researchers: [
        { id: 'researcher-z', assignment: null },
        { id: 'researcher-a', assignment: { seatItemId: 'seat-1' } },
        { id: 'researcher-b', assignment: null },
      ],
    } as const;

    expect(createAmbientOfficeProjection(input)).toEqual({ characters: [] });
  });

  it('does not render a researcher assigned to a seat in another facility', () => {
    const projection = createAmbientOfficeProjection({
      facilityVisualKey: 'starter-office',
      floorTiles: rectangularTiles(4, 4),
      placedItems: [],
      researchers: [{ id: 'researcher-remote', assignment: { seatItemId: 'remote-seat' } }],
    });

    expect(projection.characters).toEqual([]);
  });

  it('rejects more than one founder workstation projection', () => {
    expect(() => createFounderWorkstationActorProjection({
      placedItems: [
        { itemId: 'desk-a', visualKey: 'desk', fixtureRole: 'founder-workstation', origin: { x: 0, y: 0 }, orientation: 'o090', footprint: { width: 2, height: 2 } },
        { itemId: 'desk-b', visualKey: 'desk', fixtureRole: 'founder-workstation', origin: { x: 2, y: 0 }, orientation: 'o090', footprint: { width: 2, height: 2 } },
      ],
    })).toThrow(/more than one founder workstation/i);
  });

  it('keeps the founder work attachment identical across 1x and 2x', () => {
    const attachment = {
      offset1x: [2, 13] as const,
      displayOrigin1x: [64, 112] as const,
      direction: 'left' as const,
      state: 'work' as const,
    };

    expect(createFounderWorkstationActorPresentation(
      { x: 320, y: 180 }, attachment, [128, 128], 1,
    )).toEqual({
      direction: 'left', state: 'work', worldPosition: { x: 322, y: 193 },
      worldDepthAnchor: { x: 322, y: 193 }, nativeDisplayOrigin: [64, 112],
      nativeHitArea: { x: 40, y: 18, width: 48, height: 102 }, displayScale: 1,
    });
    expect(createFounderWorkstationActorPresentation(
      { x: 320, y: 180 }, attachment, [128, 128], 2,
    )).toEqual({
      direction: 'left', state: 'work', worldPosition: { x: 322, y: 193 },
      worldDepthAnchor: { x: 322, y: 193 }, nativeDisplayOrigin: [128, 224],
      nativeHitArea: { x: 80, y: 36, width: 96, height: 204 }, displayScale: 0.5,
    });
  });

  it('composes the founder between the workstation body and inner chair', () => {
    expect(createFounderWorkstationComposition(
      { component: 'static', value: 'desk' },
      { component: 'chair-in', value: 'chair' },
      'founder',
    )).toEqual([
      { kind: 'furniture', component: 'static', value: 'desk' },
      { kind: 'external-actor', component: 'founder', value: 'founder' },
      { kind: 'furniture', component: 'chair-in', value: 'chair' },
    ]);
  });

  it('projects each domain-assigned researcher exactly once at a research seat', () => {
    const actors = createAssignedResearchSeatActorProjections({
      placedItems: [
        { itemId: 'seat-o000', visualKey: 'bridge-bay-a', workforceEffect: { type: 'research-seat' }, origin: { x: 1, y: 2 }, orientation: 'o000' },
        { itemId: 'seat-o090', visualKey: 'bridge-bay-b', workforceEffect: { type: 'research-seat' }, origin: { x: 4, y: 2 }, orientation: 'o090' },
        { itemId: 'sofa-1', visualKey: 'sofa', origin: { x: 0, y: 0 }, orientation: 'o000' },
      ],
      researchers: [
        { id: 'researcher-b', assignment: { seatItemId: 'seat-o090' } },
        { id: 'researcher-a', assignment: { seatItemId: 'seat-o000' } },
        { id: 'researcher-remote', assignment: { seatItemId: 'remote-seat' } },
      ],
    });

    expect(actors).toEqual([
      {
        seatItemId: 'seat-o000', researcherId: 'researcher-a', seatOrigin: { x: 1, y: 2 },
        orientation: 'o000', direction: 'right', state: 'work',
      },
      {
        seatItemId: 'seat-o090', researcherId: 'researcher-b', seatOrigin: { x: 4, y: 2 },
        orientation: 'o090', direction: 'left', state: 'work',
      },
    ]);
    expect(new Set(actors.map((actor) => actor.researcherId)).size).toBe(actors.length);
  });

  it('keeps the named seat attachment and hit target visually identical across 1x and 2x', () => {
    expect(FIRST_PASS_RESEARCH_SEAT_ACTOR_CONFIG.byOrientation).toEqual({
      o000: { direction: 'right', offset1x: { x: -2, y: 13 } },
      o090: { direction: 'left', offset1x: { x: 2, y: 13 } },
    });
    const oneX = createResearchSeatActorPresentation(
      { x: 320, y: 180 }, 'o000', [128, 128], 1,
    );
    const twoX = createResearchSeatActorPresentation(
      { x: 320, y: 180 }, 'o000', [128, 128], 2,
    );

    expect(oneX).toEqual({
      direction: 'right', state: 'work', worldPosition: { x: 318, y: 193 },
      worldDepthAnchor: { x: 318, y: 193 }, nativeDisplayOrigin: [64, 112],
      nativeHitArea: { x: 40, y: 18, width: 48, height: 102 }, displayScale: 1,
    });
    expect(twoX).toEqual({
      direction: 'right', state: 'work', worldPosition: { x: 318, y: 193 },
      worldDepthAnchor: { x: 318, y: 193 }, nativeDisplayOrigin: [128, 224],
      nativeHitArea: { x: 80, y: 36, width: 96, height: 204 }, displayScale: 0.5,
    });
  });

  it('rejects duplicate domain assignments instead of rendering two actors at one seat', () => {
    expect(() => createAssignedResearchSeatActorProjections({
      placedItems: [{ itemId: 'seat-1', visualKey: 'bridge-bay', workforceEffect: { type: 'research-seat' }, origin: { x: 1, y: 1 }, orientation: 'o000' }],
      researchers: [
        { id: 'researcher-a', assignment: { seatItemId: 'seat-1' } },
        { id: 'researcher-b', assignment: { seatItemId: 'seat-1' } },
      ],
    })).toThrow(/more than one researcher/i);
  });

  it('keeps visual-production Staff C external to Bridge state approval and rejects six-state layers', () => {
    const staticLayer = { component: 'static' as const, value: 'static-image' };
    const chairLayer = { component: 'chair-in' as const, value: 'chair-image' };

    expect(createApprovedResearchSeatComposition([staticLayer, chairLayer], null)).toEqual([
      { kind: 'furniture', component: 'static', value: 'static-image' },
      { kind: 'furniture', component: 'chair-in', value: 'chair-image' },
    ]);
    expect(createApprovedResearchSeatComposition([staticLayer, chairLayer], 'staff-c')).toEqual([
      { kind: 'furniture', component: 'static', value: 'static-image' },
      { kind: 'external-actor', component: 'staff-c', value: 'staff-c' },
      { kind: 'furniture', component: 'chair-in', value: 'chair-image' },
    ]);
    expect(() => createApprovedResearchSeatComposition(
      [{ component: 'work-static-visible', value: 'unsupported' }, chairLayer] as never,
      'staff-c',
    )).toThrow(/approved empty layers/i);
  });

  it('creates stable global animation keys for every supported direction and state', () => {
    expect(CHARACTER_VISUAL_STATES).toEqual(['idle', 'walk', 'sit-idle', 'work']);
    expect(createCharacterAnimationKey('visual-character-1x', 'right', 'work'))
      .toBe('office-character::visual-character-1x::right::work');
  });

  it('scales a compact character body hit area without including the full transparent frame', () => {
    expect(createCharacterHitArea([128, 128], 1)).toEqual({ x: 40, y: 18, width: 48, height: 102 });
    expect(createCharacterHitArea([128, 128], 2)).toEqual({ x: 80, y: 36, width: 96, height: 204 });
  });

  it('keeps a production placeable origin, hit polygon, and depth anchor identical across 1x and 2x', () => {
    const asset = {
      origin1x: [128, 128] as const,
      hitPolygon1x: [[88, 150], [128, 45], [168, 150]] as const,
      depthAnchor1x: [128, 144] as const,
    };

    expect(createProductionPlaceableProjection({ x: 525, y: 150 }, asset, 1)).toEqual({
      nativeDisplayOrigin: [128, 128],
      nativeHitPolygon: [[88, 150], [128, 45], [168, 150]],
      displayScale: 1,
      worldDepthAnchor: { x: 525, y: 166 },
    });
    expect(createProductionPlaceableProjection({ x: 525, y: 150 }, asset, 2)).toEqual({
      nativeDisplayOrigin: [256, 256],
      nativeHitPolygon: [[176, 300], [256, 90], [336, 300]],
      displayScale: 0.5,
      worldDepthAnchor: { x: 525, y: 166 },
    });
  });

  it('projects installed servers at the midpoint of their actual 1-based U ranges', () => {
    const projections = createServerModuleProjections({
      placedItems: [
        { itemId: 'rack-b', visualKey: 'basic-rack', origin: { x: 2, y: 1 }, footprint: { width: 2, height: 1 } },
        { itemId: 'sofa-1', visualKey: 'sofa', origin: { x: 0, y: 0 }, footprint: { width: 2, height: 2 } },
      ],
      racks: [{ itemId: 'rack-b', totalU: 12 }],
      serverTemplates: [
        { definitionId: 'efficient-server', visualKey: 'efficient-server-art', requiredU: 2 },
        { definitionId: 'compute-server', visualKey: 'compute-server-art', requiredU: 4 },
      ],
      installedServers: [
        { serverItemId: 'server-a-top', rackItemId: 'rack-b', definitionId: 'compute-server', startU: 9 },
        { serverItemId: 'server-z-bottom', rackItemId: 'rack-b', definitionId: 'efficient-server', startU: 1 },
        { serverItemId: 'orphan', rackItemId: 'rack-missing', definitionId: 'efficient-server', startU: 1 },
      ],
    });

    expect(projections).toEqual([
      expect.objectContaining({
        serverItemId: 'server-z-bottom', rackItemId: 'rack-b', visualKey: 'efficient-server-art',
        startU: 1, requiredU: 2, totalU: 12, offsetY: 6,
      }),
      expect.objectContaining({
        serverItemId: 'server-a-top', rackItemId: 'rack-b', visualKey: 'compute-server-art',
        startU: 9, requiredU: 4, totalU: 12, offsetY: -48,
      }),
    ]);
    expect(projections[1]!.offsetY).toBeLessThan(projections[0]!.offsetY);
  });

  it('normalizes the same occupied U range against each rack totalU instead of a fixed row count', () => {
    const project = (totalU: number) => createServerModuleProjections({
      placedItems: [{ itemId: 'rack', visualKey: 'rack', origin: { x: 2, y: 1 }, footprint: { width: 2, height: 2 } }],
      racks: [{ itemId: 'rack', totalU }],
      serverTemplates: [{ definitionId: 'efficient-server', visualKey: 'efficient-server-art', requiredU: 2 }],
      installedServers: [{ serverItemId: 'server', rackItemId: 'rack', definitionId: 'efficient-server', startU: 1 }],
    })[0]!;

    expect(project(6).offsetY).toBe(0);
    expect(project(12).offsetY).toBe(6);
  });

  it('mirrors installed-server projections with an o090 rack front', () => {
    const [projection] = createServerModuleProjections({
      placedItems: [{
        itemId: 'rack',
        visualKey: 'basic-rack',
        origin: { x: 2, y: 1 },
        footprint: { width: 1, height: 2 },
        orientation: 'o090',
      }],
      racks: [{ itemId: 'rack', totalU: 12 }],
      serverTemplates: [{ definitionId: 'efficient-server', visualKey: 'efficient-server-art', requiredU: 2 }],
      installedServers: [{ serverItemId: 'server', rackItemId: 'rack', definitionId: 'efficient-server', startU: 1 }],
    });

    expect(projection).toMatchObject({
      rackOrientation: 'o090',
      offsetX: -4,
    });
  });

  it('keeps dense-rack faceplates proportional to a single 60U mount axis without overlaps', () => {
    const project = (startU: number, requiredU: number) => createServerFaceplatePresentation({
      visualKey: 'compute-server-v3',
      startU,
      requiredU,
      totalU: 60,
    });
    const twoU = project(1, 2);
    const fourU = project(3, 4);
    const twentyFourU = project(7, 24);
    const topTwentyFourU = project(37, 24);

    expect(twoU.mountBand.height).toBeCloseTo(2.4);
    expect(fourU.mountBand.height).toBeCloseTo(4.8);
    expect(twentyFourU.mountBand.height).toBeCloseTo(28.8);
    expect(twoU.faceplate.height).toBeCloseTo(
      2.4 - SERVER_RACK_FRONT_PROJECTION_CONFIG.faceplateVerticalGap1x,
    );
    expect(fourU.faceplate.height).toBeCloseTo(
      4.8 - SERVER_RACK_FRONT_PROJECTION_CONFIG.faceplateVerticalGap1x,
    );
    expect(twentyFourU.faceplate.height).toBeCloseTo(
      28.8 - SERVER_RACK_FRONT_PROJECTION_CONFIG.faceplateVerticalGap1x,
    );

    expect(twoU.mountBand.bottomY).toBe(SERVER_RACK_FRONT_PROJECTION_CONFIG.bottomEdgeOffsetY1x);
    expect(topTwentyFourU.mountBand.topY).toBe(SERVER_RACK_FRONT_PROJECTION_CONFIG.topEdgeOffsetY1x);
    expect(twoU.faceplate.topY).toBeGreaterThan(fourU.faceplate.bottomY);
    expect(fourU.faceplate.topY).toBeGreaterThan(twentyFourU.faceplate.bottomY);
  });

  it('keeps the neutral rack-front backplate, rails, and modules in fixed logical 1x coordinates', () => {
    const band = createServerRackFrontBandPresentation();
    const module = createServerFaceplatePresentation({
      visualKey: 'efficient-server',
      startU: 1,
      requiredU: 2,
      totalU: 60,
    });

    expect(band).toEqual({
      backplate: { x: -13, y: -60, width: 34, height: 72 },
      leftRail: { x: -13, y: -60, width: 2, height: 72 },
      rightRail: { x: 19, y: -60, width: 2, height: 72 },
    });
    expect(module).toEqual(expect.objectContaining({
      centerY: 10.8,
      mountBand: { x: -10, topY: 9.6, bottomY: 12, width: 28, height: 2.4 },
      faceplate: { x: -10, topY: 9.8, bottomY: 11.8, width: 28, height: 2 },
    }));
  });

  it('resolves a centralized warning-free appearance for every current server visualKey', () => {
    const expectedPlateAndAccent = {
      'efficient-server': [0x496f7c, 0x78c6b3],
      'basic-server': [0x596b78, 0x9aa9b4],
      'compute-server': [0x3f6385, 0x70b5e8],
      'efficient-server-v2': [0x3f747a, 0x62c8b2],
      'efficient-server-v3': [0x306c70, 0x50d5b5],
      'balanced-server-v2': [0x625f82, 0xa7a0e6],
      'balanced-server-v3': [0x514f7c, 0x918ce8],
      'compute-server-v2': [0x365b86, 0x59a6dd],
      'compute-server-v3': [0x2f537f, 0x4b9fe0],
    } as const;

    expect(SERVER_FACEPLATE_VISUAL_KEYS).toEqual(Object.keys(expectedPlateAndAccent));
    expect(Object.keys(SERVER_FACEPLATE_APPEARANCES)).toEqual(SERVER_FACEPLATE_VISUAL_KEYS);
    for (const visualKey of SERVER_FACEPLATE_VISUAL_KEYS) {
      const appearance = resolveServerFaceplateAppearance(visualKey);
      expect([appearance.plateColor, appearance.accentColor]).toEqual(expectedPlateAndAccent[visualKey]);
      expect(appearance).toBe(SERVER_FACEPLATE_APPEARANCES[visualKey]);
    }
    expect(() => resolveServerFaceplateAppearance('unknown-server')).toThrow(/appearance.*unknown-server/i);
  });
});
