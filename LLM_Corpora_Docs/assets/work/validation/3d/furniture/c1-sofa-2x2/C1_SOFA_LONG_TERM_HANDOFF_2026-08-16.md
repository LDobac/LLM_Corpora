# C1 소파 장기 인수 문서 — 2026-08-16

## 인수 표식

- `HANDOFF_STATUS: CURRENT`
- `RUNTIME_STATUS: PRODUCTION-READY-LOCKED-PACKAGE`
- `PRODUCTION_TEMPLATE_STATUS: CONDITIONAL`
- `STABLE_ASSET_ID: furniture/sofa`
- `PAYLOAD_REVISION: c1-r02p02`
- `POINTER_SUCCESSOR_REVISION: c1-r02p02c01`
- `CANONICAL_AUTHORITY_SHA256: 6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928`
- `MAIN_COMMIT: 9182ad9e6097efe89f0bba9c8c21287b11f8b972`
- `NEXT_GATE: INDIVIDUAL-PRODUCTION-MATERIAL-ASSIGNMENT-AND-C1-FABRIC-BOUNDARY`
- 작성일: `2026-08-16` (Asia/Seoul)

이 문서는 새 채팅에서 C1 소파 작업을 재개하기 위한 최신 human-readable 인수 기록이다. source thread ID와 임시 Codex worktree 경로는 추적 정보일 뿐 package, approval, source-of-truth 권위가 아니다. C1의 현재 권위는 이 문서가 연결하는 canonical 파일의 실제 바이트와 SHA-256, 그리고 위 main commit으로 판정한다.

## 1. 현재 판정

C1 소파는 `furniture/sofa` stable ID의 잠긴 runtime package로는 `production-ready`다. 현재 runtime에 등록된 payload는 `c1-r02p02`이며 2×2 footprint, `o000`/`o090`, 1x 기본 표현, 명시적 2x 표현의 display scale `0.5`, pixel-authoritative origin, alpha hit polygon, 단일 depth anchor와 별도 S2 shadow 계약까지 구현·검증됐다.

다만 C1을 다른 에셋 제작에 그대로 복제할 양산 템플릿으로 보는 판정은 `conditional`이다. Common Lookdev r02c01의 compatibility allowlist는 C1의 개별 production material assignment 승인이 아니다. 특히 현재 쿠션의 `concrete_resin`은 색·명도·roughness 가독성을 위한 visual proxy이며 production fabric preset이 아니다. 따라서 현재 잠긴 C1 runtime slice는 사용할 수 있지만, 개별 재질 배정과 fabric/proxy 경계가 별도 승인되기 전에는 C1 재질표를 양산 규범으로 확장하지 않는다. 전체 대량 생산 판정도 여전히 `NO-GO`다.

## 2. 권위 사슬과 revision 구분

| 계층 | 현재 역할 | 경로 / SHA-256 |
| --- | --- | --- |
| Canonical Common Lookdev | YAML 1.2-valid 전역 production material authority | [r02c01 production material authority](C:/Workspace/LLM_Corpora_Docs/assets/work/approved/3d/common-lookdev-anchor/common-lookdev-anchor_r02c01.production-material-authority.yaml) — `6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928` |
| C1 immutable payload | PNG·metadata·key·URL·origin·depth·hit·S2의 실제 payload | [c1-r02p02 manifest](C:/Workspace/LLM_Corpora_Docs/assets/work/drafts/runtime/furniture/sofa/c1-r02p02/manifest.json) — `B6B20CBA592DF951C44AC2ED1295FDB24CB5889A3C87C8A7A7505A965F4BFFF3` |
| C1 pointer-only successor | payload 재생성 없이 authority pointer만 r02c01로 정정한 현재 acceptance | [c1-r02p02c01 successor acceptance](C:/Workspace/LLM_Corpora_Docs/assets/work/approved/runtime-packaging/c1-sofa-2x2/sofa_c1-r02p02c01.runtime-package-acceptance.json) — `14893804BF3F3B88CC16712D7C075F62E256C79B93BE57182EEB7C69A0ACD2BF` |
| Successor acceptance 검증 | payload/pointer 분리와 `payload_rebuilt: false`를 검증한 11/11 결과 | [c1-r02p02c01 acceptance validation](C:/Workspace/LLM_Corpora_Docs/assets/work/approved/runtime-packaging/c1-sofa-2x2/sofa_c1-r02p02c01.acceptance-validation.json) — `BA92C074B0D9C38456841A48F08255D8D18C6540E5AEC918CE770035776EECB6` |
| Pointer sync manifest | r02c01 pointer와 불변 payload 연결 | [authority-pointer-sync manifest](C:/Workspace/LLM_Corpora_Docs/assets/work/drafts/runtime-packaging/c1-sofa-2x2/c1-r02p02c01/authority-pointer-sync.manifest.json) — `5A75ACA5599E68CA12D9486DCEAE8F03AC06E7F91C6EEF7B719BC573C2BA8FF4` |
| Runtime copy index | public staging에 복사할 payload 계약 | [runtime handoff index](C:/Workspace/LLM_Corpora_Docs/assets/work/drafts/runtime/furniture/sofa/c1-r02p02/runtime-handoff-index.json) — `59874591BB1B529FD62435CAA3CABC5AD83BE788D2E2919EADB74139FE0C938C` |
| 최종 범용 게이트 | C1을 포함한 전체 양산 판정 | [production gate master handoff](C:/Workspace/LLM_Corpora_Docs/assets/work/preproduction-calibration/production-gate-master-handoff_2026-08-16.md) — `1235BAB8828C7FBCF403A757E8803FAFE4C442299484C864BDECFD9340EEEA02` |

`c1-r02p02c01`은 새 PNG나 새 metadata payload가 아니다. `c1-r02p02`의 16개 payload 파일을 그대로 잠그고 authority pointer만 canonical r02c01로 바꾼 successor acceptance다. 검증 결과는 pointer `14/14 PASS`, acceptance `11/11 PASS`, locked files `21`, deterministic pointer rebuild PASS, PNG/metadata/key/URL delta `0`이다.

## 3. Historical only — 현재 권위로 사용 금지

- [old r02 production material authority](C:/Workspace/LLM_Corpora_Docs/assets/work/approved/3d/common-lookdev-anchor/common-lookdev-anchor_r02.production-material-authority.yaml), SHA-256 `2D1D289B38DFA8340938A981917ECFEB003F2ED81E552A640A01571DB389F115`는 YAML 1.2 parse-invalid 불변 이력이다. 수정하거나 canonical pointer로 되돌리지 않는다.
- [c1-r02p02 predecessor acceptance](C:/Workspace/LLM_Corpora_Docs/assets/work/approved/runtime-packaging/c1-sofa-2x2/sofa_c1-r02p02.runtime-package-acceptance.json), SHA-256 `667B9FB2648E1A6FE3E963EEEB38A2124D8019890D4EAE650A26F67633A70549`는 old r02를 잠근 superseded history다. payload 증거 보존 외 새 promotion의 acceptance로 사용하지 않는다.
- [C1 R2 연속 쿠션 인수 기록](C:/Workspace/LLM_Corpora_Docs/assets/work/validation/3d/furniture/c1-sofa-2x2/c1-sofa-2x2_continuous-cushion-handoff_r02.md), SHA-256 `388A5021A28E1A89F0EA8E0A77526925FAC41F25DEA1F9D35E4AF92269D0B430`는 visual 제작 시점의 historical handoff다. 당시의 pending runtime 표현이 현재 successor acceptance와 main 통합 상태를 뒤집지 않는다.
- `c1-r02p01`, R1 분리 쿠션 후보, proposal-only ID와 임시 worktree 산출물을 현재 release selection으로 복원하지 않는다.

## 4. 잠긴 C1 runtime 계약

| 항목 | 계약 |
| --- | --- |
| Stable ID / visual key | `furniture/sofa` / `sofa` |
| Payload / pointer | 실제 payload `c1-r02p02`; 현재 acceptance pointer `c1-r02p02c01` |
| Footprint | `o000`, `o090` 모두 `[2, 2]` |
| Orientation | 가구 회전 정책으로 `o000 ↔ o090`; o180/o270은 현재 범위 아님 |
| Resolution | 1x logical pixel이 기본; 2x는 display scale `0.5`; master-4x runtime preload 금지 |
| Canvas / origin | 양 방향 1x canvas `[256, 205]`; pixel-authoritative origin `[112.000038, 118.015124]` |
| Hit | 방향별 `alpha_geometry.hit_polygon_pixels_1x`; 사각형 추정 hit로 대체하지 않음 |
| Depth / occlusion | `single-anchor`; o000 `[138.240036, 131.135121]`, o090 `[85.76004, 131.135127]`; shared world-depth `(Y, X, stable instance ID)` 계약 |
| Shadow | body PNG에 baked shadow 없음; 별도 S2 ellipse, 8 rings, center `[113.000038, 120.015124]`, radius `[50, 18]`, soft radius `4`, alpha `0.2`, `#0B1722` |
| Runtime composition | single body Sprite + 별도 S2 shadow |
| Failure policy | production strict validation은 fail-closed; Graphics fallback은 명시적 development flag에서만 허용 |

방향별 세부 좌표의 canonical 원본은 [o000 metadata](C:/Workspace/LLM_Corpora_Docs/assets/work/drafts/runtime/furniture/sofa/c1-r02p02/furniture_sofa_o000_c1-r02p02.metadata.json), SHA-256 `5B25A4725F500DAE42E256AFCC74A659E8034AD1CDB591AA2280DEC454080ECA`와 [o090 metadata](C:/Workspace/LLM_Corpora_Docs/assets/work/drafts/runtime/furniture/sofa/c1-r02p02/furniture_sofa_o090_c1-r02p02.metadata.json), SHA-256 `0D2B5B3261CC8EA34A9408A8C523A8B17A257C5A93ECC7644A5B28F5D19836F2`다. 수치가 문서와 다르면 metadata 원본과 acceptance lock을 먼저 검증하고 runtime 등록을 중단한다.

## 5. 시각 승인과 재질 경계

[C1 R2 scoped visual approval](C:/Workspace/LLM_Corpora_Docs/assets/work/approved/3d/furniture/c1-sofa-2x2/sofa_c1-r02.scoped-visual-approval.yaml), SHA-256 `3D8E9223A1CF5A3D6199BD2B37B70353C126940792C955317EDF18B34780C0E3`가 승인한 범위는 후보 A의 steel-blue shell 방향, 연속 단일 좌판·등받이 쿠션 형상, o000/o090 silhouette와 2×2 footprint, B3 0.042 BU bevel, transparent body와 별도 S2 경계다.

현재 role mapping은 다음과 같지만 개별 production material assignment authority는 아니다.

- shell: `molded_plastic_steel_blue`
- cushion: `concrete_resin` visual proxy
- frame: `anodized_aluminum`
- underbody: `powder_coated_steel`

다음 중 어느 것도 아직 자동 승인되지 않는다.

- C1의 role mapping을 개별 production material assignment로 승격
- production fabric preset의 선정 또는 제작
- 현재 concrete-resin proxy를 이 잠긴 C1에 한해 production 예외로 허용
- 파생 색상 variant, 다른 소파 또는 다른 category로의 양산 확장
- 좌석 수, 캐릭터 착석 attachment, interaction 규칙

이 경계를 바꾸려면 새 승인 기록과 새 revision을 만들고, 기존 acceptance나 approval 원본을 in-place 수정하지 않는다.

## 6. Main runtime 통합 상태와 증거

Runtime main 권위는 `C:\Workspace\LLM_Corpora`의 commit `9182ad9e6097efe89f0bba9c8c21287b11f8b972`다. C1 bootstrap은 [StandaloneRuntimePackages.ts](C:/Workspace/LLM_Corpora/src/game/assets/StandaloneRuntimePackages.ts)에 `stableAssetId: furniture/sofa`, acceptance `c1-r02p02c01`, payload `c1-r02p02`, footprint 2×2, furniture orientation 정책으로 등록됐다. public staging은 [C1 runtime root](C:/Workspace/LLM_Corpora/public/assets/runtime/furniture/sofa/c1-r02p02)의 10-file copy set이며 acceptance와 pointer payload lock의 원본 hash로 확인됐다.

최종 독립 재검증 증거는 다음과 같다.

- Vitest: `44 files / 245 tests PASS`
- TypeScript: `tsc --noEmit PASS`
- Vite production build: `65 modules PASS`; 기존 `>500 kB` chunk warning만 유지
- C1 package: pointer `14/14`, acceptance `11/11`, locked files `21`, deterministic rebuild PASS, PNG/metadata delta `0`
- WebGL: Main Menu → 새 게임 → OfficeScene, C1 o090 실제 Sprite 배치와 2×2 회전 확인 PASS
- 통합 WebGL: C1/C2 o090, C3 fixed o000, Bridge Bay 담당 smoke PASS
- 신규 runtime error `0`; 기존 Phaser `Mask.setMask` WebGL warning만 재현

통합 상세와 당시 검증 명령은 [Phaser 64×32 runtime handoff](C:/Workspace/LLM_Corpora_Docs/assets/work/runtime-packaging/phaser-64x32-rebaseline-handoff_2026-08-15.md), SHA-256 `39D83D64AC47D7AF8290A885E2DFF9B41CA0226F33EF7E9E76F20727C8B1B5F6`에 있다.

## 7. 새 채팅 시작 체크리스트

새 작업자는 아래 순서로 재검증한다. 하나라도 불일치하면 C1 변경이나 production promotion을 시작하지 말고 `HOLD`한다.

1. [AGENTS.md](C:/Workspace/LLM_Corpora/AGENTS.md), 이 문서, [최종 master handoff](C:/Workspace/LLM_Corpora_Docs/assets/work/preproduction-calibration/production-gate-master-handoff_2026-08-16.md)를 먼저 읽는다.
2. `git -C C:\Workspace\LLM_Corpora rev-parse HEAD`가 `9182ad9e6097efe89f0bba9c8c21287b11f8b972`인지 확인하고 `git -C C:\Workspace\LLM_Corpora status --short`의 기존 사용자 변경을 식별한다. 임시 worktree의 HEAD를 main 권위로 오인하지 않는다.
3. PowerShell `Get-FileHash -Algorithm SHA256 -LiteralPath <path>`로 r02c01 authority `6454991C...14928`, successor acceptance `14893804...D2BF`, payload manifest `B6B20CBA...BFFF3`, runtime index `59874591...938C`를 전체 64자리 값으로 재검산한다.
4. successor acceptance validation에서 payload revision이 `c1-r02p02`, pointer revision이 `c1-r02p02c01`, `payload_rebuilt: false`인지 확인한다. old r02 SHA `2D1D289B...F115`는 historical lock으로만 존재해야 한다.
5. `npm test`와 `npm run build`를 실행한다. 기준선은 `44 files / 245 tests`와 Vite `65 modules`; 수치가 바뀌었으면 새 결과와 변경 원인을 기록한다.
6. WebGL에서 Main Menu boot 후 C1을 `o000`과 `o090`으로 배치해 2×2 footprint, actual Sprite, origin 정렬, alpha hit, depth occlusion, 별도 S2 shadow를 확인한다. 신규 console error가 있으면 HOLD한다.
7. C1 작업이 재질 관련이면 먼저 사용자에게 `individual production material assignment`와 `production fabric 또는 locked-asset proxy 예외` 중 어떤 경계를 승인할지 받는다. compatibility allowlist만으로 승인됐다고 추정하지 않는다.
8. payload PNG, Blend, metadata, package, acceptance, approval 또는 catalog/runtime를 수정해야 한다면 이 문서를 덮어쓰지 말고 해당 범위의 TDD·검증·새 revision 절차를 시작한다.
9. 결과 인계에는 canonical 파일 경로와 전체 SHA-256, main commit을 기록한다. source thread ID나 Codex worktree 경로를 authority로 인용하지 않는다.

## 8. 재개 시 금지사항 요약

- old invalid r02 authority 또는 predecessor acceptance를 current로 승격하지 않는다.
- `c1-r02p02c01`을 새 이미지 payload revision으로 해석하지 않는다.
- 승인 파일이나 acceptance를 in-place 수정하지 않는다.
- 4x authoring master를 runtime에 preload하지 않는다.
- hit polygon, depth anchor, S2를 임의 사각형·상수·baked shadow로 대체하지 않는다.
- current concrete-resin cushion proxy를 production fabric authority로 부르지 않는다.
- 한 C1 runtime PASS를 다른 에셋, category 또는 전체 양산 승인으로 확장하지 않는다.

## 9. 장기 기억의 기준

요약하면, C1은 **형상·픽셀·runtime 계약이 잠긴 production-ready 개별 slice**이고, **개별 production material assignment와 fabric/proxy 정책은 아직 결정되지 않은 conditional 양산 템플릿**이다. 다음 채팅은 `c1-r02p02` payload를 보존하면서 `c1-r02p02c01` pointer successor와 r02c01 authority SHA를 확인한 뒤 시작한다.
