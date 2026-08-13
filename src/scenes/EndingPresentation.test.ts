import { describe, expect, it } from 'vitest';
import { shouldStartEndingPresentation } from './EndingPresentation';

describe('ending presentation gate', () => {
  it('starts once on a live transition or ending-slot reload and never repeats while ending remains active', () => {
    expect(shouldStartEndingPresentation('active', 'ending')).toBe(true);
    expect(shouldStartEndingPresentation(null, 'ending')).toBe(true);
    expect(shouldStartEndingPresentation('ending', 'ending')).toBe(false);
    expect(shouldStartEndingPresentation('ending', 'completed')).toBe(false);
  });
});
