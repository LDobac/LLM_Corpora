# C2 독립형 커피머신 1×1 실행 브리프 R1

## 상태와 승인 경계

`review candidate · 사용자 시각 승인 대기`

이 작업은 사전 양산 교정 C2의 구조·방향·접지·1배 기능 가독성과 scoped Common Lookdev R2 적용 적합성만 검증한다. stable asset/content ID는 `equipment/standalone-coffee-machine`으로 제안만 하며 확정하지 않는다. 사용자 승인 전 `work/approved`, catalog, runtime, Phaser 등록과 production authority를 만들지 않는다.

## 읽기 전용 권위 입력

- Common Lookdev R2 scoped approval: 재질 값·거칠기·specular 위계, B1 범위, 공통 카메라·조명·AgX·self-AO/그림자 분리·premultiplied-alpha 축소의 교정 입력이다. 최종 전역 production material authority가 아니다.
- Runtime package contract v1.0.0: 공용 world depth와 engine-separate S2 shadow 경계를 읽기 전용으로 따른다.
- C0 runtime package acceptance: C0 후속 게이트 완료 증거로만 사용하며 C2 형상이나 재질의 원본으로 복제하지 않는다.

모든 입력 경로와 SHA-256은 `c2_coffee_machine_spec.py`에 고정한다. 기존 research-seat, Bridge Bay, 시설 anchor, catalog, src/runtime은 수정하지 않는다.

## 고정 구조 계약

- 1 BU = 논리 타일 한 변, o000/o090 모두 1×1.
- 하나의 canonical mesh set에서 root를 footprint 중심 `(0.5, 0.5, 0)` 기준 `-90°` 강체 회전해 o090을 만든다.
- 독립형 바닥 장비이며 벽 부착형이나 테이블 소품으로 만들지 않는다.
- body → front panel/display → dispense bay/spout/tray의 최소 두 단계가 actual 1x에서 덩어리·명암으로 읽혀야 한다.
- 텍스트, 미세 아이콘, 컵, 소모품, 캐릭터 상호작용은 넣지 않는다.
- 패널·표시부·배출부는 B1 `0.008–0.012 BU`, 기본 `0.010 BU`, 국부 두께 25% 이하를 사용한다.

## 시각 후보

1. **A · Stepped Bay — 추천**: 좁은 crown과 계단형 body, 넓은 panel, 어두운 open bay, 금속 spout/tray를 세 층으로 분리한다. 1배 기능 판독과 작은 footprint 여백이 가장 명확할 것으로 예상한다.
2. **B · Portal Frame**: 넓고 낮은 cap과 금속 portal frame으로 장비감을 강화한다. 실루엣은 안정적이지만 actual 1x에서 panel과 portal이 한 덩어리로 뭉칠 위험이 A보다 크다.

두 후보만 렌더하고 추가 변형을 자동 생성하지 않는다.

## 렌더·검증 계약

- 직교 2:1, 64×32 타일, 80px 캐릭터 기준, 공통 projection basis.
- 1024×820 RGBA master-4x → 결정적 premultiplied-alpha 4×4 box → 256×205 actual 1x.
- 본체에는 self-AO만 허용한다. floor geometry와 baked floor/contact shadow는 금지한다.
- 접촉 그림자는 S2 8-ring ellipse용 metadata/overlay로만 기록한다.
- saved-scene inspection, mesh/local-matrix rigid invariance, footprint containment, ground contact, camera invariance, RGBA/alpha bleed, exact downsample, provenance hash를 검증한다.

최종 시트는 두 후보의 greybox, R2 o000/o090, actual 1x, footprint/origin/depth/S2 shadow overlay를 한 번에 제시하고 추천 A를 명시한다. 여기서 사용자 시각 승인 게이트로 정지한다.
