# Character Form Anchor — candidate sheet r01

## 목표 상태

`approved · C form anchor r01 · 2026-08-13`

## 입력 참조와 역할

- `LLM_Corpora_Docs/assets/references/main_visual_concept.png`: 차가운 컴퓨터 사무실 세계의 절제된 의상, 인물의 친근하지만 직업적인 인상 참고. 세부 재질은 최종 확정하지 않는다.
- `LLM_Corpora_Docs/assets/references/scale/projection_anchor_r03.png`: 직교 2:1 아이소메트릭 화면 방향 참고. 생성 이미지의 픽셀 기하 기준으로는 사용하지 않는다.
- `LLM_Corpora_Docs/assets/references/scale/scale_anchor_r01.png`: 80px 캐릭터와 64px × 32px 타일 대비 상대 크기 참고. 생성 이미지의 픽셀 치수 기준으로는 사용하지 않는다.

## 생성 프롬프트

```text
Use case: stylized-concept
Asset type: character-form production anchor candidate sheet, not a runtime sprite sheet

Input images:
- Image 1: approved overall visual-direction reference; use only for the restrained, professional cold computer-office world and understated researcher clothing
- Image 2: approved 2:1 orthographic isometric projection reference; use for the camera direction only
- Image 3: approved 80px scale reference; use for relative game-scale intent only, not literal output pixels

Primary request: Create one clean comparison sheet for three alternate body-shape candidates of the exact same adult office researcher character. Arrange three clearly separated columns, with each candidate repeated in two rows: a neutral standing pose above and a seated silhouette below. Keep the same camera direction, neutral expression, role, clothing color family, lighting and visual density in every cell. No written labels or text.

Candidate A form: the largest round head of the three, a short wide rounded rectangular torso, very short thick arms and legs, mitten-simple hands, extremely simple small feet, and only two small facial features. This must remain a professional adult researcher rather than a baby.
Candidate B form: a slightly smaller round head than A, a compact softly tapered torso, visibly chunky forearms, simple paddle-shaped hands, short sturdy legs with rounded feet, and minimal but readable calm facial features. This is the balanced candidate.
Candidate C form: the smallest head of the three while still clearly 2.5-to-3-head-tall, a broader rounded jacket silhouette, thick upper arms, more clearly separated but still simplified hands and feet, and the most restrained facial information. It should feel mature and quiet, never realistic-proportioned.

Character invariants:
- Every standing candidate is clearly 2.5 to 3 heads tall from head to feet
- Adult office researcher or employee; calm professional posture; no hero pose
- Large rounded head, compressed body, short limbs and soft readable silhouette
- Same muted charcoal, graphite and steel-blue workwear in all cells; neutral matte finish only because materials are not yet approved
- The seated row exists only to judge body volume and future desk-chair fit; use a small plain neutral seat block if needed, with no desk, monitor, prop or interaction object

Camera and lighting:
- Match the approved orthographic isometric quarter-view direction; no perspective distortion
- Cool diffused lighting from screen upper-left toward lower-right
- No cast shadow, contact shadow, floor plane or environment

Output:
- Six complete uncropped character studies on one plain neutral blue-gray background
- Clear empty separation between all cells; no overlap
- No text, labels, logo, watermark, UI, tiles, room, furniture other than a plain neutral pose-support seat block in seated studies

Avoid:
- Realistic adult proportions, long thin limbs, tiny head, child or baby impression
- Glossy vinyl toy, action figure, fantasy costume, armor, laboratory coat drama, oversized equipment or accessories
- Candy colors, warm beige, cyberpunk neon, facial detail that will vanish at 80px, any floor or baked shadow
```

## 후속 검수 계획

ImageGen 원본의 실제 픽셀 치수는 신뢰하지 않는다. 생성 뒤 원본을 훼손하지 않는 별도 코드 기반 검수 오버레이에서 A/B/C를 각각 80px 머리~발끝 높이로 맞추고, 발 접점·캐릭터 origin `(0.5, 1.0)`·64px × 32px 타일 대비 크기를 표시한다.

## 생성 이력

- `r01_rejected`: 후보 간 형태 차이가 충분하지 않았고, 안경이 형태가 아닌 소품 차이로 작동했으며 머리 비율이 유아적이었다. 보존만 하며 검토 대상으로 사용하지 않는다.
- `r02`: 안경·소품·머리 모양 변화를 제거하고 A/B/C의 머리 비율, 몸통, 사지와 손발 단순화 차이에 집중한 현재 검토본이다.
- 검토 원본: `../../work/review/reference/character-form-anchor_r02.png`
- 80px 검수 오버레이: `../../work/review/reference/character-form-anchor_r02_calibration.png`
- 사용자 선택: 후보 `C`. 선택된 C 열을 무손실 크롭한 형태 앵커는 `../../references/characters/character_form_anchor_c_r01.png`이다.
- 승인 범위: C의 신체 형태, 절제된 의상 실루엣, 서기·앉기 볼륨. front/right/back/left 방향 일관성과 타이핑 자세는 이 승인에 포함되지 않는다.
