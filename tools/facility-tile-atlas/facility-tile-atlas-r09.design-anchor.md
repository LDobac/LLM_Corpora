# Facility Tile Atlas R09 디자인 앵커

## 승인 문장

`R08의 베이지 단일 벽·후퇴된 다층 숲·흰색 외곽 샷시를 보존하면서, 아이소메트릭 투영에서 상단 샷시가 벽 몰딩 위로 흰 물체처럼 돌출되지 않도록 모든 흰 샷시를 연속된 베이지 상단선 아래에 안전하게 수납한다.`

## 변경 배경

- R08은 top sash의 논리 Z 상단만 몰딩 하단과 비교했으나, 카메라 쪽으로 돌출된 샷시 두께가 투영되면서 화면에서는 흰 띠가 몰딩 위로 보였다.
- 양끝 outer post의 상단도 기존 top-profile 검증 대상에서 빠져 있었다.
- R08 산출물은 회귀 자료로 보존하며 정상 런타임은 R09 successor package를 사용한다.

## 보존 계약

- R08의 15 frame, topology, origin, beige wall, 흰 외곽 sash component `6`, 내부 지지대 `0`을 유지한다.
- 네 scenery depth layer, depth spread `>=0.30 world`, reveal component `6`, ground backdrop `2`를 유지한다.
- 일반 벽과 창문 벽의 top moulding·baseboard 정렬 편차는 `0`이어야 한다.

## 상단 연결 계약

- 일반 벽과 창문 벽은 중심 `2.280 world`·높이 `0.080 world`의 동일한 beige top moulding을 사용한다.
- top sash와 양끝 outer post를 포함한 모든 흰 sash component의 상단은 `2.070 world` 이하여야 한다.
- 흰 sash 상단과 몰딩 하단 `2.240 world` 사이에는 최소 `0.170 world`의 안전 여유를 둔다. 이 여유는 별도 window sprite가 이웃 wall sprite 위에 합성될 때도 흰 끝 픽셀이 wall silhouette을 넘지 않게 한다.
- 흰 top sash는 외곽 벽 경계를 정확히 지키면서 좌·우 half의 내부 공유 경계 방향으로만 `0.080 world` 겹친다. 두 sprite의 끝면은 겹침 안에 수납되고 이웃 일반 벽 타일 방향의 overscan은 `0`이어야 한다.
- 흰 top sash와 양끝 outer post의 카메라측 전면은 베이지 top moulding의 카메라측 전면보다 최소 `0.015 world` 뒤에 둔다. 몰딩과 겹치는 영역은 beige가 완전히 가리고 sash는 창 개구부 아래에서만 보여야 한다.
- 흰 top sash와 양끝 outer post의 끝 bevel은 모두 제거한다. 타일별 bevel end-cap이 공유 경계 위에 가는 흰 탭으로 투영되면 안 된다.
- 흰 top sash와 양끝 outer post의 깊이는 `0.010 world`로 평탄화한다. 아이소메트릭 카메라에서 각 half의 끝면이 위로 투영되어 별도 흰 물체처럼 보이지 않아야 한다.
- 두 window header의 접선 폭은 정확히 `1.000 world`, overscan은 `0`으로 두고 끝 bevel을 만들지 않는다. header의 밝은 윗면이나 끝면이 별도 sprite 합성에서 이웃 wall tile 위로 올라오면 안 된다.
- window header의 카메라측 정면은 일반 wall body와 같은 평면에 유지하되 깊이는 `0.010 world`로 평탄화한다. 기존 `0.120 world` 두께에서 생기던 밝은 상단 면을 제거한다.
- window header는 window top moulding과 정확히 같은 beige material을 사용한다. 별도 밝은 회색 header block이 wall silhouette 위에 보이면 안 된다.
- 깊은 sky backdrop은 아이소메트릭 투영에서 위로 이동하는 양만큼 최소 `0.300 world` 아래로 보정한다. 두 sky half 모두 유리 개구부와 베이지 상단 구조 안에 머물러야 한다.
- 두 top reveal은 중심 `1.900 world`, 높이 `0.040 world`로 top sash 뒤에 완전히 수납한다. 후퇴된 reveal의 밝은 끝면이 top sash나 벽 몰딩 위에 흰 탭처럼 투영되면 안 된다.
- 두 window top moulding도 접선 폭 `1.000 world`, 자체 overscan `0`, 끝 bevel `0`으로 만든다. 이웃 일반 wall moulding의 overscan이 접합부를 덮으며, 창문 몰딩의 밝은 bevel 윗면이 흰 물체처럼 보이면 안 된다.
- 좌·우 window half의 beige moulding은 같은 높이·두께·재질로 이어지며 공유 경계에 흰 cap, mullion 또는 별도 지지대를 만들지 않는다.

## 검증 계약

- package revision은 `facility-tile-atlas-r09`, home seed는 `home-seamless-window-cap-r09`이다.
- `home_window_white_sash_stays_visually_below_wall_moulding`을 반드시 통과한다.
- 독립 Blend 검증은 흰 sash `6`개 전체의 최대 상단과 몰딩 하단 여유를 다시 계산한다.
- 기존 R08 깊이·reveal·ground fill 및 R07 seamless wall 검증을 모두 유지한다.

## 변경 기록

- 2026-08-18: 사용자 첨부 화면에서 확인된 창문 상단 흰 돌출물을 제거하고 베이지 벽 몰딩의 연속성을 고정하는 R09를 확정했다.
