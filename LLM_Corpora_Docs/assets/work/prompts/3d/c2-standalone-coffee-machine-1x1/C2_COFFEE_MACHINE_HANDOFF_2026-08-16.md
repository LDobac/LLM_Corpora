# C2 Coffee Machine 새 채팅 인수 기록 — 2026-08-16

HANDOFF_DATE: `2026-08-16`  
SOURCE_THREAD_ID: `01a000e7-80e4-7642-824b-ac56010ad046`  
STATUS: `PACKAGE_ACCEPTED_POINTER_SYNC_ACCEPTED_RUNTIME_DEPLOYMENT_HOLD`  
STABLE_ID: `furniture/coffee-machine`  
PAYLOAD_REVISION: `c2-b-r01p02`  
CANONICAL_AUTHORITY_REVISION: `r02c01`  
CANONICAL_POINTER_SYNC: `r02c01-s01`

## 1. 목적과 최종 상태

이 문서는 새 채팅의 첫 작업자가 C2 독립형 1×1 커피머신의 승인·패키지·authority pointer 상태를 채팅 기록 없이 복원하기 위한 human-readable handoff다.

- 시각 결과: **완료/승인**. 사용자가 `C2-B Portal Frame`을 선택했다.
- production package: **완료/accepted**. `furniture/coffee-machine`, revision `c2-b-r01p02`다.
- common material authority pointer: **완료/accepted**. parseable canonical `r02c01`을 가리키는 pointer-only sync `r02c01-s01`이 활성 인수 기록이다.
- PNG/Blend/geometry/origin/depth/hit/shadow: p01→p02→r02c01-s01 동안 **변경 없음**.
- runtime payload rebuild: **없음**. pointer sync 폴더에는 PNG가 0개다.
- catalog 승격, public runtime 복사, Phaser 등록, WebGL 통합: **HOLD**. 이 문서는 이를 승인하지 않는다.

## 2. Canonical authority, package, acceptance, approval

### Canonical correction chain

| 역할 | 경로 | SHA-256 |
|---|---|---|
| canonical production material authority | [r02c01 authority](C:/Workspace/LLM_Corpora_Docs/assets/work/approved/3d/common-lookdev-anchor/common-lookdev-anchor_r02c01.production-material-authority.yaml) | `6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928` |
| syntax correction approval | [correction approval](C:/Workspace/LLM_Corpora_Docs/assets/work/approved/3d/common-lookdev-anchor/common-lookdev-anchor_r02c01.syntax-correction-approval.yaml) | `D371698B6207D7DBD7DE8E5081BA617D77CFF7FDEE817D4C16D16145CB1692F2` |
| YAML 1.2 correction validation | [YAML validation](C:/Workspace/LLM_Corpora_Docs/assets/work/drafts/3d/common-lookdev-anchor/common-lookdev-anchor_r02c01.syntax-correction-validation.json) | `3EFAE2E1A6913AA73D36B3DDA53F4C53D9957B5194066BACF1AFCE46C8370990` |
| canonical R2 deterministic data | [common_lookdev_r2_data.py](C:/Workspace/LLM_Corpora_Docs/assets/work/drafts/3d/common-lookdev-anchor/common_lookdev_r2_data.py) | `2E6AB45089334F1223D727BCE5E8E32E0B1FE67F22B6946E22E2952A59EB4CCD` |

Authority의 C2 allowlist ID는 `c2_portal_frame_B`이며 역할 매핑은 다음과 같다. 의미는 **compatibility allowlist match**이고 새로운 개별 에셋 material-assignment authority가 아니다.

| C2 역할 | Common R2 preset |
|---|---|
| `outer_body` | `molded_plastic_steel_blue` |
| `dark_structure` | `powder_coated_steel` |
| `inner_bay` | `molded_plastic_graphite` |
| `metal_trim` | `anodized_aluminum` |
| `display` | `frosted_glass` |

### Visual and source approval

| 역할 | 경로 | SHA-256 |
|---|---|---|
| selected visual approval | [C2-B scoped visual approval](C:/Workspace/LLM_Corpora_Docs/assets/work/approved/3d/c2-standalone-coffee-machine-1x1/coffee-machine_c2-r01_B.scoped-visual-approval.yaml) | `E1622C50B2F671A1F0B08255CD60E430E15EAA5151E172CE536CCE5789DE80DD` |
| saved Blender source | [candidate Blend](C:/Workspace/LLM_Corpora_Docs/assets/work/drafts/3d/c2-standalone-coffee-machine-1x1/coffee-machine_c2-r01_candidates.blend) | `441285BDD62469EB587731D837C607D5922DA02A67F25924B4505C9C8E7DA52B` |
| visual gate sheet | [visual gate](C:/Workspace/LLM_Corpora_Docs/assets/work/review/3d/c2-standalone-coffee-machine-1x1/coffee-machine_c2-r01_visual-gate.png) | `989DB312199C2471DEA2536240626F4717783C0E6A1857A0BDF7F34B319F4B79` |
| actual 1x comparison | [o000/o090 actual 1x](C:/Workspace/LLM_Corpora_Docs/assets/work/review/3d/c2-standalone-coffee-machine-1x1/coffee-machine_c2-r01_r2-o000-o090-actual-1x-comparison.png) | `93DF4DB4C1F929B0E63BAE76C0E55429A200BA53426E433223185547D7E2308F` |
| origin/depth/footprint/shadow | [overlay](C:/Workspace/LLM_Corpora_Docs/assets/work/review/3d/c2-standalone-coffee-machine-1x1/coffee-machine_c2-r01_origin-depth-footprint-shadow-overlay.png) | `C60253D924C41BE9AB23F1D49FC4E2D3C6BED3CC0ABA7B670B24D60706B264C4` |

### Payload package and pointer-only successor

| 역할 | 경로 | SHA-256 |
|---|---|---|
| strict runtime manifest | [p02 manifest](C:/Workspace/LLM_Corpora_Docs/assets/work/drafts/runtime/c2-standalone-coffee-machine-1x1/c2-b-r01p02/manifest.json) | `FE090BDD3222B0D27B465B1EC118A5C4CB3E1FA5BA877DEE334BDD32348CB2EF` |
| package-relative handoff index | [p02 index](C:/Workspace/LLM_Corpora_Docs/assets/work/drafts/runtime/c2-standalone-coffee-machine-1x1/c2-b-r01p02/authoring-index.json) | `D95EFBCBCFE31240E408DC560F0C2093F164C6ED033290F9612D3429BD6E3828` |
| package provenance | [p02 provenance](C:/Workspace/LLM_Corpora_Docs/assets/work/drafts/runtime/c2-standalone-coffee-machine-1x1/c2-b-r01p02/provenance.json) | `C9A4E16C240AE2D4017C68AE851EACB08A7AF96C0D1DB681B61C134F4481B28F` |
| package validation | [p02 validation](C:/Workspace/LLM_Corpora_Docs/assets/work/drafts/runtime/c2-standalone-coffee-machine-1x1/c2-b-r01p02/validation/package-validation.json) | `A63A75849780B3F1EFC666744BFC10D71CECC15A705DB6C0EE9039BBB4E61F12` |
| payload predecessor acceptance | [p02 acceptance](C:/Workspace/LLM_Corpora_Docs/assets/work/approved/runtime-packaging/c2-standalone-coffee-machine-1x1/coffee-machine_c2-b-r01p02.runtime-package-acceptance.json) | `AF2CC8878857D41F61F1CE3012EFF2CFE8CEE1D90302DA92B1A4D342996BD9A6` |
| canonical pointer sync manifest | [r02c01-s01 sync](C:/Workspace/LLM_Corpora_Docs/assets/work/drafts/runtime/c2-standalone-coffee-machine-1x1/authority-sync/r02c01-s01/authority-sync-manifest.json) | `52FCFD70537E0BA1189A1E0BB83974D21567E2869EB43FB4FACD7AF72B8B2111` |
| pointer sync provenance | [sync provenance](C:/Workspace/LLM_Corpora_Docs/assets/work/drafts/runtime/c2-standalone-coffee-machine-1x1/authority-sync/r02c01-s01/authority-sync-provenance.json) | `0C1F60D71C2D933190CF48ABFCADD300AEBAE8BAE3320E8044621C2E7B15CBE3` |
| pointer sync validation | [sync validation](C:/Workspace/LLM_Corpora_Docs/assets/work/drafts/runtime/c2-standalone-coffee-machine-1x1/authority-sync/r02c01-s01/authority-sync-validation.json) | `9D77411B68F2EB6DE7B590188A9F03291E44565481278F38E1BF02CABE24880D` |
| **canonical successor acceptance** | [r02c01-s01 acceptance](C:/Workspace/LLM_Corpora_Docs/assets/work/approved/runtime-packaging/c2-standalone-coffee-machine-1x1/coffee-machine_c2-b-r01p02-authority-r02c01-s01.runtime-package-acceptance.json) | `5D290C7F82A9825D641E037A027A20C7A798B76035326AC0058B7A4FE56E18E5` |
| successor acceptance validation | [acceptance validation](C:/Workspace/LLM_Corpora_Docs/assets/work/drafts/3d/c2-standalone-coffee-machine-1x1/authority-sync-r02c01/validation/coffee-machine_c2-b-r01p02-authority-r02c01-s01.acceptance-validation.json) | `F1E1EFEB702720742C402BA0198EAC8AE596DCE1659FC43C8E9EBCF4174E9240` |

새 작업은 canonical material pointer로 마지막 두 행의 successor acceptance와 sync manifest를 사용해야 한다. p02 payload는 다시 만들지 않는다.

## 3. Superseded/historical 기록과 사용 금지 범위

- [old r02 authority](C:/Workspace/LLM_Corpora_Docs/assets/work/approved/3d/common-lookdev-anchor/common-lookdev-anchor_r02.production-material-authority.yaml), SHA-256 `2D1D289B38DFA8340938A981917ECFEB003F2ED81E552A640A01571DB389F115`는 **invalid YAML historical byte lock**이다. 수정·삭제하지 말고 canonical YAML 입력으로 사용하지 않는다.
- [scoped R2 visual approval](C:/Workspace/LLM_Corpora_Docs/assets/work/approved/3d/common-lookdev-anchor/common-lookdev-anchor_r02.scoped-visual-approval.yaml), SHA-256 `C545B063BC3F27DCF07AB1D261A89D44C85D7E55C5D2B010B2F1E16721000A93`는 promoted bytes의 역사 증거이지 현재 canonical production pointer가 아니다.
- [p01 acceptance](C:/Workspace/LLM_Corpora_Docs/assets/work/approved/runtime-packaging/c2-standalone-coffee-machine-1x1/coffee-machine_c2-b-r01p01.runtime-package-acceptance.json), SHA-256 `0E896B9B822A1E41F0D8F432AA551B13E43F296E25D34A37316F2DEC2827FDE8`는 p02에 supersede된 history다.
- p02 acceptance `AF2CC…BD9A6`는 payload predecessor로 보존한다. 이것은 old invalid r02 hash를 역사적으로 잠그므로 canonical authority pointer로 단독 사용하지 않는다.
- `C2-A Stepped Bay`는 기술적으로 유효한 미선택 비교 history다. production 선택으로 되살리지 않는다.
- accepted 기록, PNG, Blend, metadata, manifest, provenance를 in-place 수정하지 않는다. semantic 또는 byte 변경에는 새 revision과 새 detached acceptance가 필요하다.

## 4. Stable ID와 runtime 계약

- Stable asset ID: `furniture/coffee-machine`
- Existing content item: `id=coffee-machine`, `kind=furniture`, `visualKey=coffee-machine`
- Payload revision: `c2-b-r01p02`; pointer sync revision: `r02c01-s01`
- Logical footprint: o000/o090 모두 `[1, 1]`
- Mounting/state: 독립형 floor equipment, 정적 단일 body state
- Orientation: o000과 o090. o090은 pivot `(0.5, 0.5, 0)` 기준 강체식 `[y, 1-x, z]`, Z rotation `-90°`
- Canvas: 1x `256×205`, 2x `512×410`, validation-only master `1024×820`
- A3: 1x default, 2x `pixelScale=2`와 `displayScale=0.5`, runtime master 금지
- Package-relative root: `furniture/coffee-machine/c2-b-r01p02`
- Manifest URL: `/assets/runtime/furniture/coffee-machine/c2-b-r01p02/manifest.json`
- Texture key: `llm.asset::furniture/coffee-machine::c2-b-r01p02::<o000|o090>::<1x|2x>`
- Body layer: transparent straight RGBA, alpha 0의 RGB는 `[0,0,0]`, self-AO만 포함
- Shadow layer: engine-separate S2 8-ring ellipse, center `[129.000045,141.838161]`, radius `[18.240005,3.0]`, alpha `0.19`, body PNG에 baked shadow 없음
- Origin: 양 방향 `[128.000046,130.718167]`
- Depth: o000 `[128.960052,121.598167]`, o090 `[127.040047,121.598167]`
- Alpha geometry: 양 방향 visible bounds `x=105,y=61,w=46,h=81`; opaque bounds `x=105,y=62,w=46,h=80`; convex alpha-hit hull 12점
- Occlusion: static body single-anchor. segmented/interactive parts가 아니다.
- State contract: 컵, 소모품, 캐릭터, animation, 상호작용 state, wall mounting은 범위 밖이다.

승인 PNG hash는 다음과 같다.

| Orientation | 1x | 2x | master-4x |
|---|---|---|---|
| o000 | `FBF5F61B65CD6487F32C0DE6A88AB77B40F751F95ABA759800F8047077A303C2` | `380C53DC5DE31CD7DD65ADD812590E440242494A59822DCA9C115C685C0E54CD` | `65D7A53132B8472AFEB1F10950073FC6B9C6FA99DBEC3EC4AB47F6D5AD012EA3` |
| o090 | `03838A036A45D46A800D47CF411B7EF3DDC1A7B3F9AE1040B5BE183D7040608F` | `4E44A9F2D842A3BC1189C9C74515E8A5BF3D8D70354859D842F3ED8CC84E3F76` | `6320A92A0C25F4E4CF478F46688C501BF8C921464B3EA0AD157947D9C5C26046` |

## 5. 변경 및 소유 범위

C2 작업이 소유한 범위는 다음과 같다.

- `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\c2-standalone-coffee-machine-1x1`
- `C:\Workspace\LLM_Corpora_Docs\assets\work\review\3d\c2-standalone-coffee-machine-1x1`
- `C:\Workspace\LLM_Corpora_Docs\assets\work\prompts\3d\c2-standalone-coffee-machine-1x1`
- `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\runtime\c2-standalone-coffee-machine-1x1`
- `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\3d\c2-standalone-coffee-machine-1x1`
- `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\runtime-packaging\c2-standalone-coffee-machine-1x1`

생성된 재현 도구는 C2 `production-package` 및 `authority-sync-r02c01` 하위 Python/spec/schema 파일이다. 게임 `src/`, `public/assets/runtime`, asset catalog, Phaser loader/renderer에는 C2 변경이 없다. 다른 작업자의 common authority 원본은 읽기 전용으로 hash 참조했다.

## 6. 테스트, build, WebGL, determinism

| 검증 | 결과 |
|---|---|
| C2 source spec tests | `5/5 PASS` |
| C2 full validation | `25/25 PASS` |
| saved-scene inspection | `21/21 PASS` |
| canonical Blender downsample replay | `8/8 byte-identical` |
| deterministic render replay | `16/16 byte-identical` |
| p02 package spec | `6/6 PASS` |
| p02 strict package validation | `20/20 PASS` |
| p02 detached acceptance validation | `10/10 PASS`, 28 locked files |
| r02c01 YAML 1.2 correction | `18/18 PASS` |
| pointer sync spec | `4/4 PASS` |
| pointer sync validation | `15/15 PASS` |
| successor acceptance validation | `9/9 PASS`, 24 locked files |

- p02 acceptance는 연속 재빌드에서 SHA-256이 동일했다.
- sync manifest/provenance/validation/successor acceptance도 연속 재빌드에서 각각 byte-identical이었다.
- p01→p02의 PNG 1x/2x/master 6개가 byte-exact이며 pointer sync는 이 payload를 재생성하지 않았다.
- Blender `.blend` container byte 안정성은 주장하지 않는다. saved-scene semantics와 렌더 결과가 결정성 권위다.
- `npm test`, `npm run build`: 이 C2 문서/에셋 작업에서는 실행하지 않았다. 게임 source 변경이 없었다.
- WebGL: 실행하지 않았다. runtime 등록과 renderer integration이 HOLD이므로 현재 범위의 합격 조건이 아니다.

## 7. Main 반영과 commit

- C2 production 산출물은 `C:\Workspace\LLM_Corpora_Docs`에 있고 이 폴더는 Git repository가 아니다. 따라서 C2 전용 commit은 없으며 `main/master` 반영을 주장할 수 없다.
- 게임 worktree에는 C2 source 변경이 없고 감사 시 `git status --short`는 비어 있었다.
- 감사 당시 편의상 관측된 게임 worktree HEAD는 detached `a3c76bf8865b2b6dfd686414a378e8eb3b381938`; `master`는 `9182ad9e6097efe89f0bba9c8c21287b11f8b972`였다. 이 값들은 C2 authority가 아니며 새 채팅에서 달라질 수 있다.
- 결론: 게임 main/master 적용은 **해당 없음/미수행**. runtime 담당자가 명시적 다음 게이트에서 별도 구현·테스트·commit해야 한다.

## 8. 명시적 미완료, 금지, 다음 게이트

다음 항목은 모두 HOLD 또는 금지다.

- asset catalog 항목 생성/승격
- package를 `public/assets/runtime`에 복사하거나 release pointer 등록
- Phaser loading key, runtime registry, scene renderer 변경
- WebGL 배치·alpha-hit·depth·S2 shadow 통합 검증
- save schema 또는 placed-item orientation/state 변경
- 컵/소모품/캐릭터 상호작용, animation, 양산 variant
- common allowlist를 개별 에셋 material-assignment authority로 해석
- old invalid r02 YAML을 canonical parser input으로 사용
- accepted payload/acceptance/approval 원본의 in-place 수정

다음 게이트는 사용자 또는 runtime promotion authority가 **runtime 등록을 명시적으로 승인**하는 시점이다. 그때도 canonical 시작점은 successor acceptance `5D290C…E18E5`이며 payload는 p02 hash와 일치해야 한다.

## 9. 새 채팅 첫 작업자 검증 체크리스트

아래는 read-only 우선 체크리스트다.

1. 이 문서의 canonical successor acceptance, sync manifest, r02c01 authority hash를 다시 계산한다.
2. old r02 hash가 보존되어 있고 canonical r02c01과 혼동되지 않는지 확인한다.
3. sync validation이 `15/15 PASS`, successor acceptance validation이 `9/9 PASS`인지 JSON으로 확인한다.
4. sync 폴더에 PNG가 0개인지 확인한다.
5. p02 manifest/metadata 두 건과 successor acceptance를 승인된 runtime JSON Schema로 검사한다.
6. key/URL이 `c2-b-r01p02`를 유지하는지 확인한다.
7. runtime/catalog/src 변경을 시작하기 전 명시적 승인 여부를 확인한다.

PowerShell 예시:

```powershell
$docs = 'C:\Workspace\LLM_Corpora_Docs'
$sync = "$docs\assets\work\drafts\runtime\c2-standalone-coffee-machine-1x1\authority-sync\r02c01-s01\authority-sync-manifest.json"
$syncSchema = "$docs\assets\work\drafts\3d\c2-standalone-coffee-machine-1x1\authority-sync-r02c01\c2-authority-sync-manifest.schema.json"
$acceptance = "$docs\assets\work\approved\runtime-packaging\c2-standalone-coffee-machine-1x1\coffee-machine_c2-b-r01p02-authority-r02c01-s01.runtime-package-acceptance.json"
$runtimeSchema = "$docs\assets\work\approved\runtime-packaging\runtime-package-contract_v1.0.0.schema.json"
$canonical = "$docs\assets\work\approved\3d\common-lookdev-anchor\common-lookdev-anchor_r02c01.production-material-authority.yaml"

Get-FileHash -Algorithm SHA256 -LiteralPath $sync, $acceptance, $canonical
Get-Content -Raw -LiteralPath $sync | Test-Json -SchemaFile $syncSchema
Get-Content -Raw -LiteralPath $acceptance | Test-Json -SchemaFile $runtimeSchema
Get-ChildItem -LiteralPath (Split-Path $sync) -Recurse -Filter '*.png'
```

Optional deterministic validator execution은 C2 소유 `authority-sync-r02c01` 폴더에서 `test_c2_authority_sync_spec.py`, `validate_c2_authority_sync.py`, `validate_c2_authority_sync_acceptance.py` 순서로 수행한다. `make_c2_authority_sync.py`는 동일 pointer 기록을 재생성할 필요가 있을 때만 사용하며 runtime payload를 만들지 않는다. `package_c2_runtime.py`로 payload를 재빌드하지 않는다.

## 10. Thread/worktree 비권위성 주의

- Source thread ID `01a000e7-80e4-7642-824b-ac56010ad046`는 탐색용 provenance일 뿐 production authority가 아니다.
- 절대 worktree 경로 `C:\Users\yikol\.codex\worktrees\d015\LLM_Corpora`와 그 HEAD/branch도 authority가 아니다. 새 채팅·새 worktree에서 달라질 수 있다.
- 채팅 답변, thread final, terminal 출력보다 detached approval/acceptance, strict manifest/schema, canonical r02c01 authority 및 SHA-256 chain을 우선한다.
- 이 Markdown 문서는 human-readable index이며 자신을 hash하지 않는다. 문서 hash는 인수 시 외부에서 계산해 전달해야 circular self-reference를 피할 수 있다.
