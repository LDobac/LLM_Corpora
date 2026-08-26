# Projection Technical Anchor — r02

## 목표 상태

`approved · r03 · 2026-08-13`

## 목적

`anchor/projection`의 정확한 타일 기하와 연결 좌표를 고정하는 기술 앵커다. 시각 스타일 탐색 결과와 분리하며, 런타임 타일·가구·캐릭터의 기준 투영으로 사용한다.

## 명시적 제작 예외

게임용 래스터의 기본 제작 경로는 Codex ImageGen이지만, 이 앵커는 ImageGen이 보장할 수 없는 픽셀 단위 연결 좌표를 정의해야 한다. 사용자가 승인한 예외로 결정적 래스터 드로잉을 사용했다. 이 예외는 기술 앵커에만 한정하며, 이후 재질이 있는 게임 에셋 생성에는 적용하지 않는다.

## 결정적 생성 규격

```text
Canvas: 1024px × 768px PNG
Projection: orthographic isometric
Logical tile: 64px × 32px, exact 2:1 diamond
Grid: 7 columns × 7 rows
Grid anchor: top vertex of cell (0, 0) at (512, 128)
Screen vector for +column: (+32, +16)
Screen vector for +row: (-32, +16)
Tile vertices from a tile top point: (0, 0), (+32, +16), (0, +32), (-32, +16)
Tile origin: normalized (0.5, 0.5)
Primary light: screen upper-left to lower-right
Runtime shadow: not baked
```

## 시각 제약

- 차분한 쿨 그레이·그래파이트·스틸 블루의 기술 격자
- 중심 원점 타일만 작은 시안 윤곽선과 점으로 표시
- 문자, 로고, UI, 가구, 벽, 장식, 텍스처, 원근 왜곡 없음
- 이 파일은 재질 완성본이 아니라 정확한 픽셀 투영 기준임

## 생성 결과

- 결과 파일: `../../work/drafts/reference/projection-technical-anchor_r02.png`
- 생성 리비전: `r02`
- 생성 방식: 결정적 래스터 드로잉
- 검수 상태: 사용자 승인 완료
- 승인 앵커 파일: `../../references/scale/projection_anchor_r03.png`

## 후속 검토 후보

- `r03`: `r02`에서 픽셀을 변경하지 않고 `(256, 96, 512, 288)` 영역만 크롭했다.
- 결과 캔버스는 `512px × 288px`이며, 모든 타일 경계에는 32px 안전 여백이 남고 `(0.5, 0.5)` 원점 표식은 캔버스 정중앙 `(256, 144)`에 위치한다.
- 검토 파일: `../../work/review/reference/projection-technical-anchor_r03.png`
- 사용자 승인을 받아 `r03`이 활성 앵커가 되었고, `r02`는 승인 이력으로 보존한다.
