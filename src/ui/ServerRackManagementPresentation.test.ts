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

const rackScaleServer = {
  definitionId: 'rack-scale-server',
  label: '랙스케일 AI 시스템',
  visualKey: 'server-rack-scale',
  requiredU: 24,
  capacityPerDay: 720,
  monthlyElectricity: 1_800,
  cost: 20_000,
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

  it('shows the current rack electricity discount in installed, owned, and purchase server costs', () => {
    const result = createServerRackManagementPresentation({
      rackItemId: 'rack-efficient',
      racks: [{
        itemId: 'rack-efficient',
        definitionId: 'high-density-rack',
        facilityId: 'office',
        totalU: 60,
        usedU: 4,
        remainingU: 56,
        monthlyElectricityDiscountPercent: 20,
      }],
      installed: [{
        serverItemId: 'installed-a',
        definitionId: 'basic-server',
        rackItemId: 'rack-efficient',
        startU: 1,
      }],
      inventory: [{ id: 'owned-a', definitionId: 'basic-server', label: '기본 서버', kind: 'server' }],
      serverTemplates: [basicServer],
    });

    expect(result?.installedServers[0]?.monthlyElectricity).toBe(48);
    expect(result?.ownedServers[0]?.monthlyElectricity).toBe(48);
    expect(result?.purchaseOptions[0]?.monthlyElectricity).toBe(48);
    expect(result?.rightListEntries.find((entry) => entry.key === 'purchase:basic-server'))
      .toEqual(expect.objectContaining({
        server: expect.objectContaining({ monthlyElectricity: 48 }),
      }));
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

  it('keeps current-rack installation and same-rack move starts inside a single physical bay', () => {
    const emptyRack = createServerRackManagementPresentation({
      rackItemId: 'rack-a',
      racks: [{
        itemId: 'rack-a',
        definitionId: 'high-density-rack',
        facilityId: 'office',
        totalU: 60,
        installationBayCapacityU: 30,
        usedU: 0,
        remainingU: 60,
      }],
      installed: [],
      inventory: [{
        id: 'owned-rack-scale',
        definitionId: rackScaleServer.definitionId,
        label: rackScaleServer.label,
        kind: 'server',
      }],
      serverTemplates: [rackScaleServer],
    });
    const validStarts = [1, 2, 3, 4, 5, 6, 7, 31, 32, 33, 34, 35, 36, 37];

    expect(emptyRack?.ownedServers[0]?.availableStartUs).toEqual(validStarts);
    expect(emptyRack?.rightListEntries.find((entry) => entry.key === 'purchase:rack-scale-server'))
      .toEqual(expect.objectContaining({
        server: expect.objectContaining({ availableStartUs: validStarts }),
      }));

    const occupiedRack = createServerRackManagementPresentation({
      rackItemId: 'rack-a',
      racks: [{
        itemId: 'rack-a',
        definitionId: 'high-density-rack',
        facilityId: 'office',
        totalU: 60,
        installationBayCapacityU: 30,
        usedU: 24,
        remainingU: 36,
      }],
      installed: [{
        serverItemId: 'installed-rack-scale',
        definitionId: rackScaleServer.definitionId,
        rackItemId: 'rack-a',
        startU: 1,
      }],
      inventory: [],
      serverTemplates: [rackScaleServer],
    });

    expect(occupiedRack?.installedServers[0]?.availableStartUs).toEqual(validStarts.slice(1));
  });

  it('uses each destination rack bay boundary and its maximum contiguous capacity', () => {
    const oversizedForBay = {
      ...rackScaleServer,
      definitionId: 'server-31u',
      requiredU: 31,
    } as const;
    const result = createServerRackManagementPresentation({
      rackItemId: 'rack-a',
      racks: [
        {
          itemId: 'rack-a',
          definitionId: 'high-density-rack',
          facilityId: 'home',
          totalU: 60,
          installationBayCapacityU: 30,
          usedU: 24,
          remainingU: 36,
        },
        {
          itemId: 'rack-b',
          definitionId: 'high-density-rack',
          facilityId: 'office',
          totalU: 60,
          installationBayCapacityU: 30,
          usedU: 0,
          remainingU: 60,
        },
      ],
      installed: [{
        serverItemId: 'installed-rack-scale',
        definitionId: rackScaleServer.definitionId,
        rackItemId: 'rack-a',
        startU: 1,
      }],
      inventory: [{
        id: 'owned-oversized',
        definitionId: oversizedForBay.definitionId,
        label: oversizedForBay.label,
        kind: 'server',
      }],
      serverTemplates: [rackScaleServer, oversizedForBay],
    });

    expect(result?.moveDestinationsByServerItemId['installed-rack-scale']).toEqual([
      expect.objectContaining({
        itemId: 'rack-b',
        enabled: true,
        availableStartUs: [1, 2, 3, 4, 5, 6, 7, 31, 32, 33, 34, 35, 36, 37],
      }),
    ]);
    expect(result?.ownedServers.find((server) => server.id === 'owned-oversized'))
      .toEqual(expect.objectContaining({
        canInstall: false,
        installationStatus: 'rack-too-small',
      }));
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

  it('projects whether owned and purchasable servers fit the current rack', () => {
    const result = createServerRackManagementPresentation({
      rackItemId: 'rack-a',
      racks: [
        { itemId: 'rack-a', definitionId: 'compact-rack', facilityId: 'home', totalU: 6, usedU: 2, remainingU: 4 },
      ],
      installed: [
        { serverItemId: 'installed-a', definitionId: 'small-server', rackItemId: 'rack-a', startU: 3 },
      ],
      inventory: [{ id: 'owned-a', definitionId: 'basic-server', label: '기본 서버', kind: 'server' }],
      serverTemplates: [
        basicServer,
        {
          definitionId: 'small-server',
          label: '소형 서버',
          visualKey: 'server-small',
          requiredU: 2,
          capacityPerDay: 10,
          monthlyElectricity: 20,
          cost: 500,
        },
        {
          definitionId: 'oversized-server',
          label: '대형 서버',
          visualKey: 'server-oversized',
          requiredU: 8,
          capacityPerDay: 100,
          monthlyElectricity: 200,
          cost: 3_000,
        },
      ],
    });

    expect(result?.ownedServers).toEqual([
      expect.objectContaining({
        id: 'owned-a',
        availableStartUs: [],
        canInstall: false,
        installationStatus: 'no-contiguous-space',
      }),
    ]);
    expect(result?.rightListEntries.find((entry) => entry.key === 'purchase:small-server'))
      .toEqual(expect.objectContaining({
        kind: 'purchase-option',
        server: expect.objectContaining({
          availableStartUs: [1, 5],
          canInstall: true,
          installationStatus: 'installable',
        }),
      }));
    expect(result?.rightListEntries.find((entry) => entry.key === 'purchase:basic-server'))
      .toEqual(expect.objectContaining({
        kind: 'purchase-option',
        server: expect.objectContaining({
          availableStartUs: [],
          canInstall: false,
          installationStatus: 'no-contiguous-space',
        }),
      }));
    expect(result?.rightListEntries.find((entry) => entry.key === 'purchase:oversized-server'))
      .toEqual(expect.objectContaining({
        kind: 'purchase-option',
        server: expect.objectContaining({
          availableStartUs: [],
          canInstall: false,
          installationStatus: 'rack-too-small',
        }),
      }));
  });
});
