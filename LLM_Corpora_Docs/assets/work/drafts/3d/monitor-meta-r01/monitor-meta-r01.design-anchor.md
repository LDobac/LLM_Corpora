# Monitor Meta R01 design anchor

## Status and authority boundary

- Package: `monitor-meta-r01`
- Status: `bright-warm-starter-home-rack-height-and-30s-update-integrated-validated`; CP-13 deterministic asset evidence, final hashes, full-suite result, and production-build result are recorded.
- Narrative authority: the player is an omniscient observer watching an LLM-company simulation inside a physical monitor. The ending pulls back one level further and implies that this observer's viewpoint is itself part of an AI-learning computer environment used or watched by an unseen higher observer.
- Common look authority: R02C01 SHA-256 `6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928`.
- Visual-continuity authority: the current new-game `home` runtime pairing and placement in `InitialGameContent.ts`: fixed `home-personal-pc-desk` at `{x:0,y:0}`, `o000`, beside fixed `home-compact-rack` at `{x:0,y:2}`, `o000`. The current `personal-pc-desk-r02` and accepted compact-rack `c3-b-r01p02` runtime representations are the form references; the facility's cream panels, light wood/tile floor, and sage accents are the palette and room-language references.
- Production method: Blender 5.1.1 headless deterministic 3D-to-2D rasterization. Image generation is prohibited and not used.
- Runtime UI remains Phaser Graphics/Text; no title, menu label, static noise, scanline, or vignette is baked into the image.

## Object and room language

- One retro-future physical desktop monitor remains the focal object in a bright, warm physical expansion of the game's starter `home` office shared by title and ending. It must not read as an unrelated generic real-world household interior.
- The monitor uses a thick graphite shell, powder-coated steel chassis, restrained steel-blue infill, anodized trim, a recessed 16:9 screen, and one tiny cyan power indicator.
- The existing shallow integrated console/stand remains part of the physical monitor silhouette, but it now belongs on the starter `home` workstation rather than standing alone.
- The authored wide view is not a generic or bookshelf-led home-office composition. It must reinterpret the new-game `home` pairing as a physical perspective setup: in the final camera composition, the compact rack is screen-left of the workstation, while the narrow personal-computer desk, side desktop tower, and empty chair form a human-scale work area on the right. The rack keeps the approved framed-stack character and restrained steel-blue/graphite role and is materially taller and larger than the desktop tower. CP-13 keeps the rack's floor contact, width, depth, and screen-left position fixed while scaling every vertical rack component from `1.42` total height to `1.846`, exactly `1.3×`; it does not authorize camera, decor, or pixel-level fine-tuning.
- Exact isometric geometry, grid spacing, and pixels are not copied into perspective. The invariants are the recognizable form, screen-space relationship, and relative scale of fixed `home-personal-pc-desk` (`o000`) beside fixed `home-compact-rack` (`o000`); the rack must not be replaced by a generic cabinet or background bookshelf.
- Cream panels, a light wood/tile floor, and sage accents carry the starter `home` room language into perspective. Appropriate domestic cues such as a mug, task lamp, plant, rug, curtains, or a background bookshelf are allowed when they reinforce recognition, but they cannot displace or occlude the desk↔rack silhouette.
- No character is shown. The empty chair and lived-in work surface imply the unseen higher observer without identifying or literalizing them. Logos and readable prop text remain excluded.
- Lighting is bright and warm enough for the starter `home` palette, workstation, empty chair, and screen-left compact rack to read immediately, while the cool live monitor remains the focal contrast rather than being washed out by the room.
- This replacement is a recognition-first art pass: establish broad composition, relative scale, and lighting before surface detail. Recognition-supporting decor is allowed. Do not spend the pass repeatedly tuning transparency or overlaps at the one-pixel level; pixel-level correction is required only when the fixed screen aperture or a mandatory silhouette/occlusion contract is broken. Premium micro-material and extra cinematic polish remain outside the required completion boundary.
- The screen’s `live` surface is a low-luminance blue-black signal substrate. Procedural static is composed by Phaser inside the measured screen rectangle.
- The `black` variant uses the identical geometry and camera with an unlit black screen and powered-off indicator.
- This physical starter-`home` office is a non-interactive meta-space outside the in-game `home` facility. It has no gameplay content ID, collision, or persisted room state.

## Camera hierarchy

All views share one 50 mm perspective camera, one screen-normal dolly axis, one target, and a 16:9 `1280×720 @1x` canvas. The camera never rolls or changes lens, so the three renders can be interpolated as one structural zoom-out.

| View | Narrative use | Camera distance | Screen use |
| --- | --- | ---: | --- |
| `monitor-close` | title framing and ending's first physical-monitor reveal | nearest | full menu/UI overlay inside the screen safe area |
| `monitor-mid` | entry/ending transition bridge | middle | static/noise bridge; sparse overlay only |
| `room-wide` | ending starter-`home` office, new-game `home` visual-continuity, and recursive-observer reveal | farthest | no small text; screen-left rack materially larger than the desktop tower, human-scale desk/chair on the right, and cream/light-wood/sage room cues remain readable |

The path order for entry is `room-wide → monitor-mid → monitor-close → in-game`. The ending reverses the semantic direction: in-game screen → `monitor-close → monitor-mid → room-wide → black`.

## Screen-space contract

- Manifest screen quad order: top-left, top-right, bottom-right, bottom-left in logical 1x canvas pixels.
- `screenRect1x` is the axis-aligned bounding rectangle of the measured screen quad.
- The title integration aperture is locked exactly to `{x:190,y:107,width:900,height:506}` with center `(640,360)` on `monitor-close`; the Blender screen plane and camera are calibrated to that projection rather than merely recording an approximate crop.
- `safeAreaRect1x` is inset 6% horizontally and 8% vertically from the measured screen, and is the only region intended for title/menu UI.
- 2x uses the exact doubled screen coordinates while its texture is displayed at scale `0.5`; Phaser layout remains in 1x logical coordinates.
- `powerLed1x` records the projected center and readable radius for optional runtime power-off timing.
- Runtime procedural noise, scanlines, chromatic drift, and UI must be clipped to `screenRect1x`; they must never spill over the bezel.
- Renders are opaque RGBA PNGs. Alpha is not used as a mask for the room.
- The manifest `environmentDesign.continuityReference` records `facilityId=home`, fixed items `home-personal-pc-desk:o000@(0,0)` and `home-compact-rack:o000@(0,2)`, form packages `personal-pc-desk-r02` and `compact-rack-c3-b-r01p02`, and the interpretation `real-world-counterpart-not-exact-copy`. Build and independent verification must reject a missing desk, side tower, empty chair, or compact-rack cue, a rack that is not screen-left of the workstation in `room-wide`, or relative scale that does not make the rack materially taller/larger than the desktop tower while the desk and chair remain human-scale. The current broad ratio contracts are `rack height / desktop-tower height ∈ [2.2, 2.9]` and `rack top / monitor top ∈ [1.15, 1.45]`.

## Transition contract

- Title: render `monitor-close/live`, then add code-native static/scanlines and title controls inside `safeAreaRect1x`.
- The title live representation keeps the fixed runtime URLs `/assets/runtime/monitor-meta/r01/monitor-meta-room_1x.png` and `_2x.png`, and the fixed texture keys `llm.presentation::monitor-meta/room::monitor-meta-r01::1x|2x`.
- Entry: dolly/crossfade through the same-view live sequence and finish by scaling through the close screen quad into the game canvas.
- Ending: fade the in-game UI out for `700ms` while the `5000ms` singularity notice remains visible. At the notice midpoint (`2500ms`), visit the active facility first and every other facility in display order, visually dismissing only people one at a time for `700ms` each. Person tweens are fully sequential and never overlap; furniture, equipment, decor, and saved domain state do not change.
- After every facility has been visited and its people-only dismissal is complete, keep the final empty office visible for `3000ms`, fade in `monitor-close/live` and its static for `5250ms`, crossfade `monitor-close/live → monitor-mid/live` for `7000ms`, then crossfade `monitor-mid/live → room-wide/live` for `10500ms`. Do not add a separate hold on `room-wide/live` after this transition.
- Power-off is an instantaneous hard cut from `room-wide/live` to `room-wide/black`, followed by a `2000ms` hold. Only after this hold may runtime persist the normal-completion snapshot.
- After normal-completion persistence succeeds, fade the title's procedural static over the full viewport for `4000ms`. At full coverage, transfer to the title with the `monitor-close/live` aperture enlarged beyond the viewport, keep the same strong static clipped inside that aperture, and zoom out to the authored physical monitor framing for `4000ms`. All title UI and input remain absent during the zoom; only after the zoom fully completes does the title UI fade in for `1500ms`, with input enabled at completion. A persistence failure blocks this entire transition until the same completion snapshot is successfully retried.
- Black and live representations within one view are pixel-aligned by construction; only signal/indicator materials and their restrained screen light differ.
- For `P` people across `F` visited facilities, fixed visual time from singularity-notice start through completed title UI fade-in is `39750ms + 700ms × P + 600ms × max(F - 1, 0)`, excluding asynchronous persistence wait time. No separate `room-wide/live` hold is included.

## First-pass assumptions for later review

- A flat recessed 16:9 panel is used instead of curved CRT glass so Phaser UI remains structurally aligned and legible.
- A 50 mm normal lens and straight screen-normal dolly are chosen to avoid trapezoidal UI distortion; cinematic lens breathing is intentionally excluded.
- Static noise sound, power-down sound, and optional skip input remain outside this first-pass package. After the powered-off hold and completed-save boundary, runtime fades the title's procedural static over the full viewport for `4000ms`, transfers that static into the enlarged title aperture, zooms out for `4000ms`, and fades the title UI in for `1500ms`; these code-native layers are not baked into this package. Runtime timings are authoritative in the transition contract above.

## Historical user-directed bezel continuity correction (CP-08)

- User review found that the four bright rails around the close-view screen turned inward like steps where the independently beveled horizontal and vertical boxes met.
- The four boxes were replaced by one object, `Bezel_Continuous_Rail`: a single coplanar rectangular ring with 16 vertices, 16 quad faces, no deforming modifiers, and one connected mesh spanning all four corners.
- The ring inner bounds are locked to the screen plane at world coordinates `left=-1.6`, `right=1.6`, `bottom=1.820444444`, `top=3.619555556`; its uniform rail width is `0.12`, depth is `0.035`, and center Y is `-0.458`.
- This correction changes bezel geometry and raster bytes only. The exact close aperture `{x:190,y:107,width:900,height:506}`, three camera stops, live/black alignment, 1x/2x dimensions and display scale, title texture keys/public URLs, and power-off screen/indicator state remain unchanged.
- The manifest now publishes the `bezelGeometry` regression contract, and both build-time validation and the independent Blender verifier reject separate, disconnected, stepped, or coordinate-drifted rails.
- Pre-home-office replacement manifest SHA-256: `C5859458F7C7D89925545F7D01688E784DAFD5B42D85E8C2229404B2D1E19731`.
- Pre-home-office replacement technical-validation SHA-256: `ABA675E67B90E6607F3DC040F56F8DF8CFC229EF8013D14CACCB0A892159F1FE`.
- Pre-home-office replacement source blend SHA-256: `97AAAED2105DFE4B1A6D47734C570797923F5EC53BBF516096E3FEBACD5C3C79`.
- Validation evidence: build-time `pass` (19/19), independent verifier `pass` (3 views, 12 representations, zero errors), focused generator contract `pass` (5/5), focused runtime package tests `pass` (3/3), and TypeScript `--noEmit` `pass`.

## Historical post-CP10 nighttime package (superseded by CP-12)

- Manifest SHA-256: `07F0C789B7B6A1180C622E7E4A48E8F875F7916145C49B7CD1ABB28B3CED885D`.
- Technical-validation SHA-256: `58E03EE6943C71B558D44168E62DD6A7DD37C5EA09183BFDBBD73989EAEFE315`.
- Source blend SHA-256: `7537BDF195619CEA8AB591A33CCD39EE52871DBB1B77569C34DADC9A408663DC`.
- Build validation: `pass` (25/25). Independent Blender verification: `pass` (3 views, 12 representations, maximum aperture error `0.000159px`). Full test suite: 445/445; production build: `pass`.
- This historical manifest publishes `nighttime-residential-home-office`, `starter-home-workstation-reveal`, and the fixed `home-personal-pc-desk:o000@(0,0)` + `home-compact-rack:o000@(0,2)` continuity reference. Its hashes superseded the pre-CP-09 dark-room and intermediate generic-home-office batches, but do not approve the current bright-warm CP-12 replacement.

## Historical CP-12 bright-warm starter-`home` package (superseded by CP-13)

- Manifest SHA-256: `10F391D9DE9210751041F8A89E9A6A6207FDAB12D0926A4C3220ADA1C8EA444A`.
- Technical-validation SHA-256: `A2E30EE9E91FD08F082F1948DFEC5D4967C80AA935A79329B27B6C3CFCC46470`.
- Source blend SHA-256: `D18402FB1C5098E189C125494D9D88D782A2D60301D1448129B3EEC3BE218D5A`.
- Build validation: `pass` (25/25). Independent Blender verification: `pass` (3 views, 12 representations, maximum aperture error `0.000331px`). Focused generator contract: 6/6; focused runtime package: 3/3; full test suite: 448/448; production build: `pass`.
- This evidence approved the CP-12 bright-warm starter-`home` first pass. CP-13 supersedes its rack height and ending timing while preserving the remaining visual authority; these hashes cannot approve CP-13.

## Current CP-13 taller-rack and approximately 30-second ending update

- User approval on 2026-08-17 keeps UI exit and each fully sequential dismissal target at `700ms`, then changes close/static fade-in to `3000ms`, close→mid to `4000ms`, mid→wide to `6000ms`, powered-off hold to `2000ms`, full ending-scene fade-out to `3000ms`, and main-title fade-in to `3000ms`.
- User approval on 2026-08-19 supersedes the dismissal and transition contract: visit the active facility first and every remaining facility in list order, dismiss people only at `700ms` each while preserving furniture/equipment/decor, use `300ms + 300ms` facility transitions, lengthen close/mid/wide to `5250/7000/10500ms`, preserve the `2000ms` powered-off hold, and replace black/title fades with `4000ms` full-screen title static plus an `820ms` title reveal.
- User approval later on 2026-08-19 starts person dismissal at the singularity notice's `2500ms` midpoint, adds a `3000ms` empty-office hold after the final person, and replaces the `820ms` reveal with a `4000ms` aperture-preserving monitor zoom-out followed by a `1500ms` title-UI fade-in.
- There is no extra `room-wide/live` hold. The current fixed duration is `39750ms + 700ms × P + 600ms × max(F - 1, 0)`, excluding asynchronous persistence wait time.
- The compact rack remains at the same floor contact, width, depth, and screen-left position. Every vertical rack component scales from total height `1.42` to `1.846`, exactly `1.3×`; the broad acceptance ratios are `rack height / desktop-tower height ∈ [2.2, 2.9]` and `rack top / monitor top ∈ [1.15, 1.45]`.
- Camera, decor, and pixel-level fine-tuning are unchanged and outside this geometry correction. All CP-12 bright-warm starter-`home` room-language, continuity, aperture, signal-state, and persistence contracts otherwise remain in force.
- Manifest SHA-256: `A3E10791E897D7106D59DFBB96A17B847EB7F77FB9A08BD09879BCB64B923D2E`.
- Technical-validation SHA-256: `40E573B048558AED26EDF8BEE889F1AAFC4C3489923B462002F3A82F75BDD726`.
- Source blend SHA-256: `8A5BC7F48B996E38148F9151E05AA75D9C692C045F3EBB183D67DD3DB88B674A`.
- Validation evidence: build validation `pass` (26/26); independent Blender verification `pass` (3 views, 12 representations, maximum aperture error `0.000331px`); focused generator/tool contract `pass` (6/6); focused runtime package `pass` (3/3); TypeScript `--noEmit` `pass`; full test suite `pass` (78 files, 456 tests); production build `pass`; `git diff --check` exit `0` (line-ending warnings only); live/black visual QA `pass`.

## Deterministic regeneration

```powershell
& 'C:\Program Files\Blender Foundation\Blender 5.1\blender.exe' --background --factory-startup --python 'C:\Workspace\LLM_Corpora\tools\monitor-meta\build_monitor_meta_r01.py'
& 'C:\Program Files\Blender Foundation\Blender 5.1\blender.exe' --background --factory-startup --python 'C:\Workspace\LLM_Corpora\tools\monitor-meta\verify_monitor_meta_r01.py'
```

Any geometry, camera, screen coordinate, palette, lighting, signal state, or output-byte change requires manifest SHA synchronization and a new runtime browser alignment check. The CP-08, post-CP10, and CP-12 hashes above remain historical evidence for superseded raster batches. CP-13 is current authority, and its deterministic asset hashes, focused validation, full-suite result, production-build result, diff check, and visual QA are recorded above.
