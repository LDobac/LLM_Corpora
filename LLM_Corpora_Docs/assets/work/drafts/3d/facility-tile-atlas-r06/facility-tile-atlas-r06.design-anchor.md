# Facility Tile Atlas R06 디자인 앵커

## 승인 문장

`R05의 15-frame 투영·주거 재질·바닥·벽 계약을 보존하면서, 오른쪽 중앙 두 창문 frame을 외곽 샷시만 있는 하나의 개방된 유리 면으로 연결하고 자연스럽고 깊이감 있는 숲을 창 개구부 안에만 합성한다.`

## 변경 배경과 revision 판정

- R05 창문은 중앙 세로 멀리언과 가로 mid rail 때문에 두 타일이 하나의 열린 전망창으로 보이지 않았다.
- R05 수관은 실제 유리 개구부를 벗어나 샷시 밖에 그려졌고, 줄기와 수관의 간격·크기·높이가 규칙적이었다.
- 내부 지지대를 필수로 둔 이전 구현 계약은 사용자 요구가 아니므로 폐기한다.
- R05 산출물은 변경하지 않고 회귀 자료로 보존한다. 정상 런타임은 교정 사항을 새 R06 revision으로 사용한다.

## 보존 계약

- R05의 15 frame 이름, `4×4` atlas topology, frame `160×160`, 64×32 tile basis, Phaser origin/scale을 변경하지 않는다.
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
- backdrop, sill, header, baseboard는 각 half에서 tangent overscan해 공유 경계의 aperture gap을 `0 world`로 만든다.
- outer post는 왼쪽 half의 바깥쪽과 오른쪽 half의 바깥쪽에 각각 하나만 둔다.
- 창 내부에는 가로 rail과 세로 mullion을 모두 두지 않는다. 두 half의 공유 경계에도 지지대·프레임·색상 seam이 없어야 한다.
- 줄기·가지·수관은 pair-global 좌표로 정의하되 각 half의 유리 개구부 안으로 제한해 샷시 밖 픽셀을 만들지 않는다.
- 고유 나무줄기 최소 `6`, 가지 최소 `8`, 전경 수관 최소 `36`, 원경 수관 최소 `8`개를 사용한다.
- 줄기는 기울기·굵기·높이가 달라야 하고, 수관은 크기·높이·회전·색을 불규칙하게 겹쳐 참고 이미지처럼 다층적인 숲 깊이를 만든다.

## 검증 계약

- manifest와 technical validation은 `facility-tile-atlas-r06`, home variant seed는 `home-open-forest-r06`이다.
- technical validation은 기존 floor/wall 계약과 함께 `home_window_pair_is_one_continuous_opening`, `home_window_has_perimeter_sash_only`, `home_window_scenery_is_clipped_to_glazing`, `home_window_exterior_is_irregular_layered_forest`를 통과해야 한다.
- Blend 독립 검증은 floor inset 치수, straight-wall `Side_Trim` 부재, 내부 지지대 `0`, outer post `2`, 유리 밖 scenery `0`, 고유 tree/branch/canopy 수와 source hash를 확인한다.
- R04의 raw-sRGB 2×→1× downsample과 1×/2× material color drift 한계를 유지한다.

## 변경 기록

- 2026-08-18: 사용자 요청에 따라 내부 가로·세로 지지대를 제거하고, 샷시 밖 수목을 차단하며, 기울어진 줄기·가지와 불규칙한 다층 수관으로 창밖 숲을 교정한 R06을 확정했다.
- 2026-08-18: 사용자 요청에 따라 home 기본 바닥을 honey wood로 통일하고 고정 창업자 책상 footprint는 woven oatmeal 러그, 고정 서버 랙 footprint는 terracotta tile로 지정했다.
- 2026-08-16: 사용자 요청에 따라 얇은 바닥 경계, 무이음 벽, 연속 대형 창문과 숲 전망을 R05 계약으로 확정했다.
