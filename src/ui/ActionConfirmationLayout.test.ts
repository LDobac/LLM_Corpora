import { describe, expect, it } from 'vitest';
import { createActionConfirmationLayout } from './ActionConfirmationLayout';

describe('action confirmation layout', () => {
  it('starts the divider after the icon tile', () => {
    const layout = createActionConfirmationLayout(640, 360, 520, 280);

    expect(layout.divider.startX).toBeGreaterThanOrEqual(layout.icon.right);
    expect(layout.divider.startX).toBe(layout.titleX);
    expect(layout.divider.y).toBe(286);
  });
});
