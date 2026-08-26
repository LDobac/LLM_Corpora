# C4-P2 facility package candidate execution brief

Date: 2026-08-15  
Status: final public-relative package artifacts accepted as `c4p2-r01p01`; runtime/catalog registration pending  
Owned path: new `c4-p2-production-package-candidate` files only

## Immutable inputs

- C4-A floor B, C4-B wall W1, C4-C corner K2, C4-S1 L1, and C4-P1 scoped visual approval are regression authorities and must retain their hashes.
- C4-P1 geometry, materials, and camera are unchanged. New D1/N1/E1/CAP1 views are packaging projections made from linked source meshes with rigid Z rotation only.
- Common R2 is pinned as a scoped look input. Its final production material authority remains pending.
- Runtime package contract v1.0.0 is referenced, not amended. Its C0-specific 2x2 `axis_mapping` is not copied into facility metadata.

## Produced candidate

- 27 orientation entries and exactly one native `1x` plus one explicit `2x` PNG for each entry.
- B: one byte-identical approved bitmap with explicit `O090/O180/O270 → O000` raster aliases.
- W1: byte-identical approved `O000` and `O090`; `O180 → O000`, `O270 → O090` aliases are selected.
- K2: four byte-identical approved orientation sources.
- F1: four isolated approved-geometry segment projections; `0.46 BU` applies only to front segments. Segmented renderer and per-part binding are absent.
- D1, N1, E1, CAP1: four full-height, non-cutaway rigid-rotation packaging projections each, approved without mirroring. Door swing/handed variants remain unapproved.
- T/cross meshes were not created because a rectangular minimum boundary contains no degree-3/4 branch.

## Fail-closed boundary

Common R2 production authority activates the C4-P1 allowlist without changing pixels or geometry. Seven packaging-only stable asset IDs and revision `c4p2-r01p01` now resolve exact public-relative keys/URLs; gameplay content IDs remain null. Fixed architectural shadows are disabled and unbaked, while movable-object S2 stays separate. A detached superseding acceptance accepts the staged package artifacts but leaves runtime/catalog registration and segmented renderer implementation false and separately unapproved.
