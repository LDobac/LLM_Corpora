# Facility Tile Atlas R05 디자인 앵커

## 승인 문장

`R04의 15-frame 투영·주거 재질·2.40 world 벽 계약을 보존하면서, 바닥 타일 경계는 얇게 줄이고 반복 벽의 모듈 이음은 없애며, 오른쪽 중앙 두 창문 frame은 하나의 숲 전망 대형 창으로 연속 합성한다.`

## 변경 배경과 revision 판정

- R04는 승인된 주거 재질과 축척을 확정했지만, 바닥 inset `0.925`가 타일 사이에 두꺼운 노출 띠를 만들었다.
- R04 직선 벽은 각 모듈 양끝의 side trim과 짧은 panel/moulding이 반복돼 타일 경계가 수직 seam처럼 보였다.
- R04의 `rear-window-y-left/right`는 각 half가 외곽 post·중앙 post·반복 foliage를 모두 따로 가져 두 개의 작은 창처럼 보였다.
- R04 산출물은 변경하지 않고 회귀 자료로 보존한다. 정상 런타임은 이 교정 사항을 새 R05 revision으로 사용한다.

## 보존 계약

- R04의 15 frame 이름, `4×4` atlas topology, frame `160×160`, 64×32 tile basis, Phaser origin/scale을 변경하지 않는다.
- canonical floor surface ownership, rear-first/floor-last 합성, front alpha-disjoint world-depth 계약을 유지한다.
- home 바닥 재질은 `terracotta tile`, `woven oatmeal`, `honey wood` 세 종류를 유지한다.
- home 벽 재질은 `warm ivory`, `sage upper + oatmeal wainscot`, `terracotta panel` 세 종류를 유지한다.
- home 벽 높이는 `2.40 world`, character 대비 비율은 `1.1757550765359257`, 1× projected vertical rise는 `94.06040612287404px`를 유지한다.

## 얇은 바닥 seam 계약

- 주거용 cream base는 canonical `1.0×1.0 world` floor footprint를 덮는다.
- 세 home floor inset은 `0.980×0.980 world`다.
- 서로 맞닿은 두 타일이 함께 노출하는 논리적 경계 폭은 `0.020 world`이며 최대 허용값은 `0.025 world`다.
- terracotta 내부 grout, wood groove, woven fiber는 재질 표현이므로 타일 외곽 seam 폭 판정에 포함하지 않는다.

## 홈 바닥 구역 계약

- `home`의 기본 바닥은 모든 보행 가능 칸에서 `floor-cable` honey wood로 통일한다.
- 고정 `founder-workstation`의 전체 footprint만 `floor-b` woven oatmeal 러그 구역으로 교체한다.
- 고정 `server-rack`의 전체 footprint만 `floor-a` terracotta tile 구역으로 교체한다.
- 이동 가능한 가구와 랙은 바닥 재질을 바꾸지 않는다. 이 선택은 시설 ID 분기가 아니라 manifest `layoutStyle.fixedFixtureFloorFrames`가 결정한다.

## 무이음 벽 계약

- 직선 wall body, baseboard, top moulding 및 주요 panel surface의 tangent 길이는 `1.040 world`로 각 module 경계를 overscan한다.
- module별 `Side_Trim`은 만들지 않는다.
- 인접 벽의 논리 join gap은 `0 world`, tangent overscan은 `0.040 world`다.
- sage·terracotta 재질의 의도적인 색상 전환이나 sage wainscot slat은 module gap으로 판정하지 않는다.

## 연속 창문과 숲 전망 계약

- `rear-window-y-left`는 2-module aperture의 왼쪽 crop, `rear-window-y-right`는 오른쪽 crop이다.
- backdrop, sill, header, mid rail, baseboard는 각 half에서 tangent overscan해 공유 경계의 aperture gap을 `0 world`로 만든다.
- outer post는 왼쪽 half의 바깥쪽과 오른쪽 half의 바깥쪽에 각각 하나만 둔다.
- 공유 경계에는 두 half가 합쳐져 하나가 되는 intentional sliding mullion만 둔다. 독립 중앙 post나 이중 frame은 두지 않는다.
- 나무·수관은 pair-global 좌표로 정의해 경계를 가로지르는 형상이 두 crop에서 동일하게 이어진다.
- 고유 나무줄기는 최소 `6`, 고유 leafy canopy는 최소 `12`개이며, muted sky와 distant tree-line을 함께 사용해 나무·숲 형태를 명확히 만든다.

## 검증 계약

- manifest와 technical validation은 `facility-tile-atlas-r05`, home variant seed는 `home-seamless-forest-r05`다.
- technical validation은 `home_floor_materials_follow_fixture_zones`, `home_floor_seam_reduced`, `home_straight_walls_join_without_gaps`, `home_window_pair_is_one_continuous_opening`, `home_window_exterior_is_tree_forest_scenery`를 모두 통과해야 한다.
- Blend 독립 검증은 floor inset 치수, straight-wall `Side_Trim` 부재, 두 center-mullion half, 두 outer post, 고유 tree/canopy 수와 source hash를 확인한다.
- R04의 raw-sRGB 2×→1× downsample과 1×/2× material color drift 한계를 유지한다.

## 변경 기록

- 2026-08-18: 사용자 요청에 따라 home 기본 바닥을 honey wood로 통일하고 고정 창업자 책상 footprint는 woven oatmeal 러그, 고정 서버 랙 footprint는 terracotta tile로 지정했다.
- 2026-08-16: 사용자 요청에 따라 얇은 바닥 경계, 무이음 벽, 연속 대형 창문과 숲 전망을 R05 계약으로 확정했다.
