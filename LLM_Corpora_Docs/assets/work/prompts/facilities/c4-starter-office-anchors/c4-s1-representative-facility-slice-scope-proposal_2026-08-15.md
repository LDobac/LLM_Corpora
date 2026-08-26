# C4-S1 대표 시설 slice 범위 제안

## 상태

`범위 승인 대기 · Blender/렌더 제작 미착수 · production/runtime 미승인`

최소 C4 geometry/assembly의 제한 합격 뒤, 양산 전에 바닥·벽·코너가 한 화면에서 주는 전체 느낌을 확인하기 위한 단 한 건의 비생산 대표 slice다. 이 문서는 제작 범위만 제안한다. 사용자 승인 전에는 Blender 장면, 렌더 또는 runtime 산출물을 만들지 않는다.

## 제안 목적

- 승인된 C4-A B 바닥, C4-B W1 직선 벽, C4-C K2 내부 코너의 조형 리듬을 하나의 작은 조립에서 확인한다.
- 바닥/base-surface와 벽/body가 분리된 상태로 결합되는지 유지 검증한다.
- `64×32px @1x`에서 seam, alpha, origin/contact, pixel depth anchor와 occlusion segment가 읽히는지 확인한다.
- common-lookdev-anchor R2를 고정 카메라·AgX·3-light·색 관계의 비생산 검증 입력으로만 사용해 greybox보다 한 단계 실제 느낌에 가까운 coupon을 만든다.

## 제안 조립

- ID: `C4-S1`
- 크기: C4-A B 바닥 `3×3`, 총 9타일
- 경계: 화면 뒤쪽 두 축에만 놓는 L자형 far/rear wall
- 벽: C4-B W1 직선 모듈 4개
- 코너: C4-C K2 O000 내부 코너 1개; 양쪽 arm이 모두 실내 probe 뒤에 놓이는 방향
- 카메라/투영: 확정 2:1 직교, tile `64×32px @1x`
- look input: common R2 카메라·AgX·3-light·색 관계를 사용한 controlled nonproduction material/look pass 1종
- render boundary: 바닥 base-surface와 벽/코너 body를 별도 RGBA pass로 산출하고 검토용 composite만 추가
- shadow: body/base PNG에 baked shadow 없음; 필요 시 별도 S2 renderer-common 8-ring ellipse 진단 pass만 허용

O000 far/rear wall만 사용하므로 이 slice는 전면 벽 cutaway나 O090/O270 segmented ordering을 회피한다. 이는 해당 문제를 해결하거나 승인했다는 뜻이 아니다. C4-C metadata의 두 wall-arm occlusion segment/anchor 요구와 single-anchor counterexample은 그대로 유지한다.

## 제안 산출물과 검증

- Blender 원본과 결정적 생성/검사 스크립트
- body/base-surface 분리 RGBA, 검토용 composite
- 실제 1× 및 확대 review sheet
- origin, contact, opaque bounds, pixel depth anchor와 두 arm occlusion segment overlay
- 3×3 floor repeat, W1 repeat, W1→K2 seam의 alpha hole/luma 검사
- transparent RGB bleed, clipping, no baked contact shadow 검사
- metadata, validation, SHA-256 provenance

## 승인에서 제외되는 범위

- production material 또는 common-lookdev 최종 anchor 권위
- runtime packaging, catalog 등록, Phaser 코드와 renderer 구현
- 가구, 장비, 캐릭터와의 실제 콘텐츠 조립
- front wall, cutaway/숨김 정책과 segmented ordering 구현
- 외부 코너, 벽 끝마감, 문, 창, T/십자 접합
- 전체 사무실 레이아웃 또는 두 번째 slice/variant

## 다음 승인 질문

위 범위 그대로 한 건을 제작하려면 `C4-S1 범위 승인`으로 결정한다. 승인은 이 비생산 대표 slice의 Blender/렌더 제작만 열며 production/runtime/확장 모듈 승격은 열지 않는다.
