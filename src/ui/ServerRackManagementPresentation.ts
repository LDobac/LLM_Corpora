interface RackDisplay {
  readonly itemId: string;
  readonly definitionId: string;
  readonly facilityId: string;
  readonly totalU: number;
  readonly usedU: number;
  readonly remainingU: number;
}

interface InstalledServerDisplay {
  readonly serverItemId: string;
  readonly definitionId: string;
  readonly rackItemId: string;
}

interface OwnedServerDisplay {
  readonly id: string;
  readonly definitionId: string;
  readonly label: string;
  readonly kind: string;
}

interface ServerTemplateDisplay {
  readonly definitionId: string;
  readonly label: string;
  readonly requiredU: number;
  readonly capacityPerDay: number;
  readonly monthlyElectricity: number;
  readonly cost: number;
}

export interface ServerRackManagementInput {
  readonly rackItemId: string;
  readonly racks: readonly RackDisplay[];
  readonly installed: readonly InstalledServerDisplay[];
  readonly inventory: readonly OwnedServerDisplay[];
  readonly serverTemplates: readonly ServerTemplateDisplay[];
}

export function createServerRackManagementPresentation(input: ServerRackManagementInput) {
  const rack = input.racks.find((candidate) => candidate.itemId === input.rackItemId);
  if (rack === undefined) return null;
  const templateById = Object.fromEntries(input.serverTemplates.map((template) => [template.definitionId, template]));
  const installedServers = input.installed.filter((server) => server.rackItemId === rack.itemId);
  const moveDestinationsByServerItemId = Object.fromEntries(installedServers.map((server) => {
    const requiredU = templateById[server.definitionId]?.requiredU ?? Number.POSITIVE_INFINITY;
    return [server.serverItemId, input.racks
      .filter((candidate) => candidate.itemId !== rack.itemId)
      .map((candidate) => ({ ...candidate, enabled: candidate.remainingU >= requiredU }))];
  }));
  return {
    rack,
    installedServers,
    ownedServers: input.inventory.filter((server) => server.kind === 'server'),
    purchaseOptions: input.serverTemplates,
    moveDestinationsByServerItemId,
  } as const;
}
