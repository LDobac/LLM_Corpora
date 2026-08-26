# C4 시설 앵커 장기 인수 문서

## 상태

`C4-A B 제한 승인 · C4-B W1 제한 승인 · C4-C K2 제한 승인 · 최소 C4 geometry/assembly 합격 · C4-S1 L1 비생산 대표 slice 제한 시각 승인 · production/runtime 미승인`

이 문서는 바닥·벽·코너와 후속 문/창 확장에 필요한 3D→2D 시설 앵커 작업의 장기 인수 경계다. 확정 규칙, 이번 작업에서 받은 결정, 검증 제안과 아직 승인되지 않은 후보를 분리한다.

## 소유 경계

이 작업이 소유하는 범위는 다음과 같다.

- C4-A: 1×1 바닥 앵커
- C4-B: 단일 타일 길이 직선 벽 경계 앵커
- C4-C: 내부 코너 앵커
- 조립 검증: 2×2 바닥 반복, 직선 벽 반복, 직선 벽→내부 코너, 최소 사무실 조립
- 시설 모듈의 Blender 원본, 결정적 생성/검사 스크립트, metadata, validation, 리뷰 시트와 provenance

읽기 전용이며 수정하지 않는 범위는 연구 좌석 C0, 가구·캐릭터, 기존 runtime packaging 계약 파일과 Phaser 코드다. 외부 코너, 벽 끝마감, 문, 창, T/십자 접합과 전체 사무실 레이아웃은 최소 C4 승인 뒤에만 별도 확장 게이트로 제안한다.

## 시설 전용 경로

| 상태 | 경로 | 규칙 |
| --- | --- | --- |
| drafts | `assets/work/drafts/3d/facilities/c4-starter-office-anchors/` | Blender, 스크립트, metadata, validation, provenance |
| review | `assets/work/review/3d/facilities/c4-starter-office-anchors/` | 1× 실제 크기, 확대, overlay, 조립 비교 시트 |
| approved | `assets/work/approved/3d/facilities/c4-starter-office-anchors/` | 사용자 승인 뒤에만 생성/승격 |
| prompts | `assets/work/prompts/facilities/c4-starter-office-anchors/` | 실행 브리프와 승인 질문 |

카탈로그, `assets/runtime`, 게임 소스는 이 단계에서 수정하지 않는다.

## 감사 결과

### 완료·확정

- 직교 2:1, 1×1 `64×32px`, `1 BU = 1 tile edge`, 투명 RGBA, no baked floor shadow가 확정됐다.
- C4 최소 구성은 1×1 바닥, 단일 타일 직선 벽 경계와 내부 코너다.
- 필수 이웃 검사는 2×2 바닥, 동일 축 직선 벽 반복, 직선 벽→내부 코너다.
- common-lookdev-anchor R2는 scoped common-candidate로 시각 승인됐고 고정 카메라·AgX·3-light·alpha/shadow 분리 검증 입력으로 사용할 수 있다.
- C0 `c0-r02t01` 시각 승인 기록이 존재하므로 교정 문서의 “C0 승인 전 C1~C4 제작 금지” 선행 조건과 C4 geometry 착수는 양립한다.
- runtime depth/shadow의 새 사용자 결정으로 base surface와 engine shadow 분리, 공용 occludable world-depth, pixel depth anchor, `(Y, X, stable instance ID)` tie-break, S2 8-ring ellipse가 시설 metadata 입력으로 확정됐다.

### 미완료·차단 유지

- common-lookdev R2는 최종 `anchor/material` production authority나 C4 개별 재질 배정 승인이 아니다.
- 시설 runtime packaging 전체 승인, Phaser 반입과 catalog/runtime 승격은 미완료다.
- 전면 벽 cutaway/숨김 정책은 최소 C4 조립 증거 뒤 사용자 게이트가 필요하다.
- C4-B/C가 단일 sprite/depth anchor로 올바른 가림을 표현하지 못하는지는 실제 조립 검증 전까지 미정이다.

### 기존 초안과 새 결정 비교

| 항목 | 기존 runtime 계약 초안 | 2026-08-15 새 확정 입력 | 영향 |
| --- | --- | --- | --- |
| body depth | D2: facility/furniture/character class band 유지, band 안 pixel anchor | 시설·가구·장비·캐릭터가 하나의 공용 occludable world-depth | C4-B/C 조립 가림, metadata, 이후 Scene adapter 설계 |
| tie-break | `(Y, X, stable ID)` | 동일 | 변경 없음 |
| shadow | S2 8-ring ellipse 권고 | S2 8-ring ellipse 확정 | 시설 metadata에 kernel 경계 기록 |
| floor | floor band | base surface 별도 pass | C4-A는 common body sort에 참여하지 않음 |

기존 파일은 `draft`이고 이번 사용자가 최종 경계를 명시했으므로 원 계약 파일은 수정하지 않고, 시설 산출물에서 D2 class-band 권고를 superseded input으로 기록한다. 전체 runtime package가 승인됐다고 확대 해석하지 않는다.

## 공통 metadata 요구

모든 C4 모듈은 최소 다음을 기록한다.

- module/candidate ID, 승인 상태, footprint 또는 boundary 점유, orientation
- canvas, pixel-authoritative origin, ground/boundary contact, opaque bounds
- pixel depth anchor와 `P + (A - O)` world-depth 계산 계약
- 가림 기준선/구간; 필요하면 segmented render part 또는 복수 anchor 제안
- 반복 seam과 맞닿는 pixel 좌표, 허용 이웃 조합
- alpha/bleed/잘림 검사, body PNG에 baked shadow가 없다는 증거
- engine shadow의 별도 pass 여부와 S2 8-ring kernel 참조
- Blender 장면·결정적 스크립트·검증·리뷰 산출물 SHA-256

바닥은 base surface라 common occludable sort에 참여하지 않지만 벽·가구 접촉 진단을 위해 near vertex의 pixel depth reference와 두 near-edge baseline을 기록한다.

## 순차 게이트

1. C4-A 바닥 A/B seam 후보의 기술 검증과 사용자 시각 선택
2. 선택된 바닥을 회귀 기준으로 C4-B 직선 벽 geometry 제작·시각 승인
3. C4-C 내부 코너 geometry 제작·시각 승인
4. 세 모듈 seam/가림/alpha/depth 조립 검증과 최소 사무실 조립
5. 전면 벽 cutaway/숨김 정책과 필요 시 segmented parts/multiple anchors 사용자 결정
6. 최소 C4 합격 뒤 외부 코너·끝마감·문·창·T/십자 접합 확장 우선순위 제안

어느 geometry 승인도 production material, runtime packaging, catalog 등록 또는 확장 모듈을 자동 승인하지 않는다.

## C4-A 현재 제안

- A: clean butt joint. 추가 리빌 없이 연속 base surface로 반복한다.
- B: micro reveal. 각 타일 top panel을 `0.018 BU` inset하고 opaque underlay를 `0.012 BU` 낮춰 반복 seam을 1×에서 읽게 한다.
- 두 후보가 바꾸는 변수는 repeat seam treatment 하나뿐이다.
- 두 후보 모두 neutral technical greybox이며 R2 개별 재질 배정이 아니다.
- 사용자 선택 전 둘 다 `review-candidate-not-approved`다.

## C4-A R1 실행 결과

- Blender 원본: `c4-a-floor/facility-floor_c4a-r01_candidates.blend`
- metadata: `c4-a-floor/facility-floor_c4a-r01.metadata.json`
- validation: `c4-a-floor/facility-floor_c4a-r01.validation.json`
- provenance: `c4-a-floor/facility-floor_c4a-r01.provenance.sha256.json`
- 리뷰 시트: `assets/work/review/3d/facilities/c4-starter-office-anchors/c4-a-floor/facility-floor_c4a-r01_A-B-visual-gate.png`
- 테스트: spec 7/7, saved-scene 5/5
- 자동 기술 검증: 95/95 pass
- 실제 1× pixel-authoritative origin: `[36.000046, 20.015129]`
- 실제 1× diagnostic pixel depth anchor: `[36.000046, 36.015126]`
- 2×2 내부 seam alpha hole: A `0`, B `0`
- seam 명도 차이(linear): A `-0.001307189`(연속면), B `0.052287579`(리빌 가시)

이 수치는 기술 합격 증거이며 사용자 시각 승인을 대신하지 않는다.

## C4-A 사용자 결정 — 2026-08-15

- 사용자 응답: `B 승인`
- 승인 범위: C4-A 1×1 바닥의 geometry greybox와 `0.018 BU` micro reveal / `0.012 BU` underlay drop 반복 seam 처리
- 회귀 기준: 후보 B의 단일 타일과 2×2 반복 산출물
- 후보 A: 이력 비교용으로 보존하되 후속 C4-B/C 회귀 바닥으로 사용하지 않는다.
- 승인 제외: production material, common-lookdev 최종 권위, runtime package, catalog 등록, Phaser 통합, 엔진 shadow 구현
- 기술 검증과 시각 승인은 별도 기록이다. 승인 증서는 `assets/work/approved/3d/facilities/c4-starter-office-anchors/c4-a-floor/` 아래에 둔다.
- 이 결정으로 C4-B 직선 벽 geometry 후보 제작 게이트가 열렸다.

## C4-B R1 실행 결과

- 후보 W1: 높이 `1.62 BU`; R2 비생산 facility coupon의 판독 높이와 일치
- 후보 W2: 높이 `1.80 BU`; W1보다 약 11% 높은 비교 제안
- 공통 제안: 길이 `1.0 BU`, 두께 `0.18 BU`, neutral technical greybox
- Blender 원본: `c4-b-straight-wall/facility-wall_c4b-r01_candidates.blend`
- metadata: `c4-b-straight-wall/facility-wall_c4b-r01.metadata.json`
- validation: `c4-b-straight-wall/facility-wall_c4b-r01.validation.json`
- provenance: `c4-b-straight-wall/facility-wall_c4b-r01.provenance.sha256.json`
- 리뷰 시트: `assets/work/review/3d/facilities/c4-starter-office-anchors/c4-b-straight-wall/facility-wall_c4b-r01_W1-W2-visual-gate.png`
- 테스트: spec `8/8`, saved-scene `7/7`
- 자동 기술 검증: `294/294 pass`
- 실제 1× pixel-authoritative origin: `[64.000046, 124.022694]`
- O000 pixel depth anchor: `[32.000038, 124.022694]`
- O090 pixel depth anchor: `[96.000046, 124.022688]`
- 실제 투영 높이: W1 `63.490776px`, W2 `70.545307px`
- 양방향 2모듈 repeat seam: alpha hole 모두 `0`; 최대 seam luma range `0.002614379` linear
- body PNG와 C4-A B base-surface 조립 PNG를 별도 산출물로 생성했고, body의 floor sample alpha는 `0`으로 검증했다.
- body/composite의 transparent corner, zero RGB at zero alpha, no clipping과 no baked contact shadow가 모두 통과했다.
- provenance manifest의 기록 파일은 재검산 불일치 `0`건이다.

## C4-B 사용자 결정 — 2026-08-15

- 사용자 최종 응답: `W1 승인`
- 승인 범위: 높이 `1.62 BU`, 공용 두께 `0.18 BU`, C4-A B형 바닥과 결합하는 C4-B geometry greybox
- 회귀 기준: W1의 양방향 단일 body, C4-A B 조립, 동일 축 2모듈 반복 산출물
- W2: 비교 이력으로 보존하되 C4-C 회귀 벽으로 사용하지 않는다.
- 승인 제외: production material, runtime/package/catalog, 문·창, 외부 코너, T·십자 접합, front-wall cutaway
- 이 결정으로 C4-A B + C4-B W1을 고정 입력으로 한 C4-C 내부 코너 제작과 최소 사무실 조립 검증 게이트가 열렸다.

단일 anchor 충분성과 전면 벽 cutaway는 C4-B/C 조립 검증 전까지 pending이다.

## C4-C R1 실행 결과

- 고정 입력: C4-A B 바닥 + C4-B W1 높이 `1.62 BU` / 두께 `0.18 BU`
- 후보 K1: clean L-union, 코너 강조 없는 단일 연속 prism
- 후보 K2: 두 arm + `0.22 BU` square corner post
- 네 방향 O000/O090/O180/O270은 후보별 동일 source mesh set의 rigid rotation
- Blender 원본: `c4-c-inner-corner/facility-corner_c4c-r01_candidates.blend`
- metadata: `c4-c-inner-corner/facility-corner_c4c-r01.metadata.json`
- validation: `c4-c-inner-corner/facility-corner_c4c-r01.validation.json`
- provenance: `c4-c-inner-corner/facility-corner_c4c-r01.provenance.sha256.json`
- 시각 리뷰: `assets/work/review/3d/facilities/c4-starter-office-anchors/c4-c-inner-corner/facility-corner_c4c-r01_K1-K2-visual-gate.png`
- 단일 anchor 반례: `assets/work/review/3d/facilities/c4-starter-office-anchors/c4-c-inner-corner/facility-corner_c4c-r01_single-anchor-counterexample.png`
- 테스트: spec `8/8`, saved-scene `7/7`
- 자동 기술 검증: `460/460 pass`
- 직선 W1→코너 seam alpha hole: K1 `0`, K2 `0`
- 2×2 최소 사무실의 두 connection seam alpha hole: 후보별 모두 `0`
- connection/office 최대 vertical seam luma range: `0.018300653` linear
- occlusion proof overlap: far/right arm↔probe `1664px`, front arm↔probe `1780px`
- O090/O270의 visible front arm 조건에서는 단일 corner sprite/depth anchor가 불충분하다. 최소 두 wall-arm occlusion segment/anchor 또는 segmented render part가 필요하다.
- K2 post pixel은 후속 runtime package 설계에서 가까운 arm 귀속 또는 세 번째 joint part가 필요하다. runtime은 구현하지 않았다.
- O180 두 전면 arm은 1×에서 바닥을 완전히 가려 body/floor-composite가 동일해졌으며, front-wall cutaway 필요성을 후속 사용자 게이트로 유지한다.
- provenance 기록 `119`개, SHA-256 재검산 불일치 `0`건

## C4-C 사용자 결정 — 2026-08-15

- 사용자 응답: `K2 승인`
- 승인 증서: `assets/work/approved/3d/facilities/c4-starter-office-anchors/c4-c-inner-corner/facility-corner_c4c-r01_K2.scoped-visual-approval.yaml` (`SHA-256 1373D2B70DDD14A71ED6E41C3CF1B87A2E5D9F7210AD4878DB8995744C0D27F9`)
- 승인 범위: 두 wall arm + `0.22 BU` square post 내부 코너 geometry greybox
- 회귀 기준: C4-A B 바닥, C4-B W1 높이 `1.62 BU` / 두께 `0.18 BU`, K2 네 방향 rigid rotation, W1→K2 연결과 2×2 최소 사무실 조립
- K1: 비교 이력으로 보존하되 후속 대표 시설 slice의 코너 입력으로 사용하지 않는다.
- 자동 기술 검증 `460/460`, spec `8/8`, saved-scene `7/7` 결과와 single-anchor counterexample은 승인 뒤에도 회귀 증거로 유지한다.
- O090/O270 visible-front-wall 조건의 단일 anchor 불충분성은 metadata 요구로 확정한다. 최소 두 wall-arm occlusion segment/anchor 또는 segmented render part가 필요하며 K2 post 귀속은 후속 runtime package 설계에서 정한다.
- 승인 제외: production material/common anchor 권위, runtime/package/catalog/Phaser 통합, segmented runtime 구현, front-wall cutaway, 외부 코너·끝마감·문·창·T/십자 접합과 전체 사무실 배치

이 결정으로 C4-A B + C4-B W1 + C4-C K2의 최소 C4 geometry/assembly 회귀 세트는 제한 합격했다. 이는 스타일/production/runtime/cutaway 합격으로 확대하지 않는다. 다음 게이트에서는 양산 전 느낌 확인용 대표 시설 slice 한 건의 범위만 제안하며, 별도 승인 전에는 Blender 제작을 시작하지 않는다.

## C4-S1 대표 시설 slice 범위 게이트

- 제안서: `assets/work/prompts/facilities/c4-starter-office-anchors/c4-s1-representative-facility-slice-scope-proposal_2026-08-15.md`
- 제안서 SHA-256: `91D533F9291C691EC78877F383F6CFA91A76834A6C5DBE67EC6A23BDD6B29348`
- 제안 범위: C4-A B `3×3` 바닥 + C4-B W1 far/rear 직선 벽 4개 + C4-C K2 O000 내부 코너 1개
- 목적: 양산 전 조형·seam·분리 pass·pixel-depth metadata 느낌 확인용 비생산 slice 한 건
- 전면 벽을 사용하지 않으므로 cutaway/segmented ordering은 해결 또는 승인하지 않고 기존 반례와 metadata 요구를 유지한다.
- 사용자 응답: `C4-S1 범위 승인`
- 상태: L1 Blender/분리 pass/리뷰 시트 제작과 기술 검증 완료. 사용자 제한 시각 승인 기록 완료.

## C4-S1 R1-L1 실행 결과

- 조립: C4-A B 바닥 `3×3` 9개 + C4-B W1 far/rear 벽 4개 + C4-C K2 O000 1개
- Blender: `c4-s1-representative-slice/facility-slice_c4s1-r01_L1.blend`
- metadata: `c4-s1-representative-slice/facility-slice_c4s1-r01_L1.metadata.json`
- validation: `c4-s1-representative-slice/facility-slice_c4s1-r01_L1.validation.json`
- provenance: `c4-s1-representative-slice/facility-slice_c4s1-r01_L1.provenance.sha256.json`
- 실행 브리프: `assets/work/prompts/facilities/c4-starter-office-anchors/c4-s1-representative-facility-slice-execution-brief_r01.md`
- 시각 리뷰: `assets/work/review/3d/facilities/c4-starter-office-anchors/c4-s1-representative-slice/facility-slice_c4s1-r01_L1-visual-gate.png`
- 실제 1× canvas: `256×192px`
- pass: base-surface only / common-world-depth body only / review composite. composite는 runtime sprite가 아니다.
- L1 비생산 look: floor top R2 steel-blue, reveal+K2 post R2 powder steel, W1+K2 arms R2 concrete resin. geometry/bevel 변경 없음.
- 테스트: spec `8/8`, saved-scene `7/7`
- 자동 기술 검증: `125/125 pass`
- 3×3 바닥 내부 seam 4개: alpha hole 모두 `0`, minimum alpha 모두 `1.0`
- W1 repeat 2개 + W1→K2 2개: alpha hole 모두 `0`, maximum luma range `0.018300653` linear
- base/body/composite: transparent corner, zero-alpha RGB `0`, clipping 없음
- body 실내 바닥 sample alpha `0`, base 벽 중간 높이 sample alpha `0`으로 pass 분리를 확인했다.
- body depth preview는 실제 pixel anchor와 `(Y, X, stable instance ID)`로 결정적 정렬된다.
- K2 O000은 이 slice에서 single order가 충분하지만 두 wall-arm occlusion segment/anchor를 metadata에 보존한다.
- O090/O270 visible-front-arm 반례, segmented part 요구와 front-wall cutaway는 미해결/미승인 상태로 유지한다.
- engine shadow는 렌더하지 않았고 body/base에 baked contact shadow가 없다.
- asset pass PNG와 metadata는 반복 실행에서 byte-identical했다. 리뷰 시트는 Blender의 temporal alpha dither를 제거하고 고정 font hash 기반 2D compositor로 전환해 byte-identical 재생성을 확인했다. `.blend` container byte hash는 Blender 저장 세션마다 달라질 수 있어 scene-manifest의 object matrix/mesh digest를 semantic deterministic boundary로 사용한다.
- provenance 기록 `36`개, SHA-256 재검산 mismatch `0`
- 최종 SHA-256: Blender `4B99E432B21E5A8D370B8D339EDC0FC6684A34F4B772698CF264E161B5CBC3D3`, scene manifest `7855772F121800FF33678ECDA0B9B3482DC01244C71F33D59A5F261770A905B4`, metadata `4FD215B23A85039C19F8976F5D5F4C065324677DF57ECC202170310E9BDE4BE4`, validation `E571BE42BF63191E6D03D60FE0308980F409727464FEA83189194D974C50E7E8`, provenance `CE4C14B518634382A6B3E0AB66A3B1A1785333B04739074EFEAFB133D516BBA6`, review sheet `6543FD30BBC636AB9F9AF583619A3DB7241D2AB3B78D070B4D8E218E6A43FD31`

기술 합격과 사용자 제한 시각 승인은 별도 기록이다. L1은 승인된 비생산 대표 시각 기준이지만 production material authority가 아니며, production/runtime/catalog로 승격하지 않는다.

## C4-S1 사용자 결정 — 2026-08-15

- 사용자 응답: `C4-S1 L1 시각 승인`
- 승인 기록: `assets/work/approved/3d/facilities/c4-starter-office-anchors/c4-s1-representative-slice/facility-slice_c4s1-r01_L1.scoped-visual-approval.yaml`
- 승인 기록 SHA-256: `AA3AF065C23D5F682DA0CCF1636BDEB31E240A0ED7E006191B0BECD86CDC9C1F`
- 제한 승인 범위: C4-A B `3×3` 바닥 타일링, C4-B W1 반복과 W1→K2 연결, C4-C K2 O000 post 리듬, L1 상대 명도 계층, base/body 분리 리뷰의 설명력
- 보존 지위: 최소 C4 회귀 입력을 조립한 양산 전 느낌 확인용 **비생산 대표 시설 slice 시각 기준**
- 승인 제외: production material/common-look 최종 권위, runtime/package/catalog/Phaser 등록, engine shadow 구현, front-wall cutaway, segmented runtime part, 외부 코너·끝마감·문·창·T/십자 접합, 전체 사무실과 추가 variant
- C4-C O090/O270 single-depth-anchor 반례와 복수 occlusion anchor/segmented part 요구는 해소되지 않았으며 그대로 유지한다.
- 별도 사용자 범위 승인 전에는 다음 시설 에셋이나 확장 후보를 제작하지 않는다.

## 정지 조건

- C4-A 시각 선택 전 C4-B 제작을 시작하지 않는다.
- 단일 anchor가 전면/후면 가림을 동시에 잘못 만드는 사례가 나오면 runtime 코드를 구현하지 않고 조립 리뷰 증거와 metadata 변경 제안으로 정지한다.
- 외부 코너·끝마감·문·창·T/십자 접합은 최소 C4 합격 전 제작하거나 production 승격하지 않는다.
