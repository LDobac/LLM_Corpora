/** Immutable, centrally defined costs that content chapters extend. */
export interface ContentCostDefinition {
  readonly contentId: string;
  readonly amount: number;
}

export interface CostCatalog {
  readonly amountsByContentId: Readonly<Record<string, number>>;
}

export function createCostCatalog(
  definitions: readonly ContentCostDefinition[],
): CostCatalog {
  const amountsByContentId: Record<string, number> = {};

  for (const definition of definitions) {
    if (!Number.isFinite(definition.amount) || definition.amount <= 0) {
      throw new Error(`Invalid cost for content '${definition.contentId}'.`);
    }
    if (definition.contentId in amountsByContentId) {
      throw new Error(`Duplicate cost for content '${definition.contentId}'.`);
    }
    amountsByContentId[definition.contentId] = definition.amount;
  }

  return Object.freeze({ amountsByContentId: Object.freeze(amountsByContentId) });
}

export function getContentCost(catalog: CostCatalog, contentId: string): number | undefined {
  return catalog.amountsByContentId[contentId];
}
