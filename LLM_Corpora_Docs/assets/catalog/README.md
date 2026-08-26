# 에셋 카탈로그

`assets.yaml`은 에셋의 ID, 제작 상태, 참조 리비전, 프롬프트와 파일 경로를 관리한다.

가구·시설은 Blender 장면을 구조·스케일·방향·피벗·재질·조명의 원본으로 사용한다. 카탈로그에는 같은 모델의 강체 방향 변환, 장면·메시 해시, 카메라와 자동 검증 결과, 개별 승인 범위를 함께 기록한다. Phaser 런타임 등록은 별도 승인된 투명 2D PNG에만 적용하며 `.blend`나 GLB를 실시간으로 로드하지 않는다.

ImageGen 결과와 기존 2D 승인 이미지는 콘셉트·디자인 의도·이력 참조로 보존한다. 공식 3D 원본과 충돌하는 위치·깊이·방향 좌표는 값을 삭제하지 않고 `superseded`로 명시한다.

## 상태 흐름

```text
planned -> draft -> review -> approved -> runtime
```

- `blocked`: 필수 기술 규격이나 앵커가 없어 제작할 수 없음
- `retired`: 더 이상 사용하지 않지만 이력을 위해 보존

## 개별 에셋 예시

아래는 스키마 사용 예시이며 실제 승인 데이터가 아니다.

```yaml
- id: furniture/research-desk-basic
  category: furniture
  status: planned
  content_id: null
  footprint: null
  orientation: null
  canvas: null
  origin: null
  references:
    - anchor/furniture
    - anchor/material
    - anchor/scale
  prompt: ../prompts/furniture/research-desk-basic.md
  approved_source: null
  runtime_file: null
  approved_revision: null
  source_scene: null
  rigid_transform: null
  validation: null
  approval_boundary: null
```
