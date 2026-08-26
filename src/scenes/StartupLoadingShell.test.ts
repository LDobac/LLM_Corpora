import { describe, expect, it, vi } from 'vitest';
import { removeStartupLoadingShellAfterFirstRender } from './StartupLoadingShell';

describe('startup loading shell', () => {
  it('keeps the HTML splash until the first Phaser canvas frame has rendered', () => {
    const remove = vi.fn();
    let afterRender: (() => void) | undefined;
    const events = {
      once: vi.fn((_event: string, callback: () => void) => {
        afterRender = callback;
      }),
    };

    removeStartupLoadingShellAfterFirstRender(events, 'postrender', { remove });

    expect(events.once).toHaveBeenCalledWith('postrender', expect.any(Function));
    expect(remove).not.toHaveBeenCalled();
    afterRender?.();
    expect(remove).toHaveBeenCalledOnce();
  });
});
