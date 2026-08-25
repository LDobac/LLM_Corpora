export type WorkspaceActionButtonInteraction =
  | { readonly kind: 'enabled'; readonly interactive: true; readonly cursor: 'pointer' }
  | { readonly kind: 'disabled-feedback'; readonly interactive: true; readonly cursor: 'not-allowed' }
  | { readonly kind: 'inert'; readonly interactive: false; readonly cursor: null };

export function createWorkspaceActionButtonInteraction(
  enabled: boolean,
  hasDisabledAction: boolean,
): WorkspaceActionButtonInteraction {
  if (enabled) return { kind: 'enabled', interactive: true, cursor: 'pointer' };
  if (hasDisabledAction) return { kind: 'disabled-feedback', interactive: true, cursor: 'not-allowed' };
  return { kind: 'inert', interactive: false, cursor: null };
}

export function triggerWorkspaceActionButtonInteraction(
  interaction: WorkspaceActionButtonInteraction,
  actions: {
    readonly onClick: () => void;
    readonly onDisabledClick?: () => void;
  },
): void {
  if (interaction.kind === 'enabled') actions.onClick();
  else if (interaction.kind === 'disabled-feedback') actions.onDisabledClick?.();
}
