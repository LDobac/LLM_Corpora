# Facility Tile Atlas R01 디자인 앵커

## 상태

`사용자 구조 확인 및 노출 하부 색 교정 반영 · 1차 양산 승인`

2026-08-16 사용자 확인에서 시설 한 장 전체 렌더가 의도한 구조가 아니며, 바닥은 타일 아틀라스 스프라이트를 실제 타일 좌표마다 배치하는 방식이어야 함을 확인했다. 이 문서는 기존 `facility/*-shell` 통짜 런타임 투영을 교체하는 구조 권위다.

## 상위 권위

- 투영: `64×32` 1× 아이소메트릭 타일
- source basis: `[[32,-16],[-32,-16]]`
- runtime basis: `[[32,16],[-32,16]]`
- 공통 색·재질: R02C01 graphite / steel-blue / restrained cyan
- 제작: Blender 5.1 headless 3D 렌더 → 2× PNG → premultiplied-alpha 1× downsample
- ImageGen 사용 금지

## 사용자 노출 하부 색 교정

2026-08-16 사용자 첨부 2의 빨간 윤곽은 보행 가능한 상부 floor surface가 아니라 바닥의 노출된 front/side plinth/base face를 가리킨다. 다음 재질 역할을 양산 계약으로 고정한다.

- named role: `exposed-base`
- palette key / sRGB assumption: `near-black-graphite` / `#030405` (노출 하부 전용 near-black graphite)
- 적용 대상: 각 floor frame의 `floor-base`, 각 front occluder frame의 `front-plinth-body`
- 비적용 대상: 테마별 walking-floor inset와 흰 rear-wall surface. 이 표면들의 기존 명도·가독성은 보존한다.
- geometry invariant: frame canvas, origin, tile basis, atlas rectangle과 front occluder의 높이·footprint·depth 역할은 바꾸지 않는다.

검정 계열은 런타임 배경 `#17212B`보다 충분히 어두운 공통 near-black graphite를 사용해 조명 아래에서도 노출 하부가 자연스럽게 묻히게 한다. 기존 R02C01 graphite `#0D141C`는 조명된 수직면에서 steel-blue로 밝아지는 정도가 커 전용 `#030405`를 사용한다. 테마마다 하부 색을 따로 만들지 않으며, accent cap은 경계 판독을 위해 기존 테마 accent를 유지한다.

## 모듈 계약

각 시설 테마는 동일한 9개 frame을 가진 하나의 아틀라스를 제공한다.

| Frame | 역할 | 런타임 레이어 |
|---|---|---|
| `floor-a` | 기본 바닥 패널 | floor |
| `floor-b` | 낮은 명도 차의 보조 패널 | floor |
| `floor-cable` | 절제된 케이블/서비스 인레이 | floor |
| `rear-wall-x` | 논리 X 저경계 후면 벽 | rear |
| `rear-wall-y` | 논리 Y 저경계 후면 벽 | rear |
| `rear-corner` | 두 후면 벽이 만나는 내부 코너 | rear |
| `front-plinth-x` | 논리 X 고경계의 낮은 cutaway 턱 | front occluder |
| `front-plinth-y` | 논리 Y 고경계의 낮은 cutaway 턱 | front occluder |
| `front-corner` | 두 전면 턱이 만나는 캡 | front occluder |

- 모든 frame의 논리 1× canvas는 `160×160`이다.
- 모든 frame은 같은 타일 중심 origin을 사용한다. 실제 origin은 Blender 투영 실측값으로 manifest에 기록한다.
- 바닥, 벽, 턱에는 가구·서버·캐릭터·몸 그림자를 굽지 않는다.
- 후면 벽은 world object보다 뒤에, 전면 턱은 world depth 정렬에 참여해 앞줄 물체를 가린다.

## 조립 규칙

- 바닥은 도메인 `floorTiles`의 각 좌표에 정확히 한 번 투영한다.
- 바닥 variant는 `visualKey + tile coordinate`의 결정적 hash로 고른다. 이는 장식 차이일 뿐 게임 규칙을 만들지 않는다.
- 벽과 전면 턱은 직사각형 크기 하드코딩이 아니라 실제 타일 인접 여부로 생성한다.
- 저경계 이웃이 없으면 rear frame, 고경계 이웃이 없으면 front frame을 배치한다.
- 두 경계가 동시에 없으면 중복 벽 두 장 대신 해당 corner frame 하나를 사용한다.
- 클릭·배치·점유 판정은 계속 도메인 `floorTiles`와 기존 hit polygon을 사용한다. 아틀라스 frame은 상태의 시각적 투영이다.

## 테마 변형

`home`, `starter-office`, `expansion-office`, `data-center`, `ocean-facility`, `space-facility` 여섯 visual key를 유지한다. 구조와 재질군은 공유하고 시설별 accent만 기존 저채도 계열 안에서 제한적으로 바꾼다. 서로 다른 게임의 타일셋처럼 보이는 고채도 색 분화는 금지한다.

## 수락 기준

- 여섯 테마 × 1×/2× atlas와 atlas JSON이 모두 존재한다.
- 각 atlas는 정확히 9개 frame을 가지고 2× frame 좌표·크기가 1×의 정확한 두 배다.
- PNG RGBA, 투명 모서리, SHA-256, atlas frame bounds, 공통 origin과 64×32 basis를 독립 verifier가 검사한다.
- Blender source와 manifest는 `exposed-base` 역할, near-black graphite `#030405`, `floor-base`/`front-plinth-body` 대상, walking-floor/rear-wall 비적용을 검증한다.
- 정상 Office 런타임은 `facility/*-shell` texture를 사용하지 않는다.
- home부터 space까지 각 도메인 타일 수와 화면 바닥 sprite 수가 일치한다.
- 전면 턱이 world object 앞에서 가림을 만들며 통짜 shell의 단일 depth 문제가 재발하지 않는다.
