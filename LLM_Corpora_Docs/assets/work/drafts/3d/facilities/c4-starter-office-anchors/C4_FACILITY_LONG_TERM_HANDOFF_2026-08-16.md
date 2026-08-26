# C4 Starter Office Facility — 장기 인수 문서 (2026-08-16)

## 인수 표식

- `HANDOFF_STATUS: C4_RUNTIME_HOLD`
- `PACKAGE_BYTES_STATUS: CONDITIONAL_ACCEPTED_AND_LOCKED`
- `CANONICAL_POINTER_REVISION: c4p2-r01p02`
- `PAYLOAD_PACKAGE_REVISION: c4p2-r01p01`
- `CANONICAL_MATERIAL_AUTHORITY_SHA256: 6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928`
- `MAIN_COMMIT: 9182ad9e6097efe89f0bba9c8c21287b11f8b972`
- `NEXT_REQUIRED: FacilityVisualTopology + W1_CUTAWAY_AUTHORITY + K2_SEGMENT_AUTHORITY`
- `PERSISTENCE_POLICY: NONPERSISTENT_RUNTIME_PROJECTION_FIRST`
- `CREATED_AT: 2026-08-16`

이 문서는 C4 시설 작업을 새 채팅에서 안전하게 재개하기 위한 사람용 장기 기억이다. 최종 전역 판정은 [최종 양산 게이트 Master Handoff](C:/Workspace/LLM_Corpora_Docs/assets/work/preproduction-calibration/production-gate-master-handoff_2026-08-16.md)(SHA-256 `1235BAB8828C7FBCF403A757E8803FAFE4C442299484C864BDECFD9340EEEA02`)를 따른다.

Source thread ID와 Codex worktree 경로는 추적 정보일 뿐 권위가 아니다. C4 판단에는 이 문서가 가리키는 canonical 파일, 검산된 SHA-256, 승인 상태와 main commit만 사용한다.

## 1. 한 줄 상태

C4의 7개 독립 시설 모듈과 public package bytes, `c4p2-r01p02` material-authority pointer는 승인·잠금됐지만, 실제 전체 사무실을 구성할 `FacilityVisualTopology`, W1 전면 cutaway pixels, K2 segmented parts/anchors가 canonical approval로 존재하지 않으므로 main runtime 등록은 **HOLD**다.

따라서 package가 존재한다는 사실을 runtime-ready, catalog-ready 또는 full-office production-ready로 확대 해석하지 않는다. 현재 pointer acceptance에도 `runtime_registered=false`, `catalog_registered=false`, `renderer_implemented=false`가 명시돼 있다.

## 2. Canonical authority와 pointer 체인

현재 C4가 사용해야 하는 material authority는 [common-lookdev-anchor_r02c01.production-material-authority.yaml](C:/Workspace/LLM_Corpora_Docs/assets/work/approved/3d/common-lookdev-anchor/common-lookdev-anchor_r02c01.production-material-authority.yaml)이며 SHA-256은 `6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928`다.

`c4p2-r01p02`는 payload를 다시 만든 revision이 아니라, `c4p2-r01p01`의 잠긴 bytes를 그대로 두고 canonical material pointer만 r02c01로 정정한 successor다.

| 기록 | Canonical 경로 | SHA-256 / 상태 |
| --- | --- | --- |
| Pointer sync manifest | [facility-package_c4p2-r01p02.authority-pointer-sync-manifest.json](C:/Workspace/LLM_Corpora_Docs/assets/work/drafts/3d/facilities/c4-starter-office-anchors/c4-p2-production-package-candidate/authority-pointer-sync/c4p2-r01p02/facility-package_c4p2-r01p02.authority-pointer-sync-manifest.json) | `2521571C690002C61B3B4A0B7778855893B56C7EE59D5A59375101C7D14976CF` |
| Detached pointer acceptance | [facility-package_c4p2-r01p02.detached-pointer-sync-acceptance.json](C:/Workspace/LLM_Corpora_Docs/assets/work/drafts/3d/facilities/c4-starter-office-anchors/c4-p2-production-package-candidate/authority-pointer-sync/c4p2-r01p02/facility-package_c4p2-r01p02.detached-pointer-sync-acceptance.json) | `F418D57A514B1F899236F6A6FB971BCFBED2118C0BB022358B562E648362EC5D`; `accepted-pointer-sync-payload-unchanged` |
| Pointer validation | [facility-package_c4p2-r01p02.validation.json](C:/Workspace/LLM_Corpora_Docs/assets/work/drafts/3d/facilities/c4-starter-office-anchors/c4-p2-production-package-candidate/authority-pointer-sync/c4p2-r01p02/facility-package_c4p2-r01p02.validation.json) | `E306421486073C6DBB2F8E8FED5947A9B7759536C22950B65A2BD1CDE3DA4730`; `36/36 PASS` |
| Payload public index | [c4p2-r01p01.index.json](C:/Workspace/LLM_Corpora_Docs/assets/work/drafts/3d/facilities/c4-starter-office-anchors/c4-p2-production-package-candidate/production-package/public/assets/runtime/facility/starter-office/c4p2-r01p01.index.json) | `3606D8B65E3E950DC8762E84B2A32340206FADAFBF00F16831CC484387A0ACDC` |

Pointer sync는 public 61/61 files, PNG 46/46, key/URL 56/56을 불변으로 잠근다. `payload_rebuilt`, PNG, geometry, key, URL, index, runtime, catalog 및 `src` 변경은 모두 `false`다.

### Historical-only authority

[common-lookdev-anchor_r02.production-material-authority.yaml](C:/Workspace/LLM_Corpora_Docs/assets/work/approved/3d/common-lookdev-anchor/common-lookdev-anchor_r02.production-material-authority.yaml)(SHA-256 `2D1D289B38DFA8340938A981917ECFEB003F2ED81E552A640A01571DB389F115`)은 YAML 1.2 parse 실패가 확인된 **historical-only invalid authority**다. 수정하거나 canonical pointer로 재사용하지 않는다. 이를 잠근 예전 C4 acceptance/pointer는 superseded history로만 보존한다.

## 3. 승인된 모듈과 4방향 규칙

승인 package는 gameplay/content ID가 아닌 다음 7개 독립 asset-delivery module로 구성된다.

| 역할 | Stable asset ID | 방향·alias 계약 |
| --- | --- | --- |
| Floor B | `facility/starter-office/floor-b` | semantic O000/O090/O180/O270을 제공하되 O090/O180/O270은 O000 raster의 명시적 alias |
| Straight wall W1 | `facility/starter-office/wall-w1` | O000/O090이 canonical raster; O180→O000, O270→O090 명시적 alias |
| Inner corner K2 | `facility/starter-office/inner-corner-k2` | O000/O090/O180/O270 네 개의 고유 rigid-rotation raster; mirror 금지 |
| Static door D1 | `facility/starter-office/door-d1` | O000/O090/O180/O270 네 고유 방향; mirror 금지 |
| Window N1 | `facility/starter-office/window-n1` | O000/O090/O180/O270 네 고유 방향; mirror 금지 |
| External corner E1 | `facility/starter-office/external-corner-e1` | O000/O090/O180/O270 네 고유 방향; mirror 금지 |
| End cap CAP1 | `facility/starter-office/end-cap-cap1` | O000/O090/O180/O270 네 고유 방향; mirror 금지 |

총계는 28 semantic orientation entries, 46 unique public PNG files다. alias는 기존 canonical bytes를 재사용하며 새 raster나 mirror를 만들지 않는다.

기초 geometry/visual scope는 Floor B, W1, K2 및 추천 F1/D1/N1/E1/CAP1 set에 대해 승인됐다. 추천 set의 detached scoped approval은 [facility-readiness_c4p1-r01_recommended-set.scoped-visual-approval.yaml](C:/Workspace/LLM_Corpora_Docs/assets/work/approved/3d/facilities/c4-starter-office-anchors/c4-p1-production-readiness-gate/facility-readiness_c4p1-r01_recommended-set.scoped-visual-approval.yaml)(SHA-256 `9C06AC916C8AC41167294571E8AE608D937F57F69CCC4DB48D11D5786FBDA690`)이다. 이 승인은 full-office layout, runtime registration 또는 segmented renderer 승인이 아니다.

## 4. 렌더·가림·상태 불변 계약

- Orthographic 2:1, runtime tile `64×32 px`, `1 BU = 1 tile edge`를 유지한다.
- 승인된 분할 pass 순서는 `far-wall → interior-object → front-cutaway-wall`이다.
- 화면 앞쪽의 **일반 W1 structural wall만** visible height `0.46 BU` cutaway를 사용한다.
- Door D1, Window N1, K2 inner corner, E1 external corner와 CAP1 end cap은 full height를 유지한다.
- K2는 단일 sprite/depth anchor로 모든 방향의 가림을 표현할 수 없다. 특히 O090/O270 visible-front-arm에서는 최소 두 wall-arm segment/anchor가 필요하고, corner post는 승인된 front-joint/별도 joint-part 규칙에 따라 명시돼야 한다.
- 고정 floor와 architectural body에는 별도 S2 ellipse가 없고 baked shadow도 없다. Engine shadow를 임의로 만들지 않는다.
- Door D1은 닫힌 **static visual module**이다. open/close, interaction, gameplay state, swing, handedness, mirrored variant를 만들지 않는다.
- T-junction과 cross-junction은 현재 scope에 없으며 만들지 않는다.
- 이 topology는 먼저 nonpersistent runtime projection으로 구현해야 한다. `SaveData` schema, gameplay content ID, 비용이나 상호작용을 임의로 추가하지 않는다.

Package candidate 기술 검증 [facility-package_c4p2-r01.validation.json](C:/Workspace/LLM_Corpora_Docs/assets/work/drafts/3d/facilities/c4-starter-office-anchors/c4-p2-production-package-candidate/facility-package_c4p2-r01.validation.json)은 `401/401 PASS`이며 SHA-256은 `FEEB57A3FF70548C09A645E113C66FE69C0F071DFA2D011EAB7C8F15F4E96574`다. 이는 package 계약의 기술 합격이지 누락된 runtime authority의 대체물이 아니다.

## 5. Main `9182ad9…`에서 HOLD인 정확한 이유

Main commit `9182ad9e6097efe89f0bba9c8c21287b11f8b972`에는 Bridge Bay와 C1/C2/C3의 잠긴 runtime slice가 반영됐지만, C4는 다음 authority data가 없어 등록되지 않았다.

1. **Full-office topology 부재**: 어느 module instance를 어느 boundary/tile에 어떤 orientation과 pass로 배치하는지 승인된 전체 사무실 자료가 없다.
2. **W1 cutaway authority 부재**: `0.46 BU` 정책은 승인됐지만 runtime이 소비할 pixel-authoritative cutaway image 또는 승인된 deterministic derivation contract가 없다.
3. **K2 segmented-anchor authority 부재**: K2 wall arms와 post를 어떤 part texture, 복수 anchor, occlusion 순서로 소비할지 canonical runtime data가 없다.

이 세 가지가 없으면 single-sprite 배치, 임의 crop, 추정 anchor 또는 단순 Y-sort로 구현해도 승인된 가림을 재현할 수 없다. 그러므로 현재 상태는 테스트 실패가 아니라 **필수 authority input 부재로 인한 의도된 fail-closed HOLD**다.

## 6. 다음에 만들어 승인받아야 할 산출물

### A. `FacilityVisualTopology`

전체 starter office의 각 visual instance마다 최소 다음을 고정한다.

- module/stable asset ID
- boundary 또는 tile coordinate
- O000/O090/O180/O270 orientation
- render pass(`far-wall`, `interior-object`, `front-cutaway-wall`, 필요 시 승인된 joint part)
- stable visual instance ID와 deterministic tie-break
- alias를 포함한 package key/URL reference
- nonpersistent projection임을 나타내는 명시적 persistence boundary

### B. W1 cutaway authority

- 일반 front W1의 `0.46 BU` pixel-authoritative 1x/2x pixels 또는 승인된 deterministic derivation contract
- 네 semantic orientation과 alias가 기존 W1 package bytes에 어떻게 연결되는지
- alpha, origin, hit/depth, seam 및 far/full-height W1과의 조립 검증
- Door/Window/Corner/End cap에 cutaway를 적용하지 않는 fail-closed 규칙

### C. K2 segment authority

- far arm, front arm, corner post/joint의 part texture 또는 동등하게 승인된 segmented representation
- 방향별 복수 pixel anchor와 occlusion interval
- O090/O270 반례를 포함한 `far → interior → front` interleave 검증
- stable part ID, package key/URL, origin/depth와 seam 계약

권장 진행 순서는 `topology → W1/K2 pixel·anchor authority → strict package/acceptance → segmented renderer → WebGL smoke`다. 앞 단계의 canonical approval/hash가 없으면 다음 단계로 진행하지 않는다.

## 7. 새 채팅 작업자 체크리스트

1. `C:\Workspace\LLM_Corpora\AGENTS.md`, 이 문서, [최종 양산 게이트 Master Handoff](C:/Workspace/LLM_Corpora_Docs/assets/work/preproduction-calibration/production-gate-master-handoff_2026-08-16.md)를 먼저 읽는다.
2. `git -C C:\Workspace\LLM_Corpora rev-parse HEAD`가 `9182ad9e6097efe89f0bba9c8c21287b11f8b972`인지, `git status --short`가 clean인지 확인한다. 다르면 현재 main 상태를 먼저 재평가한다.
3. PowerShell `Get-FileHash -Algorithm SHA256 -LiteralPath <path>`로 r02c01 authority `6454991C…14928`, master handoff `1235BAB8…EA02`, C4 pointer manifest `2521571C…76CF`, acceptance `F418D57A…EC5D`, pointer validation `E3064214…4730`을 재검산한다.
4. Pointer validation이 `36/36 PASS`, candidate validation이 `401/401 PASS`인지 확인한다. hash 또는 check count가 다르면 C4 작업을 HOLD한다.
5. `c4p2-r01p02`가 pointer-only successor이고 payload가 `c4p2-r01p01`임을 확인한다. PNG, geometry, key, URL 또는 index를 pointer sync 명목으로 재생성하지 않는다.
6. old invalid r02 authority를 사용하지 않고 canonical r02c01만 사용한다.
7. 새 작업의 첫 게이트는 nonpersistent `FacilityVisualTopology` 승인이다. topology 없이 runtime/public/catalog/SaveData를 수정하지 않는다.
8. W1 0.46 BU pixels/derivation과 K2 segment/anchor authority가 각각 독립 canonical approval/hash로 닫혔는지 확인한다.
9. 모든 입력이 닫힌 뒤 strict package와 acceptance를 만들고, 그 다음에만 Phaser 4 segmented renderer를 TDD로 구현한다. Scene은 domain state의 projection이어야 하며 `Scene.update()` 기반 정렬을 임의로 추가하지 않는다.
10. WebGL에서 네 방향, far/interior/front interleave, W1 front cutaway, K2 O090/O270, static door, no-shadow를 smoke한다. `npm test`와 `npm run build`가 모두 통과하기 전 TODO를 완료 처리하지 않는다.
11. T/cross, door state/interaction, mirrored variants, SaveData 확장, gameplay content ID, 비용 및 추가 material variant는 별도 사용자 승인 전 scope 밖이다.
12. 보고서에는 source thread/worktree가 아니라 main commit과 canonical file path/hash를 인용한다.

## 8. 인수 시 절대 혼동하지 말 것

- `package accepted` ≠ `runtime registered`
- `0.46 BU policy approved` ≠ `cutaway pixels available`
- `K2 geometry approved` ≠ `K2 segmented anchors available`
- `four semantic orientations` ≠ `four unique rasters`(Floor B와 W1에는 명시적 alias가 있음)
- `common r02c01 authority active` ≠ 임의의 새 per-asset material assignment 승인
- 개별 C4 module approval ≠ full-office topology approval

현재 안전한 결론은 하나다: 잠긴 C4 package와 r02c01 pointer는 보존하고, 세 가지 누락 authority를 승인받기 전까지 C4 runtime은 HOLD한다.
