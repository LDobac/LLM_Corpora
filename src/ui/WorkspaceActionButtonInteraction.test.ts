import { describe, expect, it, vi } from 'vitest';
import {
  createWorkspaceActionButtonInteraction,
  triggerWorkspaceActionButtonInteraction,
} from './WorkspaceActionButtonInteraction';

describe('workspace action button interaction', () => {
  it('runs the primary action for an enabled button', () => {
    expect(createWorkspaceActionButtonInteraction(true, true)).toEqual({
      kind: 'enabled',
      interactive: true,
      cursor: 'pointer',
    });
  });

  it('keeps a disabled button clickable only when it has explicit feedback', () => {
    expect(createWorkspaceActionButtonInteraction(false, true)).toEqual({
      kind: 'disabled-feedback',
      interactive: true,
      cursor: 'not-allowed',
    });
    expect(createWorkspaceActionButtonInteraction(false, false)).toEqual({
      kind: 'inert',
      interactive: false,
      cursor: null,
    });
  });

  it('routes enabled and disabled-feedback clicks to separate callbacks', () => {
    const onClick = vi.fn();
    const onDisabledClick = vi.fn();

    triggerWorkspaceActionButtonInteraction(
      createWorkspaceActionButtonInteraction(true, true),
      { onClick, onDisabledClick },
    );
    triggerWorkspaceActionButtonInteraction(
      createWorkspaceActionButtonInteraction(false, true),
      { onClick, onDisabledClick },
    );
    triggerWorkspaceActionButtonInteraction(
      createWorkspaceActionButtonInteraction(false, false),
      { onClick, onDisabledClick },
    );

    expect(onClick).toHaveBeenCalledOnce();
    expect(onDisabledClick).toHaveBeenCalledOnce();
  });
});
