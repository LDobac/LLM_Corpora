# Facility Tile Atlas R02 체크포인트 로그

## CP-00 — 사용자 회귀 확인과 revision 분리 (`확정`)

- 일자: 2026-08-16
- 관찰: 시설 외곽을 따라 바닥 한 칸의 표면이 boundary alpha에 일부 가려지거나 덜 렌더링되어 온전한 타일 윤곽이 보이지 않는다.
- 구조 판정: 정상 Office는 이미 도메인 `floorTiles`마다 atlas `Image`를 하나씩 조립한다. 문제를 해결하기 위해 Phaser `TilemapLayer`로 전환하지 않는다.
- 원인 계약: floor가 surface의 최상위 source가 되도록 rear 선합성 순서와 front alpha 경계를 분리해 명시해야 한다.
- 추가 반례: 동일-origin 216쌍이 모두 0이어도 실제 6×5 layout에서 이웃 tile origin에 놓인 boundary가 floor surface를 덮을 수 있다. 따라서 frame-local 검사만으로는 충분하지 않다.
- 호환성 판정: rear는 같은 base pass에서 floor보다 먼저 합성하고 front는 기존 공용 world-depth 역할을 유지할 수 있다. front의 floor mask와 겹치는 alpha만 0으로 만들고 surface 밖 exterior alpha를 남기면 바닥은 온전히 보이면서 World 오브젝트 가림도 계속 동작한다.
- revision 결정: R01 source/runtime package/manifest/hash/checkpoint는 승인 이력으로 불변 보존하고 alpha mask 교정 결과는 신규 `facility-tile-atlas-r02` revision으로 발급한다.

## CP-01 — R02 frame-local·layout-global alpha와 depth 계약 (`확정`)

- floor top-surface alpha owner는 좌표당 하나의 `floor-a`, `floor-b`, `floor-cable` Image다. 보호 mask는 canonical 64×32 diamond의 1× 1px/2× 2px AA outset과 실제 floor alpha의 교집합이며, mask 밖 floor-base side는 exterior다.
- 동일 origin의 3개 protected floor mask × 3개 front frame은 모든 visual key와 1×/2×에서 non-zero alpha 교집합 0을 만족한다. 같은 수의 rear 조합은 `rear → floor` 최상위 source 순서를 검사한다.
- front `108`쌍과 rear 합성 `108`쌍을 하위 게이트로 유지한다. 최종 게이트는 실제 runtime basis·origin으로 조립한 layout 전체의 floor surface와 front alpha 무겹침, rear 선합성 소유권이다.
- home `6×5`, starter-office `10×8`, expansion-office `14×10`, data-center `16×12`, ocean-facility `20×14`, space-facility `24×16` 전체와 connected single/straight-x/straight-y/L fixture를 1×/2×로 합성한다. center-hole·임의 disconnected tile 집합은 별도 계약 전까지 현재 승인 범위가 아니다.
- 각 합성에서는 모든 placed front instance를 모든 `floorTiles` 좌표의 세 floor variant mask와 비교한다. 자기 origin뿐 아니라 인접·원거리 origin 침범도 실패다. rear는 raw 연결 실루엣을 먼저 그리고 실제 floor만 그 위에 합성한다.
- rear geometry는 alpha carve 없이 연결된 exterior로 유지하고, front geometry는 top surface 아래 exterior fascia로 재배치한다. 모든 boundary는 1× 기준 alpha 0.95 core 128px와 16×6px bbox 이상을 유지한다.
- rear frame의 `rear → floor → shadow` 투영, front frame의 world-depth 투영, 인접 기반 straight/corner 생성 규칙과 `floorTiles`당 floor Image 1개 규칙은 바꾸지 않는다.
- frame-local 하위 검증 총량은 front alpha 108쌍 + rear 합성 108쌍이며, layout-global 검증은 별도 상위 게이트다.

## CP-02 — 3D source와 atlas 재생산 (`완료`)

- R01 산출물을 대상으로 쓰지 않는 `facility-tile-atlas-r02.blend`, 결정론 builder, 독립 verifier를 별도 revision 경로에 생성했다.
- 여섯 theme × 9 frame × 1×/2×인 108개 frame을 신규 12 PNG/12 atlas JSON으로 발급했고, 160×160 논리 canvas, 64×32 basis, 공통 origin `[80.000057, 115.272689]`를 유지했다.
- 2×에서 front surface matte를 적용한 뒤 premultiplied-alpha 1×을 생성했다. straight front 제거량은 0이고 corner는 2×에서 `32/3744px`(`0.855%`), 1×에서는 세 front frame 모두 추가 제거 0이다. rear는 carve 0이며 모든 boundary의 mask 전후 connected component는 1개다.
- 독립 Blender 5.1.1 verifier가 front frame-local 108쌍, rear 합성 108쌍, front layout-global 206,220쌍, rear layout 합성 206,328쌍, sparse opaque-core 연속성 96건을 검사해 overlap `0`, error `[]`로 PASS했다.
- manifest SHA-256은 `0924177C2F2647EE91B1CA6BB27AF5CE6C2064A0C8C0AFBD8DF643171B80AA0F`다.

## CP-03 — manifest와 런타임 소유권 전환 (`완료`)

- 활성 package URL/cache key/texture key/runtime coverage를 R02로 원자적으로 전환했고 strict parser가 R01 URL·key 혼합, surface ownership drift, frame/해상도 불일치를 fail-closed로 거부한다.
- manifest 계약은 floor=`exclusive-composited`, rear=`under-floor-composite`, front=`alpha-disjoint-world-depth`로 고정했다. Boot는 content-addressed R02 manifest와 12개 representation의 integrity/frame을 기존 경계에서 검증한다.
- Office base pass를 `rear → floor`로 변경하고 front는 기존 world-depth pass에 유지했다. `floorTiles` 좌표당 floor atlas Image 하나, 인접 기반 rear/front 생성, corner 대체 규칙과 도메인 단일 진실 공급원은 유지했다.
- 정상 소스에는 Phaser `TilemapLayer`, `add.tilemap`, `createLayer`, `tilemapTiledJSON` 호출이 없고 R01/R02 혼합 projection도 없다.

## CP-04 — depth 회귀와 브라우저 QA (`완료`)

- 기존 front depth key가 앞줄 World 오브젝트보다 뒤에 정렬되어 실제 겹침을 가리는 회귀와 신규 `rear → floor` base-pass 순서 테스트가 PASS했다.
- 여섯 실제 직사각 시설 × 1×/2× runtime-order contact sheet를 검사했다. 12개 합성 모두 inner floor missing `0`, front surface overlap `0`, front 합성으로 변경된 floor surface `0`, rear/front opaque-core component `1/1`이며 외곽까지 floor diamond, rear/front/corner가 연속이다.
- 시각 증거는 `facility-tile-atlas-r02.cp04-contact-sheet.png`와 `facility-tile-atlas-r02.cp04-summary.json`에 보존했다. seam, phantom triangle hole, 부분 렌더, origin drift가 없다.
- 실제 브라우저의 home 시설을 표준 1×과 고해상도 2×로 각각 다시 적재해 확인했고 `facility-tile-atlas-r02.browser-qa-1x.png`, `facility-tile-atlas-r02.browser-qa-2x.png`에 보존했다. 두 재적재 이후 console error/warning은 각각 0건이다.
- 전체 Vitest `66 files / 380 tests` PASS, TypeScript `tsc --noEmit` PASS, Vite production build PASS다.

CP-02~04 증거가 모두 채워져 R02를 현재 승인 layout 범위의 `양산 승인` 상태로 판정한다.
