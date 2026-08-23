import { describe, expect, it } from 'vitest';
import dockButtonSource from './DockButton.ts?raw';

describe('dock button shortcut badge integration', () => {
  it('renders the shortcut badge as part of the rounded menu group without separate input', () => {
    expect(dockButtonSource).toContain('getPrimaryMenuShortcutLabel');
    expect(dockButtonSource).toContain('background.strokeRoundedRect(geometry.x');
    expect(dockButtonSource).toContain('background.fillCircle(');
    expect(dockButtonSource).toContain('background.strokeCircle(');
    expect(dockButtonSource).toContain('content.shortcutBadge');
    expect(dockButtonSource).toContain('const shortcutLabel = scene.add.text');
    expect(dockButtonSource).toContain('labeledContent!.hitArea');
    expect(dockButtonSource).not.toContain('const shortcutBadge = scene.add.circle');
    expect(dockButtonSource).toContain('icon, label, shortcutLabel, hitTarget');
    expect(dockButtonSource.match(/bindPointerClaimedAction\(/g)).toHaveLength(1);
  });
});
