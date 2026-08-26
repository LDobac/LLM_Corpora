# 연구 좌석 세트 가구 형태 앵커 후보 r01

## 문서 상태

`review · 형태 선택 전`

## 공통 입력 참조

- Image 1 — `../../references/main_visual_concept.png`: 차가운 컴퓨터 중심 사무실과 둥근 고급 미니어처라는 전체 시각 방향.
- Image 2 — `../../references/characters/character_form_anchor_c_r01.png`: 승인 C 캐릭터의 체형·상대 스케일 참고. 이 이미지를 새 캐릭터로 해석하지 않는다.
- Image 3 — `../../references/scale/projection_anchor_r03.png`: 정확한 2:1 직교 아이소메트릭 투영 참고.
- Image 4 — `../../work/approved/reference/research-seat-footprint-calibration_r02.png`: 승인된 연구 좌석 세트 점유(0° `[2, 1]`, 90° `[1, 2]`)와 가구-캐릭터 상대 규모 참고.

## 공통 생성 규칙

각 후보는 같은 단일 연구 좌석 세트의 비어 있는 가구 형태만 보여 준다. 0°와 90°를 같은 시트에 나란히 생성하되, 텍스트·라벨·숫자·로고는 생성하지 않는다. 완전히 균일한 `#00ff00` 크로마키 배경만 사용하고, 바닥·환경·그림자·반사·UI는 넣지 않는다.

- 연구 좌석 세트는 책상과 의자를 따로 구매하지 않는 하나의 가구다.
- 논리 점유는 0° `[2, 1]`, 90° `[1, 2]`이며, ImageGen의 픽셀 크기·바닥 정렬은 신뢰하지 않고 후처리 검수로 정한다.
- 가구는 64×32px 2:1 직교 아이소메트릭, 0°/90° 회전으로 읽혀야 한다.
- 무광 그래파이트, 청회색, 중립 회색만 사용한다. 이는 임시 비교 색군이며 재질 앵커 승인이나 최종 팔레트 결정이 아니다.
- 차가운 확산광은 화면 좌상단→우하단. 가구 이미지에는 그림자를 굽지 않는다.
- 두꺼운 상판·지지대·등받이·받침, 둥근 모서리, 정밀한 조립선·패널 분할·케이블 정리가 작은 크기에서도 읽혀야 한다.
- 모니터와 키보드는 역할이 보일 만큼 약간 크게 하되, 별도 기능이나 독립 에셋을 뜻하지 않는다.
- 피할 것: 얇은 실제 사무 가구 축소, 유아용 블록 완구, 과도한 광택, 사이버펑크 네온, 우주선 조종석, 병원·실험실 장비, 캐릭터, 바닥, 텍스트.

## 후보 A — Bridge Desk

두꺼운 직선 상판과 양쪽의 둥근 아치형 지지대가 만드는 안정적인 다리형 책상. 중앙 모니터, 단순한 수직 케이블 스파인, 넓고 둥근 등받이의 독립 의자. 가장 전통적인 사무용 책상에 가깝지만 캐릭터 비율의 짧고 두꺼운 고급 미니어처로 만든다.

## 후보 B — Soft Console

완만하게 감싸는 얕은 곡선 또는 절제된 ㄱ자 상판. 한쪽의 굵은 기술 패널/본체 볼륨, 정리된 모니터 암, 책상 곡률과 어울리는 넓고 낮은 등받이의 의자. 미래적이지만 폐쇄적 조종석이 아닌 개방형 연구 업무 좌석으로 만든다.

### B r02 — Angular L-desk revision

사용자는 B의 방향을 유지하되 내부 곡선을 사용하지 않는 열린 `90°` ㄱ자형 상판을 요청했다. 두 직선 상판은 분명한 각진 안쪽 모서리에서 만나야 하며, U자형·곡선형·조종석형 실루엣은 사용하지 않는다. 외곽 안전 라운드는 소량만 유지한다.

이 비교 리비전에서는 우주선·금속 패널 인상을 제거하고, 쿨 그레이 무광 성형 플라스틱과 저채도 슬레이트 블루 플라스틱 트림을 사용한다. 목재 합판도 사용자 제안 범위에 있었으나, 기존의 차가운 컴퓨터 사무실·그래파이트/청회색 플라스틱 규칙에 맞춰 플라스틱을 선택했다. 이 선택은 `anchor/material` 승인이나 최종 재질 결정이 아니다.

## 후보 C — Modular Rail

두꺼운 수평 레일과 모듈형 지지 블록으로 구성한 정밀한 책상. 모니터·키보드·케이블 덕트가 레일을 따라 정돈되어 연결된다. 의자는 같은 패널 분할과 라운드 반경을 공유하는 도킹형 실루엣. 큐브 장난감처럼 보이지 않도록 완만한 곡면과 고급 조립선을 유지한다.

## 후처리와 검수

- 생성 원본을 보존한 뒤, 크로마키 제거본과 결정적 A/B/C 라벨 검토 시트를 별도 제작한다.
- 승인 C seated review 알파본을 동일 source-to-runtime 축소율로만 합성한다. 이는 가구 선택용 provisional overlay이며 seated pose 승인이 아니다.
- 정확한 타일·점유·origin 후보·접점·여유는 별도 기술 검수 시트로 표시한다.
- 어떤 후보도 사용자 선택 전 승인하지 않으며, 최종 Phaser origin·가구 형태·재질·seated pose·런타임 에셋을 확정하지 않는다.

## r02 산출물

- 생성 원본: `../../work/drafts/reference/research-seat-soft-console_l-desk_r02_raw.png`
- 알파 검토본: `../../work/drafts/reference/research-seat-soft-console_l-desk_r02_alpha.png`
- B r02 형태 검토본: `../../work/review/reference/research-seat-soft-console_l-desk_r02_review.png`
- B r02 기술 검수본: `../../work/review/reference/research-seat-soft-console_l-desk_r02_technical.png`
- B r02 메타데이터: `../../work/drafts/reference/research-seat-soft-console_l-desk_r02.metadata.yaml`

## B r03 — canonical view, scale and contemporary colour correction

사용자 검토에서 r02의 좌우 뷰가 별도 생성되어 같은 가구로 읽히지 않았고, 기술 시트의 가구 배율과 그리드 정렬도 검토 불가 수준이라는 문제가 확인되었다. 이는 의도한 후보 차이가 아니므로 r02를 보존한 채 r03을 추가한다.

- ImageGen은 **0° 기준 뷰 하나만** 생성한다. 90° 검토 패널은 이 기준 원본을 결정적으로 좌우 반전한 기하 검토 프록시로 조립한다. 이것은 정체성/점유/배율 검토를 위한 조치이며, 최종 90° 런타임 아트의 승인 또는 대체가 아니다.
- 0° `[2, 1]`, 90° `[1, 2]` 타일 그리드는 64×32px의 동일 규격을 3배로 함께 확대한다. 가구와 80px 캐릭터도 같은 3배 계수로 확대하므로 시트상 비율은 1× 런타임 기준과 동일하다.
- 디자인 비교색은 무광 쿨 화이트 상판, 검은 모니터 암·키보드·태스크 체어, 검은 T자 다리와 흰 보조 수납 지지대로 한다. 이는 현대식 사무가구의 비교용 재질 읽기일 뿐 `anchor/material` 승인값이 아니다.
- 열린 직각 L자 상판과 작은 안전 라운드만 사용한다. 우주선 콘솔, 네온, 중장갑 금속 패널, 목재 무늬는 배제한다.

### r03 산출물

- 생성 원본: `../../work/drafts/reference/research-seat-angular-l-desk_r03_raw.png`
- 알파 검수본: `../../work/drafts/reference/research-seat-angular-l-desk_r03_alpha.png`
- 형태 검토본: `../../work/review/reference/research-seat-angular-l-desk_r03_review.png`
- 기술 검수본: `../../work/review/reference/research-seat-angular-l-desk_r03_technical.png`
- 결정적 시트 렌더러: `../../work/drafts/reference/research-seat-angular-l-desk_r03.py`
- 메타데이터: `../../work/drafts/reference/research-seat-angular-l-desk_r03.metadata.yaml`

## B r03 rejection and r04 deterministic structure gate

사용자 판정에 따라 r03은 가구 형태 승인이 아니다. r03은 상판을 지지하는 구조가 부족하고, L자 상판의 너비·폭이 승인된 점유 `[2,1]`/`[1,2]` 경계를 초과했으므로 `rejected` 이력으로 보존한다. r03 이미지와 메타데이터는 삭제하거나 수정하지 않는다.

r04에서는 ImageGen을 사용하지 않는다. 사용자 제공 구조 참고 이미지 `../../work/drafts/reference/research-seat-structure-reference_user-r01.png`를 참조해, 하나의 고정 부품 정의를 코드로 0°와 90°에 변환한다. 이 단계의 통과는 구조·회전·스케일 검증에 한정되며 가구 형태나 재질을 승인하지 않는다.

고정 부품 목록:

- 흰색 L형 상판 1개
- 검은 금속 T자 다리 3개
- 흰색 바닥 접지 독립 서랍 모듈 1개
- 모니터 1개와 검은 관절형 모니터 암 1개
- 검은 5발 캐스터 의자 1개

연결 규칙:

- 상판 하부는 T자 다리 3개와 바닥 접지 서랍 모듈 1개에 연결한다.
- 모니터 암은 상판과 모니터를 연결한다.
- 의자는 독립 이동형이지만 계획 좌표 `[1.24, 0.70]`에 배치하고 승인 C 캐릭터를 그 위치에만 합성한다.
- 부품 수 또는 연결 그래프가 달라지면 결정적 검증은 `rejected`로 실패한다.

### r04 산출물

- 구조 참고 스냅샷: `../../work/drafts/reference/research-seat-structure-reference_user-r01.png`
- 결정적 구조 블록아웃: `../../work/drafts/reference/research-seat-angular-l-desk_structure_r04.png`
- 렌더러·검증: `../../work/drafts/reference/research-seat-angular-l-desk_structure_r04.py`
- 메타데이터: `../../work/drafts/reference/research-seat-angular-l-desk_structure_r04.metadata.yaml`

다음 게이트 전에는 ImageGen을 호출하지 않는다. 사용자가 r04 구조를 확인한 후에만 한 번의 생성에서 한 방향·한 후보만 요청해 재질과 미니어처 스타일을 적용한다.

## B r05 — single-view structural-form prototype

r05는 r03/r04 이미지를 구조 참고로 사용하지 않는다. 사용자 제공 `research-seat-structure-reference_user-r01.png`만 T자 지지대의 현실적 구성 참고로 사용하고, 한 번의 ImageGen 호출로 책상 하나·고정된 3/4 제품 시점 하나만 생성한다.

이 산출물에는 회전 비교, 캐릭터, 의자, 타일, 치수·텍스트·검토 보드, 모니터·키보드·케이블을 넣지 않는다. 상판 1개, 분리된 검은 T자 지지대 3개, 독립 바닥 접지 흰 서랍장 1개만 구조 판정 대상으로 한다. 구조 통과는 draft 상태에만 기록하고, 사용자 확인 전에는 가구 형태·재질·런타임 에셋을 승인하지 않는다.

### r05 산출물

- 단일 구조 후보: `../../work/drafts/reference/research-seat-angular-l-desk_structural-form_r05.png`
- 메타데이터와 여섯 항목 검사: `../../work/drafts/reference/research-seat-angular-l-desk_structural-form_r05.metadata.yaml`

## B r06 — direct short-return edit attempt

r06은 r05를 직접 편집 대상으로 사용했다. 메인 상판·지지대 3개·카메라·재질을 보존하면서, 사이드 리턴을 짧게 하고 완만한 전면 곡선을 적용하며 그 외곽 지지대와 독립 서랍장을 이동하는 수정 요청이었다.

검수 결과, 서랍장 배치·부품 분리·L자 구조·스타일 보존은 통과했지만 사이드 리턴이 메인 상판보다 분명히 짧은 60–70% 비율로 보이지 않았다. 따라서 r06은 `draft-failed-acceptance`로 유지하며 승인하지 않는다. 이 실패를 보기 좋다는 이유로 보정하거나 자동 재생성하지 않는다.

### r06 산출물

- 직접 편집 후보: `../../work/drafts/reference/research-seat-angular-l-desk_structural-form_r06.png`
- 형상 참고 스냅샷: `../../work/drafts/reference/research-seat-side-return-shape-reference_user-r01.png`
- 메타데이터 및 여섯 조건 검수: `../../work/drafts/reference/research-seat-angular-l-desk_structural-form_r06.metadata.yaml`

## B r07 — second direct short-return edit attempt

r07은 r06을 직접 수정해, 메인 상판은 고정하고 사이드 리턴의 외곽 끝·외곽 T자 지지대·독립 서랍장만 안쪽으로 옮기는 작업이었다. 지지대와 서랍장의 동반 이동, 세 지지대 유지, 독립 서랍장, 카메라와 재질 보존은 통과했다.

그러나 사이드 리턴은 시각상 약 75–80%로 남아, 메인 상판의 60–70%라는 핵심 조건을 여전히 넘는다. r07은 따라서 `draft-failed-acceptance`로 보존하며, 자동 재생성이나 승인 승격을 하지 않는다.

### r07 산출물

- 직접 편집 후보: `../../work/drafts/reference/research-seat-angular-l-desk_structural-form_r07.png`
- 메타데이터 및 여섯 조건 검수: `../../work/drafts/reference/research-seat-angular-l-desk_structural-form_r07.metadata.yaml`

## B r09 — approved structural anchor

사용자는 r09 구조를 승인했다. 이 승인으로 고정되는 것은 다음 구조 원형뿐이다.

- 흰색 L자 상판 1개: 긴 메인 상판, 메인 상판의 60–70% 길이 범위의 짧은 사이드 리턴, 하나의 완만한 사용자 측 전면 곡선, 명확한 직각 L 결합부, 일관된 두께
- 검은 T자 지지대 정확히 3개: 메인 상판 외곽 끝, L 결합부, 짧은 리턴 외곽 끝. 각 지지대는 독립 기둥·상부 장착부·바닥 접지 발을 가진다.
- 흰 독립 서랍장 1개: 짧은 리턴 아래에서 리턴 외곽 T자 지지대의 **책상 안쪽**에 인접하지만 융합되지 않는다. 상판과 공극이 있으며 상판을 지지하지 않는 바닥 가구다.

이 구조 승인은 재질, 0° 타일 스케일, 90° 회전, 원점·바닥 접점·그림자, 의자·착석 캐릭터, 투명 런타임 에셋을 승인하지 않는다. 다음 단계는 구조를 변경하지 않는 결정론적 0° 타일·스케일·간격 검수다.

### 승인 파일

- 구조 앵커: `../../work/approved/reference/research-seat-angular-l-desk_structural-anchor_r01.png`
- 구조 앵커 메타데이터: `../../work/approved/reference/research-seat-angular-l-desk_structural-anchor_r01.metadata.yaml`

## r09 이후 점유·스케일 규칙 정정

이전 `research-seat-angular-l-desk_0deg_scale_r01`~`r03`은 불투명 제품 투시 렌더 전체를 바닥 다이아몬드 안에 축소한 방식이다. 이 방식은 평면 점유와 높이 실루엣을 혼동하므로 생산 스케일 기준으로 사용할 수 없다. 기존 파일은 실패 이력으로만 보존한다.

현재 결정된 검수 기준은 다음과 같다.

- 0° 평면 점유는 `[2, 1]`, 90° 평면 점유는 `[1, 2]`이다.
- 상판 평면, 세 T자 지지대의 바닥 접점, 독립 서랍장의 바닥 접점은 해당 논리 범위 내부여야 한다.
- 0° 상판 평면은 긴 축의 85–95%, 짧은 축의 70–90%를 사용하고 두 타일 모두와 의미 있게 교차해야 한다.
- 높이로 인한 화면 위쪽 실루엣은 허용하며, 이것을 막기 위해 전체 가구를 축소하지 않는다.
- 제품 투시 렌더는 생산용 아이소메트릭 에셋으로 단순 축소·재사용하지 않는다.

### 결정론적 0° 평면 블록아웃 r01

- 1× 런타임 검수: `../../work/review/reference/research-seat-angular-l-desk_0deg_planar-blockout_r01_1x.png`
- 3× 확대 검수: `../../work/review/reference/research-seat-angular-l-desk_0deg_planar-blockout_r01_3x.png`
- 좌표·측정 메타데이터: `../../work/drafts/reference/research-seat-angular-l-desk_0deg_planar-blockout_r01.metadata.yaml`

사용자가 이 블록아웃의 0° 평면 배치를 승인했다. 이 승인은 `[2,1]` 내부의 상판 평면·세 T자 지지대 접점·독립 서랍 접점 배치에만 적용한다. 재질 렌더·최종 스케일·원점·90°·의자·캐릭터·런타임 알파는 계속 미승인이며, 다음 제작 단계 전에는 별도 승인을 받는다.

### 결정론적 0° 정투영 구조 검증 r02

`research-seat-angular-l-desk_0deg_material-detail_r01`의 제품 투시 구도는 `draft/rejected`로 보존한다. 이를 보정하거나 재사용하지 않는다.

다음 검증본은 ImageGen이나 제품 사진 투시를 사용하지 않고, 승인된 평면 좌표를 64×32px 2:1 정투영 변환으로 직접 렌더한다. 그리드는 `[2,1]` 두 타일을 보여 주며, 상판 평면·세 T자 지지대 바닥 접점·독립 서랍장 바닥 접점은 승인된 위치에 고정한다. 위쪽 세로 실루엣은 바닥 점유 위반이 아니다.

- 검토 이미지: `../../work/review/reference/research-seat-angular-l-desk_0deg_orthographic-structure_r02.png`
- 메타데이터: `../../work/drafts/reference/research-seat-angular-l-desk_0deg_orthographic-structure_r02.metadata.yaml`

이 검증본은 `review`이다. 사용자 승인 전에는 재질 고도화, 90° 회전, 의자, 캐릭터 및 런타임 알파 작업으로 진행하지 않는다.

### r02 시각 실패 철회 및 r03 구조 가시성 수정

r02는 코드상 세 지지대 좌표가 있어도 중앙 안쪽 L 지지대가 서랍장에 가려 최종 픽셀 이미지에서 독립 부품으로 식별되지 않았다. 또한 상판의 화면상 전개가 구조 앵커의 `왼쪽 메인 암 → 중앙 L 접합부 → 오른쪽 리턴` 관계와 달랐다. 따라서 r02의 `component_check/result: pass`는 철회하고 `rejected` 이력으로 보존한다.

r03은 지지대 가시성을 확보하는 과정에서 카메라 basis, 상판 폴리곤, S2/S3/D 좌표와 서랍 평면 크기를 바꿨다. 이는 승인 구조와 평면 배치를 보존한 수정이 아니라 구조 재설계이므로, 기존 `visual_inspection/result: pass`를 철회하고 `rejected`로 보존한다. r02와 r03은 생산 기준이나 후속 렌더 입력으로 사용하지 않는다.

- 검토 이미지: `../../work/review/reference/research-seat-angular-l-desk_0deg_orthographic-structure_r03.png`
- 메타데이터: `../../work/drafts/reference/research-seat-angular-l-desk_0deg_orthographic-structure_r03.metadata.yaml`

### 구조 앵커·평면 좌표·투영 방향 충돌 진단 r01/r02

새 3D 렌더 없이 다음 세 기준을 2D로 비교했다.

- 구조 앵커의 화면상 역할: 왼쪽 메인 암, 중앙 안쪽 L 코너, 오른쪽 리턴, 전면 사용자 열린 공간
- 승인 평면 블록아웃의 고정 폴리곤과 S1/S2/S3/D 좌표
- projection r03의 고정 basis: column `[32,16]`, row `[-32,16]`

진단 결과, bounds와 접점 좌표는 유지되지만 구조 앵커의 메인/리턴/앞/뒤 역할을 평면축에 대응시키는 승인 규칙이 없다. 고정 좌표를 고정 basis에 투영한 윤곽은 구조 앵커와 방향이 일치하지 않는다. 따라서 해결 전에는 새 0° 입체 렌더를 만들지 않는다.

- r01 진단 시트: `../../work/review/reference/research-seat-angular-l-desk_direction-conflict-diagnostic_r01.png`
- r01 메타데이터: `../../work/drafts/reference/research-seat-angular-l-desk_direction-conflict-diagnostic_r01.metadata.yaml`

r01의 패널 B와 C는 승인 구조 앵커에 비해 상하가 반전되어 사용자 판정으로 기각되었다. r02는 승인된 평면 폴리곤과 S1/S2/S3/D 좌표를 전혀 변경하지 않고, 패널 B 표시를 `screen-y = 1 - grid-y`로 뒤집고 패널 C의 0° 자산 축을 column `[32,-16]`, row `[-32,-16]`으로 표시한다. 사용자가 이 연구 좌석 전용 0° 축 매핑을 승인했다. 이는 전역 승인 투영 앵커를 교체하거나 새 3D 렌더를 승인한 것이 아니다.

- r02 교정 진단 시트: `../../work/review/reference/research-seat-angular-l-desk_direction-conflict-diagnostic_r02.png`
- r02 메타데이터: `../../work/drafts/reference/research-seat-angular-l-desk_direction-conflict-diagnostic_r02.metadata.yaml`
- 승인 매핑: `../../work/approved/reference/research-seat-angular-l-desk_direction-axis-mapping_r01.png`
- 승인 메타데이터: `../../work/approved/reference/research-seat-angular-l-desk_direction-axis-mapping_r01.metadata.yaml`

### 결정론적 0° 정투영 구조 검증 r04

r04는 승인된 여섯 점 상판 폴리곤과 S1/S2/S3/D 접점 좌표를 변경하지 않고 승인된 연구 좌석 전용 축 매핑으로 입체화했으나 사용자 검수에서 기각되었다. 지지대 기둥의 가시성만 확인하고 바닥 T 받침의 긴 축이 대응 상판 모서리와 평행하게 읽히는지를 검수하지 않았으며, S2는 중앙 사용자 공간 쪽으로 들어와 보이고 서랍장은 S3 안쪽에 즉시 인접한 부품으로 읽히지 않았다. 따라서 자체 통과 판정을 철회하고 r04를 후속 렌더 입력으로 사용하지 않는다.

- 검토 이미지: `../../work/review/reference/research-seat-angular-l-desk_0deg_orthographic-structure_r04.png`
- 메타데이터: `../../work/drafts/reference/research-seat-angular-l-desk_0deg_orthographic-structure_r04.metadata.yaml`
- 상태: `rejected` — 받침 방향 및 S2/서랍 구조 배치 실패
- 경계: 여섯 점 평면 폴리곤을 정확히 유지한 중립 블록아웃이므로, 완만한 리턴 마감·최종 서랍 부피·재질·원점은 승인하지 않는다.

### S2·서랍·T 받침 평면 수정 제안 r01

새 3D 렌더 없이 승인 상판·`[2,1]`·bounds·사용률·카메라 축을 유지한 평면 수정 제안만 작성한다. 현재 approved 평면 메타데이터는 아직 변경하지 않는다. 제안은 S2를 실제 L 접합부 `[1.25,0.45]`로 옮기고, S3 `[1.72,0.35]`는 유지하며, 서랍 접점을 `[1.57,0.35]`, footprint를 `[[1.47,0.225],[1.675,0.225],[1.675,0.475],[1.47,0.475]]`로 둔다. 세 받침의 제안 long-axis는 S1 `[1,0]`, S2 `[1,0]`, S3 `[0,1]`이며 대응 상판 edge와의 cross product는 모두 `0`이다.

- 검토 이미지: `../../work/review/reference/research-seat-angular-l-desk_planar-structure-correction_r01.png`
- 메타데이터: `../../work/drafts/reference/research-seat-angular-l-desk_planar-structure-correction_r01.metadata.yaml`
- 상태: `review` — 사용자 좌표 승인 대기

사용자 주석 이미지에서 S1·S2·S3 모두 위치가 잘못되었다는 추가 판정이 있었다. 빨간 박스 중심을 그리드로 환산한 r02 제안은 S1 `[0.17,0.67]` 좌측 외곽, S2 `[1.64,0.83]` 우측 상단 외곽, S3 `[1.64,0.19]` 우측 하단 외곽이다. 서랍은 이번 지시 대상이 아니므로 직전 review 제안의 D `[1.57,0.35]`, footprint `[[1.47,0.225],[1.675,0.225],[1.675,0.475],[1.47,0.475]]`를 유지한다. 이는 기존 `S2 inside-L` 역할을 대체하는 구조 변경 제안이며 사용자 승인 전에는 approved 구조·평면 문서에 반영하지 않는다.

- 사용자 주석 원본: `../../work/drafts/reference/research-seat-support-position-annotation_user-r01.png`
- r02 검토 이미지: `../../work/review/reference/research-seat-angular-l-desk_support-position-correction_r02.png`
- r02 메타데이터: `../../work/drafts/reference/research-seat-angular-l-desk_support-position-correction_r02.metadata.yaml`
- 상태: `review` — S1/S2/S3 새 역할과 좌표 승인 대기

사용자가 r02 위에 서랍의 올바른 위치를 빨간 박스로 추가 표시했다. r03은 S1/S2/S3 좌표와 상판을 유지하고 서랍만 교정한다. 제안 footprint는 `[[1.50,0.24],[1.71,0.24],[1.71,0.48],[1.50,0.48]]`, 대표 접점은 `[1.605,0.36]`이다. S3 받침과의 최소 간격은 `0.018`이며 융합되지 않는다. 서랍의 가로 시작면과 S3 받침의 가로 시작면은 모두 `x=1.50`으로 맞춘다.

- 서랍 주석 원본: `../../work/drafts/reference/research-seat-drawer-position-annotation_user-r01.png`
- r03 검토 이미지: `../../work/review/reference/research-seat-angular-l-desk_drawer-position-correction_r03.png`
- r03 메타데이터: `../../work/drafts/reference/research-seat-angular-l-desk_drawer-position-correction_r03.metadata.yaml`
- 상태: `review` — S1/S2/S3 및 서랍 좌표 묶음 승인 대기

사용자가 r03의 S1/S2/S3와 서랍 위치 묶음을 승인했다. 활성 0° 평면 배치 기준은 r02로 승격하며, 기존 r01 파일은 이력으로 보존한다. 이 승인으로 과거 `S2 inside-L` 역할은 폐기되고 다음 값이 활성 기준이 된다.

- S1 `[0.17,0.67]`: `left-outer-edge`, 받침 long-axis `[0,1]`
- S2 `[1.64,0.83]`: `upper-right-outer-edge`, 받침 long-axis `[1,0]`
- S3 `[1.64,0.19]`: `lower-right-outer-edge`, 받침 long-axis `[1,0]`
- 서랍 접점 `[1.605,0.36]`, footprint `[[1.50,0.24],[1.71,0.24],[1.71,0.48],[1.50,0.48]]`
- 서랍과 S3 받침 최소 간격 `0.018`, 가로 시작면 `x=1.50`

상판 폴리곤, `[2,1]`, bounds, 사용률과 승인된 0° 축 매핑은 변경하지 않는다. 승인 범위는 평면 지지대 역할·접점·받침 축과 서랍 배치까지이며, 3D 구조 렌더·재질·최종 원점·90°·의자·캐릭터는 계속 미승인이다.

- 승인 이미지: `../../work/approved/reference/research-seat-angular-l-desk_0deg_planar-blockout_r02.png`
- 승인 메타데이터: `../../work/approved/reference/research-seat-angular-l-desk_0deg_planar-blockout_r02.metadata.yaml`
- 상태: `approved` — 다음 단계는 r02에서 결정론적으로 파생한 새 0° 구조 검증 렌더

### 결정론적 0° 정투영 구조 검증 r05

r05는 활성 승인 평면 r02와 승인된 연구 좌석 전용 0° 축 매핑만 사용해 만든 중립 구조 검증본이다. ImageGen과 rejected 구조 렌더 r02–r04의 기하를 입력으로 사용하지 않는다. S1/S2/S3 접점과 받침 축, 서랍 footprint·간격·정렬은 r02에서 직접 복사한다.

- 검토 이미지: `../../work/review/reference/research-seat-angular-l-desk_0deg_orthographic-structure_r05.png`
- 메타데이터: `../../work/drafts/reference/research-seat-angular-l-desk_0deg_orthographic-structure_r05.metadata.yaml`
- 자체 검수: 세 지지대 기둥과 T 받침 식별, 대응 모서리 평행, 서랍/S3 분리와 가로 시작면 정렬 모두 `pass-for-user-review`
- 상태: `review` — 사용자 r05 구조 검증본 승인 대기
- 미승인: 재질 고도화, 최종 런타임 스케일·원점, 90°, 의자, 캐릭터, 알파

사용자 주석에서 r05 서랍 전면 방향이 잘못되었다는 판정이 있었다. r05의 자체 통과를 철회하고 rejected로 보존한다. r06은 상판, S1/S2/S3, 서랍 footprint·접점·S3 간격과 카메라를 전혀 변경하지 않고, 서랍 전면만 `x-min=1.50` 면으로 90° 전환한다. 전면 법선은 grid `[-1,0]`, 화면 좌하향이며 서랍 분할선도 해당 면에만 표시한다.

- 서랍 방향 주석: `../../work/drafts/reference/research-seat-drawer-facing-annotation_user-r01.png`
- r06 검토 이미지: `../../work/review/reference/research-seat-angular-l-desk_0deg_orthographic-structure_r06.png`
- r06 메타데이터: `../../work/drafts/reference/research-seat-angular-l-desk_0deg_orthographic-structure_r06.metadata.yaml`
- 상태: `review` — 서랍 방향과 0° 구조 사용자 승인 대기

사용자가 r06의 서랍 방향과 0° 구조를 승인했다. 검토 r06은 `research-seat-angular-l-desk_0deg_orthographic-structure_r01` 승인본으로 고정한다. 승인 범위는 중립 0° 정투영 구조와 서랍 전면 방향까지이며, 재질·최종 런타임 스케일·원점·90°·의자·캐릭터·알파는 포함하지 않는다.

- 승인 이미지: `../../work/approved/reference/research-seat-angular-l-desk_0deg_orthographic-structure_r01.png`
- 승인 메타데이터: `../../work/approved/reference/research-seat-angular-l-desk_0deg_orthographic-structure_r01.metadata.yaml`
- 다음 게이트: 승인 구조를 직접 편집하는 단일 0° 재질·디테일 후보

### 단일 0° 재질·기능 디테일 편집 r02 — rejected

승인된 `research-seat-angular-l-desk_0deg_orthographic-structure_r01.png` 한 장만 직접 편집 대상으로 사용했다. 요청 변경은 쿨 화이트 무광 라미네이트/정밀 플라스틱 상판, 검은 분체도장 금속 지지대, 절제된 장착 플레이트와 서랍 분할선뿐이었다. 상판·세 지지대·서랍의 구조와 2:1 정투영, `1024×820` 캔버스, 프레이밍, 2×1 검수 그리드는 정확히 유지하도록 고정했다.

생성 결과는 흰색/검은색 현대식 사무 가구의 재질 방향, 지지대 3개, 독립 서랍과 좌하향 서랍 전면은 유지했지만 하드 편집 잠금을 통과하지 못했다. 출력 캔버스가 `1402×1122`로 바뀌었고 책상과 그리드가 확대·재프레이밍되었으며 배경과 그리드에도 새 글로우/그라데이션이 생겼다. 따라서 승인 구조와 스케일의 정확한 보존을 증명할 수 없고, 80px 가독성 검수보다 먼저 실패 처리한다. 한 번의 ImageGen 호출 후 자동 재생성하지 않는다.

- 입력: `../../work/approved/reference/research-seat-angular-l-desk_0deg_orthographic-structure_r01.png`
- 실패 원본: `../../work/drafts/reference/research-seat-angular-l-desk_0deg_material-detail_r02_raw.png`
- 메타데이터: `../../work/drafts/reference/research-seat-angular-l-desk_0deg_material-detail_r02.metadata.yaml`
- 상태: `draft/rejected` — 재질 방향 참고만 가능, 구조·스케일·생산 기준으로 사용 금지

### 결정론적 단일 0° 재질·기능 디테일 후보 r03

r02의 흰색/검은색 재질 방향만 해석하고 생성 픽셀은 사용하지 않았다. 승인된 0° 구조 렌더러의 좌표·카메라·캔버스·2×1 그리드와 페인터 순서를 그대로 사용해 재질만 코드로 다시 렌더했다. 변경 범위는 쿨 화이트 무광 라미네이트의 얕은 명도 변화, 검은 분체도장 금속의 절제된 모서리·기둥 하이라이트, 내부 장착 볼트와 서랍 분할선이다. 그림자와 새 장식은 추가하지 않았다.

결정론적 검수에서 캔버스 `1024×820`, 승인 가구 실루엣 마스크, 가구 외부의 배경·그리드 픽셀이 승인 구조 r01과 일치한다. 80px 높이 가독성 미리보기에서도 상판·세 T 지지대·독립 서랍을 구분할 수 있다. 이 미리보기는 최종 런타임 스케일이나 Phaser origin 승인이 아니다.

- 검토 이미지: `../../work/review/reference/research-seat-angular-l-desk_0deg_material-detail_r03.png`
- 80px 가독성 미리보기: `../../work/review/reference/research-seat-angular-l-desk_0deg_material-detail_r03_readability-preview.png`
- 결정론적 렌더 스크립트: `../../work/drafts/reference/research-seat-angular-l-desk_0deg_material-detail_r03.py`
- 메타데이터: `../../work/drafts/reference/research-seat-angular-l-desk_0deg_material-detail_r03.metadata.yaml`
- 상태: `review` — 사용자 재질·기능 디테일 승인 대기

사용자가 r03 재질·기능 디테일 후보를 승인했다. 해당 이미지는 `research-seat-angular-l-desk_0deg_material-detail_r01` 승인본으로 고정한다. 승인 범위는 0°의 쿨 화이트 무광 상판, 검은 분체도장 T 지지대, 흰색 독립 서랍과 절제된 기능 디테일까지다. 다음 게이트는 같은 평면 좌표를 수학적으로 회전한 90° 구조 블록아웃이며, 90° 시각 렌더는 블록아웃 승인 후에만 제작한다.

- 승인 이미지: `../../work/approved/reference/research-seat-angular-l-desk_0deg_material-detail_r01.png`
- 승인 메타데이터: `../../work/approved/reference/research-seat-angular-l-desk_0deg_material-detail_r01.metadata.yaml`

### 동일 원본 기반 90° 평면 회전 블록아웃 r01

90° 시각 렌더 전에 승인된 0° 상판·S1/S2/S3·서랍 좌표와 축을 하나의 수학 변환 `(x,y) → (1−y,x)`으로 `[2,1]`에서 `[1,2]`로 회전했다. 2D 좌우 반전이나 부품별 재배치는 사용하지 않는다. 역변환 `(x,y) → (y,1−x)`으로 상판, 지지대 좌표, 받침 축과 서랍 footprint가 0° 원본으로 정확히 복원된다.

- 90° 상판 bounds: `x=[0.12,0.84]`, `y=[0.10,1.90]`
- 지지대: S1 `[0.33,0.17]`, S2 `[0.17,1.64]`, S3 `[0.81,1.64]`
- 서랍 footprint: `[[0.76,1.50],[0.76,1.71],[0.52,1.71],[0.52,1.50]]`
- 서랍 전면 법선: `[0,-1]`
- 검토 시트: `../../work/review/reference/research-seat-angular-l-desk_90deg_rotation-blockout_r01.png`
- 메타데이터: `../../work/drafts/reference/research-seat-angular-l-desk_90deg_rotation-blockout_r01.metadata.yaml`
- 상태: `review` — 사용자 평면 회전 승인 전 90° 입체·재질 렌더 금지

사용자 검수에서 r01 비교 시트의 0° 패널이 상하 반전된 것으로 판정됐다. 원인은 좌표나 회전식이 아니라 진단 시트가 화면 Y에 `+(x+y)`를 사용한 것이다. r01은 rejected 이력으로 보존한다. r02는 0° 승인 축과 같은 column `[32,-16]`, row `[-32,-16]`를 두 패널 모두에 적용했다. 0°/90° 좌표, S1/S2/S3, 서랍, 받침 축과 회전식 `(x,y) → (1−y,x)`은 변경하지 않았다.

- 교정 검토 시트: `../../work/review/reference/research-seat-angular-l-desk_90deg_rotation-blockout_r02.png`
- 교정 메타데이터: `../../work/drafts/reference/research-seat-angular-l-desk_90deg_rotation-blockout_r02.metadata.yaml`
- r01 상태: `rejected-zero-degree-panel-vertically-inverted`
- r02 상태: `review` — 사용자 승인 전 90° 입체·재질 렌더 금지

사용자 검수에서 r02의 0°는 맞지만 90° 회전 방향이 반대라고 판정됐다. 문서는 점유 축 교환만 정했고 시계/반시계 방향은 정하지 않았으므로, 임의 선택했던 `(x,y) → (1−y,x)` 방향을 철회한다. r02는 rejected 이력으로 보존한다. r03은 0° 좌표와 승인 투영을 유지한 채 전체 부품에 반대 방향의 실제 90° 회전 `(x,y) → (y,2−x)`을 적용했다. 좌우 반전이나 개별 부품 이동은 사용하지 않았다.

- 교정 90° 상판 bounds: `x=[0.16,0.88]`, `y=[0.10,1.90]`
- 교정 지지대: S1 `[0.67,1.83]`, S2 `[0.83,0.36]`, S3 `[0.19,0.36]`
- 교정 서랍 footprint: `[[0.24,0.50],[0.24,0.29],[0.48,0.29],[0.48,0.50]]`
- 교정 검토 시트: `../../work/review/reference/research-seat-angular-l-desk_90deg_rotation-blockout_r03.png`
- 메타데이터: `../../work/drafts/reference/research-seat-angular-l-desk_90deg_rotation-blockout_r03.metadata.yaml`
- 상태: `review` — 사용자 승인 전 90° 입체·재질 렌더 금지

사용자가 r03의 반대 방향 실제 90° 회전을 승인했다. r03은 `research-seat-angular-l-desk_90deg_rotation-blockout_r01` 승인본으로 고정한다. 승인된 변환은 `(x,y) → (y,2−x)`이며, `[1,2]` 점유에서 상판·S1/S2/S3·서랍과 받침 축의 대응을 고정한다. 다음 게이트는 이 승인 좌표와 0° 승인 재질을 사용한 단일 90° 입체·재질 검토 렌더다.

- 승인 이미지: `../../work/approved/reference/research-seat-angular-l-desk_90deg_rotation-blockout_r01.png`
- 승인 메타데이터: `../../work/approved/reference/research-seat-angular-l-desk_90deg_rotation-blockout_r01.metadata.yaml`

### 단일 90° 입체·재질 렌더 r01 — rejected

승인된 90° 좌표로 상판·T 지지대 3개·독립 서랍을 결정론적으로 입체화했다. `[1,2]` 점유, 상판, 지지대 좌표와 받침 축은 유지됐으나 서랍 전면 디테일의 면 선택이 틀렸다. 승인 회전 후 서랍 전면 법선은 grid `[0,1]`이며 전면은 y-max의 vertex `3→0` 면이어야 하지만, r01은 x-max의 vertex `2→3` 면에 서랍 분할선을 그렸다. 따라서 r01의 자체 통과를 철회하고 rejected로 보존한다.

- 실패 이미지: `../../work/review/reference/research-seat-angular-l-desk_90deg_material-detail_r01.png`
- 비교 시트: `../../work/review/reference/research-seat-angular-l-desk_0deg-90deg_material-comparison_r01.png`
- 메타데이터: `../../work/drafts/reference/research-seat-angular-l-desk_90deg_material-detail_r01.metadata.yaml`
- 수정 가능 범위: 서랍 전면 분할선과 전면 양쪽 세로 경계만 y-max 면으로 이동
- 변경 금지: 90° 상판, S1/S2/S3, 받침 축, 서랍 footprint·높이·위치, 카메라, 재질, 그리드

사용자 주석은 파란 화살표 방향을 서랍 접근면, 빨간 화살표 방향을 닫힌 뒷면으로 지정했다. r02는 승인 90° 좌표와 책상 구조를 유지하며 서랍 면 마감만 교정한다. grid `+y`의 y-max vertex `3→0` 면에만 두 개의 절제된 서랍 분할선을 두고, 반대 grid `−y`의 y-min vertex `1→2` 면은 분할선·틈·개구부가 없는 단일 닫힌 후면으로 마감한다. x-max vertex `2→3` 측면에도 서랍선을 두지 않는다.

- 사용자 주석: `../../work/drafts/reference/research-seat-drawer-access-annotation_user-r02.png`
- 수정 이미지: `../../work/review/reference/research-seat-angular-l-desk_90deg_material-detail_r02.png`
- 0°/90° 비교: `../../work/review/reference/research-seat-angular-l-desk_0deg-90deg_material-comparison_r02.png`
- 메타데이터: `../../work/drafts/reference/research-seat-angular-l-desk_90deg_material-detail_r02.metadata.yaml`
- 상태: `review` — 사용자 90° 시각·서랍 방향 승인 대기

r02는 전면 분할선을 y-max에 옮겼지만 공통 `prism()`이 숨은 네 방향 면까지 모두 그리는 구조를 계승해 네커 큐브형 깊이 착시 가능성이 남았다. r03은 서랍에 공통 prism을 사용하지 않고 8개 꼭짓점과 6개 의미 면을 가진 전용 `drawer_cuboid()`를 사용한다. `object-to-camera=[1,1,1]`과 면 법선의 dot가 양수인 `top +z`, `access_front +y`, `visible_side +x`만 렌더하며 `closed_back -y`, `hidden_side -x`, `bottom -z`와 숨은 면 전용 모서리는 그리지 않는다. 보이는 면은 평균 camera depth 오름차순으로 back-to-front 렌더한다.

전면 분할선은 y-max의 `(x-min,y-max,z)→(x-max,y-max,z)` 두 점으로만 계산하고 x-max 측면 seam 수는 0이다. 별도 jamb는 추가하지 않는다. 연속 투영에서 분할선과 projected x-axis의 cross product는 0이며, 정수 래스터에서는 끝점별 최대 1px 반올림 오차만 허용해 검증한다. S3는 서랍 다음에 그려져 가려진 서랍선이 지지대를 통과하지 않는다.

- 4× 서랍 기하 검증: `../../work/review/reference/research-seat-angular-l-desk_90deg_drawer-geometry-validation_r03.png`
- 전체 90° r03: `../../work/review/reference/research-seat-angular-l-desk_90deg_material-detail_r03.png`
- 0°/90° 비교: `../../work/review/reference/research-seat-angular-l-desk_0deg-90deg_material-comparison_r03.png`
- 메타데이터: `../../work/drafts/reference/research-seat-angular-l-desk_90deg_material-detail_r03.metadata.yaml`
- 상태: `review` — 사용자 승인 전 90° 시각 고정, 의자·캐릭터·런타임 작업 금지

사용자 검수에서 r03 서랍은 바닥이 사라지고 정상 투영이 아닌 것으로 판정됐다. 원인은 실제 투영 행렬과 무관하게 `object-to-camera=[1,1,1]`을 가정하여 카메라 반대편인 `+x/+y` 면을 보이는 면으로 선택한 것이다. r03은 rejected로 보존한다.

r04는 실제 투영 행 `screen-x=[128,-128,0]`, `screen-y=[-64,-64,-232]`의 nullspace를 계산한다. 여기서 `camera-to-object=[29696,29696,-16384]`, `object-to-camera=[-29696,-29696,16384]`가 나오며, 바깥쪽 법선과의 dot가 양수인 `top +z`, `side -x`, `closed_back -y`만 보인다. 서랍 접근면 `+y`는 이 90° 시점의 반대편이라 숨고 분할선도 렌더하지 않는다. 보이는 `-y` 면은 분할선 없는 닫힌 후면이다.

아래쪽 `bottom -z` 면 채우기는 위쪽 카메라에서 숨지만, 보이는 `-x/-y` 면과 공유하는 하단 모서리 `0↔1`, `1↔2`를 실루엣으로 그려 캐비닛이 바닥까지 닫혀 보이게 한다. 서랍선 수는 접근면·후면·측면 모두 화면상 `0`이며, 구조·카메라·위치·재질은 변경하지 않는다.

- 투영·접지 검증: `../../work/review/reference/research-seat-angular-l-desk_90deg_drawer-projection-validation_r04.png`
- 전체 90° r04: `../../work/review/reference/research-seat-angular-l-desk_90deg_material-detail_r04.png`
- 0°/90° 비교: `../../work/review/reference/research-seat-angular-l-desk_0deg-90deg_material-comparison_r04.png`
- 메타데이터: `../../work/drafts/reference/research-seat-angular-l-desk_90deg_material-detail_r04.metadata.yaml`
- 상태: `review` — 사용자 승인 전 90° 시각 고정, 의자·캐릭터·런타임 작업 금지

사용자가 r04의 정상 투영, 닫힌 서랍 후면과 바닥 접지 실루엣을 승인했다. r04 검토 이미지는 `research-seat-angular-l-desk_90deg_material-detail_r01` 승인본으로 고정한다. 이 승인은 동일 구조의 90° 시각·재질·서랍 마감까지만 포함하며 의자, 캐릭터, 최종 런타임 스케일·원점, 그림자 메타데이터와 알파 에셋은 포함하지 않는다.

- 승인 이미지: `../../work/approved/reference/research-seat-angular-l-desk_90deg_material-detail_r01.png`
- 승인 메타데이터: `../../work/approved/reference/research-seat-angular-l-desk_90deg_material-detail_r01.metadata.yaml`
- 다음 게이트: 승인된 0°/90° 책상 이미지는 변경하지 않고 별도 의자 블록아웃을 합성해 착석 중심·회전 여유·서랍/지지대 충돌과 바닥 접지를 검수
