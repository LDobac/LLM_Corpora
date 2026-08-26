# C4-P1 최소 production-readiness 확장 실행 브리프 R01

## 상태

`기술 후보 제작 완료 · 자동 검증 합격 · scoped visual approved · 비생산 후보 제한 승인`

이 revision은 기존 승인 `C4-A floor B`, `C4-B wall W1`, `C4-C corner K2`, `C4-S1 L1`을 변경하지 않는다. 새 결과는 production asset이 아니라 cutaway/segmented ordering과 최소 기능·연결 모듈을 한 번에 판단하기 위한 비생산 후보다.

## 불변 입력

- 직교 2:1, `64×32px @1x`, `1 BU = 1 tile edge`
- W1 높이 `1.62 BU`, 두께 `0.18 BU`
- K2의 두 arm + `0.22 BU` square post 리듬
- L1의 상대 명도 계층과 common R2 scoped look 입력
- floor/base-surface, body/common-world-depth, engine shadow의 별도 경계
- 실제 pixel anchor와 `(Y, X, stableInstanceId)` 결정적 정렬

## 단일 비교 게이트

### 전면 벽과 segmented occlusion

- `F0`: full-height control. 기존 W1 높이를 네 방향 모두 보이는 대로 유지한 반례다.
- `F1`: 추천. 화면 전면 arm의 가시 높이만 `0.46 BU`로 낮추고 far arm은 `1.62 BU`로 유지한다.
- O000: 두 arm far, O180: 두 arm front, O090/O270: mixed far/front.
- mixed 방향은 `far segment → interior probe → front segment` 순서를 요구한다. K2 post는 하나 이상의 front arm이 있으면 front joint part에 귀속하는 후보 규칙을 쓴다.
- 이는 metadata/시각 후보이며 segmented runtime renderer를 구현하거나 승인하지 않는다.

### 최소 기능 모듈 후보

- `D1 door`: 중앙 clear opening `0.72×1.42 BU`, closed static leaf, frame face `0.06 BU`.
- `N1 window`: 중앙 clear width `0.62 BU`, sill/head `0.62/1.42 BU`, frame face `0.05 BU`, fixed frosted infill.
- 각 모듈은 동일 geometry의 neutral greybox와 common R2 scoped look만 비교한다.
- 위 수치는 모두 이번 시각 게이트 후보이며 승인된 제품/production 규격이 아니다.

### 최소 연결 형상 후보

- `E1 external corner`: W1 두께·높이와 K2 post 리듬을 따르는 two-arm + `0.22 BU` post 후보.
- `CAP1 wall end/cap`: W1 끝을 `0.22 BU` terminal cap으로 마감하는 후보.
- T/cross junction은 현재 대표 장면에서 필요성이 입증되지 않아 만들지 않는다.

## 승인 제외

- production material 또는 개별 시설 material assignment
- runtime/package/catalog/Phaser 등록과 segmented renderer 구현
- engine shadow 구현 또는 body/base PNG에 baked shadow 추가
- 전체 사무실, 추가 문·창 variant, T/cross junction
- 기존 C4 승인 geometry와 L1 authority의 변경

## 기술 검증 결과

- pure spec tests `10/10 pass`
- saved Blender scene tests `9/9 pass` (greybox/R2 module geometry identity 포함)
- alpha/canvas/scope/hash 자동 검사 `138/138 pass`
- 결정적 재생성 비교 `25/25 byte-identical`; render, metadata, semantic scene manifest, validation, 실제 1×/단일 gate review 시트 mismatch `0`
- `.blend` container byte는 Blender 저장 session에 따라 달라질 수 있어 object matrix/dimensions/mesh digest/material/camera를 기록한 byte-identical scene manifest를 semantic deterministic boundary로 사용한다.
- 기존 승인 authority C4-A B, C4-B W1, C4-C K2, C4-S1 L1의 SHA-256 불변 `4/4`; common R2 scoped authority도 별도 불변 확인
- 4×/1× RGBA 20개 모두 지정 캔버스, transparent corners, non-empty, no clipping 통과
- body/floor에 baked contact shadow 없음; engine shadow는 별도 경계로 유지

## 사용자 시각 질문

비교 시트의 추천안 `F1 + D1 + N1 + E1 + CAP1`을 다음 scoped 후보 세트로 승인할지 판단한다. 수정이 필요하면 cutaway 높이, 문, 창, external corner, CAP1 중 한 항목의 한 가지 변경만 지정한다.

## 사용자 결정 — 2026-08-15

- 사용자 응답: `C4-P1 추천안 승인`
- 승인 종류: production 승격이 아닌 **비생산 후보의 detached scoped visual approval**
- 승인 범위:
  - `F1` low-front cutaway의 front visible height 후보 `0.46 BU`
  - O090/O270의 `far segment → interior → front segment` 시각 ordering
  - K2 post의 `front-joint` 귀속 후보
  - `D1` door의 clear opening 후보 `0.72×1.42 BU`
  - `N1` window의 clear width `0.62 BU`, sill/head `0.62/1.42 BU` 후보
  - `E1` external corner과 `CAP1` wall end/cap의 비생산 시각 후보
- 승인 기록: `assets/work/approved/3d/facilities/c4-starter-office-anchors/c4-p1-production-readiness-gate/facility-readiness_c4p1-r01_recommended-set.scoped-visual-approval.yaml`
- 기존 C4-A B, C4-B W1, C4-C K2, C4-S1 L1과 C4-P1 Blender/렌더/geometry는 변경하지 않는다.
- production material, common R2 final authority, runtime/package/catalog/Phaser, segmented renderer, engine shadow 구현, full office, T/cross junction과 추가 variant는 승인되지 않았다.
