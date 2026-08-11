import { describe, expect, it } from 'vitest';
import { createContentCatalog, getContentDefinition } from './ContentCatalog';

describe('ContentCatalog', () => {
  it('looks up content definitions without putting them in game state', () => {
    const definition = { id: 'test-item', category: 'test' };
    const catalog = createContentCatalog([
      definition,
    ]);

    definition.category = 'changed-outside-the-catalog';

    expect(getContentDefinition(catalog, 'test-item')).toEqual({
      id: 'test-item',
      category: 'test',
    });
  });
});
