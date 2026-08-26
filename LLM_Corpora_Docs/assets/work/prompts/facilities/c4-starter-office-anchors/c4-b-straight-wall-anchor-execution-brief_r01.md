# C4-B 단일 타일 직선 벽 앵커 실행 브리프 R1

## 상태와 승인 질문

`geometry greybox review 완료 · 후보 W1 제한 승인`

이번 게이트는 단일 타일 길이 직선 벽의 높이 후보 하나를 선택하고, 두 후보에 공통인 `0.18 BU` 두께 제안을 함께 판단한다. production material, runtime package, C4-C 내부 코너, 전면 벽 cutaway와 확장 모듈은 승인 대상이 아니다.

## 확정 입력

- 전역 아이소메트릭 2:1, 런타임 타일 `64×32px`, `1 BU = 1 tile edge`
- C4-A 후보 B 제한 승인: `0.018 BU` micro reveal / `0.012 BU` opaque underlay drop
- 바닥/base surface와 engine shadow는 별도 pass
- 벽 body는 시설·가구·장비·캐릭터와 공용 occludable world-depth에 참여
- 실제 pixel depth anchor와 `(Y, X, stable instance ID)` tie-break
- body PNG에 baked contact shadow 없음; 이후 shadow를 켤 때 S2 renderer-common 8-ring ellipse 규칙
- common-lookdev R2 facility coupon은 높이·두께 가독성 입력일 뿐 production geometry/material 권위가 아님

## 고정 공통 제안

- 단일 모듈 경계 길이: 정확히 `1.0 BU`
- 벽 두께: `0.18 BU`
- 바닥 접촉: `z=0`, 폭 `0.18 BU` 직사각형
- canonical root: 타일 중심 `(0.5, 0.5, 0)`
- canonical boundary: local `[-0.5,0.5,0] → [0.5,0.5,0]`
- O000: `y=1` 경계를 따라 x 방향으로 반복
- O090: 동일 mesh를 root `-90°` 회전해 `x=1` 경계를 따라 y 방향으로 반복
- 1× body canvas: `128×144px`, pixel origin 목표 `[64,124]`
- body와 C4-A B 바닥 조립 preview는 별도 산출물

## 비교 후보

| 후보 | 유일한 변경 변수 | 높이 | 판독 의도 |
| --- | --- | ---: | --- |
| W1 | wall height | `1.62 BU` | R2 비생산 쿠폰의 판독 높이와 맞춘 compact cutaway 실루엣 |
| W2 | wall height | `1.80 BU` | W1보다 약 11% 높은 enclosure/occlusion 실루엣 |

두 후보의 길이, 두께, mesh topology, root, 방향 변환, 카메라, 중립 회색 재질과 조명은 같다.

## depth·가림 metadata

- pixel-authoritative origin: root의 바닥점
- pixel depth anchor: 투영된 벽 경계 두 끝점 중 화면상 가까운 바닥 끝점
- occlusion baseline: 투영된 벽 바닥 경계 전체 선분
- occlusion vertical interval: baseline에서 투영된 벽 상단까지
- world depth: `P + (A - O)`
- 단일 sprite/depth anchor 충분성: C4-B/C 조립 검증 전까지 `pending`
- 동일 벽 sprite 내부에서 상반된 앞/뒤 순서가 필요하다는 실제 사례가 나오면 segmented render parts 또는 복수 occlusion anchor 요구를 증빙하되 runtime은 구현하지 않음

## 자동 검증 범위

- Blender 원본과 동일-source mesh rigid transform
- 고정 ortho 카메라와 2:1 `64×32` basis
- 두 방향 origin, boundary contact, pixel depth anchor, occlusion baseline/vertical interval
- 동일 방향 2모듈 접합의 world gap/overlap 0과 alpha hole 0
- body pass와 C4-A B base-surface 조립 pass 분리
- transparent corners, zero RGB at zero alpha, no clipping/bleed
- no baked contact shadow, 별도 engine shadow 경계, S2 8-ring metadata
- SHA-256 provenance와 approved/runtime/catalog 미승격

## 시각 판단

리뷰 시트의 O000/O090 실제 1×, 2.2× nearest, 2모듈 반복과 anchor overlay를 함께 본다.

- W1이 80px 캐릭터 기준선 대비 충분한 벽 높이면서 cutaway 가독성을 덜 해치는가?
- W2의 추가 높이 약 10px가 실내 가림을 과도하게 늘리지 않고 필요한 enclosure를 주는가?
- 두 후보 공통 `0.18 BU` 두께가 실제 1×에서 너무 얇거나 무겁지 않은가?
- 양방향 2모듈 반복이 이음부의 구멍·겹침·이중 끝마감 없이 하나의 직선 벽으로 보이는가?

사용자 최종 응답 `W1 승인`을 2026-08-15에 수신했다. 후보 W1의 높이 `1.62 BU`, 공용 두께 `0.18 BU`, C4-A B형 바닥 결합 geometry greybox를 C4-C의 고정 회귀 입력으로 사용한다. W2는 비교 이력으로만 보존한다.

승인 제외 범위는 production material, runtime/package/catalog, 문·창, 외부 코너, T·십자 접합과 front-wall cutaway다.

리뷰 시트: `assets/work/review/3d/facilities/c4-starter-office-anchors/c4-b-straight-wall/facility-wall_c4b-r01_W1-W2-visual-gate.png`
