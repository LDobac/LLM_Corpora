# 최종 양산 게이트 Master Handoff — 2026-08-16

## 인수 표식

- `GATE_STATUS: BLOCKED`
- `MAIN_COMMIT: 9182ad9e6097efe89f0bba9c8c21287b11f8b972`
- `CANONICAL_AUTHORITY_SHA256: 6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928`
- `NEXT_PRIORITY: C4-FACILITY-VISUAL-TOPOLOGY-AND-CUTAWAY-CONTRACT`
- 작성일: `2026-08-16`
- 추적용 source thread: `01a000e7-80e4-7642-824b-ac56010ad046`

source thread ID와 Codex worktree 경로는 작업 추적 정보일 뿐 권위가 아니다. 권위는 아래 canonical 파일 경로, SHA-256, 승인 상태와 main commit으로만 판정한다.

## 1. 목적과 최종 상태

이 문서는 Common Lookdev production authority, Bridge Bay runtime, C1/C2/C3 authority-sync runtime package, C4 시설 package의 최종 양산 전 게이트를 한 곳에서 인수하기 위한 master handoff다. 개별 작업 문서를 복제하지 않고 canonical 경로와 hash, PASS/HOLD 경계만 연결한다.

| 스트림 | 최종 판정 | 현재 허용 범위 | 남은 경계 |
| --- | --- | --- | --- |
| Common Lookdev r02c01 | `production-ready` 전역 앵커 | material/bevel/light/AgX/alpha/shadow/camera 권위 | consumer mapping은 compatibility allowlist이며 개별 에셋 재질 배정 권위가 아님 |
| Bridge Bay / C0 successor | `production-ready` runtime slice | `furniture/research-seat`, o000/o090, 비저장 6-state projection | 400 ms는 package timebase가 없어 중앙 visual fallback임 |
| C1 sofa | `production-ready` locked runtime package / `conditional` 양산 템플릿 | `furniture/sofa`, 2×2, o000/o090 | 개별 material assignment 미승인; cushion은 production fabric이 아닌 readability proxy |
| C2 coffee-machine | `production-ready` locked runtime package / `conditional` 양산 템플릿 | `furniture/coffee-machine`, 1×1, o000/o090 | 개별 material assignment 미승인 |
| C3 compact-rack | `production-ready` locked runtime package / `conditional` 양산 템플릿 | `equipment/compact-rack`, 1×1, package o000/o090, gameplay/runtime 고정 o000 | 개별 material assignment 미승인 |
| C4 starter-office facilities | `blocked` runtime / package bytes `conditional` | 7개 독립 모듈의 승인 package·public byte 계약 | accepted full-office topology, W1 cutaway pixels, K2 segmented anchors 부재 |
| 전체 대량 생산 | `NO-GO` | 현재 잠긴 개별 runtime slice만 사용 가능 | C4 runtime gate와 개별 재질 배정 authority가 닫혀야 함 |

## 2. Canonical authority와 정정 체인

### 현재 사용해야 하는 authority

- Canonical Common Lookdev authority
  - 경로: `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\3d\common-lookdev-anchor\common-lookdev-anchor_r02c01.production-material-authority.yaml`
  - SHA-256: `6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928`
- Syntax correction approval
  - 경로: `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\3d\common-lookdev-anchor\common-lookdev-anchor_r02c01.syntax-correction-approval.yaml`
  - SHA-256: `D371698B6207D7DBD7DE8E5081BA617D77CFF7FDEE817D4C16D16145CB1692F2`
- YAML 1.2 chain validation
  - 경로: `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\common-lookdev-anchor\common-lookdev-anchor_r02c01.syntax-correction-validation.json`
  - SHA-256: `3EFAE2E1A6913AA73D36B3DDA53F4C53D9957B5194066BACF1AFCE46C8370990`
  - 결과: `18/18 PASS`
- Canonical data SHA-256: `2E6AB45089334F1223D727BCE5E8E32E0B1FE67F22B6946E22E2952A59EB4CCD`

### Historical only — canonical 사용 금지

- `common-lookdev-anchor_r02.production-material-authority.yaml`
- SHA-256: `2D1D289B38DFA8340938A981917ECFEB003F2ED81E552A640A01571DB389F115`
- 상태: YAML 1.2 parse 실패가 재현된 불변 이력이다. 수정·덮어쓰기·canonical pointer 재사용을 금지한다.
- 이 hash를 잠근 기존 C1/C2/C3/C4 sync/acceptance는 superseded history로 보존한다. 현재 게이트는 반드시 r02c01 successor를 사용한다.

## 3. Stable ID와 runtime 계약

| 대상 | stable ID / content kind | package revision | footprint | runtime orientation | layer/state 계약 |
| --- | --- | --- | --- | --- | --- |
| Bridge Bay | `furniture/research-seat` / `furniture` | `bridge-bay-r02p01` | o000/o090 모두 2×2 | o000/o090 | `approach → pre_sit → sit_out → work`, 해제 `exit_sit → depart → empty`; static/chair/character 분리; S2 별도 |
| C1 | `furniture/sofa` / `furniture` | `c1-r02p02` | 2×2 | o000/o090 | 1x 기본, 2x display scale 0.5, hit/depth/S2 적용 |
| C2 | `furniture/coffee-machine` / `furniture` | `c2-b-r01p02` | 1×1 | o000/o090 | 1x 기본, 2x display scale 0.5, hit/depth/S2 적용 |
| C3 | `equipment/compact-rack` / `server-rack` | `c3-b-r01p02` | 1×1 | package와 gameplay/runtime 모두 o000/o090 사용(2026-08-18 사용자 정정) | 회전 포함; hit/depth/S2 적용 |
| C4 | `content_id: null`, 7개 facility visual module | payload `c4p2-r01p01`, pointer `c4p2-r01p02` | floor 1×1 및 독립 경계 모듈 | package별 승인 방향/alias | far-wall → interior-object → front-cutaway-wall; 고정 문; 고정 구조물 S2 없음 |

Bridge Bay phase는 SaveData/domain에 저장하지 않는다. 기존 assignment domain event를 입력으로 하는 scene/runtime projection이며, rebuild 시 assigned는 즉시 `work`, unassigned는 `empty`로 복원한다. Phaser `delayedCall`과 중앙 named 400 ms fallback을 사용하고 `Scene.update()` 루프를 추가하지 않는다. o000/o090 재렌더 중 현재 phase를 유지하며 새 assignment가 동일 actor의 유일 권위이므로 이전 좌석 transient actor와 timer는 즉시 제거한다.

## 4. Package·acceptance·approval 잠금

### Bridge Bay

- Runtime package root
  - `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\runtime\furniture\research-seat\bridge-bay-r02p01`
- Active visual authority
  - `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\3d\integrated-research-workstation-tf\research-seat_bridge-bay-r02.authority-supersession.yaml`
  - SHA-256 `86330DC11DB2EAEDD81F98EDC0431589AD44837EB729618050BA11515B061F2B`
- Pointer sync manifest
  - `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\runtime-packaging\bridge-bay-r02p01\authority-sync-r02c01\research-seat_bridge-bay-r02p01.authority-pointer-sync-r02c01.manifest.json`
  - SHA-256 `D826155A6CC293120A6533664E9038E826265FE0EA3F5344D2B2C7CB1B5E73C3`
- Pointer acceptance
  - `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\runtime-packaging\research-seat_bridge-bay-r02p01.authority-pointer-sync-r02c01.acceptance.json`
  - SHA-256 `B808DAD5DC64D526419C49013053570F63D58E9C73BB4C8D5C0720C05960858C`
- Pointer validation
  - `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\runtime-packaging\bridge-bay-r02p01\authority-sync-r02c01\research-seat_bridge-bay-r02p01.authority-pointer-sync-r02c01.validation.json`
  - SHA-256 `5CE28B0D7D6FBCE45307149BF8AAB4451E2F56CFDAD177455BDCA040D20E67F2`, `13/13 PASS`

### C1 / C2 / C3 successor acceptance

| 대상 | canonical successor acceptance | SHA-256 | package 검사 |
| --- | --- | --- | --- |
| C1 | `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\runtime-packaging\c1-sofa-2x2\sofa_c1-r02p02c01.runtime-package-acceptance.json` | `14893804BF3F3B88CC16712D7C075F62E256C79B93BE57182EEB7C69A0ACD2BF` | pointer 14/14, acceptance 11/11, 21 locks; payload 16 files unchanged |
| C2 | `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\runtime-packaging\c2-standalone-coffee-machine-1x1\coffee-machine_c2-b-r01p02-authority-r02c01-s01.runtime-package-acceptance.json` | `5D290C7F82A9825D641E037A027A20C7A798B76035326AC0058B7A4FE56E18E5` | sync 15/15, acceptance 9/9, 24 locks |
| C3 | `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\runtime-packaging\c3-compact-rack-1x1\equipment_compact-rack_c3-b-r01p02.authority-pointer-r02c01a01.runtime-package-acceptance.json` | `ABAFA3015B35310627B6365F72E70E3A14031DA0958E261C91922457AFE2035D` | unit 5/5, pointer 13/13, deterministic 1/1, acceptance 9/9; 29 locks |

Canonical package roots는 C1 `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\runtime\furniture\sofa\c1-r02p02`, C2 `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\runtime\c2-standalone-coffee-machine-1x1\c2-b-r01p02`, C3 `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\runtime\equipment\compact-rack\c3-b-r01p02`다.

세 successor는 authority pointer만 r02c01로 바꾼다. PNG, metadata, geometry, origin, depth, hit, S2, key, URL, material-role mapping 변화는 0이다. Public staging 10 files씩은 acceptance와 pointer payload lock에 포함된 원본 hash로 확인됐다. public/runtime key 충돌 테스트는 fail-closed이며 현재 충돌 0건이다.

### C4 facility package

- Pointer successor root: `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\facilities\c4-starter-office-anchors\c4-p2-production-package-candidate\authority-pointer-sync\c4p2-r01p02`
- Sync manifest: `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\facilities\c4-starter-office-anchors\c4-p2-production-package-candidate\authority-pointer-sync\c4p2-r01p02\facility-package_c4p2-r01p02.authority-pointer-sync-manifest.json`
  - SHA-256 `2521571C690002C61B3B4A0B7778855893B56C7EE59D5A59375101C7D14976CF`
- Detached acceptance: `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\facilities\c4-starter-office-anchors\c4-p2-production-package-candidate\authority-pointer-sync\c4p2-r01p02\facility-package_c4p2-r01p02.detached-pointer-sync-acceptance.json`
  - SHA-256 `F418D57A514B1F899236F6A6FB971BCFBED2118C0BB022358B562E648362EC5D`
- Validation: `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\facilities\c4-starter-office-anchors\c4-p2-production-package-candidate\authority-pointer-sync\c4p2-r01p02\facility-package_c4p2-r01p02.validation.json`
  - SHA-256 `E306421486073C6DBB2F8E8FED5947A9B7759536C22950B65A2BD1CDE3DA4730`, `36/36 PASS`
- Provenance: `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\facilities\c4-starter-office-anchors\c4-p2-production-package-candidate\authority-pointer-sync\c4p2-r01p02\facility-package_c4p2-r01p02.provenance.sha256.json`
  - SHA-256 `D214B75104CD93604F6D6611C6B99E33F7F4EE2665B4548385B0CFE257F8780C`, 88 files mismatch 0
- Payload predecessor index: `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\facilities\c4-starter-office-anchors\c4-p2-production-package-candidate\production-package\public\assets\runtime\facility\starter-office\c4p2-r01p01.index.json`
  - SHA-256 `3606D8B65E3E950DC8762E84B2A32340206FADAFBF00F16831CC484387A0ACDC`
- Public locks: 61/61 files, 46/46 PNG, 56/56 key/URL records unchanged
- Runtime 상태: `runtime_registered=false`, `catalog_registered=false`, `renderer_implemented=false`

## 5. C4 HOLD 계약

승인 package의 독립 모듈은 floor, wall, inner-corner, door, window, external-corner, end-cap이다. 문 D1은 닫힌 고정 이미지이며 open/close, interaction, swing, handedness, gameplay state를 만들지 않는다. T/cross 접합은 없다. 고정 floor/wall에는 S2 또는 baked shadow가 없다. 화면 앞쪽 일반 W1만 0.46 BU cutaway이며 door/window/corners/end-cap은 원래 높이를 유지한다.

다음 세 입력이 canonical approval로 제공되기 전에는 C4 src/public/runtime/catalog/SaveData를 구현하거나 등록하지 않는다.

1. `FacilityVisualTopology`: module ID, boundary/tile coordinate, orientation, render pass, stable visual instance ID를 가진 승인된 전체 스타터 사무실 instance topology
2. W1의 pixel-authoritative 0.46 BU cutaway representation 또는 승인된 deterministic derivation contract
3. K2 inner-corner의 segmented parts와 복수 anchor/occlusion contract

이 topology는 우선 비영속 runtime projection으로 설계하고 SaveData schema를 임의 확장하지 않는다. T/cross, door state, gameplay content ID, 비용, 상호작용은 후속 승인 없이는 추가하지 않는다.

## 6. 코드·문서·에셋 소유 및 main 반영

Runtime integration은 main `C:\Workspace\LLM_Corpora`에 비파괴 fast-forward로 반영됐다.

- main HEAD: `9182ad9e6097efe89f0bba9c8c21287b11f8b972`
- runtime integration: `3b5c2c112bef9dbdb64b85a26762c2669500333a`
- Windows byte integrity: `7b1e978`
- scoped normalization: `9182ad9`
- 원격 push: 수행하지 않음

주요 runtime 소유 범위는 `src/game/assets/BridgeBayRuntimePackage.ts`, `src/game/assets/BridgeBayVisualState.ts`, `src/game/assets/StandaloneRuntimePackages.ts`, `src/scenes/BootScene.ts`, `src/scenes/OfficeScene.ts`와 대응 테스트, 승인된 public staging copy다. 이 master handoff는 그 파일을 수정하지 않는다.

Windows checkout이 Bridge pointer JSON의 LF 바이트를 CRLF로 바꿔 SHA를 깨는 결함은 production fail-closed로 발견됐다. `.gitattributes`는 실제 LF authority인 두 Bridge r02c01 pointer-sync JSON에만 `text eol=lf`를 적용한다. 다른 runtime JSON을 일괄 정규화하지 않는다.

이 문서의 소유 범위는 `C:\Workspace\LLM_Corpora_Docs\assets\work\preproduction-calibration`의 범용 양산 게이트 기록뿐이다. 개별 asset package, approval 원본, catalog, runtime source, 다른 작업자의 handoff를 수정하지 않는다.

## 7. 검증 증거

### Package·determinism

- Common authority: YAML 1.2 `18/18 PASS`, common lookdev regression+correction `36/36 PASS`
- C1: pointer `14/14`, acceptance `11/11`, deterministic pointer rebuild PASS, PNG/metadata delta 0
- C2: sync `15/15`, acceptance `9/9`, deterministic acceptance rebuild exact, PNG/metadata delta 0
- C3: unit `5/5`, pointer `13/13`, deterministic `1/1`, acceptance `9/9`, PNG/metadata delta 0
- C4 predecessor: `125/125 PASS`, provenance 200 files mismatch 0
- C4 pointer successor: `36/36 PASS`, provenance 88 files mismatch 0, 두 번 생성 동일

### Main tests/build/WebGL

- 독립 재검증 commit: `9182ad9e6097efe89f0bba9c8c21287b11f8b972`, main/task checkout 모두 clean 및 동일 HEAD
- Vitest: `44 test files / 245 tests PASS`
- TypeScript: `tsc --noEmit PASS`
- Vite production build: `65 modules PASS`
- 기존 `>500 kB` chunk warning만 유지
- 담당 runtime WebGL: Bridge assign/unassign 6-state, rapid reassignment 중복 방지, o090 2×2, C1/C2 o090, C3 고정 o000 실제 sprite PASS
- 최종 게이트 독립 WebGL: Main Menu → 새 게임 → OfficeScene, C1 o090 실제 sprite 배치, Bridge Bay empty static/chair composition 배치 PASS
- 신규 runtime error 0; 기존 Phaser `Mask.setMask` WebGL warning만 재현

## 8. 금지·미완료·다음 결정

- r02 historical invalid YAML을 canonical로 사용하지 않는다.
- successor acceptance나 approval 원본을 in-place 수정하지 않는다.
- Common authority의 compatibility allowlist를 새 개별 material assignment 권위로 해석하지 않는다.
- C1 `concrete_resin` cushion은 production fabric authority가 아니다.
- old C0 bootstrap/public payload를 현재 release에 복원하지 않는다. Bridge Bay가 `furniture/research-seat`의 current authority다.
- C3 o090 evidence가 존재해도 server-rack gameplay rotation을 활성화하지 않는다.
- C4 topology/cutaway/segment를 추측하지 않는다.
- 전체 대량 생산은 `NO-GO`다. 한 runtime slice의 PASS가 다른 category나 양산 전체를 자동 승인하지 않는다.

다음 사용자 결정은 최대 두 건이다.

1. C1/C2/C3의 현재 role mapping을 개별 production material assignment로 별도 승인할지 결정한다. C1은 production fabric preset을 새로 승인할지, 현재 concrete-resin visual proxy를 이 locked asset에만 허용할지도 명시해야 한다.
2. C4의 다음 게이트로 비영속 `FacilityVisualTopology`와 W1 cutaway/K2 segment authority 제작·승인을 시작할지 결정한다. 권장 순서는 topology → cutaway/segment pixels → strict package → segmented renderer → WebGL이다.

## 9. 새 채팅 첫 작업자 체크리스트

다음 순서로 읽기·검증하고, 불일치 시 production 등록을 중단한다.

1. `C:\Workspace\LLM_Corpora\AGENTS.md`와 이 문서를 읽는다.
2. `git -C C:\Workspace\LLM_Corpora rev-parse HEAD`가 `9182ad9e6097efe89f0bba9c8c21287b11f8b972`인지 확인한다.
3. `git -C C:\Workspace\LLM_Corpora status --short`가 clean인지 확인한다.
4. PowerShell `Get-FileHash -Algorithm SHA256 -LiteralPath <canonical-path>`로 r02c01 authority와 각 successor acceptance를 재검산한다.
5. Bridge public pointer manifest/acceptance raw SHA가 각각 `D826155A...E73C3`, `B808DAD5...0858C`인지 확인한다.
6. `npm test`와 `npm run build`를 실행한다. 기대값은 44 files/245 tests 및 65 modules이며 새 실패가 있으면 HOLD한다.
7. `rg -n "visualPhase|visual_phase|pre_sit|sit_out|exit_sit" C:\Workspace\LLM_Corpora\src\game\domain C:\Workspace\LLM_Corpora\src\game\persistence` 결과가 비어 있는지 확인한다.
8. WebGL에서 Main Menu boot, Bridge assign/unassign, C1/C2 o090, C3 o000을 smoke한다. 새 error가 있으면 HOLD한다.
9. C4 작업 전 위 5절의 세 canonical 입력이 실제 approval/hash와 함께 존재하는지 확인한다.
10. worktree 경로 또는 thread ID를 authority로 인용하지 말고 main commit과 canonical file hash를 사용한다.

## 10. 연결 문서

- Runtime 통합 상세 handoff: `C:\Workspace\LLM_Corpora_Docs\assets\work\runtime-packaging\phaser-64x32-rebaseline-handoff_2026-08-15.md`
  - SHA-256 `39D83D64AC47D7AF8290A885E2DFF9B41CA0226F33EF7E9E76F20727C8B1B5F6`
- Common authority reference brief: `C:\Workspace\LLM_Corpora_Docs\assets\prompts\reference\common-lookdev-anchor.md`
  - SHA-256 `109D1C4CAC4ECE990C6205E9B94D2BF70238791908030321464D49593FE54CCC`
- C4 final pointer handoff: `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\facilities\c4-starter-office-anchors\c4-p2-production-package-candidate\authority-pointer-sync\c4p2-r01p02\facility-package_c4p2-r01p02.handoff.md`
  - SHA-256 `46C726D4F5422E4E5ACA374A2BAA57693360C4295E7D67CB87F96C6461EF7D2A`
