# 대표 스타터 사무실 시설 통합 Blocking 수정 R2 Handoff — 2026-08-16

## 판정

- 시설 통합 수정 판정: `PASS`
- 기존 R1의 `Blocking 0` / `FIRST-PASS VISUAL SLICE READY`: 사용자 피드백으로 철회된 상태 유지
- 이번 R2의 시설 통합 Blocking: `0`
- 전체 대표 비주얼 슬라이스의 사용자 승인: `대기`
- 전체 production/runtime gate: 기존 `NO-GO` 유지
- revision: `R2` 한 번만 생성, R3 없음

R2는 사용자 표시 이미지의 빨간 네 영역 CAP1/N1/D1/E1을 바닥과 실제 wall run에 다시 결합한 정적 Blender 수정본이다. 승인 geometry, material, height, common camera/light/AgX 규칙은 변경하지 않았다.

## 권위 입력과 불변 hash

| 입력 | 경로 | SHA-256 |
| --- | --- | --- |
| Master handoff | `C:\Workspace\LLM_Corpora_Docs\assets\work\preproduction-calibration\production-gate-master-handoff_2026-08-16.md` | `1235BAB8828C7FBCF403A757E8803FAFE4C442299484C864BDECFD9340EEEA02` |
| Common Lookdev R2 canonical authority | `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\3d\common-lookdev-anchor\common-lookdev-anchor_r02c01.production-material-authority.yaml` | `6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928` |
| C4P2 projection source | `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\facilities\c4-starter-office-anchors\c4-p2-production-package-candidate\facility-package_c4p2-r01_projection.blend` | `C62B37198AC9D5D79855B4C35CBEC8D146B7A3B736FB37A653F5629DEE740055` |
| R1 diagnostic input | `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\representative-starter-office-visual-slice\A-office-scene\starter-office_R1.blend` | `1C60EBD8FFF4B64576DF072A29B13328B851321B224FC0C8A67B04CAE091704F` |

과거 `2D1D289B...F115` 재질 기록은 사용하지 않았다. 위 권위/source 파일은 수정하지 않았다.

## Blender 5.1 실측과 원인

`facility-source-measurements.json`은 projection source의 local/world bbox와 collection pivot을 Blender 5.1.1에서 직접 측정한 기록이다.

| 모듈 | projection source bbox Z | source bottom-align translation | R1 실제 bottom gap | R1 wall seam/run gap | 원인 |
| --- | --- | ---: | ---: | ---: | --- |
| D1 | `-0.81…0.81` | `+0.81` | `0.81 BU` | `0.275 BU` | R1 append 후 이미 bottom-based인 collection에 `+0.81`을 중복 적용하고 baked half-tile presentation center를 다시 더함 |
| N1 | `-0.81…0.81` | `+0.81` | `0.81 BU` | `0.275 BU` | D1과 동일; far W1 bay 중심선보다 뒤로 이격 |
| E1 | `-0.81…0.81` | `+0.81` | `0.81 BU` | XY bbox는 W1과 겹치나 수직 이격 | 실제 두 wall boundary에는 있었지만 전체 모듈이 바닥에서 떠 있었음 |
| CAP1 | `-0.81…0.81` | `+0.81` | `0.81 BU` | `0.300 BU` | far W1과 중복된 채 뒤로 이격되어 독립 판처럼 보임 |

핵심은 source `.blend` 자체에서는 `z=0.81`이 bottom-align이라는 점과 R1 합성 장면에서는 그렇지 않다는 점을 구분하는 것이다. R1에 append된 네 collection의 실제 bounds는 이미 `z=0…1.62`였으므로 instance `z=0.81`은 중복 상승이었다.

## R2 rigid transform 수정

| 모듈 | R1 translation | R2 translation | rotation | 추가 조립 처리 |
| --- | --- | --- | ---: | --- |
| D1 | `(5.5, 0.0, 0.81)` | `(5.0, -0.5, 0.0)` | `0°` | front W1 x=5 bay에 정확히 대체 배치; 좌우 W1과 연결 |
| N1 | `(3.5, 6.0, 0.81)` | `(3.0, 5.5, 0.0)` | `0°` | far W1 x=3 bay에 정확히 대체 배치; 좌우 W1과 연결 |
| E1 | `(7.0, 0.0, 0.81)` | `(7.0, 0.0, 0.0)` | `0°` | x=7/y=0 두 wall boundary의 실제 외부 코너 유지, 바닥 정렬 |
| CAP1 | `(0.0, 6.0, 0.81)` | `(0.0, 5.5, 0.0)` | `0°` | 중복 `FarY_W1_00` instance만 제거하고 CAP1을 far wall run의 첫 segment/실제 끝으로 사용 |

`FarY_W1_00` 제거는 source geometry 삭제나 재설계가 아니라 같은 자리를 중복 점유하던 대표 장면 instance 하나를 CAP1로 대체한 배치 수정이다.

## 연결 실측 결과

| 모듈 | bottom-to-floor | 연결 대상 | R2 seam gap |
| --- | ---: | --- | ---: |
| D1 | `0.000 BU` | `FrontY_W1_Full_04`, `FrontY_W1_Full_06` | 각각 `0.000 BU` |
| N1 | `0.000 BU` | `FarY_W1_02`, `FarY_W1_04` | 각각 `0.000 BU` |
| E1 | `0.000 BU` | `FrontY_W1_Full_06`, `FarX_W1_00` | 각각 `0.000 BU` |
| CAP1 | `0.000 BU` | `FarY_W1_01`, `FrontX_W1_Full_05` | 각각 `0.000 BU` |

검증 실패 조건은 isolated/floating silhouette, transparent seam hole, bottom gap, 인접 W1 bbox gap이다. 자동 연결 검증은 `12/12 PASS`, 전체 산출물/alpha/hash 검증은 `50/50 PASS`다.

## 동결 규칙

- 64×32 actual 1x, 승인 fixed 2:1 orthographic camera direction/pixel density
- common R2 3-area rig, AgX Medium High Contrast, 재질 위계
- 승인 source collection geometry/material/height 그대로 사용
- ordinary screen-front W1만 `0.46 BU` cutaway
- D1/N1/K2/E1/CAP1은 원높이 유지
- D1 고정 closed visual module
- far wall → interior → front wall 시각 순서
- transparent RGBA body와 separate S2 원칙
- T/십자, 문 상태, runtime topology는 만들지 않음

## 제출 파일

- R2 Blender: `starter-office_R2.blend` — SHA-256 `1FC971DC47AE1EB1B0EBA364B89DB40146751761794D10FCCEC0FC39D2A0CADF`
- cutaway actual 1x: `starter-office_R2_cutaway_actual-1x.png` — `E0BF7E11D33CD90ED27B8BC92614E8E0F76996901F48659374D8EC7FE1188334`
- full-wall actual 1x: `starter-office_R2_full-wall_actual-1x.png` — `E74D60FAA885C41BFAB2CB459B2266F6AA5A582FEFE0B040192C82CBD2976405`
- actual-derived nearest 4x: `starter-office_R2_cutaway_nearest-4x.png`, `starter-office_R2_full-wall_nearest-4x.png`
- full/cutaway: `starter-office_R2_full-vs-cutaway_actual-1x.png`
- R1→R2: `starter-office_R1-R2_cutaway-direct-comparison_actual-1x.png` — `8811B6DD7787949FEA178E8355046337E2A9F47D355F3D2828169F6718352BB4`
- 네 시설 확대: `starter-office_R2_four-facility-closeups.png` — `E2D11F8A45E1FA103A15CC78A15BCFEBEF1BF95D07CAF3CDAEDB505472B42666`
- R1 빨간 네 영역 진단: `starter-office_R1_four-module-diagnostic-overlay_actual-1x.png`, `starter-office_R1_four-module-overlay.json`
- footprint: `starter-office_R2_footprint-overlay_actual-1x.png`
- origin/depth: `starter-office_R2_origin-depth-overlay_actual-1x.png`
- facility connection: `starter-office_R2_facility-connection-overlay_actual-1x.png` — `0AC9F0EEF4916E508ECE2985FCCB04192FB460B3EC3C4B8117DF5270D9FA6E57`
- separate S2: `starter-office_R2_S2-contact-shadow_separate_actual-1x.png`, `starter-office_R2_S2-contact-shadow_separate_nearest-4x.png`
- placement/validation: `starter-office_R2.facility-layout.json`, `starter-office_R2.validation.json`, `starter-office_R2.output-validation.json`
- source measurement/R1 diagnosis: `facility-source-measurements.json`, `starter-office_R1_facility-diagnosis.json`
- reproducibility scripts: `measure_facility_sources.py`, `diagnose_r1_scene.py`, `build_r2_correction.py`, `make_review_outputs.py`, `validate_r2_outputs.py`

## 문제 분류

### Blocking

- 없음. 네 표시 영역은 actual 1x에서 바닥 및 연속 wall run과 결합되어 고립·부유 silhouette가 해소됐다.

### Fine-tuning

- E1/CAP1 full-height silhouette는 cutaway의 낮은 인접 front W1과 큰 높이 차이를 계속 보인다. 이는 승인된 원높이 유지 규칙의 결과이며 geometry 문제로 재설계하지 않았다.
- CAP1 end post와 인접 wall의 작은 luma seam은 실제 게임 배경에서 관찰한다.
- 문 jamb와 cutaway top rail이 만나는 국소 명도 차이는 실제 UI 합성 후 관찰한다.
- movable S2 falloff는 기존 별도 진단 pass를 유지하며 runtime 단계로 미룬다.

### Deferred

- production `FacilityVisualTopology`, stable instance/depth/occlusion 계약
- W1 cutaway pixel authority, K2 segmented anchors
- 문 개폐/handedness/interaction
- T자·십자 접합
- Phaser loader/renderer, catalog/runtime 등록, SaveData/gameplay state
- 개별 재질 authority와 미세 bevel/shadow/fabric 조정

## 사용자 승인과 다음 순서

- 사용자 승인 결과: `R2 시각 게이트 대기`
- 다음 작업자는 사용자 승인 전 이 R2를 canonical authority나 production topology로 승격하지 않는다.
- 승인 후 시각 양산 순서: floor B → W1 반복 run → K2/E1/CAP1 연결부 → D1/N1 bay → C2 → C3 → C1 → Bridge Bay/character 재검증.

production 게임 코드, catalog, runtime, SaveData와 기존 A/B/C 결과 및 기존 통합 handoff는 수정하지 않았다. source thread, 과거 채팅, worktree 경로는 추적 정보일 뿐 권위가 아니다. 판단에는 canonical 경로, SHA-256, 승인 상태와 기준 main commit `9182ad9e6097efe89f0bba9c8c21287b11f8b972`만 사용한다.
