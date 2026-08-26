# Research-seat chair 90-degree position and depth calibration

## Status

Completed as a scoped deterministic sub-reference approval on 2026-08-14. No ImageGen was used. The approved chair direction/design pixels and approved desk pixels remained unchanged.

## Fixed inputs

- Chair: `research-seat-chair-style-reanchor_90deg_r02_attempt02_alpha.png`
- Chair approval scope: design identity and 90-degree direction only
- Desk: approved `research-seat-angular-l-desk_90deg_material-detail_r01.png`
- Logical footprint: `[1,2]`
- Facing: grid `+x`
- Backrest: screen-left; seat front: screen-upper-right
- Projection: orthographic 2:1, 64x32px at 1x
- Current comparison scale: equal subject height to the 0-degree review chair; not final runtime scale approval
- Shadow: none

## Stage 1 — position candidates

1. Use the 90-degree chair's actual alpha bounds, base pivot and five caster contact landmarks.
2. Transform the accepted 0-degree conservative seat/backrest proxies by `(x,y) -> (y, 2-x)`.
3. Treat `[0.51,1.04]` only as the direct rotation of the approved 0-degree center, not as an automatically approved 90-degree center.
4. Recalculate the caster envelope against strict grid bounds `x=[0,1]`, `y=[0,2]`.
5. Recalculate minimum distances to S1, S2, S3 and the drawer footprint.
6. The seat may enter below the tabletop. The backrest proxy must not enter the tabletop footprint.
7. Submit A/B/C centers with planar, visual and numeric evidence. Do not apply final depth masks in this stage.
8. Wait for the user's center selection.

## Stage 2 — semantic partition and pairwise depth

This stage was performed only after the user selected candidate C.

- Partition the actual 90-degree chair pixels into backrest shell/inset, near/far armrests, seat, column and base/casters.
- Partition the actual approved desk raster into tabletop top/fascia, supports, drawer and background layers.
- Verify that component-mask union reconstructs the original alpha without holes, overlap or halos.
- Apply pairwise depth rules at the selected center only.
- The high backrest remains a continuous foreground object where it overlaps the tabletop in screen space, while its planar proxy remains outside the tabletop footprint.
- Seat and armrests inserted below the desk are occluded by the actual tabletop raster where physically required.
- Supports, drawer and casters must not appear to intersect.
- Submit 4x, one-pass-downsampled 1x and diagnostic sheets for separate user approval.

## Approval boundary

Position and depth approval do not approve scale, final origin, shadow, character contact, seated poses, canonical replacement or runtime packaging.

## Decision record — 2026-08-14

- User-selected position: candidate C, grid center `[0.540,1.060]` at the current review scale.
- Current review subject size: `198×240px@4x`; this is not a canonical runtime-scale approval.
- Approved depth revision: `r11`.
- Approved review image: `../../work/review/reference/research-seat-chair-style-reanchor_90deg-selected-C-depth_r11.png`.
- Approval record: `../../work/approved/reference/research-seat-chair-style-reanchor_90deg-selected-C-depth_r11.approval.yaml`.
- Pairwise rules applied:
  - the continuous high backrest remains in front of the tabletop where their screen silhouettes overlap;
  - inserted seat and armrest pixels are occluded by the tabletop;
  - S2, S3 and the drawer remain in front of intersecting lower-chair pixels;
  - S1 remains behind the chair where their pixels overlap.
- Automatic result: chair mask missing/excess/overlap `0/0/0`, approved-desk regeneration RGB difference `0`, backrest foreground omissions `0`.
- Session pause and next gate are documented in `../../work/research-seat-chair-session-handoff_2026-08-14.md`.
