# `ui/startup-splash` R01 범위 제한 런타임 승인

## 상태와 승인 경계

`approved · scoped-runtime-use · 2026-08-26`

이 패키지는 `marketing/store-thumbnail` R04 검토본과 byte-exact한 별도 런타임 에셋 `ui/startup-splash`, revision `startup-splash-r01`의 승인본과 범위를 보존한다. 원본 마케팅 에셋은 계속 `review`이며 Steam 캡슐 게시나 일반 마케팅 승인을 받지 않았다.

![LLM CORPORA 시작 스플래시 R01](./llm-corpora-startup-splash-r01.jpg)

## 사용자 결정

> 맨처음 홈페이지 접속시 에셋 로딩 단계에서 해당 이미지가 스플래시 이미지 같은 개념으로 표시되도록 해줘

승인 범위는 다음으로 제한한다.

- 게임 번들을 받는 동안의 최초 HTML bootstrap
- `BootScene`의 bulk asset loading과 런타임 패키지 검증 배경
- `MainMenuScene`의 추가 preload가 끝날 때까지의 시각적 연속성
- 승인 스냅샷과 런타임 파일의 byte-exact 복사

시작 로딩 외 게임플레이 사용, 이미지 재저작·재색상·재생성, `marketing/store-thumbnail`의 상태 승격과 Steam 또는 다른 스토어 게시에는 적용하지 않는다.

## 고정 파일 계약

| 역할 | 경로 | 규격 | SHA-256 |
| --- | --- | --- | --- |
| source review | `../../../review/marketing/store-thumbnail-r04/llm-corpora-store-thumbnail-r04.jpg` | 1920×1080 JPEG, 247,366 bytes | `2F244F015456A0A5CBD4B02E89C786B71216C9719675E020DA3154252D1F6F02` |
| approved snapshot | `./llm-corpora-startup-splash-r01.jpg` | source와 byte-exact | `2F244F015456A0A5CBD4B02E89C786B71216C9719675E020DA3154252D1F6F02` |
| runtime | `C:\Workspace\LLM_Corpora\public\assets\runtime\ui\startup-splash\r01\llm-corpora-startup-splash-r01.jpg` | source와 byte-exact | `2F244F015456A0A5CBD4B02E89C786B71216C9719675E020DA3154252D1F6F02` |

- Texture key: `llm.presentation::startup-splash::startup-splash-r01`
- Public URL: `/assets/runtime/ui/startup-splash/r01/llm-corpora-startup-splash-r01.jpg`
- Logical viewport: `1280×720`
- Fit: HTML과 Phaser 논리 뷰포트 모두 중앙 `contain` 계산을 사용한다. 이미지와 논리 뷰포트가 모두 16:9라 실제 Canvas 결과는 정확히 맞고, 비 16:9 브라우저 영역에는 Phaser `FIT` 또는 HTML `contain`에 따른 레터박스가 생길 수 있다.
- HTML에서는 이미지 자체를 장식으로 취급하고, 별도의 loading progressbar가 접근 가능한 초기 상태명을 제공한다. HTML 셸은 같은 이미지가 포함된 첫 Canvas 프레임의 `POST_RENDER` 뒤에 제거하며, 이후 Canvas의 수치 진행률과 검증 문구는 시각 정보다.

기계 판독 가능한 승인 원문과 검증 경계는 [startup-splash-r01.scoped-runtime-approval.yaml](./startup-splash-r01.scoped-runtime-approval.yaml)에 기록한다.
