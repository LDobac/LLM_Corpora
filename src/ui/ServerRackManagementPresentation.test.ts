import { describe, expect, it } from 'vitest';
import {
  createServerRackManagementPresentation,
  formatAvailableServerRackStartUs,
  requireServerRackCrossProjection,
} from './ServerRackManagementPresentation';

const basicServer = {
  definitionId: 'basic-server',
  label: '기본 서버',
  visualKey: 'server-basic',
  requiredU: 4,
  capacityPerDay: 30,
  monthlyElectricity: 60,
  cost: 900,
} as const;

describe('server rack management presentation', () => {
  it('resolves a rack facility and placed equipment from the same display projection', () => {
    const result = requireServerRackCrossProjection(
      { itemId: 'rack-a', facilityId: 'office' },
      [{
        id: 'office',
        label: '메인 오피스',
        placedItems: [{ itemId: 'rack-a', label: '컴팩트 랙', kind: 'server-rack' }],
      }],
    );

    expect(result.facility.label).toBe('메인 오피스');
    expect(result.equipment.label).toBe('컴팩트 랙');
  });

  it('fails fast when a rack facility or its placed equipment is missing from the display projection', () => {
    expect(() => requireServerRackCrossProjection(
      { itemId: 'rack-a', facilityId: 'missing-office' },
      [],
    )).toThrow("Unknown facility 'missing-office' for server rack 'rack-a'.");

    expect(() => requireServerRackCrossProjection(
      { itemId: 'rack-a', facilityId: 'office' },
      [{ id: 'office', label: '메인 오피스', placedItems: [] }],
    )).toThrow("Unknown placed server rack 'rack-a' in facility 'office'.");
  });

  it('compresses every available start U into exact contiguous ranges without truncation', () => {
    expect(formatAvailableServerRackStartUs([1, 2, 3, 5, 7, 8, 9, 10, 12]))
      .toBe('U1–U3, U5, U7–U10, U12');
    expect(formatAvailableServerRackStartUs([])).toBe('');
  });

  it('scopes installed servers to the clicked rack while keeping owned and purchasable servers available', () => {
    const result = createServerRackManagementPresentation({
      rackItemId: 'rack-a',
      racks: [
        { itemId: 'rack-a', definitionId: 'compact-rack', facilityId: 'home', totalU: 8, usedU: 4, remainingU: 4 },
        { itemId: 'rack-b', definitionId: 'compact-rack', facilityId: 'office', totalU: 8, usedU: 0, remainingU: 8 },
      ],
      installed: [
        { serverItemId: 'installed-a', definitionId: 'basic-server', rackItemId: 'rack-a', startU: 3 },
        { serverItemId: 'installed-b', definitionId: 'basic-server', rackItemId: 'rack-b', startU: 1 },
      ],
      inventory: [{ id: 'owned-a', definitionId: 'basic-server', label: '기본 서버', kind: 'server' }],
      serverTemplates: [basicServer],
    });

    expect(result?.installedServers).toEqual([
      expect.objectContaining({
        serverItemId: 'installed-a',
        startU: 3,
        requiredU: 4,
        endU: 6,
        label: '기본 서버',
        visualKey: 'server-basic',
        availableStartUs: [1, 2, 4, 5],
      }),
    ]);
    expect(result?.ownedServers.map((server) => server.id)).toEqual(['owned-a']);
    expect(result?.purchaseOptions.map((server) => server.definitionId)).toEqual(['basic-server']);
    expect(result?.rightListEntries.map((entry) => entry.key)).toEqual([
      'section:owned',
      'owned:owned-a',
      'section:purchase',
      'purchase:basic-server',
    ]);
  });

  it('marks only other racks with a long enough contiguous empty U range as valid move destinations', () => {
    const result = createServerRackManagementPresentation({
      rackItemId: 'rack-a',
      racks: [
        { itemId: 'rack-a', definitionId: 'compact-rack', facilityId: 'home', totalU: 8, usedU: 4, remainingU: 4 },
        { itemId: 'rack-b', definitionId: 'compact-rack', facilityId: 'office', totalU: 8, usedU: 4, remainingU: 4 },
        { itemId: 'rack-c', definitionId: 'compact-rack', facilityId: 'office', totalU: 8, usedU: 0, remainingU: 8 },
      ],
      installed: [
        { serverItemId: 'installed-a', definitionId: 'basic-server', rackItemId: 'rack-a', startU: 1 },
        { serverItemId: 'installed-b', definitionId: 'basic-server', rackItemId: 'rack-b', startU: 3 },
      ],
      inventory: [],
      serverTemplates: [basicServer],
    });

    expect(result?.moveDestinationsByServerItemId['installed-a']).toEqual([
      expect.objectContaining({ itemId: 'rack-b', enabled: false, availableStartUs: [] }),
      expect.objectContaining({ itemId: 'rack-c', enabled: true, availableStartUs: [1, 2, 3, 4, 5] }),
    ]);
  });

  it('keeps both section headers when the owned-server section is empty', () => {
    const result = createServerRackManagementPresentation({
      rackItemId: 'rack-a',
      racks: [
        { itemId: 'rack-a', definitionId: 'compact-rack', facilityId: 'home', totalU: 6, usedU: 0, remainingU: 6 },
      ],
      installed: [],
      inventory: [],
      serverTemplates: [basicServer],
    });

    expect(result?.rightListEntries.map((entry) => entry.kind)).toEqual([
      'section-header',
      'section-header',
      'purchase-option',
    ]);
  });
});
