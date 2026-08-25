import {
  getEffectiveServerMonthlyElectricity,
  getServerRackInstallationBayCapacityU,
} from '../game/domain/ServerOperations';
import { getAvailableServerRackStartUs } from './ServerRackManagementLayout';

export interface RackDisplay {
  readonly itemId: string;
  readonly definitionId: string;
  readonly facilityId: string;
  readonly totalU: number;
  readonly installationBayCapacityU?: number;
  readonly usedU: number;
  readonly remainingU: number;
  readonly monthlyElectricityDiscountPercent?: number;
}

export interface InstalledServerDisplay {
  readonly serverItemId: string;
  readonly definitionId: string;
  readonly rackItemId: string;
  readonly startU: number;
}

export interface OwnedServerDisplay {
  readonly id: string;
  readonly definitionId: string;
  readonly label: string;
  readonly kind: string;
}

export interface ServerTemplateDisplay {
  readonly definitionId: string;
  readonly label: string;
  readonly visualKey: string;
  readonly requiredU: number;
  readonly capacityPerDay: number;
  readonly monthlyElectricity: number;
  readonly cost: number;
}

export type ServerRackInstallationStatus =
  | 'installable'
  | 'rack-too-small'
  | 'no-contiguous-space';

export interface ServerRackInstallationCompatibility {
  readonly availableStartUs: readonly number[];
  readonly canInstall: boolean;
  readonly installationStatus: ServerRackInstallationStatus;
}

export interface ServerRackManagementInput {
  readonly rackItemId: string;
  readonly racks: readonly RackDisplay[];
  readonly installed: readonly InstalledServerDisplay[];
  readonly inventory: readonly OwnedServerDisplay[];
  readonly serverTemplates: readonly ServerTemplateDisplay[];
}

export interface ServerRackProjectionReference {
  readonly itemId: string;
  readonly facilityId: string;
}

export interface ServerRackFacilityProjection {
  readonly id: string;
  readonly label: string;
  readonly placedItems: readonly {
    readonly itemId: string;
    readonly label: string;
    readonly kind: string;
  }[];
}

export type ServerRackManagementRightListEntry = {
  readonly key: 'section:owned' | 'section:purchase';
  readonly kind: 'section-header';
  readonly section: 'owned' | 'purchase';
} | {
  readonly key: `owned:${string}`;
  readonly kind: 'owned-server';
  readonly server: OwnedServerDisplay & ServerTemplateDisplay & ServerRackInstallationCompatibility;
} | {
  readonly key: `purchase:${string}`;
  readonly kind: 'purchase-option';
  readonly server: ServerTemplateDisplay & ServerRackInstallationCompatibility;
};

export function requireServerRackCrossProjection<TFacility extends ServerRackFacilityProjection>(
  rack: ServerRackProjectionReference,
  facilities: readonly TFacility[],
): {
  readonly facility: TFacility;
  readonly equipment: TFacility['placedItems'][number];
} {
  const facility = facilities.find((candidate) => candidate.id === rack.facilityId);
  if (facility === undefined) {
    throw new Error(`Unknown facility '${rack.facilityId}' for server rack '${rack.itemId}'.`);
  }
  const equipment = facility.placedItems.find((candidate) => candidate.itemId === rack.itemId);
  if (equipment === undefined || equipment.kind !== 'server-rack') {
    throw new Error(`Unknown placed server rack '${rack.itemId}' in facility '${facility.id}'.`);
  }
  return { facility, equipment };
}

export function formatAvailableServerRackStartUs(startUs: readonly number[]): string {
  if (startUs.length === 0) return '';

  const ranges: Array<{ startU: number; endU: number }> = [];
  let rangeStartU = startUs[0]!;
  let rangeEndU = rangeStartU;
  assertValidStartU(rangeStartU, undefined);
  for (let index = 1; index < startUs.length; index += 1) {
    const startU = startUs[index]!;
    assertValidStartU(startU, rangeEndU);
    if (startU === rangeEndU + 1) {
      rangeEndU = startU;
      continue;
    }
    ranges.push({ startU: rangeStartU, endU: rangeEndU });
    rangeStartU = startU;
    rangeEndU = startU;
  }
  ranges.push({ startU: rangeStartU, endU: rangeEndU });

  return ranges
    .map(({ startU, endU }) => startU === endU ? `U${startU}` : `U${startU}–U${endU}`)
    .join(', ');
}

export function createServerRackManagementPresentation(input: ServerRackManagementInput) {
  const rack = input.racks.find((candidate) => candidate.itemId === input.rackItemId);
  if (rack === undefined) return null;
  const templateById = new Map(input.serverTemplates.map((template) => [template.definitionId, template]));
  const projectTemplateForCurrentRack = (template: ServerTemplateDisplay): ServerTemplateDisplay => ({
    ...template,
    monthlyElectricity: getEffectiveServerMonthlyElectricity(
      template.monthlyElectricity,
      rack.monthlyElectricityDiscountPercent,
    ),
  });
  const installedRangesByRackItemId = new Map<string, Array<InstalledServerDisplay & { readonly requiredU: number }>>();
  for (const server of input.installed) {
    const template = getServerTemplate(templateById, server.definitionId);
    const rackInstalled = installedRangesByRackItemId.get(server.rackItemId) ?? [];
    rackInstalled.push({ ...server, requiredU: template.requiredU });
    installedRangesByRackItemId.set(server.rackItemId, rackInstalled);
  }
  const installedServers = input.installed
    .filter((server) => server.rackItemId === rack.itemId)
    .map((server) => {
      const template = projectTemplateForCurrentRack(getServerTemplate(templateById, server.definitionId));
      return {
        ...server,
        ...template,
        startU: server.startU,
        endU: server.startU + template.requiredU - 1,
        availableStartUs: getAvailableServerRackStartUs(
          rack.totalU,
          template.requiredU,
          installedRangesByRackItemId.get(rack.itemId) ?? [],
          server.serverItemId,
          rack.installationBayCapacityU,
        ).filter((startU) => startU !== server.startU),
      };
    });
  const moveDestinationsByServerItemId = Object.fromEntries(installedServers.map((server) => {
    return [server.serverItemId, input.racks
      .filter((candidate) => candidate.itemId !== rack.itemId)
      .map((candidate) => {
        const availableStartUs = getAvailableServerRackStartUs(
          candidate.totalU,
          server.requiredU,
          installedRangesByRackItemId.get(candidate.itemId) ?? [],
          undefined,
          candidate.installationBayCapacityU,
        );
        return { ...candidate, enabled: availableStartUs.length > 0, availableStartUs };
      })];
  }));
  const currentRackInstalled = installedRangesByRackItemId.get(rack.itemId) ?? [];
  const createInstallationCompatibility = (
    template: ServerTemplateDisplay,
  ): ServerRackInstallationCompatibility => {
    const availableStartUs = getAvailableServerRackStartUs(
      rack.totalU,
      template.requiredU,
      currentRackInstalled,
      undefined,
      rack.installationBayCapacityU,
    );
    const canInstall = availableStartUs.length > 0;
    return {
      availableStartUs,
      canInstall,
      installationStatus: canInstall
        ? 'installable'
        : template.requiredU > getServerRackInstallationBayCapacityU(rack)
          ? 'rack-too-small'
          : 'no-contiguous-space',
    };
  };
  const ownedServers = input.inventory
    .filter((server) => server.kind === 'server')
    .map((server) => {
      const template = projectTemplateForCurrentRack(getServerTemplate(templateById, server.definitionId));
      return {
        ...template,
        ...server,
        ...createInstallationCompatibility(template),
      };
    });
  const purchaseOptions = input.serverTemplates.map(projectTemplateForCurrentRack);
  const purchaseOptionServers = purchaseOptions.map((server) => {
    return {
      ...server,
      ...createInstallationCompatibility(server),
    };
  });
  const rightListEntries: ServerRackManagementRightListEntry[] = [
    { key: 'section:owned', kind: 'section-header', section: 'owned' },
    ...ownedServers.map((server) => ({
      key: `owned:${server.id}` as const,
      kind: 'owned-server' as const,
      server,
    })),
    { key: 'section:purchase', kind: 'section-header', section: 'purchase' },
    ...purchaseOptionServers.map((server) => ({
      key: `purchase:${server.definitionId}` as const,
      kind: 'purchase-option' as const,
      server,
    })),
  ];
  return {
    rack,
    installedServers,
    ownedServers,
    purchaseOptions,
    rightListEntries,
    moveDestinationsByServerItemId,
  } as const;
}

function getServerTemplate(
  templateById: ReadonlyMap<string, ServerTemplateDisplay>,
  definitionId: string,
): ServerTemplateDisplay {
  const template = templateById.get(definitionId);
  if (template === undefined) throw new Error(`Unknown server definition '${definitionId}'.`);
  return template;
}

function assertValidStartU(startU: number, previousStartU: number | undefined): void {
  if (!Number.isInteger(startU) || startU < 1) {
    throw new Error(`Invalid server rack start U '${startU}'.`);
  }
  if (previousStartU !== undefined && startU <= previousStartU) {
    throw new Error('Server rack start U positions must be strictly increasing.');
  }
}
