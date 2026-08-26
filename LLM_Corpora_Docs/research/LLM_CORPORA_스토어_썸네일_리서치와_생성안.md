# LLM CORPORA 스토어 썸네일 리서치와 생성안

## 문서 상태

`2026-08-26 · R04 마케팅 검토 후보 저장 · 별도 시작 스플래시 범위 승인`

이 문서는 스토어용 대표 이미지의 경쟁작 조사, 사용자 피드백, 실제 게임 원천, 구성 판단과 검수 결과를 보존한다. 게임플레이·밸런스·인게임 UI 명세는 변경하지 않는다.

![R04 검토 후보](../assets/work/review/marketing/store-thumbnail-r04/llm-corpora-store-thumbnail-r04.jpg)

## 요청과 수정 이력

1. `16:9`, 최대 `10MB`의 게임 썸네일을 제작한다.
2. 일반적인 AI 생성 이미지가 아니라 실제 타이틀 메뉴와 인게임 요소·느낌·에셋을 사용한다.
3. 인게임 3D 모델링 화면은 보이지 않게 한다.
4. 타이틀 메뉴만 캡처하지 않고, 타이틀 메뉴를 브랜드 기반으로 활용한다.
5. Steam 등 동종 장르의 캡슐 구성을 분석해 다시 제작한다.
6. 텍스트와 도형이 레이아웃 밖으로 벗어나지 않게 수정한다.
7. 결과와 제작 근거를 문서화하고 저장한다.
8. 첫 홈페이지 접속의 에셋 로딩 단계에서는 해당 이미지를 스플래시로 표시한다.

## 비교 범위

2026-08-26 기준 Steam 공식 스토어의 회사·경영·제작 시뮬레이션 인접작을 비교했다. 외부 캡슐 이미지는 분석 목적으로만 확인하며 프로젝트 파일이나 결과물에 복사하지 않는다.

| 대상 | 장르·핵심 약속 | 캡슐에서 가져온 원칙 |
| --- | --- | --- |
| [Startup Company](https://store.steampowered.com/app/606800/Startup_Company/) | 기술 스타트업·웹사이트 운영 경영 시뮬레이션 | 회사명 로고를 첫 판독 요소로 두고 사무실 맥락은 보조로 제한 |
| [Software Inc.](https://store.steampowered.com/app/362620/software_inc/) | 소프트웨어 제작, 직원·건물·서버 경영 | 제품·기술 테마를 한눈에 읽히는 상징과 제한된 색으로 압축 |
| [Mad Games Tycoon 2](https://store.steampowered.com/app/1342330/) | 게임 스튜디오·생산 시설·서버룸 경영 | 큰 프랜차이즈 로고와 높은 대비를 우선하고 세부 배경은 계층을 낮춤 |
| [Big Ambitions](https://store.steampowered.com/app/1331550/Big_Ambitions/) | 소규모 사업에서 대기업까지 성장하는 비즈니스 시뮬레이션 | 제목과 성공 판타지를 하나의 대표 장면·상징으로 묶음 |

개별 작품의 고유 로고, 캐릭터, 색 배열과 구도를 복제하지 않는다. 공통적으로 채택한 것은 다음의 정보 계층뿐이다.

- 축소 크기에서 먼저 읽히는 큰 게임명
- 장르를 즉시 설명하는 짧은 한 줄
- 작품의 핵심 판타지를 대표하는 상징 하나
- 세부 기능을 동등한 카드 여러 개로 나열하지 않는 구성
- 가장자리 잘림과 플랫폼별 크롭을 견디는 넉넉한 안전영역

## R04 구성 판단

- 실제 타이틀 메뉴의 CRT 모니터 외장과 화면 aperture를 전체 프레임으로 사용한다.
- `LLM CORPORA`와 `AI 기업 경영 시뮬레이션`을 좌측의 1차 판독 요소로 둔다.
- 실제 인게임 `connected-nodes` 아이콘을 확장한 `LLM CORE`를 단일 대표 상징으로 둔다.
- 연구·서버·고객·매출은 게임의 실제 UI 아이콘과 색을 사용한 세 개의 보조 노드로만 표현한다.
- 실제 게임과 무관한 생성형 콘셉트 아트, 3D 사무실·가구·시설·캐릭터 화면은 사용하지 않는다.
- 메뉴 버튼과 작은 설명문은 스토어 캡슐의 정보 밀도를 높이므로 제거한다.

이 결과에서 타이틀 메뉴는 완성 캡처가 아니라 프레임·팔레트·CRT 질감·브랜드 문법의 원천이다. 썸네일 중앙의 시스템 도식이 경영 시뮬레이션의 연구→서버→고객·매출 순환을 보완한다.

## 실제 게임 원천과 재현

| 역할 | 원천 |
| --- | --- |
| 모니터 외장 | source commit `cabc0d00eff37770cb5759d36795c33a53ffbdb2`의 `public/assets/runtime/monitor-meta/r01/monitor-meta-room_2x.png` |
| CRT 화면 규칙 | `C:\Workspace\LLM_Corpora\src\scenes\MonitorPresentation.ts` |
| 타이틀 메뉴 | `C:\Workspace\LLM_Corpora\src\scenes\MainMenuScene.ts` |
| 표시 문구 | `C:\Workspace\LLM_Corpora\src\game\content\GameText.ts` |
| UI 팔레트 | `C:\Workspace\LLM_Corpora\src\ui\UiTheme.ts` |
| UI 아이콘 | `C:\Workspace\LLM_Corpora\src\ui\UiIcon.ts`, `src\ui\UiIconGeometry.ts` |
| 결정적 렌더러 | `LLM_Corpora_Docs/assets/work/review/marketing/store-thumbnail-r04/build_llm_corpora_thumbnail_r04.py` |

렌더러는 Pillow로 실제 게임 에셋과 코드 도형을 합성한다. 생성형 이미지 모델을 사용하지 않았으며, 핵심 카드·라벨·막대·장르 플레이트가 검증 안전영역과 각 부모 컨테이너 안에 있는지 저장 전에 assertion으로 검사한다.

## 저장본과 검수

스토어·런처 마케팅 산출물로서 권위 있는 현재 상태는 `approved`가 아닌 `review`다. 같은 시각 내용의 별도 `ui/startup-splash` 런타임 파생물만 아래의 한정된 시작 로딩 범위에서 승인되었다.

- 본본: `../assets/work/review/marketing/store-thumbnail-r04/llm-corpora-store-thumbnail-r04.jpg`
- 제작·레이아웃 기록: `../assets/work/review/marketing/store-thumbnail-r04/README.md`
- 해시·출처 기록: `../assets/work/review/marketing/store-thumbnail-r04/llm-corpora-store-thumbnail-r04.provenance.json`
- 616×353·320×180 검수본: `../assets/work/review/marketing/store-thumbnail-r04/previews/`

검수 결과:

- 본본 `1920×1080 JPEG`, 정확한 `16:9`, `247,366 bytes`로 최대 `10MB` 통과
- 616×353에서 제목, 장르, 코어와 세 보조 시스템을 판독 가능
- 320×180에서 제목, 장르와 중앙 코어를 우선 판독 가능
- 제목·카드·라벨·그래프·서버 막대가 화면 안전영역과 부모 패널 안에 포함됨
- 인게임 3D 모델링, 시설, 방, 가구, 캐릭터 및 생성형 배경 없음

## 승인 경계

사용자의 `문서화하고 저장해` 요청은 R04 마케팅 결과와 근거의 보존으로 기록한다. 이어진 `맨처음 홈페이지 접속시 에셋 로딩 단계에서 해당 이미지가 스플래시 이미지 같은 개념으로 표시되도록 해줘` 요청은 R04 JPG와 byte-exact한 별도 에셋 `ui/startup-splash`, revision `startup-splash-r01`의 시작 로딩 사용만 승인한다.

- 승인 범위: 최초 HTML bootstrap, `BootScene` bulk-loading·검증 배경, `MainMenuScene` 추가 preload 연속성
- 승인본과 기록: `../assets/work/approved/ui/startup-splash-r01/`
- 승인 source 계약: `1920×1080 JPEG`, `247,366 bytes`, SHA-256 `2F244F015456A0A5CBD4B02E89C786B71216C9719675E020DA3154252D1F6F02`
- 현재 런타임 경로: `public/assets/runtime/ui/startup-splash/r02/llm-corpora-startup-splash-r02.webp`
- 현재 런타임 계약: 시각·해상도·사용 범위를 보존한 deterministic WebP q92/method 6 파생물, `65,880 bytes`, SHA-256 `823E62F82755FAB6809DD97CE7063C8448003F862F58C2FF3CCEB44D7057A14C`

이 범위 승인은 `marketing/store-thumbnail` R04 자체의 `review` 상태를 변경하지 않는다. Steam 캡슐 게시, 일반 마케팅 승인, 재색상·재저작이나 시작 로딩 외 게임플레이 사용은 승인되지 않았다.
