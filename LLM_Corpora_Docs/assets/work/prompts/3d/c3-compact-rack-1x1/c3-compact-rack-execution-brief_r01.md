# C3 컴팩트 랙 1×1 실행 브리프 R1

## 상태와 승인 경계

`review candidate · 사용자 시각 승인 대기`

이 작업은 사전 양산 교정 C3의 구조·실루엣·1×1 점유·o000/o090 강체 방향·접지·actual 1× 깊이 판독과 scoped Common Lookdev R2 적용 적합성만 검증한다. stable asset/content ID는 `equipment/compact-rack`으로 제안만 하며 확정하지 않는다. 사용자 승인 전 `work/approved`, catalog, runtime, Phaser 등록, production material authority와 양산을 만들지 않는다.

## 읽기 전용 권위 입력

- Common Lookdev R2 scoped approval: 재질 값·거칠기·specular 위계, B1/B2 범위, 공통 카메라·조명·AgX·self-AO/그림자 분리·premultiplied-alpha 축소의 교정 입력이다. 최종 전역 production material authority가 아니다.
- Runtime package contract v1.0.0: world depth, origin, engine-separate S2 shadow와 투명 RGBA 경계를 읽기 전용으로 따른다.
- Bridge Bay `r02p01` package acceptance: 선행 게이트 완료 및 64×32 packaging 증거로만 사용하며 C3 형상·재질 원본으로 복제하지 않는다.
- Projection r03와 Scale r01: 2:1/64×32/80px 비교 기준으로만 사용한다.

모든 입력 경로와 감사 시 SHA-256은 `c3_compact_rack_spec.py`에 고정한다. 기존 research-seat, Bridge Bay, 시설 anchor, catalog, `src/`와 runtime은 수정하지 않는다.

## 고정 구조 계약

- 1 BU = 논리 타일 한 변, o000/o090 모두 1×1.
- 하나의 canonical mesh set에서 root를 footprint 중심 `(0.5, 0.5, 0)` 기준 `-90°` 강체 회전해 o090을 만든다.
- 높은 수직 장비지만 모든 물리 바닥 지지는 1×1에 남고, origin/depth 증거는 인접 타일 관계와 분리해 기록한다.
- `carcass → rails → module masses → frosted-glass door`를 이름·기하·재질 역할로 분리한다.
- 보이는 모듈은 데이터의 U 수를 뜻하지 않는 `visual rhythm only` 구조다. 실제 U/슬롯 수를 확정하지 않는다.
- module line은 텍스처나 미세 선이 아니라 actual 1×에서 남는 최소 `0.075 BU` 수직 간격과 독립된 돌출 매스로 만든다.
- B1은 rail/module/glass-frame, B2는 carcass/plinth/cap에만 사용한다. 두께 대비 25% cap을 지킨다.
- 케이블, 발광 애니메이션, 캐릭터 유지보수, 텍스트·로고·미세 아이콘은 범위 밖이다.

## 시각 후보

1. **A · Split Spine — 추천**: 얇은 상부 crown, 분리된 좌우 carcass, 노출된 전면 rail과 중앙 spine, 네 개의 큰 module mass, inset frosted-glass door를 단계적으로 배치한다. 실제 1×에서 rail/carcass/module/glass와 세로 깊이 위계가 가장 명확할 것으로 예상한다.
2. **B · Framed Stack**: 더 넓은 carcass와 연속 외곽 frame, 세 개의 큰 module bank, 전면 전체형 frosted glass를 사용한다. 실루엣은 안정적이지만 actual 1×에서 frame과 glass가 더 쉽게 한 덩어리로 뭉칠 위험이 있다.

두 후보만 렌더하며 추가 변형을 자동 생성하지 않는다.

## 렌더·검증 계약

- 직교 2:1, 64×32 타일, 80px 캐릭터 기준, 공통 projection basis.
- 1024×820 RGBA master-4x → 결정적 premultiplied-alpha 4×4 box → 256×205 actual 1x.
- 본체에는 재질 노드 기반 self-AO만 허용한다. floor geometry와 baked floor/contact shadow는 금지한다.
- 접촉 그림자는 S2 8-ring ellipse용 metadata/overlay로만 기록한다.
- saved-scene inspection, mesh fingerprint/local-matrix 강체 불변성, footprint containment, ground contact, camera invariance, RGBA/alpha bleed, exact downsample, provenance hash를 검증한다.

최종 시트는 두 후보의 greybox, R2 o000/o090, actual 1×, footprint/origin/depth/S2 shadow overlay를 한 번에 제시하고 추천 A를 명시한다. 이 시트에서 사용자 시각 승인 게이트로 정지한다.

