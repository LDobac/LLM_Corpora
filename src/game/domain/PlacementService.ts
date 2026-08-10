import type { PlacedItem } from './SaveData';

export type PlacementResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly reason: 'not-implemented' };

export function validatePlacement(_item: PlacedItem): PlacementResult {
  return { ok: false, reason: 'not-implemented' };
}
