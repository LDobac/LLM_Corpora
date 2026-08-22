import { describe, expect, it } from 'vitest';
import { createServerRackManagementPresentation } from './ServerRackManagementPresentation';

describe('server rack management presentation', () => {
  it('scopes installed servers to the clicked rack while keeping owned and purchasable servers available', () => {
    const result = createServerRackManagementPresentation({
      rackItemId: 'rack-a',
      racks: [
        { itemId: 'rack-a', definitionId: 'compact-rack', facilityId: 'home', totalU: 8, usedU: 4, remainingU: 4 },
        { itemId: 'rack-b', definitionId: 'compact-rack', facilityId: 'office', totalU: 8, usedU: 0, remainingU: 8 },
      ],
      installed: [
        { serverItemId: 'installed-a', definitionId: 'basic-server', rackItemId: 'rack-a' },
        { serverItemId: 'installed-b', definitionId: 'basic-server', rackItemId: 'rack-b' },
      ],
      inventory: [{ id: 'owned-a', definitionId: 'basic-server', label: '기본 서버', kind: 'server' }],
      serverTemplates: [{ definitionId: 'basic-server', label: '기본 서버', requiredU: 4, capacityPerDay: 30, monthlyElectricity: 60, cost: 900 }],
    });

    expect(result?.installedServers.map((server) => server.serverItemId)).toEqual(['installed-a']);
    expect(result?.ownedServers.map((server) => server.id)).toEqual(['owned-a']);
    expect(result?.purchaseOptions.map((server) => server.definitionId)).toEqual(['basic-server']);
  });

  it('marks only other placed racks with enough U as valid move destinations', () => {
    const result = createServerRackManagementPresentation({
      rackItemId: 'rack-a',
      racks: [
        { itemId: 'rack-a', definitionId: 'compact-rack', facilityId: 'home', totalU: 8, usedU: 4, remainingU: 4 },
        { itemId: 'rack-b', definitionId: 'compact-rack', facilityId: 'office', totalU: 8, usedU: 8, remainingU: 0 },
        { itemId: 'rack-c', definitionId: 'compact-rack', facilityId: 'office', totalU: 8, usedU: 0, remainingU: 8 },
      ],
      installed: [{ serverItemId: 'installed-a', definitionId: 'basic-server', rackItemId: 'rack-a' }],
      inventory: [],
      serverTemplates: [{ definitionId: 'basic-server', label: '기본 서버', requiredU: 4, capacityPerDay: 30, monthlyElectricity: 60, cost: 900 }],
    });

    expect(result?.moveDestinationsByServerItemId['installed-a']).toEqual([
      expect.objectContaining({ itemId: 'rack-b', enabled: false }),
      expect.objectContaining({ itemId: 'rack-c', enabled: true }),
    ]);
  });
});
