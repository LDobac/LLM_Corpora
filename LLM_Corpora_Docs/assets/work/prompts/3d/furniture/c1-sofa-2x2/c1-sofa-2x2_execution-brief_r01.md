# C1 소파 2×2 사전 양산 교정 앵커 실행 브리프 R1

## 상태와 승인 질문

`greybox·R2 scoped 재질 후보 검증 완료 · 사용자 시각 승인 대기`

이번 게이트는 2×2 소파의 구조·실루엣·footprint·방향·접지·actual 1× 가독성과 두 개 이하의 재질 후보를 판단한다. 추천안은 A다. 사용자 승인 전 stable catalog ID, runtime package, Phaser 등록, 좌석 수·착석 규칙과 양산은 승인 대상이 아니다.

## 확정 입력

- 직교 2:1 `common-camera-r1`, 1× 타일 `64×32px`, 서기 캐릭터 기준 `80px`
- Blender `1 BU = 논리 타일 한 변`, o000/o090 모두 논리 점유 `[2,2]`
- canonical pivot `[1,1,0]`, o090 강체 변환 `(x,y,z) → (y,2-x,z)`, 수동 화면 오프셋 `[0,0]`
- soft-furniture B3 `0.042 BU`, 승인 범위 `0.040–0.060 BU`
- common-lookdev R2는 scoped 공용 후보 입력이며 최종 production material 권위가 아님
- 본체 self-AO와 engine-separate S2 8-ring shadow 분리, 투명 RGBA, premultiplied-alpha 4×4 box downsample
- 기존 research-seat, Bridge Bay, 시설 승인 원본과 catalog/src/runtime은 읽기 전용·불변

## 구조 계약

- 하나의 canonical mesh hierarchy: underbody, base shell, 좌·우 arm, back shell, 좌·우 seat cushion, 좌·우 back cushion, 앞·뒤 metal plinth
- 팔걸이·등받이 shell과 쿠션은 별도 mesh/재질 역할로 유지
- 양 방향은 동일한 11개 mesh와 child local matrix를 공유하며 root rotation만 변경
- 물리 XY bounds `[0.10,0.18]–[1.90,1.82] BU`, 최저 Z `0.0 BU`
- seating capacity와 character attachment/contact는 이번 범위에서 정의하지 않음

## 재질 후보

| 후보 | shell | cushion fabric proxy | metal | 판단 |
| --- | --- | --- | --- | --- |
| A | R2 molded plastic steel blue | R2 concrete-resin의 명도·거칠기 proxy | anodized aluminum + powder-coated underbody | **추천** — actual 1× shell/cushion 위계가 가장 명확 |
| B | R2 molded plastic graphite | 동일 proxy | 동일 | 대안 — 어두운 shell 경계가 1×에서 합쳐질 위험 |

`concrete_resin`은 fabric production preset이 아니라 이번 게이트의 fabric 대용 value/roughness proxy다.

## 자동 검증

- Blender saved-scene 독립 검사
- 11/11 mesh hash, child local matrix, o090 root-only rigid transform
- 양 방향 2×2 점유, bounds containment, z=0 접지
- 고정 camera/ortho scale/1024×820 4× master와 256×205 1×
- 12/12 repeat-build body PNG SHA-256 일치
- 투명 corner, zero RGB at zero alpha, clipping, anti-aliased partial alpha
- greybox/A/B 동일 orientation alpha silhouette 동일성
- body PNG floor/contact shadow 없음; S2는 진단 overlay에서만 표시
- provenance SHA-256와 승인 제외 범위 기록

## 사용자 시각 게이트

다음 한 장에서 A/B, o000/o090와 actual 1×를 비교한다.

- `assets/work/review/3d/furniture/c1-sofa-2x2/sofa_c1-r01_A-B-visual-gate.png`

추천 A의 origin/depth/footprint/S2 shadow를 한 번에 보는 기술 시트:

- `assets/work/review/3d/furniture/c1-sofa-2x2/sofa_c1-r01_A-recommended_origin-depth-footprint-shadow.png`

시각 승인 시에도 승인 범위는 C1 구조·방향·선택된 재질 배치 후보로 제한한다. production material authority, stable ID 확정, runtime/package/catalog 승격과 양산은 별도 명시적 게이트가 필요하다.
