# C3 컴팩트 랙 장기 인수 문서 — 2026-08-16

> `HANDOFF_DATE: 2026-08-16`  
> `SCOPE: C3 compact-rack`  
> `CURRENT_STATUS: COMPLETE · VISUAL APPROVED · PACKAGE ACCEPTED · MAIN RUNTIME INTEGRATED`  
> `CANONICAL_AUTHORITY: common-lookdev-anchor r02c01`  
> `CANONICAL_ACCEPTANCE: c3-b-r01p02 / pointer successor r02c01a01`  
> `RUNTIME_ORIENTATION_POLICY: furniture-orientations (2026-08-18 gameplay decision)`  
> `C3_HOLD: none`  
> `SELF_SHA256: intentionally not embedded; report out-of-band to avoid a self-hash cycle`

이 문서는 새 채팅의 C3 첫 작업자가 읽을 단일 human-readable handoff다. 이전 [실행 브리프 R1](C:/Workspace/LLM_Corpora_Docs/assets/work/prompts/3d/c3-compact-rack-1x1/c3-compact-rack-execution-brief_r01.md)은 후보 제작 전 계획과 당시의 미승인 경계를 보존하는 historical 문서일 뿐 현재 상태의 권위가 아니다.

## 1. 목적과 최종 상태

C3의 목적은 1×1 수직 고밀도 장비에서 `carcass → rail → module/module accent → frosted glass`를 actual 1x에서도 분리해 읽히게 하고, 높은 형상의 접지·footprint·origin·depth·alpha hit·engine-separate S2 shadow를 64×32 아이소메트릭 계약에 고정하는 것이었다.

- 사용자 시각 선택: **B · Framed Stack**.
- 시각 원본·Blender·geometry: 승인 완료, 변경 금지.
- runtime payload: `c3-b-r01p02` 승인 및 public staging 완료.
- 공용 재질 권위: parseable canonical `r02c01`로 정정 완료.
- detached acceptance: pointer successor `r02c01a01`이 현재 권위다.
- main runtime: `equipment/compact-rack` 등록 완료, production fail-closed 적용, 실제 WebGL o000 렌더 확인.
- C3 자체 HOLD는 없다. C4 시설 HOLD는 별도 소유 범위이며 C3 완료를 되돌리지 않는다.

## 2. 현재 canonical authority/package/approval

| 역할 | 현재 권위 경로 | SHA-256 |
|---|---|---|
| 공용 production material authority | [common-lookdev-anchor_r02c01.production-material-authority.yaml](C:/Workspace/LLM_Corpora_Docs/assets/work/approved/3d/common-lookdev-anchor/common-lookdev-anchor_r02c01.production-material-authority.yaml) | `6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928` |
| authority syntax correction approval | [common-lookdev-anchor_r02c01.syntax-correction-approval.yaml](C:/Workspace/LLM_Corpora_Docs/assets/work/approved/3d/common-lookdev-anchor/common-lookdev-anchor_r02c01.syntax-correction-approval.yaml) | `D371698B6207D7DBD7DE8E5081BA617D77CFF7FDEE817D4C16D16145CB1692F2` |
| authority YAML 1.2 validation | [common-lookdev-anchor_r02c01.syntax-correction-validation.json](C:/Workspace/LLM_Corpora_Docs/assets/work/drafts/3d/common-lookdev-anchor/common-lookdev-anchor_r02c01.syntax-correction-validation.json) | `3EFAE2E1A6913AA73D36B3DDA53F4C53D9957B5194066BACF1AFCE46C8370990` |
| canonical material data | [common_lookdev_r2_data.py](C:/Workspace/LLM_Corpora_Docs/assets/work/drafts/3d/common-lookdev-anchor/common_lookdev_r2_data.py) | `2E6AB45089334F1223D727BCE5E8E32E0B1FE67F22B6946E22E2952A59EB4CCD` |
| common reference Blend | [common-lookdev-anchor_r02.blend](C:/Workspace/LLM_Corpora_Docs/assets/work/drafts/3d/common-lookdev-anchor/common-lookdev-anchor_r02.blend) | `FACEF260FBBD89C41CC322CE792DD9949B56E85B73067E0AF6EFE791D74FA63D` |
| C3 B scoped visual approval | [compact-rack_c3-r01_B.scoped-visual-approval.yaml](C:/Workspace/LLM_Corpora_Docs/assets/work/approved/3d/c3-compact-rack-1x1/compact-rack_c3-r01_B.scoped-visual-approval.yaml) | `4F6A7C592D3644CB834A2E76838F654E9227B37B11616377C11AAF7B332B8BA3` |
| C3 source Blend | [compact-rack_c3-r01_candidates.blend](C:/Workspace/LLM_Corpora_Docs/assets/work/drafts/3d/c3-compact-rack-1x1/compact-rack_c3-r01_candidates.blend) | `60B26E6BB4EDE2407E4FB6176B144BC96B0EEA2538D73FF741A6B95467AADE88` |
| strict p02 manifest | [equipment_compact-rack_c3-b-r01p02.manifest.json](C:/Workspace/LLM_Corpora_Docs/assets/work/drafts/runtime/equipment/compact-rack/c3-b-r01p02/equipment_compact-rack_c3-b-r01p02.manifest.json) | `587B395218D785CB6DCE0FBBF37A1182B0F12B03A6E1E6D9304E7D6CCE7EE84E` |
| p02 runtime index | [equipment_compact-rack_c3-b-r01p02.runtime-index.json](C:/Workspace/LLM_Corpora_Docs/assets/work/drafts/runtime/equipment/compact-rack/c3-b-r01p02/equipment_compact-rack_c3-b-r01p02.runtime-index.json) | `1C93FC48E3A07BA99E647CBC4075515BAAD05E463CC269FB00CED82FDBC5927D` |
| p02 provenance | [equipment_compact-rack_c3-b-r01p02.provenance.json](C:/Workspace/LLM_Corpora_Docs/assets/work/drafts/runtime/equipment/compact-rack/c3-b-r01p02/equipment_compact-rack_c3-b-r01p02.provenance.json) | `B0236728010A39252AF3E040BB877CFFDFCF6ACE08B4CC472D09BCCD049AA011` |
| canonical pointer sync | [r02c01a01 sync manifest](C:/Workspace/LLM_Corpora_Docs/assets/work/drafts/runtime-packaging/c3-compact-rack-1x1/authority-pointer-sync-r02c01/equipment_compact-rack_c3-b-r01p02.authority-pointer-r02c01a01.sync-manifest.json) | `36737D530ED2A2CFB30D2D626618AF5C5F71F5B1165CB50A13AAA73210C43F55` |
| **현재 detached acceptance** | [r02c01a01 runtime-package-acceptance.json](C:/Workspace/LLM_Corpora_Docs/assets/work/approved/runtime-packaging/c3-compact-rack-1x1/equipment_compact-rack_c3-b-r01p02.authority-pointer-r02c01a01.runtime-package-acceptance.json) | `ABAFA3015B35310627B6365F72E70E3A14031DA0958E261C91922457AFE2035D` |
| pointer sync validation | [r02c01a01 validation.json](C:/Workspace/LLM_Corpora_Docs/assets/work/drafts/runtime-packaging/c3-compact-rack-1x1/authority-pointer-sync-r02c01/validation/equipment_compact-rack_c3-b-r01p02.authority-pointer-r02c01a01.validation.json) | `A5F3EA67C387C41BA034B9C1EA341CC3F1717BE0A079CB00D3C144DC3EF459F7` |

Public runtime의 [acceptance.json](C:/Workspace/LLM_Corpora/public/assets/runtime/equipment/compact-rack/c3-b-r01p02/acceptance.json), [authority-sync.json](C:/Workspace/LLM_Corpora/public/assets/runtime/equipment/compact-rack/c3-b-r01p02/authority-sync.json), [manifest.json](C:/Workspace/LLM_Corpora/public/assets/runtime/equipment/compact-rack/c3-b-r01p02/manifest.json), [runtime-index.json](C:/Workspace/LLM_Corpora/public/assets/runtime/equipment/compact-rack/c3-b-r01p02/runtime-index.json)은 각각 위 `ABAFA301…`, `36737D53…`, `587B3952…`, `1C93FC48…`와 byte-identical하다.

## 3. Superseded/historical 기록과 사용 금지

- `common-lookdev-anchor_r02.production-material-authority.yaml`, SHA `2D1D289B38DFA8340938A981917ECFEB003F2ED81E552A640A01571DB389F115`: YAML 1.2 ScannerError가 있는 보존 이력이다. **canonical 입력으로 사용 금지**, 수정 금지, 삭제 금지.
- `common-lookdev-anchor_r02.scoped-visual-approval.yaml`, SHA `C545B063BC3F27DCF07AB1D261A89D44C85D7E55C5D2B010B2F1E16721000A93`: promoted bytes의 historical evidence다. 현재 production authority를 대체하지 않는다.
- `equipment_compact-rack_c3-b-r01p01.runtime-package-acceptance.json`, SHA `AC9443C4B571837147ED3FA82C07361B03D24D548A8622561BB066C0CC66DEB3`: p01 package history다. 새 등록에 사용하지 않는다.
- `equipment_compact-rack_c3-b-r01p02.runtime-package-acceptance.json`, SHA `316F74DD03AF64DDE4B241CC16B1239DFE7462157F6E78258D72E8A2063A9C9D`: p02 payload를 잠갔지만 invalid old authority pointer를 가진 history다. payload 증거로 보존하되 현재 acceptance로 사용하지 않는다.
- 후보 A와 이전 실행 브리프의 “A 추천/승인 대기” 문구는 폐기된 선택 이력이다. 승인 결과는 B Framed Stack이다.
- 위 historical 파일을 in-place 교정하거나 새 canonical인 것처럼 복사·재해석하지 않는다.

## 4. Stable ID·revision·footprint·orientation·layer·state 계약

### Identity와 해상도

- stable asset ID: `equipment/compact-rack`
- existing content definition / visual key: `compact-rack`
- content kind: `server-rack`
- payload revision: `c3-b-r01p02`
- acceptance pointer revision: `r02c01a01`
- logical footprint: o000/o090 모두 `1×1`
- orientations in immutable package: `o000`, `o090`
- tiers: 1x `256×205` 기본, 2x `512×410` 및 display scale `0.5`
- key: `llm.asset::equipment/compact-rack::c3-b-r01p02::<o000|o090>::<1x|2x>`
- URL root: `/assets/runtime/equipment/compact-rack/c3-b-r01p02/`

### o000/o090 runtime policy

패키지의 승인된 o000/o090를 모두 서버랙 회전에 사용한다. 2026-08-16의 `fixed-o000` 소비 정책은 2026-08-18 사용자 정정으로 폐기됐다.

- Boot preload는 C3의 o000·o090 texture를 모두 선택한다.
- `resolveStandaloneRuntimeProjection`은 요청 방향과 같은 representation·metadata를 반환한다.
- 배치 중 `R`과 회전 버튼은 `furniture`와 `server-rack`을 모두 회전시킨다.
- o090 payload는 플레이어가 선택할 수 있는 런타임 방향이다.

### Geometry·depth·hit·shadow

| 항목 | o000 | o090 |
|---|---:|---:|
| pixel origin 1x | `[128.000046, 137.772694]` | `[128.000046, 137.772694]` |
| depth anchor 1x | `[129.280045, 126.892688]` | `[126.720039, 126.892688]` |
| visible bounds | `x103 y50 w50 h100` | 동일 |
| opaque bounds | `x103 y51 w50 h99` | 동일 |
| alpha-hit convex hull | 12 points | 12 points |

- depth order: shared world-depth `Y → X → stable instance ID`, single anchor.
- body PNG: transparent RGBA, zero RGB at zero alpha, self-AO만 포함.
- S2: engine-separate 8-ring ellipse, center `[129.000042, 150.652687]`, radius `[21.759998, 3]`, soft radius `3`, alpha `0.19`, color `#0B1722`, normal source-over, body PNG에 미베이크.
- material role allowlist: `carcass=powder_coated_steel`, `rail=anodized_aluminum`, `module=molded_plastic_graphite`, `module_accent=molded_plastic_steel_blue`, `glass=frosted_glass`.

### Layer와 state

- model layers: carcass, rail, module, module accent, frosted glass가 분리된 B Framed Stack.
- runtime layers: 정적 body sprite + 별도 S2 shadow. segmented animated layer나 character layer 없음.
- runtime state: static only. 케이블, 발광 애니메이션, 유지보수 interaction/state, 파생 색상 variant는 승인되지 않았다.

Payload PNG SHA-256:

| Orientation/tier | SHA-256 |
|---|---|
| o000 1x | `1F3E9D0BECCF6B9C1D741E4AC1DF9E904D0FDC7B6D7BFFDA2665AFA30847C000` |
| o000 2x | `9CEF70913399A9B3E79EE61AE089B75B9E51F1FE31AD21D23F74D2A959D33CB4` |
| o090 1x | `ADBB28BBCA1D3E5BA036778A86BDC0DF6E4676EC8DB4769BB0182E3150BC2093` |
| o090 2x | `BB11ABED496E86377B41160E06C1AFF78A2C111086E4294C2D74C8CB9C699E41` |

## 5. 변경·소유 범위

C3 asset 담당 소유 범위:

- `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\c3-compact-rack-1x1\`
- `C:\Workspace\LLM_Corpora_Docs\assets\work\review\3d\c3-compact-rack-1x1\`
- `C:\Workspace\LLM_Corpora_Docs\assets\work\prompts\3d\c3-compact-rack-1x1\`
- `C:\Workspace\LLM_Corpora_Docs\assets\work\validation\3d\c3-compact-rack-1x1\`
- `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\3d\c3-compact-rack-1x1\`
- `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\runtime\equipment\compact-rack\c3-b-r01p01|p02\`
- `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\runtime-packaging\c3-compact-rack-1x1\`
- `C:\Workspace\LLM_Corpora_Docs\assets\work\review\runtime\equipment\compact-rack\c3-b-r01p01|p02\`
- `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\runtime-packaging\c3-compact-rack-1x1\`

Runtime 담당자가 main에 반영한 범위는 [StandaloneRuntimePackages.ts](C:/Workspace/LLM_Corpora/src/game/assets/StandaloneRuntimePackages.ts), 해당 테스트, BootScene/OfficeScene consumer 연결, `public/assets/runtime/equipment/compact-rack/c3-b-r01p02/`이다. 이 코드는 C3 asset 담당의 편집 소유가 아니다. 이번 2026-08-16 문서화 turn에서는 이 handoff Markdown 한 파일만 새로 만들었고 코드·Blend·PNG·package·approval·catalog/runtime 원본은 변경하지 않았다.

## 6. 검증 수치

| 단계 | 결과 |
|---|---|
| C3 visual/package validation | `25/25 PASS` |
| saved Blender scene inspection | `22/22 PASS` |
| original render determinism | `16/16 PASS` |
| canonical Blender downsample | `8/8 PASS` |
| p01 spec tests / determinism / package / acceptance | `7/7`, `9/9`, `16/16`, `11/11` PASS |
| p02 authority sync unit / determinism / strict / acceptance | `6/6`, `10/10`, `14/14`, `11/11` PASS |
| r02c01 pointer unit / determinism / sync / acceptance | `5/5`, `1/1`, `13/13`, `9/9` PASS |
| canonical authority YAML 1.2 | `18/18 PASS` |
| p01→p02 o000/o090 × 1x/2x | byte-identical, XOR channels `0` |
| final main regression | `44 test files / 245 tests PASS` |
| TypeScript | `--noEmit PASS` |
| Vite production build | `65 modules PASS`; 기존 500 kB chunk 경고만 존재 |
| WebGL | Bridge Bay 6-state, sofa/coffee-machine o090, **compact-rack fixed o000 실제 PNG 배치 PASS**; 신규 runtime error 없음 |

WebGL에는 기존 Phaser `Mask.setMask` 경고만 남았고 C3 신규 오류는 없었다. 독립 reviewer 최종 판정은 PASS다.

## 7. Main 반영과 commit

- C3/C1/C2 및 Bridge Bay 통합 commit: `3b5c2c112bef9dbdb64b85a26762c2669500333a` (`feat: integrate approved runtime sprite packages`).
- current main HEAD 감사값: `9182ad9e6097efe89f0bba9c8c21287b11f8b972` (`fix: scope runtime byte normalization`).
- 중간 LF byte 보존 수정: `7b1e978`; 최종 scope 수정: `9182ad9`.
- main branch: `master`, 2026-08-16 감사 시 clean.
- 원격 push는 수행하지 않았다.
- public C3 acceptance/authority-sync/manifest/index와 네 PNG는 Docs canonical bytes와 동일하다.

## 8. 미완료·금지·다음 게이트

### C3에서 완료된 것

- B 시각 승인, production material allowlist 호환, p02 package, r02c01 pointer successor, public staging, parser/preload/render, o000/o090 회전, hit/depth/S2, WebGL smoke.

### 명시적 금지/미승인

- old invalid r02 authority를 canonical로 사용하거나 수정하지 않는다.
- o090 payload를 삭제하지 않는다. 현재 authoring·회귀 lock이다.
- PNG/Blend/geometry/origin/depth/hit/S2 수치를 in-place 수정하지 않는다.
- 케이블, 발광 애니메이션, 유지보수 interaction, 새 state, 파생 variant, 새 stable ID를 임의 추가하지 않는다.
- package나 acceptance의 locked byte 변경은 새 revision과 새 detached acceptance 없이 금지한다.

### 다음 게이트

C3에는 필수 후속 게이트가 없다. 향후 회전 허용, interaction/state, 재질 family/value, 형상 또는 픽셀 변경 요청이 생길 때만 새 제품 결정 → 새 package revision → strict acceptance → runtime 회귀 순서로 재개한다. 전체 프로젝트의 C4 시설 renderer HOLD는 별도 문서와 담당자가 해결한다.

## 9. 새 채팅 첫 작업자의 검증 체크리스트

먼저 쓰기 없이 다음을 확인한다.

```powershell
$docs = 'C:\Workspace\LLM_Corpora_Docs'
$main = 'C:\Workspace\LLM_Corpora'

Get-FileHash -Algorithm SHA256 "$docs\assets\work\approved\3d\common-lookdev-anchor\common-lookdev-anchor_r02c01.production-material-authority.yaml"
Get-FileHash -Algorithm SHA256 "$docs\assets\work\approved\runtime-packaging\c3-compact-rack-1x1\equipment_compact-rack_c3-b-r01p02.authority-pointer-r02c01a01.runtime-package-acceptance.json"
Get-FileHash -Algorithm SHA256 "$docs\assets\work\drafts\runtime\equipment\compact-rack\c3-b-r01p02\equipment_compact-rack_c3-b-r01p02.manifest.json"
Get-FileHash -Algorithm SHA256 "$main\public\assets\runtime\equipment\compact-rack\c3-b-r01p02\acceptance.json"
Get-FileHash -Algorithm SHA256 "$main\public\assets\runtime\equipment\compact-rack\c3-b-r01p02\authority-sync.json"

git -c safe.directory=C:/Workspace/LLM_Corpora -C $main status --short
git -c safe.directory=C:/Workspace/LLM_Corpora -C $main rev-parse HEAD
rg -n "compact-rack|furniture-orientations" "$main\src\game\assets\StandaloneRuntimePackages.ts" "$main\src\game\assets\StandaloneRuntimePackages.test.ts"
```

기대값은 authority `645499…4928`, acceptance `ABAFA301…035D`, manifest `587B3952…EE84E`, public authority sync `36737D53…3F55`, main `9182ad9…b972`, clean status다.

재실행이 허용된 검증 turn이라면 다음을 수행한다.

```powershell
Set-Location C:\Workspace\LLM_Corpora
npm test -- src/game/assets/StandaloneRuntimePackages.test.ts
npm test
npm run build
```

WebGL smoke 체크리스트:

1. 새 게임으로 OfficeScene을 부팅하고 fatal/fallback이 없는지 확인한다.
2. compact rack을 구매해 배치 preview를 띄운다.
3. `R` 입력 전후 orientation/texture가 o000으로 유지되는지 확인한다.
4. 실제 배치가 1×1에 맞고 `llm.asset::equipment/compact-rack::c3-b-r01p02::o000::*`를 사용하는지 확인한다.
5. alpha hit 선택, depth 관계, 별도 S2 shadow를 확인한다.
6. o090 preload 또는 runtime 선택이 생기면 회귀 실패로 취급한다.

## 10. 추적 정보는 권위가 아니다

- source thread ID: `01a000e7-80e4-7642-824b-ac56010ad046` — 대화 추적용일 뿐 승인·package·runtime 권위가 아니다.
- C3 gate thread ID: `01a000f0-6e81-7b02-85c8-af10e2946f35` — 감사 추적용일 뿐 권위가 아니다.
- 이 문서를 작성한 절대 worktree: `C:\Users\yikol\.codex\worktrees\ecff\LLM_Corpora` — 임시 detached worktree이며 현재 main보다 오래된 HEAD `a3c76bf…`; **권위로 사용 금지**.
- 코드 권위는 clean main `C:\Workspace\LLM_Corpora`의 commit과 public bytes, 에셋 권위는 위 Docs approval/manifest/acceptance 경로와 SHA-256이다.
- 새 worktree 경로, 대화 요약, 모델 기억, 파일 수정 시간은 권위가 아니다. 항상 canonical path의 현재 byte hash와 main commit을 재검증한다.
