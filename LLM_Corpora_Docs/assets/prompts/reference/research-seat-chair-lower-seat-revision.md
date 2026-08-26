# 연구 좌석 의자 좌판 높이 구조 수정

## 상태와 승인 경계

`review`. 사용자는 전체 의자 크기와 등받이·헤드레스트 크기를 유지하면서 좌판 조립체와 중앙 기둥만 낮추는 수정 방향을 선택했다. 이 문서는 수정 생성의 재현 기록이며, 기존 승인 의자를 자동으로 대체하지 않는다.

## 공통 고정 규칙

- 승인 의자의 동일한 방향·카메라·직교 아이소메트릭 인상·프레이밍을 유지한다.
- 전체 폭, 높은 메쉬 등받이, 독립 헤드레스트, 팔걸이 2개, 검은 5발 캐스터 베이스의 형태와 크기를 유지한다.
- 캐스터 베이스와 최하단 바닥 접점은 이동·축소하지 않는다.
- 좌판, 팔걸이, 등받이와 헤드레스트를 하나의 상부 조립체로 수직 하강한다.
- 노출된 중앙 가스 리프트 기둥만 단축해 낮아진 좌판과 기존 베이스를 연결한다.
- 의자를 전체 균일 축소하지 않는다.
- 배경은 후처리 알파 분리용 균일 녹색이며 그림자·바닥·책상·캐릭터·텍스트를 생성하지 않는다.
- 한 ImageGen 호출에는 한 방향의 의자만 포함한다.

## r02 0° 생성 프롬프트

```text
Precisely edit the supplied approved 0-degree ergonomic office chair. Keep the same chair identity, the same fixed 0-degree orthographic-style isometric view, camera, framing, overall width, tall mesh backrest, separate headrest size, two armrests, black five-spoke caster base, materials and lighting. Do not redesign or uniformly scale the chair. Keep the caster base and its lowest floor contact exactly where they are. Lower the entire upper seating assembly — padded seat, both armrests, mesh backrest and headrest together as one rigid assembly — by roughly one fifth of the current full chair silhouette height. Shorten only the exposed central gas-lift column so the lowered seat assembly connects naturally to the unchanged caster base. The finished chair must visibly have a much shorter exposed central column and a lower seat, while retaining the same large backrest/headrest and same overall width. Exactly one isolated chair on a perfectly uniform pure chroma green background (#00ff00). No floor, no shadow, no desk, no character, no text, no extra objects.
```

## r02 90° 생성 프롬프트

```text
Precisely edit the supplied approved 90-degree ergonomic office chair. Keep the same chair identity and the same opposite 90-degree orthographic-style isometric view, camera, framing, overall width, tall mesh backrest, separate headrest size, two armrests, black five-spoke caster base, materials and lighting. Do not redesign, mirror, rotate to a new direction, or uniformly scale the chair. Keep the caster base and its lowest floor contact exactly where they are. Lower the entire upper seating assembly — padded seat, both armrests, mesh backrest and headrest together as one rigid assembly — by roughly one fifth of the current full chair silhouette height. Shorten only the exposed central gas-lift column so the lowered seat assembly connects naturally to the unchanged caster base. The result must clearly retain the same 90-degree chair while having a much lower seat and visibly shorter exposed central column; the backrest and headrest must remain large enough for the approved chibi researcher. Exactly one isolated chair on a perfectly uniform pure chroma green background (#00ff00). No floor, no shadow, no desk, no character, no text, no extra objects.
```

## 리비전 이력

- r01: 상부 조립체 하강이 약 4%에 그쳐 목표에 미달, `draft/rejected`.
- r02: 상부 조립체를 추가로 낮추고 중앙 기둥을 단축한 검토 후보. 승인 캐릭터와 동일한 source-to-runtime 배율을 적용했을 때 발–바닥 오차는 0° 약 `-1.3px`, 90° 약 `-1.2px`이다.

ImageGen 편집은 결정론적 3D 구조 증명이 아니므로 0°/90° 부품 동일성과 최종 좌판 높이는 사용자 시각 승인 대상으로 유지한다.
