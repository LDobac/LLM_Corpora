# 작업 A — 대표 스타터 사무실 R0/R1 작업 메모

## 판정

`FIRST-PASS VISUAL SLICE READY`

- design-anchor gate: `GO`
- 전체 production/runtime gate: `NO-GO` 유지
- 최종 내부 revision: `R1` (반복 종료)
- 자동 검증: `24/24 PASS`
- production 게임 코드, catalog, SaveData, Phaser/runtime 변경: 없음

## 기준 검증

- 기준 main commit: `9182ad9e6097efe89f0bba9c8c21287b11f8b972` — 작업 시작 시 일치
- Master handoff: `C:\Workspace\LLM_Corpora_Docs\assets\work\preproduction-calibration\production-gate-master-handoff_2026-08-16.md`
  - SHA-256: `1235BAB8828C7FBCF403A757E8803FAFE4C442299484C864BDECFD9340EEEA02`
- canonical common material authority: `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\3d\common-lookdev-anchor\common-lookdev-anchor_r02c01.production-material-authority.yaml`
  - SHA-256: `6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928`
- historical `2D1D289B...F115` record는 사용하지 않았다.

## 사용한 승인 원본

원본은 수정하지 않고 `.blend` collection instance로 조합했다.

| 대상 | source `.blend` | source collection / 선택 | source SHA-256 |
| --- | --- | --- | --- |
| Bridge Bay + 연구원 | `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\integrated-research-workstation-tf\concept-b_bridge-bay-selected_r02.blend` | `TF_B_SELECTED_R02_SYSTEM` | `7E36FEB8DEC3E8996C1AF840DB2D793B61851E269816BAFEBB24CEC6D260C526` |
| C1 sofa | `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\furniture\c1-sofa-2x2\sofa_c1-r02_candidates.blend` | `C1_SOFA_CANONICAL`, approved A | `296A1142ACA9CCE7FEE579E9D7FB27171DBE7CC4EE3E459F48731489628DD80C` |
| C2 coffee machine | `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\c2-standalone-coffee-machine-1x1\coffee-machine_c2-r01_candidates.blend` | `C2_B_o000`, portal frame B | `441285BDD62469EB587731D837C607D5922DA02A67F25924B4505C9C8E7DA52B` |
| C3 compact rack | `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\c3-compact-rack-1x1\compact-rack_c3-r01_candidates.blend` | `C3_B_o000`, framed stack B | `60B26E6BB4EDE2407E4FB6176B144BC96B0EEA2538D73FF741A6B95467AADE88` |
| floor | `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\facilities\c4-starter-office-anchors\c4-a-floor\facility-floor_c4a-r01_candidates.blend` | `C4A_B_SINGLE_GEOMETRY` | `DD88D5F6A2AC8DF914CD3E14145D6180CF1F23F496E96F8FD9AD72C90073AF8D` |
| straight wall W1 | `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\facilities\c4-starter-office-anchors\c4-b-straight-wall\facility-wall_c4b-r01_candidates.blend` | `C4B_W1_O000_SINGLE_WALL_BODY_COMMON_WORLD_DEPTH` | `B0A378C1C80009E9909E2B86E2FB742BEBE6B5196FF9021F9880DC840A321D60` |
| inner corner K2 | `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\facilities\c4-starter-office-anchors\c4-c-inner-corner\facility-corner_c4c-r01_candidates.blend` | `C4C_K2_O000_SINGLE_BODY_COMMON_WORLD_DEPTH` | `4F3E17C1FD070EA14358B7CBFA25367DD2D50A658A6E203600A7BEC7564E3B03` |
| D1/N1/E1/CAP1 | `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\facilities\c4-starter-office-anchors\c4-p2-production-package-candidate\facility-package_c4p2-r01_projection.blend` | package projection collections, o000 | `C62B37198AC9D5D79855B4C35CBEC8D146B7A3B736FB37A653F5629DEE740055` |

## 구성과 동결 규칙

- 사무실 내부: `7×6` tiles, C4 floor B 42개
- 이동 에셋 배치:
  - C1 sofa A `2×2`: tile origin `(0, 3)`
  - Bridge Bay selected r02 + seated researcher `2×2`: `(4, 3)`
  - C2-B coffee machine `1×1`: `(1, 1)`
  - C3-B compact rack `1×1`, o000: `(5, 1)`
- 중앙 `2×2` 이상은 비어 있는 휴게/순환 동선으로 유지했다.
- 64×32 pixel basis와 approved common camera 방향을 유지했다. 512px 게임 화면 검토 canvas에 맞춰 ortho frustum을 정확히 2배 확장하여 타일 pixel density는 변하지 않는다. 이는 camera authority 변경이 아니라 representative review canvas 확장이다.
- Common R2 three-area rig, AgX Medium High Contrast, source material hierarchy와 source bevel을 유지했다.
- far boundary와 functional modules는 full height다.
- screen-front ordinary W1만 cutaway에서 `0.46 BU`로 표시한다.
- D1 door, N1 window, K2/E1 corners, CAP1 endcap은 cutaway에서도 원래 높이를 유지한다.
- D1은 닫힌 고정 시각 모듈이다.
- T/cross, door state, animation은 없다.
- beauty body는 transparent RGBA이며 architectural baked shadow가 없다. movable S2는 별도 transparent pass로 제출했다.

## R0 → R1

- R0 문제: 가장 가까운 전면 외부 코너/끝마감 배치가 cutaway에서 Bridge Bay+연구원의 주요 실루엣을 가렸다.
- R1 수정: 승인 geometry/material/height는 바꾸지 않고 D1/E1/CAP1의 경계 위치만 재배치했다.
  - D1: front run의 오른쪽으로 이동
  - E1: 오른쪽 외곽으로 이동
  - CAP1: far-left 끝으로 이동
- 결과: actual 1x에서 Bridge Bay+연구원, C1, C2, C3가 동시에 구별된다.
- R1 이후 추가 장면 수정은 하지 않는다.

## 문제 등급

### Blocking

- 없음.

### Fine-tuning

- CAP1의 far-left 연결 리듬은 승인된 전체 topology가 생긴 뒤 자연스러운 end-run으로 다시 배치할 수 있다.
- C1 pale cushion과 wall의 상대 명도는 실제 게임 UI/배경 위에서 한 번 더 확인한다.
- S2 pass는 원칙 확인용 진단 ellipse다. 최종 engine contact shadow falloff와 반경은 실제 게임에서 조정한다.
- actual 1x에서 C2/C3 전면 미세 디테일은 읽히지만, 장면 확대 시보다 대비가 약하므로 실제 UI 스케일에서 관찰한다.

### Deferred

- W1 `0.46 BU`의 pixel-authoritative production derivation/texture contract
- K2 segmented runtime parts와 복수 occlusion anchors
- accepted `FacilityVisualTopology`, stable instance ID, renderer ordering contract
- 개별 C1/C2/C3 production material assignment authority와 C1 fabric authority
- 문 개폐, T/cross, cable, glow animation, character motion, gameplay/runtime/catalog/SaveData

## 주요 결과 경로

- final Blender: `starter-office_R1.blend`
- final placement: `starter-office_R1.layout.json`
- facility placement: `starter-office_R1.facility-layout.json`
- full wall actual 1x: `starter-office_R1_full-wall_actual-1x.png`
- cutaway actual 1x: `starter-office_R1_cutaway_actual-1x.png`
- full/cutaway nearest 4x: `starter-office_R1_full-wall_nearest-4x.png`, `starter-office_R1_cutaway_nearest-4x.png`
- full vs cutaway: `starter-office_R1_full-vs-cutaway_actual-1x.png`
- asset closeups: `starter-office_R1_asset-closeups_nearest.png`
- footprint overlay: `starter-office_R1_footprint-overlay_actual-1x.png`
- origin/depth overlay: `starter-office_R1_origin-depth-overlay_actual-1x.png`
- separate S2: `starter-office_R1_S2-contact-shadow_separate_actual-1x.png`
- R0/R1: `starter-office_R0-R1_cutaway-direct-compare_actual-1x.png`
- validation and hashes: `starter-office_R1.validation.json`

source thread와 worktree는 권위가 아니다. 판단에는 위 canonical 경로, SHA-256, 승인 상태와 기준 main commit만 사용한다.
