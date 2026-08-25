import { describe, expect, it } from 'vitest';
import viteConfig from '../../vite.config';

describe('Vite server configuration', () => {
  it('fails when the development port is already occupied', () => {
    expect(viteConfig).toMatchObject({
      server: {
        strictPort: true,
      },
    });
  });
});
