# C1 소파 2×2 시각 게이트 인계 R1

## 결과

- 상태: `자동 검증 통과 · 사용자 시각 승인 대기`
- 추천 후보: `A — steel-blue plastic shell / pale fabric proxy`
- 대안 후보: `B — graphite plastic shell / pale fabric proxy`
- stable catalog ID: `furniture/sofa-2x2-c1` 제안만 기록, 미확정
- 기존 research-seat / Bridge Bay / 시설 승인 원본, catalog, `src/`, runtime 변경 없음

## 검증 수치

- 전체 자동 검증: `85/85 PASS`
- saved-scene 독립 검사: `17/17 PASS`
- 전용 Python 회귀 테스트: `8/8 PASS`
- repeat-build 본체 렌더 SHA-256: `12/12 일치`
- canonical mesh: `11/11`, scene/metadata/manifest hash 일치
- 논리 점유: `o000 [2,2]`, `o090 [2,2]`
- 물리 bounds: min `[0.10,0.18,0.00] BU`, max `[1.90,1.82,1.56] BU`
- o090: root `-90°`, 공식 `(y,2-x,z)`, pivot `[1,1,0]`, 수동 화면 offset `[0,0]`
- 카메라/캔버스: 2:1 ortho, 4× `1024×820`, 1× `256×205`, 타일 `64×32`, 캐릭터 기준 `80px`
- B3: `0.042 BU`, 승인 범위 `0.040–0.060 BU`
- 투명 검증: 모든 12개 PNG 네 모서리 alpha `0`, zero-alpha RGB bleed `0px`, clipping `0`
- actual 1× opaque pixels: 양 방향 각 `8,209px`; partial alpha 각 `504px`
- shadow: body baked floor/contact shadow `0`; S2 `8-ring`은 engine-separate 진단 overlay에만 표시

## 비교 이미지 절대 경로

- A/B 최종 시각 게이트: `C:\Workspace\LLM_Corpora_Docs\assets\work\review\3d\furniture\c1-sofa-2x2\sofa_c1-r01_A-B-visual-gate.png`
- 추천 A 기술 시트: `C:\Workspace\LLM_Corpora_Docs\assets\work\review\3d\furniture\c1-sofa-2x2\sofa_c1-r01_A-recommended_origin-depth-footprint-shadow.png`
- greybox 구조 시트: `C:\Workspace\LLM_Corpora_Docs\assets\work\review\3d\furniture\c1-sofa-2x2\sofa_c1-r01_greybox-structure-gate.png`

## 재현·검증 원본

- Blender 장면: `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\furniture\c1-sofa-2x2\sofa_c1-r01_candidates.blend`
- metadata: `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\furniture\c1-sofa-2x2\sofa_c1-r01.metadata.json`
- validation: `C:\Workspace\LLM_Corpora_Docs\assets\work\validation\3d\furniture\c1-sofa-2x2\sofa_c1-r01.validation.json`
- provenance: `C:\Workspace\LLM_Corpora_Docs\assets\work\validation\3d\furniture\c1-sofa-2x2\sofa_c1-r01.provenance.sha256.json`
- 실행 브리프: `C:\Workspace\LLM_Corpora_Docs\assets\work\prompts\3d\furniture\c1-sofa-2x2\c1-sofa-2x2_execution-brief_r01.md`

## 추천 근거

A는 actual 1×에서 steel-blue shell, pale cushion proxy, metal plinth의 세 단계가 유지되고 팔걸이·등받이·좌/우 쿠션 경계가 읽힌다. B는 차가운 공용 팔레트에는 맞지만 graphite shell 내부 경계가 1×에서 더 쉽게 합쳐진다. 두 후보 모두 같은 canonical geometry이므로 선택은 재질 위계에만 영향을 준다.

## 미승인 범위

- stable catalog ID 확정
- catalog 승격, runtime package/registration, Phaser 연결
- R2 또는 C1의 전역 production material authority
- fabric production preset 확정
- 최종 origin/depth/shadow 값 승인
- 좌석 수, 캐릭터 착석·attachment·상호작용 규칙
- 양산과 파생 색상 변형

사용자 시각 승인 전 위 항목을 진행하지 않는다.
