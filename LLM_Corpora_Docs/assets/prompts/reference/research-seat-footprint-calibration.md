# 연구 좌석 세트 점유·비율 캘리브레이션 r01

## 문서 상태

`승인 기록 · 결정적 코드 기반 기술 시트`

이 작업은 ImageGen 가구 생성 프롬프트가 아니다. 최종 가구 형태를 생성하기 전, 연구용 책상·의자 세트의 논리 점유 가설을 비교하는 결정적 기술 시트다. 따라서 책상·의자·모니터·키보드는 모두 중립적인 와이어/블록 부피로만 나타낸다.

## 불변 입력

- 타일: 직교 2:1 아이소메트릭, `64×32px`.
- 가구 회전: `0°`, `90°`.
- 승인 C 캐릭터: 런타임 서기 높이 `80px`. 이 시트에서는 승인 C 형태 원본을 기준 크기 썸네일로만 사용한다.
- 현재 앉은 자세 검토본: `reference/character-seated-pose@r01`의 sit-idle 소스를 사용하되, 서기 기준과 같은 `80 / 554` source-to-runtime 축소율을 유지한다. 앉은 결과를 머리~발 80px로 다시 정규화하지 않는다.
- 그림자, 바닥 장식, UI, 최종 알파 런타임 에셋, 가구 미학은 범위 밖이다.

## 비교 및 승인 상태

| 후보 | 논리 점유 | 0° 논리 중심 후보 | 90° 논리 중심 후보 | 상태 |
| --- | --- | --- | --- | --- |
| A | `1×1` compact | `[0.5, 0.5]` | `[0.5, 0.5]` | 기각 — 연구 좌석 세트에 사용하지 않음 |
| B | `2×1` extended | `[1.0, 0.5]` | `[0.5, 1.0]` | 선택 — 논리 점유 승인 |

두 후보는 비교 당시 모두 미승인 가설이었다. 사용자의 B 선택 후 논리 점유만 승인했으며, 표의 논리 중심은 타일 좌표 안의 임시 캘리브레이션 값으로 계속 미승인이다. 이는 최종 PNG의 Phaser origin이 아니며 실제 가구 origin과 ground contact는 가구 형태 승인 후 별도 메타데이터에서 확정한다.

## 검토 시트 구성

1. A/B 각각의 `0°`·`90°` 단일 확대: 정확한 타일, 중립 책상·의자·모니터·키보드 부피, 좌석/엉덩이·발·손 도달·모니터 시선 가이드, 시각 실루엣 침범을 표시한다.
2. 각각의 `7×7` 밀도: 통로, 앉은 캐릭터 간 간섭, 80px 규모에서 손/발/모니터 가이드의 분리를 확인한다.
3. 동일한 논리 중심이 회전축 교환 뒤에도 유지되는지 확인한다.

## 산출물

- 결정적 렌더러: `../../work/drafts/reference/research-seat-footprint-calibration_r01.py`
- 보존 원본: `../../work/drafts/reference/research-seat-footprint-calibration_r01.png`
- 사용자 검토 시트: `../../work/review/reference/research-seat-footprint-calibration_r01.png`
- 기존 승인 이력: `../../work/approved/reference/research-seat-footprint-calibration_r01.png`
- 상태 정정 승인본: `../../work/approved/reference/research-seat-footprint-calibration_r02.png`
- 상태 정정 렌더러: `../../work/drafts/reference/research-seat-footprint-calibration_r02.py`
- 승인 메타데이터: `../../work/approved/reference/research-seat-footprint-calibration_r02.metadata.yaml`

## 승인 결정

- 연구 좌석 세트는 책상과 의자가 결합된 가구 하나이며, 연구원 고용 한도 1명과 할당 좌석 1개를 제공한다.
- 사용자는 2026-08-13에 B를 선택했다. 연구 좌석 세트의 논리 점유는 `0° [2, 1]`, `90° [1, 2]`로 확정한다.
- A의 `1×1`은 이번 가구에 대해 기각된 점유 가설이다. 기존 placeholder나 과거 scale anchor의 1×1 표기는 이 결정을 대체하지 않는다.
- 이 승인 범위는 점유 규격뿐이다. 최종 가구 형태, 재질, 가구 origin/ground contact, seated pose와 런타임 에셋은 계속 미승인이다.
