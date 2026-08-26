# C1 소파 2×2 연속 쿠션 수정 R2

## 사용자 결정과 변경 범위

- 2026-08-15: 후보 A의 steel-blue shell 재질 방향 선택
- 추가 요청: 두 개로 분리된 좌판 쿠션을 긴 한 개로, 두 개로 분리된 등받이 쿠션을 긴 한 개로 합친다.
- 해석: A 재질 방향은 고정 입력이지만 형상이 변경되므로 C1 전체 시각 승인은 R2 재검토 전까지 보류한다.

## R1 대비 유일한 형상 변경

- `Seat_Cushion_Left` + `Seat_Cushion_Right` → `Seat_Cushion` 한 개
- `Back_Cushion_Left` + `Back_Cushion_Right` → `Back_Cushion` 한 개
- 연속 좌판 bounds: x `0.27–1.73 BU`, y `0.34–1.28 BU`
- 연속 등받이 bounds: x `0.27–1.73 BU`, y `1.38–1.62 BU`

외곽 shell, 좌·우 팔걸이, underbody, 앞·뒤 plinth, 2×2 footprint, B3, 카메라, 조명, o090 강체 회전, self-AO/S2 분리와 alpha/downsample 계약은 변경하지 않는다.

## 승인 경계

- 이번 응답의 A 선택은 R2 재질 방향 입력으로 기록한다.
- R2 연속 쿠션 형상은 새 시각 비교 시트에서 사용자 확인을 받아야 한다.
- stable ID, catalog/runtime/Phaser, production fabric/material authority, 최종 origin/depth/shadow와 양산은 계속 미승인이다.
