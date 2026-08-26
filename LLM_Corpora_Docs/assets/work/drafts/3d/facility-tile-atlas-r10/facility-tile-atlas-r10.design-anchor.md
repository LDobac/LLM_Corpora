# Facility Tile Atlas R10 디자인 앵커

## 승인 문장

`R09 홈 오피스의 픽셀·투영·표면 소유권은 그대로 보존하고, 동일한 모듈 토폴로지 위에 흰색 모던 오피스, 밀폐형 데이터 센터, 청록 해양 시설, 흰색 우주선 연산 시설의 전용 바닥·벽·창문 모듈을 양산한다.`

## 패키지 계약

- successor revision은 `facility-tile-atlas-r10`이며 R09 런타임·소스 산출물은 변경하지 않는다.
- 1x 프레임은 `160 x 160`, 2x 프레임은 `320 x 320`이다.
- 27개 프레임을 6열 5행으로 패킹하여 1x `960 x 800`, 2x `1920 x 1600` 아틀라스를 만든다.
- R09의 two-wall cutaway, origin, runtime basis, floor/rear/front surface ownership을 유지한다.
- R09에 존재하던 home 15개 프레임은 RGBA 픽셀 단위로 동일해야 한다.

## 창문 프레임 계약

- 공통 기본 창: `rear-window-y-left/right`.
- 해양 시설: `ocean-porthole`, `ocean-oval`, `ocean-observation` 좌·우 pair.
- 우주 시설: `space-angular`, `space-round`, `space-panoramic` 좌·우 pair.
- 모든 pair는 정확히 두 개의 연속된 rear-Y 모듈이며 이름의 `left`, `right` 순서를 보존한다.
- 사용하지 않는 테마 전용 프레임은 해당 시설의 일반 rear-Y 벽으로 렌더링하여 프레임 계약은 완전하게 유지하되 다른 테마의 창 디자인이 누출되지 않게 한다.

## 시설 프로필

- home: R09 소재와 `home-seamless-window-cap-r09`, 기본 창 1 pair.
- starter-office: expansion-office와 동일한 흰 모던 벽·밝은 바닥 소재, 기본 창 2 pair.
- expansion-office: starter-office와 동일한 소재, 기본 창 4 pair.
- data-center: 흰 밀폐 패널 벽·밝은 에폭시 바닥, 창문 0 pair.
- ocean-facility: 기존 청록 계열을 유지하고 porthole·oval·observation을 각 1 pair.
- space-facility: 흰색/회색 선체 패널 벽·어두운 바닥과 angular·round·panoramic을 각 1 pair.

## 검증 계약

- 여섯 시설 모두 27개 프레임과 1x/2x 표현을 완전하게 제공한다.
- starter와 expansion의 대응 프레임 RGBA는 동일하다.
- data-center의 모든 창 슬롯 프레임은 밀폐 패널이며 manifest의 창 pair 배열은 비어 있다.
- 해양·우주 전용 창은 각 3 pair가 서로 다른 variant tag를 가져야 한다.
- home 기존 프레임 픽셀, 1x/2x 스케일, surface ownership, graphite exposed base 역할을 독립 verifier에서 다시 확인한다.

## 변경 기록

- 2026-08-24: 시설별 벽·바닥 소재와 6종 전용 창 pair를 추가한 R10 successor를 확정했다.
