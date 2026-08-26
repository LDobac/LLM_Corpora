# C0 research-seat canonical handoff

## 문서 역할

이 문서는 C0 `research-seat` 3D 파일럿의 단일 canonical handoff다. 다음 작업자는 먼저 이 파일만 읽고 현재 권위, 완료 범위, 금지 범위와 재개 조건을 파악한 뒤 링크된 증거를 확인한다.

- 현재 상태: `4B r02`, `4C r01t01`, C0 2×2 placement와 `c0-r02t01` scoped visual approval까지 완료했다.
- 현재 런타임 상태: 검증된 draft PNG/metadata package는 존재하지만 최종 package contract acceptance, production 승격과 Phaser 연결은 미승인이다.
- 제작 방식: Blender 3D 장면이 구조·스케일·방향·피벗의 원본이며, Phaser는 고정 직교 2:1 카메라에서 렌더한 2D PNG만 사용한다. 실시간 3D 전환은 범위 밖이다.
- ImageGen 및 기존 2D 자료는 콘셉트·디자인 의도·이력 참고 전용이며 정확한 구조, 회전, 접촉과 최종 깊이의 권위가 아니다.

공식 전역 규칙은 [assets README](../../../../README.md), [에셋 기술 규격](../../../../에셋_기술_규격.md), [runtime README](../../../../runtime/README.md), [catalog](../../../../catalog/assets.yaml)을 따른다.

## C0 runtime candidate scoped visual approval

`furniture/research-seat.c0-r02t01-r2`는 사용자 시각 승인을 scoped approval로 기록했다. 이 승인은 현재 0°/90° 외관, R2 후보 재질 배정, C0 2×2 배치와 수정된 pixel origin만 승인한다. 최종 runtime package 계약이나 production 권위가 아니다.

- Approval: [research-seat_c0-r02t01.scoped-visual-approval.yaml](../research-seat-runtime-candidate/research-seat_c0-r02t01.scoped-visual-approval.yaml) — SHA-256 `F45AC895E826DE21B84AE377F9B4871D5C2A0CFCB3FB99F2748B82E1DB838A65`
- Manifest: [manifest.json](../../../drafts/runtime/furniture/research-seat/c0-r02t01/manifest.json) — SHA-256 `8251BE8F8629E05D7EA4E48DF12413BDD028FD6C2ACD46FEC263B865A2F75415`
- Validation: [validation.json](../../../drafts/runtime/furniture/research-seat/c0-r02t01/validation.json) — `49/49`, SHA-256 `4C8DB347B11518333E9847F0F6AF5DA2B3B1D1CCB554B15DE91A7E2EC9E6C675`
- 0° metadata: [furniture_research-seat_o000_c0-r02t01.metadata.json](../../../drafts/runtime/furniture/research-seat/c0-r02t01/furniture_research-seat_o000_c0-r02t01.metadata.json) — SHA-256 `AA6209A5F1055D7280A69771E8F79C7101C152549634A33F8FB801792AC40FC9`
- 90° metadata: [furniture_research-seat_o090_c0-r02t01.metadata.json](../../../drafts/runtime/furniture/research-seat/c0-r02t01/furniture_research-seat_o090_c0-r02t01.metadata.json) — SHA-256 `226AFF1F93982104B85E4672CAEF942753F749910206BAD0BF2876877D4904BE`
- Runtime origin 1×: 0° `[128.000031, 110.015120]`, 90° `[128.000015, 110.015114]`
- C0 placement: 양 방향 `[2,2]`, chair shift `0.614 BU`, centers 0° `[0.960,0.896]` / 90° `[0.896,1.040]`, rigid transform `[y,2-x,z]`
- `c0-r02`와 `c0-r01`은 superseded/history-only로 보존한다.
- 4B/4C/R2 원본은 이 승인으로 변경되지 않는다.

## 공식 권위 계층

아래 순서는 의존 순서다. 하위 단계는 상위 단계를 변경하거나 재해석하지 않는다.

| 순위 | 권위 | 승인 상태 | 역할 |
|---|---|---|---|
| 1 | `anchor/projection r03` | approved | 고정 직교 2:1 카메라와 64×32 타일 투영 |
| 1 | `anchor/scale r01` | approved | 1× 서기 캐릭터 80px 스케일 |
| 2 | `reference/research-seat-chair-3d-rigid-pair r02` | approved | C0 책상·의자의 구조, 방향, 배치와 0°/90° 강체 쌍 |
| 3 | `reference/research-seat-mannequin-seated-contact r01t01` | approved | 승인 가구에 대한 단순 마네킹 seated-contact 가능성 |

Projection/scale 원본:

- Projection metadata: [projection-technical-anchor_r03.metadata.yaml](../../reference/projection-technical-anchor_r03.metadata.yaml)
- Projection reference: [projection_anchor_r03.png](../../../../references/scale/projection_anchor_r03.png)
- Scale metadata: [scale-anchor_r01.metadata.yaml](../../reference/scale-anchor_r01.metadata.yaml)
- Scale reference: [scale_anchor_r01.png](../../../../references/scale/scale_anchor_r01.png)

`4C`는 정식 캐릭터나 애니메이션 권위가 아니다. `4B` 가구를 변경하지 않은 상태에서 접촉 가능성만 추가 승인한다.

## 4B desk-chair rigid pair

Catalog 기준은 `reference/research-seat-chair-3d-rigid-pair`, `approved_revision: r02`, `status: approved`다.

### 승인 수치

- 0° 의자 중심: `[0.960, 0.510]`
- 90° 의자 중심: `[0.510, 1.040]`
- 공통 변환: `x′=y`, `y′=2−x`, `z′=z`
- 수동 화면 보정: `[0.0, 0.0]`
- 동일 책상 메시: `11/11`
- 동일 의자 메시: `25/25`
- 결합 점유: 0° `[2,1]`, 90° `[1,2]`
- 책상–의자 충돌: 없음
- 좌판 상판 하부 진입, 등받이 상판 초과 높이, 고정 카메라: 통과

### 승인 및 핵심 산출물

- Approval: [research-seat-pilot_chair_0deg-90deg_rigid-pair_r02.approval.yaml](./research-seat-pilot_chair_0deg-90deg_rigid-pair_r02.approval.yaml)
- 0° Blender 원본: [research-seat-pilot_chair-desk_0deg-greybox_r02t01.blend](../../../drafts/3d/research-seat-pilot/research-seat-pilot_chair-desk_0deg-greybox_r02t01.blend)
- 90° Blender 원본: [research-seat-pilot_chair-desk_90deg-greybox_r02.blend](../../../drafts/3d/research-seat-pilot/research-seat-pilot_chair-desk_90deg-greybox_r02.blend)
- 0° metadata: [research-seat-pilot_chair-desk_0deg-greybox_r02t01.metadata.yaml](../../../drafts/3d/research-seat-pilot/research-seat-pilot_chair-desk_0deg-greybox_r02t01.metadata.yaml)
- 90° metadata: [research-seat-pilot_chair-desk_90deg-greybox_r02.metadata.yaml](../../../drafts/3d/research-seat-pilot/research-seat-pilot_chair-desk_90deg-greybox_r02.metadata.yaml)
- Pair validation: [research-seat-pilot_chair_0deg-90deg_rigid-validation_r02.json](../../../drafts/3d/research-seat-pilot/research-seat-pilot_chair_0deg-90deg_rigid-validation_r02.json)
- 0° scene manifest: [research-seat-pilot_chair-desk_0deg-greybox_r02t01.scene-manifest.json](../../../drafts/3d/research-seat-pilot/research-seat-pilot_chair-desk_0deg-greybox_r02t01.scene-manifest.json)
- 90° scene manifest: [research-seat-pilot_chair-desk_90deg-greybox_r02.scene-manifest.json](../../../drafts/3d/research-seat-pilot/research-seat-pilot_chair-desk_90deg-greybox_r02.scene-manifest.json)
- Review sheet: [research-seat-pilot_chair-desk_0deg-90deg-comparison_r02.png](../../../review/3d/research-seat-pilot/research-seat-pilot_chair-desk_0deg-90deg-comparison_r02.png)

### 생성·검증 스크립트

- Desk geometry: [research_seat_pilot_geometry.py](../../../drafts/3d/research-seat-pilot/research_seat_pilot_geometry.py)
- Desk rigid transform: [research_seat_pilot_rotation.py](../../../drafts/3d/research-seat-pilot/research_seat_pilot_rotation.py)
- Chair geometry: [research_seat_pilot_chair.py](../../../drafts/3d/research-seat-pilot/research_seat_pilot_chair.py)
- Chair rigid transform: [research_seat_pilot_chair_rotation.py](../../../drafts/3d/research-seat-pilot/research_seat_pilot_chair_rotation.py)
- 0° desk builder: [build_research_seat_pilot_0deg.py](../../../drafts/3d/research-seat-pilot/build_research_seat_pilot_0deg.py)
- 90° desk builder: [build_research_seat_pilot_90deg.py](../../../drafts/3d/research-seat-pilot/build_research_seat_pilot_90deg.py)
- 0° chair builder: [build_research_seat_pilot_chair_0deg.py](../../../drafts/3d/research-seat-pilot/build_research_seat_pilot_chair_0deg.py)
- 90° chair builder: [build_research_seat_pilot_chair_90deg.py](../../../drafts/3d/research-seat-pilot/build_research_seat_pilot_chair_90deg.py)
- Scene extractor: [extract_research_seat_chair_scene_manifest.py](../../../drafts/3d/research-seat-pilot/extract_research_seat_chair_scene_manifest.py)
- Pair comparator: [compare_research_seat_chair_scene_manifests.py](../../../drafts/3d/research-seat-pilot/compare_research_seat_chair_scene_manifests.py)
- Review-sheet builder: [make_research_seat_chair_0deg_90deg_comparison.ps1](../../../drafts/3d/research-seat-pilot/make_research_seat_chair_0deg_90deg_comparison.ps1)
- Tests: [test_research_seat_pilot_geometry.py](../../../drafts/3d/research-seat-pilot/test_research_seat_pilot_geometry.py), [test_research_seat_pilot_rotation.py](../../../drafts/3d/research-seat-pilot/test_research_seat_pilot_rotation.py), [test_research_seat_pilot_chair.py](../../../drafts/3d/research-seat-pilot/test_research_seat_pilot_chair.py), [test_research_seat_pilot_chair_rotation.py](../../../drafts/3d/research-seat-pilot/test_research_seat_pilot_chair_rotation.py)

이 스크립트들은 출력 경로가 고정되어 있다. 명시적 재생성 지시 없이 실행하면 canonical 증거 파일을 덮어쓸 수 있으므로 실행하지 않는다.

## 4C mannequin seated-contact

Catalog 기준은 `reference/research-seat-mannequin-seated-contact`, `approved_revision: r01t01`, `status: approved`다.

[calibration-batch.yaml](../../../preproduction-calibration/calibration-batch.yaml)의 `research-seat-pilot-4c-and-followup` 항목에는 이전 `pending-external-approval` 문구가 남아 있을 수 있다. C0의 4C 완료 여부는 catalog와 본 디렉터리의 4C approval이 더 높은 권위이며 `r01t01/approved`가 현재값이다. 해당 배치의 production lookdev·origin·packaging 후속 게이트는 여전히 미완료다.

### 승인 수치와 검증 결과

- 비율: `2.916059218`등신
- 서기 투영: `79.999997020px` at 1×, 승인 기준 `80px`
- 착석 투영: 0° `73.937411159px`, 90° `73.937398940px`
- 0° scene checks: `16/16`
- 90° scene checks: `16/16`
- 0°/90° pair checks: `16/16`
- 동일 마네킹 메시와 자식 로컬 행렬: `15/15`
- 동일 관절 포즈, 동일 desk-relative transform: 통과
- 골반–좌판: 접촉, 거리 `0`
- 양발–바닥: 좌/우 모두 gap `0`
- 등–등받이: 0° `0`, 90° `0.000000030 BU`
- 무릎–상판 하부 여유: 양 방향 `0.125000067 BU`
- 무릎–서랍 여유: 통과
- 팔꿈치–팔걸이 충돌: 없음
- 중립 손의 향후 작업점 도달 범위: 통과
- 마네킹–책상 관통: 없음
- 고정 카메라와 실제 3D 깊이 가림: 통과
- 90° 가구가 승인 4B r02와 일치: 통과

`r01`은 양쪽 상완이 상판 앞모서리를 관통한 rejected diagnostic이다. 승인 `r01t01`은 0° 원본의 양쪽 어깨와 팔꿈치를 local y `-0.030 BU` 이동한 표적 수정이며 방향별 재포즈나 메시 수정은 없다.

### 승인 및 핵심 산출물

- Approval: [research-seat-pilot_mannequin-seated-contact_r01t01.approval.yaml](./research-seat-pilot_mannequin-seated-contact_r01t01.approval.yaml)
- 0° Blender 원본: [research-seat-pilot_mannequin-desk-chair_0deg-greybox_r01t01.blend](../../../drafts/3d/research-seat-pilot/research-seat-pilot_mannequin-desk-chair_0deg-greybox_r01t01.blend)
- 90° Blender 원본: [research-seat-pilot_mannequin-desk-chair_90deg-greybox_r01t01.blend](../../../drafts/3d/research-seat-pilot/research-seat-pilot_mannequin-desk-chair_90deg-greybox_r01t01.blend)
- Metadata: [research-seat-pilot_mannequin-desk-chair_0deg-90deg_r01t01.metadata.yaml](../../../drafts/3d/research-seat-pilot/research-seat-pilot_mannequin-desk-chair_0deg-90deg_r01t01.metadata.yaml)
- Pair validation: [research-seat-pilot_mannequin_0deg-90deg_contact-validation_r01t01.json](../../../drafts/3d/research-seat-pilot/research-seat-pilot_mannequin_0deg-90deg_contact-validation_r01t01.json)
- 0° scene manifest: [research-seat-pilot_mannequin_0deg_scene_r01t01.json](../../../drafts/3d/research-seat-pilot/research-seat-pilot_mannequin_0deg_scene_r01t01.json)
- 90° scene manifest: [research-seat-pilot_mannequin_90deg_scene_r01t01.json](../../../drafts/3d/research-seat-pilot/research-seat-pilot_mannequin_90deg_scene_r01t01.json)
- Review sheet: [research-seat-pilot_mannequin_0deg-90deg_seated-contact-comparison_r01t01.png](../../../review/3d/research-seat-pilot/research-seat-pilot_mannequin_0deg-90deg_seated-contact-comparison_r01t01.png)

### 생성·검증 스크립트

- Mannequin specification: [research_seat_pilot_mannequin.py](../../../drafts/3d/research-seat-pilot/research_seat_pilot_mannequin.py)
- 0° builder: [build_research_seat_pilot_mannequin_0deg.py](../../../drafts/3d/research-seat-pilot/build_research_seat_pilot_mannequin_0deg.py)
- 90° whole-assembly rigid builder: [build_research_seat_pilot_mannequin_90deg.py](../../../drafts/3d/research-seat-pilot/build_research_seat_pilot_mannequin_90deg.py)
- Scene extractor: [extract_research_seat_mannequin_scene.py](../../../drafts/3d/research-seat-pilot/extract_research_seat_mannequin_scene.py)
- Pair comparator: [compare_research_seat_mannequin_manifests.py](../../../drafts/3d/research-seat-pilot/compare_research_seat_mannequin_manifests.py)
- Review-sheet builder: [make_research_seat_mannequin_0deg_90deg_comparison.ps1](../../../drafts/3d/research-seat-pilot/make_research_seat_mannequin_0deg_90deg_comparison.ps1)
- Tests: [test_research_seat_pilot_mannequin.py](../../../drafts/3d/research-seat-pilot/test_research_seat_pilot_mannequin.py)

이 스크립트들도 승인 증거와 같은 고정 출력 경로를 사용한다. canonical 파일에서 직접 재실행하거나 저장하지 않는다.

## Superseded와 history-only 경계

다음 값과 자료는 삭제하지 않고 이력으로 보존하지만 C0 3D 원본을 배치하거나 깊이 정렬하는 데 사용하지 않는다.

- 기존 2D 90° 수동 합성 중심 `[0.540, 1.060]`은 공식 3D 위치 기준으로 superseded다. 공식 90° 중심은 `[0.510, 1.040]`이다.
- 4B `r01`의 실제 평가 중심 `[0.0, 2.0]`은 실패한 append/행렬 평가 diagnostic이며 rejected다.
- 기존 2D 0° 중심 `[0.960, 0.510]`은 숫자가 공식 3D 중심과 같지만, 2D paste 좌표가 권위인 것은 아니다.
- 기존 2D depth composite의 수동 마스크, pairwise layer rule, proxy clearance와 화면 좌표 보정은 history-only다. 실제 깊이와 가림은 승인 Blender 장면의 3D 위치와 고정 카메라가 결정한다.
- `reference/research-seat-chair-style-reanchor` 계열 ImageGen/2D 이미지는 흰색 외피·청회색 인셋의 디자인 의도와 검토 이력만 보존한다. 구조, 방향, 중심, 피벗과 접촉 원본이 아니다.
- 과거 2D 작업의 상세 이력은 [research-seat-chair-session-handoff_2026-08-14.md](../../../research-seat-chair-session-handoff_2026-08-14.md)에 남아 있으나 이 문서보다 우선하지 않는다.

## 승인된 것과 미승인인 것

### 승인됨

- 고정 projection r03, 64×32 타일, 80px 서기 스케일
- 4B 책상·의자의 구조, 방향, 중심, 0°/90° 강체 변환, 점유와 물리 여유
- 4C 단순 마네킹의 중립 seated-contact 가능성, 접촉·충돌·도달 범위와 0°/90° 동일 포즈

### 미승인·미생성

- C0 production material과 production light 적용
- 공용 material/light preset의 생산 권위
- 정식 캐릭터 디자인과 재질
- `sit-idle`, 타이핑 `work`, 손–키보드 접촉과 애니메이션
- final origin, canvas, opaque bounds와 per-asset shadow metadata
- 투명 runtime PNG 패키지
- Phaser asset key, preload, placement/origin 연결
- GLB 실시간 로딩 또는 Phaser 실시간 3D 전환

미승인 항목을 승인된 4B/4C 파일명 아래에 저장하거나 catalog/runtime 상태로 승격하지 않는다.

## C0 소유권과 수정 금지 경계

C0 research-seat 원본 소유자는 이 `research-seat-pilot` 작업영역이다.

- 이 디렉터리의 4B/4C approval과 본 README가 canonical 승인 경계다.
- 위에 열거한 4B/4C Blender 원본, 생성·검증 스크립트, manifest, validation, metadata와 review sheet를 다른 배치가 수정·복제 후 원본으로 대체하거나 재승인해서는 안 된다.
- 다른 배치는 C0를 read-only 의존성 또는 회귀 control로만 사용한다.
- 후속 C0 vertical slice도 승인 원본을 직접 덮어쓰지 않는다. 별도 revision/작업 디렉터리에서 파생 후보를 만들고 source path와 SHA-256을 기록한다.
- 공용 material 또는 character 규칙을 C0 내부에서 독자적으로 변경하지 않는다.
- 방향별 모델, 방향별 포즈, 화면 좌표 보정 또는 수동 depth composite를 새 권위로 만들지 않는다.
- 사용자 또는 C0 소유 작업의 명시적 지시 없이는 production material/light, pose, origin/canvas, runtime PNG/Phaser 작업을 시작하지 않는다.

## 다음 시작 조건

아래 남은 조건이 충족되기 전에는 production 승격이나 Phaser 연결을 시작하지 않는다.

1. `common-lookdev-anchor R2` scoped visual approval — 충족
   - 승인 기록: [common-lookdev-anchor_r02.scoped-visual-approval.yaml](../common-lookdev-anchor/common-lookdev-anchor_r02.scoped-visual-approval.yaml)
   - 이는 C0 후보 시각 검증 입력이며 공용 material production authority는 아니다.
2. Phaser 전역 64×32 재기준화의 메인 통합 완료
   - 메인 저장소: [LLM_Corpora](../../../../../..)
   - 구현 인수 자료: [phaser-64x32-rebaseline-handoff_2026-08-15.md](../../../runtime-packaging/phaser-64x32-rebaseline-handoff_2026-08-15.md)
   - 현재 인수 자료의 상태는 `구현 완료, main 통합 대기`다. Task worktree의 189 tests/build 통과는 구현 증거지만 메인 통합 완료 증거가 아니다.
   - 통합된 메인 상태에서 `npm test`와 `npm run build`가 모두 통과해야 한다. 다른 worktree의 국소 통과를 대체 증거로 쓰지 않는다.
3. Research-seat runtime packaging 계약 확정 — 미충족
   - 현재 상태 기록: [calibration-batch.yaml](../../../preproduction-calibration/calibration-batch.yaml)
   - 현재 `phaser-runtime-packaging-contract`는 `pending-approval`이다.
   - [runtime README](../../../../runtime/README.md)와 기술 규격만으로 per-asset canvas/origin 계약이 승인됐다고 추정하지 않는다. 승인 record 또는 명시적으로 확정된 계약 문서가 생긴 뒤 진행한다.

## 다음 작업자 재개 절차

1. **이 문서를 먼저 읽는다.** Catalog나 오래된 2D handoff부터 시작하지 않는다.
2. **권위 상태를 대조한다.** projection `r03`, scale `r01`, 4B `r02`, 4C `r01t01`, C0 2×2 placement `r01`, common-lookdev `R2`와 C0 `c0-r02t01` scoped approval을 확인한다.
3. **승인 증거를 검증한다.** 4B/4C/R2/C0 approval에 기록된 Blender, validation과 review sheet의 경로 및 SHA-256을 실제 파일과 대조한다. 불일치하면 즉시 중단하고 원본 소유자에게 보고한다.
4. **남은 시작 조건을 각각 증명한다.** Phaser 메인 통합의 test/build 결과와 approved runtime packaging 계약이 모두 있어야 한다. 하나라도 없으면 production 승격을 시작하지 않는다.
5. **새 vertical-slice 작업영역을 만든다.** 승인 4B 0° 원본을 read-only source로 참조하거나 결정적으로 복제하되 canonical 경로에 저장하지 않는다. 파생 metadata에 source path, revision과 SHA-256을 기록한다.
6. **승인 lookdev만 적용한다.** 승인된 공용 material/light/camera/color-management revision을 C0 책상·의자에 적용한다. C0에서 공용 preset 값을 새로 정의하지 않는다. 4C 마네킹은 접촉 회귀 검증용이며 production material을 적용하거나 runtime 캐릭터로 포함하지 않는다.
7. **같은 조합을 강체 회전한다.** 90°를 새로 모델링하지 않고 승인 변환 `x′=y`, `y′=2−x`, `z′=z`를 사용한다. C0 2×2 centers와 4B/4C 구조·접촉 회귀를 분리해 검사한다.
8. **확정된 출력 계약으로 렌더한다.** 고정 직교 2:1 카메라, 투명 body PNG, 별도 엔진 shadow 원칙을 지키고 계약이 지정한 canvas/origin/opaque bounds를 사용한다. 계약에 없는 값을 추정하지 않는다.
9. **runtime vertical slice만 연결한다.** 확정 asset key와 경로로 Phaser 4 preload/render/placement를 연결한다. 실시간 3D 의존성은 추가하지 않는다.
10. **검증 후 승인 게이트에서 멈춘다.** 동일 메시·강체 변환, 양 방향 `[2,2]`, 접촉 회귀, 투명 PNG, canvas/origin, 1× 판독성, Phaser 배치를 검증하고 메인 저장소에서 `npm test`와 `npm run build`를 통과시킨다. package contract 승인 전 catalog `runtime` 승격이나 기존 canonical 파일 교체를 하지 않는다.

## 현재 종료점

C0 `c0-r02t01`은 scoped visual approval 상태다. 현재 해야 할 일은 승인 원본과 후보 package를 보존하고, Phaser 64×32 메인 통합 및 최종 runtime package contract acceptance를 기다리는 것이다. catalog/production 승격, Phaser 등록, 재렌더 또는 새 제작은 현재 범위가 아니다.
