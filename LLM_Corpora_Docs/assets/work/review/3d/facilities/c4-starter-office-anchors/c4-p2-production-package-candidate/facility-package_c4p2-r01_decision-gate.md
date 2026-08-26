# C4-P2 scoped decision record

Status: recommendations approved by user on 2026-08-15; production acceptance remains blocked.  
Visual sheet: `facility-package_c4p2-r01_single-decision-gate.png`

| # | Decision | Options | Recommendation | Impact / blocked outputs |
|---|---|---|---|---|
| 1 | Asset identity, content crosswalk, stableInstanceId | **A approved.** Independent module identity plus topology-derived persisted instances. Concrete stable asset/content IDs, revision, and exact grammar remain unresolved. | Independent rollback and deterministic topology identity | Public key/URL, accepted v1 manifest, catalog/runtime remain blocked |
| 2 | Orientation publication and rigid-four acceptance | **A approved.** B one canonical bitmap; W1 two canonical rasters; explicit symmetric aliases; K2 four unique; shown D1/N1/E1/CAP1 rigid-four, no mirroring. | Avoid duplicate pixels while retaining semantic orientations | Door swing/handed variants remain unapproved |
| 3 | Per-part segment texture/order binding schema | **A approved as contract.** Part representation/state/role/depth and `far wall → interior furniture/characters → front low wall`. | Atomic independent modules with explicit interleave | Part textures are not emitted; runtime renderer remains unimplemented/unapproved |
| 4 | Architectural shadow policy | **A approved.** Fixed architecture shadow disabled and no-baked; movable-object S2 stays separate. | Matches approved shadowless architectural pixels | Movable-object S2 is outside C4-P2 |
| 5 | Functional/front cutaway policy | **A approved.** F1 `0.46 BU` applies only to ordinary structural front walls; D1/N1/E1/CAP1 remain full-height. | Preserves door/window functionality | No additional functional cutaway variants are approved |

Pinned dependency, not a decision row: common R2 approval/data hashes are locked, but final common production material authority remains pending and independently blocks production acceptance.

Recorded user response: `일단 승인하겠습니다`. This is interpreted only against the five recommendations explained immediately before the response. Common R2 final material authority and runtime/renderer implementation remain separately unapproved.
