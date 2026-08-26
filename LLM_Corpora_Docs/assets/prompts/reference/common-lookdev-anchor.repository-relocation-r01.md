# Common Lookdev Anchor — 저장소 경로 이전 보정 r01

## 상태

`active path-only relocation overlay · material authority 값 변경 없음 · 2026-08-26`

이 문서는 `common-lookdev-anchor.md`의 저장소 통합 이후 현재 경로만 보정한다. 원본 브리프는 production authority 계보와 인수 기록이 잠근 SHA-256 `109D1C4CAC4ECE990C6205E9B94D2BF70238791908030321464D49593FE54CCC` 그대로 보존한다. 재질, 베벨, 카메라, 조명, alpha/shadow 계약과 승인 범위는 원본에서 변경하지 않는다.

## 현재 경로

아래 경로는 모두 `LLM_Corpora` 저장소 루트 기준이다.

- Production material authority: `LLM_Corpora_Docs/assets/work/approved/3d/common-lookdev-anchor/common-lookdev-anchor_r02c01.production-material-authority.yaml`
- Syntax correction approval: `LLM_Corpora_Docs/assets/work/approved/3d/common-lookdev-anchor/common-lookdev-anchor_r02c01.syntax-correction-approval.yaml`
- YAML 1.2 correction validation: `LLM_Corpora_Docs/assets/work/drafts/3d/common-lookdev-anchor/common-lookdev-anchor_r02c01.syntax-correction-validation.json`
- Canonical deterministic data: `LLM_Corpora_Docs/assets/work/drafts/3d/common-lookdev-anchor/common_lookdev_r2_data.py`
- Reference Blender scene: `LLM_Corpora_Docs/assets/work/drafts/3d/common-lookdev-anchor/common-lookdev-anchor_r02.blend`
- Scoped visual source approval: `LLM_Corpora_Docs/assets/work/approved/3d/common-lookdev-anchor/common-lookdev-anchor_r02.scoped-visual-approval.yaml`

원본 브리프의 “Docs는 Git 저장소로 관리되지 않는다”는 과거 상태 설명이며 현재에는 적용하지 않는다. 현재 문서와 구현은 하나의 `LLM_Corpora` Git 저장소에서 함께 관리한다.

## 현재 검증 명령

저장소 내부 어느 하위 경로에서 실행하더라도 Git 루트를 기준으로 문서 경로를 계산한다.

```powershell
$repo = (git rev-parse --show-toplevel).Trim()
$docs = Join-Path $repo 'LLM_Corpora_Docs'
Get-FileHash -Algorithm SHA256 -LiteralPath (Join-Path $docs 'assets/work/approved/3d/common-lookdev-anchor/common-lookdev-anchor_r02c01.production-material-authority.yaml')
Get-FileHash -Algorithm SHA256 -LiteralPath (Join-Path $docs 'assets/work/approved/3d/common-lookdev-anchor/common-lookdev-anchor_r02c01.syntax-correction-approval.yaml')
Get-Content -Raw -LiteralPath (Join-Path $docs 'assets/work/drafts/3d/common-lookdev-anchor/common-lookdev-anchor_r02c01.syntax-correction-validation.json') | ConvertFrom-Json | Select-Object status,passed,failed,total
```

새 소비자는 이 overlay의 현재 locator와 원본 브리프의 authority 계약을 함께 사용한다. 과거 provenance·handoff의 절대 경로나 원본 SHA를 일괄 수정하지 않는다.
