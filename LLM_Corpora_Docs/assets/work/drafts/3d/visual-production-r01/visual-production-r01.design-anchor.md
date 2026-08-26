# Visual Production R01 design anchor

## Status and authority boundary

- Package: `visual-production-r01`
- Status: `first-pass-integrated`
- Approval boundary: runtime-capable first-pass design anchor; **not final art approval**.
- Projection authority: `anchor/projection r03`, 1x tile `64×32`, standing character `80px`.
- Common look authority: R02C01 SHA-256 `6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928`.
- Gameplay topology, balance, content IDs, and global `tileToIso` are unchanged.

## Projection and axis contract

- Camera: fixed orthographic 2:1 common camera, source basis `[[32,-16],[-32,-16]]` at 1x.
- Runtime basis: `[[32,16],[-32,16]]` at 1x.
- Facility/placeable logical-grid mapping into the approved Blender source camera: `source=(-logicalY,-logicalX,logicalZ)`.
- Facility `origin1x`: projected center of logical cell `(0,0)`.
- Placeable `origin1x`: projected domain tile `(0,0)` center; its footprint boundary is `[-0.5,w-0.5] × [-0.5,h-0.5]`.
- Body PNGs contain no baked floor shadow. Placeable contact shadows are runtime metadata only.

## Facility shell anchors

All six shells use the same integrated structure: tiled cool floor slab, seam grid, two logical low-edge rear walls, inner corner/post, restrained accent/infill, and logical high-edge low cutaway plinth.

| Visual key | Stable asset ID | Footprint | Canvas 1x / 2x | Accent role |
| --- | --- | ---: | ---: | --- |
| `home` | `facility/home-shell` | 6×5 | 448×320 / 896×640 | muted blue-teal identity |
| `starter-office` | `facility/starter-office-shell` | 10×8 | 672×432 / 1344×864 | restrained office blue |
| `expansion-office` | `facility/expansion-office-shell` | 14×10 | 864×528 / 1728×1056 | desaturated steel blue |
| `data-center` | `facility/data-center-shell` | 16×12 | 992×592 / 1984×1184 | muted infrastructure teal |
| `ocean-facility` | `facility/ocean-facility-shell` | 20×14 | 1184×688 / 2368×1376 | low-saturation marine teal |
| `space-facility` | `facility/space-facility-shell` | 24×16 | 1376×784 / 2752×1568 | low-saturation blue-violet |

## Placeable equipment anchors

The three player-managed racks provide rigid `o000` and `o090` views on the shared 256×205 1x / 512×410 2x canvas; `personal-pc-station` remains `fixed-o000`. `o000` faces logical +Y and `o090` is its rigid quarter-turn. Each supported orientation owns its origin, hit polygon, depth anchor, visible alpha bounds, shadow, and 1x/2x representations.

| Visual key | Stable asset ID | Canonical footprint (`o000`) | Structural anchor |
| --- | --- | ---: | --- |
| `basic-rack` | `equipment/basic-rack` | 2×1 | paired framed-stack cabinets, five module bands |
| `expansion-rack` | `equipment/expansion-rack` | 2×2 | paired cabinets plus raised rear service bridge |
| `high-density-rack` | `equipment/high-density-rack` | 2×2 | three dense cabinets plus raised slim louvered side cooling spine |
| `personal-pc-station` | `equipment/personal-pc-station` | 2×2 | desk, monitor, keyboard, tower, integrated stool |

Rack service and cooling auxiliaries must preserve their tier silhouette without overlapping the readable server-module fronts in either approved rack orientation.

## Server family anchor

All server UI thumbnails remain 128×64 at 1x and 256×128 at 2x. The common product language is a low-profile graphite/steel-blue chassis with anodized rails, localized cyan status light, and grade readability through finish and vent-detail density.

Installed-server art is separate rack-profile-specific geometry. Compatibility is derived from authored server `requiredU` and rack bay capacity (`compact 6U`, `basic 12U`, `expansion 36U`, `high-density 30U per bay`), producing 29 compatible server/rack pairs, 58 directional profiles, and 116 tight native PNG representations. Each profile uses the matching rack isometric projection and light, preserves transparent crop corners, and is positioned from the actual occupied bounds with `imageOffsetFromOccupiedBounds1x`; 2x is displayed with uniform 0.5 scale and no destination stretch.

Every installed server is one coherent midtone neutral-slate outer chassis shell with exactly two subtle mounting ears, one edge control cluster, two short horizontal release tabs, and one to three macro vent/service fields. Strong horizontal top/bottom boundaries group one broad upper three-louver vent bank, one middle service shelf with a single three-caddy row, and one lower service/control band. Dark pixels are limited to recesses and louver slots; there is no per-U repetition, dot mesh, bright vertical perimeter, vertical pull, or cyan panel. Grades change finish and detail density, not chassis count. Native 1x validation uses `native-1x-midtone-horizontal-equipment-v1`: the compact basic o000/o090 facade must be midtone-dominant, limit deep shadow, expose at least two broad horizontal bands, and preserve at least two strong row boundaries. Validation also requires complete compatible-profile coverage, exact native 1x/2x pairing, authored-U geometry containment, compact basic U1–U4 placement with U5–U6 untouched (one antialias pixel tolerance), high-density bay translation equivalence, one localized control-edge status LED, and removal of obsolete generic facades. The three-layer order remains `empty rack body → installed server faceplate profile → foreground frame/rails`.

Faceplate-only 2x→1x generation uses `raw-rgba8-srgb-linear-premultiplied-box-with-semantic-cyan-preservation-v2`. Blender's display-encoded RGBA8 output is normalized and cropped byte-for-byte, while ordinary downsample blocks are explicitly decoded from sRGB, filtered once in linear premultiplied-alpha space, and encoded once. When a 2×2 source block contains a sufficiently bright strict high-chroma cyan sample (including linear red no greater than 45% of green), only its strongest rendered cyan sample and the block's maximum source alpha are eligible; preservation is capped to the strongest connected one or two 1x target blocks. Non-retained candidate averages use `linear-luma-preserving-chroma-neutralization-v1` to move just beyond the strict cyan predicate without changing their linear luma or alpha; no hand-painted pixel is introduced. Independent verification requires the strict LED to remain a small connected component in the right-half control region, fit within a 6×6 logical-pixel bound, and map every retained 1x LED pixel to a qualifying source pixel in its aligned 2×2 block. Connected-component grouping uses a one-logical-pixel scale-aware radius so adjacent 2x AA fragments from the same physical lamp contribute to the required source footprint. Density must remain at or below 3% of visible pixels; tiny native profiles may instead use the stricter absolute fallback of one component, at most `4 × pixelScale²` pixels, and at most `2 × pixelScale` pixels in either dimension.

| Visual key | Stable asset ID | Family / grade |
| --- | --- | --- |
| `efficient-server` | `server/efficient-server` | efficient / 1 |
| `basic-server` | `server/basic-server` | balanced / 1 |
| `compute-server` | `server/compute-server` | compute / 1 |
| `efficient-server-v2` | `server/efficient-server-v2` | efficient / 2 |
| `efficient-server-v3` | `server/efficient-server-v3` | efficient / 3 |
| `balanced-server-v2` | `server/balanced-server-v2` | balanced / 2 |
| `balanced-server-v3` | `server/balanced-server-v3` | balanced / 3 |
| `compute-server-v2` | `server/compute-server-v2` | compute / 2 |
| `compute-server-v3` | `server/compute-server-v3` | compute / 3 |

## Character C anchor

- Stable asset ID: `character/staff-c`.
- One canonical mesh and one armature; four directions use root-object Z rotation only.
- Proportions: approved Character C, 2.5–3 heads, standing crown-to-ground `80px` at 1x.
- Clothing color roles: cool muted jacket, pale technical shirt, graphite trouser/shoe, restrained cyan badge; skin/hair remain low-chroma and readable at 1x.
- Frame: 128×128 at 1x, 256×256 at 2x.
- Sheet: 12 columns × 8 rows = 96 slots; 1536×1024 at 1x, 3072×2048 at 2x.
- Direction blocks: `front 0–23`, `right 24–47`, `back 48–71`, `left 72–95`.
- Per-direction action order: `idle` 4 frames / 4 FPS, `walk` 8 / 8 FPS, `sit-idle` 4 / 4 FPS, `work` 8 / 8 FPS; all repeat indefinitely.

### First-pass research-seat attachment

- Bridge Bay runtime furniture remains limited to the approved character-free empty composition `static + chair-in`; its six authoring interaction states are not registered or rendered.
- An assigned domain researcher is represented by the independent `character/staff-c` R01 sheet, exactly once per seat.
- `o000`: `right/work`, logical 1× offset `(-2,+13)` from the seat runtime origin.
- `o090`: `left/work`, logical 1× offset `(+2,+13)` from the seat runtime origin.
- Alpha order is `static furniture → external Staff C → chair-in furniture`; attachment and hit/depth projection are resolution independent.
- This is a runtime-capable first-pass attachment, not final interaction-animation approval. A future accepted interaction package may supersede it without changing domain assignment state.

## Material and color roles

- Structure/carcass/seam: R02C01 powder-coated steel and molded graphite.
- Main readable body/floor: R02C01 molded steel blue.
- Frame/edge: R02C01 anodized aluminum.
- Facility wall/work surface: R02C01 concrete resin.
- Infill/screen: R02C01 frosted-glass role.
- Status/readability: small cyan emission only; facility identity differences are low-saturation accent variants rather than new gameplay colors.

## Deterministic regeneration

```powershell
& 'C:\Workspace\LLM_Corpora\tools\run-blender.ps1' -ScriptPath 'C:\Workspace\LLM_Corpora\tools\visual-production\build_visual_production_r01.py'
& 'C:\Workspace\LLM_Corpora\tools\run-blender.ps1' -ScriptPath 'C:\Workspace\LLM_Corpora\tools\visual-production\verify_visual_production_r01.py'
```

Runtime manifest, PNG hashes, origins, hit/depth/shadow metadata, source blend, technical validation, and checkpoint assumptions are regenerated together. Any visual, projection, frame-layout, or metadata change requires a new manifest SHA synchronization and another browser alignment QA pass.
