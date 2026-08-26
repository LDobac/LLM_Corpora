# C4-S1 대표 시설 slice 실행 브리프 R1

## 상태

`범위 승인 · L1 렌더 완료 · 기술 검증 합격 · 사용자 제한 시각 승인`

사용자 응답 `C4-S1 범위 승인`에 따라 승인된 C4-A B 바닥, C4-B W1 직선 벽, C4-C K2 내부 코너만 사용해 양산 전 느낌 확인용 비생산 slice 한 건을 제작한다. 신규 시설 모듈, runtime 코드, catalog 또는 production material은 만들거나 승격하지 않는다.

## 고정 조립

- C4-A B 바닥 `3×3`, 독립 타일 9개
- far/rear 경계의 C4-B W1 직선 벽 4개
- far/rear 두 축의 접합에 C4-C K2 O000 내부 코너 1개
- 2:1 직교, `64×32px @1x`, canvas `256×192px @1x`
- 바닥 `base-surface`, 벽·코너 `common-occludable-world-depth`, engine shadow는 별도이며 이번 L1에서는 렌더하지 않음

## L1 비생산 look 입력

- common R2 카메라, AgX Medium High Contrast와 translated 3-light rig
- floor top: R2 `molded_plastic_steel_blue`
- floor reveal와 K2 post: R2 `powder_coated_steel`
- W1과 K2 wall arms: R2 `concrete_resin`
- geometry/bevel 변경 없음

위 preset ID는 색·roughness 관계를 검토하기 위한 stress input일 뿐 production material 배정이 아니다.

## runtime 분리 계약

- base PNG: 9개 바닥 타일만 포함
- body PNG: W1 4개와 K2 1개만 포함
- composite PNG: 시각 검토용이며 단일 runtime sprite가 아님
- body와 base에 baked engine/contact shadow 없음
- body instance는 각자 origin, pixel depth anchor, stable instance ID를 보유
- K2는 O000에서 단일 order가 충분해도 두 wall-arm occlusion segment/anchor metadata를 보존
- O090/O270 visible-front-arm 반례와 segmented requirement는 해소하거나 승인한 것으로 보지 않음

## 기술 검증

- spec test `8/8 pass`
- saved-scene test `7/7 pass`
- 자동 seam/alpha/depth/pass 검사: `125/125 pass`
- 3×3 바닥 내부 seam 4개: 각각 `59` sample, minimum alpha `1.0`, alpha hole `0`
- W1 반복 seam 2개와 W1→K2 seam 2개: 각각 `19` sample, minimum alpha `1.0`, alpha hole `0`
- 네 wall seam의 최대 luma range: `0.018300653` linear
- 실제 1× base/body/composite: `256×192px`, transparent corner, zero-alpha RGB `0`, clipping 없음
- body pass 실내 바닥 sample alpha `0`; base pass 벽 중간 높이 sample alpha `0`
- K2 O000의 single depth anchor와 두 wall-arm segment anchor를 함께 기록
- 리뷰 시트는 Blender asset pass를 byte-identical 입력으로 받아 고정 font hash를 사용한 결정적 2D compositor로 합성한다.
- SHA-256 provenance: 기록 파일 `36`개, 재검산 mismatch `0`

## 시각 판단 기준

- 실제 1×에서 3×3 바닥 seam이 과도하거나 사라지지 않는가?
- W1 반복과 W1→K2 접속이 한 벽처럼 이어지는가?
- K2 post가 전체 코너에서 적절한 구조 리듬으로 보이는가?
- floor/wall/post의 L1 value hierarchy가 대표 시설 느낌 확인에 충분한가?
- base/body 분리 패널이 합성 결과의 구조를 명확히 설명하는가?

리뷰 시트: `assets/work/review/3d/facilities/c4-starter-office-anchors/c4-s1-representative-slice/facility-slice_c4s1-r01_L1-visual-gate.png`

## 사용자 결정 — 2026-08-15

- 사용자 응답: `C4-S1 L1 시각 승인`
- 승인 종류: 양산 전 느낌 확인용 **비생산 대표 시설 slice의 제한 시각 승인**
- 승인 범위: C4-A B `3×3` 바닥 타일링, C4-B W1 반복과 W1→K2 연결, C4-C K2 O000 코너 post 리듬, L1의 floor/wall/post 상대 명도 계층, base/body 분리 리뷰의 설명력
- 이 승인은 L1을 최소 C4 회귀 세트의 비생산 대표 시각 기준으로 보존한다.
- production material/common-look 최종 권위, runtime/package/catalog/Phaser 등록, engine shadow 구현, front-wall cutaway, segmented runtime part, 외부 코너·끝마감·문·창·T/십자 접합, 전체 사무실 및 추가 variant는 승인하지 않는다.
- C4-C O090/O270 visible-front-arm 조건의 single-depth-anchor 불충분성과 복수 occlusion anchor/segmented part 요구는 그대로 유지한다.
- 별도 사용자 범위 승인 전에는 다음 시설 에셋이나 확장 후보를 제작하지 않는다.
