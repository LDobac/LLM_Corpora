# P2 rigid-transform consistency audit r04

Status: read-only diagnostic. r03's `4 → 15` direction comparison is superseded and must not be used as a physical direction result or user decision premise.

## Root cause

| Stage | Character geometry | Chair geometry | Unwanted object pairs | Triangle pairs |
|---|---|---|---:|---:|
| r03 winning search instant, 0° | evaluated unit-scale winning mesh | canonical 0° evaluated submeshes | 4 | 209 |
| exact rigid clone of both sides, 90° | exact `[y,2-x,z]` clone of winning mesh | exact clone of canonical 0° chair | 4 | 209 |
| exact character clone vs canonical 90° chair | same winning mesh clone | canonical 90° evaluated submeshes | 4 | 209 |
| r03 post-search matrix restore, 0° | changed by hierarchical pose-bone matrix reassignment | canonical 0° evaluated submeshes | 15 | 874 |
| r03 baked 90° path | rigid clone of the changed post-restore mesh | canonical 90° evaluated submeshes | 15 | 874 |

The winning and post-restore character meshes differ by up to `0.785585997531 BU` (RMS `0.302713815925 BU`), and none of the 15 vertex-group hashes match. The discrepancy therefore occurs before the rigid direction transform. Pair naming, filtering, deduplication, epsilon, or canonical furniture orientation does not explain `4 → 15`.

## Rigid and epsilon cross-check

| BVH epsilon | 0° winning | exact clone 90° | clone round-trip 0° | canonical chair 90° |
|---:|---:|---:|---:|---:|
| 0 | 4 | 4 | 4 | 4 |
| 1e-9 | 4 | 4 | 4 | 4 |
| 1e-8 | 4 | 4 | 4 | 4 |
| 1e-7 | 4 | 4 | 4 | 4 |
| 1e-6 | 4 | 4 | 4 | 4 |
| 1e-5 | 4 | 4 | 4 | 4 |

The preserved pair set is:

- `pelvis|Chair_Armrest_Left_Post`
- `pelvis|Chair_Backrest_OuterShell`
- `spine|Chair_Armrest_Left_Pad`
- `thigh.L|Chair_Armrest_Left_Pad`

Filter contract: one deduplicated row per `character vertex-group | chair object`; triangle count is `len(BVHTree.overlap)`; only `pelvis|seat` and `spine|backrest` are excluded as required contacts. Coplanar/contact classification was swept through epsilon `0..1e-5` and did not change the object-pair set or count.

## Geometry input comparison

| Input | Evaluation/modifiers | Topology | Matrix/scale/pivot | Hash/equivalence result |
|---|---|---|---|---|
| Character 0° | P1 armature modifier, evaluated depsgraph mesh | 5,742 vertices / 11,400 triangles | world matrix, unit scale, object origin and winning rig matrix recorded in JSON | 15 group hashes recorded |
| Character exact 90° | baked winning evaluated vertices; no second armature evaluation | identical | same rigid matrix `[y,2-x,z]`, pivot `(1,1,0)` applied to every world vertex | inverse round-trip max error `5.9605e-8 BU`; pair set preserved |
| Chair 0° / canonical 90° | all 25 evaluated submeshes; per-object modifier state recorded | all 25 topology-equal | per-object world matrix, unit scale, parent and pivot recorded | max vertex error `2.45756e-7 BU`; max matrix error `1.19209e-7`; contract passes at `1e-6 BU` |

Full per-object matrices, scales, pivots, modifier states, vertex/triangle counts, and hashes are in the r04 JSON `chair_submesh_comparison` table. Canonical 90° furniture is the approved rigid equivalent within tolerance; no 4B/C0 contract contradiction was found.

## Independent foot-floor conclusion

For both legs, required ankle drop is `0.824945033 BU` and maximum unit-scale chain drop is `0.680337578058 BU`, leaving `+0.144607454942 BU` minimum floor residual against a `1e-5 BU` tolerance. This length bound does not use chair direction, BVH collision counts, pair filtering, or the faulty post-search matrix restoration. The strict pose-only infeasibility conclusion therefore remains valid independently.

## Approval boundary

No P1, 4B, 4C, C0, R2, catalog, P2 candidate, or approval/status file was changed. r03 remains intact for audit history, but its `actual_pair_count_invariant: false` and `4 → 15` wording must be interpreted as a diagnostic lifecycle bug, not direction-dependent collision evidence.

