# C4-P2 final facilities package handoff

Date: 2026-08-15  
Package revision: `c4p2-r01p01`  
Package state: public-relative package artifacts accepted; runtime/catalog registration pending and untouched

## Package location

- Root: `production-package/`
- Staged public root: `production-package/public/assets/runtime/facility/starter-office/`
- Public index: `/assets/runtime/facility/starter-office/c4p2-r01p01.index.json`
- Detached superseding acceptance: `production-package/facility-package_c4p2-r01p01.detached-superseding-acceptance.json`
- Strict schema: `schema/facility-production-package.schema.json`

## Independent packaging identities

These are asset-delivery identities, not gameplay/content IDs. No gameplay content ID was created.

- `facility/starter-office/floor-b`
- `facility/starter-office/wall-w1`
- `facility/starter-office/inner-corner-k2`
- `facility/starter-office/door-d1`
- `facility/starter-office/window-n1`
- `facility/starter-office/external-corner-e1`
- `facility/starter-office/end-cap-cap1`

Every key follows `llm.asset::<stable-asset-id>::c4p2-r01p01::<orientation>::<resolution>`. Every URL is public-relative under `/assets/runtime/<stable-asset-id>/c4p2-r01p01/`. B reuses O000 for three explicit aliases; W1 uses O180→O000 and O270→O090. K2 and D1/N1/E1/CAP1 retain four unique orientation rasters. No mirroring is used.

## Locked production contracts

- Common R2 production authority SHA-256: `2D1D289B38DFA8340938A981917ECFEB003F2ED81E552A640A01571DB389F115`
- Canonical R2 data SHA-256: `2E6AB45089334F1223D727BCE5E8E32E0B1FE67F22B6946E22E2952A59EB4CCD`
- Allowlist consumer: `C4-P1-F1-D1-N1-E1-CAP1-r01`
- Render order: far wall → interior object → front cutaway wall.
- Only ordinary front W1 uses the `0.46 BU` structural cutaway policy. Door, window, inner/external corner, and end cap stay full-height.
- Door D1 is a fixed visual module. It has no opening/closing, interaction, gameplay state, swing variant, handed variant, or mirrored variant.
- Fixed floors and architectural bodies have no separate S2 ellipse and no baked shadow. Movable-object S2 remains separate.
- The C0 2x2 axis mapping was not copied; facility occupancy is 1x1/boundary specific.

## Package totals and ordering

- Seven independent modules.
- 28 semantic orientation entries.
- 46 unique public PNG files: native 1x and explicit 2x; aliases reuse canonical bytes.
- 14 public manifest/metadata JSON files plus one public index: 61 locked public files total.
- F1 comparison/evidence PNGs are not public assets; F1 is represented by the wall cutaway and segmented-order contract.

## Explicit exclusions

- No `src`, runtime registry, catalog, Phaser, or renderer implementation change.
- No gameplay/content IDs.
- No door interaction/state/swing/handed variants.
- No T/cross junctions; a single rectangular office boundary remains a degree-2 cycle.
- No extra visual, geometry, material, or shadow variants.
- Segmented renderer implementation remains unapproved even though its package metadata/order contract is accepted.

## Transfer summary

The package is ready for a later runtime-registration task to consume by public-relative key/URL, but that task must separately implement and approve the far→interior→front segmented renderer. It must treat D1 as static, preserve explicit raster aliases, create no gameplay content IDs without authority, and pin the detached acceptance/index/schema hashes reported by final validation.

