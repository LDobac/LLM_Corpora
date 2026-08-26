# C4-C 내부 코너 앵커 실행 브리프 R1

## 상태와 승인 질문

`geometry greybox review 완료 · 후보 K2 제한 승인`

C4-A B 바닥과 C4-B W1 직선 벽은 고정 회귀 입력이다. 이번 게이트는 내부 코너 접합 처리만 선택한다. production material/runtime/catalog, front-wall cutaway, 외부 코너, 끝마감, 문·창, T·십자 접합과 전체 사무실 배치는 승인 대상이 아니다.

## 고정 회귀 입력

- C4-A B: `1×1 BU`, micro reveal `0.018 BU`, opaque underlay drop `0.012 BU`
- C4-B W1: 길이 `1.0 BU`, 높이 `1.62 BU`, 두께 `0.18 BU`
- 2:1 아이소메트릭, `64×32px @1x`, 동일 common R2 카메라/AgX/3-light 검증 입력
- body는 공용 occludable world-depth, floor는 base-surface 별도 pass
- `(Y, X, stable instance ID)` tie-break, body에 baked contact shadow 없음

## 비교 후보

| 후보 | 유일한 변경 변수 | 구성 | 판독 의도 |
| --- | --- | --- | --- |
| K1 | inner-corner join treatment | 단일 clean L-union prism | 코너를 강조하지 않는 연속 벽 실루엣 |
| K2 | inner-corner join treatment | 두 arm + `0.22 BU` square post | 구조 post가 보이는 명시적 코너 리듬 |

두 후보의 벽 높이·두께·접속 face·root·카메라·재질은 같다. 네 방향 O000/O090/O180/O270은 동일 source mesh set을 root에서 rigid rotation한다.

## 조립 검증

- C4-B W1 O000 한 모듈 → C4-C O000 연결
- 후보별 C4-A B 2×2 바닥 + W1 직선 벽 2개 + 내부 코너 1개의 최소 사무실 조립
- 직선→코너 접속 vertical seam의 world gap/overlap 0과 alpha hole 0
- 네 방향 origin, 단일 pixel depth anchor, 두 wall-arm occlusion baseline/segment anchor
- body/base-surface 분리, alpha bleed/clipping, no baked shadow

## 단일 depth anchor 충분성 결과

O000처럼 두 wall arm이 모두 실내 probe 뒤에 있는 방향은 단일 corner sprite order로 표현 가능하다. O180처럼 두 arm이 모두 전면이면 동일 order는 가능하지만 cutaway 정책은 별도 사용자 게이트다.

O090/O270은 한 arm이 far/side wall이고 다른 arm이 front wall이다. 실내 probe가 두 arm과 모두 pixel overlap할 때:

- corner sprite를 probe보다 먼저 그리면 far arm은 맞지만 front arm이 틀림
- corner sprite를 probe보다 나중에 그리면 front arm은 맞지만 far arm이 틀림
- `far arm → probe → front arm`의 segmented order만 두 관계를 동시에 만족

따라서 front wall이 보이는 정책이라면 최소 두 wall-arm occlusion segment/anchor 또는 segmented render part가 metadata 요구다. K2 post pixel은 이후 runtime package 설계에서 가까운 arm에 귀속하거나 세 번째 joint part로 분리해야 한다. 이는 요구 보고이며 runtime 구현/승인이 아니다. 대안은 후속 사용자 승인 cutaway/전면 arm 숨김이다.

증명 시트: `assets/work/review/3d/facilities/c4-starter-office-anchors/c4-c-inner-corner/facility-corner_c4c-r01_single-anchor-counterexample.png`

## 사용자 결정 — 2026-08-15

- 사용자 응답: `K2 승인`
- 승인 범위: 두 wall arm과 `0.22 BU` square post로 구성한 C4-C 내부 코너 geometry greybox
- 고정 회귀 입력: C4-A B 바닥, C4-B W1 높이 `1.62 BU` / 두께 `0.18 BU`
- 회귀 산출물: K2 네 방향 rigid rotation, W1→K2 연결, B형 2×2 바닥 최소 사무실 조립
- K1은 비교 이력으로만 보존하고 이후 대표 시설 slice의 코너 입력으로 사용하지 않는다.
- O090/O270 단일 depth anchor 불충분성은 승인과 무관하게 기술 요구로 유지한다. front wall을 표시할 때 최소 두 wall-arm occlusion segment/anchor 또는 segmented render part가 필요하며, K2 post 귀속은 후속 runtime packaging 게이트에서 정한다.
- 승인 제외: production material/common anchor 권위, runtime/package/catalog/Phaser 통합, front-wall cutaway, segmented runtime 구현, 외부 코너·끝마감·문·창·T·십자 접합, 전체 사무실 배치

이 결정으로 C4-A B + C4-B W1 + C4-C K2의 최소 C4 geometry/assembly 회귀 세트가 제한 합격했다. 이는 production 또는 runtime 승격이 아니다. 다음 단계는 양산 전 느낌 확인용 대표 시설 slice 한 건의 범위만 제안하며, 별도 사용자 승인 전에는 해당 slice를 제작하지 않는다.

리뷰 시트: `assets/work/review/3d/facilities/c4-starter-office-anchors/c4-c-inner-corner/facility-corner_c4c-r01_K1-K2-visual-gate.png`
