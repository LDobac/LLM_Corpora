# C0 runtime package contract 결정안 — 사용자 승인 대기

- 문서 상태: `draft-decision-package / not-authority / not-approved`
- 작성일: 2026-08-15
- source thread: `01a000e7-80e4-7642-824b-ac56010ad046`
- 대상 package: `furniture/research-seat.c0-r02t01-r2`
- 범위: B1~B7을 해소할 단일 계약 결정안
- 비범위: 코드 구현, main 통합, production asset 복사, 기존 PNG·metadata·approval 수정

이 문서는 사용자 선택을 받기 위한 초안이다. 승인 전에는 `assets/runtime`, `catalog/assets.yaml`, BootScene, OfficeScene, parser 또는 production source-of-truth로 사용할 수 없다.

## 1. 확인한 현재 제약

Phaser 4.2.1 공식 skill과 설치 소스를 대조했다.

- `BootScene.preload()`에서 `this.load.image(key, url)`와 `this.load.json(key, url)`을 큐에 넣으면 `create()` 전에 완료된다.
- texture cache key는 타입 안에서 case-sensitive이고 중복 key는 교체되지 않고 무시될 수 있다. 따라서 같은 key에 다른 bytes를 재사용하면 안 된다.
- URL과 cache key는 별개다. `baseURL + path + filename`은 browser URL을 만들고 prefix는 key만 바꾼다.
- 정적 가구는 animation이 없으므로 Phaser `Image`가 `Sprite`보다 작은 API 표면을 가진다. 향후 adapter 명칭이 Sprite여도 실제 Game Object 권장형은 `Phaser.GameObjects.Image`다.
- `setDisplayOrigin(x, y)`는 native texture pixel origin을, `setScale()`은 표시 배율을 지정한다.
- `setDepth()`는 Scene에 stable depth sort를 예약한다. Phaser 4.2.1 `DisplayList`와 `Layer`는 `_depth` 오름차순 stable sort를 사용한다.
- Phaser 4 Blur filter는 `enableFilters()`와 `filters.*.addBlur()`로 사용할 수 있지만 WebGL-only다. Canvas와 WebGL의 동일 결과를 계약하려면 filter가 기본 구현이 될 수 없다.
- 현재 OfficeScene은 floor → `origin.x + origin.y` 오름차순 placed item → researcher → placement preview 순서로 다시 그린다. 동일 합계의 명시적 tie-break와 pixel depth anchor는 아직 없다.

## 2. 사용자 결정은 세 묶음만 필요하다

| 결정 묶음 | 포함 항목 | 권장 기본값 | 영향 |
| --- | --- | --- | --- |
| A. 식별·해상도 | key/URL grammar, 1x/2x, master, cache | revisioned exact key + 1x 기본, 명시적 quality tier만 2x | BootScene, 배포 경로, texture memory, origin/hit 변환 |
| B. 가림·그림자 | depth anchor, layer band, tie-break, shadow renderer/tolerance | pixel-anchor Y + stable tuple, renderer-common 8-ring ellipse | OfficeScene adapter, 가림, shadow golden/browser test |
| C. 스키마·승인 | normative schema, unknown fields, fallback, hash lock | strict schema, production fail-closed, detached acceptance record | parser, CI, promotion, rollback |

승인 요청은 문서 마지막의 세 질문으로 축약한다.

## 3. 결정 A — key, URL, resolution

### 3.1 권장 exact texture-key grammar

```text
llm.asset::<stable-asset-id>::<package-revision>::<orientation>::<resolution>
```

정규식:

```regex
^llm\.asset::[a-z0-9]+(?:/[a-z0-9][a-z0-9-]*)+::[a-z0-9][a-z0-9-]*::o(?:000|090|180|270)::(?:1x|2x)$
```

규칙:

- stable asset ID는 기존 catalog ID를 그대로 사용한다. C0는 `furniture/research-seat`이다.
- package revision은 bytes와 계약을 함께 고정하는 immutable revision이다. C0는 `c0-r02t01`이다.
- orientation은 `o000`, `o090`, `o180`, `o270` enum이다. 이 package는 `o000`, `o090`만 제공한다.
- resolution은 `1x`, `2x` enum이다. `master-4x`는 texture key를 만들지 않는다.
- 대소문자, separator, zero padding을 정규화하지 않는다. 문법과 다르면 validation FAIL이다.
- stable alias key, 예: `furniture/research-seat`, 는 texture cache에 만들지 않는다. alias가 필요하면 catalog가 accepted revision을 가리키고 texture key는 항상 revisioned key를 쓴다.

C0 exact keys:

```text
llm.asset::furniture/research-seat::c0-r02t01::o000::1x
llm.asset::furniture/research-seat::c0-r02t01::o000::2x
llm.asset::furniture/research-seat::c0-r02t01::o090::1x
llm.asset::furniture/research-seat::c0-r02t01::o090::2x
```

### 3.2 provenance path와 browser URL 분리

Authoring provenance는 운영체제 절대 경로와 SHA-256을 보존할 수 있지만 Phaser Loader에 전달하지 않는다.

```text
authoring provenance path
C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\runtime\furniture\research-seat\c0-r02t01\...

package-relative URL
furniture/research-seat/c0-r02t01/furniture_research-seat_o000_c0-r02t01_1x.png

browser public URL
/assets/runtime/furniture/research-seat/c0-r02t01/furniture_research-seat_o000_c0-r02t01_1x.png
```

URL grammar:

```text
/assets/runtime/<stable-asset-id>/<package-revision>/<file-name>
```

제약:

- URL은 `/assets/runtime/`로 시작하고 `/`, lowercase ASCII, 숫자, `-`, `_`, `.`만 사용한다.
- drive letter, backslash, `..`, query string, fragment, 외부 origin은 금지한다.
- file name은 orientation, package revision, resolution을 포함한다.
- manifest의 authoring path는 provenance-only이고 public URL과 같은 필드에 저장하지 않는다.

C0 exact URLs:

```text
/assets/runtime/furniture/research-seat/c0-r02t01/furniture_research-seat_o000_c0-r02t01_1x.png
/assets/runtime/furniture/research-seat/c0-r02t01/furniture_research-seat_o000_c0-r02t01_2x.png
/assets/runtime/furniture/research-seat/c0-r02t01/furniture_research-seat_o090_c0-r02t01_1x.png
/assets/runtime/furniture/research-seat/c0-r02t01/furniture_research-seat_o090_c0-r02t01_2x.png
```

### 3.3 rename, collision, cache invalidation

- accepted revision의 key, URL, file name 또는 bytes는 immutable이다.
- 동일 texture key에 다른 URL 또는 SHA-256이 나오면 production validation은 즉시 실패한다.
- 동일 URL에 다른 bytes를 덮어쓰지 않는다. 어떤 locked bytes가 바뀌어도 새 package revision을 발급한다.
- rename도 runtime identity 변경이므로 새 revision이다.
- CDN 또는 정적 서버는 accepted revision 파일에 `Cache-Control: public, max-age=31536000, immutable`을 사용할 수 있다.
- rollback은 이전 accepted revision의 catalog pointer를 복구한다. 기존 revision 파일을 덮어쓰지 않는다.

### 3.4 resolution 선택지

| 선택지 | 동작 | 장점 | 비용·위험 |
| --- | --- | --- | --- |
| A1. 1x-only | 1x만 preload, scale 1 | 가장 단순, 메모리 최소, 64×32와 직접 일치 | 확대 zoom에서 texture 확대가 보일 수 있음 |
| A2. 2x-only | 2x만 preload, scale 0.5 | 확대·고밀도 화면 여유 | texture memory 약 4배, 좌표 변환 필수 |
| A3. 1x 기본 + boot quality tier 2x | 기본은 1x, 명시적 `assetResolution=2x`에서만 2x | 기본 안정성과 선택적 품질을 함께 확보 | 두 representation 테스트 필요 |

권장안은 **A3**다. 초기값은 `1x`이고, 2x는 DPR이나 camera zoom을 직접 읽어 자동 교체하지 않고 게임 시작 시 명시적으로 선택한 품질 tier에서만 사용한다. 실행 중 texture swap은 이번 C0 범위에서 금지한다.

### 3.5 logical 1x coordinate 공식

모든 metadata 좌표는 `logical 1x pixel`로 고정한다. representation 배율을 `r ∈ {1,2}`라 하면:

```text
nativeCanvas(r) = canvas1x * r
nativeOrigin(r) = origin1x * r
nativeHitPolygon(r) = hitPolygon1x * r
nativeOpaqueBounds(r) = opaqueBounds1x * r
image.setDisplayOrigin(nativeOrigin.x, nativeOrigin.y)
image.setScale(1 / r)
displayedLocalPoint = (nativePoint - nativeOrigin) / r
```

shadow center, radius, soft radius와 world depth anchor offset은 이미 logical 1x 단위이므로 representation과 무관하다.

- camera zoom은 world camera 배율이다.
- renderer resolution 또는 devicePixelRatio는 backbuffer 품질이다.
- asset resolution은 texture source density다.
- 셋을 서로 곱해 metadata를 다시 해석하지 않는다.
- `master-4x`는 재현·축소·검증 전용이며 runtime manifest, public copy, preload에서 금지한다.

## 4. 결정 B — depth와 shadow

### 4.1 depth 선택지

| 선택지 | primary depth | 현재 동작 보존 | 실제 접점 반영 | 평가 |
| --- | --- | --- | --- | --- |
| D1 | `origin.x + origin.y` | 가장 높음 | 없음 | 기존 placeholder 호환용 |
| D2 | absolute pixel depth anchor Y | item 순서의 큰 방향은 유지 | 있음 | 권장 |
| D3 | 모든 종류를 한 world-depth band에서 anchor Y 정렬 | character까지 물리 가림 | 있음 | 현재 researcher-always-on-top 동작 변경 |

권장안은 **D2**다. facility/furniture/character band는 현재 큰 draw order를 유지하고 각 band 내부에서 pixel depth anchor로 정렬한다.

### 4.2 sprite placement와 world depth anchor 공식

배치 grid origin을 `G=(gx,gy)`, floor screen origin을 `F=(fx,fy)`, metadata의 1x origin을 `O=(ox,oy)`, 1x depth anchor를 `A=(ax,ay)`라 한다.

```text
P.x = fx + (gx - gy) * 32
P.y = fy + (gx + gy) * 16

Image position = P
Image display origin = O * r
Image scale = 1 / r

worldDepthAnchor.x = P.x + (A.x - O.x)
worldDepthAnchor.y = P.y + (A.y - O.y)
```

origin이나 depth anchor를 normalized fraction으로 반올림하지 않는다. Phaser에는 native pixel 값으로 `setDisplayOrigin`한다.

### 4.3 layer band와 deterministic tie-break

권장 Scene display 계층:

| band | Phaser Layer depth | 내부 순서 |
| --- | ---: | --- |
| floor | 0 | tile draw order |
| facility-shadow | 90 | facility body와 같은 depth tuple |
| facility | 100 | depth tuple |
| furniture-shadow | 190 | furniture body와 같은 depth tuple |
| furniture | 200 | depth tuple |
| character-shadow | 290 | character body와 같은 depth tuple |
| character | 300 | depth tuple |
| selection/placement preview | 400 | interaction order |

각 Phaser Layer 안에서 다음 tuple 오름차순으로 객체를 먼저 정렬한 뒤 추가한다.

```text
depthTuple = (
  round(worldDepthAnchor.y * 1024),
  round(worldDepthAnchor.x * 1024),
  stableInstanceId UTF-8 lexical ascending
)
```

Game Object depth에는 첫 번째 값 `round(y * 1024)`를 사용한다. 동일 depth에서 Phaser stable sort가 사전 정렬된 x와 stable ID 순서를 보존한다. shadow layer에는 대응 body와 같은 tuple을 쓴다.

이 규칙은 현재의 `origin.x + origin.y` 오름차순과 같은 y 진행 방향을 유지하면서, 동일 행을 deterministic하게 만들고 실제 접점을 반영한다. D3가 별도 승인되기 전에는 character가 furniture 뒤로 들어가지 않는다.

### 4.4 C0 2×2 예시

OfficeScene의 `F=[525,150]`, 배치 `G=[0,0]`을 사용한다.

```text
o000:
O=[128.000031,110.015120]
A=[144.640045,111.295122]
A-O=[16.640014,1.280002]
P=[525,150]
worldDepthAnchor=[541.640014,151.280002]
depthYQ=154910

o090:
O=[128.000015,110.015114]
A=[123.200027,102.175122]
A-O=[-4.799988,-7.839992]
P=[525,150]
worldDepthAnchor=[520.200012,142.160008]
depthYQ=145572
```

같은 2×2 item을 `G=[2,1]`에 두면 `P=[557,198]`이다.

```text
o000 worldDepthAnchor=[573.640014,199.280002]
o090 worldDepthAnchor=[552.200012,190.160008]
```

footprint가 2×2라는 사실은 placement validity와 preview polygon을 결정하고, sprite의 pixel depth anchor 공식은 방향별 metadata를 사용한다. 방향 전환 때 수동 screen offset을 추가하지 않는다.

### 4.5 shadow 선택지

| 선택지 | 방식 | Phaser 4 지원 | 재현성 | 평가 |
| --- | --- | --- | --- | --- |
| S1 | 별도 pre-rendered shadow PNG | Image loader | 가장 높음 | package 파일 증가, 현 C0에 없음 |
| S2 | Graphics의 중첩 ellipse | Canvas/WebGL 공통 | tolerance 내 결정 가능 | 권장 |
| S3 | ellipse + Phaser Blur filter | WebGL-only | GPU·renderer 차이 | 기본 금지, 실험 tier만 가능 |

권장안은 **S2**다.

### 4.6 normative shadow rendering

metadata 단위:

- `center_pixels_1x`: body canvas top-left 기준 logical 1x 좌표
- `radius_pixels_1x`: blur 전 core ellipse의 x/y radius, logical 1x px
- `soft_radius_pixels_1x`: core 바깥쪽으로 확장되는 falloff 폭, logical 1x px
- `alpha`: core 중심의 목표 composite alpha
- `color_srgb`: 권장 `#0B1722`
- `blend_mode`: `normal-source-over`
- `ring_count`: 권장 `8`

body의 world placement가 `P`, origin이 `O`일 때 shadow center:

```text
shadowWorldCenter = P + (shadowCenter1x - O)
```

8-ring 근사:

```text
N = 8
p = 1 - (1 - alpha)^(1/N)
for i = 0 .. N-1, outer to inner:
  t = i / (N - 1)
  ringRadiusX = radiusX + softRadius * (1 - t)
  ringRadiusY = radiusY + softRadius * (1 - t)
  draw filled ellipse(color_srgb, alpha=p, blend=NORMAL)
```

모든 ring이 겹치는 core의 composite alpha는 정확히 metadata `alpha`에 수렴한다. falloff는 core 바깥에서 8단계 source-over로 감소한다. shadow는 해당 kind의 shadow band에, 모든 body보다 먼저 그린다. 본체 PNG에는 shadow를 굽지 않는다.

승인된 overlay는 ellipse 외곽선 진단 시트이며 실제 blur/composite golden이 아니다. 따라서 overlay와 pixel-exact 일치를 요구하지 않는다. 사용자 승인 후 별도의 runtime shadow golden을 만들고 다음 tolerance를 적용한다.

| 항목 | 허용치 |
| --- | ---: |
| metadata center/radius 적용 오차 | 각 축 `≤ 0.25 logical px` |
| alpha>1/255 bounds | golden 대비 각 변 `≤ 1 px` |
| peak alpha | `±0.02` |
| alpha MAE | `≤ 3/255` |
| alpha 95-percentile absolute error | `≤ 8/255` |
| outer ellipse + 1px 밖 alpha | `≤ 1/255` |

renderer별 screenshot은 같은 1x world camera와 투명 test surface에서 비교한다. camera zoom screenshot으로 shadow metadata를 재측정하지 않는다.

## 5. 결정 C — normative schema, failure, acceptance

### 5.1 schema 정책

- schema version은 SemVer 문자열 `1.0.0`이다.
- root와 모든 계약 object는 기본적으로 `additionalProperties: false`다.
- 확장 필드는 선택적 `extensions` object 안에서만 허용한다. extension key는 reverse-DNS 또는 조직 prefix를 쓴다.
- required field 추가, 타입·enum·단위·좌표 공간·key grammar 변경은 major breaking change다.
- optional extension 또는 validation annotation 추가는 minor다. old parser가 새 minor를 모르면 production에서 fail-closed하며 parser가 해당 minor를 등록한 뒤 수용한다.
- 오탈자 설명 변경처럼 bytes 의미가 없는 schema 문서 변경은 patch다. 이미 accepted package가 고정한 schema hash는 바꾸지 않는다.
- 수치 단위는 별도 표기가 없으면 logical 1x pixel이다. world 값은 `BU`, grid는 tile 단위다.
- coordinate comparison tolerance는 pixel float `1e-5`, Blender/world `1e-6 BU`, 정수 dimensions/bounds/hash는 exact다.

### 5.2 machine-readable JSON Schema draft

아래 bundle은 manifest, orientation metadata, acceptance record의 규범 초안이다. sample이 schema를 만드는 것이 아니라 이 schema가 C0 example을 검증한다.

```json schema-bundle
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "urn:llm-corpora:runtime-package-contract:1.0.0",
  "title": "LLM Corpora Runtime Package Contract",
  "oneOf": [
    { "$ref": "#/$defs/manifest" },
    { "$ref": "#/$defs/metadata" },
    { "$ref": "#/$defs/acceptance" }
  ],
  "$defs": {
    "sha256": { "type": "string", "pattern": "^[A-F0-9]{64}$" },
    "assetId": { "type": "string", "pattern": "^[a-z0-9]+(?:/[a-z0-9][a-z0-9-]*)+$" },
    "revision": { "type": "string", "pattern": "^[a-z0-9][a-z0-9-]*$" },
    "orientation": { "enum": ["o000", "o090", "o180", "o270"] },
    "resolution": { "enum": ["1x", "2x"] },
    "vec2": {
      "type": "array", "items": { "type": "number" }, "minItems": 2, "maxItems": 2
    },
    "ivec2": {
      "type": "array", "items": { "type": "integer", "minimum": 1 }, "minItems": 2, "maxItems": 2
    },
    "bounds": {
      "type": "object", "additionalProperties": false,
      "required": ["x", "y", "width", "height"],
      "properties": {
        "x": { "type": "integer", "minimum": 0 },
        "y": { "type": "integer", "minimum": 0 },
        "width": { "type": "integer", "minimum": 1 },
        "height": { "type": "integer", "minimum": 1 }
      }
    },
    "representation": {
      "type": "object", "additionalProperties": false,
      "required": ["resolution", "pixel_scale", "texture_key", "public_url", "sha256", "dimensions"],
      "properties": {
        "resolution": { "$ref": "#/$defs/resolution" },
        "pixel_scale": { "enum": [1, 2] },
        "texture_key": {
          "type": "string",
          "pattern": "^llm\\.asset::[a-z0-9]+(?:/[a-z0-9][a-z0-9-]*)+::[a-z0-9][a-z0-9-]*::o(?:000|090|180|270)::(?:1x|2x)$"
        },
        "public_url": {
          "type": "string",
          "pattern": "^/assets/runtime/[a-z0-9/_\\.-]+$"
        },
        "sha256": { "$ref": "#/$defs/sha256" },
        "dimensions": { "$ref": "#/$defs/ivec2" }
      }
    },
    "manifestOrientation": {
      "type": "object", "additionalProperties": false,
      "required": ["orientation", "metadata_public_url", "representations"],
      "properties": {
        "orientation": { "$ref": "#/$defs/orientation" },
        "metadata_public_url": { "type": "string", "pattern": "^/assets/runtime/[a-z0-9/_\\.-]+\\.json$" },
        "representations": {
          "type": "array", "minItems": 2, "maxItems": 2,
          "items": { "$ref": "#/$defs/representation" }
        }
      }
    },
    "manifest": {
      "type": "object", "additionalProperties": false,
      "required": ["schema_version", "record_type", "stable_asset_id", "package_revision", "candidate_key", "status", "logical_pixel_unit", "tile_basis_1x", "default_resolution", "master_runtime_allowed", "orientations", "authoring_provenance"],
      "properties": {
        "schema_version": { "const": "1.0.0" },
        "record_type": { "const": "runtime-package-manifest" },
        "stable_asset_id": { "$ref": "#/$defs/assetId" },
        "package_revision": { "$ref": "#/$defs/revision" },
        "candidate_key": { "type": "string", "minLength": 1 },
        "status": { "enum": ["acceptance-pending", "accepted"] },
        "logical_pixel_unit": { "const": "1x-pixel" },
        "tile_basis_1x": { "const": [64, 32] },
        "default_resolution": { "$ref": "#/$defs/resolution" },
        "master_runtime_allowed": { "const": false },
        "orientations": {
          "type": "array", "minItems": 1, "uniqueItems": true,
          "items": { "$ref": "#/$defs/manifestOrientation" }
        },
        "authoring_provenance": {
          "type": "object", "additionalProperties": false,
          "required": ["path", "sha256"],
          "properties": { "path": { "type": "string", "minLength": 1 }, "sha256": { "$ref": "#/$defs/sha256" } }
        },
        "extensions": { "type": "object" }
      }
    },
    "shadow": {
      "type": "object", "additionalProperties": false,
      "required": ["enabled", "shape", "center_pixels_1x", "radius_pixels_1x", "soft_radius_pixels_1x", "alpha", "color_srgb", "blend_mode", "ring_count", "baked_into_body_png"],
      "properties": {
        "enabled": { "type": "boolean" },
        "shape": { "const": "ellipse" },
        "center_pixels_1x": { "$ref": "#/$defs/vec2" },
        "radius_pixels_1x": { "$ref": "#/$defs/vec2" },
        "soft_radius_pixels_1x": { "type": "number", "minimum": 0 },
        "alpha": { "type": "number", "minimum": 0, "maximum": 1 },
        "color_srgb": { "type": "string", "pattern": "^#[0-9A-F]{6}$" },
        "blend_mode": { "const": "normal-source-over" },
        "ring_count": { "type": "integer", "minimum": 1, "maximum": 32 },
        "baked_into_body_png": { "const": false }
      }
    },
    "metadata": {
      "type": "object", "additionalProperties": false,
      "required": ["schema_version", "record_type", "stable_asset_id", "package_revision", "candidate_key", "orientation", "logical_footprint", "canvas_pixels_1x", "pixel_authoritative_origin_1x", "runtime_footprint_polygon_1x", "ground_contact", "alpha_geometry", "depth_anchor", "shadow", "axis_mapping", "source_metadata"],
      "properties": {
        "schema_version": { "const": "1.0.0" },
        "record_type": { "const": "runtime-orientation-metadata" },
        "stable_asset_id": { "$ref": "#/$defs/assetId" },
        "package_revision": { "$ref": "#/$defs/revision" },
        "candidate_key": { "type": "string", "minLength": 1 },
        "orientation": { "$ref": "#/$defs/orientation" },
        "logical_footprint": { "$ref": "#/$defs/ivec2" },
        "canvas_pixels_1x": { "$ref": "#/$defs/ivec2" },
        "pixel_authoritative_origin_1x": { "$ref": "#/$defs/vec2" },
        "runtime_footprint_polygon_1x": {
          "type": "array", "minItems": 4, "maxItems": 4, "items": { "$ref": "#/$defs/vec2" }
        },
        "ground_contact": {
          "type": "object", "additionalProperties": false,
          "required": ["plane_z_bu", "footprint_center_pixels_1x", "physical_support_count", "all_supports_inside_footprint"],
          "properties": {
            "plane_z_bu": { "const": 0 },
            "footprint_center_pixels_1x": { "$ref": "#/$defs/vec2" },
            "physical_support_count": { "type": "integer", "minimum": 1 },
            "all_supports_inside_footprint": { "const": true }
          }
        },
        "alpha_geometry": {
          "type": "object", "additionalProperties": false,
          "required": ["visible_bounds_1x", "opaque_bounds_1x", "hit_polygon_pixels_1x", "visible_threshold", "opaque_threshold", "transparent_rgb"],
          "properties": {
            "visible_bounds_1x": { "$ref": "#/$defs/bounds" },
            "opaque_bounds_1x": { "$ref": "#/$defs/bounds" },
            "hit_polygon_pixels_1x": { "type": "array", "minItems": 3, "items": { "$ref": "#/$defs/vec2" } },
            "visible_threshold": { "const": 1 },
            "opaque_threshold": { "const": 128 },
            "transparent_rgb": { "const": [0, 0, 0] }
          }
        },
        "depth_anchor": {
          "type": "object", "additionalProperties": false,
          "required": ["reference", "object", "pixels_1x"],
          "properties": {
            "reference": { "const": "physical-ground-support-with-maximum-grid-x-plus-y" },
            "object": { "type": "string", "minLength": 1 },
            "pixels_1x": { "$ref": "#/$defs/vec2" }
          }
        },
        "shadow": { "$ref": "#/$defs/shadow" },
        "axis_mapping": {
          "type": "object", "additionalProperties": false,
          "required": ["source_basis", "runtime_basis", "source_world_to_runtime_grid_formula", "changes_global_projection"],
          "properties": {
            "source_basis": { "const": [[32, -16], [-32, -16]] },
            "runtime_basis": { "const": [[32, 16], [-32, 16]] },
            "source_world_to_runtime_grid_formula": { "const": "runtime_x=1.5-source_y; runtime_y=1.5-source_x" },
            "changes_global_projection": { "const": false }
          }
        },
        "source_metadata": {
          "type": "object", "additionalProperties": false,
          "required": ["path", "sha256"],
          "properties": { "path": { "type": "string", "minLength": 1 }, "sha256": { "$ref": "#/$defs/sha256" } }
        },
        "extensions": { "type": "object" }
      }
    },
    "lockedFile": {
      "type": "object", "additionalProperties": false,
      "required": ["role", "path", "sha256", "runtime_deployed"],
      "properties": {
        "role": { "type": "string", "minLength": 1 },
        "path": { "type": "string", "minLength": 1 },
        "sha256": { "$ref": "#/$defs/sha256" },
        "runtime_deployed": { "type": "boolean" }
      }
    },
    "acceptance": {
      "type": "object", "additionalProperties": false,
      "required": ["schema_version", "record_type", "status", "stable_asset_id", "package_revision", "candidate_key", "accepted_at", "authority", "contract_decisions", "locked_files", "immutability"],
      "properties": {
        "schema_version": { "const": "1.0.0" },
        "record_type": { "const": "runtime-package-acceptance" },
        "status": { "const": "accepted" },
        "stable_asset_id": { "$ref": "#/$defs/assetId" },
        "package_revision": { "$ref": "#/$defs/revision" },
        "candidate_key": { "type": "string", "minLength": 1 },
        "accepted_at": { "type": "string", "format": "date-time" },
        "authority": { "const": "runtime-package-promotion-authority" },
        "contract_decisions": {
          "type": "object", "additionalProperties": false,
          "required": ["identity_resolution", "depth_shadow", "schema_acceptance"],
          "properties": {
            "identity_resolution": { "type": "string", "minLength": 1 },
            "depth_shadow": { "type": "string", "minLength": 1 },
            "schema_acceptance": { "type": "string", "minLength": 1 }
          }
        },
        "locked_files": { "type": "array", "minItems": 1, "items": { "$ref": "#/$defs/lockedFile" } },
        "immutability": { "const": "any-locked-byte-or-contract-semantic-change-requires-new-package-revision" },
        "extensions": { "type": "object" }
      }
    }
  }
}
```

### 5.3 required/optional과 cross-record invariants

| record | required | optional |
| --- | --- | --- |
| manifest | identity, revision, status, 1x unit, 64×32 basis, default resolution, master prohibition, orientation representations, authoring manifest provenance | `extensions`만 허용 |
| orientation metadata | identity, revision, orientation, footprint, 1x canvas/origin/polygon, ground contact, alpha geometry/hit hull, depth anchor, shadow, axis mapping, source metadata provenance | `extensions`만 허용 |
| acceptance | accepted identity/revision, authority, 세 decision ID, locked file list, immutability rule | `extensions`만 허용 |

JSON Schema 외에 parser/CI는 다음 cross-record invariants를 반드시 검사한다.

- manifest, 모든 metadata와 acceptance의 stable ID, revision, candidate key가 byte-for-byte 같다.
- manifest의 orientation은 중복되지 않고, 각 orientation에는 `1x`와 `2x`가 정확히 하나씩 있다.
- texture key는 field 조합으로 계산한 exact key와 같고 모든 texture key와 public URL이 package 전체에서 유일하다.
- 2x dimensions는 1x dimensions의 정확히 2배이고, PNG 실제 dimensions와 같다.
- metadata URL의 orientation과 metadata 내부 orientation이 같다.
- origin, footprint polygon, alpha bounds와 hit polygon은 1x canvas 좌표 공간 안에 있다.
- 2×2 footprint polygon은 origin `O`에 대해 `[O+[0,-16], O+[64,16], O+[0,48], O+[-64,16]]`이며 pixel tolerance `1e-5`를 사용한다.
- 2x origin/hit/bounds를 생성할 경우 1x 값의 정확히 2배이며 display scale `0.5` 적용 후 world 값이 1x와 `1e-5 px` 안에서 같다.
- alpha bounds와 hit hull은 PNG alpha에서 선언된 threshold로 재계산한 결과와 exact 또는 지정 tolerance 안에서 같다. pixel counts와 integer bounds는 exact다.
- depth anchor object는 source metadata의 physical support에 존재하고, `P+(A-O)` 계산이 유한수이며 C0 예시값과 `1e-5 px` 안에서 같다.
- shadow center/radius/alpha는 source metadata와 일치하며 runtime-only color/ring policy는 승인된 결정 B와 같다.
- 모든 `runtime_deployed=true` 경로는 public URL이고 provenance-only path는 `runtime_deployed=false`다.
- acceptance의 모든 SHA-256은 실제 bytes 또는 명시한 canonical JSON bytes와 일치한다.

### 5.4 production failure와 dev fallback 선택지

| 정책 | production | development | 평가 |
| --- | --- | --- | --- |
| F1 | manifest/schema/hash/load 오류에서 해당 화면 진입 차단 | 동일 | 가장 엄격 |
| F2 | fail-closed | 명시적 flag일 때만 기존 Graphics placeholder + 눈에 보이는 경고 | 권장 |
| F3 | silent placeholder | silent placeholder | 승인되지 않은 시각을 숨기므로 금지 |

권장안은 **F2**다.

- production은 missing file, unknown field, unsupported schema, duplicate key, hash mismatch, dimension mismatch, orientation 누락에서 fail-closed한다.
- 개발 fallback은 `DEV_ASSET_FALLBACK=true` 같은 명시적 build-time flag에서만 허용한다.
- fallback 사용 시 console error, 화면 badge, candidate key와 reason을 남긴다.
- fallback은 SaveData나 domain state를 바꾸지 않고 Graphics projection만 사용한다.
- fallback screenshot은 asset acceptance 증거로 사용할 수 없다.

## 6. final acceptance hash lock

### 6.1 비순환 authority 구조

```text
catalog/release pointer
  -> acceptance record path + acceptance SHA-256
      -> schema bundle SHA-256
      -> promoted runtime manifest SHA-256
      -> promoted metadata SHA-256
      -> runtime PNG SHA-256
      -> source validation SHA-256
      -> scoped visual approval SHA-256
      -> authoring manifest/metadata/master SHA-256
```

규칙:

- acceptance record는 package promotion의 단일 authority다.
- acceptance record는 자신을 hash하지 않는다.
- manifest와 metadata도 acceptance record hash를 포함하지 않는다.
- catalog 또는 release pointer만 acceptance record의 SHA-256을 가진다. 따라서 cycle이 없다.
- accepted record와 모든 `locked_files`는 immutable이다.
- runtime은 acceptance → manifest → metadata/PNG 순으로 검증한다.
- authoring 절대 경로는 CI 감사용이며 browser runtime은 `runtime_deployed=true`인 public URL만 사용한다.

새 package revision이 필요한 조건:

- PNG, metadata, manifest, validation, approval, schema hash 중 하나라도 변경
- texture key, public URL, default resolution, scale, origin, hit polygon, depth, shadow, footprint 의미 변경
- accepted file rename 또는 promotion 경로 변경
- 기존 optional field가 runtime behavior에 영향을 주도록 변경

schema minor를 새로 지원하더라도 기존 accepted revision의 bytes는 바꾸지 않는다. 새 package가 새 schema를 사용하면 새 package revision을 발급한다.

## 7. C0 complete draft examples

다음은 새 규범으로 생성할 promotion 산출물의 완성 예시다. 기존 C0 원본을 수정한다는 뜻이 아니다. 예시의 `accepted` 상태와 timestamp는 설명용이며 실제 authority는 사용자 승인 후 별도 생성되는 acceptance record에만 생긴다.

### 7.1 example runtime manifest

```json example-manifest
{
  "schema_version": "1.0.0",
  "record_type": "runtime-package-manifest",
  "stable_asset_id": "furniture/research-seat",
  "package_revision": "c0-r02t01",
  "candidate_key": "furniture/research-seat.c0-r02t01-r2",
  "status": "accepted",
  "logical_pixel_unit": "1x-pixel",
  "tile_basis_1x": [64, 32],
  "default_resolution": "1x",
  "master_runtime_allowed": false,
  "orientations": [
    {
      "orientation": "o000",
      "metadata_public_url": "/assets/runtime/furniture/research-seat/c0-r02t01/furniture_research-seat_o000_c0-r02t01.metadata.json",
      "representations": [
        {
          "resolution": "1x",
          "pixel_scale": 1,
          "texture_key": "llm.asset::furniture/research-seat::c0-r02t01::o000::1x",
          "public_url": "/assets/runtime/furniture/research-seat/c0-r02t01/furniture_research-seat_o000_c0-r02t01_1x.png",
          "sha256": "2CB95E5E96CB1068DFF6847603EBFFB387CBF4DD68B4CBDCC219B577301C0A4A",
          "dimensions": [256, 205]
        },
        {
          "resolution": "2x",
          "pixel_scale": 2,
          "texture_key": "llm.asset::furniture/research-seat::c0-r02t01::o000::2x",
          "public_url": "/assets/runtime/furniture/research-seat/c0-r02t01/furniture_research-seat_o000_c0-r02t01_2x.png",
          "sha256": "8D94A31783724F9690329F191FD3A1E1E16D2A1510DEE762BFDDB6B528FE7893",
          "dimensions": [512, 410]
        }
      ]
    },
    {
      "orientation": "o090",
      "metadata_public_url": "/assets/runtime/furniture/research-seat/c0-r02t01/furniture_research-seat_o090_c0-r02t01.metadata.json",
      "representations": [
        {
          "resolution": "1x",
          "pixel_scale": 1,
          "texture_key": "llm.asset::furniture/research-seat::c0-r02t01::o090::1x",
          "public_url": "/assets/runtime/furniture/research-seat/c0-r02t01/furniture_research-seat_o090_c0-r02t01_1x.png",
          "sha256": "B316E5A0F8D4FC34EB4A0F1EAF6261DB4484192025CD2ED112B8F7D4B31FFFEB",
          "dimensions": [256, 205]
        },
        {
          "resolution": "2x",
          "pixel_scale": 2,
          "texture_key": "llm.asset::furniture/research-seat::c0-r02t01::o090::2x",
          "public_url": "/assets/runtime/furniture/research-seat/c0-r02t01/furniture_research-seat_o090_c0-r02t01_2x.png",
          "sha256": "B23E84F2D24328C9C7AF3D3703D65D918C33B47325FB7F6940D6F3D4FA631831",
          "dimensions": [512, 410]
        }
      ]
    }
  ],
  "authoring_provenance": {
    "path": "C:\\Workspace\\LLM_Corpora_Docs\\assets\\work\\drafts\\runtime\\furniture\\research-seat\\c0-r02t01\\manifest.json",
    "sha256": "8251BE8F8629E05D7EA4E48DF12413BDD028FD6C2ACD46FEC263B865A2F75415"
  }
}
```

### 7.2 example o000 runtime metadata

```json example-metadata-o000
{
  "schema_version": "1.0.0",
  "record_type": "runtime-orientation-metadata",
  "stable_asset_id": "furniture/research-seat",
  "package_revision": "c0-r02t01",
  "candidate_key": "furniture/research-seat.c0-r02t01-r2",
  "orientation": "o000",
  "logical_footprint": [2, 2],
  "canvas_pixels_1x": [256, 205],
  "pixel_authoritative_origin_1x": [128.000031, 110.015120],
  "runtime_footprint_polygon_1x": [[128.000031, 94.015120], [192.000031, 126.015120], [128.000031, 158.015120], [64.000031, 126.015120]],
  "ground_contact": {
    "plane_z_bu": 0,
    "footprint_center_pixels_1x": [128.000046, 126.015123],
    "physical_support_count": 8,
    "all_supports_inside_footprint": true
  },
  "alpha_geometry": {
    "visible_bounds_1x": { "x": 71, "y": 50, "width": 82, "height": 86 },
    "opaque_bounds_1x": { "x": 71, "y": 51, "width": 82, "height": 84 },
    "hit_polygon_pixels_1x": [[71.5,79.5],[72.5,78.5],[126.5,51.5],[131.5,51.5],[149.5,60.5],[151.5,62.5],[152.5,106.5],[152.5,107.5],[147.5,125.5],[138.5,134.5],[136.5,134.5],[118.5,133.5],[84.5,131.5],[74.5,126.5],[73.5,125.5],[71.5,83.5]],
    "visible_threshold": 1,
    "opaque_threshold": 128,
    "transparent_rgb": [0, 0, 0]
  },
  "depth_anchor": {
    "reference": "physical-ground-support-with-maximum-grid-x-plus-y",
    "object": "S3_T_Foot",
    "pixels_1x": [144.640045, 111.295122]
  },
  "shadow": {
    "enabled": true,
    "shape": "ellipse",
    "center_pixels_1x": [111.5, 136],
    "radius_pixels_1x": [37.5, 3],
    "soft_radius_pixels_1x": 3,
    "alpha": 0.19,
    "color_srgb": "#0B1722",
    "blend_mode": "normal-source-over",
    "ring_count": 8,
    "baked_into_body_png": false
  },
  "axis_mapping": {
    "source_basis": [[32, -16], [-32, -16]],
    "runtime_basis": [[32, 16], [-32, 16]],
    "source_world_to_runtime_grid_formula": "runtime_x=1.5-source_y; runtime_y=1.5-source_x",
    "changes_global_projection": false
  },
  "source_metadata": {
    "path": "C:\\Workspace\\LLM_Corpora_Docs\\assets\\work\\drafts\\runtime\\furniture\\research-seat\\c0-r02t01\\furniture_research-seat_o000_c0-r02t01.metadata.json",
    "sha256": "AA6209A5F1055D7280A69771E8F79C7101C152549634A33F8FB801792AC40FC9"
  }
}
```

### 7.3 example o090 runtime metadata

```json example-metadata-o090
{
  "schema_version": "1.0.0",
  "record_type": "runtime-orientation-metadata",
  "stable_asset_id": "furniture/research-seat",
  "package_revision": "c0-r02t01",
  "candidate_key": "furniture/research-seat.c0-r02t01-r2",
  "orientation": "o090",
  "logical_footprint": [2, 2],
  "canvas_pixels_1x": [256, 205],
  "pixel_authoritative_origin_1x": [128.000015, 110.015114],
  "runtime_footprint_polygon_1x": [[128.000015, 94.015114], [192.000015, 126.015114], [128.000015, 158.015114], [64.000015, 126.015114]],
  "ground_contact": {
    "plane_z_bu": 0,
    "footprint_center_pixels_1x": [128.000015, 126.015117],
    "physical_support_count": 8,
    "all_supports_inside_footprint": true
  },
  "alpha_geometry": {
    "visible_bounds_1x": { "x": 107, "y": 50, "width": 79, "height": 89 },
    "opaque_bounds_1x": { "x": 107, "y": 51, "width": 78, "height": 87 },
    "hit_polygon_pixels_1x": [[107.5,73.5],[114.5,57.5],[115.5,56.5],[125.5,51.5],[129.5,51.5],[183.5,78.5],[184.5,79.5],[184.5,84.5],[164.5,136.5],[163.5,137.5],[162.5,137.5],[125.5,134.5],[108.5,130.5],[107.5,129.5]],
    "visible_threshold": 1,
    "opaque_threshold": 128,
    "transparent_rgb": [0, 0, 0]
  },
  "depth_anchor": {
    "reference": "physical-ground-support-with-maximum-grid-x-plus-y",
    "object": "S1_T_Foot",
    "pixels_1x": [123.200027, 102.175122]
  },
  "shadow": {
    "enabled": true,
    "shape": "ellipse",
    "center_pixels_1x": [137.5, 139],
    "radius_pixels_1x": [29.5, 3],
    "soft_radius_pixels_1x": 3,
    "alpha": 0.19,
    "color_srgb": "#0B1722",
    "blend_mode": "normal-source-over",
    "ring_count": 8,
    "baked_into_body_png": false
  },
  "axis_mapping": {
    "source_basis": [[32, -16], [-32, -16]],
    "runtime_basis": [[32, 16], [-32, 16]],
    "source_world_to_runtime_grid_formula": "runtime_x=1.5-source_y; runtime_y=1.5-source_x",
    "changes_global_projection": false
  },
  "source_metadata": {
    "path": "C:\\Workspace\\LLM_Corpora_Docs\\assets\\work\\drafts\\runtime\\furniture\\research-seat\\c0-r02t01\\furniture_research-seat_o090_c0-r02t01.metadata.json",
    "sha256": "226AFF1F93982104B85E4672CAEF942753F749910206BAD0BF2876877D4904BE"
  }
}
```

### 7.4 example detached acceptance record

아래 schema·manifest·metadata hash는 각 JSON block을 UTF-8, key lexical sort, whitespace 없는 canonical JSON으로 직렬화한 SHA-256이다. 원본 package hash는 현재 실제 값이다.

```json example-acceptance
{
  "schema_version": "1.0.0",
  "record_type": "runtime-package-acceptance",
  "status": "accepted",
  "stable_asset_id": "furniture/research-seat",
  "package_revision": "c0-r02t01",
  "candidate_key": "furniture/research-seat.c0-r02t01-r2",
  "accepted_at": "2026-08-15T00:00:00+09:00",
  "authority": "runtime-package-promotion-authority",
  "contract_decisions": {
    "identity_resolution": "A3-revisioned-key-1x-default-explicit-2x-tier",
    "depth_shadow": "D2-pixel-anchor-banded-depth-and-S2-eight-ring-shadow",
    "schema_acceptance": "strict-schema-production-fail-closed-detached-hash-lock"
  },
  "locked_files": [
    { "role": "contract-schema-bundle", "path": "urn:llm-corpora:runtime-package-contract:1.0.0", "sha256": "FBE78A63202D65FD41BA4BA8C976AB061D96EDD77CBCC544B14BC2F82B03C52C", "runtime_deployed": true },
    { "role": "runtime-manifest", "path": "/assets/runtime/furniture/research-seat/c0-r02t01/manifest.json", "sha256": "2A087365FB6CAA5E6F3B3AB557D68B1B0DD0CC54680D51F1CE6F09259644314E", "runtime_deployed": true },
    { "role": "runtime-metadata-o000", "path": "/assets/runtime/furniture/research-seat/c0-r02t01/furniture_research-seat_o000_c0-r02t01.metadata.json", "sha256": "0226ED22E022E609DBAB63E3A1DD7554CC9AE90B57C540EFC78CEC19A81D4089", "runtime_deployed": true },
    { "role": "runtime-metadata-o090", "path": "/assets/runtime/furniture/research-seat/c0-r02t01/furniture_research-seat_o090_c0-r02t01.metadata.json", "sha256": "D7416DC3D8AFD6CB7A2CE51ABBCFCD56FC38A2ADD3F07B6CFDB27284186CE40F", "runtime_deployed": true },
    { "role": "png-o000-1x", "path": "/assets/runtime/furniture/research-seat/c0-r02t01/furniture_research-seat_o000_c0-r02t01_1x.png", "sha256": "2CB95E5E96CB1068DFF6847603EBFFB387CBF4DD68B4CBDCC219B577301C0A4A", "runtime_deployed": true },
    { "role": "png-o000-2x", "path": "/assets/runtime/furniture/research-seat/c0-r02t01/furniture_research-seat_o000_c0-r02t01_2x.png", "sha256": "8D94A31783724F9690329F191FD3A1E1E16D2A1510DEE762BFDDB6B528FE7893", "runtime_deployed": true },
    { "role": "png-o090-1x", "path": "/assets/runtime/furniture/research-seat/c0-r02t01/furniture_research-seat_o090_c0-r02t01_1x.png", "sha256": "B316E5A0F8D4FC34EB4A0F1EAF6261DB4484192025CD2ED112B8F7D4B31FFFEB", "runtime_deployed": true },
    { "role": "png-o090-2x", "path": "/assets/runtime/furniture/research-seat/c0-r02t01/furniture_research-seat_o090_c0-r02t01_2x.png", "sha256": "B23E84F2D24328C9C7AF3D3703D65D918C33B47325FB7F6940D6F3D4FA631831", "runtime_deployed": true },
    { "role": "authoring-manifest", "path": "C:\\Workspace\\LLM_Corpora_Docs\\assets\\work\\drafts\\runtime\\furniture\\research-seat\\c0-r02t01\\manifest.json", "sha256": "8251BE8F8629E05D7EA4E48DF12413BDD028FD6C2ACD46FEC263B865A2F75415", "runtime_deployed": false },
    { "role": "authoring-metadata-o000", "path": "C:\\Workspace\\LLM_Corpora_Docs\\assets\\work\\drafts\\runtime\\furniture\\research-seat\\c0-r02t01\\furniture_research-seat_o000_c0-r02t01.metadata.json", "sha256": "AA6209A5F1055D7280A69771E8F79C7101C152549634A33F8FB801792AC40FC9", "runtime_deployed": false },
    { "role": "authoring-metadata-o090", "path": "C:\\Workspace\\LLM_Corpora_Docs\\assets\\work\\drafts\\runtime\\furniture\\research-seat\\c0-r02t01\\furniture_research-seat_o090_c0-r02t01.metadata.json", "sha256": "226AFF1F93982104B85E4672CAEF942753F749910206BAD0BF2876877D4904BE", "runtime_deployed": false },
    { "role": "validation", "path": "C:\\Workspace\\LLM_Corpora_Docs\\assets\\work\\drafts\\runtime\\furniture\\research-seat\\c0-r02t01\\validation.json", "sha256": "4C8DB347B11518333E9847F0F6AF5DA2B3B1D1CCB554B15DE91A7E2EC9E6C675", "runtime_deployed": false },
    { "role": "scoped-visual-approval", "path": "C:\\Workspace\\LLM_Corpora_Docs\\assets\\work\\approved\\3d\\research-seat-runtime-candidate\\research-seat_c0-r02t01.scoped-visual-approval.yaml", "sha256": "F45AC895E826DE21B84AE377F9B4871D5C2A0CFCB3FB99F2748B82E1DB838A65", "runtime_deployed": false },
    { "role": "master-o000-validation-only", "path": "C:\\Workspace\\LLM_Corpora_Docs\\assets\\work\\drafts\\runtime\\furniture\\research-seat\\c0-r02t01\\furniture_research-seat_o000_c0-r02t01_master-4x.png", "sha256": "CC21E50163C58235EB051573DE95FB175A1759BE43C7BE903AFBD761FAEF1C95", "runtime_deployed": false },
    { "role": "master-o090-validation-only", "path": "C:\\Workspace\\LLM_Corpora_Docs\\assets\\work\\drafts\\runtime\\furniture\\research-seat\\c0-r02t01\\furniture_research-seat_o090_c0-r02t01_master-4x.png", "sha256": "02541A7E563CC28844D899E83CAC3A3B5DABD45C01D8D5B25C4BE02A0081A2BD", "runtime_deployed": false }
  ],
  "immutability": "any-locked-byte-or-contract-semantic-change-requires-new-package-revision"
}
```

## 8. B1~B7 traceability

| 감사 issue | 해소 계약 조항 | 승인 후 증거 |
| --- | --- | --- |
| B1 final authority 미완료 | §6 detached acceptance record와 단일 promotion authority | accepted record + catalog/release pointer hash |
| B2 loader key/URL 부재 | §3.1~3.3 exact key, public URL, immutable revision | manifest schema와 C0 4개 key/URL |
| B3 resolution 소비 규칙 부재 | §3.4~3.5 A3와 1x logical 공식, master 금지 | 1x/2x projection unit/browser tests |
| B4 depth sort/tie 부재 | §4.1~4.4 pixel anchor, bands, stable tuple | pure depth tests + OfficeScene occlusion screenshots |
| B5 shadow kernel 부재 | §4.5~4.6 8-ring source-over와 tolerance | renderer별 transparent golden diff |
| B6 normative schema 부재 | §5.1~5.2 strict JSON Schema | schema validation tests, unknown-field rejection |
| B7 final hash lock 부재 | §6 및 §7.4 non-circular lock | acceptance hash verification and rollback test |

## 9. 승인 후 구현·테스트 계획 — 지금은 실행하지 않음

### 9.1 parser와 loader

- pure module에서 key grammar, URL grammar, schema version, required fields, enums, dimensions, hash format를 검증한다.
- production parser는 unknown root field와 unsupported minor version을 거부한다.
- BootScene `preload()`는 accepted manifest가 정한 selected resolution의 두 image와 metadata JSON만 큐에 넣는다.
- Loader `loaderror`와 `complete(totalFailed)` 경계를 테스트한다.
- 같은 key/다른 hash collision을 preload 전에 검출한다.

### 9.2 projection adapter

- 1x Image는 scale 1, 2x Image는 scale 0.5로 같은 world bounds를 갖는지 테스트한다.
- exact pixel origin을 native display origin으로 적용하고 `P + (A-O)` depth anchor를 검증한다.
- o000/o090 2×2 footprint, alpha hit polygon, opaque bounds, selection과 placement preview가 64×32 floor에 정렬되는지 검증한다.
- domain footprint, placement validity, SaveData는 변경하지 않는다.

### 9.3 depth/shadow

- pure tuple sort에서 y, x, stable ID tie를 각각 검증한다.
- 기존 floor → item → researcher → preview band 순서를 browser screenshot으로 고정한다.
- C0 수치로 §4.4 depth anchor를 exact 또는 `1e-5 px` tolerance로 검증한다.
- 8-ring shadow의 center/radius/core alpha를 unit test하고 Canvas/WebGL screenshot tolerance를 적용한다.
- Phaser Blur filter는 권장 경로가 아니며 별도 실험 승인 없이는 사용하지 않는다.

### 9.4 acceptance와 rollback

- acceptance record부터 모든 locked SHA-256을 재계산한다.
- catalog pointer가 acceptance hash와 맞지 않거나 locked file이 하나라도 바뀌면 production start를 실패시킨다.
- dev fallback flag on/off를 각각 검증하고 fallback badge를 browser smoke에서 확인한다.
- rollback은 이전 immutable revision pointer 복구만 허용하고 bytes overwrite를 거부한다.

## 10. 사용자 승인 요청 — 세 결정

1. **결정 A:** `A3` — exact revisioned key/URL, logical 1x 고정, 1x 기본, 명시적 boot quality tier만 2x, master runtime 금지를 승인할지.
2. **결정 B:** `D2 + S2` — facility/furniture/character band를 유지하면서 pixel depth anchor와 `(Y,X,stable ID)` tie-break를 사용하고, renderer-common 8-ring shadow 및 tolerance 검수를 승인할지.
3. **결정 C:** strict schema, production fail-closed + 명시적 dev Graphics fallback, detached non-circular acceptance hash lock을 승인할지.

세 결정을 받기 전에는 이 문서를 공식 규격으로 승격하거나 코드·production package를 변경하지 않는다.
