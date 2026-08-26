# LLM CORPORA 스토어 썸네일 R04

## 상태

`review · 2026-08-26 · 마케팅 승인 대기 · 별도 시작 스플래시 범위 승인`

이 기록은 스토어·런처 등에 사용할 16:9 대표 썸네일 R04 검토 후보와 재생성 근거를 보존한다. 게임플레이, 밸런스, 인게임 UI 명세는 변경하지 않는다.

![LLM CORPORA 스토어 썸네일 R04](./llm-corpora-store-thumbnail-r04.jpg)

## 확인된 요구

- 비율은 정확히 `16:9`로 유지한다.
- 최종 파일은 `10MB` 이하여야 한다.
- 실제 타이틀 메뉴를 시각적 기반으로 사용하되 타이틀 메뉴 캡처만으로 끝내지 않는다.
- 실제 인게임의 UI 색상과 아이콘을 사용한다.
- 인게임 3D 모델링, 아이소메트릭 사무실, 가구, 시설, 캐릭터 화면을 노출하지 않는다.
- 생성형 콘셉트 아트나 게임과 관계없는 AI 생성 이미지를 사용하지 않는다.
- 작은 스토어 캡슐에서도 타이틀과 장르가 먼저 읽혀야 한다.

## 디자인 결론

Steam의 동일·인접 장르 캡슐을 비교한 결과에서 반복된 `큰 로고 + 단일 장르 훅 + 대표 상징 하나` 구조를 적용했다.

조사 대상과 적용 판단은 [스토어 썸네일 리서치와 생성 기록](../../../../../research/LLM_CORPORA_스토어_썸네일_리서치와_생성안.md)에 보존한다.

- 좌측: 대형 `LLM CORPORA` 로고, `AI 기업 경영 시뮬레이션`, `AI COMPANY TYCOON`
- 우측: 실제 `connected-nodes` 아이콘을 확장한 단일 `LLM CORE`
- 보조 시스템: 실제 UI 도형을 사용한 `연구`, `서버`, `고객·매출`
- 배경: 실제 타이틀 메뉴의 CRT 모니터 외장, 남색 화면, 스캔라인과 제한적 치지직
- 제거한 요소: 게임 시작 버튼, 네 개의 동일 비중 카드, 작은 설명문, 하단 상태 문구, 3D 인게임 화면

타이틀 메뉴는 완성 화면을 그대로 캡처하는 대상이 아니라 썸네일의 브랜드 문법과 실제 에셋 공급원으로 사용한다.

## 실제 게임 원천

| 역할 | 원천 |
| --- | --- |
| 모니터 외장 | `C:\Workspace\LLM_Corpora\public\assets\runtime\monitor-meta\r01\monitor-meta-room_2x.png` |
| 화면 aperture와 CRT 규칙 | `C:\Workspace\LLM_Corpora\src\scenes\MonitorPresentation.ts` |
| 타이틀과 메뉴 문구 | `C:\Workspace\LLM_Corpora\src\scenes\MainMenuScene.ts`, `src\game\content\GameText.ts` |
| UI 색상 | `C:\Workspace\LLM_Corpora\src\ui\UiTheme.ts` |
| 연구·코어·서버·고객 아이콘 | `C:\Workspace\LLM_Corpora\src\ui\UiIcon.ts`, `src\ui\UiIconGeometry.ts` |
| 재생성 스크립트 | `LLM_Corpora_Docs/assets/work/review/marketing/store-thumbnail-r04/build_llm_corpora_thumbnail_r04.py` |

별도의 래스터 로고나 아이콘 파일을 만든 것이 아니라 게임이 사용하는 코드 도형을 Pillow 렌더러에 동일한 비율로 옮겼다.

## 레이아웃 규격

모든 좌표는 최종 `1920×1080` 기준이다.

| 영역 | 좌표 `(left, top, right, bottom)` |
| --- | --- |
| 모니터 원본 crop | `(256, 144, 2304, 1296)` — 2560×1440 원본 기준 |
| 최종 화면 aperture | `(116, 66, 1804, 1015)` |
| 검증된 콘텐츠 안전영역 | `(218, 142, 1702, 938)` |
| LLM CORE | `(1102, 423, 1416, 737)` |
| 연구 노드 | `(1030, 220, 1310, 371)` |
| 서버 노드 | `(814, 754, 1094, 905)` |
| 고객·매출 노드 | `(1430, 500, 1680, 660)` |
| 장르 플레이트 | `(224, 474, 806, 594)` |

렌더러는 다음 경계를 자동 검사하며 위반 시 이미지를 저장하지 않는다.

- 모든 핵심 카드와 플레이트가 검증 안전영역 내부에 있는가
- 제목과 연구 카드 사이에 최소 간격이 남는가
- 노드 라벨이 카드의 텍스트 열을 넘지 않는가
- 서버 사용량 5칸이 남은 내부 폭에 맞게 분할되는가
- `LLM CORE` 및 `AI COMPANY TYCOON`이 부모 패널 내부에 들어가는가

## 팔레트

게임의 `UiTheme.ts` 값을 따른다.

| 용도 | 색상 |
| --- | --- |
| 화면 | `#030B11` |
| 카드 | `#101C2B`, `#17283A` |
| 본문 | `#DBE6F1` |
| 강조 시안 | `#38C8F4` |
| 연구 | `#2B6FA8` |
| 서버 | `#2F8F62` |
| 고객·매출 | `#BD8239` |

## 저장 파일

| 파일 | 규격 | 크기 | SHA-256 |
| --- | --- | ---: | --- |
| `llm-corpora-store-thumbnail-r04.jpg` | 1920×1080 JPEG | 247,366 bytes | `2f244f015456a0a5cbd4b02e89c786b71216c9719675e020da3154252d1f6f02` |
| `previews/llm-corpora-store-thumbnail-r04-616x353.jpg` | 616×353 JPEG | 49,243 bytes | `3346dbde189217c784d6b39881bed24777afa8c2be11e414660afbdd05a199bb` |
| `previews/llm-corpora-store-thumbnail-r04-320x180.jpg` | 320×180 JPEG | 19,054 bytes | `b874302621cdf011165ee49c66e099bcf03d7370c235062c0d5fd724375af2eb` |

![616×353 검수본](./previews/llm-corpora-store-thumbnail-r04-616x353.jpg)

![320×180 검수본](./previews/llm-corpora-store-thumbnail-r04-320x180.jpg)

## 검수 결과

- 1920×1080: 정확한 16:9, 10MB 제한 통과
- 616×353: 로고, 한국어 장르 설명, 장르 훅, 연구·서버·고객 시스템 판독 가능
- 320×180: 로고, 장르 설명, 중앙 코어 판독 가능; 보조 막대는 장식 수준으로 축소
- 제목, 연구 카드, 고객 카드 사이의 비의도적 접촉 없음
- 서버 막대, 고객 그래프, 모든 라벨이 부모 카드 내부에 포함됨
- 3D 인게임 화면, 시설, 방, 가구, 캐릭터, 흐림 처리된 모델링 배경 없음
- 생성형 이미지 없음

## 재생성

프로젝트 루트에서 Codex 작업공간 의존성의 Python으로 실행한다. 렌더러는 현재 중첩 배치와 과거 형제 폴더 배치를 모두 인식한다.

```powershell
& 'C:\Users\yikol\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe' 'LLM_Corpora_Docs\assets\work\review\marketing\store-thumbnail-r04\build_llm_corpora_thumbnail_r04.py'
```

생성 위치:

- `LLM_Corpora_Docs/assets/work/review/marketing/store-thumbnail-r04/llm-corpora-store-thumbnail-r04.jpg`
- `LLM_Corpora_Docs/assets/work/review/marketing/store-thumbnail-r04/previews/llm-corpora-store-thumbnail-r04-616x353.jpg`
- `LLM_Corpora_Docs/assets/work/review/marketing/store-thumbnail-r04/previews/llm-corpora-store-thumbnail-r04-320x180.jpg`

렌더러는 검토 후보와 축소 검수본을 이 문서와 같은 폴더에 결정적으로 갱신한다. 세 JPEG의 바이트 해시는 위 표와 일치해야 한다.

## 승인 경계

- 현재 산출물 상태는 사용자 선택을 기다리는 `review`다.
- 이번 `문서화하고 저장해` 요청은 작업 결과의 보존 지시로 기록하며, 에셋 파이프라인의 명시적 `approved` 승격으로 확대 해석하지 않는다.
- 2026-08-26의 `맨처음 홈페이지 접속시 에셋 로딩 단계에서 해당 이미지가 스플래시 이미지 같은 개념으로 표시되도록 해줘` 요청은 이 JPG와 byte-exact한 별도 ID `ui/startup-splash`, revision `startup-splash-r01`만 범위 제한 런타임 에셋으로 승인한다.
- 별도 승인 범위는 최초 HTML bootstrap, `BootScene` bulk-loading·검증 배경, `MainMenuScene` 추가 preload 연속성이다. 승인본과 원문·날짜·해시·알려진 한계는 `../../../approved/ui/startup-splash-r01/`에 보존한다.
- `marketing/store-thumbnail` 자체는 마케팅 `review` 상태를 유지하며 이 ID로 런타임에 등록하지 않는다. 향후 마케팅 승인 시에는 이 검토본을 삭제하거나 덮어쓰지 않고 별도 `work/approved/marketing/` 기록을 만든다.
- Steam 캡슐 게시, 일반 마케팅 승인, 재저작·재색상과 시작 로딩 외 게임플레이 사용은 이번 승인에 포함되지 않는다.

## 회귀 금지

- 타이틀 메뉴와 무관한 AI 생성 이미지를 새 메인 비주얼로 사용하지 않는다.
- 인게임 3D 모델링 또는 아이소메트릭 사무실을 배경으로 재도입하지 않는다.
- 네 개 이상의 동일 비중 정보 카드와 작은 설명문을 다시 추가하지 않는다.
- 콘텐츠 안전영역 밖에 텍스트, 카드, 필수 아이콘을 배치하지 않는다.
- 최종 JPG를 수동 편집한 뒤 렌더러와 해시 기록을 갱신하지 않은 상태로 교체하지 않는다.
