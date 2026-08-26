# Scale Calibration Anchor — r02

## 목표 상태

`approved · scale anchor r01 · 2026-08-13`

## 목적

승인된 `anchor/projection r03`의 정확한 64px × 32px 격자 위에서 캐릭터 기준 높이 `80px`, `88px`, `96px`를 비교한다. 이 시트는 최종 게임 에셋이나 가구 형태 앵커가 아니라, 상대 크기·공간 밀도·가독성 결정을 위한 기술 시각화다.

## 명시적 제작 예외

스케일과 타일 점유는 픽셀 단위로 재현되어야 하므로, 사용자가 승인한 기술 앵커 예외에 따라 결정적 래스터 드로잉으로 제작했다. 캐릭터·가구의 실제 재질, 세부 실루엣과 애니메이션은 이 시트에서 확정하지 않는다.

## 비교 규격

```text
Projection reference: anchor/projection r03
Logical tile: 64px × 32px, orthographic 2:1 isometric
Character candidates: 80px / 88px / 96px, each drawn at its true source-pixel height
Character proportion: 2.5–3 heads; calibration silhouette uses 2.75 heads
Layouts: 7×7 compact office and 12×10 expanded office
Shared occupancy markers: research seat set 1×1, coffee machine 1×1, sofa 2×1, server rack 2×1, personal PC 1×1, wall/door edge
Shadow: none baked into the image
```

## 결과와 검수 범위

- 비교 검토 파일: `../../work/review/reference/scale-calibration_r02.png`
- 승인 앵커 파일: `../../references/scale/scale_anchor_r01.png`
- 생성 방식: 결정적 래스터 드로잉. `r01`에 점유 규격 범례를 추가한 버전이다.
- 확인할 사항: 7×7과 12×10에서 캐릭터가 타일·가구 점유와 비교해 너무 작거나 크지 않은지, 통로·서버랙·소파 주변이 읽히는지, 80/88/96 중 기준 높이로 적절한지.
- 사용자 결정: `80px`을 1배 원본의 캐릭터 기준 높이로 확정한다. 88px은 더 큰 후보였으나 전체 화면과 수치를 볼 때 캐릭터가 방해하지 않는다는 기준으로 채택하지 않았다.
