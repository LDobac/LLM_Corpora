# Facility Tile Atlas R04 디자인 앵커

## 승인 문장

`승인 ImageGen 시트의 세 바닥·세 벽 재질과 주거용 몰딩 비례를 보존하고, 캐릭터보다 높은 2.40 world 벽 및 오른쪽 중앙 2-module 창문을 실제 1×/2× 런타임에 동일하게 투영한다.`

## 변경 배경과 판정

- R03은 승인 이미지를 색상 탐색 참고로만 축소 해석해 형태·질감·명도 대비를 acceptance criterion에서 누락했다.
- R03 home 벽은 `1.62 world`로 캐릭터 기준 `2.041241... world`보다 낮았고, 벽 장식 면은 벽 내부에 매립됐다.
- R03 1× 생성은 sRGB 채널에 linear→sRGB 변환을 중복 적용해 2×보다 밝고 탈색됐다.
- R03은 승인 실패 회귀 자료로 보존하고 정상 런타임은 새 R04 revision만 사용한다.

## 승인 시각 기준

- 참조 이미지: `C:\Users\yikol\.codex\generated_images\01a0089b-f516-7902-8148-5e891238ee27\exec-2f843af2-3e21-4d78-98d6-8885a46da33b.png`
- 참조 이미지는 메시·충돌·투영 검증을 대신하지 않지만, 세 재질군, 크림 몰딩 두께, 표면 결, 창문 마감과 전체 명도 대비의 시각 승인 기준이다.
- 바닥은 `terracotta tile`, `woven oatmeal`, `honey wood` 세 종류다. 검은 산업용 테두리가 보이지 않도록 주거용 cream base와 bevel을 사용한다.
- 벽은 `warm ivory`, `sage upper panel + cream vertical wainscot`, `terracotta panel` 세 종류다. 패널과 레일은 벽의 카메라측 표면보다 앞에 있어야 한다.
- 창문은 오른쪽 벽 중앙 두 칸에 `rear-window-y-left/right`를 이어 붙인다. cream frame, sill/header, sliding mullion과 muted leafy outdoor glazing을 사용한다.

## 축척 계약

- `HOME_WALL_HEIGHT_WORLD = 2.40`
- `CHARACTER_STANDING_HEIGHT_WORLD = 2.0412414523193148`
- wall/character ratio = `1.1757550765359257`
- 1× projected wall vertical rise = `94.06040612287404px`
- 직선 벽, sage/terracotta 변형, corner와 두 window half는 같은 architecture profile에서 Z 치수를 파생한다.
- 64×32 tile basis, frame `160×160`, Phaser origin/scale과 front world-depth 계약은 변경하지 않는다.

## R04 frame 및 layout 계약

- frame 15종: `floor-a`, `floor-b`, `floor-cable`, `rear-wall-x`, `rear-wall-x-accent`, `rear-wall-x-terracotta`, `rear-wall-y`, `rear-wall-y-accent`, `rear-wall-y-terracotta`, `rear-corner`, `rear-window-y-left`, `rear-window-y-right`, `front-plinth-x`, `front-plinth-y`, `front-corner`
- `home` floor 가중 목록은 honey wood 3, terracotta 1, woven 1이며 `floorVariantBlockSize=[2,2]`로 연속 구역을 만든다.
- X/Y wall 목록은 각각 ivory, sage, terracotta 세 frame을 같은 순서로 가진다.
- 다른 시설은 home 전용 sage/terracotta/window frame을 layout style에서 사용하지 않는다.
- low-Y rear wall을 화면상 오른쪽 벽으로 해석하고, 6칸 run의 중앙 `x=2,3`에 window pair를 배치한다.

## 색공간 및 검증 계약

- R04 전용 2×→1× downsample은 raw sRGB RGBA를 straight-alpha 결과로 유지하며 sRGB transfer function을 다시 적용하지 않는다.
- 완전 불투명 내부 픽셀의 1×/2× 평균 채널 차이는 `8` 이하다.
- 1× straight/window wall alpha bounds는 최소 `110px`다.
- `floor-a`와 terracotta wall, sage wall은 승인 이미지의 따뜻한 재질 계열을 넓은 색상군 기준으로 유지한다. 승인 이미지와 픽셀 단위로 같게 맞추는 것은 acceptance 조건이 아니다.
- canonical floor surface ownership, rear-first/floor-last base pass와 front alpha-disjoint world-depth 규칙은 R02 계약을 유지한다.

## 변경 기록

- 2026-08-16: 승인 이미지와 R03 결과의 차이 및 저벽 지적에 따라 R04 충실도·축척·색공간 계약을 확정했다.
