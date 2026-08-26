# Phaser 64×32 전역 재기준화 인수 문서

## 문서 상태

- 상태: **runtime 구현·main 통합·reviewer 승인 완료 / C4 시설 renderer HOLD**
- 작성일: 2026-08-15, 최종 동기화: **2026-08-16** (Asia/Seoul)
- source thread ID: `01a000e7-80e4-7642-824b-ac56010ad046`
- 범위: Phaser 4 전역 64×32 투영, 가구 회전, Bridge Bay와 C1~C3 runtime package 통합, C4 시설 HOLD까지 포함한 장기 인수 기록
- 권위 기준: 아래 상대 경로, 좌표 계약, 테스트 기대값 및 SHA-256을 사용한다. 임시 task worktree의 절대 경로는 권위 경로가 아니며 worktree가 삭제되어도 이 문서로 재구현할 수 있어야 한다.

## 2026-08-16 새 채팅 최신 인수 요약

이 절이 현재 상태의 최우선 human-readable 인수 기록이다. 아래의 `통합 전 상태`, 초기 C0, 과거 테스트 수치와 `main 미통합` 표현은 날짜가 붙은 역사 스냅샷이며 이 절의 완료 상태를 뒤집지 않는다.

### 목적과 최종 상태

- Main `master`는 commit `9182ad9e6097efe89f0bba9c8c21287b11f8b972`에 있으며 runtime 통합은 완료됐다.
- 전역 Phaser 투영은 64×32, `research-seat` logical footprint는 2×2, 모든 `kind: furniture`는 설치 중 `R`로 `o000 ↔ o090` 회전한다. Server-rack은 이 회전 정책에서 제외한다.
- Bridge Bay `bridge-bay-r02p01`의 비영속 6-state Sprite composition, C1 sofa, C2 coffee-machine, C3 compact-rack 등록은 완료되고 independent reviewer 최종 `PASS`를 받았다.
- C4 facility payload의 무결성은 PASS지만 full-office topology와 pixel-authoritative cutaway/segmented data가 없어 renderer·public registration은 `HOLD`다.
- 원격 push는 하지 않았다. Main 통합은 clean checkout에서 `--ff-only`로 수행했다.

### canonical authority·package·acceptance

| 범위 | canonical 경로 | SHA-256 / 상태 |
|---|---|---|
| 공용 material authority | `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\3d\common-lookdev-anchor\common-lookdev-anchor_r02c01.production-material-authority.yaml` | `6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928` |
| authority syntax correction approval | `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\3d\common-lookdev-anchor\common-lookdev-anchor_r02c01.syntax-correction-approval.yaml` | `D371698B6207D7DBD7DE8E5081BA617D77CFF7FDEE817D4C16D16145CB1692F2` |
| Bridge Bay authority supersession | `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\3d\integrated-research-workstation-tf\research-seat_bridge-bay-r02.authority-supersession.yaml` | `86330DC11DB2EAEDD81F98EDC0431589AD44837EB729618050BA11515B061F2B` |
| Bridge Bay scoped visual approval | `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\3d\integrated-research-workstation-tf\bridge-bay-selected_r02.scoped-visual-approval.yaml` | `853A730E5AB2EF7B6F596A0599C59323A35931BA91EC13C1ED25B25A9A8E1E00` |
| research-seat 2×2 placement approval | `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\3d\c0-research-seat-2x2\c0-research-seat_2x2-placement_r01.approval.yaml` | `C77D1CFCB45D6D6497E38D50B1DFA2C1B78CBCC04F5FBA9F5FFFE20667E5BA55` |
| Bridge Bay primary runtime manifest | `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\runtime\furniture\research-seat\bridge-bay-r02p01\furniture_research-seat_bridge-bay-r02p01.manifest.json` | `3A13700C0EC3BED183D4B02E9E76DF0FCE5CCCD24FDC1F3913BE963BD5EBCAC7` |
| Bridge Bay payload acceptance | `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\runtime-packaging\research-seat_bridge-bay-r02p01.runtime-package-acceptance.json` | `BC9C14CF277E28C04C379D521EED3ECB0ADCEED9B384DA0D859EE425152A7EED` |
| Bridge Bay integrated index | `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\integrated-research-workstation-tf\production-package\bridge-bay-r02p01.integrated-package-index.json` | `249C1A052D67961BD934A5B28E2CA044A812468B2689B9AEF0A54716F70F0C1F` |
| Bridge Bay r02c01 pointer manifest | `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\runtime-packaging\bridge-bay-r02p01\authority-sync-r02c01\research-seat_bridge-bay-r02p01.authority-pointer-sync-r02c01.manifest.json` | `D826155A6CC293120A6533664E9038E826265FE0EA3F5344D2B2C7CB1B5E73C3` |
| Bridge Bay r02c01 pointer acceptance | `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\runtime-packaging\research-seat_bridge-bay-r02p01.authority-pointer-sync-r02c01.acceptance.json` | `B808DAD5DC64D526419C49013053570F63D58E9C73BB4C8D5C0720C05960858C` |
| C1 sofa payload manifest | `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\runtime\furniture\sofa\c1-r02p02\manifest.json` | `B6B20CBA592DF951C44AC2ED1295FDB24CB5889A3C87C8A7A7505A965F4BFFF3` |
| C1 sofa successor acceptance | `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\runtime-packaging\c1-sofa-2x2\sofa_c1-r02p02c01.runtime-package-acceptance.json` | `14893804BF3F3B88CC16712D7C075F62E256C79B93BE57182EEB7C69A0ACD2BF` |
| C2 coffee-machine payload manifest | `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\runtime\c2-standalone-coffee-machine-1x1\c2-b-r01p02\manifest.json` | `FE090BDD3222B0D27B465B1EC118A5C4CB3E1FA5BA877DEE334BDD32348CB2EF` |
| C2 coffee-machine successor acceptance | `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\runtime-packaging\c2-standalone-coffee-machine-1x1\coffee-machine_c2-b-r01p02-authority-r02c01-s01.runtime-package-acceptance.json` | `5D290C7F82A9825D641E037A027A20C7A798B76035326AC0058B7A4FE56E18E5` |
| C3 compact-rack payload manifest | `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\runtime\equipment\compact-rack\c3-b-r01p02\equipment_compact-rack_c3-b-r01p02.manifest.json` | `587B395218D785CB6DCE0FBBF37A1182B0F12B03A6E1E6D9304E7D6CCE7EE84E` |
| C3 compact-rack successor acceptance | `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\runtime-packaging\c3-compact-rack-1x1\equipment_compact-rack_c3-b-r01p02.authority-pointer-r02c01a01.runtime-package-acceptance.json` | `ABAFA3015B35310627B6365F72E70E3A14031DA0958E261C91922457AFE2035D` |
| C4 pointer successor | `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\facilities\c4-starter-office-anchors\c4-p2-production-package-candidate\authority-pointer-sync\c4p2-r01p02\facility-package_c4p2-r01p02.detached-pointer-sync-acceptance.json` | `F418D57A514B1F899236F6A6FB971BCFBED2118C0BB022358B562E648362EC5D`, runtime `HOLD` |
| C4 public index | `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\facilities\c4-starter-office-anchors\c4-p2-production-package-candidate\production-package\public\assets\runtime\facility\starter-office\c4p2-r01p01.index.json` | `3606D8B65E3E950DC8762E84B2A32340206FADAFBF00F16831CC484387A0ACDC` |

각 C1~C4 successor의 material 의미는 `compatibility allowlist match`이며 새 개별 asset material-assignment authority가 아니다.

빠른 링크:

- [BridgeBayVisualState.ts](C:/Workspace/LLM_Corpora/src/game/assets/BridgeBayVisualState.ts)
- [StandaloneRuntimePackages.ts](C:/Workspace/LLM_Corpora/src/game/assets/StandaloneRuntimePackages.ts)
- [BootScene.ts](C:/Workspace/LLM_Corpora/src/scenes/BootScene.ts)
- [OfficeScene.ts](C:/Workspace/LLM_Corpora/src/scenes/OfficeScene.ts)
- [canonical r02c01 material authority](C:/Workspace/LLM_Corpora_Docs/assets/work/approved/3d/common-lookdev-anchor/common-lookdev-anchor_r02c01.production-material-authority.yaml)
- [Bridge Bay runtime acceptance](C:/Workspace/LLM_Corpora_Docs/assets/work/approved/runtime-packaging/research-seat_bridge-bay-r02p01.runtime-package-acceptance.json)
- [Bridge Bay pointer-sync acceptance](C:/Workspace/LLM_Corpora_Docs/assets/work/approved/runtime-packaging/research-seat_bridge-bay-r02p01.authority-pointer-sync-r02c01.acceptance.json)
- [C4 pointer successor HOLD](C:/Workspace/LLM_Corpora_Docs/assets/work/drafts/3d/facilities/c4-starter-office-anchors/c4-p2-production-package-candidate/authority-pointer-sync/c4p2-r01p02/facility-package_c4p2-r01p02.detached-pointer-sync-acceptance.json)

### superseded·historical·사용 금지

- 공용 authority old r02 경로와 SHA `2D1D289B...F115`는 parse-invalid historical lock이다. 새 runtime promotion의 canonical authority로 사용하지 않는다.
- 기존 C0 candidate `furniture/research-seat.c0-r02t01-r2`와 runtime payload는 historical evidence다. Production bootstrap, release selection 또는 public target으로 복귀시키지 않는다.
- C1 `c1-r02p01`, C2 `c2-b-r01p01`, C3 `c3-b-r01p01`과 authority correction 이전 acceptance는 보존만 하며 새 release selection에 사용하지 않는다.
- Runtime master PNG, authoring provenance 절대 경로, Docs draft 경로를 브라우저 URL 또는 Phaser texture key로 사용하지 않는다.
- C4의 대표 slice를 full-office layout으로 해석하거나 perimeter에서 문·창·코너를 추측 생성하지 않는다.

### stable ID·revision·footprint·orientation·state

| stable ID | payload revision | footprint | runtime orientation | composition/state |
|---|---|---|---|---|
| `furniture/research-seat` | `bridge-bay-r02p01` | 2×2 | `o000`, `o090` | empty=`static→chair-in`; assign=`approach→pre_sit→sit_out→work`; unassign=`exit_sit→depart→empty` |
| `furniture/sofa` | `c1-r02p02` | 2×2 | `o000`, `o090` | single body Sprite + S2 shadow |
| `furniture/coffee-machine` | `c2-b-r01p02` | 1×1 | `o000`, `o090` | single body Sprite + S2 shadow |
| `equipment/compact-rack` | `c3-b-r01p02` | 1×1 | runtime fixed `o000`; `o090` evidence 보존 | single body Sprite + S2 shadow |

- Bridge Bay는 12 component 계약을 strict 검증하고 runtime에 필요한 11 component를 preload한다. `character-work` authoring component는 exact work composition에 사용하지 않는다.
- Phase는 SaveData/domain에 저장하지 않는다. Assignment event가 유일한 actor 권위이며 scene rebuild/load는 assigned=`work`, unassigned=`empty`로 복원한다.
- Package에 timebase가 없어 transient phase별 `400 ms`를 named visual config로 격리했다. Phaser `delayedCall`만 사용하고 `Scene.update()`는 추가하지 않았다.
- 회전 중 phase/timer를 보존하며, 빠른 재배정 시 이전 좌석의 stale actor/timer를 즉시 제거해 같은 연구원이 두 번 보이지 않게 한다.
- A3는 1x logical pixel 기본, 명시적 2x quality tier는 display scale `0.5`, master runtime 금지다. Depth는 class band 없는 shared world-depth `(Y, X, stable instance ID)`, shadow는 별도 S2 8-ring이다.

### 변경 소유 범위

- Code: `.gitattributes`, `src/game/assets/BridgeBayRuntimePackage*`, `BridgeBayVisualState*`, `StandaloneRuntimePackages*`, `src/scenes/BootScene.ts`, `OfficeScene.ts`, `ResearchSeatProjection*`.
- Public runtime: Bridge Bay r02c01 pointer-sync 2 files와 C1/C2/C3 각 10-file copy set. Old C0와 C4 public runtime은 추가하지 않았다.
- Docs: 이 handoff와 Bridge Bay r02c01 pointer manifest·acceptance·validation. Blender, 승인 PNG/payload, content catalog, balance, domain placement/SaveData는 이 최종 runtime 통합에서 수정하지 않았다.
- Main commits: `3b5c2c112bef9dbdb64b85a26762c2669500333a`, `7b1e978`, 최종 `9182ad9e6097efe89f0bba9c8c21287b11f8b972`.

### 검증과 determinism

- Runtime: Vitest **44 files / 245 tests PASS**, TypeScript `--noEmit` PASS, Vite production build **65 modules PASS**. 기존 500 kB chunk-size 경고만 남았다.
- WebGL: Bridge Bay `o090` 2×2, assign/work/unassign 6-state, marker 중복 0, C1/C2 `o090`, C3 fixed `o000`, Main Boot 승격을 확인했다. 기존 Phaser `Mask.setMask` 경고 외 신규 runtime error는 없다.
- Reviewer: rapid reassignment actor duplication과 Windows CRLF hash 변환을 각각 RED로 재현·수정한 뒤 최종 `PASS`; 추가 P0/P1/P2 없음.
- Package producer evidence: Bridge Bay deterministic rerun `92/92 unchanged`; C1 deterministic rebuild PASS; C2 package `20/20`·acceptance `10/10` PASS 및 deterministic acceptance exact; C3 deterministic rebuild `10/10`; C4 validation `125/125`, provenance 200 files mismatch 0.
- Pointer correction validation: `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\runtime-packaging\bridge-bay-r02p01\authority-sync-r02c01\research-seat_bridge-bay-r02p01.authority-pointer-sync-r02c01.validation.json`, SHA `5CE28B0D7D6FBCE45307149BF8AAB4451E2F56CFDAD177455BDCA040D20E67F2`, `13/13 PASS`.

### 명시적 미완료·금지·다음 게이트

- C4는 accepted nonpersistent `FacilityVisualTopology`가 필요하다. 최소 필드는 layout namespace, stable instance ID, module stable ID, tile/boundary placement, orientation, far/base/front pass다.
- W1 전면 일반 벽의 accepted 0.46 BU cutaway texture 또는 규범 crop/mask, K2 segmented parts와 per-part depth anchors가 추가로 필요하다.
- 위 C4 입력 전에는 public copy/preload/parser/segmented renderer를 시작하지 않는다. Door interaction/open state, T/cross junction, 새로운 SaveData topology를 만들지 않는다.
- Bridge Bay phase persistence, frame animation, o180/o270을 임의 추가하지 않는다. 새로운 domain/save 결정이 필요한 작업은 source-of-truth 충돌을 먼저 보고한다.
- 다음 게이트는 C4 담당자가 위 topology/cutaway/segment artifact를 approval/acceptance와 SHA로 제공한 뒤 strict parser→public copy→Boot preload→segmented renderer를 TDD로 구현하는 것이다.

### 새 채팅 첫 작업자 검증 체크리스트

PowerShell에서 main checkout을 기준으로 확인한다. 의존성이 설치돼 있지 않으면 프로젝트의 기존 설치 절차를 먼저 사용하되 package/lockfile을 임의 변경하지 않는다.

```powershell
git -C C:\Workspace\LLM_Corpora status --short
git -C C:\Workspace\LLM_Corpora rev-parse HEAD
Set-Location C:\Workspace\LLM_Corpora
npm test
npm run build
Get-FileHash -Algorithm SHA256 public\assets\runtime\furniture\research-seat\bridge-bay-r02p01\authority-pointer-sync-r02c01.manifest.json
Get-FileHash -Algorithm SHA256 public\assets\runtime\furniture\research-seat\bridge-bay-r02p01\authority-pointer-sync-r02c01.acceptance.json
```

예상값은 clean status, HEAD `9182ad9e6097efe89f0bba9c8c21287b11f8b972`, 44 files/245 tests, build 65 modules, pointer hashes `D826155A...73C3`와 `B808DAD5...858C`다. Browser/WebGL에서는 Boot fatal/fallback 없음, Bridge Bay 배치·회전·할당·해제, C1/C2 회전, C3 회전 제외, actor 중복 0을 확인한다. `rg "c0-r02t01" src public` 결과가 production bootstrap/public target을 가리키지 않고, C4 runtime code/public이 아직 없음을 확인한다.

### provenance 주의

- source thread ID: `01a000e7-80e4-7642-824b-ac56010ad046`.
- 작업에 사용한 절대 worktree `C:\Users\yikol\.codex\worktrees\7c42\LLM_Corpora`는 임시 실행 사본이며 권위 경로가 아니다.
- 새 채팅은 main `C:\Workspace\LLM_Corpora`의 commit과 이 문서에 기록한 Docs authority/acceptance SHA를 기준으로 시작한다. Thread ID와 로컬 절대 worktree가 package/source-of-truth 권위를 부여하지 않는다.

## 통합 전 상태

문서 작성 시점에 기존 main checkout과 task worktree는 동일한 기준 커밋 `a3c76bf8865b2b6dfd686414a378e8eb3b381938`에서 출발했다.

- 기존 main checkout: `master`, 대상 파일 3개는 HEAD 대비 clean이며 아직 72×36 구현이다.
- 현재 task worktree: detached HEAD 상태이며 대상 파일 3개가 수정되어 64×32 구현을 포함한다.
- 따라서 이 문서는 **main에 이미 64×32가 통합되었다고 주장하지 않는다.** main 통합 전에는 task 변경을 보존하거나 아래 계약에 따라 재적용해야 한다.
- 임시 worktree 위치는 관찰·검증에 사용한 로컬 사본일 뿐이다. 장기적으로는 저장소 상대 경로와 이 문서의 계약을 기준으로 삼는다.

## 변경 파일과 책임

| 상대 경로 | 책임 | main 대비 상태 |
|---|---|---|
| `src/scenes/IsometricGeometry.ts` | 64×32 단일 투영 구성, grid↔screen 변환, 타일·hit polygon, footprint·prism·bounds 기하 경계 | main은 72×36이며 새 구성·역변환·공용 hit helper가 없음 |
| `src/scenes/IsometricGeometry.test.ts` | 중심·모서리·인접 경계, 1×1·2×1·1×2 footprint, hit area, prism/bounds의 실행 가능한 계약 | main 테스트는 72×36 기대값을 검증함 |
| `src/scenes/OfficeScene.ts` | 바닥 삼각형·outline·pointer Zone을 공용 64×32 기하로 투영하고 기존 가구/랙/연구원/preview 경로가 같은 기저를 사용하게 연결 | main은 72×36 상수의 반폭·반높이 계산과 local hit 좌표를 장면에서 직접 조립함 |

콘텐츠, 도메인 footprint, 배치 판정, SaveData, 실제 에셋과 로더는 변경하지 않았다.

## 핵심 런타임 계약

### 단일 구성

`src/scenes/IsometricGeometry.ts`에 다음 구성을 둔다.

```ts
export const ISOMETRIC_PROJECTION = {
  tileWidth: 64,
  tileHeight: 32,
} as const;
```

- 반폭 `halfW = 32`
- 반높이 `halfH = 16`
- `ISOMETRIC_TILE_WIDTH`와 `ISOMETRIC_TILE_HEIGHT`가 필요하면 위 구성에서 파생한다. 별도의 64·32 원본 상수를 만들지 않는다.
- 논리 footprint의 `width`, `height`와 도메인 배치 판정은 바꾸지 않는다. 이 변경은 화면 투영 기저만 바꾼다.

### grid → screen: `tileToIso`

grid 좌표를 `(gx, gy)`, floor origin을 `(ox, oy)`, screen 좌표를 `(sx, sy)`라 하면 다음을 사용한다.

```text
sx = ox + (gx - gy) × 32
sy = oy + (gx + gy) × 16
```

즉 전역 화면 기저 벡터는 다음과 같다.

```text
grid +X = [ 32, 16]
grid +Y = [-32, 16]
```

이 전역 기저는 향후 특정 에셋의 source 픽셀 기저를 뜻하지 않는다.

### screen → grid: `isoToTile`

```text
px = (sx - ox) / 32
py = (sy - oy) / 16

gx = (px + py) / 2
gy = (py - px) / 2
```

역변환은 타일 중심뿐 아니라 모서리와 경계에서 `.5` 단위의 연속 grid 좌표를 반환한다. 어느 타일로 반올림하거나 clamp할지는 이 순수 변환의 책임이 아니다.

### 공용 타일 polygon과 pointer hit polygon

타일 중심이 `(cx, cy)`일 때 1×1 화면 polygon은 시계 방향으로 다음 네 점이다.

```text
top    = [cx,      cy - 16]
right  = [cx + 32, cy     ]
bottom = [cx,      cy + 16]
left   = [cx - 32, cy     ]
```

64×32 Zone의 top-left 기준 local pointer hit polygon은 다음과 같다.

```text
[32, 0] → [64, 16] → [32, 32] → [0, 16]
```

`OfficeScene`은 바닥의 좌·우 삼각형과 outline을 공용 world-space tile polygon에서 만들고, `Phaser.Geom.Polygon.Contains`에 전달하는 hit area는 공용 local polygon에서 만든다. Zone 크기도 `ISOMETRIC_PROJECTION.tileWidth`와 `tileHeight`를 사용한다.

### footprint polygon 경계

논리 origin `(x, y)`와 footprint `(w, h)`에 대해 다음 타일 중심을 구한다.

```text
first    = tileToIso(x,         y)
alongX   = tileToIso(x + w - 1, y)
opposite = tileToIso(x + w - 1, y + h - 1)
alongY   = tileToIso(x,         y + h - 1)
```

화면 footprint polygon은 다음 순서다.

```text
[first.x,          first.y - 16]
[alongX.x + 32,    alongX.y]
[opposite.x,       opposite.y + 16]
[alongY.x - 32,    alongY.y]
```

이 함수가 가구와 서버 랙의 base, 선택 실루엣의 base, 배치 가능/불가 preview의 polygon을 함께 결정한다. 따라서 표시·선택·preview에서 별도의 footprint 좌표 공식을 만들지 않는다.

### prism과 bounds 경계

- `getIsometricPrismSilhouette(base, height)`는 4점 base만 허용한다.
- top은 각 base 점에서 `y -= height`로 만든다.
- 선택 실루엣 순서는 `[top0, top1, base1, base2, base3, top3]`이다.
- `getPolygonBounds(points)`는 모든 점의 `minX`, `minY`, `maxX`, `maxY`로 `{ x, y, width, height }`를 만든다.
- 가구와 랙의 Phaser 선택 Zone은 이 silhouette과 bounds를 사용한다.
- 연구원 표시는 좌석 origin을 `tileToIso`로 투영하므로 전역 64×32 기저를 따르되, 연구원 marker의 시각 offset과 원형 hit area 자체는 이번 변경에서 재설계하지 않았다.

## 재구현용 경계 테스트 표

모든 좌표는 테스트 floor origin `[525, 150]`을 기준으로 한다.

| 검증 항목 | 입력 | 기대값 |
|---|---|---|
| 구성 | `ISOMETRIC_PROJECTION` | `{ tileWidth: 64, tileHeight: 32 }` |
| 원점 중심 | `tileToIso(0, 0)` | `[525, 150]` |
| +X 인접 중심 | `tileToIso(1, 0)` | `[557, 166]` |
| +Y 인접 중심 | `tileToIso(0, 1)` | `[493, 166]` |
| 일반 중심 | `tileToIso(2, 1)` | `[557, 198]` |
| 중심 역변환 | `isoToTile(557, 198)` | `[2, 1]` |
| top 모서리 역변환 | `isoToTile(525, 134)` | `[-0.5, -0.5]` |
| right 모서리 역변환 | `isoToTile(557, 150)` | `[0.5, -0.5]` |
| bottom 모서리 역변환 | `isoToTile(525, 166)` | `[0.5, 0.5]` |
| left 모서리 역변환 | `isoToTile(493, 150)` | `[-0.5, 0.5]` |
| 1×1 world polygon | origin `[0,0]` | `[[525,134],[557,150],[525,166],[493,150]]` |
| local hit polygon | 64×32 Zone | `[[32,0],[64,16],[32,32],[0,16]]` |
| 2×1 footprint | origin `[0,0]` | `[[525,134],[589,166],[557,182],[493,150]]` |
| 2×1 bounds | 위 polygon | `{ x:493, y:134, width:96, height:48 }` |
| 1×2 footprint | origin `[0,0]` | `[[525,134],[557,150],[493,182],[461,166]]` |
| 1×2 bounds | 위 polygon | `{ x:461, y:134, width:96, height:48 }` |
| 높이 14 prism | 1×1 base | `[[525,120],[557,136],[557,150],[525,166],[493,150],[493,136]]` |
| prism bounds | 위 silhouette | `{ x:493, y:120, width:64, height:46 }` |

경계 테스트는 단순히 72와 36을 64와 32로 치환하는 데 그치지 않고, 중심·네 모서리·인접 중심 및 2×1/1×2 축 방향이 모두 같은 기저를 공유함을 증명해야 한다.

## 구현 및 검증 이력

1. 64×32 기대값, `isoToTile`, 공용 hit polygon, 2×1·1×2 preview 정렬 테스트를 먼저 작성했다.
2. 기존 72×36 구현에서 대상 테스트 5개가 모두 실패함을 실제 확인했다.
   - `ISOMETRIC_PROJECTION` 없음
   - `isoToTile` 없음
   - 공용 hit polygon helper 없음
   - 기존 좌표가 72×36 기대값을 반환
3. `IsometricGeometry.ts`에 단일 구성과 순수 기하 경계를 추가했다.
4. `OfficeScene.ts`의 바닥 표시와 pointer Zone을 공용 polygon/config에 연결했다.
5. 대상 기하 테스트 5개가 통과했다.
6. 정확한 `npm test` 결과: **32 test files, 189 tests passed**.
7. 정확한 `npm run build` 결과: `tsc --noEmit`과 Vite production build 성공.
8. 브라우저 smoke 결과:
   - 시설 바닥이 64×32 다이아몬드로 표시됨
   - 연구 좌석의 2×1 녹색 placement preview가 타일 모서리와 정렬됨
   - 카메라 zoom 확대 후에도 preview와 바닥 경계 정렬이 유지됨
   - pointer hover가 tile hit area를 통해 preview를 갱신함

## 기존 경고와 무관한 항목

- Vite build는 성공했으며, 생성 chunk가 500 kB를 넘는다는 기존 크기 경고가 남았다. 이번 세 파일의 64×32 투영 변경과 직접 관련이 없다.
- 브라우저 콘솔에서 `Phaser.GameObjects.Components.Mask.setMask`가 WebGL에서 지원되지 않는다는 기존 UI mask 경고가 관찰되었다. 이번 변경 파일은 mask 코드를 수정하지 않았고 런타임 오류는 관찰되지 않았다.
- 위 경고를 해결하는 작업은 이 handoff의 범위가 아니다.

## 의도적으로 구현하지 않은 항목

다음 값과 기능은 실제 C0 패키지 승인 전에는 추측하거나 generic schema로 선행 구현하지 않는다.

- `o000` / `o090` 방향 PNG와 방향 상태
- BootScene asset loading과 revisioned asset key
- final pixel-authoritative origin
- depth anchor와 가림 순서 metadata
- 별도 shadow 이미지·offset·opacity metadata
- opaque bounds와 alpha hit polygon metadata
- 연구 좌석 source 픽셀 기저의 에셋별 매핑
- 실제 runtime manifest/metadata parser와 validation/fallback

특히 승인된 전역 화면 기저 `[32,16]`, `[-32,16]`을 연구 좌석 source 기저 `[32,-16]`, `[-32,-16]`로 덮어쓰거나, 아직 존재하지 않는 에셋별 매핑을 임시 구현하지 않는다.

## 다음 handoff 입력 게이트

후속 구현은 다음 세 조건이 모두 충족된 뒤 시작한다.

1. **완료:** `common-lookdev-anchor R2 scoped common-candidate` 책임자 시각 승인. Formal approval은 `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\3d\common-lookdev-anchor\common-lookdev-anchor_r02.scoped-visual-approval.yaml`이며, R2는 C0 생산 검증 입력으로만 승인됐다. Anchor/material 최종 production authority와 개별 에셋 배정은 아직 미승인이다.
2. **진행 중:** 기존 연구 좌석 파일럿 작업자가 승인된 재질과 출력 계약으로 C0 draft `0°/90°` runtime PNG 및 metadata package를 제작 중이다. 실제 package 제공 전까지 이 게이트는 충족되지 않는다.
3. 제공 패키지의 실제 `origin`, `depth anchor`, `opaque bounds`, `shadow`, `hash` 값 확인

필요한 입력은 추상 스키마 제안이 아니라 검증 가능한 실제 PNG·metadata·hash 묶음이다.

## C0 연구 좌석 2×2 logical footprint 동기화

- 적용일: 2026-08-15
- 승인 기록: `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\3d\c0-research-seat-2x2\c0-research-seat_2x2-placement_r01.approval.yaml`
- 승인 경계: `C0-exact-2x2-placement-only-P2-and-existing-4B-4C-approval-statuses-unchanged`
- runtime 적용 상태: `src/game/content/InitialGameContent.ts`의 기존 `research-seat` stable ID를 그대로 사용하고 logical footprint만 `{ width: 2, height: 1 }`에서 `{ width: 2, height: 2 }`로 변경했다.
- 방향 불변성: 승인값은 0°와 90° 모두 `[2,2]`다. 정사각 footprint의 축 교환 결과가 동일함을 테스트하며, 아직 존재하지 않는 runtime 방향 상태나 회전 adapter는 추가하지 않았다.
- 보존 값: 비용 ID, 구매비, 판매가, workforce effect, unlock, label, `visualKey`, Graphics placeholder의 color·height는 변경하지 않았다. 새 콘텐츠 ID도 만들지 않았다.
- 승인 YAML의 chair rearward shift `0.614 BU`, centers 0° `[0.960,0.896]`·90° `[0.896,1.040]`, rigid transform `[y,2-x,z]`, pivot `[1,1,0]`은 C0 제작 권위로 보존한다. 실제 PNG·metadata package가 아직 제공되지 않았으므로 이 값을 Scene offset, loader schema 또는 임시 asset mapping으로 구현하지 않았다.
- mesh 외형·재질·스케일과 기존 4B/4C 원본은 변경하지 않았다.
- 콘텐츠 편집 가이드 판단: 기존 `footprint.width`·`footprint.height` 필드의 승인 수치만 바뀌었고 스키마, 필드 의미, 카탈로그 경계, 참조 규칙, 편집 절차는 바뀌지 않았으므로 가이드는 수정하지 않았다.

### 2×2 적용 검증

- TDD red: 콘텐츠와 runtime display-model 테스트가 기존 `{ width:2, height:1 }`을 반환하는 이유로 실패함을 확인했다. 범용 64×32 기하의 새 2×2 polygon 테스트는 구현 변경 전에도 통과했다.
- 6×5 home floor에서 유효 origin 수는 20개이며 마지막 유효 경계 `[4,3]`은 허용되고 하단을 넘는 `[4,4]`는 거부된다.
- runtime inventory와 placed-item display model이 모두 `{ width:2, height:2 }`를 전달한다.
- floor origin `[525,150]` 기준 64×32 preview polygon은 `[[525,134],[589,166],[525,198],[461,166]]`, bounds는 `{ x:461, y:134, width:128, height:64 }`다.
- `npm test`: 32 test files, 190 tests passed.
- `npm run build`: `tsc --noEmit`과 Vite production build 성공. 기존 500 kB chunk-size 경고만 남았다.
- 브라우저 smoke: 중앙의 유효 2×2 녹색 preview가 네 타일 경계에 정렬되고, 최외곽 불가 origin은 같은 2×2 실루엣의 빨간 preview로 표시되며, zoom 확대 후에도 바닥과 정렬이 유지됐다. 브라우저 오류는 없었다.
- 통합 상태: 기존 main checkout은 여전히 72×36이며 `research-seat`도 2×1이다. 현재 task worktree의 64×32 및 2×2 변경은 아직 main에 통합되지 않았다.

### 2×2 적용 파일 snapshot

아래 hash는 2×2 동기화와 검증을 마친 현재 task 파일 바이트 기준이다.

| 상대 경로 | 책임 | SHA-256 |
|---|---|---|
| `src/game/content/InitialGameContent.ts` | `research-seat` logical footprint 2×2 원본 | `6d50bf0984e5285a4f38d2798ba616b00cce5392e346a7ec3a7f743498fa1289` |
| `src/game/content/InitialGameContent.test.ts` | stable ID·무관 값 보존과 0°/90° 2×2 불변성 | `06b9ffd584f1f640b1aad5f45618d0f4090677f2829a5e01aadecd217dc1812b` |
| `src/game/runtime/OfficeGameRuntime.test.ts` | 2×2 배치 경계와 inventory/placed display model | `a3c1248b783a5d22eb985faee428605ca075e8ca4173c290ab431333bd1815a0` |
| `src/scenes/IsometricGeometry.test.ts` | 64×32의 2×2 preview polygon·bounds | `7acd6516c74f6219cf3c903de5b2efbc3b6f833a48f96dc892921230a1e3d48d` |

실제 C0 canonical PNG·metadata package와 그 package의 `origin`, `depth`, `opaque bounds`, `shadow`, `hash`가 제공되기 전에는 BootScene loader, Sprite adapter, metadata parser 또는 asset hit 영역 구현을 시작하지 않는다.

## 후속 독점 구현 범위

게이트 충족 후 후속 담당 범위는 다음과 같다.

- BootScene의 revisioned Phaser asset key preload
- C0 runtime manifest/metadata parsing과 validation boundary
- `OfficeScene`의 기존 Graphics research-seat projection을 Sprite projection으로 교체하는 adapter
- `0°/90°` footprint, pixel-authoritative origin, depth anchor, selection/hit area, 별도 shadow 연결
- asset 누락 또는 잘못된 metadata의 명확한 실패, 필요 시 승인된 개발 fallback
- 관련 단위·통합 테스트와 브라우저 smoke test

이 후속 작업에서도 콘텐츠/밸런스와 도메인 footprint·배치 규칙·SaveData는 별도 승인이 없는 한 변경하지 않는다.

## 2026-08-15 runtime package 후속 구현 완료

이 절은 위의 패키지 대기 게이트와 “의도적으로 구현하지 않은 항목”을 후속 승인으로 대체한다. 초기 64×32·2×2 인수 당시의 기록과 좌표 표는 재현 이력으로 유지하되, 현재 런타임 권위는 아래 계약과 acceptance다.

- authoritative contract: `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\runtime-packaging\runtime-package-contract_v1.0.0.md`
- machine schema: `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\runtime-packaging\runtime-package-contract_v1.0.0.schema.json`
- detached acceptance: `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\runtime-packaging\c0-research-seat_c0-r02t01.runtime-package-acceptance.json`
- acceptance SHA-256: `6A019404C9F0D8315679C52578F6ABC809928A66224CFB6A0606FDD60C154679`
- 승인 C0 `c0-r02t01`의 o000/o090 1x·2x PNG와 metadata를 `public/assets/runtime/furniture/research-seat/c0-r02t01/`에 byte-preserving 등록했다. master-4x는 runtime에서 금지한다.
- A3는 1x logical pixel을 유지하며 기본 1x, 명시적 2x tier의 display scale `0.5`를 사용한다.
- 기존 draft의 D2 class band는 폐기됐다. 시설·벽·코너·가구·장비·캐릭터는 실제 pixel anchor의 `(round(Y*1024), round(X*1024), stable instance ID)` 공용 world-depth tuple을 사용한다. floor/base와 shadow, overlay, UI는 별도 pass다.
- S2 shadow는 logical 1x 단위의 renderer-common 8-ring ellipse이며 body PNG에 baked shadow를 허용하지 않는다.
- BootScene은 acceptance/manifest/metadata/선택 PNG의 SHA-256과 dimensions를 검증한다. production은 fail-closed이고 Graphics fallback은 개발 환경의 명시적 flag에서만 허용한다.
- OfficeScene은 `visualKey=research-seat` projection에서 pixel-authoritative origin, alpha hit polygon, single depth anchor, 별도 shadow를 적용한다. 도메인 footprint와 SaveData에는 방향 상태를 추가하지 않았으므로 현재 projection은 o000을 사용하고 o090은 승인 package로 preload·검증만 한다.
- tests: reviewer rework TDD를 포함해 40 files, 208 tests passed.
- build: `tsc --noEmit` 및 Vite production build 성공. 기존 500 kB chunk 경고만 남았다.
- browser smoke(WebGL): C0 body PNG 로드, 2×2 green preview 정렬, click placement, S2 shadow, alpha polygon selection을 확인했다. 런타임 error는 없고 기존 UI mask 경고만 관찰됐다.
- independent review: reviewer agent의 2회 REWORK를 반영한 뒤 최종 `PASS`를 받았다. 보정 범위는 strict schema 의미 제약, UTF-8 depth tie-break, preBoot·pointerdown 회귀 테스트, 개발 fallback 화면 진단, gameplay 문서의 승인 2×2 동기화다.
- main 자동 merge는 수행하지 않았다. 현재 task worktree 구현은 main 미통합 상태다.

계속 미구현인 범위는 도메인 방향 상태와 o090 선택, o180/o270, C4 시설 wall/corner segmented parts·복수 occlusion anchor renderer, 전면 벽 cutaway/숨김 정책, production character sprite metadata다. 특히 C4 cutaway는 별도 사용자 승인 전까지 추측하지 않는다.

## Bridge Bay replacement handoff 이력 — 2026-08-15

- source thread: `01a000e7-80e4-7642-824b-ac56010ad046`
- TF task: `01a004c9-dd01-7571-bc31-895583b98712`
- 사용자 최종 결정: Bridge Bay가 기존 C0 `c0-r02t01`을 대체한다. 기존 C0 payload의 main 통합은 영구 중단한다.
- 보존 경계: 기존 C0 authoring/runtime PNG·metadata·acceptance와 승인 증거는 삭제하거나 변조하지 않고 historical-deprecated/superseded evidence로 보존한다.
- 이 절의 체크리스트는 TF 인계 전 대기 상태를 기록한 이력이다. 아래 "Bridge Bay production integration" 절의 완료 상태가 현재 권위다.
- 당시 worktree의 `c0-r02t01` public copy, bootstrap, package-specific parser fixture와 Sprite adapter는 새 Bridge Bay revision으로 교체 대상으로 지정됐다. 구현 완료 후 old C0 public copy와 production bootstrap은 제거됐으며, Docs의 C0 원본·acceptance와 historical fixture는 삭제하거나 변조하지 않았다.
- 유지 기반: 전역 64×32, logical footprint 2×2, strict loader/schema, A3 1x 기본·명시적 2x scale 0.5, detached hash lock, 공용 world-depth `(Y,X,stable ID)`, S2 shadow, production fail-closed와 명시적 development fallback.

### 실제 도메인·표시 분리 경계

- `furniture/research-seat`는 `FacilityManagementState.placedItems`의 독립 가구 객체다.
- 연구원은 별도 `ResearcherState`이며 좌석과의 유일한 영속 연결은 nullable `assignment.seatItemId`다.
- 좌석과 연구원은 lifecycle도 분리된다. 빈 좌석, 미할당 연구원, 좌석 제거에 따른 자동 unassign이 모두 가능하다.
- 따라서 runtime furniture representation에 캐릭터가 상시 baked된 full composite를 사용할 수 없다.
- empty seat는 furniture/static·movable-part layer만 표시하고 character layer와 기존 researcher marker를 표시하지 않는다.
- occupied seat는 할당된 연구원 한 명에 대해서만 character/state layer를 정확히 한 번 표시하고, 같은 연구원을 그리던 legacy actor projection은 억제한다.
- unassigned researcher는 어떤 좌석의 character layer에도 포함하지 않는다.
- full review composite는 review-only 또는 명시적으로 runtime 금지된 representation이어야 한다.
- 현재 SaveData에는 orientation이나 interaction state가 없다. 새 영속 필드를 추측해 추가하지 않는다. 정적 `work` vertical slice는 TF package capability와 non-persistent projection 규칙이 명시된 경우에만 구현하며, 접근·착석·이탈 animation은 deferred capability로 보존한다.

### exact TF acceptance checklist

다음 입력이 모두 실제 파일과 SHA-256으로 제공되기 전에는 Bridge Bay package-specific loader/adapter를 구현하지 않는다.

- [ ] stable gameplay asset ID가 기존 `furniture/research-seat`를 유지한다.
- [ ] 새 package revision, candidate key, component/layer texture key grammar가 exact 문자열로 고정된다.
- [ ] old C0 → Bridge Bay supersession/authority record가 old revision, new revision, preserved history, production invalidation을 명시한다.
- [ ] authoritative contract/schema version과 detached non-circular acceptance record가 제공된다.
- [ ] acceptance가 manifest, layer/state metadata, 모든 runtime PNG, validation, visual approval, authoring provenance의 SHA-256을 고정한다.
- [ ] o000/o090 각각 1x·2x가 존재하고 A3 default 1x, 2x display scale 0.5, master runtime 금지가 명시된다.
- [ ] 모든 runtime layer가 동일 canvas/crop과 pixel-authoritative origin 계약을 공유하거나, layer별 차이가 있으면 합성 가능한 정확한 변환이 명시된다.
- [ ] furniture/static, movable interaction part, character/state, shadow, review composite의 exact 역할과 `runtime_allowed`가 명시된다.
- [ ] empty/occupied composition 규칙과 baked-character 금지가 machine-readable하게 표현된다.
- [ ] interaction states `approach`, `pre_sit`, `sit_out`, `work`, `exit_sit`, `depart`의 제공 여부와 runtime-supported/deferred 구분이 명시된다.
- [ ] 현재 domain state로 선택 가능한 정적 상태와, SaveData 변경 없이는 선택할 수 없는 상태가 구분된다.
- [ ] 2×2 footprint, pixel origin, opaque/visible bounds, alpha hit polygon, separate S2 shadow가 orientation·layer/state별로 검증된다.
- [ ] layer별 depth anchor, occlusion part/anchor 관계, deterministic `(Y,X,stable ID)` 합성 순서가 제공된다.
- [ ] full composite가 review-only인지 명시되고 runtime texture plan에서 제외됨을 자동 검사할 수 있다.
- [ ] old C0 acceptance/key/revision이 Bridge Bay production bootstrap에서 거부되거나 superseded로 판정되는 테스트 벡터가 제공된다.
- [ ] package path가 browser-loadable public-relative URL과 authoring provenance path를 분리한다.
- [ ] 실제 accepted visual과 production export가 동일하다는 1x comparison/validation 증거가 제공된다.

### TF handoff 후 구현·검증 순서

1. 관련 Phaser 4 `loading-assets`, `sprites-and-images`, `scenes`, 입력·scale skill을 다시 확인한다.
2. 새 package fixture로 key/layer/state/supersession parser 실패 테스트를 먼저 작성한다.
3. old C0 production bootstrap을 제거하고 Bridge Bay detached acceptance/hash boundary로 교체한다.
4. empty/occupied composition policy를 OfficeScene projection에 연결하고 legacy researcher 중복을 억제한다.
5. 현재 domain으로 가능한 정적 work slice만 연결하고 미지원 animation state는 metadata 검증까지만 수행한다.
6. o000/o090 package 검증, A3 1x/2x, hit/shadow, segmented depth/occlusion, deterministic ordering을 자동 검증한다.
7. 전체 tests/build와 browser smoke에서 empty seat, occupied seat, 선택 hit, shadow, zoom, 중복 actor 부재를 확인한다.
8. main에는 자동 merge하지 않고 integration-ready delta와 미지원 domain state를 보고한다.

## Bridge Bay production integration — 2026-08-15

TF task `01a004c9-dd01-7571-bc31-895583b98712`의 production handoff와 package acceptance가 완료되어, 위 대기 체크리스트를 다음 실제 값으로 닫았다.

### 권위·승격·무결성

- gameplay stable content ID: `furniture/research-seat`
- authority revision: `bridge-bay-r02`
- package revision: `bridge-bay-r02p01`
- primary candidate key: `furniture/research-seat.bridge-bay-r02p01`
- superseded old C0 candidate: `furniture/research-seat.c0-r02t01-r2`; 새 release selection에서는 invalid이며 historical evidence로만 보존한다.
- authority supersession: `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\3d\integrated-research-workstation-tf\research-seat_bridge-bay-r02.authority-supersession.yaml`
  - SHA-256: `86330DC11DB2EAEDD81F98EDC0431589AD44837EB729618050BA11515B061F2B`
- detached acceptance: `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\runtime-packaging\research-seat_bridge-bay-r02p01.runtime-package-acceptance.json`
  - SHA-256: `BC9C14CF277E28C04C379D521EED3ECB0ADCEED9B384DA0D859EE425152A7EED`
- integrated package index: `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\integrated-research-workstation-tf\production-package\bridge-bay-r02p01.integrated-package-index.json`
  - SHA-256: `249C1A052D67961BD934A5B28E2CA044A812468B2689B9AEF0A54716F70F0C1F`
- acceptance validation은 PASS다. Acceptance가 생성될 때의 `runtime_deployed=false`는 배포 전 상태 표식이며, 런타임은 이를 authority로 재작성하지 않는다. 대신 acceptance에 잠긴 source hash와 컴파일된 bootstrap hash를 대조하고 public mirror의 실제 바이트를 다시 검증한다.
- public runtime mirror는 12 component의 12 manifests, 24 orientation metadata, 48 PNG와 acceptance/index를 포함해 총 86 files다. Source→public 84 payload file의 SHA-256 대조 결과 mismatch 0이며 acceptance/index도 위 hash와 byte-identical하다.

### 현재 production vertical slice

- A3: logical 좌표는 1x pixel로 고정한다. 기본 1x canvas는 `256×205`, 명시적 2x tier는 `512×410` texture를 display scale `0.5`로 렌더링한다. Runtime master는 금지한다.
- 사용자 확정에 따라 모든 `kind: furniture` 설치 배치는 `o000 | o090` 방향을 지원한다. 기본값은 `o000`이며 배치 버튼을 누른 뒤 `R`을 누를 때마다 왕복한다. 선택 방향은 `PlacedInventoryItemState.orientation`에 저장한다.
- Bridge Bay는 선택한 A3 해상도 tier의 `o000`과 `o090` static/chair-in texture를 모두 preload·검증하고, 배치 상태의 방향과 같은 metadata·texture를 projection한다.
- 양 방향의 pixel-authoritative origin은 `[128.000046, 118.637338]`, logical footprint는 `2×2`다.
- 빈 좌석의 유일한 runtime composition은 `static → chair-in`이며 character를 포함하지 않는다.
- package index의 `runtime_supported=false`는 제작 시점의 historical capability snapshot으로 보존한다. 이후 사용자가 visual-only consumer projection을 명시 승인했으므로, strict loader는 12 component 계약을 모두 검증하고 실제 runtime에서 사용하는 11 component(`character-work` 제외)의 선택 tier·양 방향 texture를 등록한다.
- 점유 전환은 `approach → pre_sit → sit_out → work`, 해제 전환은 `exit_sit → depart → empty`다. `ResearcherState.assignment.seatItemId`가 유일한 actor 연결 권위이며 package character가 보이는 동안 legacy researcher marker를 억제해 동일 연구원을 정확히 한 번만 표시한다.
- component마다 metadata의 alpha hit polygon, pixel origin, single depth anchor를 적용한다. 공용 occludable world-depth key는 `(round(Y×1024), round(X×1024), UTF-8 stable instance ID)`이며 class band는 없다. Floor/base, S2 shadow, selection/placement overlay와 UI는 별도 pass다.
- S2 shadow는 body PNG와 분리된 renderer-common 8-ring normal source-over ellipse다. Center/radius/soft radius는 logical 1x pixel 단위를 유지한다.
- production은 acceptance, index, selected component manifest, 양 방향 metadata, 선택 tier 양 방향 PNG의 SHA-256·dimensions·schema를 fail-closed로 검증한다. Graphics fallback은 development build에서 명시 flag가 true인 경우에만 허용하며 화면 하단에 진단을 표시한다.

### 구현 파일 책임

| 상대 경로 | 책임 |
|---|---|
| `src/game/assets/BridgeBayRuntimePackage.ts` 및 `.test.ts` | exact revision/key/URL bootstrap, strict integrated index와 12-component contract, detached acceptance·r02c01 pointer-successor lock, A3 preload plan, 7개 visual composition |
| `src/game/assets/BridgeBayVisualState.ts` 및 `.test.ts` | assignment 기반 비영속 6-state controller, Phaser timer scheduler 경계, scene rebuild와 중복 actor 방지 |
| `src/game/assets/BridgeBayProjectionPolicy.ts` 및 `.test.ts` | furniture와 researcher 도메인 분리, empty/occupied 중복 actor 방지, unsupported state defer 경계 |
| `src/game/assets/RuntimeAssetContract.ts` 및 `.test.ts` | manifest/metadata/acceptance strict v1 parser와 production fail-closed·explicit dev fallback 정책 |
| `src/game/assets/RuntimeAssetIntegrity.ts` 및 `.test.ts` | SHA-256 byte 검증 |
| `src/game/RuntimeBootConfiguration.ts` 및 `.test.ts`, `src/game/createGame.ts` | 1x/2x와 development fallback을 preBoot registry에 전달 |
| `src/scenes/BootScene.ts` | Bridge Bay acceptance/index/component 계약과 선택 PNG preload·hash·dimension 검증 후 registry 승격 |
| `src/scenes/OfficeScene.ts` | state별 static/chair/character Sprite composition, metadata hit, S2 shadow, shared world-depth, package actor와 legacy marker 중복 억제 |
| `src/game/domain/Facilities.ts` 및 `.test.ts` | 공용 `o000 | o090` 방향, canonical footprint 축 교환, 배치·이동·겹침 판정과 영속 상태 |
| `src/game/runtime/OfficeGameRuntime.ts` 및 `.test.ts` | 방향별 유효 origin, oriented footprint display model과 explicit placement command |
| `src/scenes/SceneInputPolicy.ts` 및 `.test.ts`, `src/scenes/UIScene.ts` | 배치 모드 `R` 왕복, repeat·비가구·이동 모드 차단과 사용자 안내 |
| `src/game/persistence/DexieSaveRepository.ts` 및 `.test.ts` | 방향 필드 round-trip과 개발 DB `v12` 경계 |
| `src/scenes/ResearchSeatProjection.ts` 및 `.test.ts` | 1x logical origin/hit/depth를 1x·2x native texture 좌표로 변환 |
| `src/scenes/WorldDepth.ts` 및 `.test.ts` | pixel anchor world 투영과 deterministic `(Y,X,UTF-8 ID)` 비교 |
| `src/scenes/RuntimeShadow.ts` 및 `.test.ts` | S2 8-ring ellipse 생성 |
| `src/game/content/InitialGameContent.ts` 및 직접 테스트 | 기존 stable ID의 logical footprint `2×2` 권위 유지 |
| `public/assets/runtime/**/bridge-bay-r02p01/` | acceptance에 잠긴 12 component runtime payload의 byte-identical public mirror |

### TDD 및 최종 검증

- RED 1: `BridgeBayRuntimePackage`가 존재하지 않아 exact revision/key/preload/strict package tests가 실패하고, 외부 actor capability가 없는 점유 좌석 정책이 예외를 던지는 것을 확인했다.
- GREEN 1: 최소 bootstrap/parser/projection policy로 대상 2 files 12 tests를 통과시켰다.
- RED 2: empty composition resolver 부재로 `static → chair-in` projection test가 실패함을 확인했다.
- GREEN 2: resolver와 OfficeScene adapter를 연결해 대상 1 file 7 tests를 통과시켰다.
- 전체 `npm test`: **42 test files, 221 tests passed**.
- `npm run build`: `tsc --noEmit` 및 Vite production build 성공. 기존 500 kB chunk-size 경고만 남았다.
- Browser smoke(WebGL): 실제 public Bridge Bay PNG로 빈 좌석 배치, 64×32 바닥에 맞는 2×2 placement, S2 shadow, metadata hit 선택을 확인했다. 연구원 고용·좌석 할당 후 Bridge Bay furniture는 변하지 않고 legacy researcher marker가 정확히 하나만 추가됐다. Boot fatal/fallback은 모두 null이며 런타임 오류는 없었다. 기존 `Mask.setMask` WebGL 경고만 남았다.
- Independent reviewer gate: 최종 source/public payload/문서와 위 검증 증거를 권위 인계에 대조한 read-only review 결과 `PASS`. 추가 rework 또는 제품 결정 요청은 없었다.
- main 자동 merge는 수행하지 않았다. 이 task worktree가 integration-ready delta의 권위 구현이며 main은 미통합 상태다.

### 의도적 deferred 경계

- Interaction phase의 SaveData/domain persistence와 frame animation. 현재 구현은 assignment event를 입력으로 하는 비영속 visual phase projection이며 package의 정적 state frame을 사용한다.
- C4 wall/corner segmented parts 또는 복수 occlusion anchor, 전면 벽 cutaway/숨김 정책
- 기존 C0 Docs/approval/package historical evidence 삭제

이 항목들은 새 domain 또는 C4 authority 없이 추측 구현하지 않는다.

## Main integration 완료 — 2026-08-15

- 통합 전 main과 task는 모두 base `a3c76bf8865b2b6dfd686414a378e8eb3b381938`였고 main `master`는 clean이었다.
- Reviewer PASS task 변경은 branch `codex/bridge-bay-main-integration`의 단일 commit `df299327ff909e15dd51f809a5522ba06d30a3db` (`feat: integrate Bridge Bay runtime package`)으로 고정했다.
- Main은 merge commit, reset, overwrite 없이 위 commit으로 `--ff-only` 통합됐다. 통합 후 main과 task branch 모두 같은 commit이며 clean이다.
- Main commit은 118 files, 8,524 insertions, 57 deletions이다. Public payload 86 files를 포함하며 old C0 public/bootstrap은 포함하지 않는다.
- Main public acceptance SHA-256은 `BC9C14CF277E28C04C379D521EED3ECB0ADCEED9B384DA0D859EE425152A7EED`, integrated index SHA-256은 `249C1A052D67961BD934A5B28E2CA044A812468B2689B9AEF0A54716F70F0C1F`로 authority와 일치한다.
- Main 검증: Vitest 42 files/221 tests PASS, `tsc --noEmit` PASS, Vite production build 63 modules PASS. Main checkout에 dependencies가 설치되지 않아 reviewer worktree의 동일 dependency tree를 임시 junction으로 연결해 실행했고 검증 후 junction을 제거했다. Package/lockfile은 변경하지 않았다.
- Main WebGL smoke: 새 save에서 research-seat 구매 및 2×2 배치, 실제 Bridge Bay static/chair-in 표시, metadata hit 선택, 연구원 배정 후 legacy marker 정확히 1개, Boot fatal/fallback null을 확인했다. 기존 chunk-size와 WebGL mask 경고 외 새 오류는 없다.

### 후속 domain 감사와 사용자 결정 적용

- 사용자 결정으로 모든 설치 가구(`kind: furniture`)에 `o000 | o090` 영속 방향을 추가했다. `footprint`는 `o000` canonical 값이고 `o090`에서는 width/height를 교환한다. 이 문서 작성 당시 서버랙은 제외했으나, 해당 제외는 2026-08-18 사용자 정정으로 폐기되어 서버랙에도 같은 회전 규칙을 적용한다.
- 가구 설치 버튼 이후 `R` 입력만 방향을 왕복한다. 이동 모드는 기존 방향을 보존하며, 키 repeat 이벤트는 추가 회전을 만들지 않는다.
- 이 절의 `runtime_supported=false` 판단은 이후 사용자 승인 전의 역사 스냅샷이다. 사용자는 package의 exact composition을 사용하는 **비영속 visual-only controller**를 후속 승인했고, 진행 phase를 SaveData에 추가하지 않도록 확정했다.
- 따라서 scene rebuild/load 시 assignment가 있으면 `work`, 없으면 `empty`로 즉시 재구성한다. 전환 중 회전은 현재 phase를 보존하고 texture orientation만 교체한다.

## 모든 설치 가구 0°/90° 회전 구현 — 2026-08-15

- TDD RED: 방향 helper, 비정사각 `2×1 → 1×2` 배치 경계, 비가구 거부, `R` 왕복, Bridge Bay o090 preload/projection, 방향별 runtime origin과 저장 포맷 검증이 예상 원인으로 실패함을 확인했다.
- GREEN: 도메인·입력·Bridge Bay·runtime·persistence 대상 5 files/59 tests PASS 후 전체 회귀를 수행했다.
- 전역 64×32 preview는 canonical `2×1`의 o090 footprint가 기존 `1×2` polygon `[[525,134],[557,150],[493,182],[461,166]]`, bounds `{x:461,y:134,width:96,height:48}`와 정확히 일치함을 검증한다.
- 전체 Vitest: **42 test files, 226 tests passed**. TypeScript `--noEmit`과 Vite production build(63 modules) 성공. 기존 500 kB chunk-size 경고만 남았다.
- WebGL smoke: 새 게임에서 연구 좌석 구매 후 배치 모드에서 `R`을 눌러 o090 Bridge Bay static/chair-in을 실제 64×32 2×2 바닥에 배치했고, R 없이 배치한 o000과 방향별 시각이 구분됨을 확인했다. 런타임 오류는 없고 기존 `Mask.setMask` WebGL 경고만 남았다.
- 저장소 단위 테스트는 `orientation: o090` round-trip과 방향 필드가 없는 `office-tycoon-v11` 개발 저장을 새 `office-tycoon-v12`가 읽지 않음을 검증한다. 브라우저 자동 저장 시점 정책은 기존 별도 미정 범위를 변경하지 않았다.
- Reviewer rework: 이동 command가 새 방향을 받을 수 있던 경계를 RED로 재현한 뒤 move API에서 orientation을 제거하고 저장된 방향만 사용하도록 고쳤다. Rework 후 전체 42 files/226 tests, `tsc --noEmit`, Vite production build(63 modules)를 다시 PASS했다.
- 독립 reviewer 최종 판정: **PASS**. 추가 제품 결정이나 blocking rework는 없다.
- integration commit: `ef06cf2` (`feat: rotate placed furniture at 90 degrees`). Main이 clean이고 기존 Bridge Bay commit `df299327ff909e15dd51f809a5522ba06d30a3db`와 동일 base인 것을 재확인한 뒤 `--ff-only`로 통합했다.
- Main 재검증: 42 files/226 tests PASS, `tsc --noEmit` PASS, Vite production build 63 modules PASS. Main에는 dependencies를 남기지 않았고 검증용 junction을 제거했다.
- Main WebGL smoke: 새 save에서 연구 좌석 구매 → 배치 버튼 → `R` → 바닥 클릭으로 o090 Bridge Bay가 표시됨을 확인했다. 기존 `Mask.setMask` 경고 외 새 오류가 없다.

## Bridge Bay visual-only 6-state 및 r02c01 successor 통합 — 2026-08-15

### Bridge Bay 비영속 상태 투영

- `BridgeBayVisualStateController`는 domain의 좌석 배치와 `ResearcherState.assignment.seatItemId`만 입력으로 사용한다. phase는 SaveData/domain에 쓰지 않는다.
- 할당 시 `approach → pre_sit → sit_out → work`, 해제 시 `exit_sit → depart → empty`다. Package에 duration/timebase가 없으므로 transient phase별 `400 ms`를 `BRIDGE_BAY_VISUAL_PHASE_DURATION_MS` 한 곳에 격리했다.
- `Scene.update()`를 추가하지 않고 Phaser `time.delayedCall`을 scheduler adapter로 사용한다. Scene shutdown·좌석 제거·재할당 시 pending timer를 취소한다.
- scene rebuild/load는 할당 좌석을 `work`, 미할당 좌석을 `empty`로 즉시 재구성한다. 진행 phase는 저장하지 않는다.
- `o000 ↔ o090` 회전은 assignment가 동일하면 현재 phase와 timer를 보존하고 orientation별 texture/origin/hit/depth만 교체한다.
- empty는 `static → chair-in`, work는 `work-static-visible → work-character-visible → work-chair-visible`, 나머지는 `static → character-state → chair-out` exact alpha order다. Package actor가 보이는 동안 legacy researcher marker를 억제한다.
- 한 composition은 frontmost 실제 component anchor(max Y, then X)를 공용 world-depth anchor로 사용하며 container 내부의 package alpha-over order를 보존한다. Class band는 추가하지 않았다.

### canonical common authority pointer successor

- canonical r02c01 authority SHA-256: `6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928`
- syntax correction approval SHA-256: `D371698B6207D7DBD7DE8E5081BA617D77CFF7FDEE817D4C16D16145CB1692F2`
- YAML 1.2 validation SHA-256: `3EFAE2E1A6913AA73D36B3DDA53F4C53D9957B5194066BACF1AFCE46C8370990` (`18/18 PASS`)
- Bridge Bay pointer-sync manifest SHA-256: `D826155A6CC293120A6533664E9038E826265FE0EA3F5344D2B2C7CB1B5E73C3`
- detached pointer-sync acceptance SHA-256: `B808DAD5DC64D526419C49013053570F63D58E9C73BB4C8D5C0720C05960858C`
- pointer-sync validation SHA-256: `5CE28B0D7D6FBCE45307149BF8AAB4451E2F56CFDAD177455BDCA040D20E67F2` (`13/13 PASS`)
- 기존 parse-invalid r02 `2D1D...F115`는 historical lock으로만 보존했다. 기존 Bridge Bay payload·PNG·geometry·origin·depth·shadow·key·URL은 바꾸지 않았고 public pointer-sync 두 파일은 승인 기록과 byte-identical하다.

### C1/C2/C3 standalone runtime 등록

| visual key | stable asset ID | payload revision | successor acceptance SHA-256 | 방향 정책 |
|---|---|---|---|---|
| `sofa` | `furniture/sofa` | `c1-r02p02` | `14893804BF3F3B88CC16712D7C075F62E256C79B93BE57182EEB7C69A0ACD2BF` | `o000/o090` |
| `coffee-machine` | `furniture/coffee-machine` | `c2-b-r01p02` | `5D290C7F82A9825D641E037A027A20C7A798B76035326AC0058B7A4FE56E18E5` | `o000/o090` |
| `compact-rack` | `equipment/compact-rack` | `c3-b-r01p02` | `ABAFA3015B35310627B6365F72E70E3A14031DA0958E261C91922457AFE2035D` | server-rack 정책에 따라 fixed `o000` |

- 세 package 모두 canonical r02c01 pointer와 successor acceptance를 strict하게 잠그되, 그 의미는 `compatibility allowlist`이며 새 개별 재질 배정 권위가 아니다.
- 각 public copy set은 acceptance, authority-sync, runtime-index, manifest, o000/o090 metadata, 1x/2x PNG의 10 files이며 master는 0개다.
- A3 key는 `llm.asset::<stable-id>::<payload-revision>::<orientation>::<1x|2x>`다. 1x 기본, 명시적 2x는 display scale `0.5`다.
- duplicate stable asset revision, texture key/URL collision, master 진입, acceptance/hash/schema/footprint/hit/depth/S2 shadow 불일치는 production에서 fail-closed다. 명시적 development fallback만 기존 Graphics를 사용한다.

### C4 시설 HOLD 경계

- C4 r02c01 pointer successor와 61-file payload 자체는 검산 PASS지만 acceptance가 `runtime_registered=false`, `catalog_registered=false`, `renderer_implemented=false`다.
- Package에는 full-office module instance 목록, boundary 위치, orientation, far/front pass, stable instance ID grammar가 없다. W1은 full-height 단일 sprite이며 0.46 BU cutaway의 accepted crop/mask/별도 texture가 없고, K2도 segmented parts·복수 anchor가 없다.
- 따라서 C4 public copy/Boot 등록과 segmented renderer는 보류한다. SaveData를 늘리지 않고 구현하려면 `facility.visualKey`로 선택되는 accepted nonpersistent topology mapping과 pixel-authoritative cutaway/segment 자료가 먼저 필요하다.

### TDD와 최종 worktree 검증

- RED: visual-state module 및 standalone package module 부재, exact 12-component composition/preload, r02c01 chain, key collision·fixed-rack 방향 경계가 각각 예상 원인으로 실패함을 확인했다.
- Reviewer RED rework: 좌석 A의 `depart`가 끝나기 전 같은 연구원을 좌석 B에 배정하면 package actor가 두 번 보이던 경계를 재현했다. 새 domain assignment를 actor의 유일 권위로 삼아 이전 좌석의 stale transient actor/timer를 즉시 `empty`로 정리한다.
- Main WebGL RED rework: Windows checkout의 기본 CRLF 변환으로 pointer-sync JSON byte hash가 바뀌어 production fail-closed가 차단하는 것을 확인했다. `.gitattributes`는 실제 LF 권위인 `authority-pointer-sync-r02c01.*.json` 두 파일에만 `text eol=lf`를 강제하며, 기존 package별 권위 줄바꿈은 건드리지 않는다. 실제 pointer-sync raw bytes를 SHA-256으로 검사하는 회귀 테스트를 추가했다.
- GREEN: 전체 Vitest **44 files / 245 tests PASS**, TypeScript `--noEmit` PASS, Vite production build **65 modules PASS**. 기존 500 kB chunk-size 경고만 남았다.
- WebGL smoke: Bridge Bay `o090` 2×2 배치, 할당 3단계 진입과 work, 해제 exit/depart/empty, legacy marker 중복 0을 확인했다. C1 sofa와 C2 coffee-machine의 `o090`, C3 compact-rack의 fixed `o000` 실제 PNG·hit/depth/S2 projection을 확인했다. Boot/runtime error는 없고 기존 Phaser `Mask.setMask` WebGL 경고만 남았다.
- 독립 reviewer는 stale actor 중복 rework와 Windows checkout byte-integrity rework 이후 추가 P0/P1/P2 없이 최종 `PASS`를 판정했다.
- 코드·public delta는 `3b5c2c112bef9dbdb64b85a26762c2669500333a`에 고정했고, byte-integrity 후속은 `7b1e978` 및 scoped normalization `9182ad9`로 고정했다. Main이 clean이고 base `ef06cf2`와 충돌이 없음을 확인한 뒤 세 commit을 모두 `--ff-only`로 통합했다.
- Main 재검증: 44 files/245 tests PASS, TypeScript `--noEmit` PASS, Vite 65 modules PASS. 임시 dependency junction은 검증 후 제거했다.
- Main WebGL 재검증: 최초 CRLF fail-closed RED 이후 승인 SHA `D826155A...73C3`/`B808DAD5...858C`를 복원했고 Boot가 Main Menu로 정상 승격했다. 기존 Phaser `Mask.setMask` 경고 외 새 runtime error는 없다.

## 초기 64×32 인수 당시 파일 무결성과 main 차이 기록 — 역사 snapshot

아래 SHA-256은 2026-08-15 문서 작성 시점의 **정확한 파일 바이트** 기준이다. 줄바꿈 정규화나 후속 편집이 있으면 hash가 달라질 수 있으므로, hash 불일치 시 먼저 의미 있는 코드 차이인지 확인한다.

| 상대 경로 | task 64×32 SHA-256 | 기존 main 72×36 SHA-256 | 작성 시점 차이 상태 |
|---|---|---|---|
| `src/scenes/IsometricGeometry.ts` | `32cd5120b5f63dcb3d2385e6f38cd4124e4a0295a72f9c1a5d8625c4c09a2cdd` | `68b8e224b5105e15a6d05c4e6a98ddb991d20bf2a0be6f98e9fe7bd272bc77fe` | 다름; task만 modified, main 파일 clean |
| `src/scenes/IsometricGeometry.test.ts` | `2fcccacc1dace029416cad0cb513f5ba686c2ebaf4c09d0b2c6eb425a213f0f3` | `63c3f4e730de5d9a6f0f05c98462551a4d1c3de889d6fa40d92b6916b1fae84c` | 다름; task만 modified, main 파일 clean |
| `src/scenes/OfficeScene.ts` | `7d6e6e509b3042a32bab3d5d4154d949621c9557e723dbe31fe124086e7381db` | `0b34cb4d32f7bd726dd0372dad8fba46edd8ba16bcc13f739e4041bdeb0f8ec0` | 다름; task만 modified, main 파일 clean |

main 통합 시에는 단순 hash 복사보다 이 문서의 좌표 계약과 테스트 표를 우선 검증한다. 통합 후 대상 파일이 다른 후속 변경을 함께 포함하면 hash가 달라지는 것이 정상일 수 있지만, 64×32 공식·공용 polygon 경계·테스트 기대 동작은 유지되어야 한다.
