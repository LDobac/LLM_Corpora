# Facility Tile Atlas R01 체크포인트 로그

## CP-00 — 구조 오류 확인 및 권위 전환

- 일자: 2026-08-16
- 기존 결과: 시설별 바닥·벽·전면 턱을 한 PNG `facility shell`로 렌더하고 Office가 이미지 한 장을 배치했다.
- 사용자 의도: 타일맵 아틀라스 스프라이트를 만들고 실제 바닥 타일마다 배치한다.
- 판정: 기존 결과는 시각 정렬용 1차 배경으로는 유효하지만 의도한 양산·조립 구조가 아니다.
- 결정: 기존 shell은 회귀 비교용 source artifact로만 보존하고 정상 런타임 소유권을 `facility-tile-atlas-r01`로 이전한다.
- 영향: Blender 생성기, strict runtime manifest/parser, Boot preload/integrity, Office floor/wall/depth, UI facility preview, coverage test, 브라우저 QA.

## CP-01 — 모듈 및 테스트 계약

- 9개 공통 frame, 여섯 시설 theme, 1×/2×, `160×160` 논리 frame 계약을 고정했다.
- `floorTiles` 정확한 1회 투영, 인접 기반 rear/front 모듈, corner 중복 방지와 빈/sparse topology를 순수 테스트로 먼저 RED 확인했다.
- strict package parser는 64×32 basis, 정확한 visual key 집합, frame 집합, 1×/2× 두 배 관계와 legacy `-shell` 비사용 preload plan을 검증한다.
- 대상 테스트: `2 files / 7 tests` PASS.

## CP-02 — Blender 3D 모듈 생산과 atlas packing (`완료`)

- Blender 5.1.1 headless에서 여섯 시설 테마 × 9개 모듈을 2×로 직접 렌더하고 premultiplied-alpha 2:1 downsample로 1×를 만들었다. ImageGen은 사용하지 않았다.
- 9개 frame을 해상도별 3×3 Phaser atlas로 pack했다. 결과는 6 theme × 2 resolution = 12 atlas, 108 frame representation이다.
- 공통 논리 frame은 `160×160`, 측정 origin1x는 `[80.000057,115.272689]`, 측정 runtime basis는 `[[31.999998,15.999997],[-32.000003,16.000008]]`다.
- source blend: `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\facility-tile-atlas-r01\facility-tile-atlas-r01.blend`, SHA-256 `A88AE7877181AFA42312AE0D7896D95E4AE09E83737F9BB22A6F2373D17C088C`.

## CP-03 — manifest와 Boot fail-closed 연결 (`완료`)

- manifest: `C:\Workspace\LLM_Corpora\public\assets\runtime\facility-tile-atlas\r01\facility-tile-atlas-r01.manifest.json`.
- manifest SHA-256: `59EA3A3A8A7EE3E6E193A5979374C08858DB0C3DBFA8AB97107F841B06D8C39B`.
- build-time technical validation은 9/9 PASS다.
- 독립 Blender verifier는 `representationCount=12`, `frameRepresentationCount=108`, 모든 frame nonempty, 모든 frame corner transparent, errors 0으로 PASS했다.
- strict runtime parser는 여섯 visual key, 9 frame, 1×/2× 배수, 64×32 basis를 고정한다.
- Boot는 manifest SHA를 먼저 확인하고 선택 해상도의 6개 atlas image+JSON을 큐잉한 뒤 image/atlas SHA, source dimensions와 실제 Phaser frame cut rectangle을 검증한다.
- 검증 성공 뒤에만 `facility-tile-atlas-runtime-package` registry key를 등록하며 production 오류는 fail-closed다.

## CP-04 — Office와 관리 UI 조립 (`완료`)

- `OfficeScene`은 `floorTiles`마다 floor frame을 정확히 하나 만들고 인접 관계에서 rear/front/corner를 생성한다.
- floor와 rear는 World보다 먼저 배치하고 front plinth/corner는 가구·랙·서버·캐릭터와 같은 `WorldDepthKey` 정렬에 참여한다.
- 정상 경로에서 `resolveFacilityShellProjection`과 full-shell texture를 사용하지 않는다. legacy shell은 visual-production manifest와 source에 회귀 비교용으로만 남고 preload plan에서는 제외된다.
- 시설 관리 카드는 atlas `floor-a + rear-corner` 2-layer 조합을 사용한다. runtime coverage의 시설 6종 소유자는 `facility-tile-atlas-r01`이다.

## CP-05 — 1×/2× 브라우저 QA와 독립 감사 (`완료`)

- 1280×720에서 1× 타이틀→세이브 선택→모니터 진입→home 조립을 확인했고 2× 재적재 뒤 같은 논리 크기와 정렬을 확인했다.
- 2×에서 home, starter-office, expansion-office, data-center, ocean-facility, space-facility 여섯 시설을 실제 계약·선택해 모두 확인했다.
- 최소 6×5 home부터 최대 24×16 space까지 타일 수/벽 연속성/카메라 안전 영역이 정상이고 눈에 띄는 atlas seam이나 잘림이 없다.
- 최종 브라우저 console error/warning은 0건이다.
- 독립 읽기 전용 감사에서 정상 runtime의 full-shell 참조 없음, 타일당 image 조립, front world-depth, Boot SHA/frame 검증, 6 theme × 1×/2× coverage를 재확인했다. P0/P1 구현 결함은 없었다.
- 전체 Vitest는 최종 61 files / 341 tests PASS, TypeScript `--noEmit` PASS, Vite production build PASS다.
- 회귀 방어 P2로 실제 Phaser Scene object/Boot loader 호출을 직접 spy하는 headless Scene harness는 아직 없다. 현행 pure layout/depth, strict package/texture contract, runtime coverage와 브라우저 QA가 정상 경로를 보호한다.

## CP-06 — 사용자 노출 하부 색 교정 (`완료`)

- 일자: 2026-08-16
- 사용자 교정: 첨부 2의 빨간 윤곽은 walking-floor top이 아니라 바닥의 노출된 front/side plinth/base face다. 해당 하부만 검정 계열로 채우고 상부 floor와 흰 wall은 기존 가독성을 유지한다.
- palette assumption: named role `exposed-base`, `near-black-graphite` sRGB `#030405`. 기존 공통 graphite `#0D141C`는 Blender 조명 아래 수직면이 steel-blue로 밝아져 배경에 충분히 묻히지 않아 전용 near-black 값을 사용했다.
- 적용: 6개 theme의 `floor-base`와 `front-plinth-body` 42개 Blender object. 비적용: walking-floor inset, rear-wall surface, accent cap.
- 구조 불변: 6 theme × 9 frame × 1×/2×, `160×160`/`320×320` frame, 64×32 basis, origin `[80.000057,115.272689]`, keys/URLs/atlas rectangle, front occluder geometry/depth 역할을 유지했다.
- 결정론 Blender 5.1.1 재렌더와 premultiplied-alpha 1× downsample을 수행했고 ImageGen은 사용하지 않았다.
- build-time validation: 12/12 PASS. `exposed_base_named_role`, `exposed_base_role_assigned`, `walking_floor_and_wall_roles_preserved` 포함.
- independent verifier: PASS, `representationCount=12`, `frameRepresentationCount=108`, nonempty/transparent-corner PASS, errors 0. Blender source의 42개 role/material assignment도 독립 확인했다.
- manifest SHA-256: `9C1B539180365842996747EB57ABB3EF4563A723AC54641C0D2A920749846C5F`.
- technical validation SHA-256: `7A6DEF0F3E958271828B79418E1BFEDA2A539D598F89A0A917015B06F849AEC6`.
- source blend SHA-256: `9F5376F190F602F6CED789FE7B1DEBB4AA606CB73524F892FCE30EF5F702F0F2`.
- 대표 home 1× atlas PNG SHA-256: `08AA0DDAC3DEA683620882B4E7BCAA61D2AD426C694E65A5D0CE4E72B0B521BE`; atlas JSON SHA-256: `233B8F4995DC5DAB7977DEC3A480770FB1FC779C5092DF609E67068845337927`.
- 시각 검사: `frames-1x/home__floor-a_1x.png`, `frames-1x/home__front-corner_1x.png`, runtime `home_1x.png`에서 상부 light floor/흰 wall은 유지되고 노출 하부와 front plinth body만 near-black으로 내려간 것을 확인했다.
