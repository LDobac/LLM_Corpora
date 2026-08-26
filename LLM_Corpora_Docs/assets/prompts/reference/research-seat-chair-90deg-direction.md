# Research-seat chair 90-degree direction candidate

## Status

Review generation prompt. This does not approve or replace the canonical chair.

## Rejected attempt01 history

The first 90-degree attempt is preserved as a rejected camera/direction result and must not be reused as a positive input.

### Historical attempt01 input roles

- Image 1: approved-design, approved-0-degree r02 chair as the direct edit target.
- Image 2: direction-only historical r01 reference.
- Image 3: approved 0-degree desk as a projection/furniture-family reference only.
- Image 4: approved 90-degree desk as the target grid-axis reference only.

### Rejected attempt01 prompt

Use case: precise-object-edit

Asset type: review-only 90-degree directional counterpart for an isometric management-game task chair

Primary request:
Edit Image 1 by rotating the entire chair as one rigid three-dimensional assembly exactly one world-space 90-degree turn, from grid +y to grid +x. Preserve the exact chair design identity and create one isolated 90-degree direction candidate only.

Direction and projection:
- strict orthographic 2:1 isometric view with no perspective convergence
- target facing is grid +x
- backrest main mass must be screen-left of the seat center
- the open seat front must extend toward screen-upper-right
- the chair must be the true world-rotated counterpart of Image 1, not a horizontal mirror
- keep the screen upper-left lighting fixed; do not mirror the light or highlights

Rigid-assembly invariants:
- rotate the backrest, inset, seat, both armrests, center column, five-spoke base and all five casters together
- preserve one seat, one backrest, exactly two armrests, one short center column, exactly five short thick spokes and five compact casters
- caster occlusion and spoke foreshortening must change consistently with the world rotation
- do not keep the base frozen in the old screen orientation while rotating only the upper chair

Design invariants:
- preserve the wide cool-white shell and subdued steel-blue seat/back inset
- preserve the short, wide 2.5-to-3-head-tall-character proportion
- preserve the chunky simplified armrests, panel thicknesses, small safety radii and low-frequency matte miniature materials
- preserve the same premium furniture-family language as the approved white-and-black desk
- no photoreal fabric, mesh weave, thin tubular frame, chrome, extra mechanisms or redesign

Scene and output:
- exactly one chair and one direction
- generous padding; entire chair and every caster visible
- perfectly uniform solid #00ff00 chroma-key background
- no floor, shadow, reflection, gradient, text, labels, UI, desk, character or second view
- no #00ff00 in the chair

Failure conditions:
- horizontal mirror or lighting mirror
- backrest not screen-left
- seat front not screen-upper-right
- any component count changes
- base/spokes/casters remain visibly frozen in Image 1 orientation
- perspective convergence, cropped caster or nonuniform background

## Approval boundary

The generated image remains draft/review until the user approves only its 90-degree direction and design identity as the counterpart of approved r02 0 degrees. Position, depth, scale, shadow, canonical replacement, character contact and runtime packaging remain separate later gates.

## Historical reuse audit and targeted attempt02

The historical r01 was audited before generation. Its direction and upper design identity were reusable, but its lower five-spoke base was too similar to the approved 0-degree screen pattern to prove a full rigid-assembly turn. The targeted edit below was therefore permitted exactly once.

### Targeted attempt02 input roles

- Image 1: historical r01 raw as the direct edit target and correct rear-three-quarter camera scaffold. It reads as backrest screen-left / seat front screen-upper-right, but its lower-base rotation evidence is insufficient.
- Image 2: approved-design, approved-0-degree r02 raw as the design, material and component-identity reference only.
- Image 3: approved 90-degree desk as the grid +x axis and projection reference only; do not render it.
- Rejected 90-degree attempt01 is not an input. It remains a negative failure comparison only.

### Targeted attempt02 prompt

Use case: precise-object-edit

Asset type: review-only targeted lower-assembly correction for the 90-degree directional chair counterpart

Primary request:
Edit Image 1 directly. Preserve its exact chair design, upper assembly, rear-three-quarter camera scaffold, framing and target direction. Change only the lower rotation assembly — center column, five-spoke base and five compact casters — so the entire chair reads as a genuine world-space 90-degree rigid rotation counterpart of Image 2 rather than an upper assembly sitting on a frozen 0-degree base.

Direction invariants:
- keep the backrest main mass screen-left of the seat center
- keep the open seat front extending screen-upper-right
- keep the chair facing grid +x
- keep the rear-three-quarter view; do not turn it into a front product view
- do not horizontally mirror the image
- keep screen-upper-left lighting fixed

Identity invariants from Images 1 and 2:
- exactly one seat, one backrest, two chunky armrests, one short center column, five short thick spokes and five compact casters
- preserve the cool-white outer shell, subdued steel-blue seat/back inset, panel thickness, safety radius, broad matte planes and premium-miniature material density
- preserve the upper chair silhouette and all component connections

Targeted lower-assembly change:
- rotate the center column, all five spokes and all five casters together as one mechanically connected rigid assembly
- make the spoke foreshortening, visible spoke endpoints and caster occlusion order visibly different from the approved 0-degree base pattern
- keep all five caster positions structurally plausible; a rear caster may be partially occluded but none may be cropped
- do not add, delete, merge or redesign any lower component

Projection and output:
- use Image 3 only as the approved grid +x / 90-degree isometric axis reference; do not render the desk
- one isolated chair, one direction, uniform solid #00ff00 chroma-key background
- no floor, shadow, reflection, gradient, text, UI, character, desk or second view
- generous padding with the entire chair and every caster contained in frame

Failure conditions:
- any change to the r01 upper assembly or camera scaffold
- backrest not screen-left or seat front not screen-upper-right
- front product view, horizontal mirror or mirrored lighting
- unchanged/frozen five-spoke screen pattern
- wrong component count, cropped caster, nonuniform background or added scene element
