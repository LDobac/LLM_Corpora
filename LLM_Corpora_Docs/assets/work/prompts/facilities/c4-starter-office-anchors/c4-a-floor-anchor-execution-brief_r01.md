# C4-A 1×1 바닥 앵커 실행 브리프 R1

## 상태와 승인 질문

`geometry greybox review 완료 · 후보 B 제한 승인`

이번 게이트는 1×1 바닥의 반복 seam 처리만 선택한다. production material, runtime package, catalog ID와 Phaser 등록은 승인 대상이 아니다.

## 권위 입력

- `assets/에셋_기술_규격.md`: 직교 2:1, 64×32, 1 BU/tile, 타일 origin `(0.5,0.5)`, transparent RGBA, no baked shadow
- `assets/work/preproduction-calibration/calibration-batch.yaml`: C4-A/B/C 최소 구성과 2×2 바닥 반복
- common-lookdev-anchor R2 scoped approval: 고정 카메라·AgX·3-light·alpha/shadow 분리 검증 입력만 사용
- 2026-08-15 runtime depth/shadow 사용자 결정: base surface 분리, 공용 world-depth, pixel anchor, `(Y,X,stable ID)`, S2 8-ring shadow

기존 C0·가구·캐릭터·runtime 계약 파일과 게임 코드는 수정하지 않는다.

## 고정 계약

- 바닥 top surface: `z=0`
- tile extent: 정확히 `1×1 BU` → `64×32px @1x`
- review canvas: `72×40px @1x`; tile origin `O=[36,20]`
- 진단 depth anchor: near vertex `A=[36,36]`
- near occlusion baselines: `[4,20]→[36,36]`, `[36,36]→[68,20]`
- 바닥은 base pass라 common occludable world-depth 정렬에 참여하지 않는다.
- engine shadow는 별도 pass이며 C4-A floor anchor에는 `shadow.enabled=false`다.

## 비교 후보

| 후보 | 유일한 변경 변수 | 수치 | 의도 |
| --- | --- | --- | --- |
| A | repeat seam treatment | inset `0`, drop `0` | 맞댐 반복으로 하나의 연속 바닥처럼 보임 |
| B | repeat seam treatment | inset `0.018 BU`, underlay drop `0.012 BU` | 1×에서 읽히는 미세 리빌과 불투명 seam underlay |

두 후보 모두 neutral technical greybox다. B의 수치는 승인 전 제안이며 밸런스/production 데이터가 아니다.

## 자동 검증

- Blender scene·script 재현성과 source SHA-256
- 고정 카메라 회전/ortho scale, 4× source basis `[128,-64]`, `[-128,-64]`
- 1× tile extent `64×32`, padded canvas, origin/depth/baseline 좌표
- 2×2 반복 world adjacency와 projected seam endpoint 일치
- RGBA, transparent corners, zero RGB at zero alpha, no clipping/bleed
- internal repeat seam의 alpha hole 0건
- no baked contact shadow, floor shadow disabled
- `approved`, `runtime`, catalog 경로 미생성

## 시각 판정

리뷰 시트에서 실제 1×와 4× nearest 확대를 함께 본다.

- A: 사무실 바닥이 지나치게 무구획으로 뭉치지 않는가?
- B: seam이 1×에서 읽히되 격자선이 지나치게 굵거나 장난감처럼 보이지 않는가?
- 두 후보 모두 2×2 반복에서 틈, 밝은 테두리 또는 alpha hole이 없는가?

사용자 응답 `B 승인`을 2026-08-15에 수신했다. 후보 B만 C4-B/C의 회귀 바닥으로 사용한다.

승인은 1×1 바닥 geometry와 micro-reveal 반복 seam에 한정한다. production material, runtime package, catalog ID, Phaser 등록과 engine shadow 구현은 승인 범위가 아니다.

## 생성·검증 결과

- Blender 5.1.1 결정적 생성 완료
- spec tests `7/7`, saved-scene tests `5/5`
- automatic technical validation `95/95 pass`
- A/B 모두 2×2 내부 seam alpha hole `0`
- A seam contrast `-0.001307189` linear: 시각적으로 연속면
- B seam contrast `0.052287579` linear: 1×/확대에서 읽히는 micro reveal
- 실제 origin `[36.000046,20.015129]`, 실제 diagnostic depth anchor `[36.000046,36.015126]`
- production/runtime/catalog 승격 `0건`

리뷰 시트: `assets/work/review/3d/facilities/c4-starter-office-anchors/c4-a-floor/facility-floor_c4a-r01_A-B-visual-gate.png`
