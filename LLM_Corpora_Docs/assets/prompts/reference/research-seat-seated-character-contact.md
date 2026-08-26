# 연구 좌석 3D 마네킹 착석 접촉 검수 브리프

## 상태

`gate 4C review`. 승인된 3D 책상·의자의 형태, 방향, 중심과 공통 강체 변환은 변경하지 않는다. 이번 단계는 단순 관절 마네킹의 `seated-contact` 원본 포즈만 검증하며 정식 캐릭터, `sit-idle`, `work`, 생산 재질과 런타임 에셋을 승인하지 않는다.

## 고정 참조

- 캐릭터 형태 C: `../../references/characters/character_form_anchor_c_r01.png`
- 승인 3D 0° 책상·의자: `../../work/drafts/3d/research-seat-pilot/research-seat-pilot_chair-desk_0deg-greybox_r02t01.blend`
- 승인 3D 90° 책상·의자: `../../work/drafts/3d/research-seat-pilot/research-seat-pilot_chair-desk_90deg-greybox_r02.blend`
- 강체 검증: `../../work/drafts/3d/research-seat-pilot/research-seat-pilot_chair_0deg-90deg_rigid-validation_r02.json`
- 공식 의자 중심/facing: 0° `[0.960,0.510]` / `[0,+1]`, 90° `[0.510,1.040]` / `[+1,0]`

## 3D 검증 규칙

- ImageGen 합성을 사용하지 않는다. 얼굴, 의상과 정식 캐릭터 재질을 만들지 않는다.
- `anchor/character c-r01`의 2.5~3등신과 서기 80px 기준을 머리, 몸통, 골반, 상·하완, 손, 허벅지, 종아리와 발이 구분되는 단순 관절 마네킹으로 환산한다.
- 0°에서 중립 `seated-contact` 포즈 하나를 만들고, 90°는 책상·의자·마네킹 전체 조합에 `x′=y, y′=2−x` 강체 변환을 적용한다.
- 방향별 마네킹 재모델링, 관절 재포즈와 화면 좌표 보정을 금지한다.
- 골반–좌판, 양발–바닥, 등–등받이, 무릎–상판 하부·서랍, 팔꿈치–팔걸이, 캐릭터–책상 구조 충돌을 실제 3D 기하로 검사한다.
- 손은 중립 위치에 두고 책상 작업점까지의 도달 가능 범위를 수치로 기록한다. 키보드 접촉은 만들지 않는다.
- 동일 마네킹 메시 해시, 관절 로컬 행렬, 책상 기준 상대 변환과 0°/90° 카메라 행렬 불변을 증명한다.
- 서기 기준 마네킹을 같은 카메라에 투영해 80px 기준과 착석 포즈의 투영 높이를 함께 기록한다.

## 리비전 이력

- 0° `sit-idle` r01, 0° `work` r01: 화면 오른쪽을 향해 승인 facing과 반대이므로 rejected.
- 90° `work` r01: 전면 뷰로 바뀌어 rejected.
- 0°/90° r02: 방향과 캐릭터 정체성은 review 후보로 통과.
- 0° 하체 접촉 수정 r03: 발을 좌판 아래로 모았으나 승인 의자 검토 크기에서 엉덩이–좌판과 발–바닥을 동시에 맞추지 못해 scale-conflict rejected.

## 스케일 진단

- 승인 서기 원본 실루엣 높이: `658px`
- 서기 런타임 높이: `80px` (`4×` 검수에서는 `320px`)
- source-to-runtime `4×` 배율: `320 / 658 = 0.486322`
- 착석 후보 원본 높이: `731px`
- 동일 배율 착석 가독성 높이: 약 `89px` 런타임
- 현재 의자 검토 높이: `67.5px` 런타임
- 엉덩이–좌판을 맞추면 발이 바닥에서 약 `12.6px` 뜬다.
- 같은 의자 형태를 균일 축소한 접촉 전용 후보: 0° `43px`, 90° `42.5px`; 비교용 공통값 `43px`.
- 그러나 `43px` 균일 축소는 캐릭터 머리·등에 비해 등받이와 헤드레스트가 너무 작아져 인체공학 형태 적합성을 통과하지 못한다. 따라서 추천 또는 승인값이 아니다.

진단 시트: `../../work/review/reference/research-seat-seated-contact-scale-diagnostic_r01.png`

## 승인 경계

- 이번 검토는 단순 마네킹 `seated-contact` 앵커만 대상으로 한다.
- `sit-idle`, 타이핑 `work`, 손–키보드 접촉, 정식 캐릭터 디자인·재질, 최종 원점과 런타임 알파는 후속 승인 대상이다.
- 마네킹 결과를 정식 캐릭터 런타임 에셋으로 등록하지 않는다.

## 과거 2D 좌판 높이 구조 수정 이력 — superseded

사용자가 전체 의자 크기와 등받이·헤드레스트를 유지하고 좌판 조립체와 중앙 기둥 높이를 낮추는 방향을 선택했다.

- `lower-seat r01`: 실제 하강량이 전체 실루엣의 약 4%에 그쳐 19% 목표를 충족하지 못했으므로 rejected.
- `lower-seat r02`: 좌판·팔걸이·등받이·헤드레스트를 하나의 강체 조립체로 추가 하강하고 중앙 기둥을 단축했다. 5발 베이스와 최하단 캐스터 접점은 승인본 위치를 유지했다.
- 동일한 서기 source-to-runtime 배율의 착석 후보를 엉덩이–좌판에 정렬했을 때 발–바닥 오차는 0° `-1.3px`, 90° `-1.2px` 런타임이다. 음수는 약한 바닥 침투이며 다음 정밀 캔버스 단계에서 1px 단위 접점 보정 대상으로 남긴다.
- 이후 사용자 검수에서 승인 책상과 기존 의자가 서로 다른 제품군처럼 보이는 스타일 불일치가 확인됐다. 따라서 lower-seat r02는 접촉 오차 개선 여부와 무관하게 `stopped/draft` 이력으로 남기며 착석·work 작업의 입력으로 사용하지 않는다.
- ImageGen 편집이므로 0°/90°가 결정론적 동일 3D 구조라는 증명도 아니다. 기존 승인 의자 r01은 역사적 기준으로 보존하고, 별도 `reference/research-seat-chair-style-reanchor` 검토 후보가 승인되기 전에는 교체하지 않는다.

검토 자료:

- 의자 단독 전후 비교: `../../work/review/reference/research-seat-chair-lower-seat-form-comparison_r02.png`
- 책상·캐릭터 접촉 비교: `../../work/review/reference/research-seat-chair-lower-seat-contact_r02.png`
