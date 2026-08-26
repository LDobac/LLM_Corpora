# LLM 앱형 게임 UI 샘플 생성 프롬프트 기록

## 문서 상태

`작업 기록`

## 생성 방식

- 도구: Codex 내장 ImageGen
- 방식: 서로 다른 화면을 한 장씩 개별 생성
- 사용 사례 분류: `ui-mockup`
- 참고 이미지: `assets/images/main_visual_concept.png`
- 참고 이미지 역할: 팔레트, 재질과 게임 세계의 조형 언어 참고. 구도 복제 대상이 아님
- 출력: 1672 × 941 PNG 21장
- 영구 저장 위치: `research/images/game-ui-concepts/`

## 공통 프롬프트

```text
Use case: ui-mockup
Asset type: high-fidelity 16:9 PC tycoon game UI concept for LLM Corpora
Input images: Image 1 is a style and palette reference only; do not copy its composition.
Style/medium: realistic shippable game UI mockup, crisp 2D interface, not concept art.
Composition/framing: 16:9 landscape desktop screen; narrow left workspace navigation rail; slim top status line; large central canvas taking at least 60% of screen; compact right inspector; rounded contextual command bar along the bottom.
Color palette: cool white, pale concrete gray, graphite, muted steel blue, low-saturation navy, tiny cyan status accents only.
Materials/textures: frosted glass and powder-coated metal feeling, very subtle shadows, thin borders, restrained rounded corners.
Shared constraints: visually consistent with the cool miniature AI office reference; central game content remains dominant; practical game layout; no free-form chat transcript; no brand logos; no trademarks; no watermark; no neon cyberpunk; no warm wood or beige startup palette.
```

각 생성 요청은 위 공통 프롬프트 뒤에 아래 화면별 요청과 정확한 라벨을 추가했다.

## 화면별 프롬프트

### 모델 그래프 01 — 전체 탐색

```text
Primary request: MODEL GRAPH system, state 1 of 3. Show the overview state of an AI model assembly graph. The center is a clean node canvas showing a compact neural model pipeline made of rounded modules and thin connector lines; a small isometric miniature AI office is faintly visible behind or beside the canvas.
Text (verbatim, render only these short Korean labels): "모델 그래프", "성능", "비용", "호환성", "블럭 추가", "자동 정렬".
```

### 모델 그래프 02 — 블럭 비교

```text
Primary request: MODEL GRAPH system, state 2 of 3. Show a selected attention block in the central node graph and a clear before-versus-after replacement comparison in the right inspector. Use green and muted amber only for numeric deltas. The bottom command bar presents explicit domain actions, not text input.
Text (verbatim, render only these short Korean labels): "블럭 비교", "현재", "교체 후", "성능 +12", "비용 +4", "호환성", "적용", "취소".
```

### 모델 그래프 03 — 검증 오류

```text
Primary request: MODEL GRAPH system, state 3 of 3. Show a validation/error state after the player attempts an incompatible block connection: one connector and one node receive a restrained amber outline, the right inspector explains compatibility and server-capacity blockers, and the bottom command bar offers repair actions. Calm diagnostic tone, no scary red screen.
Text (verbatim, render only these short Korean labels): "호환성 검사", "연결 오류", "서버 용량 부족", "수정 위치 보기", "변경 취소".
```

### 연구 트리 01 — 전체 탐색

```text
Primary request: RESEARCH TREE system, state 1 of 3. The central canvas shows the entire branching technology tree from the start, with completed, available, and locked nodes visibly distinct; the distant final node "특이점" is already visible. Thin dependency connectors and generous whitespace. Right inspector summarizes the highlighted branch.
Text (verbatim, render only these short Korean labels): "연구 트리", "완료", "연구 가능", "잠김", "특이점", "연구 시작".
```

### 연구 트리 02 — 잠긴 노드

```text
Primary request: RESEARCH TREE system, state 2 of 3. Show a locked late-game research node selected in the full tree. The right inspector reveals name, cost, research requirement, prerequisites, and base effect even though it is locked. Highlight the missing prerequisite path without hiding other branches.
Text (verbatim, render only these short Korean labels): "잠긴 연구", "선행 연구", "연구 비용", "요구 연구력", "기본 효과", "경로 강조".
```

### 연구 트리 03 — 진행과 기여 근거

```text
Primary request: RESEARCH TREE system, state 3 of 3. Show one research node actively progressing. The chosen node has a restrained cyan progress ring; the right inspector shows a transparent contribution breakdown from founder, assigned researchers, furniture proximity, and permanent bonus. Bottom bar allows pause or cancel through explicit actions.
Text (verbatim, render only these short Korean labels): "연구 진행", "총 연구력 12", "창업자 +2", "연구원 +8", "가구 효과 +1", "영구 보너스 +1", "일시정지".
```

### 계약 01 — 제안 보드

```text
Primary request: CONTRACTS system, state 1 of 3. The central canvas is a clean contract opportunity board with several compact cards arranged like query results, not a spreadsheet. Each card shows client type, model requirement chips, server demand, duration, and reward. Right inspector summarizes filtering and available capacity.
Text (verbatim, render only these short Korean labels): "계약", "신규 제안", "모델 요구", "서버 요구", "기간", "보상", "검토".
```

### 계약 02 — 조건 상세

```text
Primary request: CONTRACTS system, state 2 of 3. Show one contract selected. The central card/detail area and right inspector expose a source-like evidence breakdown: required model stats, current stats, occupied server capacity, remaining capacity, projected income, duration, and exact reasons the contract is or is not feasible. Use small status chips and inline references.
Text (verbatim, render only these short Korean labels): "계약 검토", "요구 조건", "현재 상태", "사용 중", "남은 용량", "예상 수익", "가능".
```

### 계약 03 — 위험 확정

```text
Primary request: CONTRACTS system, state 3 of 3. Show the confirmation state for accepting a high-risk contract. A restrained amber risk summary calls out which capacity will become tight and the downside if requirements are missed; the rest of the UI stays calm and readable. Bottom command bar has explicit accept and back actions.
Text (verbatim, render only these short Korean labels): "계약 확정", "위험 요약", "서버 여유 8%", "실패 패널티", "계약 수락", "돌아가기".
```

### 직원 01 — 모집

```text
Primary request: EMPLOYEES system, state 1 of 3. The central canvas shows a recruiting roster of individual researcher candidate cards, each with portrait, 1-to-5 grade, research ability, wage, specialization, and remaining reroll time. Right inspector summarizes current headcount and payroll. Avoid a generic HR spreadsheet.
Text (verbatim, render only these short Korean labels): "연구원 모집", "등급", "연구 능력", "급여", "전문 분야", "리롤", "고용".
```

### 직원 02 — 개인 Inspector

```text
Primary request: EMPLOYEES system, state 2 of 3. Show the isometric miniature office as the central canvas with one individual researcher selected by a subtle outline. The right inspector shows portrait, grade, research ability, wage, specialization, current facility, and assigned seat. Bottom actions are management commands.
Text (verbatim, render only these short Korean labels): "직원 정보", "연구 능력", "급여", "배치 상태", "좌석 변경", "해고".
```

### 직원 03 — 좌석 할당

```text
Primary request: EMPLOYEES system, state 3 of 3. Show seat assignment mode in the isometric office: available research desk-chair sets receive soft cyan footprint highlights, occupied seats are muted, and an assignment preview line connects the selected employee card to one target seat. Right inspector explains the projected research delta before confirming.
Text (verbatim, render only these short Korean labels): "좌석 할당", "배치 가능", "사용 중", "연구력 +8", "할당", "취소".
```

### 서버랙 01 — 개요

```text
Primary request: SERVER RACK system, state 1 of 3. The central canvas shows the miniature server room with several rack towers as clean selectable objects. A compact rack list lives in the central edge, and the right inspector shows total rack units, used units, free units, power, and heat at a glance.
Text (verbatim, render only these short Korean labels): "서버랙", "전체 42U", "사용 28U", "여유 14U", "전력", "온도", "관리".
```

### 서버랙 02 — 설치

```text
Primary request: SERVER RACK system, state 2 of 3. Show a selected rack opened as a clean vertical unit map with numbered U slots in the central canvas. An inventory of server modules sits nearby, and the right inspector compares selected server size, compute gain, power cost, monthly cost, and remaining U before installation.
Text (verbatim, render only these short Korean labels): "서버 설치", "필요 4U", "연산력 +120", "전력 +18", "월 비용", "남은 10U", "설치".
```

### 서버랙 03 — 설치 불가

```text
Primary request: SERVER RACK system, state 3 of 3. Show a failed installation preview because the rack has insufficient contiguous U space and power headroom. Highlight only the blocked slots and power line in muted amber. Right inspector explains both constraints and suggests moving or removing a server. Bottom actions remain reversible.
Text (verbatim, render only these short Korean labels): "설치 불가", "연속 공간 부족", "전력 여유 부족", "서버 이동", "제거", "취소".
```

### 재정 01 — 월간 보고서

```text
Primary request: FINANCE system, state 1 of 3. The central canvas looks like a calm AI-generated monthly report document, not a wall of dashboard widgets. It contains a clear revenue-versus-expense summary, runway, cash flow trend, and a small expandable evidence list. Right inspector surfaces the biggest change and its cause.
Text (verbatim, render only these short Korean labels): "월간 재무 보고서", "수익", "비용", "현금 잔고", "생존 기간", "변동 원인", "상세 보기".
```

### 재정 02 — 대출 비교

```text
Primary request: FINANCE system, state 2 of 3. Show a loan and repayment comparison inside the report-style center: three compact financing options with principal, interest, monthly payment, maturity, and projected runway; selected option produces a before-versus-after cash forecast in the right inspector. Avoid stock-trading aesthetics.
Text (verbatim, render only these short Korean labels): "대출 비교", "원금", "이자", "월 상환", "만기", "생존 기간", "대출 실행".
```

### 재정 03 — 파산 위험

```text
Primary request: FINANCE system, state 3 of 3. Show an imminent bankruptcy warning state integrated into the monthly report. A restrained amber banner shows a clear countdown and the exact largest expense drivers; central content still shows actionable cost categories. Bottom bar presents pause-time management actions such as renegotiate, sell equipment, or take a loan.
Text (verbatim, render only these short Korean labels): "파산 위험", "남은 12일", "주요 원인", "임대료", "인건비", "장비 매각", "대출 검토".
```

### 튜토리얼 01 — 첫 단계

```text
Primary request: TUTORIAL system, state 1 of 3. Show the real isometric office screen with a lightweight first-run tutorial overlay, not a modal. Only the research navigation icon and research desk are softly spotlighted. A compact floating card explains the current goal, completion condition, step count, and skip action.
Text (verbatim, render only these short Korean labels): "시작 안내", "1 / 6", "연구 화면 열기", "진행 조건", "건너뛰기".
```

### 튜토리얼 02 — 다음 추천 행동

```text
Primary request: TUTORIAL system, state 2 of 3. Show an in-context next-action suggestion after the research screen is open. Use a small rounded command chip row near the bottom that resembles an AI assistant suggestion without being free text. Spotlight the available research node and show the condition that will complete the step.
Text (verbatim, render only these short Korean labels): "다음 추천 행동", "연구 선택", "연구 시작", "조건: 연구 시작", "건너뛰기".
```

### 튜토리얼 03 — 완료

```text
Primary request: TUTORIAL system, state 3 of 3. Show tutorial completion transitioning back to normal operation. The office canvas is fully visible; a small unobtrusive completion card confirms the learned actions and offers close or replay. Navigation and management controls are now normally enabled, with no full-screen celebration.
Text (verbatim, render only these short Korean labels): "시작 안내 완료", "핵심 운영을 익혔습니다", "닫기", "다시 보기".
```

## 검수 메모

- 21개 파일이 모두 생성되고 프로젝트 폴더에 저장되었다.
- 공통 레일, Canvas, Inspector와 Command Bar의 큰 구조는 전 샘플에서 유지되었다.
- 생성 이미지의 일부 텍스트와 수치는 임시 시안이므로 구현 데이터로 사용하지 않는다.
- 서비스 로고와 고유 상표를 프롬프트에서 금지했다.
- 결과물은 승인된 `assets/work/approved` 또는 런타임 에셋이 아니라 조사 문서용 시안이다.

## 변경 기록

- 2026-08-14: 내장 ImageGen에 사용한 공통 및 화면별 프롬프트 기록
