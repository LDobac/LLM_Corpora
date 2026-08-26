# Common Lookdev Anchor — R2 공용 production material authority 실행 브리프

## 상태

`R2 active production material authority · 개별 에셋 배정/ID/runtime 권위 아님`

## 목적

4C seated-contact 시작 게이트가 통과한 뒤, 가구·시설 전반에서 재사용할 재질·조명·베벨 후보를 연구 좌석 한 형태에 과적합하지 않도록 검증한다. 이번 실행은 R1 한 번만 제작하며 R2 또는 T1을 자동 생성하지 않는다.

## 입력 권위와 경계

- 4B `research-seat-pilot_chair_0deg-90deg_rigid-pair_r02`: 구조, 0°/90° 강체 방향, 배치, 점유와 고정 카메라의 읽기 전용 회귀 control. 생산 재질·조명 권위가 아니다.
- 4C `research-seat-pilot_mannequin-seated-contact_r01t01`: R1 시작 조건이 충족됐다는 증거다. 마네킹은 이 장면에 반입하거나 재질을 적용하지 않는다.
- `main_visual_concept.png`: 분위기와 팔레트만 참고한다.
- 승인된 연구 좌석 0°/90° material-detail: 책상 한정 시각 회귀 참고다. 공용 Blender 재질 원본으로 사용하지 않는다.
- `projection-visual-style r01`: draft/history only. 정확한 투영, 카메라나 픽셀 기준으로 사용하지 않는다.

4B/4C 원본, 승인 기록, 검증 JSON과 `research-seat-pilot` 폴더는 수정하지 않는다. 연구 좌석 control은 4B 0° Blender 원본에서 결정적으로 복제하고 원본 경로와 SHA-256을 기록한다.

## R1 시도

### Baseline

현재 greybox의 Key/Fill/Rim 위치·에너지·크기를 읽기 전용 baseline으로 기록한다. 이 값은 승인된 production lighting이 아니다.

### Common Rig R1

- baseline과 같은 세 광원 위치와 크기를 사용해 주 광원 방향을 보존한다.
- Key 850 W, Fill 360 W, Rim 500 W로 후보 비율을 분리한다.
- 각 광원의 색, AgX 색 관리, world 강도를 명시적으로 기록한다.
- 물체 self-AO만 본체 음영에 사용한다. 바닥 형상이나 바닥 그림자는 본체 RGBA에 넣지 않는다.
- 접촉 그림자는 Phaser 엔진 별도 레이어용 메타데이터 후보로만 기록한다.

### Material R1

결정적 데이터에 다음 프리셋을 정의한다.

1. 분체도장 철
2. 그래파이트 성형 플라스틱
3. 청회색 성형 플라스틱
4. 양극산화 알루미늄
5. 콘크리트 수지
6. 서리 낀 유리

그래파이트와 청회색은 하나의 성형 플라스틱 재질군에 속한 두 색상 변형이다. 연구 좌석의 쿨 화이트 라미네이트는 이번 공용 후보에 추가하지 않는다.

### Bevel R1

- B1 `0.008–0.012 BU`: 패널 립, 장비 레일, 작은 프레임
- B2 `0.018–0.028 BU`: 금속 프레임, 캐비닛, 상판, 시설 패널, 유리 프레임
- B3 `0.040–0.060 BU`: 소파 셸·쿠션, 큰 성형 플라스틱 외곽
- 모든 베벨은 국부 두께의 25% 이하이며 방향별로 변경하지 않는다.

## 비생산용 Coupon

- Sofa: 넓은 하이라이트, B3 큰 반경과 쿠션 조립선
- Small equipment: B1 세부, 작은 패널 경계와 1배 표시등
- Server rack: 어두운 덩어리, 반복 패널, 알루미늄 레일과 frosted glass
- Facility wall/window: 반복 이음새, 프레임 두께, 콘크리트 수지와 유리 알파

이 형상은 material/bevel stress coupon일 뿐 C1~C4 교정 에셋이나 안정적 content/asset ID가 아니다.

## 비교 패키지

- 연구 좌석 control 및 네 coupon의 0°/90° R1 렌더
- 각 렌더의 결정적 4배 원본과 1배 축소본
- B1/B2/B3 적용 형태군을 표기한 전체 비교 시트
- 어두운 배경과 밝은 체크 배경에서 알파·유리·1배 가장자리를 판단할 가독성 시트
- 재질, rig, 카메라, AgX, 베벨, RGBA와 no-baked-floor-shadow 검증 JSON

## R1 승인 가능 범위

- 공용 재질 후보의 수치와 색상 변형
- Common Rig R1의 고정 광원·world·AgX 설정
- B1/B2/B3 범주와 형태군 매핑
- self-AO와 별도 엔진 접촉 그림자 경계
- 비생산 coupon 네 종류에서 확인한 1배 가독성 기준

## 명시적 미승인 범위

- 4B/4C 원본 또는 승인 범위 변경
- 연구 좌석 개별 생산 재질 배정
- 마네킹·정식 캐릭터 재질, sit-idle, work 또는 애니메이션
- 개별 에셋 origin, 접촉 그림자 값, runtime PNG와 Phaser 등록
- 패브릭, 피부, 머리카락, 목재, 데칼, 손상·오염과 추가 emissive 계열
- coupon을 실제 콘텐츠 ID 또는 생산 에셋으로 승격하는 것

## 리비전 규칙

- R1 검토에서 중단한다.
- 구체적 사용자 피드백이 있을 때만 전역 R2를 한 번 만든다.
- R2 이후에는 한 재질, 한 rig 변수 또는 한 bevel tier만 바꾸는 T1을 한 번 허용한다.
- 승인 전 `work/approved`, `runtime`, 카탈로그와 핵심 규칙 문서를 수정하지 않는다.

## R2 제한 교정 기록

- 계기: R1은 기술 검증을 모두 통과했으나, 시각 게이트에서 1배 명도·재질 위계 강화가 요청되었다. 서버랙 유리·레일·모듈 분리를 최우선으로 두었다.
- 형상 입력: `common-lookdev-anchor_r01.blend`의 coupon 컬렉션을 복제했다. R2 생성 전후 R1 파일 해시가 동일함을 검증했다.
- R1에서 고정: 카메라와 투영, 2:1·64×32·80px 규칙, AgX, 3광원과 world의 모든 값, coupon 형상과 방향, alpha/downsample 처리, self-AO 경계, no floor, no baked floor shadow.
- 허용된 R2 변수: 공용 preset의 `base_color_srgb`, `roughness`, `specular_ior_level`; B3 기본값은 기존 `0.040–0.060 BU` 범위 안에서 `0.050 BU`에서 `0.042 BU`로 낮췄다.
- 산출물: 별도 `r02` Blender, 4배 RGBA와 결정적 1배 렌더, R2 전체/가독성 시트, R1/R2 직접 1배 비교 시트, validation JSON, 저장 장면 inspection JSON, metadata.
- 결과: R2 기술 검증과 저장 장면 검사는 합격했고, 2026-08-15 책임자 시각 게이트에서 scoped common-candidate로 승인됐다.
- 승인 기록: `assets/work/approved/3d/common-lookdev-anchor/common-lookdev-anchor_r02.scoped-visual-approval.yaml`
- 승인 범위: 공용 R2 룩 후보, 공용 재질의 명도·거칠기·specular 위계, 범위 내 B3 기본값, 고정 카메라·AgX·3-light·alpha/shadow 분리·1배 가독성 계약만 해당한다.
- 미승인 유지: production material authority, 개별 에셋 배정, 연구 좌석/마네킹 생산 재질, runtime/Phaser 등록, stable coupon/content ID, T1.
- R1 처분: 기술 검증 합격 이력은 유지하되 visual authority 후보로는 `history/rejected-for-visual-authority`로 보존한다.
- 다음 소비 경계: C0 적용 수직 슬라이스 검증 입력으로만 사용한다. anchor/material의 최종 production authority나 개별 에셋 배정을 뜻하지 않는다.
- 정지 규칙: T1은 만들지 않는다. 다음 검증은 C0 적용 수직 슬라이스다.

## R2 공용 production material authority 승격

- 결정일: `2026-08-15`.
- 승격 결과: `PASS`. R2의 기존 재질 수치, B1/B2/B3, 고정 카메라, AgX, 공용 3광원, alpha/downsample, self-AO와 별도 S2 그림자 계약을 바이트 변경 없이 승격했다.
- canonical 데이터: `assets/work/drafts/3d/common-lookdev-anchor/common_lookdev_r2_data.py` (`SHA-256 2E6AB45089334F1223D727BCE5E8E32E0B1FE67F22B6946E22E2952A59EB4CCD`).
- canonical detached 권위 기록: `assets/work/approved/3d/common-lookdev-anchor/common-lookdev-anchor_r02c01.production-material-authority.yaml`.
- YAML 정정 이력: 최초 `r02` 권위 기록(`SHA-256 2D1D289B38DFA8340938A981917ECFEB003F2ED81E552A640A01571DB389F115`)은 `non_circularity` 하위 항목의 누락된 `:` 때문에 YAML 1.2에서 파싱되지 않는다. 원본은 hash-lock history로 보존하고, 계약·픽셀·소비자 배정 변경 없이 `r02c01`이 이를 대체한다.
- 교차 감사: Bridge Bay, C1 sofa A, C2 Portal Frame B, C3 Framed Stack B, C4-P1의 승인 PNG·Blend·validation·metadata와 저장 장면을 검사했다. 해시/metadata 40/40, Blender 저장 장면 45/45, 회귀+승격 단위 테스트 32/32가 통과했다.
- 역할 매핑 의미: 승인 소비자에서 검증된 `material-role`의 호환 allowlist다. 이 문서나 공용 권위 기록만으로 개별 에셋의 production material assignment를 승인하지 않는다.
- C1 경계: cushion의 `concrete_resin`은 1배 가독성 visual proxy이며 production fabric preset이 아니다.
- C4 경계: 시설 floor는 base-surface content다. shadow catcher 또는 baked floor shadow가 아니며, C4 검토 crop은 공용 카메라/1024×820 source basis를 대체하지 않는다.
- C2 provenance 주의: scoped 승인 시점의 rolling provenance 해시는 후속 runtime packaging 파일 추가로 변했지만, 승인 PNG·Blend·validation과 R2 의존 해시는 변하지 않았다. detached runtime acceptance가 해당 핵심 해시를 다시 잠그며, 상세 값은 승격 기록과 audit JSON에 보존한다.
- 계속 미승인: 개별 에셋별 재질 배정, 파생 색상, production fabric, 캐릭터/마네킹 재질, gameplay/catalog ID, runtime origin/depth/shadow/PNG 등록, coupon content ID.
- 소비 규칙: 공용 룩 수치와 계약은 새 production 검증의 canonical 입력으로 사용할 수 있다. 에셋별 assignment와 runtime 승격은 각 에셋의 별도 권위 기록을 요구한다.

## 새 채팅 인수 — 2026-08-16

### 1. 목적과 최종 상태

- 목적: 가구·시설 공통 R2 재질, 베벨, 카메라, AgX, 3광원, alpha/downsample와 그림자 분리 계약을 재사용 가능한 production material authority로 제공한다.
- 최종 상태: `완료 · 승인 · active-production-authority`.
- canonical revision은 `r02c01`이다. 새 룩 값이나 시각 revision이 아니라, 파싱 불가능했던 최초 r02 권위 문서의 YAML 문법만 고친 호환 revision이다.
- HOLD: 개별 에셋 material assignment, runtime 등록과 gameplay/catalog 결정은 이 권위로 진행하지 않는다.

### 2. Canonical 경로와 SHA-256

- Production material authority: `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\3d\common-lookdev-anchor\common-lookdev-anchor_r02c01.production-material-authority.yaml`
  - SHA-256 `6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928`
- Syntax correction approval: `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\3d\common-lookdev-anchor\common-lookdev-anchor_r02c01.syntax-correction-approval.yaml`
  - SHA-256 `D371698B6207D7DBD7DE8E5081BA617D77CFF7FDEE817D4C16D16145CB1692F2`
- YAML 1.2 correction validation: `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\common-lookdev-anchor\common-lookdev-anchor_r02c01.syntax-correction-validation.json`
  - SHA-256 `3EFAE2E1A6913AA73D36B3DDA53F4C53D9957B5194066BACF1AFCE46C8370990`
- Canonical deterministic data: `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\common-lookdev-anchor\common_lookdev_r2_data.py`
  - SHA-256 `2E6AB45089334F1223D727BCE5E8E32E0B1FE67F22B6946E22E2952A59EB4CCD`
- Reference Blender scene: `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\common-lookdev-anchor\common-lookdev-anchor_r02.blend`
  - SHA-256 `FACEF260FBBD89C41CC322CE792DD9949B56E85B73067E0AF6EFE791D74FA63D`
- Scoped visual source approval: `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\3d\common-lookdev-anchor\common-lookdev-anchor_r02.scoped-visual-approval.yaml`
  - SHA-256 `C545B063BC3F27DCF07AB1D261A89D44C85D7E55C5D2B010B2F1E16721000A93`
- 이 공용 권위 자체에는 runtime package나 runtime acceptance가 없다. 개별 소비자 package/acceptance는 각 에셋 소유 문서의 별도 권위이며 이 문서가 대체하지 않는다.

### 3. Historical 기록과 사용 금지

- 사용 금지 canonical 입력: `common-lookdev-anchor_r02.production-material-authority.yaml`, SHA-256 `2D1D289B38DFA8340938A981917ECFEB003F2ED81E552A640A01571DB389F115`.
  - `non_circularity` 하위의 누락된 `:` 때문에 YAML 1.2 `ScannerError`가 발생한다.
  - hash-lock history로만 보존한다. 수정, 덮어쓰기, canonical YAML 파싱 입력 사용을 금지한다.
- `r02.scoped-visual-approval`은 r02c01이 승격한 byte의 시각 승인 근거다. 단독 production authority로 사용하지 않는다.
- R1은 기술 검증 통과 이력이지만 `history/rejected-for-visual-authority`다. 생산 룩 입력으로 되돌리지 않는다.
- 구 r02 경로/해시를 잠근 sync manifest는 in-place 수정하지 않는다. history로 보존하고 r02c01 pointer를 담은 새 sync manifest revision을 만든다. 에셋/runtime payload rebuild는 필요하지 않다.

### 4. ID, revision과 렌더 계약

- Authority asset ID: `reference/common-lookdev-anchor`.
- Authority revision: `r02c01`; material 데이터 revision은 byte-identical R2다.
- Stable gameplay/content ID: 없음. coupon과 anchor에 gameplay/catalog ID를 만들지 않는다.
- Footprint: 해당 없음. 공용 룩 권위는 배치 가능한 gameplay asset이 아니다.
- Orientation: coupon과 회귀 control의 `0°/90°`는 룩 검증 방향쌍일 뿐 runtime orientation authority가 아니다.
- 카메라/픽셀: orthographic isometric 2:1, ortho scale `5.65685424949238`, tile `64×32`, standing reference `80px`, 기준 출력 `256×205`/`1024×820`.
- Bevel: B1 `0.008–0.012 BU`, B2 `0.018–0.028 BU`, B3 `0.040–0.060 BU`, B3 기본 `0.042 BU`, 국부 두께 cap `25%`.
- Layer 계약: transparent body RGBA에 material self-AO만 포함한다. 엔진 S2 contact shadow는 별도 pass이며 shadow catcher, floor geometry와 baked floor shadow를 본체 PNG에 넣지 않는다.
- State 계약: 없음. 이 권위는 animation, interaction, character 또는 runtime state machine을 정의하지 않는다.
- 개별 소비자 role mapping은 compatibility allowlist다. 개별 asset production assignment 승인으로 해석하지 않는다.

### 5. 소유 및 변경 범위

- 소유 범위: `assets/work/drafts/3d/common-lookdev-anchor`, `assets/work/review/3d/common-lookdev-anchor`, `assets/work/approved/3d/common-lookdev-anchor`의 공용 권위/검증 기록과 `assets/prompts/reference/common-lookdev-anchor.md`.
- 누적 변경: R1/R2 공용 데이터·Blender·검증·review 결과, r02/r02c01 권위 체인, 교차 감사 스크립트와 인접 단위 테스트.
- 2026-08-16 이번 문서화 turn의 유일한 변경은 이 human-readable brief의 인수 섹션이다.
- 개별 소비자 에셋 패키지, `assets/catalog/assets.yaml`, `src`, `runtime`, PNG, Blender, approval 원본은 이번 turn에 변경하지 않았다.

### 6. 검증 수치

- r02c01 YAML 1.2 syntax correction chain: `18/18 PASS`.
- Common lookdev R1/R2 및 authority/correction 단위 테스트: `36/36 PASS`.
- Production consumer Blender saved-scene cross-audit: `45/45 PASS`.
- Production authority hash/metadata 교차 감사: 권위 생성 시 기록 `40/40 PASS`; 이후 append-only C2 packaging provenance는 pixel/look/contract 변경이 아닌 warning으로 분리했다.
- R2 생성 검증 `15/15`, R2 저장 장면 검사 `17/17`, R1+R2 기존 결합 테스트 `25/25`, R1 source/output hash 보존 `26/26`.
- Determinism: R2 4x RGBA와 premultiplied-alpha 1x, alpha corners/partial alpha/zero-alpha RGB bleed 계약 통과. correction revision은 asset byte를 바꾸지 않아 재렌더하지 않았다.
- `npm test`, `npm run build`: 실행하지 않음. 이번 권위 및 문서화는 `src`/package 범위가 아니다.
- WebGL/Phaser: 실행하지 않음. runtime 렌더 등록은 명시적 범위 밖이다.

### 7. Main과 commit 상태

- 공용 권위 문서는 공유 Docs 경로 `C:\Workspace\LLM_Corpora_Docs`에 있으며 현재 Git 저장소로 관리되지 않는다. 이 문서 변경에 대응하는 commit은 없다.
- 구현 저장소 main checkout `C:\Workspace\LLM_Corpora`의 `master`는 확인 시 commit `9182ad9e6097efe89f0bba9c8c21287b11f8b972`였다. common-lookdev 문서 작업을 main 코드에 merge하거나 commit한 것이 아니다.
- 이 작업 checkout은 detached commit `a3c76bf8865b2b6dfd686414a378e8eb3b381938`였고 코드 변경은 없다.

### 8. 미완료, 금지와 다음 게이트

- 미완료/금지: 개별 에셋 material assignment, 파생 색상, production fabric, 캐릭터·마네킹 재질, gameplay/catalog ID, runtime origin/depth/shadow/PNG 등록, coupon content ID, 새 재질 수치.
- r02c01 공용 권위를 소비하더라도 위 항목은 각 에셋의 별도 승인·package·acceptance 게이트를 통과해야 한다.
- 다음 게이트: 새 소비자 또는 sync manifest가 canonical authority pointer를 `r02c01` 경로와 SHA-256으로 잠그고, 적용 결과를 해당 에셋 소유 검증에서 확인한다.
- 남은 공용 authority 결정은 없다. 소비자별 결정만 별도다.

### 9. 새 채팅 첫 작업자 체크리스트

1. `Get-FileHash -Algorithm SHA256`으로 r02c01 authority, correction approval, correction validation, R2 data의 해시를 위 값과 비교한다.
2. YAML 1.2 parser로 r02c01 authority와 correction approval을 파싱하고 `status`, `authority_revision`, `correction.scope`, `remaining_decisions`를 확인한다.
3. old r02 SHA가 `2D1D…F115`로 보존됐는지 확인하되 canonical parser 입력에는 넣지 않는다.
4. 소비자 문서가 old r02 path/hash를 잠그면 기존 문서를 수정하지 말고 새 sync manifest revision에서 r02c01 pointer로 교체한다.
5. 룩 수치가 필요하면 authority YAML을 재입력하지 말고 SHA가 잠긴 `common_lookdev_r2_data.py`를 canonical deterministic data로 읽는다.
6. 재질/베벨/카메라/조명/alpha/shadow 수치 변경이 보이면 작업을 중단하고 새 authority revision 승인 여부를 요청한다.
7. 개별 asset assignment, catalog 또는 runtime 변경 요청이면 이 공용 문서가 아니라 해당 에셋 소유 authority/package/acceptance를 먼저 찾는다.
8. 검증 명령 예시:

   ```powershell
   $docs = 'C:\Workspace\LLM_Corpora_Docs'
   Get-FileHash -Algorithm SHA256 -LiteralPath "$docs\assets\work\approved\3d\common-lookdev-anchor\common-lookdev-anchor_r02c01.production-material-authority.yaml"
   Get-FileHash -Algorithm SHA256 -LiteralPath "$docs\assets\work\approved\3d\common-lookdev-anchor\common-lookdev-anchor_r02c01.syntax-correction-approval.yaml"
   Get-Content -Raw -LiteralPath "$docs\assets\work\drafts\3d\common-lookdev-anchor\common-lookdev-anchor_r02c01.syntax-correction-validation.json" | ConvertFrom-Json | Select-Object status,passed,failed,total
   ```

### 10. 비권위 locator 주의

- Source thread ID `01a000e7-80e4-7642-824b-ac56010ad046`는 대화 추적용 locator일 뿐 production authority가 아니다.
- 당시 절대 worktree `C:\Users\yikol\.codex\worktrees\34bd\LLM_Corpora`와 그 detached commit도 권위가 아니다.
- 새 채팅은 thread ID, worktree 또는 채팅 요약이 아니라 r02c01 authority의 canonical 경로와 SHA-256, correction approval, validation evidence를 기준으로 이어간다.
- 이 Markdown의 SHA-256은 파일 내용에 자체 삽입하지 않는다. 자체 참조로 해시가 변하기 때문에 외부 검증 결과로만 보고한다.
