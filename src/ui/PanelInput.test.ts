import { describe, expect, it, vi } from 'vitest';
import { stopPanelInputPropagation } from './PanelInput';

describe('panel input boundary', () => {
  it('stops empty panel input from reaching the world scene', () => {
    const stopPropagation = vi.fn();

    stopPanelInputPropagation({ stopPropagation });

    expect(stopPropagation).toHaveBeenCalledOnce();
  });
});
