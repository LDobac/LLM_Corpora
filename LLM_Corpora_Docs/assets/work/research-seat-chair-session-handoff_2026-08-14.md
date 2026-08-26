# 연구 좌석 의자 재앵커 세션 인계 — 2026-08-14

이 문서는 연구 좌석용 새 의자 스타일 재앵커 작업의 세션 종료 상태를 기록한다. 기존 기획 규칙을 변경하는 문서가 아니며, 사용자 승인 범위와 다음 작업의 중단 경계를 재현하기 위한 인계 기록이다.

## 종료 상태

- 사용자는 새 의자의 흰색 외곽 셸, 청회색 인셋, 굵고 단순한 고급 미니어처 형태를 승인했다.
- 0° 방향은 `grid +y`, 화면에서 등받이 오른쪽·좌판 앞쪽 왼쪽 위로 승인됐다.
- 90° 방향은 `grid +x`, 화면에서 등받이 왼쪽·좌판 앞쪽 오른쪽 위로 승인됐다.
- 0° 위치 B와 pairwise depth r09가 사용자 승인됐다.
- 90° 위치 C와 pairwise depth r11이 사용자 승인됐다.
- 사용자는 이 지점에서 작업을 일단 종료하고 세션을 보관하기로 했다.
- 새 의자는 아직 기존 canonical ergonomic chair r01을 대체하지 않는다. 기존 승인본은 삭제하거나 덮어쓰지 않는다.

## 승인된 하위 범위

### 공통 디자인과 방향

- 디자인 기준 0° 원본:
  - `drafts/reference/research-seat-chair-style-reanchor_corrected-0deg_r02_raw.png`
  - `drafts/reference/research-seat-chair-style-reanchor_corrected-0deg_r02_alpha.png`
- 90° 방향 원본:
  - `drafts/reference/research-seat-chair-style-reanchor_90deg_r02_attempt02_raw.png`
  - `drafts/reference/research-seat-chair-style-reanchor_90deg_r02_attempt02_alpha.png`
- 90° 방향 승인 기록:
  - `approved/reference/research-seat-chair-style-reanchor_90deg-direction_r02.approval.yaml`
- 방향 명칭은 화면 기준이 아니라 캐릭터/가구가 향하는 grid 방향 기준이다.

### 0° 배치와 깊이

- 방향: `[0, 1]`, grid `+y`
- 선택 중심: `[0.96, 0.51]`
- 현재 검토 크기: `204×240px@4x`
- 승인 합성:
  - `review/reference/research-seat-chair-style-reanchor_0deg-selected-B-depth_r09.png`
- 승인 기록:
  - `approved/reference/research-seat-chair-style-reanchor_0deg-selected-B-depth_r09.approval.yaml`
- 승인된 깊이 관계:
  - 높은 등받이는 상판과 겹치는 구간에서 연속적으로 전경이다.
  - 삽입된 좌판과 팔걸이는 상판 뒤로 가려진다.

### 90° 배치와 깊이

- 방향: `[1, 0]`, grid `+x`
- 선택 후보: C
- 선택 중심: `[0.540, 1.060]`
- 현재 검토 크기: `198×240px@4x`
- 승인 합성:
  - `review/reference/research-seat-chair-style-reanchor_90deg-selected-C-depth_r11.png`
- 1× 검토 미리보기:
  - `review/reference/research-seat-chair-style-reanchor_90deg-selected-C-depth_runtime-1x_r11.png`
- 승인 기록:
  - `approved/reference/research-seat-chair-style-reanchor_90deg-selected-C-depth_r11.approval.yaml`
- 승인된 깊이 관계:
  - 높은 등받이는 상판과 겹치는 구간에서 연속적으로 전경이다.
  - 좌판과 팔걸이는 상판 아래 삽입 구간에서 상판 뒤로 가려진다.
  - S2, S3와 서랍장은 실제 교차 구간에서 하부 의자보다 전경이다.
  - S1은 의자와 겹치는 구간에서 의자 뒤에 있다.

## r11 재현 및 검증

- 결정론적 생성 스크립트:
  - `drafts/reference/research-seat-chair-style-reanchor_90deg-selected-C-depth_r11.py`
- 메타데이터:
  - `drafts/reference/research-seat-chair-style-reanchor_90deg-selected-C-depth_r11.metadata.yaml`
- 의미 마스크 시트:
  - `review/reference/research-seat-chair-style-reanchor_90deg-selected-C-semantic-partition_r11.png`
- 교차 행렬:
  - `review/reference/research-seat-chair-style-reanchor_90deg-selected-C-overlap-matrix_r11.png`
- 최종 코드 경로 단계:
  - `review/reference/research-seat-chair-style-reanchor_90deg-selected-C-depth-diagnostic_r11.png`
- 자동 검수:
  - 의자 마스크 누락/초과/중복 `0/0/0`
  - visible RGBA 재구성 차이 `0`
  - 승인 책상 재생성 RGB 차이 `0`
  - 등받이–상판 중첩 `1243px@4x`, 전경 누락 `0`
  - 상판에 의해 가려진 좌판·팔걸이 `4618px@4x`
  - S2/S3/서랍장에 의해 가려진 하부 의자 `4226px@4x`
- 등받이 마스크는 `32px` 이상 주요 연결 성분이 1개다. 보존된 크로마키 안티앨리어싱 조각 때문에 raw 연결 성분 수는 84이며, 이는 별도 물체 84개를 뜻하지 않는다.

## 명시적으로 미승인인 항목

- 방향별 현재 검토 크기 `204×240px@4x`와 `198×240px@4x`를 canonical runtime scale로 확정하는 것
- 최종 가구/의자 origin과 Phaser 배치 원점
- 공통 contact shadow와 shadow metadata의 최종값
- 새 의자를 기존 canonical ergonomic chair r01의 공식 대체본으로 승격하는 것
- 최종 투명 런타임 알파 패키지
- 캐릭터 착석 접촉, 좌석 높이, 발 위치, 무릎 여유, 팔꿈치 각도, 손–키보드 도달, 모니터 시선 높이
- sit-idle/work 0°·90° 정지 자세와 애니메이션 프레임
- ImageGen 의자의 exact 2:1 orthographic 수학적 증명
- 보이지 않는 하부 구조까지 포함한 완전한 동일 3D 강체 회전 증명

## 보존해야 할 실패 이력

- 기존 실사형 ergonomic chair를 낮추기만 한 lower-seat r01/r02는 책상과 스타일 계열이 달라 중단됐다.
- 새 스타일 최초 r01은 0°로 잘못 라벨됐으나 90°처럼 읽혔다. 공식 90°로 자동 승격하지 않았다.
- 90° attempt01은 좌판 앞쪽이 screen-lower-right로 열리는 전방 제품 뷰라 rejected다.
- 0° provisional composite와 r03–r05 depth 결과는 잘못된 원점, 거친 마스크, 불완전한 등받이 분할 때문에 승인 근거로 사용하지 않는다.
- 실패본은 삭제하지 않고 draft/review 이력으로 유지한다.

## 다음 세션 재개 게이트

1. 이 인계 문서와 `assets/catalog/assets.yaml`의 `reference/research-seat-chair-style-reanchor` 항목을 먼저 읽는다.
2. 새 의자를 공식 대체하기 전에 0°/90° 방향 쌍의 runtime scale 정책을 승인받는다. 같은 높이 240px@4x에서 방향별 폭이 다른 것은 자연스러운 실루엣 차이지만, canonical 1× 크기는 아직 확정되지 않았다.
3. 승인된 scale에서 0°/90° 실제 base pivot과 최종 furniture origin을 결정론적으로 재계산한다.
4. 필요하면 공통 그림자를 별도 레이어와 메타데이터로 검토한다. 그림자를 원본 에셋에 굽지 않는다.
5. 그 다음에만 승인 캐릭터 C와 의자를 합성해 0°/90° 착석 접촉을 검수한다.
6. 착석 접촉 승인 후 sit-idle/work 정지 자세와 애니메이션 제작으로 진행한다.

다음 세션은 위 게이트를 사용자에게 다시 확인하기 전 ImageGen 재생성, canonical 교체, 캐릭터 착석 또는 런타임 패키징으로 넘어가지 않는다.

