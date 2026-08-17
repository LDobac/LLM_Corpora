import { describe, expect, it } from 'vitest';
import {
  CHARACTER_VISUAL_STATES,
  FIRST_PASS_RESEARCH_SEAT_ACTOR_CONFIG,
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
  createServerModuleProjections,
  findSafeFootprintOrigin,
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

  it('projects only unassigned researchers deterministically without duplicating seated actors', () => {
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

    const first = createAmbientOfficeProjection(input);
    const second = createAmbientOfficeProjection(input);

    expect(first).toEqual(second);
    expect(first.characters.map((character) => character.id)).toEqual(['researcher-b', 'researcher-z']);
    expect(first.characters.map((character) => character.state)).toEqual(['idle', 'walk']);
    expect(new Set(first.characters.map((character) => `${character.tile.x}:${character.tile.y}`)).size).toBe(2);
    expect(first.characters.every((character) => !(
      character.tile.x < 2 && character.tile.y < 2
    ))).toBe(true);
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
        { itemId: 'seat-o000', visualKey: 'research-seat', origin: { x: 1, y: 2 }, orientation: 'o000' },
        { itemId: 'seat-o090', visualKey: 'research-seat', origin: { x: 4, y: 2 }, orientation: 'o090' },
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
      placedItems: [{ itemId: 'seat-1', visualKey: 'research-seat', origin: { x: 1, y: 1 }, orientation: 'o000' }],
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

  it('projects installed server thumbnails into deterministic rack-front slots', () => {
    const projections = createServerModuleProjections({
      placedItems: [
        { itemId: 'rack-b', visualKey: 'basic-rack', origin: { x: 2, y: 1 }, footprint: { width: 2, height: 1 } },
        { itemId: 'sofa-1', visualKey: 'sofa', origin: { x: 0, y: 0 }, footprint: { width: 2, height: 2 } },
      ],
      rackItemIds: ['rack-b'],
      installedServers: [
        { serverItemId: 'server-z', rackItemId: 'rack-b', definitionId: 'compute-server' },
        { serverItemId: 'server-a', rackItemId: 'rack-b', definitionId: 'efficient-server' },
        { serverItemId: 'orphan', rackItemId: 'rack-missing', definitionId: 'basic-server' },
      ],
    });

    expect(projections).toEqual([
      expect.objectContaining({ serverItemId: 'server-a', rackItemId: 'rack-b', visualKey: 'efficient-server', slotIndex: 0 }),
      expect.objectContaining({ serverItemId: 'server-z', rackItemId: 'rack-b', visualKey: 'compute-server', slotIndex: 1 }),
    ]);
    expect(projections[0]!.offsetY).toBeLessThan(projections[1]!.offsetY);
  });

  it('keeps the maximum thirty small servers inside a three-column rack-front grid', () => {
    const projections = createServerModuleProjections({
      placedItems: [{ itemId: 'rack-hd', visualKey: 'high-density-rack', origin: { x: 2, y: 1 }, footprint: { width: 2, height: 2 } }],
      rackItemIds: ['rack-hd'],
      installedServers: Array.from({ length: 30 }, (_, index) => ({
        serverItemId: `server-${String(index).padStart(2, '0')}`,
        rackItemId: 'rack-hd',
        definitionId: 'efficient-server',
      })),
    });

    expect(projections).toHaveLength(30);
    expect(new Set(projections.map((projection) => projection.offsetX)).size).toBe(3);
    expect(new Set(projections.map((projection) => projection.offsetY)).size).toBe(10);
  });
});
