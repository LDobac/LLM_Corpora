# Phaser runtime package contract v1.0.0

- 상태: 사용자 승인 / authoritative
- 승인일: 2026-08-15
- source thread: `01a000e7-80e4-7642-824b-ac56010ad046`
- machine schema: `runtime-package-contract_v1.0.0.schema.json`
- C0 acceptance: `c0-research-seat_c0-r02t01.runtime-package-acceptance.json`
- 이전 draft: `assets/work/drafts/runtime-packaging/c0-runtime-package-contract-decision_draft_2026-08-15.md` — revision history only, authority 아님

## 1. 승인 결정

### A — A3

- exact texture key: `llm.asset::<stable-asset-id>::<package-revision>::<orientation>::<resolution>`
- browser URL: `/assets/runtime/<stable-asset-id>/<package-revision>/<file-name>`
- logical 좌표 단위는 항상 `1x-pixel`이다.
- 기본 representation은 1x다.
- 2x는 실행 시작 전 명시적 quality tier에서만 선택하고 표시 scale은 `0.5`다.
- DPR, renderer resolution, camera zoom은 asset resolution 선택과 별개다.
- master-4x는 authoring/validation 전용이며 public runtime copy와 Phaser preload에서 금지한다.

### B — 공용 world depth + S2

- floor/base surface와 engine shadow pass는 occludable world object pass와 분리한다.
- 시설, 벽, 코너, 가구, 장비, 캐릭터는 class별 영구 band를 사용하지 않는다.
- 모든 occludable object는 같은 world-depth 공간에서 실제 pixel depth anchor로 정렬한다.
- selection/placement overlay와 UI는 world object pass와 분리한다.
- shadow는 S2 renderer-common 8-ring ellipse를 사용한다.

### C — strict acceptance

- schema 1.0.0 required/enum/unit/coordinate/unknown-field 규칙을 엄격히 검증한다.
- production은 load/schema/hash/dimension/key 오류에서 fail-closed한다.
- development Graphics fallback은 명시적 flag에서만 허용하고 화면과 console에 오류를 표시한다.
- detached acceptance record가 schema, contract, manifest, metadata, PNG, validation, visual approval와 authoring provenance를 SHA-256으로 고정한다.

## 2. key와 URL

정규 texture-key 예시:

```text
llm.asset::furniture/research-seat::c0-r02t01::o000::1x
llm.asset::furniture/research-seat::c0-r02t01::o000::2x
llm.asset::furniture/research-seat::c0-r02t01::o090::1x
llm.asset::furniture/research-seat::c0-r02t01::o090::2x
```

정규 public URL 예시:

```text
/assets/runtime/furniture/research-seat/c0-r02t01/furniture_research-seat_o000_c0-r02t01_1x.png
/assets/runtime/furniture/research-seat/c0-r02t01/furniture_research-seat_o000_c0-r02t01_2x.png
/assets/runtime/furniture/research-seat/c0-r02t01/furniture_research-seat_o090_c0-r02t01_1x.png
/assets/runtime/furniture/research-seat/c0-r02t01/furniture_research-seat_o090_c0-r02t01_2x.png
```

- authoring `C:\Workspace\...` path는 provenance-only다. Phaser Loader에 전달하지 않는다.
- accepted key, URL, filename, bytes는 immutable이다.
- 같은 key 또는 URL에 다른 bytes를 넣지 않는다.
- locked bytes나 계약 의미가 바뀌면 새 package revision을 발급한다.
- rollback은 이전 accepted revision pointer를 복구하며 파일을 덮어쓰지 않는다.

## 3. A3 좌표 변환

representation pixel scale을 `r=1|2`, 1x origin을 `O`, 1x hit polygon을 `H`라 한다.

```text
nativeOrigin = O * r
nativeHitPolygon = H * r
displayScale = 1 / r
Image.setDisplayOrigin(nativeOrigin.x, nativeOrigin.y)
Image.setScale(displayScale)
```

2x 표시 후 world-local 좌표는 `(nativePoint-nativeOrigin)/2`이므로 1x와 같다. shadow, world depth offset, placement는 logical 1x 값을 그대로 사용한다.

## 4. 공용 world-depth 계약

grid origin `G=(gx,gy)`, floor screen origin `F=(fx,fy)`, metadata origin `O=(ox,oy)`, depth anchor `A=(ax,ay)`:

```text
P.x = fx + (gx - gy) * 32
P.y = fy + (gx + gy) * 16

worldDepthAnchor.x = P.x + (A.x - O.x)
worldDepthAnchor.y = P.y + (A.y - O.y)
```

정렬 key:

```text
Yq = round(worldDepthAnchor.y * 1024)
Xq = round(worldDepthAnchor.x * 1024)
sort tuple = (Yq ascending, Xq ascending, stableInstanceId UTF-8 lexical ascending)
```

- class는 tuple에 포함하지 않는다.
- 구현은 tuple로 먼저 정렬하고 같은 world Layer/Container에 그 순서로 추가한다.
- Phaser depth를 함께 사용할 경우 `Yq`를 depth로 사용하고, Phaser stable sort가 미리 정렬된 Xq/ID 순서를 유지하게 한다.
- floor/base pass → shadow pass → occludable world pass → selection/placement overlay → UI 순서다.
- shadow는 world object를 가리지 않는다.
- C0 `single-anchor`는 즉시 구현한다.
- schema는 `segmented-parts`와 복수 anchor를 표현할 수 있지만 C4 production asset 전에는 renderer가 이를 추측 구현하지 않고 명확히 거부한다.
- 전면 벽 cutaway/숨김은 이 계약에서 미정이다. C4 시설 앵커의 별도 승인 정책이 authority가 된다.

C0 `[0,0]`, floor `[525,150]` 예시:

```text
o000 O=[128.000031,110.015120], A=[144.640045,111.295122]
worldDepthAnchor=[541.640014,151.280002]

o090 O=[128.000015,110.015114], A=[123.200027,102.175122]
worldDepthAnchor=[520.200012,142.160008]
```

metadata가 없는 기존 placeholder는 logical footprint의 화면상 최하단 점을 임시 depth anchor로 사용한다. 이는 asset별 production anchor 권위가 아니며 해당 asset package가 승인되면 교체한다.

## 5. S2 shadow 계약

단위는 logical 1x pixel이다.

```text
N = ring_count = 8
p = 1 - (1 - alpha)^(1/N)
for i=0..N-1, outer to inner:
  t = i/(N-1)
  radiusX_i = radiusX + softRadius*(1-t)
  radiusY_i = radiusY + softRadius*(1-t)
  filled ellipse color=#0B1722, alpha=p, blend=NORMAL/source-over
```

- shadow world center는 `P + (shadowCenter1x - O)`다.
- 모든 shadow ellipse는 shadow pass에서 모든 world body보다 먼저 그린다.
- body PNG에는 floor/contact shadow를 굽지 않는다.
- Phaser Blur filter는 WebGL-only이므로 contract implementation이 아니다.
- 진단 overlay는 ellipse geometry 증거이며 blur pixel golden이 아니다.

검증 tolerance:

| 항목 | 허용치 |
| --- | ---: |
| center/radius 적용 | 축별 `≤0.25 px` |
| alpha>1/255 bounds | golden 대비 변별 `≤1 px` |
| peak alpha | `±0.02` |
| alpha MAE | `≤3/255` |
| alpha 95-percentile error | `≤8/255` |
| outer ellipse+1px 밖 alpha | `≤1/255` |

## 6. strict schema와 failure

- machine authority는 schema 1.0.0 JSON이다.
- root unknown field는 거부한다.
- field 단위·enum·coordinate space 변경은 schema major다.
- optional future capability는 schema에 명시적으로 추가하며 old parser는 모르는 minor에서 fail-closed한다.
- pixel float tolerance는 `1e-5`, Blender/world tolerance는 `1e-6 BU`, dimensions/bounds/hash는 exact다.
- production 오류는 BootScene 이후 Scene으로 진행하지 않는다.
- explicit development fallback만 기존 Graphics projection을 허용한다. fallback은 domain/SaveData를 바꾸지 않는다.

## 7. detached acceptance와 promotion

authority 방향:

```text
release pointer / compiled bootstrap acceptance SHA
  -> detached acceptance record
      -> schema + this contract
      -> public manifest + metadata + PNG
      -> authoring manifest + metadata + master
      -> validation + scoped visual approval
```

acceptance는 자신을 hash하지 않고 manifest/metadata도 acceptance를 hash하지 않는다. 따라서 cycle이 없다. Docs의 acceptance와 public mirror는 byte-identical하며 compiled bootstrap이 그 SHA를 고정한다.

promotion 이후 accepted revision의 모든 locked file은 immutable이다. 어떤 locked byte, key, URL, origin, hit, depth, shadow, footprint 또는 schema 의미가 바뀌어도 새 package revision이 필요하다.

## 8. B1~B7 traceability

| issue | 해소 조항 |
| --- | --- |
| B1 final authority | detached acceptance를 promotion authority로 지정 |
| B2 key/URL | §2 exact grammar와 public/authoring 분리 |
| B3 resolution | §3 A3와 1x logical 공식, master 금지 |
| B4 depth | §4 class band 없는 공용 `(Yq,Xq,ID)` world depth |
| B5 shadow | §5 S2 8-ring kernel, color, blend, pass, tolerance |
| B6 schema | schema 1.0.0 + §6 strict parser/failure |
| B7 hash lock | §7 detached non-circular SHA DAG |

## 9. 의도적 후속 범위

- C4 facility wall/corner segmented render parts와 복수 occlusion anchor의 실제 asset 값
- 전면 벽 cutaway/숨김 정책
- C0에 없는 o180/o270
- character production sprite와 실제 character depth/contact metadata

위 값은 이 계약의 확장 지점을 사용하되 승인된 production package 없이 추측하지 않는다.
