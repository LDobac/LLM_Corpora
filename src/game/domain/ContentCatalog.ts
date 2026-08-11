/** Content data is immutable configuration, not mutable game state. */
export interface ContentDefinition {
  readonly id: string;
  readonly category: string;
}

export interface ContentCatalog {
  readonly definitionsById: Readonly<Record<string, ContentDefinition>>;
}

export function createContentCatalog(
  definitions: readonly ContentDefinition[],
): ContentCatalog {
  return Object.freeze({
    definitionsById: Object.freeze(
      Object.fromEntries(
        definitions.map((definition) => [
          definition.id,
          Object.freeze({ ...definition }),
        ]),
      ),
    ),
  });
}

export function getContentDefinition(
  catalog: ContentCatalog,
  id: string,
): ContentDefinition | undefined {
  return catalog.definitionsById[id];
}
