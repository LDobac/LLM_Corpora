# C1 소파 2×2 연속 쿠션 수정 인계 R2

## 결과

- 후보 A의 steel-blue shell 재질 방향을 고정 입력으로 사용했다.
- 좌판 쿠션은 긴 한 개, 등받이 쿠션은 긴 한 개로 합쳤다.
- R1의 분리 쿠션 증거는 보존하고 R2 파일을 별도로 생성했다.
- C1 전체 시각 승인은 R2 형상 확인 전까지 `pending`이다.

## 검증 수치

- 자동 검증: `65/65 PASS`
- saved-scene 독립 검사: `18/18 PASS`
- 전용 R1+R2 회귀 테스트: `14/14 PASS`
- repeat-build 본체 PNG SHA-256: `8/8 일치`
- canonical mesh: `R1 11개 → R2 9개`; 감소분은 좌판·등받이 병합 각 1개뿐
- 연속 쿠션: 좌판 `1`, 등받이 `1`
- 논리 점유: o000/o090 모두 `[2,2]`
- 물리 bounds: min `[0.10,0.18,0.00] BU`, max `[1.90,1.82,1.56] BU`
- actual 1× opaque pixels: 양 방향 각 `8,209px`; partial alpha 각 `504px`
- 투명 모서리, zero-alpha RGB bleed, clipping: 모두 통과
- body baked shadow: 없음; S2 8-ring은 별도 overlay만 사용

## 절대 경로

- R1/R2 비교 시트: `C:\Workspace\LLM_Corpora_Docs\assets\work\review\3d\furniture\c1-sofa-2x2\sofa_c1-r02_A-continuous-seat-back_visual-gate.png`
- R2 기술 시트: `C:\Workspace\LLM_Corpora_Docs\assets\work\review\3d\furniture\c1-sofa-2x2\sofa_c1-r02_A-continuous_origin-depth-footprint-shadow.png`
- R2 greybox: `C:\Workspace\LLM_Corpora_Docs\assets\work\review\3d\furniture\c1-sofa-2x2\sofa_c1-r02_continuous-cushion-greybox.png`
- Blender: `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\furniture\c1-sofa-2x2\sofa_c1-r02_candidates.blend`
- validation: `C:\Workspace\LLM_Corpora_Docs\assets\work\validation\3d\furniture\c1-sofa-2x2\sofa_c1-r02.validation.json`
- provenance: `C:\Workspace\LLM_Corpora_Docs\assets\work\validation\3d\furniture\c1-sofa-2x2\sofa_c1-r02.provenance.sha256.json`

## 미승인 범위

- R2 연속 쿠션 형상의 최종 시각 승인
- stable catalog ID, catalog/runtime/Phaser 승격
- production fabric/material authority
- 최종 origin/depth/shadow 값
- 좌석 수·캐릭터 착석 규칙과 양산
