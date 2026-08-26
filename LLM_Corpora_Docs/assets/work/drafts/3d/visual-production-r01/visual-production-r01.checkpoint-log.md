# Visual Production R01 checkpoint log

## CP-01 — Authority and structure lock

- Projection authority: `anchor/projection r03`, 64×32 at 1x.
- Common material/light authority: R02C01 `6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928`.
- Character structure: approved Character C single-mesh/single-armature proportions.
- Generation path: Blender 5.1.1 headless; ImageGen not used.

## CP-02 — Deterministic 3D production

- Six integrated facility shells built as visual-only projections with floor grid, rear walls, inner corner, low front cutaway plinth, frames, and restrained facility accent variants.
- Four missing placeables built on the shared 256×205 / 512×410 canvas with direction metadata and engine-separated shadow definitions; the three player-managed racks provide `o000` and `o090` while the legacy PC station remains `fixed-o000`.
- Nine server UI thumbnails plus rack-profile-specific installed-server facias built from one graphite/steel-blue chassis language; grade changes finish and vent density without changing chassis count.

## CP-03 — Character animation production

- One canonical Character C mesh and one canonical armature retained in the source blend.
- Four directions use armature-object root Z rotation only.
- Shared idle/walk/sit-idle/work actions produced 96 fixed-order slots at 4/8 FPS.
- 1x crown-to-ground scale authority remains 80 px; body shadows are absent.

## CP-04 — Runtime package and verification

- Manifest: `C:\Workspace\LLM_Corpora\public\assets\runtime\visual-production\r01\visual-production-r01.manifest.json`
- Technical validation: `C:\Workspace\LLM_Corpora\public\assets\runtime\visual-production\r01\visual-production-r01.technical-validation.json`
- Source blend: `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\visual-production-r01\visual-production-r01.blend`
- Result: `pass` (38/38 checks).

## CP-05 — Runtime-basis integration correction

- Browser QA exposed that source-camera +X/+Y projected upward while runtime `tileToIso` +X/+Y projects downward.
- Facility and placeable geometry now use the structural mapping `source=(-logicalY,-logicalX,logicalZ)`; the common camera and global runtime basis remain unchanged.
- Facility walls were moved to logical low-edge rear boundaries and cutaway plinths to logical high-edge front boundaries before projection.
- Placeable origin metadata now represents domain tile `(0,0)` center, and hit/depth polygons use cell boundaries `[-0.5, width-0.5] × [-0.5, height-0.5]` in the runtime basis.
- Server thumbnails and the character sheet remain single-attachment assets without logical grid footprints and required no coordinate remap.

## CP-06 — Runtime authority and UI completion correction

- Bridge Bay authoring package was re-audited: all six interaction states remain `runtime_supported=false`, and the package remains `runtime_registered=false` / `production_approved=false`.
- Runtime preload and Office rendering now use only the approved empty-seat `static + chair-in` layers for o000/o090; unsupported state textures remain preserved on disk but are not registered or rendered.
- Assigned researchers use the independent R01 Staff C work animation with named first-pass attachments `o000=(-2,+13,right)` and `o090=(+2,+13,left)` in `static → actor → chair-in` order.
- Facility, furniture, rack, server, and character management cards resolve accepted Bridge, standalone, or R01 representations through one layered preview contract.

## CP-07 — Rack-front readability correction

- The expansion rack's opaque front slab was replaced by a shallow raised rear service bridge, preserving the blue service identity without covering either server fascia.
- The high-density rack's opaque front slab was replaced by a raised slim louvered side cooling spine, leaving both physical server bays readable in both rack orientations.
- Build-time geometry validation projects evaluated world bounds through the common camera and rejects any closer service or cooling auxiliary whose screen hull overlaps a readable rack front.

## CP-08 — Player-managed rack orientation completion

- Basic, expansion, and high-density racks now render distinct rigid `o000` and `o090` views from the same procedural geometry.
- Every direction records its own origin, footprint hit polygon, depth anchor, visible alpha bounds, shadow, and 1x/2x representation.
- Runtime texture keys carry the direction and build validation requires complete pairs plus readable expansion/high-density fronts in both views.

## CP-09 — Physical rack-layer composition correction

- Static painted module fronts were removed. Basic and expansion racks now expose one empty recessed physical bay; high-density exposes exactly two.
- Each rack orientation records Blender-projected, rack-position-relative `mountBays1x` rectangles and a transparent full-canvas `foregroundRepresentations` pair containing only the physical frame, rails, U ticks, and fasteners.
- Every capacity-compatible server/rack pair provides tight native `rackFaceplateProfiles` for `o000` and `o090` at 1x/2x while retaining the original UI-thumbnail representations: 29 pairs, 58 directional profiles, and 116 profile PNGs.
- Runtime composition is explicitly `empty rack body → installed server faceplate profile → foreground frame/rails`; no common backplate asset, generic destination-stretched facade, or nonuniform scale remains.

## CP-10 — Rack-native single-chassis installed-server correction

- Each compatible profile uses the rack's common isometric camera, light rig, bay geometry, capacity, and the server's authored `requiredU`; the resulting PNG is tightly cropped and placed at native size with a logical 1x offset.
- Every server is one coherent midtone neutral-slate chassis: strong horizontal top/bottom boundaries group one broad upper three-louver vent bank, one middle service shelf with a single three-caddy row, and one lower service/control band. Two short horizontal release tabs and one tiny localized cyan indicator remain shared chassis details. Dark pixels are limited to recesses and louver slots; there is no per-U repetition, dot mesh, bright vertical perimeter, vertical pull, or cyan panel. Grade changes finish and density, never chassis count.
- Faceplate-only 2x→1x generation uses `raw-rgba8-srgb-linear-premultiplied-box-with-semantic-cyan-preservation-v2`. Blender RGBA8 is normalized and cropped without changing visible bytes; ordinary blocks receive one explicit sRGB decode, one linear premultiplied box filter, and one encode. Only a sufficiently bright strict high-chroma rendered source sample can trigger localized status-light preservation, capped to the strongest connected one or two target blocks; non-retained candidate averages are moved just beyond the strict cyan predicate with linear luma and alpha preserved.
- Native 1x readability uses `native-1x-midtone-horizontal-equipment-v1` and independently requires a midtone-dominant facade, limited deep shadow, at least two broad horizontal equipment bands, and at least two strong row boundaries for compact basic o000/o090.
- Build and independent verification require complete capacity-derived profile coverage, exact 1x/2x native scale, single-chassis topology, authored-U containment, compact basic U5–U6 clearance, high-density bay-0-to-bay-1 translation equivalence, strict right-half control-region LED localization with aligned 2x source correspondence, native-1x horizontal-equipment readability, and removal of the obsolete generic facade files. LED connected-component grouping uses a one-logical-pixel scale-aware radius so adjacent 2x AA fragments from the same physical lamp contribute to the required source footprint.

## First-pass design assumptions for later review

- Facility-specific colors are restrained derived accents, not new gameplay distinctions.
- Facility doors, windows, and connection topology remain decorative shell details; gameplay topology is unchanged.
- Rack bay count is physical (`1 / 1 / 2` for basic / expansion / high-density); rack U capacity remains domain data and is not baked into pixels.
- `personal-pc-station` includes an integrated stool as a visual completeness assumption; it does not create an additional placeable.
- Character face/clothing identity is a production-friendly first pass derived from approved Character C proportions; final identity art review may revise surface details without changing rig, scale, or animation layout.
- Sit/work poses target generic desk ergonomics because a specific runtime seat/desk attachment contract was not supplied for these global animations.
