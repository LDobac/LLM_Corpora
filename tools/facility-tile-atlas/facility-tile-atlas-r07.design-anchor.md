# Facility Tile Atlas R07 디자인 앵커

## 승인 문장

`R06의 15-frame 투영·바닥·개방형 숲 창문 계약을 보존하면서, 모든 home 벽을 beige로 통일하고 창문 tile의 상·하단 몰딩을 인접 벽과 정확히 정렬하며 두 tile의 외곽을 흰색 샷시로 감싼다.`

## 변경 배경과 revision 판정

- R06 조립 화면에서 창문 tile과 일반 벽 tile의 top moulding·baseboard 높이 및 두께가 달라 연결부가 이질적으로 보였다.
- 창 외곽 샷시는 벽 trim과 구분되는 흰색 테두리로 읽혀야 한다.
- 기존 sage accent wall은 현재 사용자가 요청한 beige 단일 벽 계약과 충돌한다.
- R06 산출물은 회귀 자료로 보존하고, 정상 런타임은 교정 사항을 새 R07 revision으로 사용한다.

## 보존 계약

- R06의 15 frame 이름, `4×4` atlas topology, frame `160×160`, 64×32 tile basis, Phaser origin/scale을 변경하지 않는다.
- canonical floor surface ownership, rear-first/floor-last 합성, front alpha-disjoint world-depth 계약을 유지한다.
- home 바닥 재질은 `terracotta tile`, `woven oatmeal`, `honey wood` 세 종류를 유지한다.
- home 벽 높이는 `2.40 world`, character 대비 비율과 1× projected vertical rise를 유지한다.
- 창 내부 가로 rail·세로 mullion `0`, 창밖 scenery의 glazing 밖 이탈 `0`인 R06 계약을 유지한다.

## beige 단일 벽 계약

- 활성 home layout의 X/Y 벽 frame은 각각 `rear-wall-x`, `rear-wall-y` 하나만 사용한다.
- 15-frame 호환성을 위해 accent·terracotta frame ID는 유지하되 여섯 straight-wall frame 모두 동일한 warm beige plaster로 렌더링한다.
- sage, green, terracotta wall surface는 home atlas에 만들지 않는다. terracotta floor는 이 벽 계약과 별개로 유지한다.
- 직선 wall body, baseboard, top moulding 및 주요 surface의 tangent 길이는 `1.040 world`이며 module 경계를 overscan한다.
- module별 `Side_Trim`은 만들지 않는다. 인접 벽의 논리 join gap은 `0 world`다.

## 창문과 벽 trim 정렬 계약

- straight wall과 두 window half 모두 top moulding 중심 높이 `2.32 world`, 높이 `0.14 world`를 사용한다.
- straight wall과 두 window half 모두 baseboard 중심 높이 `0.14 world`, 높이 `0.20 world`를 사용한다.
- 양쪽 tile의 몰딩은 같은 depth와 tangent overscan을 사용해 조립 시 상·하단 선이 끊기지 않아야 한다.

## 흰색 외곽 샷시 계약

- 샷시 색상은 `#F4EFE5`다.
- 두 window half에는 흰색 top·bottom sash와 바깥쪽 vertical post만 둔다. 총 sash component는 `6`개다.
- 두 tile 공유 경계에는 frame, mullion, rail을 두지 않아 하나의 열린 유리 면으로 보이게 한다.
- 흰색 샷시는 top, bottom, left, right 네 외곽 edge를 모두 표현해야 한다.

## 연속 숲 전망 계약

- `rear-window-y-left`와 `rear-window-y-right`는 하나의 2-module aperture를 좌우로 crop한다.
- 줄기·가지·수관은 pair-global 좌표로 정의하되 각 half의 유리 개구부 안으로 제한한다.
- 고유 나무줄기 최소 `6`, 가지 최소 `8`, 전경 수관 최소 `36`, 원경 수관 최소 `8`개를 유지한다.
- 줄기와 수관의 크기·높이·회전·색을 불규칙하게 겹쳐 다층적인 숲 깊이를 유지한다.

## 검증 계약

- manifest와 technical validation은 `facility-tile-atlas-r07`, home variant seed는 `home-beige-open-forest-r07`이다.
- `home_walls_are_beige_only`, `home_window_has_white_perimeter_sash`, `home_window_wall_trims_align`를 반드시 통과해야 한다.
- 독립 Blend 검증은 beige compatibility surface `6`, colored wall surface `0`, white sash component `6`, top/base trim alignment delta `0`을 확인한다.
- R06의 창 개구부·숲 수량 검증과 R04의 raw-sRGB 2×→1× downsample, 1×/2× material color drift 한계를 유지한다.

## 변경 기록

- 2026-08-18: 사용자 요청에 따라 모든 벽 tile을 beige로 통일하고, 창문 상·하단 몰딩을 인접 벽과 정렬하며, 창 외곽을 흰색 샷시로 감싼 R07을 확정했다.
- 2026-08-18: R06에서 내부 가로·세로 지지대를 제거하고 glazing 밖 수목을 차단하며 불규칙한 다층 숲을 적용했다.
