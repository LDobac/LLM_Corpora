# 대표 스타터 사무실 1차 비주얼 슬라이스 Handoff — 2026-08-16

## 판정과 승인 상태

- 내부 판정: `FIRST-PASS VISUAL SLICE READY`
- Blocking: `0`
- design-anchor gate: `GO`
- 전체 production/runtime gate: `NO-GO` 유지
- 최종 대표 장면 revision: `R1` — 반복 종료
- 사용자 승인 결과: `통합 시각 게이트 대기`
- 기준 main commit: `9182ad9e6097efe89f0bba9c8c21287b11f8b972`

이 결과는 승인된 앵커를 한 실제 게임 크기 장면에 처음 함께 배치한 시각 검증물이다. 새로운 production authority, runtime topology, catalog 계약 또는 gameplay 규칙을 승인하지 않는다. 사용자가 이 장면을 승인하면 다음 시각 양산 단계의 비교 기준으로 사용하되, 기존 canonical authority를 대체하지 않는다.

## Canonical authority와 승인 입력

| 입력 | 경로 | SHA-256 |
| --- | --- | --- |
| Master handoff | `C:\Workspace\LLM_Corpora_Docs\assets\work\preproduction-calibration\production-gate-master-handoff_2026-08-16.md` | `1235BAB8828C7FBCF403A757E8803FAFE4C442299484C864BDECFD9340EEEA02` |
| Common Lookdev R2 canonical authority | `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\3d\common-lookdev-anchor\common-lookdev-anchor_r02c01.production-material-authority.yaml` | `6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928` |
| Bridge Bay active authority | `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\3d\integrated-research-workstation-tf\research-seat_bridge-bay-r02.authority-supersession.yaml` | `86330DC11DB2EAEDD81F98EDC0431589AD44837EB729618050BA11515B061F2B` |
| C1 continuous sofa A | `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\3d\furniture\c1-sofa-2x2\sofa_c1-r02.scoped-visual-approval.yaml` | `3D8E9223A1CF5A3D6199BD2B37B70353C126940792C955317EDF18B34780C0E3` |
| C2 portal-frame B | `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\3d\c2-standalone-coffee-machine-1x1\coffee-machine_c2-r01_B.scoped-visual-approval.yaml` | `E1622C50B2F671A1F0B08255CD60E430E15EAA5151E172CE536CCE5789DE80DD` |
| C3 framed-stack B | `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\3d\c3-compact-rack-1x1\compact-rack_c3-r01_B.scoped-visual-approval.yaml` | `4F6A7C592D3644CB834A2E76838F654E9227B37B11616377C11AAF7B332B8BA3` |
| C4 floor B | `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\3d\facilities\c4-starter-office-anchors\c4-a-floor\facility-floor_c4a-r01_B.scoped-visual-approval.yaml` | `244C61728B19F93E0CD8B8F8FE677D3185D9456E9B699B20892AD69A768BEF10` |
| C4 W1 straight wall | `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\3d\facilities\c4-starter-office-anchors\c4-b-straight-wall\facility-wall_c4b-r01_W1.scoped-visual-approval.yaml` | `757673BA8A939CBB9D1FEF8E7CBE71B8CDFD85DB556B65B91297F5398A1F3726` |
| C4 K2 inner corner | `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\3d\facilities\c4-starter-office-anchors\c4-c-inner-corner\facility-corner_c4c-r01_K2.scoped-visual-approval.yaml` | `1373D2B70DDD14A71ED6E41C3CF1B87A2E5D9F7210AD4878DB8995744C0D27F9` |
| C4 F1/D1/N1/E1/CAP1 recommended set | `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\3d\facilities\c4-starter-office-anchors\c4-p1-production-readiness-gate\facility-readiness_c4p1-r01_recommended-set.scoped-visual-approval.yaml` | `9C06AC916C8AC41167294571E8AE608D937F57F69CCC4DB48D11D5786FBDA690` |
| C4 representative slice L1 | `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\3d\facilities\c4-starter-office-anchors\c4-s1-representative-slice\facility-slice_c4s1-r01_L1.scoped-visual-approval.yaml` | `AA3AF065C23D5F682DA0CCF1636BDEB31E240A0ED7E006191B0BECD86CDC9C1F` |

과거 `2D1D289B38DFA8340938A981917ECFEB003F2ED81E552A640A01571DB389F115` 재질 YAML은 historical evidence로만 보존하며 이번 결과의 권위 입력으로 사용하지 않았다.

## 대표 장면과 핵심 제출물

### 작업 A — 대표 사무실

- Blender R1: `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\representative-starter-office-visual-slice\A-office-scene\starter-office_R1.blend`
  - SHA-256 `1C60EBD8FFF4B64576DF072A29B13328B851321B224FC0C8A67B04CAE091704F`
- actual 1x cutaway: `A-office-scene\starter-office_R1_cutaway_actual-1x.png`
  - SHA-256 `B9DF619382134FF246590F7CD67CD2688E487A68F28D36906916D62DFDC23484`
- actual 1x full wall: `A-office-scene\starter-office_R1_full-wall_actual-1x.png`
  - SHA-256 `9910A465038618F669E10D218E56617700A980AF1B2C0973AB7A1CF588EEE5A2`
- actual 1x full/cutaway direct comparison: `A-office-scene\starter-office_R1_full-vs-cutaway_actual-1x.png`
- nearest 4x: `A-office-scene\starter-office_R1_full-wall_nearest-4x.png`, `A-office-scene\starter-office_R1_cutaway_nearest-4x.png`
- asset close-ups: `A-office-scene\starter-office_R1_asset-closeups_nearest.png`
- footprint overlay: `A-office-scene\starter-office_R1_footprint-overlay_actual-1x.png`
- origin/depth overlay: `A-office-scene\starter-office_R1_origin-depth-overlay_actual-1x.png`
- separate S2 pass: `A-office-scene\starter-office_R1_S2-contact-shadow_separate_actual-1x.png`
- R0/R1 direct comparison: `A-office-scene\starter-office_R0-R1_cutaway-direct-compare_actual-1x.png`
- movable placement data: `A-office-scene\starter-office_R1.layout.json`
- facility placement data: `A-office-scene\starter-office_R1.facility-layout.json`
- validation: `A-office-scene\starter-office_R1.validation.json` — `24/24 PASS`
- detailed work notes: `A-office-scene\WORK_NOTES.md`

대표 body 출력은 actual 1x `512×320`, 확대 출력은 `2048×1280`이다. RGBA 모서리 alpha는 0이며, body와 S2 진단 pass는 분리되어 있다.

### 작업 B — 시설 조합

- Blender R1: `B-facility-combination\facility-combination_c4-design-slice_R1.blend`
  - SHA-256 `EF6DCC5DEFC9D92441FCBF62157825A45E328D7117F1444C5202B94253C9D9C7`
- full/cutaway 직접 비교: `B-facility-combination\renders\facility-combination_c4-design-slice_R1_direct-comparison-sheet.png`
  - SHA-256 `4559EF83DF97DE6DD7160B2A2DDCE124E3761D0A46F467D0BF87CFD115B292D8`
- full, cutaway, footprint, origin/depth/order actual 1x와 4x: `B-facility-combination\renders\`
- layout/manifest/validation: `B-facility-combination\data\`
- validation: `45/45 PASS`
- detailed note: `B-facility-combination\facility-combination_R1-validation-note.md`

R1 actual 1x full/cutaway 차이는 `8,399 px`, 화면의 `10.67%`다. ordinary front W1만 `1.62 BU → 0.46 BU`로 바뀌며 D1/N1/K2/E1/CAP1은 원래 높이를 유지한다.

### 작업 C — 가구·캐릭터 조화

- Blender locked-pixel review R0: `C-furniture-character-harmony\harmony-review_r0.blend`
  - SHA-256 `8E01B5AD8FF7F6C147B58E39E6491B15DA262157477774B296265665D343EBA0`
- actual 1x / nearest 4x: `C-furniture-character-harmony\sheets\harmony_r0_actual-1x_vs_4x.png`
- asset close-ups: `C-furniture-character-harmony\sheets\harmony_r0_asset-closeups.png`
- footprint/origin-depth overlays: `C-furniture-character-harmony\overlays\`
- body와 separate S2 preview: `C-furniture-character-harmony\renders\`
- validation: `C-furniture-character-harmony\data\harmony-integrity-validation_r0.json` — `24/24 PASS`
- detailed handoff: `C-furniture-character-harmony\harmony-review_handoff_2026-08-16.md`

C는 승인된 native actual 1x pixel을 rescale하지 않고 64×32 좌표계에 합성해 비례·실루엣·명도 조화를 검증했다. Blocking이 없어 R1을 만들지 않았다.

## 사용 에셋과 배치

대표 사무실은 7×6 floor tile을 사용한다.

| 에셋 | 승인 선택 | footprint | R1 tile origin |
| --- | --- | --- | --- |
| Bridge Bay + seated researcher | selected r02, o000 | 2×2 | `(4, 3)` |
| C1 sofa | continuous A r02, o000 | 2×2 | `(0, 3)` |
| C2 coffee machine | portal-frame B, o000 | 1×1 | `(1, 1)` |
| C3 compact rack | framed-stack B, o000 | 1×1 | `(5, 1)` |

시설은 floor B, W1, K2, D1, N1, E1, CAP1을 사용한다. 중앙에는 비어 있는 휴게·순환 공간을 남겼고 T자·십자 접합은 만들지 않았다.

## 동결한 시각 규칙

- 64×32 tile과 2:1 orthographic-isometric basis
- approved common camera direction과 actual 1x pixel density
- Common R2 three-area light rig, AgX Medium High Contrast, material/value hierarchy
- Common B1/B2/B3 bevel 범위와 source asset bevel
- Bridge Bay + seated researcher scale를 캐릭터/작업 좌석 기준으로 사용
- C1 2×2, C2 1×1, C3 1×1 footprint
- floor B, W1, K2, D1, N1, E1, CAP1 승인 형상
- far wall → interior → front wall의 시각 순서
- screen-front ordinary W1만 0.46 BU cutaway
- door/window/corner/endcap 원래 높이 유지
- D1 closed fixed visual module, door state 없음
- transparent body RGBA, shadow baked into body 금지, S2 별도
- actual 1x 가독성을 수정 우선순위로 사용

## R0 → R1

### 대표 사무실 A

R0에서는 전면 D1/E1/CAP1 배치가 Bridge Bay와 C3 주변의 중요 실루엣을 겹쳤다. R1은 승인 형상·재질·높이를 변경하지 않고 D1/E1/CAP1의 경계 위치만 옮겨 actual 1x에서 Bridge Bay, C1, C2, C3가 동시에 구별되게 했다.

### 시설 B

R0에서는 ordinary front W1의 full/cut 차이가 화면 가장자리와 full-height 예외 모듈 뒤에 묻혔다. R1은 W1/E1/CAP1의 rigid 배치와 프레이밍만 보정했고, 기존 R1 이미지를 사용한 직접 비교 시트에 동일 영역을 표시했다.

### 조화 C

R0에서 Blocking이 없어 R1을 만들지 않았다.

## 문제 분류

### Blocking

- 없음.

### Fine-tuning

- CAP1 far-left 연결 리듬과 시설 화면 가장자리 여백
- C1 pale cushion과 wall의 실제 게임 배경 위 상대 명도
- C1 cushion의 최종 fabric 표현
- C2/C3 cool blue-grey 명도 분리의 실제 UI 배경 재확인
- Bridge Bay 연구원 하체·의자·dark desk support의 actual 1x 밀집
- 특수 full-height 모듈이 특정 프레이밍에서 만드는 국소 가림
- engine S2 contact shadow의 최종 반경과 falloff
- 작은 벽 이음 luma, 미세 bevel, 장식·케이블·발광은 후속 관찰

### Deferred

- canonical `FacilityVisualTopology`
- W1 0.46 BU의 pixel-authoritative production representation 또는 deterministic runtime derivation contract
- K2 segmented parts와 복수 anchor/occlusion runtime contract
- 개별 C1/C2/C3 production material assignment와 C1 fabric authority
- Bridge Bay 밖 일반 연구원 idle/walk authority와 세부 동작
- door opening/handedness/interaction
- T자·십자 접합
- Phaser loader/renderer, catalog/runtime 등록, SaveData, gameplay state

## 다음 작업자의 시각 에셋 양산 순서

사용자 통합 시각 승인 뒤 다음 순서를 권장한다. 이는 visual production 순서이며 runtime 구현 허가가 아니다.

1. 이 R1 장면을 scale/value/occlusion 비교 장면으로 보존하고 canonical authority와 혼동하지 않는다.
2. floor B → W1 → K2/E1/CAP1 → D1/N1 순서로 시설 모듈의 반복 배치 시트를 만든다. T자·십자는 계속 제외한다.
3. C2 1×1을 기준으로 service/utility 소형 장비의 actual 1x detail budget을 고정한다.
4. C3 1×1을 기준으로 tall equipment의 depth/occlusion과 높은 실루엣을 검증한다.
5. C1 2×2를 기준으로 lounge/soft-furniture 계열의 폭·높이·여백을 검증한다.
6. Bridge Bay + 80 px researcher를 기준으로 workstation 계열과 캐릭터 접촉 장면을 검증한다.
7. 각 소규모 batch 뒤 이 대표 사무실에 다시 배치해 Blocking만 회수하고, 미세 재질·베벨·shadow는 Fine-tuning 목록으로 보낸다.

## 검증과 변경 경계

- A independent validation: `24/24 PASS`
- B Blender-scene validation: `45/45 PASS`
- C independent integrity validation: `24/24 PASS`
- 승인 authority/source hash: 작업 전후 동일
- `C:\Workspace\LLM_Corpora\src`의 production 코드, catalog, runtime, SaveData: 이 작업에서 수정하지 않음
- 원격 push: 수행하지 않음

최종 handoff 검산 시 main 작업 트리에는 이 작업이 만들지 않은 동시 변경 `src/scenes/UIScene.ts`와 untracked `.pnpm-store/`, `src/ui/DockButton.ts`, `src/ui/OverlaySurface.ts`, `src/ui/OverlayUiPresentation.ts`, `src/ui/OverlayUiPresentation.test.ts`, `src/ui/UiIcon.ts`, `src/ui/UiTheme.ts`가 존재했다. 이 비주얼 슬라이스는 해당 파일을 읽거나 수정하거나 되돌리지 않았다. 동시 작업 상태는 계속 변할 수 있으므로 이 목록은 authority나 clean-tree 선언이 아니다.

source thread ID, 과거 채팅, 임시 worktree 경로는 추적 정보일 뿐 권위가 아니다. 다음 작업자는 위 canonical 경로, SHA-256, 승인 상태와 기준 main commit으로만 인수해야 한다.
