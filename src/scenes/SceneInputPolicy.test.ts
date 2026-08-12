import { describe, expect, it } from 'vitest';
import { captureManagementWheel, capturesManagementWheel, enablesOfficeObjectSelection } from './SceneInputPolicy';

describe('scene input priority', () => {
  it('captures wheel input only inside the management content viewport', () => {
    expect(capturesManagementWheel({ x: 1000, y: 400 })).toBe(true);
    expect(capturesManagementWheel({ x: 900, y: 400 })).toBe(false);
    expect(capturesManagementWheel({ x: 1000, y: 180 })).toBe(false);
    expect(capturesManagementWheel({ x: 1000, y: 700 })).toBe(false);
  });

  it('stops lower scenes only after the management viewport captures the wheel', () => {
    let stops = 0;
    const input = { stopPropagation: () => { stops += 1; } };

    expect(captureManagementWheel(input, { x: 1000, y: 400 })).toBe(true);
    expect(stops).toBe(1);
    expect(captureManagementWheel(input, { x: 500, y: 400 })).toBe(false);
    expect(stops).toBe(1);
  });

  it('gives floor tiles priority over object selection during placement', () => {
    expect(enablesOfficeObjectSelection(false)).toBe(true);
    expect(enablesOfficeObjectSelection(true)).toBe(false);
  });
});
