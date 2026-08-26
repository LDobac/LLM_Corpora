# 연구 좌석 세트 의자 배치 검수 r01

## 상태

`review · 의자 형태와 배치 미승인`

## 입력

- 승인 0° 책상: `../../work/approved/reference/research-seat-angular-l-desk_0deg_material-detail_r01.png`
- 승인 90° 책상: `../../work/approved/reference/research-seat-angular-l-desk_90deg_material-detail_r01.png`
- 승인 회전: `(x,y) → (y,2−x)`
- 기존 구조 검토에서 사용한 임시 의자 중심: 0° `[1.24,0.70]`

## 이번 검수 범위

- ImageGen을 사용하지 않고 검은 5발 캐스터형 태스크 체어의 중립 구조 블록아웃만 별도 제작한다.
- 0° 의자 전체 기하를 승인 회전식으로 변환해 90°를 파생한다. 좌우 반전이나 방향별 재설계는 사용하지 않는다.
- 승인된 책상 픽셀과 구조는 변경하지 않고 합성한다.
- 좌석 중심, 바닥 접지, 캐스터 회전 여유, 서랍·세 T 지지대와의 평면 충돌, 상판 하부와의 높이 여유를 검수한다.
- 캐릭터, 모니터, 키보드, 그림자, UI와 런타임 알파 패키지는 이번 범위에 포함하지 않는다.

## 임시 의자 기하

- 0° 중심: `[1.24,0.70]`
- 90° 중심: `[0.70,0.76]`
- 좌석 방향: 0°는 grid `−y`, 90°는 실제 회전된 grid `−x`
- 바닥 캐스터 envelope 반경: `0.22` grid unit
- 회전 검수 반경: `0.25` grid unit
- 좌판 높이: `z=0.30–0.38`
- 낮은 등받이 최고점: `z=0.64`
- 상판 하부: `z=0.67`

이 수치는 배치 검토 후보이며 사용자 승인 전 최종 의자 형태, 최종 충돌 geometry, Phaser origin 또는 런타임 규격으로 사용하지 않는다.

## 통과 조건

- 동일 의자 기하가 0°와 90°에서 같은 회전 관계로 읽힌다.
- 5개 캐스터가 바닥에 접지하고 논리 점유 내부에 있다.
- 회전 검수 envelope가 서랍장 및 세 T 지지대의 바닥 footprint와 교차하지 않는다.
- 좌판과 낮은 등받이가 상판 하부를 관통하지 않는다.
- 승인된 책상 이미지·좌표·재질은 변경되지 않는다.

## 승인 경계

이 검수의 사용자 승인은 의자 구조 블록아웃과 배치 중심, 충돌 없는 회전 여유만 고정한다. 캐릭터 착석 포즈, 손 도달, 눈높이, 최종 의자 시각 디테일, 원점, 그림자와 런타임 에셋은 후속 게이트다.

## 검토 이력

- r01: 평면 충돌 계산은 통과했으나 의자 레이어가 가까운 지지대 픽셀 위에 합성되어 깊이 순서가 잘못 읽혔다. `rejected`로 보존한다.
- r02: 의자 좌표·형태·회전·측정값은 유지하고 승인 책상의 가까운 지지대와 상판 원본 픽셀을 올바른 전경 순서로 복원했다. 현재 사용자 검토 대상이다.

## r03 — 사용자 의자 레퍼런스와 전면 배치

사용자는 r02의 낮은 중립 블록 의자 대신 첨부한 현대식 인체공학 사무 의자와 유사한 형태를 요청했고, 의자가 책상 아래가 아니라 사용자 측 **앞 공간**에 있어야 한다고 명시했다. 따라서 r02는 미승인 검토 이력에서 `rejected/superseded`로 전환한다.

형태 레퍼런스:

- `../../work/drafts/reference/research-seat-chair-form-reference_user-r01.png`
- SHA256: `5ACB36EC626F1DA967CE680B56F3026C5B3A419E106234BAD2112007E0B3F8DB`

고정 형태 항목:

- 두꺼운 검은 패브릭 좌판 1개
- 그래파이트 프레임과 회색 메시 인서트의 높은 등받이 1개
- 짧은 중앙 브래킷에 연결된 분리형 검은 헤드레스트 1개
- 검은 조절식 팔걸이 정확히 2개
- 높이 조절 중앙 기둥 1개
- 검은 5발 베이스와 바닥에 닿는 캐스터 정확히 5개

0°와 90°는 한 이미지에서 동시에 생성하지 않는다. 각각 의자 하나만 생성하고, 90°는 동일 의자의 반대쪽 실제 회전 뷰로 요청한다. 두 결과는 완전한 수학적 3D 회전 증명이 아니라 사용자 검토용 ImageGen 형태 후보이며, 부품 정체성과 비율은 시각 검수한다.

### 0° 생성 프롬프트

```text
Use case: stylized-concept
Asset type: isolated game-furniture chair form candidate for a 2:1 orthographic isometric management game
Input image 1: shape reference only. Preserve the recognizable ergonomic office-chair construction language, not the photo camera, exact proportions, brand, lighting, or background.
Primary request: Create exactly one compact premium-miniature ergonomic computer task chair, shown alone in one fixed rear three-quarter 0-degree orthographic 2:1 isometric view. This chair will later be placed in front of an approved L-shaped desk, facing toward the desk, so show the chair from behind and slightly above while keeping the seat and both armrests readable.
Required structure: one thick rounded black padded seat; one tall charcoal-gray framed mesh backrest with a clearly readable mesh inset; one separate compact upholstered headrest on a short central bracket; exactly two black adjustable armrests; one central height-adjustment column; one five-spoke black caster base with exactly five small wheels, all grounded and structurally connected.
Style/medium: clean stylized 3D render, contemporary computer-office furniture, high-quality miniature model, slightly thickened game-readable parts, mechanically plausible, not photorealistic and not a toy.
Projection: strict orthographic 2:1 isometric, no perspective convergence.
Materials: matte black fabric, dark graphite frame and arms, muted gray opaque mesh pattern, black molded plastic and powder-coated metal base.
Lighting: cool soft diffuse light from screen upper-left toward lower-right. No shadow.
Scene/backdrop: flat uniform #00ff00 chroma-key; no floor, gradient, texture or reflection.
Strict exclusions: desk, character, monitor, room, floor, tile grid, second view, text, UI, logo, watermark, extra furniture, sci-fi paneling and missing parts.
```

### 90° 생성 프롬프트

```text
Use case: precise-object-edit
Asset type: matching 90-degree game-furniture chair form candidate
Input image 1: direct identity and style target. Keep this exact generated ergonomic miniature chair.
Input image 2: original shape reference only.
Primary request: Render the exact same single chair after a true 90-degree world rotation for the matching second furniture orientation. Show one rear three-quarter orthographic 2:1 isometric view from the opposite side; not a horizontal mirror and not a redesign.
Preserve: compact proportions, seat, mesh back, separate headrest, exactly two armrests, central column, exactly five spokes and five grounded casters, materials, lighting, scale and margins.
Scene/backdrop: flat uniform #00ff00 chroma-key; no floor, shadow, text or extra objects.
```

### r03 배치

- 0° 중심: `[0.95,0.25]`, 책상 사용자 측 열린 전면, facing `[0,+1]`
- 90° 중심: `[0.25,1.05]`, 승인 회전 `(x,y)→(y,2−x)` 적용, facing `[+1,0]`
- 캐스터 평면 envelope 반경: `0.22`
- 회전 검토 반경: `0.25`
- 책상 이미지는 재생성하지 않고 승인 원본에 결정적으로 합성한다.
- 캐릭터는 아직 합성하지 않는다.

## 사용자 승인 — 2026-08-14

r03의 인체공학 의자 형태, 0°/90° 시각 방향 쌍, 그리고 책상 사용자 측 전면 배치를 사용자가 승인했다. 승인본은 `../../work/approved/reference/research-seat-ergonomic-chair-placement_r01.png`와 `research-seat-ergonomic-chair-placement_r01.metadata.yaml`로 고정한다.

승인 범위는 의자 형태와 다음 배치값이다.

- 0° 중심 `[0.95,0.25]`, facing `[0,+1]`
- 90° 중심 `[0.25,1.05]`, facing `[+1,0]`
- caster envelope 반경 `0.22`, turn-review 반경 `0.25`

의자의 최종 런타임 스케일, 착석 캐릭터의 엉덩이–좌판·발–바닥·무릎·팔·눈높이 접촉, 최종 furniture origin, 그림자 메타데이터, 런타임 알파 패키징은 이 승인에 포함되지 않는다.
