# Visual Production R01 체크포인트 로그

- 작업일: 2026-08-16 (KST)
- 목표: 게임 내 도형·텍스트 중심 플레이스홀더를 재현 가능한 3D→2D 자산과 구조적 Phaser UI로 1차 대체
- 상태 표기: `완료`, `진행 중`, `후속 검수 필요`

## 권한과 범위

이번 작업 요청은 `TODO.md`의 일반 단계 순서보다 시각 자산 통합을 먼저 수행하라는 명시적 우선순위 변경으로 해석한다. 기존 승인 증서와 과거 게이트 결과는 수정하거나 소급 승인하지 않는다. 새로 제작하는 항목은 모두 `first-pass-integrated`로 기록하며, 플레이 가능한 통합·기술 검증과 최종 미술 승인(art approval)을 구분한다.

게임플레이·저장 구조·UI 레이아웃의 기존 확정 규칙은 유지한다. `추가_개발_콘텐츠.md`의 항목은 이번 범위에 포함하지 않는다.

## 체크포인트 0 — 현황 감사 (`완료`)

### 확인한 런타임 자산

- Bridge Bay 연구 좌석: 패키지에는 상태/가구/가림 레이어 48 PNG가 보존되어 있으나, 런타임 승인 범위는 character-free empty composition인 `static + chair-in`의 o000/o090뿐임을 확인
- 소파 C1: o000/o090, 1×/2×
- 커피 머신 C2: o000/o090, 1×/2×
- 컴팩트 랙 C3: o000/o090, 1×/2×(2026-08-18 사용자 정정으로 두 방향 모두 게임플레이 회전에 사용)

### 확인한 플레이스홀더·누락

- 6개 시설: procedural diamond 바닥만 있고 벽·코너·절단면이 런타임 미적용
- 기본/확장/고밀도 랙: Graphics 프리즘과 텍스트
- 서버 9종: 월드/관리 UI에 전용 시각 자산 없음
- 창업자 및 일반 연구원: legacy 원형 표시 또는 Bridge Bay 정적 합성 외 정식 스프라이트/애니메이션 없음
- 메인 메뉴 옵션/크레딧과 엔딩 연출: 임시 문구/단순 연출

### 유지할 디자인 언어

- 64×32 아이소메트릭 타일, 45° 방위/30° 고도 직교 카메라
- 냉색 콘크리트·그래파이트·스틸 블루 기반, 시안은 작은 상태 강조에만 사용
- 둥근 모서리의 고급 미니어처 비례, 캐릭터는 2.5~3등신·1× 서기 높이 80 px
- 본체 PNG에 그림자를 굽지 않고 런타임 S2 접촉 그림자를 별도 투영
- UI는 기존 확정된 navy/graphite chrome + cool-white workspace의 Phaser Graphics/Text 구조를 유지

## 체크포인트 1 — 생산 계약·파이프라인 (`완료`)

- Blender 5.1.1 headless 기반 결정적 3D→2D 생성·독립 재검증 파이프라인을 `tools/visual-production/`에 고정했다.
- 시설 shell 6종, 누락 랙 3종, 개인 PC 스테이션, 서버 9종, Character C 96프레임을 1×/2×로 생산했다. 시설 shell의 정상 런타임 소유권은 이후 CP5의 tile atlas로 대체했다.
- 새 항목의 구조·footprint·카메라·축 매핑·재질/색 역할·프레임 배열은 draft [design anchor](C:/Workspace/LLM_Corpora_Docs/assets/work/drafts/3d/visual-production-r01/visual-production-r01.design-anchor.md)에 `first-pass-integrated`로 기록했다.
- canonical common-lookdev r02c01 SHA-256 `6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928`을 authority로 고정했다.
- 첫 브라우저 QA에서 source basis를 시설/도메인 origin에 직접 사용한 오류를 발견했다. 시설 logical grid를 `source=(-logicalY,-logicalX,logicalZ)`로 다시 매핑하고 placeable origin/hit/depth polygon을 도메인 `(0,0)` 기준으로 재렌더했다.
- 최종 manifest SHA-256은 `8F5077AA365EF9B82A0B3E1F1E39C5A260C0D4D1CA9F7957DD0E37573B154CC6`이다.
- 기술 검증은 21/21 PASS다. 시설 6종의 측정 runtime basis `[[32,+16],[-32,+16]]`, placeable domain footprint, 40 representations/20 pairs, 96/96 고유 캐릭터 프레임, 80px standing height, RGBA·크기·해시·투명 모서리·rig 구조를 검증했다.
- 산출 규모: runtime 42 files / 7,169,840 bytes, source 100 files / 3,102,862 bytes, tools 4 files / 73,416 bytes. 최종 source blend SHA-256은 `3974002F620C310CBA52886184115D320619878BFEBBDC21CAA75CDEDAC52F39`이다.

## 체크포인트 2 — 게임 통합 (`완료`)

- `BootScene`에 manifest/image/spritesheet fail-closed 로딩, SHA-256과 실제 texture 크기 검증, 1×/2× 선택 재적재를 연결했다.
- 시설 shell, 승인된 연구 좌석 empty composition·소파·커피 머신·컴팩트 랙, 신규 랙 3종, 서버 모듈 9종, 개인 PC 스테이션, Character C 애니메이션을 domain state의 Phaser projection으로 연결했다. 시설 shell 경로는 CP5 사용자 교정 뒤 정상 preload/Office/UI에서 제거했다.
- Bridge Bay 권위 재감사에서 `runtime_supported=false`인 6개 interaction state의 texture 등록·resolver·Scene 렌더를 제거했다. 런타임 preload는 해상도별 승인 empty 이미지 4장(`static`, `chair-in` × o000/o090)만 등록한다.
- 배정 연구원은 Bridge Bay 상태를 활성화하지 않고 독립 `visual-production-r01`의 Staff C를 domain assignment에서 파생해 좌석당 정확히 한 번 투영한다. first-pass attachment는 `o000 → right work (-2,+13)`, `o090 → left work (+2,+13)`이며 합성 순서는 `static → Staff C → chair-in`이다.
- 시설 크기와 실제 shell bounds에 맞춘 1회성 카메라 프레이밍을 추가했다. 홈은 읽기 좋게 확대하고 24×16 우주 시설은 HUD와 dock 안전 영역에 맞추며, 이후 사용자 wheel zoom/middle-drag는 보존한다.
- 캐릭터 4방향 `idle/walk/sit-idle/work` 16개 animation definition을 등록하고 월드·독립 좌석 actor·관리 카드에 상태별 프레임을 적용했다.
- 시설 template/운영 시설/선택 장비/구매 16종/보유 장비, 랙 catalog/미배치/배치, 서버 catalog/미설치/설치, 후보/연구원 카드에 검증된 자산 preview를 적용했다. Bridge empty 2-layer, standalone, R01을 한 normalized multi-layer preview 계약으로 합성한다.
- 메인 메뉴·옵션·크레딧·엔딩은 Phaser Graphics/Text 기반 구조적 UI로 교체했다. 연구 노드의 명시적 교체 예정 문구를 phase/branch 기반 실제 설명으로 바꾸고, 관리 화면 scrollbar·빈 상태 도달성·시설 가격/버튼 간격을 보완했다.
- 패키지가 없는 명시적 개발 fallback에서만 기존 Graphics 표현을 유지하며, 저장 데이터나 게임 밸런스·시설 topology는 변경하지 않았다.

## 체크포인트 3 — 최종 QA (`완료`)

- 전체 테스트: 54 files / 309 tests PASS.
- 실제 콘텐츠 24개(시설 6, 가구 3, 랙 4, 서버 9, 개인 PC 1, Staff C 1)가 승인 runtime source 정확히 하나와 1×/2× representation을 갖는 통합 coverage test가 PASS했다. 정상 catalog 항목은 Graphics fallback에 도달하지 않는다.
- TypeScript `--noEmit` PASS, Vite production build PASS. Phaser가 포함된 단일 JS chunk 1,789.01 kB(gzip 486.83 kB) 경고만 남으며 기능 실패는 없다.
- Blender 독립 verifier 재실행 PASS: manifest SHA 일치, 40 representations, 20 pairs, 96 mapped character frames, errors 0.
- 1280×720 브라우저에서 메인 메뉴→옵션/크레딧→세이브 선택→새 게임→오피스를 1×와 2× 각각 재부팅해 확인했다.
- 시설 shell/캐릭터/PC의 동일 타일 정렬, HUD/dock 안전 영역, 컴팩트 랙 구매→인벤토리 스크롤→배치→서버 구매·설치→랙 전면 모듈 투영을 실동작으로 확인했다.
- 시설 구매 목록의 연구 좌석·소파·커피 머신, 랙/서버 전체 catalog, 빈 inventory와 랙 없음 안내, scrollbar를 1×에서 직접 확인했다. 2× 재적재 후 동일 카드 크기·정렬도 확인했다.
- 연구 좌석 구매→2×2 배치→후보 채용→좌석 배정을 실제 수행했다. 승인 empty furniture와 Staff C work actor가 한 번만 합성되며 chair-in이 전면을 가리는 것을 확인했고, 650ms 간 screenshot byte 26,712개 변화로 animation 재생을 확인했다.
- 연구 inspector의 실제 설명, 관리 버튼 도달성, 선택 상태와 스크롤을 확인했다. 최종 깨끗한 브라우저 세션의 console error/warning은 0건이다.
- `src/`와 `public/`에서 `placeholder`, `coming soon`, `TODO`, 교체 예정/임시 사용자 문구를 검색한 결과 잔존 표식은 0건이다.

## 체크포인트 4 — 권위·완료 감사 (`완료`)

- 초기 통합 후 독립 감사에서 Bridge Bay 미승인 6-state runtime 사용과 관리 UI의 가구/compact-rack preview 누락을 P0/P1로 발견했다. 완료 판정을 보류하고 preload·resolver·Scene·UI·테스트를 수정한 뒤 재감사했다.
- Bridge parser는 여섯 state의 `runtime_supported=false`, package의 `runtime_registered=false`, `production_approved=false`를 계속 강제한다. 승인 flag나 기존 acceptance를 수정하지 않았다.
- `resolveBridgeBayVisualStateLayers`, runtime `visualOnlyStateCompositions`, `BridgeBayVisualStateController` Scene 사용을 제거했으며, public에 보존된 authoring-only state PNG는 요청·등록되지 않는다.
- UI 노출 가능한 현행 facility/furniture/rack/server visual key는 모두 non-null preview를 갖는다. texture/package가 실제로 빠진 미래 콘텐츠에는 text-only fail-safe만 남긴다.
- `git diff --check` PASS. 기존 사용자 작업과 `.pnpm-store/`는 변경하거나 제거하지 않았다.

## 체크포인트 5 — 시설 구조 교정 (`완료`)

- 사용자가 기대한 구조가 tilemap atlas sprite의 실제 타일별 배치임을 재확인했고, 기존 시설별 full-shell 한 장 투영이 그 의도와 다름을 명시했다.
- 여섯 테마 × 9 frame(`floor-a/b/cable`, rear wall x/y/corner, front plinth x/y/corner) × 1×/2×를 Blender 5.1.1에서 직접 렌더했다. 12 atlas, 108 frame representation이며 ImageGen은 사용하지 않았다.
- manifest SHA-256은 `59EA3A3A8A7EE3E6E193A5979374C08858DB0C3DBFA8AB97107F841B06D8C39B`, source blend SHA-256은 `A88AE7877181AFA42312AE0D7896D95E4AE09E83737F9BB22A6F2373D17C088C`다.
- 독립 verifier는 12 representations, 108 frames, nonempty/transparent corners/hash/bounds 모두 PASS(errors 0)했다.
- Boot는 선택 해상도의 여섯 atlas image/JSON을 SHA·크기·실제 frame cut rect까지 fail-closed 검증한다. visual-production preload plan은 과거 full-shell 6장을 더 이상 요청하지 않는다.
- Office는 domain `floorTiles`를 정확히 한 번씩 floor frame으로 만들고, 인접 기반 rear/front를 조립한다. front 모듈은 공용 world-depth에 들어가 앞줄 오브젝트를 가린다. 시설 관리 preview와 runtime coverage도 atlas를 사용한다.

## 체크포인트 6 — 모니터 메타 프레임 (`완료`)

- 게임을 물리 모니터 밖의 전지적 관찰자가 컴퓨터 속 LLM 회사 시뮬레이션으로 본다는 콘셉트를 타이틀·진입·엔딩 공통 프레임으로 확정했다.
- Blender 5.1.1에서 close/mid/wide × live/black × 1×/2× = 12 RGBA bitmap을 만들었다. manifest SHA-256 `C0BE488E8D52A41E6C5A11579CAF0D618A975EC2089F4C29AA971CE69C338133`, source blend SHA-256 `43EF81419159B23C303B7715DF0944A9A8CF174B3ABE003266EA7FA1D49475E4`, technical validation 18/18 및 독립 verifier PASS다.
- 타이틀은 승인 close aperture `{x:190,y:107,width:900,height:506}` 안에 구조적 UI와 절차적 static/scanline을 투영한다. 모든 선택 가능 슬롯은 약 1.12초 screen-threshold 진입 뒤 full-screen 인게임을 시작한다.
- 특이점 엔딩은 UI/시뮬레이션 입력을 멈추고 가구·랙·서버·캐릭터·비영속 장식의 Game Object만 결정적 순서로 소거한다. close→mid→wide live→wide black 뒤에만 정상 완료 명령을 호출하고 타이틀로 돌아간다.
- first pass에는 음향과 skip을 넣지 않았으며 최종 로그의 후속 콘텐츠 항목으로 남긴다.

## 체크포인트 7 — 교정 후 최종 QA (`완료`)

- 전체 테스트: 61 files / 341 tests PASS. TypeScript `--noEmit` PASS, Vite production build PASS(Phaser 단일 chunk 1,825.47 kB, gzip 496.44 kB 경고만)다.
- Blender 독립 verifier를 atlas와 monitor 각각 재실행해 errors 0을 확인했다.
- 1280×720 브라우저에서 타이틀·옵션·세이브 진입·home 월드를 1×/2×로 확인하고, 2×에서 여섯 시설을 실제 계약·선택해 최소 home부터 최대 24×16 space까지 조립/카메라를 확인했다.
- 모든 브라우저 검수 단계의 console error/warning은 0건이다.

## 체크포인트 8 — 독립 감사와 엔딩 저장 경계 (`완료`)

- 시설 atlas 독립 감사에서 정상 Office/UI/preload 경로의 full-shell 사용이 제거되고 `floorTiles` 기반 9-frame 조립, front occlusion, 6 theme × 1×/2× 무결성이 확인됐다. P0/P1 구현 결함은 없었다.
- 모니터 엔딩 1차 독립 감사에서 `ending/complete`가 런타임에만 반영되던 저장 누락과 Scene 재시작 시 외부 이벤트 listener 누적을 발견했다. 완료 판정을 보류하고 두 경계를 TDD로 수정했다.
- 선택 슬롯에 결합된 runtime은 canonical `GameState`를 Scene에 노출하지 않고, 연출 시작 전 `ending` snapshot과 전원 종료 뒤 `completed` snapshot을 순서대로 저장한다. 저장 완료 전에는 다음 연출/타이틀 이동을 실행하지 않으며 실패 시 재시도 UI를 표시한다.
- `facility-select`, `placement-select`, `office-selection` listener는 동일 handler 참조로 shutdown 때 해제한다. 비동기 저장 callback은 단조 증가 run token으로 보호해 이전 Scene 실행의 늦은 Promise가 새 실행을 시작하거나 종료하지 못한다.
- 최종 재감사는 P0/P1/P2 없음으로 PASS했다. 실패 후 재시도, stale run callback 차단, 선택 슬롯 단독 저장을 포함한 전체 61 files / 341 tests, TypeScript, build, `git diff --check`가 PASS했다.

## 체크포인트 9 — 사용자 화면 교정과 슬롯 관리 (`완료`)

- 교정 시작 전 현재 통합 상태를 main repository commit `99da8e1` (`feat: integrate production visuals and monitor presentation`)로 고정했다. `.pnpm-store`와 Python `__pycache__`는 산출물에서 제외했다.
- 역할을 `fix_monitor_bezel`(모니터 3D), `fix_facility_dark_base`(시설 atlas 3D), `polish_main_menu`(세이브 삭제·진입 연출), `root`(Bottom Dock·통합 QA)로 분리했으며 모두 요청된 `gpt-5.6-sol / xhigh` 상한 이하다.
- 첨부 1의 네 계단형 bezel rail을 독립 box 4개에서 단일 `Bezel_Continuous_Rail` mesh로 교체했다. 16 vertices/16 quads/연결 요소 1개/modifier 0개를 manifest, build validation과 독립 Blender verifier가 검사한다. aperture·3-view camera·live/black·1×/2×·키/URL은 유지했다.
- monitor manifest SHA-256은 `C5859458F7C7D89925545F7D01688E784DAFD5B42D85E8C2229404B2D1E19731`, technical validation은 `ABA675E67B90E6607F3DC040F56F8DF8CFC229EF8013D14CACCB0A892159F1FE`, source blend는 `97AAAED2105DFE4B1A6D47734C570797923F5EC53BBF516096E3FEBACD5C3C79`다. build 19/19와 독립 verifier 3 views/12 representations/errors 0이 PASS했다.
- 첨부 2의 빨간 윤곽을 walking-floor top이 아니라 노출된 floor base/front plinth body로 해석해 6개 theme의 해당 42개 object만 named `exposed-base`/`near-black-graphite #030405`로 교정했다. 상부 floor, 흰 rear wall, accent cap, basis/origin/depth는 유지했다.
- facility atlas manifest SHA-256은 `9C1B539180365842996747EB57ABB3EF4563A723AC54641C0D2A920749846C5F`다. 독립 verifier 12 representations/108 frames/nonempty/transparent-corner/errors 0이 PASS했다.
- 비어 있지 않은 진행·ending·completed·bankrupt 슬롯에 `삭제 → 삭제 확정`을 추가했다. 동일 버튼 위치를 유지하고 취소·busy 중 중복 차단·실패 재시도·성공 후 전체 목록 갱신을 제공하며, 다른 슬롯과 플레이어 공통 설정은 보존한다. 삭제 복구는 제공하지 않는다.
- 독립 감사에서 삭제 자체는 성공했지만 후속 슬롯 목록 재조회만 실패한 경우를 추가 점검했다. 이때 삭제 성공을 유지하고 대상 슬롯을 로컬에서 즉시 `empty`로 투영하며 확인/busy 상태를 해제해, 이미 사라진 슬롯의 재삭제를 유도하지 않도록 회귀 테스트로 고정했다.
- 모니터 진입은 interface fade 180ms, static surge 240ms, zoom 90~1010ms, full-static hold 160ms, static fade-out 820ms의 named timeline으로 변경했다. Office/UI는 fade가 끝나는 1990ms에만 시작한다.
- 첨부 3의 Bottom Dock은 각 버튼의 icon과 label x축 중심을 같게 하고 icon 위/label 아래 수직 구조로 바꿨다. 고정 폭 label canvas와 center align을 사용하며 기존 hit area와 active underline은 유지한다.
- 동시 작업의 배속·접지 계약까지 안정화한 최종 워크트리에서 전체 Vitest `65 files / 374 tests`, TypeScript `--noEmit`, Vite production build가 PASS했다. Phaser 단일 chunk 1,838.31 kB(gzip 500.38 kB) 경고만 남는다.
- Blender 5.1.1 독립 verifier를 monitor와 facility atlas에 다시 실행해 모두 errors 0을 확인했다. 1280×720의 1×/2× 브라우저에서 직선 bezel, 삭제 확인/취소, 1.35초 시점의 잔존 static, dark exposed base, icon-above/centered-label dock을 확인했고 console warning/error는 0건이다.
- ImageGen은 사용하지 않았고 모든 bitmap 변경은 기존 결정론 Blender 3D→2D pipeline에서 재생성했다.

## 역할 분담 및 모델 상한

모든 서브 에이전트는 요청된 상한인 `gpt-5.6-sol / xhigh` 또는 그 이하로 지정했다.

| 역할 | 작업자 | 담당 |
| --- | --- | --- |
| 스펙·권위 감사 | `audit_specs`, `review_visual_integration`, `final_visual_completion_audit` | TODO/직접 참조 문서, Bridge 승인 경계, 요구 1~13 완료 증거 감사 |
| 결정적 3D 생산 | `produce_visual_assets` | Blender 생성기, 6 facility/4 placeable/9 server/96-frame Staff C, manifest/verifier |
| 월드 통합·카메라 | `integrate_office_visuals`, `diagnose_office_camera`, `fix_bridge_runtime_contract` | Office projection, 1×/2× basis, camera, 승인 empty seat + external Staff C |
| 메뉴·관리 UI | `polish_main_menu`, `polish_ingame_ui` | 메뉴/옵션/크레딧, preview coverage, 연구 설명, scrollbar/empty state |
| 카탈로그 계약 | `add_visual_coverage_contract` | 24개 catalog→승인 source 단일 매핑 및 1×/2× 통합 테스트 |
| 시설 atlas 생산·통합 | `root`, `integrate_boot_visual_packages`, `audit_tile_atlas_completion` | 9-frame Blender atlas, Boot integrity, Office/UI 조립, 독립 감사 |
| 모니터 메타·엔딩 | `produce_monitor_meta_assets`, `implement_monitor_title_entry`, `implement_singularity_monitor_ending`, `fix_ending_persistence`, `fix_scene_listener_lifecycle`, `audit_monitor_ending_completion` | close/mid/wide 자산, 타이틀/진입, visual-only 소거와 power-off, ending/completed 저장, Scene lifecycle, 독립 감사 |

## 요구사항 완료 매트릭스

| # | 상태 | 직접 증거 |
| ---: | --- | --- |
| 1 | 완료 | 기존 승인 Bridge empty, sofa, coffee, compact-rack을 strict parse·hash 검증 후 월드/UI에 적용 |
| 2 | 완료 | 누락 시설·랙·서버·PC·Staff C용 R01 design anchor와 결정적 Blender 양산 파이프라인 생성 |
| 3 | 완료 | 현행 catalog 24개 exact coverage PASS, 시설은 atlas가 단일 소유하며 full-shell은 정상 preload/Office/UI에서 제거 |
| 4 | 완료 | first-pass 구조·재질·attachment를 공통 아이소메트릭/steel-blue 언어로 명명·기록 |
| 5 | 완료 | 가구, 시설 9-frame 바닥/벽/front atlas, 랙, 서버, 캐릭터, 4방향 4상태 animation을 1×/2×로 preload·projection |
| 6 | 완료 | R02C01 기반 graphite/steel-blue/cyan 제한 palette와 중앙 UI theme 적용 |
| 7 | 완료 | CP0~CP8에 감사→생산→통합→QA→권위 재감사→시설 구조 교정→모니터 메타→엔딩 저장/Scene lifecycle 재감사 기록 |
| 8 | 완료 | 아래 first-pass 한계와 후속 판단 항목을 명시 |
| 9 | 완료 | 브라우저에서 타이틀/진입, 6개 시설 tile 조립, 구매·배치·채용·배정·animation·서버 설치가 실제 자산으로 유기적으로 동작 |
| 10 | 완료 | 역할별 병렬 작업과 모델/effort 상한을 위 표에 기록 |
| 11 | 완료 | 모니터 메뉴·옵션·크레딧·특이점 역줌/전원 종료·연구 설명·모든 관리 asset card·scroll/empty state 보완 |
| 12 | 완료 | ImageGen 미사용, Blender 5.1.1 headless 2× render→결정적 1× downsample, source blend 보존 |
| 13 | 완료 | UI는 Phaser 4 Graphics/Text/Container 기반이며 생성 bitmap/React/DOM UI를 추가하지 않음 |

## 1차 사양 가정 — 후속 검수 필요

- 시설 벽 topology는 SaveData를 늘리지 않고 기존 `floorTiles` 인접 관계에서 비영속적으로 파생한다. 현재 모든 외곽에 rear wall/front plinth를 자동 생성하므로 문·창문·기둥의 개별 authored topology가 필요하면 별도 도메인/anchor 확장이 필요하다.
- 개인 PC 스테이션은 `home`의 빈 후보 타일에만 표시하는 비영속 시작 장식으로 먼저 적용한다.
- 개인 PC 스테이션은 domain 배치물이 아니므로 다른 가구가 후보 타일을 점유하면 안전한 다른 후보로 이동하거나 숨겨질 수 있다. 향후 저장되는 장비로 승격하거나 시설 shell 장식으로 고정할지 별도 결정이 필요하다.
- 일반 캐릭터는 경로 탐색이나 저장 상태를 추가하지 않은 결정적 시각 projection이다. 창업자는 `idle`, 일부 미배치 연구원은 현재 위치에서 `walk` frame만 재생하므로 실제 이동 경로가 생기기 전에는 idle로 제한하거나 authored ambient route를 추가하는 후속 조정이 필요하다.
- 좌석 배정 Staff C의 `right/left work`와 `(-2/+2,+13)` attachment는 R01에서 새로 명명한 독립 first-pass 계약이다. Bridge Bay의 미승인 approach/pre_sit/sit_out/work/exit_sit/depart를 활성화하거나 그 승인으로 해석하지 않는다. 정식 상호작용 animation은 별도 승인 package가 필요하다.
- 설치 서버 표현은 U 위치의 정밀한 랙 내부 가림 계약이 없으므로 3열×10행의 읽기 쉬운 module projection으로 먼저 적용한다. `requiredU` 비례 높이와 랙 종류별 authored anchor는 후속 계약이 필요하다.
- 신규 basic/expansion/high-density rack은 현재 게임플레이가 랙 회전을 허용하지 않으므로 `o000`만 생산했다. 실제 `o090` 지원은 도메인 footprint·입력 계약과 함께 추가해야 한다.
- 카메라 HUD/dock safe inset은 현재 명명된 값으로 고정했지만 overlay layout과 공유 상수는 아니다. UI chrome 치수 변경 시 계약 테스트 또는 공유 설정으로 동기화해야 한다.
- 개발 fallback에서 한 번 loader/contract 오류가 난 뒤 같은 `BootScene` 인스턴스를 재시작할 때 내부 오류 플래그를 `init()`에서 초기화하는 복구 경로는 아직 없다. 정상 1×/2× 재적재에는 영향이 없지만 개발 중 일시 실패 후 복구에는 페이지 재시작이 필요하다.
- 관리 상단의 시설 quick selector는 4개를 우선 표시한다. 6개 전체는 같은 시설 workspace의 포트폴리오 카드에서 선택 가능하며, 추후 selector pagination을 추가할 수 있다.
- 서버 설치/미설치 상태 카드는 실제 preview와 동작 버튼으로 구분하지만 별도 상태 소제목 행은 두지 않은 compact first-pass다.
- 모니터 엔딩은 세 개의 authored camera stop을 교차 페이드한다. 완전 연속 dolly 영상, 음향과 skip은 first-pass 범위에 포함하지 않았다.
- 전체 autosave 주기와 일반 gameplay command별 저장 시점은 기존 명세에서도 미정이다. 이번 작업은 확정된 특이점 `ending` 진입과 전원 종료 뒤 `completed` 두 저장 경계만 구현했다.
- 시설 atlas는 pure layout/depth, strict package/Boot integrity, catalog coverage와 브라우저 QA로 검증한다. 실제 Phaser Scene 생성 객체 수와 loader queue를 spy하는 별도 headless Scene harness는 아직 없다.
- 모니터 메타는 타이틀 콘셉트의 필수 production 자산이므로 누락 시 fail-closed한다. 개발용 runtime-asset fallback만으로 모니터 패키지 누락을 대체하는 임시 화면은 제공하지 않는다.
- 신규 R01의 기술 통합 완료는 최종 미술 승인과 동일하지 않다. 실제 플레이 화면의 비례·가림·색 균형은 최종 QA 결과에 따라 후속 조정한다.
