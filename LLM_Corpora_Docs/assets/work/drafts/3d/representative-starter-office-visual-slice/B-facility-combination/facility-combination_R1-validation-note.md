# 작업 B — 시설 조합 검증 R1

## 판정

- 시설 조합 design-anchor gate: `PASS`
- Blocking: 없음
- 사용자 대표 슬라이스 최종 승인: 상위 통합 시각 게이트 대기
- 전체 production/runtime gate: `NO-GO` 유지
- 이 컷어웨이는 design-slice 검증용이다. canonical production pixel/runtime 계약을 새로 승인하거나 기존 authority를 변경하지 않는다.

## 권위 입력

- Master handoff: `C:\Workspace\LLM_Corpora_Docs\assets\work\preproduction-calibration\production-gate-master-handoff_2026-08-16.md`
  - SHA-256 `1235BAB8828C7FBCF403A757E8803FAFE4C442299484C864BDECFD9340EEEA02`
- 기준 main commit: `9182ad9e6097efe89f0bba9c8c21287b11f8b972`
- canonical common R2 authority: `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\3d\common-lookdev-anchor\common-lookdev-anchor_r02c01.production-material-authority.yaml`
  - SHA-256 `6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928`
- C4-A floor B approval: `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\3d\facilities\c4-starter-office-anchors\c4-a-floor\facility-floor_c4a-r01_B.scoped-visual-approval.yaml`
  - SHA-256 `244C61728B19F93E0CD8B8F8FE677D3185D9456E9B699B20892AD69A768BEF10`
- C4-B wall W1 approval: `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\3d\facilities\c4-starter-office-anchors\c4-b-straight-wall\facility-wall_c4b-r01_W1.scoped-visual-approval.yaml`
  - SHA-256 `757673BA8A939CBB9D1FEF8E7CBE71B8CDFD85DB556B65B91297F5398A1F3726`
- C4-C inner corner K2 approval: `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\3d\facilities\c4-starter-office-anchors\c4-c-inner-corner\facility-corner_c4c-r01_K2.scoped-visual-approval.yaml`
  - SHA-256 `1373D2B70DDD14A71ED6E41C3CF1B87A2E5D9F7210AD4878DB8995744C0D27F9`
- C4-P1 recommended set approval: `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\3d\facilities\c4-starter-office-anchors\c4-p1-production-readiness-gate\facility-readiness_c4p1-r01_recommended-set.scoped-visual-approval.yaml`
  - SHA-256 `9C06AC916C8AC41167294571E8AE608D937F57F69CCC4DB48D11D5786FBDA690`
- C4-P2 package index: `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\facilities\c4-starter-office-anchors\c4-p2-production-package-candidate\production-package\public\assets\runtime\facility\starter-office\c4p2-r01p01.index.json`
  - SHA-256 `3606D8B65E3E950DC8762E84B2A32340206FADAFBF00F16831CC484387A0ACDC`
- C4-P2 r01p02 authority pointer sync manifest: `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\facilities\c4-starter-office-anchors\c4-p2-production-package-candidate\authority-pointer-sync\c4p2-r01p02\facility-package_c4p2-r01p02.authority-pointer-sync-manifest.json`
  - SHA-256 `2521571C690002C61B3B4A0B7778855893B56C7EE59D5A59375101C7D14976CF`

과거 `2D1D289B...F115` common material record는 historical evidence일 뿐 사용하지 않았다.

## 사용한 원본

- C4-P1 common-R2 facility/module source: `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\facilities\c4-starter-office-anchors\c4-p1-production-readiness-gate\facility-readiness_c4p1-r01.blend`
  - SHA-256 `BFE373B7AE8EF0A5E5E59CAB9E9E44DBAAAE1C753FDE090CB8AA9866D638654D`
- W1 source: `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\facilities\c4-starter-office-anchors\c4-b-straight-wall\facility-wall_c4b-r01_candidates.blend`
  - SHA-256 `B0A378C1C80009E9909E2B86E2FB742BEBE6B5196FF9021F9880DC840A321D60`
- K2 source: `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\facilities\c4-starter-office-anchors\c4-c-inner-corner\facility-corner_c4c-r01_candidates.blend`
  - SHA-256 `4F3E17C1FD070EA14358B7CBFA25367DD2D50A658A6E203600A7BEC7564E3B03`

빌드 전후 위 원본과 authority hash는 동일하다. 승인 원본은 수정하지 않았다.

## 최종 산출물

- Blender R1: `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\representative-starter-office-visual-slice\B-facility-combination\facility-combination_c4-design-slice_R1.blend`
  - SHA-256 `EF6DCC5DEFC9D92441FCBF62157825A45E328D7117F1444C5202B94253C9D9C7`
- 직접 비교 시트: `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\representative-starter-office-visual-slice\B-facility-combination\renders\facility-combination_c4-design-slice_R1_direct-comparison-sheet.png`
  - SHA-256 `4559EF83DF97DE6DD7160B2A2DDCE124E3761D0A46F467D0BF87CFD115B292D8`
- 배치 데이터: `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\representative-starter-office-visual-slice\B-facility-combination\data\facility-combination_c4-design-slice_R1.layout.json`
  - SHA-256 `6D1145CCB7B4443C2790B4E22881F77421C61F8FCA591E02E0F0E09F31B20FF6`
- 렌더/소스 manifest: `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\representative-starter-office-visual-slice\B-facility-combination\data\facility-combination_c4-design-slice_R1.manifest.json`
  - SHA-256 `1033F172A36478071E5A831DAA0BD6D3C974D4159381F93986DC034E63C42217`
- 검증 결과: `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\representative-starter-office-visual-slice\B-facility-combination\data\facility-combination_c4-design-slice_R1.validation.json`
  - SHA-256 `6EF1B4A8340239E79C945C8B7275110577EB5162DDACEB3BD504EB6C011D3ABB`, `45/45 PASS`

`renders` 폴더에는 full-wall, cutaway, footprint overlay, origin/depth/order overlay의 R1 4x와 actual 1x가 각각 있다. R0 렌더와 Blender도 비교 이력으로 보존했다.

## 배치와 동결 규칙

- 4×4 floor B grid, 64×32 actual 1x basis
- common fixed orthographic isometric 2:1 camera, orthographic scale `5.65685424949238`
- full wall과 cutaway에 동일 D1/N1/K2/E1/CAP1 rigid copies 사용
- D1은 닫힌 고정 시각 모듈이며 state/interaction 없음
- far wall → interior review probe → front wall 순서
- cutaway는 일반 front W1 3칸만 `1.62 BU → 0.46 BU`
- D1/N1/K2/E1/CAP1은 cutaway에서도 원래 full height 유지
- floor는 base-surface 별도이며 baked shadow/S2 없음
- T자/십자 접합 없음
- runtime/catalog/Phaser/SaveData/src 변경 없음

## R0 → R1

R0 actual 1x에서는 일반 front W1 변화가 화면 가장자리와 full-height 예외 모듈 뒤에 묻혀 full/cut 차이가 즉시 읽히지 않는 제출물 Blocking이 있었다.

R1은 승인 geometry/material을 바꾸지 않고 다음 배치·프레이밍 문제만 보정했다.

- ordinary front W1 3칸을 near vertical edge에서 near horizontal edge로 rigid reposition
- E1과 CAP1을 front W1 양 끝으로 rigid reposition
- W1 source pivot 평가를 바로잡아 far/right W1과 K2의 반 타일 이격 제거
- 새 형상, 새 재질, 새 anchor, R2 장면은 만들지 않음

R1 full-vs-cutaway actual 1x diff는 `8,399 px`, 전체의 `10.67%`다. 직접 비교 시트의 동일한 주황 bbox가 이 영역을 표시한다.

## 문제 분류

### Blocking

- 없음. R0의 front W1 식별 문제는 R1 배치 보정과 직접 비교 시트로 해소했다.

### Fine-tuning

- 실제 게임 장면에서 far/right wall의 화면 가장자리 여백 재확인
- overlay text의 actual 1x 가독성은 진단 시트 수준이므로 최종 UI 스타일과 분리
- 작은 벽 이음 luma, 미세 bevel, 미세 shadow falloff
- 특수 full-height 모듈이 특정 프레이밍에서 만드는 국소 가림

### Deferred

- canonical `FacilityVisualTopology`
- pixel-authoritative W1 cutaway production representation/deterministic runtime derivation contract
- K2 segmented parts와 복수 anchor/occlusion runtime contract
- T자·십자 접합
- 문 개폐/handedness/interaction
- engine S2/contact shadow
- production material assignment authority
- Phaser loader/renderer, catalog/runtime registration, SaveData, gameplay state

## 주의

source thread ID와 worktree 경로는 추적 정보일 뿐 권위가 아니다. 판정에는 위 canonical 경로, SHA-256, 승인 상태, main commit만 사용한다.
