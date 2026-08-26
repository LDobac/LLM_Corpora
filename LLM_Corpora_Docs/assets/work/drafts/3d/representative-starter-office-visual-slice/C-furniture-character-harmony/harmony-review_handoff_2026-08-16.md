# 작업 C Handoff — 가구·캐릭터 조화 검증 R0

## 판정

- 내부 시각 판정: `PASS`
- Blocking: `0`
- R1 생성: `아니오`
- 판정 문자열: `FIRST-PASS VISUAL SLICE READY (task C harmony gate)`
- 사용자 승인: `대표 전체 장면의 통합 시각 게이트 대기`

이 판정은 사용자의 최신 결정에 따른 design anchor gate `GO` 범위다. 전체 production/runtime gate의 `NO-GO`를 해제하지 않으며, Phaser·catalog·SaveData·production material authority를 변경하지 않는다.

## Canonical 입력

- Master handoff
  - `C:\Workspace\LLM_Corpora_Docs\assets\work\preproduction-calibration\production-gate-master-handoff_2026-08-16.md`
  - SHA-256 `1235BAB8828C7FBCF403A757E8803FAFE4C442299484C864BDECFD9340EEEA02`
- Common Lookdev R2 canonical authority
  - `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\3d\common-lookdev-anchor\common-lookdev-anchor_r02c01.production-material-authority.yaml`
  - SHA-256 `6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928`
- 기준 main commit
  - `9182ad9e6097efe89f0bba9c8c21287b11f8b972`

과거 `2D1D289B38DFA8340938A981917ECFEB003F2ED81E552A640A01571DB389F115` YAML은 historical evidence일 뿐 이번 작업의 권위 입력으로 사용하지 않았다.

## 리뷰 장면과 제출물

- Blender locked-pixel 조합 장면
  - `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\representative-starter-office-visual-slice\C-furniture-character-harmony\harmony-review_r0.blend`
- actual 1x 조화 리뷰
  - `renders\harmony_r0_review_actual-1x.png`
- 투명 body / 별도 S2 metadata preview
  - `renders\harmony_r0_body_actual-1x.png`
  - `renders\harmony_r0_shadow-preview_actual-1x.png`
- 4x nearest-neighbor 확인
  - `renders\harmony_r0_review_4x-nearest.png`
- Blender 장면 렌더 확인
  - `renders\harmony-blend-preview_0001.png`
- actual 1x / 4x 직접 비교
  - `sheets\harmony_r0_actual-1x_vs_4x.png`
- 에셋 확대
  - `sheets\harmony_r0_asset-closeups.png`
- footprint overlay
  - `overlays\harmony_r0_footprint-overlay_actual-1x.png`
- origin/depth overlay
  - `overlays\harmony_r0_origin-depth-overlay_actual-1x.png`
- 배치 데이터 / 결과 / scene manifest / integrity validation
  - `data\harmony-layout_r0.json`
  - `data\harmony-validation_r0.json`
  - `data\harmony-scene-manifest_r0.json`
  - `data\harmony-integrity-validation_r0.json`
- 재생성·검증 스크립트
  - `scripts\make_harmony_review.ps1`
  - `scripts\build_harmony_scene.py`
  - `scripts\validate_harmony_review.ps1`

Blender 장면은 승인 geometry를 append해 다시 셰이딩한 장면이 아니라, 승인된 native 1x RGBA 결과를 64×32 좌표계에 배치한 inspectable locked-pixel review scene이다. 이 경계 덕분에 재질·AgX·조명 결과를 재해석하지 않고 실제 게임 픽셀 크기의 비례와 가독성만 검증한다.

## 사용 에셋

| 역할 | 승인 후보 / package | footprint | 사용한 actual 1x SHA-256 |
| --- | --- | --- | --- |
| 연구 좌석+배정 연구원 work | Bridge Bay selected r02 / `bridge-bay-r02p01` | 2×2 | `5D0B63844A27E0E23CCA7E05C7222428B465953CA55AA779A9DA07A7E84918A2` |
| 소파 | C1 r02 continuous A / `c1-r02p02` | 2×2 | `D67A4AECAB2081E1057F489D80DF7E33032C9CFE2711EB513068A9A906F13C13` |
| 커피머신 | C2-B portal frame / `c2-b-r01p02` | 1×1 | `FBF5F61B65CD6487F32C0DE6A88AB77B40F751F95ABA759800F8047077A303C2` |
| 컴팩트 랙 | C3-B framed stack / `c3-b-r01p02`, o000 | 1×1 | `1F3E9D0BECCF6B9C1D741E4AC1DF9E904D0FDC7B6D7BFFDA2665AFA30847C000` |

C2와 C3는 과거 visual-gate sheet의 추천 A가 아니라 사용자 승인 YAML의 selected candidate B를 사용했다. Bridge Bay 연구원은 workstation interaction rig의 work state이며 일반 idle/walk 캐릭터 권위로 확대 해석하지 않는다.

## 동결 규칙

- 64×32 tile, orthographic-isometric 2:1 기준
- common-camera-r1, AgX Medium High Contrast, common R2 light/material hierarchy가 bake된 승인 픽셀
- actual 1x에서는 모든 source canvas를 256×205 native 크기로 사용하고 rescale하지 않음
- footprint polygon, pixel-authoritative origin, depth anchor는 각 승인 runtime metadata 그대로 사용
- body RGBA는 투명 유지
- S2는 body에 bake하지 않고 별도 diagnostic preview로 유지
- Bridge Bay → C1 → C2 → C3의 승인 형상·색·명도 결과 변경 금지
- C3 gameplay orientation은 o000 유지

## 조화 평가

- 명도·색 위계: C1의 밝은 continuous cushion, C2의 portal recess, C3의 어두운 tall framed stack, Bridge Bay의 밝은 work surface와 연구원 피부/의복이 서로 다른 판독 단서를 제공한다.
- 크기: actual 1x visible height는 Bridge Bay+연구원 106 px, C1 112 px, C2 81 px, C3 100 px다. 80 px character reference와 비교했을 때 시설·가구 스케일이 명백히 붕괴하지 않는다.
- 1x 구별성: 2×2 저폭 C1, 1×1 저형 C2, 1×1 고형 C3, occupied Bridge Bay가 실루엣만으로 구별된다.
- 스타일 조화: 네 에셋 모두 동일한 cool blue-grey family, coarse bevel, broad material planes를 공유한다. 한 에셋만 과도하게 사실적이거나 장난감처럼 튀는 문제는 보이지 않는다.
- 배치: metadata footprint와 origin/depth overlay에서 타일 기준 이탈, visible asset 겹침, 중요한 요소의 완전 가림이 없다.

## 문제 분류

### Blocking

- 없음.

### Fine-tuning

- C1 cushion은 승인된 concrete-resin readability proxy다. 최종 fabric 표현은 후속 authority에서 결정한다.
- C2와 C3는 cool blue-grey 명도군을 공유한다. 현재 1x 실루엣은 구별되지만 전체 사무실의 바닥·벽 명도와 함께 다시 관찰한다.
- Bridge Bay 연구원의 하체·의자·어두운 desk support가 1x에서 조밀하게 합쳐진다. occupied workstation 판독은 유지되므로 대표 전체 장면 확인 뒤 pose/value polish 후보로 남긴다.

### Deferred

- C1/C2/C3 개별 production material assignment authority
- Bridge Bay 밖의 일반 연구원 idle/walk authority
- C1 production fabric preset, cable, emissive animation, micro-decoration, 세부 캐릭터 동작
- Phaser/runtime/catalog/SaveData 통합

## R0 → R1

- R0: 승인 native 1x 픽셀을 동일 64×32 좌표계에 최초 배치.
- R1: 만들지 않음. actual 1x에서 Blocking이 없어 사용자 지시의 반복 제한에 따라 수정 예산을 보존했다.

## 검증

- integrity validation: `24/24 PASS`
- canonical/master/main, 네 source pixel hash, 64×32, 768×432 actual 1x, body/shadow 분리, R1 미생성을 확인했다.
- Blender 5.1 background build 및 render 완료.
- 승인 원본, authority 파일, 게임 `src`, runtime/catalog/SaveData는 수정하지 않았다.

## 다음 양산 순서 제안

사용자 통합 시각 승인 뒤에도 먼저 locked anchor를 복제 기준으로 삼는다.

1. Bridge Bay+연구원 work 조합을 character/furniture scale 기준으로 유지한다.
2. C1 2×2 soft-furniture silhouette를 휴게 공간 기준으로 양산 검증한다.
3. C2 1×1 low service equipment로 작은 footprint의 1x detail 예산을 고정한다.
4. C3 1×1 tall equipment로 depth/occlusion과 높은 실루엣 기준을 고정한다.
5. full starter-office actual 1x에서 wall/floor 대비와 가림을 본 뒤 Fine-tuning만 회수한다.

이 순서는 visual production 순서이며 runtime 구현 허가가 아니다.

## 권위 주의

source thread ID, 과거 채팅, 임시 worktree 경로는 추적 정보일 뿐 권위가 아니다. 다음 작업자는 위 canonical 경로·SHA-256, main commit, 승인 후보 YAML과 locked source pixel hash로만 인수해야 한다.
