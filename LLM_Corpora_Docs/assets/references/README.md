# 에셋 참조 이미지

이 폴더에는 ImageGen 요청마다 재사용할 승인된 앵커 이미지만 둔다.

## 현재 파일

- `main_visual_concept.png`: 전체 분위기와 메인 미술 방향. 정확한 축척이나 투영 기준으로 사용하지 않는다.
- `scale/projection_anchor_r03.png`: 활성 승인본. 64px × 32px 논리 타일의 정확한 2:1 직교 아이소메트릭 투영, 연결 격자와 타일 기준점. 재질 완성본이나 런타임 타일은 아니다.
- `scale/scale_anchor_r01.png`: 활성 승인본. 80px 기준 캐릭터와 1×1·2×1 점유 가구의 7×7·12×10 밀도 기준. 가구 형태·재질 완성본은 아니다.
- `characters/character_form_anchor_c_r01.png`: 활성 승인본. C 형태의 2.5~3등신 연구원 서기·앉기 실루엣 앵커. 4방향 정체성 시트와 타이핑 자세는 후속 리비전에서 추가한다.

## 제작할 앵커

- `characters/character_form_anchor_<candidate>_<revision>.png`: 2.5~3등신 비율과 기본 서기·앉기 형태
- `characters/character_direction_anchor_<revision>.png`: 승인된 형태의 front/right/back/left 정체성·방향 시트
- `furniture/furniture_anchor.png`: 둥근 미니어처 가구의 비율과 형태
- `materials/material_anchor.png`: 차가운 재질과 색상 비교
- `scale/scale_anchor.png`: 타일, 인물, 가구와 시설의 상대 크기
- `scale/projection_anchor_<revision>.png`: 확정된 투영과 연결 좌표

## 관리 규칙

- 사용자 승인을 받은 이미지만 앵커로 등록한다.
- 파일을 교체하지 않고 리비전 파일을 추가한 뒤 카탈로그에서 활성 리비전을 지정한다.
- 앵커가 바뀌면 이를 참조한 승인 에셋의 재검수 필요 여부를 기록한다.
- 앵커 시트는 예쁜 홍보 이미지보다 비교와 재현 가능성을 우선한다.
