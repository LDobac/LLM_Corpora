# Facility Tile Atlas R03 디자인 앵커

## 상태

`가정집 테마 전용 따뜻한 주거 재질 · 벽 바리에이션 · 오른쪽 벽 중앙 2칸 창문 확정`

## 사용자 요구와 기존 규칙의 관계

- 2026-08-16 사용자 요청에 따라 첫 시설 `home`은 따뜻한 가정집으로 읽혀야 한다.
- 기존 전역 금지인 “따뜻한 베이지와 목재가 지배하는 스타트업 사무실”은 유지한다. 이번 변경은 `home` 시설만의 주거 공간 예외이며 다른 사무실 테마의 미술 방향을 바꾸지 않는다.
- ImageGen 결과는 색·재질 탐색용 콘셉트 참고로만 사용한다. 최종 구조, 투영, 창문 연결, origin과 런타임 PNG의 권위는 Blender 장면과 이 결정적 builder다.

## R02 계승

- R01과 R02 런타임 패키지 및 해시는 불변 이력으로 보존한다.
- R03은 R02의 `64×32` 타일 basis, `160×160` frame canvas, 1×/2× 배수 관계, 공통 origin, rear-first/floor-final 합성 및 front alpha-disjoint world-depth 계약을 그대로 계승한다.
- frame 집합과 atlas 크기, home 재질, layout style이 바뀌므로 정상 런타임은 새 `facility-tile-atlas-r03` revision만 사용한다.

## Home 시각 방향

- 바닥은 muted chestnut을 공통 바탕으로 사용하고 가로 판재 이음, 세로 판재 이음, dusty-sage 직물 인레이의 세 변형을 제공한다.
- 벽은 warm ivory plaster, cream residential trim, oatmeal wainscot을 기본으로 사용한다.
- accent wall 변형은 dusty sage wainscot과 muted terracotta chair rail을 사용한다.
- 목재·베이지 단색이 공간을 지배하지 않도록 sage와 terracotta를 반복 포인트로 쓰고, 노출 base의 near-black graphite 역할은 유지한다.

## 창문 계약

- 창문은 `rear-window-y-left`, `rear-window-y-right` 두 독립 wall module을 이어 붙여 표현한다.
- `home`의 low-Y rear wall은 런타임 화면에서 오른쪽 벽으로 해석한다.
- 6×5 home 직사각 layout에서 오른쪽 벽의 전체 x 범위는 `0..5`이고, corner를 유지한 채 창문 두 칸을 중앙 `x=2`, `x=3`, `y=0`에 배치한다.
- 두 frame은 동일 높이의 sill, glass, header와 맞닿는 중앙 mullion을 사용한다. 개별 tile origin을 임의 offset하지 않는다.
- 4칸 미만의 짧은 연결 wall run에는 창문을 만들지 않는다.

## 데이터 기반 layout style

- 각 atlas asset은 manifest의 `layoutStyle`로 floor frame 가중 목록, X/Y rear wall frame 목록, corner frame, 선택적 right-wall window frame pair를 정의한다.
- `home`만 두 wall variant와 window pair를 가진다. 나머지 visual key는 기존 straight wall과 corner만 사용한다.
- Scene 또는 UI에 `home` ID 전용 분기를 추가하지 않는다. Office Scene은 선택한 atlas asset의 `layoutStyle`을 layout projector에 전달한다.

## Frame과 atlas

- frame: `floor-a`, `floor-b`, `floor-cable`, `rear-wall-x`, `rear-wall-x-accent`, `rear-wall-y`, `rear-wall-y-accent`, `rear-corner`, `rear-window-y-left`, `rear-window-y-right`, `front-plinth-x`, `front-plinth-y`, `front-corner`
- 총 13 frame을 4×4 atlas canvas에 배치하며 비어 있는 3 slot은 frame으로 등록하지 않는다.
- 1× atlas는 `640×640`, 2× atlas는 `1280×1280`이다.

## 검증

- home 6×5 layout의 오른쪽 벽 중앙에 두 window half가 정확히 한 번씩 연속 배치된다.
- home floor와 X/Y wall은 각각 둘 이상의 결정적 변형을 실제 layout에서 사용한다.
- 다른 시설에는 window/accent frame을 투영하지 않는다.
- 모든 13 frame은 1×/2×에 존재하고 크기·origin·해시 계약을 만족한다.
- R02에서 계승한 floor protected surface ownership, rear 연결 silhouette, front world-depth alpha 무겹침 검사를 모든 시설과 connected fixture에서 통과한다.
- `npm test`, `npm run build`, 실제 1280×720 브라우저 home 화면의 1×/2× 시각 QA를 통과한다.

## 변경 기록

- 2026-08-16: warm home floor/wall variants와 오른쪽 벽 중앙의 2-module window를 R03 후속 계약으로 작성했다.
