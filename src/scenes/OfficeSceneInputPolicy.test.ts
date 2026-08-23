import { describe, expect, it } from 'vitest';
import { shouldEnableOfficeInputAfterEntry } from './OfficeSceneInputPolicy';

describe('office scene entry input policy', () => {
  it('keeps world input locked when a restored game is waiting on bankruptcy', () => {
    expect(shouldEnableOfficeInputAfterEntry('active')).toBe(true);
    expect(shouldEnableOfficeInputAfterEntry('bankruptcy-pending')).toBe(false);
    expect(shouldEnableOfficeInputAfterEntry('ending')).toBe(false);
    expect(shouldEnableOfficeInputAfterEntry('completed')).toBe(false);
    expect(shouldEnableOfficeInputAfterEntry('bankrupt')).toBe(false);
  });
});
