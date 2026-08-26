# LLM AI 튜터 로고 리서치와 생성안

## 문서 상태

`2026-08-25 사용자 요청 확정 · 구현 반영`

## 조사 범위와 공통 특징

현재 널리 알려진 LLM 제품·회사의 공식 시각 언어를 상표 복제가 아닌 형태 분석 목적으로 비교했다.

| 대상 | 공식 시각 언어에서 확인한 특징 | 이번 로고에서 가져오지 않은 고유 요소 |
| --- | --- | --- |
| [OpenAI](https://openai.com/brand/) | 중앙 음영 공간을 둘러싼 반복 곡선, 회전 대칭, 단색에서도 강한 실루엣 | 6방향 결합 매듭 형태 |
| [Claude / Anthropic](https://www.anthropic.com/news) | 따뜻한 코랄 계열과 단순한 방사형 표식, 편집·창작 도구에 가까운 인상 | 별 모양 방사선과 고유 워드마크 |
| [Gemini](https://design.google/library/gemini-ai-visual-design) | 작은 크기에서도 읽히는 중심형 추상 기하, 다색 전환과 움직임에 적합한 구조 | 4방향 sparkle과 Google 고유 그라디언트 |
| [Meta AI](https://about.fb.com/news/2025/04/introducing-meta-ai-app-new-way-access-assistant/) | 원형으로 모이는 반복 조각과 보라·분홍 계열의 기술적 인상 | 방사형 잎 조각 구성 |
| [Microsoft Copilot](https://blogs.microsoft.com/blog/2024/10/01/an-ai-companion-for-everyone/) | 접힌 띠처럼 이어지는 곡선, 다색이지만 하나의 닫힌 표식으로 읽히는 구조 | 고유 리본 루프와 Microsoft 색 배열 |

공통분모는 `중앙에 모이는 추상 기하`, `반복과 연결`, `24~48px에서도 남는 실루엣`, `단색 또는 제한된 그라디언트`, `애니메이션으로 확장하기 쉬운 구조`다. Google의 [AI sparkle 인지 연구](https://design.google/library/ai-sparkle-icon-research-pozos-schmidt)는 추상 AI 표식만으로 구체 기능까지 전달하기 어렵다는 점도 보여 주므로, 게임에서는 로고 옆에 `LLM AI 튜터` 라벨을 항상 함께 표시한다.

## 채택안: Token Beacon

- 외곽: 대화를 뜻하는 비대칭 둥근 말풍선 배지
- 내부: 토큰 출력을 뜻하는 세 개의 짧은 막대가 차례로 상승
- 종점: 다음 행동을 안내하는 앰버색 guide light
- 색: deep navy `#171B2F`, cyan `#42D7E8`, mint `#8BE7B1`, amber `#FFB454`
- 금지: 매듭, 4방향 sparkle, 방사형 잎, 접힌 리본처럼 기존 브랜드를 식별하게 하는 형태의 직접 복제
- 런타임 논리 캔버스: `96×96` 1×와 `192×192` 2×, UI 표시 크기 `40px`. 배포본은 실제 alpha bounds만 남긴 lossless WebP atlas page와 package에 내장된 trim/frame metadata를 사용한다.

## 생성 방식과 프롬프트

- 방식: Codex 내장 `imagegen`의 이미지 생성 후 precise-object-edit
- 생성 원본: `LLM_Corpora_Docs/assets/work/approved/ui/tutorial-ai-tutor-r01/tutorial-ai-tutor-logo-r01.png`
- 런타임: `public/assets/runtime/ui/tutorial-ai-tutor/r02/tutorial-ai-tutor-logo_{1x|2x}.webp` (`tutorial-ai-tutor-logo` frame, 별도 atlas JSON 요청 없음)

최종 형태 편집 프롬프트:

```text
Use case: precise-object-edit
Asset type: square game UI logo mark
Primary request: Flatten the current Token Beacon emblem into a genuinely minimal flat vector-style icon suitable for a 24–48 px in-game UI.
Change only: remove the physical lantern handle and bottom stand, all gloss, highlights, beveling, volumetric glow, drop shadows, and 3D depth. Simplify the outer silhouette into one asymmetrical rounded chat-badge outline with a clear small speech-tail notch at lower left. Keep exactly three short rounded token bars stepping upward and exactly one small circular amber guide light at their endpoint.
Color palette: solid deep navy outer badge (#171B2F), flat cyan and mint token bars (#42D7E8 and #8BE7B1), solid amber guide light (#FFB454).
Constraints: genuinely transparent background with preserved alpha; one centered mark; generous padding; crisp flat fills; strong silhouette; readable at 24 px; no text; no watermark; no mockup; no gradient; no shadow; no 3D.
```

알파 보정 프롬프트:

```text
Use case: precise-object-edit
Asset type: transparent square game UI logo mark
Primary request: Keep the existing Token Beacon symbol, its proportions, colors, and composition, but remove the entire baked white/light-gray checkerboard background and replace it with genuine transparent alpha.
Preserve exactly: one deep-navy asymmetrical rounded speech badge with its lower-left tail; three ascending rounded cyan/mint token bars connected by curved lines; one amber circular guide light; the current centered scale and generous padding.
Cleanup: make the outer edge crisp and antialiased; eliminate every checkerboard tile, white halo, gray fringe, shadow, and stray background pixel outside the mark.
Constraints: output PNG with real RGBA transparency outside the logo; no visible background; no checkerboard pattern; no mockup; no text; no watermark; no added objects; no redesign; no new gradients or effects.
```

## 검수 결과

- 원본과 두 런타임 파일 모두 RGBA8이며 네 모서리 alpha는 `0`이다.
- 1×/2× 파일은 각 해상도·SHA-256·texture key를 코드에서 고정하고 Boot 단계에서 바이트 해시와 texture 치수를 검증한다.
- 실제 서비스의 로고·워드마크·고유 기하를 포함하지 않는다.
