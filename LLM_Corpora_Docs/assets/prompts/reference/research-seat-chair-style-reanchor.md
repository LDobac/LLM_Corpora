# 연구 좌석 의자 0° 스타일 재앵커

## 상태와 승인 경계

`review`. 기존 ergonomic chair r01은 역사적 승인본으로 보존한다. 이 프롬프트의 결과는 승인 책상과 같은 제품군의 새 의자 스타일 후보이며, 사용자 승인 전에는 기존 의자 앵커를 교체하지 않는다.

lower-seat r01/r02는 기존 실사형 의자 스타일을 전제로 한 실패·중단 이력이다. 새 의자 스타일이 승인되기 전에는 90°, 좌판 높이, 캐릭터 접촉, `sit-idle`/`work`, origin과 런타임 알파 작업으로 진행하지 않는다.

## 참조 우선순위

1. `../../work/approved/reference/research-seat-angular-l-desk_0deg_material-detail_r01.png`: 스타일·재질군·모서리 반경·디테일 밀도·0° 투영의 최우선 참조.
2. `../../references/main_visual_concept.png`: 차갑고 정밀한 고급 미니어처 사무실 분위기만 참고.
3. `../../references/characters/character_form_anchor_c_r01.png`: 2.5~3등신 캐릭터에 맞는 가구 비율만 참고. 캐릭터는 생성하지 않음.
4. 기존 의자 r01: 생성 입력으로 사용하지 않음. 회전식 사무 의자, 좌판 1, 등받이 1, 팔걸이 2, 짧은 중앙 기둥 1, 5발 캐스터 베이스라는 기능 목록만 텍스트로 유지.

## 최종 생성 프롬프트

```text
Use case: stylized-concept
Asset type: review-only 0-degree chair style re-anchor for an isometric management game

Reference roles:
- Image 1 is the strongest style, material-family, edge-radius, detail-density, lighting and approved 0-degree projection anchor. Create a chair that looks manufactured in the same furniture line as this white-and-black L-shaped desk, but do not include the desk.
- Image 2 is only the cold precise premium-miniature office mood reference. Do not copy its scene or chair.
- Image 3 is only the 2.5-to-3-head-tall chibi proportion reference. Do not draw the character.

Primary request:
Create exactly one compact premium-miniature computer task chair in the approved rear three-quarter 0-degree orthographic 2:1 isometric view. It must visibly belong to the same manufactured furniture family as the approved desk: simplified large masses, restrained panel language, low visual-detail density, small consistent safety radii, matte molded surfaces, cold precise construction, clean broad planes and controlled beveled highlights. It must read clearly beside a rounded 2.5-to-3-head-tall chibi office character.

Required functional structure:
- exactly one short, wide matte seat
- exactly one broad, simplified backrest with one clean inset panel, not woven mesh
- a low integrated head-support shape formed as part of the same rounded backrest language, never a separate cylinder
- exactly two chunky simplified L-shaped or block armrests
- exactly one short mechanically plausible center column visibly supporting the seat
- exactly five short thick base spokes
- exactly five compact casters, one at the end of each spoke
- seat, backrest, armrests, column and base must each have a distinct readable silhouette at small game size

Materials and palette:
Cool off-white or pale cold-gray matte molded shell/panels, graphite-black powder-coated structural parts, and at most one subdued steel-blue smooth upholstery inset. Match the approved desk's white-versus-black value separation, modest bevel radius, flat low-frequency material response and cold upper-left lighting. No high-frequency texture.

Projection and composition:
Exactly one isolated chair only. Strict rear three-quarter approved 0-degree orthographic 2:1 isometric view, matching Image 1's axis orientation and camera height. No perspective convergence, wide-angle distortion or product-photo lens. Centered compact game-asset framing with generous padding. Entire chair and all five caster contacts visible, nothing cropped.

Background:
Perfectly uniform solid #00ff00 chroma-key background. No floor plane, no cast or contact shadow, no gradient, no reflection, no ambient vignette.

Avoid:
Photoreal product catalog rendering; realistic upholstery fibers; visible mesh weave; leather wrinkles; thin tubular frame; stacked lumbar bands; small mechanisms; adjustment levers; exposed bolts; cables; chrome; glossy metal; carbon fiber; racing or gaming chair silhouette; sofa thickness; warm wood or beige; neon; LED; logos; text; watermark; character; desk; UI; extra objects. Do not merely apply cel shading to a realistic ergonomic chair. Do not make a toy block chair. No separate cylindrical headrest.
```

## 생성 방식

- 내장 ImageGen `stylized-concept`, 단일 호출, 0° 한 방향·의자 한 개.
- 기존 의자 이미지는 직접 참조하거나 편집하지 않음.
- 원본 크로마키는 보존하고 `remove_chroma_key.py --auto-key border --soft-matte --transparent-threshold 12 --opaque-threshold 220 --despill`로 알파본을 별도 생성.
- 예정 상대 스케일 비교는 기존 검토용 의자 높이와 같은 `270px@4×`를 임시 사용한다. 폭 정규화는 하지 않으며 최종 런타임 스케일 승인이 아니다.

## 방향 교정 이력

- r01: 디자인·스타일은 검토 통과했지만 등받이가 화면 왼쪽, 좌판 전면이 화면 오른쪽 위로 읽혀 기존 승인 90° 방향과 일치한다. `0° direction fail / review history`로 보존하며 90°로 승인하거나 이름을 확정하지 않는다.
- r02 attempt 01: 등받이는 화면 오른쪽으로 이동했으나 좌판 전면이 화면 왼쪽 아래를 향해 0° 절대 조건을 실패했다. `draft/rejected`로 보존한다.
- r02 selected: 등받이 셸을 화면 오른쪽에 두고 `BACK → FRONT` 화면 벡터를 왼쪽 위로 교정한 검토 후보다. 기존 의자 r01과 승인 책상은 방향 기준으로만 참조하며, 새 디자인 r01을 직접 디자인 정체성 기준으로 사용했다.

## r02 선택본 생성 프롬프트

```text
Use case: stylized-concept
Asset type: corrected review-only 0-degree rotated partner of the supplied miniature task chair

The previous attempt was rejected because its seat front pointed screen lower-left. Correct only the world orientation. Keep the chair design identity from Image 1 exactly: broad thick cool-white back shell with one muted steel-blue inset, one short wide blue seat, exactly two thick white block armrests, one short graphite center column, exactly five short thick graphite spokes, five compact casters, identical panel thickness, radii, matte palette, low-frequency detail and miniature shading. Do not redesign it.

Image 2 is direction-only reference: copy only its approved rear three-quarter 0-degree spatial orientation, never its photoreal style. Image 3 defines the approved isometric axes, camera height, screen-upper-left lighting and same furniture-family rendering; do not draw the desk.

ABSOLUTE 0-DEGREE SCREEN GEOMETRY:
- View the chair from behind and slightly above, not from the front.
- The rear backrest assembly must occupy the SCREEN RIGHT / LOWER-RIGHT side relative to the seat center.
- The open seating direction and the seat's front midpoint must extend diagonally toward SCREEN UPPER-LEFT from the backrest center.
- Therefore the vector BACKREST CENTER -> SEAT FRONT MIDPOINT must be (-x, -y) in screen pixels: both leftward and upward.
- The farthest open front edge of the blue seat must be visibly higher on the canvas than the rear/backrest attachment area.
- This orientation is grid +y and matches approved center [0.95,0.25], facing [0,+1].
- If the seat front points screen lower-left, screen right, or screen upper-right, reject it.
- If the backrest is screen-left, reject it.

Rotate the entire rigid assembly together: shell, inset, seat, both armrests, center column, all five spokes and all five casters. It must be a true direction partner, not a horizontal mirror. Preserve screen-upper-left lighting, so highlights must not be mirrored.

Strict orthographic 2:1 isometric, no perspective convergence, no product-photo lens. Exactly one isolated complete chair, generous padding, all components intact. Perfectly uniform solid #00ff00 chroma background. No floor, shadow, reflection, gradient, text, UI, desk, character, second chair, logo or watermark. No photoreal mesh/fibers, thin tubes, lumbar bands, separate cylinder headrest, micro mechanisms, chrome, warm colors or new design details.
```
