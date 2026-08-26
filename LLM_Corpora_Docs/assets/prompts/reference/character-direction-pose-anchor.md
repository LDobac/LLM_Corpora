# Character Direction & Pose Anchor — r01

## 목표 상태

`standing direction r01 approved · seated pose r01 review`

## 입력 참조와 역할

- `LLM_Corpora_Docs/assets/references/characters/character_form_anchor_c_r01.png`: 편집 기준. 동일 연구원의 승인된 C 형태, 헤어 실루엣, 얼굴 정보량, 넓고 둥근 재킷 몸통, 굵은 상완, 단순화된 손발을 유지한다.
- `LLM_Corpora_Docs/assets/references/scale/projection_anchor_r03.png`: 직교 2:1 아이소메트릭 방향 체계 참고.
- `LLM_Corpora_Docs/assets/references/scale/scale_anchor_r01.png`: 80px 서기 높이와 타일 대비 축척 참고. 생성 원본의 픽셀 치수는 이 이미지로 결정하지 않는다.
- `LLM_Corpora_Docs/assets/references/main_visual_concept.png`: 차가운 컴퓨터 사무실의 절제된 직업적 인상 참고. 재질은 이번에 확정하지 않는다.

## 방향 서기 시트 프롬프트

```text
Use case: identity-preserve
Asset type: character direction identity anchor sheet, not a runtime sprite sheet

Input images:
- Image 1: approved C character form anchor and edit target. Preserve this exact adult research-office employee's head volume, short dark hair silhouette and hair partitions, calm low-detail face, broad rounded graphite jacket torso, thick upper arms, short legs, simplified hands and practical rounded shoes.
- Image 2: approved orthographic 2:1 isometric projection reference; establishes the direction system only.
- Image 3: approved 80px character-scale reference; establishes relative scale intent only, never literal sheet pixels.
- Image 4: approved overall visual direction; establishes restrained cold-office workwear only.

Primary request: Create exactly four complete standing studies of the same approved C researcher, evenly spaced left-to-right on a perfectly flat solid #00ff00 chroma-key background. The studies represent, in this exact left-to-right order, front, right, back, left. Direction names always mean the direction the character is facing, never the screen side or the camera-visible body side. Do not write direction labels or any text.

Direction system: use the approved orthographic isometric quarter-view system. Front and back must be the corresponding front-facing and back-facing diagonal views in the isometric system, not mirrored flat orthographic portraits. Right and left must be the corresponding side diagonal views. Keep the head width, hair mass and partitions, shoulder width, jacket hem, arm thickness, hand simplification, trouser volume and shoe size consistent across all four views.

Critical invariants: same single adult researcher identity, 2.5-to-3-head proportions, calm professional office-worker presence, matte charcoal/graphite/steel-blue workwear, no glasses, no accessories, no new equipment, no costume changes, no heroic pose. Every figure must be fully uncropped and standing neutrally with both feet visible.

Lighting and output: cool diffused light from screen upper-left toward lower-right. The background must be a perfectly uniform #00ff00 with no gradient, floor, floor plane, shadow, contact shadow, reflection, texture or lighting variation. No UI, text, logo or watermark.

Avoid: realistic adult anatomy, long limbs, baby proportions, toy-product gloss, fantasy styling, new hair style, face redesign, asymmetrical clothing changes, perspective convergence, readable text.
```

## 자세 시트 프롬프트

```text
Use case: identity-preserve
Asset type: character pose anchor sheet, not animation frames or runtime sprites

Input images: use the same four images and roles as the direction sheet, especially preserve Image 1 exactly.

Primary request: Create exactly two complete static pose studies of the same approved C researcher on a perfectly flat solid #00ff00 chroma-key background. Place the sit-idle study on the left and the work study on the right, leaving generous empty separation. Do not write labels or text.

Sit-idle: use the approved isometric right-facing direction. The researcher sits upright and calmly on a minimal neutral gray rectangular support block. Preserve head, face, hair, broad rounded jacket, thick upper arms, short legs, simplified hands and shoe size. Both hands rest naturally near the lap.

Work: use the same approved isometric right-facing direction. The researcher sits upright with both simplified hands placed on an unstyled thin neutral wireframe rectangular guide that indicates desk height only. It is not a furniture design, has no material detail, no monitor, no keyboard, and no official shape. The pose judges arm reach, hand placement and seated body volume only.

Lighting and output: cool diffused light from screen upper-left toward lower-right. Background must be a perfectly uniform #00ff00 with no gradient, floor, shadow, contact shadow, reflection, texture or lighting variation. No UI, text, logo, watermark or other props.

Avoid: animation sequence, multiple frames, new clothing, new hairstyle, child proportions, realistic anatomy, glossy toy appearance, invented desk or chair design, floor or baked shadow.
```

## 후속 검수 계획

원본 시트는 보존한다. 크로마키 제거본을 별도로 만든 뒤, 코드 기반 검수 시트에서 네 방향의 머리 꼭대기·발 접점·80px 높이·origin `(0.5, 1.0)`·64px × 32px 타일·방향별 실루엣 폭을 표시한다.

sit-idle과 work의 축소 표시는 **80px readability preview**다. 이는 최종 pose height, 최종 런타임 캔버스, 또는 실제 좌석 배치 검증이 아니다. 실제 자세 스케일은 서기 캐릭터와 동일한 source-to-runtime 축소율을 사용하고, 승인된 의자·책상과 함께 다시 검수한다. 그때 좌석 높이, 엉덩이/좌석 접점, 발 위치, 팔꿈치 각도, 손-키보드 도달, 모니터 시선 높이, 가구 0°·90° 양방향을 확인한다.

## 생성 결과

- 방향 원본: `../../work/drafts/reference/character-direction-anchor_r01.png`
- 방향 알파 검수본: `../../work/drafts/reference/character-direction-anchor_r01_alpha.png`
- 자세 원본: `../../work/drafts/reference/character-pose-anchor_r01.png`
- 자세 알파 검수본: `../../work/drafts/reference/character-pose-anchor_r01_alpha.png`
- 기존 사용자 검토 합성본: `../../work/review/reference/character-direction-pose-anchor_r01_review.png`
- 방향 전용 검토본: `../../work/review/reference/character-direction-anchor_r01_review.png`
- 자세 전용 검토본: `../../work/review/reference/character-seated-pose-anchor_r01_review.png`
- 80px·타일·origin 검수 시트: `../../work/review/reference/character-direction-pose-anchor_r02_calibration.png`

`sit-idle`의 지지 블록과 `work`의 와이어 가이드는 실제 의자·책상 디자인으로 사용하지 않는다. 특히 `work` 가이드는 얇은 수평 가이드보다 큰 입체 상자에 가깝게 표현되어, 손 도달 범위의 80px readability preview만 참고하고 가구 형태·점유·원점 앵커에는 사용하지 않는다. 가구 형태 앵커와 0°·90° 회전이 승인되기 전에는 둘 다 승인할 수 없다.

## 사용자 승인 — 2026-08-14

- `reference/character-direction@r01`의 왼쪽부터 `front`, `right`, `back`, `left`인 서기 4방향과 동일 C 연구원 정체성을 승인했다.
- 승인 범위는 방향별 머리·헤어·얼굴·재킷·팔다리·손발 정체성, 80px 높이 검수와 캐릭터 facing 기준 방향 명칭이다.
- 방향별 실루엣 폭 차이는 회전에 따른 자연스러운 단축으로 승인 범위에 포함한다.
- 재질 마감, `sit-idle`, `work`, 착석 접촉, 애니메이션 프레임, 최종 런타임 캔버스와 알파 패키징은 승인하지 않았다.
