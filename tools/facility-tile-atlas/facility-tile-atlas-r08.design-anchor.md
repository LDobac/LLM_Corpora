# Facility Tile Atlas R08 디자인 앵커

## 승인 문장

`R07의 베이지 단일 벽·정렬된 몰딩·흰색 외곽 샷시·내부 지지대 없는 연속 창문을 보존하면서, 숲을 창틀 뒤쪽의 원경·중경·전경으로 실제 분리하고 창 안쪽 reveal을 추가해 벽 그림이 아닌 창밖 공간으로 보이게 한다.`

## 변경 배경

- R07의 수목은 크기와 색이 달라도 대부분 창틀보다 카메라 쪽의 좁은 평면에 모여 있어 벽에 붙인 그림처럼 읽혔다.
- R07 산출물은 회귀 자료로 보존하며 정상 런타임은 R08 successor package를 사용한다.

## 보존 계약

- R07의 15 frame, 4×4 topology, 160×160 1× frame, 64×32 tile basis와 런타임 origin을 유지한다.
- 모든 home 벽은 beige이고 활성 X/Y 벽 frame은 각각 base 하나다.
- top moulding·baseboard 정렬 편차 `0`, 흰색 외곽 sash component `6`, 내부 rail·mullion `0`을 유지한다.
- 줄기·가지·수관은 glazing aperture 밖으로 나오지 않는다.

## 창문 깊이 계약

- 창틀 기준 logical depth plane은 `-0.452 world`다.
- 전경은 약 `-0.580`, 중경은 약 `-0.690`, 원경은 약 `-0.800`, 밝은 하늘은 약 `-0.910 world`에 둔다.
- 모든 scenery object는 창틀보다 뒤에 있어야 하고, 가장 가까운 전경부터 하늘까지 최소 `0.30 world`의 유효 depth spread를 확보한다.
- 하늘·원경은 밝고 저채도의 청록·회녹색, 중경은 흐린 녹색, 전경은 짙은 나무껍질과 녹색을 사용해 atmospheric perspective를 만든다.
- 전경은 더 크고 어두우며 중경·원경 일부를 가린다. 중경과 원경 사이에는 밝기·채도·물리 깊이 차이가 모두 있어야 한다.
- 두 window half의 하단에는 `#7E8D6E` 원경 초지 backdrop을 연속 배치해 투명하거나 검은 빈 영역이 보이지 않게 한다.

## 창 안쪽 reveal 계약

- 두 window half 각각 top·bottom·outer side reveal을 둬 총 `6` component를 만든다.
- reveal은 창틀에서 전경까지 최소 `0.12 world` 깊이를 가지며, 공유 중앙 경계에는 reveal이나 지지대를 만들지 않는다.
- reveal은 흰색 sash보다 어두운 warm neutral로 만들어 개구부 안쪽 그림자와 벽 두께가 읽히게 한다.
- 일반 벽과 창문은 모두 중심 `2.280 world`·높이 `0.080 world`의 얇은 top moulding profile을 사용한다.
- top sash와 top reveal의 상단은 일반 벽 top moulding 하단 `2.240 world`를 넘지 않아야 하며, 창문 tile이 벽 profile 위로 돌출되는 허용치는 `0`이다.

## 검증 계약

- package revision은 `facility-tile-atlas-r08`, home seed는 `home-depth-forest-r08`이다.
- `home_window_scenery_has_physical_depth`, `home_window_has_recessed_reveal`, `home_window_exterior_has_ground_fill`, `home_window_top_profile_stays_below_wall_moulding`을 반드시 통과한다.
- 독립 Blend 검증은 scenery layer 집합 `sky/distant/midground/foreground`, depth spread `>=0.30`, scenery 전부가 창틀 뒤에 있음, reveal component `6`과 depth `>=0.12`를 확인한다.
- 기존 R07 beige wall, trim alignment, white sash, aperture clipping, irregular forest 검증을 모두 유지한다.

## 변경 기록

- 2026-08-18: 사용자 요청에 따라 창밖 숲을 실제 네 depth layer로 재배치하고 atmospheric perspective와 recessed reveal을 추가한 R08을 확정했다.
