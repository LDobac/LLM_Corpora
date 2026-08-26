# Projection Visual-style Draft — r01

## 목표 상태

`draft · 픽셀 투영 앵커로 사용 금지`

## 참조 이미지

- `C:\Workspace\LLM_Corpora_Docs\assets\references\main_visual_concept.png`: 전체 미술 방향, 냉정한 재질 팔레트와 프리미엄 미니어처 디테일 참고. 정확한 투영·타일 크기 기준으로는 사용하지 않는다.

## 생성 프롬프트

```text
Use case: stylized-concept
Asset type: visual production anchor sheet for an isometric game tile projection

Input images:
- Image 1: approved overall visual-direction reference; use only for the cold computer-office material language, miniature finish, palette and controlled studio lighting

Primary request: Create a precise production reference sheet for the projection anchor of a 2D management game. It must establish a single orthographic isometric 2:1 tile projection, with every floor diamond exactly twice as wide as it is tall. Show a compact, clean arrangement of connected 1×1 diamond floor tiles and a single low wall-edge module, so their seams, shared vertices and repeatable boundaries are plainly visible.

Geometry and projection:
- Orthographic isometric projection only; no perspective convergence or camera distortion
- Every 1×1 floor tile is a 2:1 diamond, representing the approved 64px × 32px logical tile
- Consistent axes and perfectly matching shared tile edges
- The anchor is for tile placement and modular connection geometry, not a gameplay screenshot
- Keep all objects fully visible, cleanly separated and easy to inspect

Design and materials:
- Cold modern miniature computer-office architecture
- Pale concrete floor panels, graphite edge trim, subdued steel-blue details and tiny cyan technical indicators only where useful
- Premium architectural miniature craftsmanship: precise panel seams, subtle material differences, slightly softened edges

Lighting and composition:
- Cool diffused studio illumination with the primary light travelling from screen upper-left toward screen lower-right
- Controlled soft shading and crisp edge highlights, with no baked ground shadow
- Straight-on reference-sheet composition with generous neutral unobtrusive background and no decorative poster layout

Constraints:
- No characters, furniture, UI, text, labels, logos, watermark, room scenery, cables or unrelated props
- No warm wood, beige-dominant palette, candy colors, toy studs, cyberpunk neon, floor-plane background, perspective distortion or broken seams
```

## 생성 후 기록할 항목

- 생성 결과: `../../work/drafts/reference/projection-anchor_r01.png`
- 생성 리비전: `r01`
- 입력 참조 리비전: `main_visual_concept r01`
- 생성 방식: Codex 내장 ImageGen
- 검수 상태: 사용자 시각 검수 및 승인 대기
- 검수 시 확인할 항목: 2:1 투영, 타일 연결점, 좌상단→우하단 광원 방향, 재질 일치 여부, 배경·텍스트·불필요 소품 부재

## 알려진 제한

이 결과는 Codex ImageGen으로 만든 재질·조명·미니어처 마감 탐색용 시각 참조다. 캔버스와 개별 타일 꼭짓점이 64px × 32px 논리 격자에 결정적으로 맞지 않으므로, `anchor/projection`의 기하 기준으로 사용하지 않는다.
