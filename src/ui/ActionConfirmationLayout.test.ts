import { describe, expect, it } from 'vitest';
import { createActionConfirmationLayout } from './ActionConfirmationLayout';

describe('action confirmation layout', () => {
  it.each([false, true])('starts the divider after the icon tile when contract risk is %s', (contractRisk) => {
    const layout = createActionConfirmationLayout(640, 360, 520, 280, contractRisk);

    expect(layout.divider.startX).toBeGreaterThanOrEqual(layout.icon.right);
    expect(layout.divider.startX).toBe(layout.titleX);
  });
});
