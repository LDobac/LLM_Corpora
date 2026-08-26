# Monitor Meta R01 checkpoint log

## CP-01 — Confirmed concept and authority lock

- Confirmed observer framing: the game is a simulation watched through a physical monitor.
- Confirmed title/entry/ending dependency: monitor static title, zoom-through entry, reverse room reveal, and hard screen power-off.
- Locked R02C01 graphite/steel-blue/cyan color roles and structural Phaser UI boundary.
- Blender 5.1.1 deterministic 3D-to-2D production selected; ImageGen is not used.

## CP-02 — Contract-first production setup

- Added a strict three-view dolly contract: `monitor-close`, `monitor-mid`, `room-wide`.
- Added required `live` / `black` signal states, paired `1x` / `2x` representations, measured screen/safe-area/power-LED metadata, and byte hashes.
- Synchronized the title worker's fixed close/live handoff: `monitor-meta-room_1x.png` / `_2x.png`, presentation texture keys, and exact 1x aperture `{190,107,900,506}`.
- Added a focused Vitest contract before generating the manifest; the initial red run is recorded during execution.

## CP-03 — Deterministic Blender scene and render batch

- Built one isolated retro-future monitor and shallow console in a dark architectural observation room with no additional furniture or characters.
- Rendered three fixed camera stops and both `live` / `black` material states at native 2x, then generated deterministic premultiplied-alpha box-downsampled 1x derivatives.
- Calibrated the actual screen plane projection to the title aperture with maximum 1x error `0.000159000px`.
- Preserved one 50 mm camera, one target, and screen-normal distances `[6.339987, 9.82698, 16.166967]`.

## CP-04 — Runtime package and build-time verification

- Manifest: `C:\Workspace\LLM_Corpora\public\assets\runtime\monitor-meta\r01\monitor-meta-r01.manifest.json`
- Technical validation: `C:\Workspace\LLM_Corpora\public\assets\runtime\monitor-meta\r01\monitor-meta-r01.technical-validation.json`
- Source blend: `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\monitor-meta-r01\monitor-meta-r01.blend`
- Manifest SHA-256: `C0BE488E8D52A41E6C5A11579CAF0D618A975EC2089F4C29AA971CE69C338133`
- Technical-validation SHA-256: `11957019BA1EEEA7C35C5ED552E537CAE46657B8D4C4DE62D8B21B9ED9D193F1`
- Current source blend SHA-256: `43EF81419159B23C303B7715DF0944A9A8CF174B3ABE003266EA7FA1D49475E4`
- Build-time result: `pass` (18/18 checks).

## CP-05 — Independent verification and visual correction

- The first visual review exposed a thin full-face frame plate in front of the authored screen plane. It made the live image look lit but left a gray reflective surface after power-off, violating the aperture contract.
- Removed that occluding plate, retained only four bezel rails outside the measured aperture, changed the black signal material to pure unlit black, and regenerated the complete batch.
- Visual inspection passed for close live/black, mid live, and room-wide live/black: the monitor remains the only focal object, the three stops form one natural dolly, and power-off is visually distinct without introducing a new accent palette.
- Independent Blender verifier: `pass`; 3 views, 12 representations, aperture error `0.000159px`, no errors.
- Focused Vitest contract: 1 file / 4 tests `pass`.
- Determinism replay: a second clean Blender 5.1.1 regeneration reproduced all 12 runtime PNG SHA-256 hashes and the manifest SHA-256 byte-for-byte. Blender's editable `.blend` container hash is recorded for the current handoff but is not treated as a stable runtime-byte contract.

## Historical runtime usage handoff (superseded by CP-09 room and timing authority)

- Title live 1x: `/assets/runtime/monitor-meta/r01/monitor-meta-room_1x.png`, key `llm.presentation::monitor-meta/room::monitor-meta-r01::1x`.
- Title live 2x: `/assets/runtime/monitor-meta/r01/monitor-meta-room_2x.png`, key `llm.presentation::monitor-meta/room::monitor-meta-r01::2x`, display scale `0.5`.
- Exact title aperture: `{x:190,y:107,width:900,height:506}`, quad `[[190,107],[1090,107],[1090,613],[190,613]]`, center `(640,360)`.
- UI, static, scanlines, and chromatic drift clip to `screenRect1x`; title controls stay in the per-view `safeAreaRect1x`.
- Title entry uses the close/live monitor → full-screen in-game threshold. Ending uses in-game → close/live → mid/live → wide/live → wide/black.

## CP-06 — Phaser integration and browser QA

- Boot는 manifest SHA-256을 검증하고 선택 해상도의 close/mid/wide × live/black 6개 bitmap을 모두 image+binary로 preload한 뒤 각 SHA와 `1280×720`/`2560×1440` source dimensions를 검증한다.
- 타이틀은 close/live 발광면 안에 Phaser Graphics/Text/Button과 52ms 절차적 static/scanline을 배치한다. 선택 가능한 모든 세이브 슬롯은 UI fade와 static surge 뒤 약 1.12초 monitor-threshold 진입을 거쳐 Office/UI를 시작한다.
- 엔딩은 현재 시설의 visual-only 대상만 하나씩 소거하고 domain 배치를 유지한다. close/mid/wide live를 교차 페이드하고 authored wide/black으로 hard cut한 뒤에만 `ending/complete`를 호출하고 타이틀로 돌아간다.
- 1280×720 브라우저에서 1×/2× 타이틀, 옵션 재적재, 세이브 슬롯 화면과 진입 중 full-screen static threshold를 확인했다. 겹침·잘림과 console error/warning은 0건이다.
- first pass에는 음향과 skip을 넣지 않았다. 종료 구도는 세 개의 고정 Blender camera stop 사이 cross-fade이며, 정식 연속 3D camera render가 필요하면 후속 art pass로 확장한다.

## CP-07 — ending persistence and lifecycle audit

- 독립 감사에서 전원 종료 뒤 `completed` 상태가 선택 슬롯에 저장되지 않던 문제와 Office/UI Scene 재시작 때 외부 event listener가 누적되던 문제를 발견했다.
- 선택 slot/repository에 결합된 Office runtime이 연출 전 `ending` snapshot과 전원 종료 후 `completed` snapshot을 canonical domain state로 저장한다. 저장 성공 전에 연출 또는 타이틀 전환을 진행하지 않고, 실패하면 상태 보호 안내와 재시도를 제공한다.
- Scene shutdown은 명명된 `facility-select`, `placement-select`, `office-selection` handler를 해제한다. 비동기 저장은 실행별 monotonic token을 검사해 이전 Scene run의 늦은 완료가 새 run에 침투하지 못한다.
- 첫 저장 실패→재시도 성공, completed 저장 실패→명령 중복 없이 snapshot 재시도, stale run callback 차단을 TDD로 검증했다.
- 최종 독립 재감사는 P0/P1/P2 없음으로 PASS했다. 전체 61 files / 341 tests, TypeScript `--noEmit`, Vite production build, `git diff --check`가 PASS했다.
- 전체 autosave 정책은 여전히 별도 미정 사항이며, 이번 checkpoint는 확정된 특이점 ending/completed 두 저장 경계만 구현한다.

## CP-08 — user-directed continuous bezel correction

- 사용자 시각 검수에서 close 화면 주변의 독립 bevel rail 네 개가 만나는 모서리가 안쪽으로 계단처럼 꺾여 보이는 문제가 확인됐다.
- `Bezel_Top_Rail`, `Bezel_Bottom_Rail`, `Bezel_L_Rail`, `Bezel_R_Rail`을 제거하고, 네 모서리를 한 평면에서 공유하는 단일 `Bezel_Continuous_Rail` mesh로 교체했다. 새 구조는 16 vertices / 16 quad faces / 1 connected component / modifier 0개이며 rail 폭 `0.12`, 깊이 `0.035`, center Y `-0.458`을 사용한다.
- inner bounds는 화면 평면과 동일한 `[-1.6, 1.6] × [1.820444444, 3.619555556]`에 고정했다. manifest `bezelGeometry`, runtime strict parser, build-time `singleContinuousBezelRail`, 저장된 blend를 다시 여는 독립 verifier가 이 구조를 함께 잠근다.
- 전체 3 views × live/black × 1x/2x = 12 PNG, manifest, technical validation, `.blend`를 Blender 5.1.1 headless 생성기로 다시 만들었다. ImageGen은 사용하지 않았다.
- exact aperture `{x:190,y:107,width:900,height:506}`와 측정 오차 `0.000159px`, camera distances `[6.339987, 9.82698, 16.166967]`, 고정 키/URL, power-off screen/LED 정렬은 유지됐다.
- Manifest SHA-256: `C5859458F7C7D89925545F7D01688E784DAFD5B42D85E8C2229404B2D1E19731`
- Technical-validation SHA-256: `ABA675E67B90E6607F3DC040F56F8DF8CFC229EF8013D14CACCB0A892159F1FE`
- Source blend SHA-256: `97AAAED2105DFE4B1A6D47734C570797923F5EC53BBF516096E3FEBACD5C3C79`
- Build-time validation: `pass` (19/19). Independent Blender verifier: `pass` (3 views, 12 representations, zero errors). Focused Vitest: generator contract 5/5 and runtime package 3/3 `pass`. TypeScript `--noEmit`: `pass`.
- 시각 검수: close live/black에서 네 inner/outer corner가 직선으로 연속되고, mid live와 room-wide black에서도 동일한 frame silhouette 및 power-off 정렬이 유지됨을 확인했다.

## CP-09 — historical nighttime home-office replacement and ending pacing lock (superseded by CP-12)

- The user explicitly replaced the former `dark architectural observation room / isolated monitor / no additional furniture` authority in full. CP-03 and CP-05 remain historical production evidence only and no longer describe the approved meta-space.
- At CP-09, title and ending shared one recognizable nighttime residential home-office scene. The same physical retro-future monitor, exact close aperture `{x:190,y:107,width:900,height:506}`, continuous bezel, `live`/`black` alignment, and deterministic `monitor-close → monitor-mid → room-wide` path remained authoritative and are still preserved independently of the superseded nighttime setting.
- At CP-09, the `room-wide` first reveal had to read as a home office without explanation. Required first-pass core cues were the residential desk, keyboard, and empty office chair, plus only enough domestic context selected from a mug, task lamp, bookshelf, plant, or curtained nighttime window to make the room immediately recognizable. The example set was not a requirement to densely place every prop; no higher-observer character, logo, or readable prop text was shown.
- The empty chair and lived-in desk imply that the player's omniscient view is itself inside a computer environment watched or used by an unseen observer one level above. This preserves the recursive observer concept without depicting that observer literally.
- Recognition, silhouette, restrained domestic lighting, and asset fit are the completion boundary. Fine micro-materials, dense decor, exact reference matching, and extra cinematic polish remain a later art pass rather than a condition for this replacement.
- At CP-09, runtime pacing was: UI exit `700ms`; each deterministic dismissal target `700ms`, fully sequential with zero overlap; close/static fade-in `1200ms`; close→mid `1600ms`; mid→wide `2200ms`; instantaneous hard power cut; black-screen/home-office hold `900ms`; full ending-scene fade-out `1500ms`; main-title fade-in `1500ms`.
- At CP-09, the normal-completion snapshot was persisted only after the hard power cut and `900ms` hold. The `1500ms` ending fade-out and `1500ms` title fade-in began only after persistence succeeded; failure kept the protected completion snapshot retry path and blocked title navigation.
- At CP-09, for `N` dismissal targets, fixed visual duration through completed title fade-in was `9600ms + 700ms × N`, excluding persistence wait time. Replaying an `ending` slot restarted that deterministic sequence from the UI exit.
- Every pre-CP-09 raster, manifest, validation, and `.blend` hash in this log is historical until the home-office batch is regenerated, hash-synchronized, independently verified, and checked for 1×/2× runtime alignment.

## CP-10 — historical new-game `home` visual continuity (superseded in lighting/composition by CP-12)

- At CP-10, the user clarified that `room-wide` must not be a generic or bookshelf-led home office. That checkpoint superseded only CP-09's generic cue priority at the time; CP-12 later superseded its shared-nighttime rule while preserving the recursive observer, no visible person/readable text, physical monitor, deterministic camera path, timings, power-off, and persistence boundaries.
- At CP-10, visual authority was the new-game `home` pairing in `InitialGameContent.ts`: fixed `home-personal-pc-desk` at `{x:0,y:0}`, orientation `o000`, adjacent to fixed `home-compact-rack` at `{x:0,y:2}`, orientation `o000`.
- Form authority at that checkpoint was the `personal-pc-desk-r02` runtime representation and accepted compact-rack `c3-b-r01p02` runtime representation. The meta scene could reinterpret their isometric proportions for a physical perspective room and did not have to duplicate exact pixels, grid spacing, or mesh geometry.
- The CP-10 `room-wide` acceptance silhouette was a narrow personal-computer desk with side tower and empty chair beside an immediately adjacent, visibly taller steel-blue/graphite compact rack. The rack kept the framed-stack character rather than reading as a generic cabinet or bookshelf.
- Mug, lamp, plant, rug, curtained night window, and any bookshelf were secondary residential context at CP-10. They could not displace the desk↔rack relationship as the composition's primary home-continuity cue.
- CP-10 required regeneration of home-office assets, manifest semantics, hashes, validation evidence, and 1×/2× visual inspection; the superseded generic-home-office render could not be recorded as final replacement evidence.

## CP-11 — historical post-CP10 nighttime regeneration and verification (superseded by CP-12)

- Regenerated the full 3 views × `live`/`black` × 1×/2× = 12-representation batch from factory-startup Blender after the starter-home continuity lock. The intermediate generic-home-office render is not approval evidence.
- The CP-11 manifest published `setting=nighttime-residential-home-office`, `room-wide.narrativeRole=starter-home-workstation-reveal`, fixed items `home-personal-pc-desk:o000@(0,0)` and `home-compact-rack:o000@(0,2)`, form packages `personal-pc-desk-r02` and `compact-rack-c3-b-r01p02`, and `real-world-counterpart-not-exact-copy` interpretation.
- Manifest SHA-256: `07F0C789B7B6A1180C622E7E4A48E8F875F7916145C49B7CD1ABB28B3CED885D`.
- Technical-validation SHA-256: `58E03EE6943C71B558D44168E62DD6A7DD37C5EA09183BFDBBD73989EAEFE315`.
- Source blend SHA-256: `7537BDF195619CEA8AB591A33CCD39EE52871DBB1B77569C34DADC9A408663DC`.
- Build validation passed 25/25. Independent Blender verification passed for 3 views / 12 representations with maximum aperture error `0.000159px`. The full test suite passed 445/445, and the production build passed.
- This was first-pass integrated evidence for the nighttime runtime-continuity replacement, not final art approval. Its hashes are historical after CP-12 and cannot approve the current bright-warm package.

## CP-12 — historical user-confirmed bright-warm starter-`home` replacement and final evidence (superseded by CP-13)

- The user fully replaced CP-09/CP-10's nighttime/nocturnal lighting and generic-real-world-home reading. CP-12 authority was a bright, warm physical perspective expansion of the game's starter `home` office: cream panels, light wood/tile floor, sage accents, and the recognizable fixed PC-desk + compact-rack relationship. It did not read as an unrelated generic household interior, and this room-language authority remains preserved by CP-13.
- The final authored `room-wide` camera composition locks the compact rack screen-left of the workstation. The rack is materially taller and larger than the workstation's desktop tower; the narrow desk and empty chair retain believable human scale. Exact isometric pixels, grid spacing, and mesh geometry are not copied.
- The physical monitor, continuous close aperture, `live`/`black` alignment, deterministic `monitor-close → monitor-mid → room-wide` path, hard power cut, unseen recursive observer, no visible higher-observer character, no logo/readable prop text, and non-persistent meta-space boundary remain unchanged.
- Recognition-supporting residential decor is allowed. Broad composition, relative scale, and bright-warm lighting take priority; decor cannot displace or occlude the desk↔rack continuity silhouette.
- Do not repeatedly tune transparency or object overlaps at the one-pixel level. Pixel-level correction is required only when the fixed screen aperture or a mandatory silhouette/occlusion contract is broken. Premium micro-material and extra cinematic polish are not completion requirements for this pass.
- CP-12 runtime pacing was UI exit `700ms`; each deterministic dismissal target `700ms`, fully sequential with zero overlap; close/static fade-in `1200ms`; close→mid `1600ms`; mid→wide `2200ms`; instantaneous hard power cut; powered-off hold `900ms`; full ending-scene fade-out `1500ms`; and main-title fade-in `1500ms`.
- At CP-12, the normal-completion snapshot remained protected until after the hard power cut and `900ms` hold. Both `1500ms` fades remained blocked until persistence succeeded; replay of an `ending` slot restarted the same deterministic sequence from UI exit.
- CP-11 manifest, validation, blend, and test evidence remains historical. The finalized CP-12 package was regenerated and hash-synchronized from the bright-warm authority across the complete 3-view × `live`/`black` × 1×/2× = 12-representation batch.
- Manifest SHA-256: `10F391D9DE9210751041F8A89E9A6A6207FDAB12D0926A4C3220ADA1C8EA444A`.
- Technical-validation SHA-256: `A2E30EE9E91FD08F082F1948DFEC5D4967C80AA935A79329B27B6C3CFCC46470`.
- Source blend SHA-256: `D18402FB1C5098E189C125494D9D88D782A2D60301D1448129B3EEC3BE218D5A`.
- Build validation passed 25/25. Independent Blender verification passed for 3 views / 12 representations with maximum aperture error `0.000331px`. Focused generator contract passed 6/6, focused runtime package passed 3/3, the full test suite passed 448/448, and the production build passed.
- This is historical approval evidence for the CP-12 bright-warm starter-`home` first pass. CP-13 preserves its room-language authority but supersedes its rack height, timing, hashes, and final validation evidence. Premium micro-material and extra cinematic polish remain outside the required completion boundary and are not implied by this approval.

## CP-13 — user-approved taller rack and approximately 30-second ending (asset-current; runtime timing superseded)

- Date: 2026-08-17.
- The user approved retaining UI exit `700ms` and each deterministic dismissal target `700ms`, fully sequential with zero overlap, while lengthening the monitor and title sequence to close/static fade-in `3000ms`, close→mid `4000ms`, mid→wide `6000ms`, instantaneous hard power cut, powered-off hold `2000ms`, full ending-scene fade-out `3000ms`, and main-title fade-in `3000ms`.
- No separate `room-wide/live` hold is added. For `N` dismissal targets, fixed visual duration through completed title fade-in is `21700ms + 700ms × N`, excluding asynchronous persistence wait time; 12 targets produce `30100ms`.
- The normal-completion snapshot remains protected until the `2000ms` powered-off hold ends. Both `3000ms` fades remain blocked until persistence succeeds, and replay of an `ending` slot restarts the same deterministic sequence from UI exit.
- The compact rack retains its floor contact, width, depth, and screen-left position. Every vertical rack component scales from total height `1.42` to `1.846`, exactly `1.3×`. Broad acceptance ratios are `rack height / desktop-tower height ∈ [2.2, 2.9]` and `rack top / monitor top ∈ [1.15, 1.45]`.
- This correction does not change camera, decor, or pixel-level fine-tuning. CP-12's bright-warm starter-`home` room language, human-scale desk/chair, physical monitor, aperture, deterministic three-stop path, live/black alignment, recursive-observer narrative, and persistence boundary otherwise remain authoritative.
- Manifest SHA-256: `A3E10791E897D7106D59DFBB96A17B847EB7F77FB9A08BD09879BCB64B923D2E`.
- Technical-validation SHA-256: `40E573B048558AED26EDF8BEE889F1AAFC4C3489923B462002F3A82F75BDD726`.
- Source blend SHA-256: `8A5BC7F48B996E38148F9151E05AA75D9C692C045F3EBB183D67DD3DB88B674A`.
- Validation passed: build validation 26/26; independent Blender verification for 3 views / 12 representations with maximum aperture error `0.000331px`; focused generator/tool contract 6/6; focused runtime package 3/3; TypeScript `--noEmit`; full test suite 78 files / 456 tests; production build; `git diff --check` exit 0 with line-ending warnings only; and live/black visual QA.

## 2026-08-19 runtime-only ending continuity revision (current)

- The authored CP-13 monitor assets, aperture, camera stops, geometry, hashes, and validation evidence remain current; no Blender regeneration is required for this code-native timing and composition change.
- The `5000ms` singularity notice now overlaps person dismissal beginning at its `2500ms` midpoint. Runtime visits the active facility first and every remaining facility in display order, removes only people at `700ms` each, uses `300ms + 300ms` facility fades, and holds the final people-free office for `3000ms`.
- The monitor tail remains `5250ms` close/static fade-in, `7000ms` close→mid, `10500ms` mid→wide, instantaneous power cut, and `2000ms` powered-off hold before normal-completion persistence.
- After persistence, full-viewport procedural static fades in for `4000ms`, transfers into the enlarged title aperture, and remains clipped to that aperture during a `4000ms` zoom-out. Title UI and input stay disabled until zoom completion; UI then fades in for `1500ms`, enabling input only at the end.
- For `P` people across `F` visited facilities, the current fixed duration from singularity-notice start through completed title UI fade-in is `39750ms + 700ms × P + 600ms × max(F - 1, 0)`, excluding asynchronous persistence wait time.
