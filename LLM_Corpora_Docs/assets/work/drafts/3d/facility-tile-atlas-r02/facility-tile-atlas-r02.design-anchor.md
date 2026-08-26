# Facility Tile Atlas R02 디자인 앵커

## 상태

`rear 선합성 · front alpha 분리 · canonical top-surface 최종 소유 계약 확정`

2026-08-16 사용자 첨부의 빨간 외곽 영역에서 바닥 타일 한 칸의 top surface가 boundary 모듈에 일부 가려지거나 덜 렌더링되어서는 안 된다는 요구를 확인했다. 동일 origin frame끼리의 무겹침만으로는 실제 조립에서 이웃 tile origin의 boundary가 top surface를 침범하는 경우를 막지 못한다. 이 문서는 R01의 타일별 atlas Image 조립과 front world-depth 역할을 유지하면서, rear는 실제 layout의 floor 아래에서 합성하고 front는 canonical surface와 alpha를 분리하여 최종 surface pixel 소유권을 보장하는 R02 후속 권위다.

## Revision 관계와 불변 이력

- [Facility Tile Atlas R01 디자인 앵커](../facility-tile-atlas-r01/facility-tile-atlas-r01.design-anchor.md)와 해당 PNG, atlas JSON, manifest, Blender source, 검증 해시는 승인 당시 결과의 불변 이력이다.
- R01 문구나 파일을 소급 수정해 새 결과인 것처럼 만들지 않는다.
- 이번 교정은 frame 내부 alpha mask와 그에 따른 PNG·atlas JSON·manifest 해시를 변경하므로 새 `facility-tile-atlas-r02` package revision을 발급해야 한다.
- R02는 R01의 6개 visual key, 9개 frame key, `160×160` 논리 canvas, 64×32 basis, 공통 origin, 1×/2× 배수 관계, exposed-base 재질 역할을 상속한다. 아래에 명시한 alpha 소유권이 후속 차이점이다.

## 기존 확정 규칙과 R02 구체화

| 구분 | R01에서 확정된 규칙 | R02 후속 규칙 |
|---|---|---|
| 바닥 조립 | 도메인 `floorTiles` 좌표마다 floor frame을 정확히 한 번 투영 | 그대로 유지하며 각 floor `Image`가 canonical top-surface mask를 배타 소유. mask 밖 floor-base side RGBA는 exterior로 유지 |
| rear boundary | World 오브젝트보다 먼저 투영 | 연결된 raw rear 실루엣을 보존하고 같은 base pass에서 `rear → floor` 순으로 합성. 실제 존재하는 floor Image가 겹치는 surface pixel을 최종 소유 |
| front boundary | 공용 world-depth에 참여해 앞줄 World 오브젝트를 가림 | geometry를 바닥 표면 아래의 바깥쪽 fascia로 재배치. protected top surface와는 겹치지 않고 floor-base side와의 exterior overlap 및 World occlusion은 허용 |
| 런타임 방식 | 9-frame atlas를 인접 관계에 따라 조립 | `TilemapLayer`로 전환하지 않고 per-`floorTiles` atlas `Image` 조립 유지 |

두 규칙은 서로 충돌하지 않는다. “바닥을 가리지 않음”의 비교 대상은 아래에서 정의하는 protected top-surface mask이고, floor frame 전체 RGBA나 floor-base side가 아니다. “계속 가림”의 비교 대상은 가구·랙·서버·캐릭터 등 공용 world-depth의 World 오브젝트다.

## 표면 알파 소유권 계약

### Floor

- `floor-a`, `floor-b`, `floor-cable`은 각각 논리 한 칸의 보행 가능한 바닥 표면을 온전히 렌더한다.
- 외곽 타일도 내부 타일과 동일한 한 칸 surface footprint를 가진다. 경계 여부 때문에 floor frame을 crop하거나 다른 frame으로 대체하지 않는다.
- 한 좌표에는 결정적 variant 선택으로 고른 floor frame 하나만 존재하며, protected top-surface mask의 소유자는 그 Image 하나다.
- floor 소유 mask는 floor frame 전체 RGBA가 아니다. floor frame에는 canonical top surface 밖의 노출 `floor-base` side가 남을 수 있고 boundary exterior가 그 side alpha와 겹치는 것은 허용한다.

#### Canonical top-surface mask

- 1× manifest origin을 `O`, runtime basis를 `bx=(32,16)`, `by=(-32,16)`이라 한다. canonical `64×32` top-surface diamond의 꼭짓점은 `O-(bx+by)/2`, `O+(bx-by)/2`, `O+(bx+by)/2`, `O+(-bx+by)/2`다. 2×에서는 origin과 basis를 정확히 두 배로 사용한다.
- raster/AA 경계를 보호하기 위해 diamond에 바깥쪽 안전 여유를 1×에서 `1px`, 2×에서 `2px` 적용한다. 이를 `Daa(r)`라 한다.
- 해상도 `r`의 floor variant `v`에 대한 protected surface mask는 `S(v,r) = Daa(r) ∩ {p | floorAlpha(v,r,p) > 0}`이다. 실제 floor alpha와의 교집합이므로 투명 diamond 영역을 소유 픽셀로 꾸미지 않는다.
- front 무겹침과 rear 합성 소유권의 비교 대상은 오직 `S(v,r)`다. `S(v,r)` 밖의 floor RGBA, 특히 exterior `floor-base` side와 boundary alpha의 교집합은 실패가 아니다.

### Rear boundary 합성

- `rear-wall-x`, `rear-wall-y`, `rear-corner`는 alpha carve 없이 연결된 raw exterior 실루엣을 보존한다.
- 같은 base pass에서 모든 rear Image를 먼저 추가하고 모든 floor Image를 그 뒤에 추가한다. 실제 layout에서 겹치는 `S(v,r)`의 최상위 source는 해당 floor frame이어야 하며, floor alpha가 1인 interior의 최종 RGBA는 floor와 정확히 같다. AA fringe는 정상 source-over 기여를 유지하되 rear가 그 뒤에서 덮을 수 없다.
- 여러 layout과 boundary 위치에서 수집한 상대 offset union으로 단일 재사용 rear frame에 영구 투명 구멍을 뚫지 않는다. 존재하지 않는 floor 위치 때문에 rear에 phantom hole이 생기는 결과는 실패다.
- rear frame 단독 및 승인 layout 조립에서 straight/corner의 solid alpha가 끊긴 고립 조각으로 분리되지 않아야 한다.

### Front boundary alpha 분리

- `front-plinth-x`, `front-plinth-y`, `front-corner`는 동일 tile origin에 놓였을 때 세 floor variant의 protected `S(v,r)` 중 어느 것과도 non-zero alpha pixel이 겹치지 않아야 한다.
- 기준은 눈대중이 아니라 같은 해상도의 정렬된 mask 교집합이다. 각 비교에서 `count(S(v,r) ∩ {p | frontAlpha(p) > 0}) = 0`이어야 한다.
- front의 anti-aliasing fringe도 불투명 픽셀로 취급한다. alpha 값이 0보다 크면 overlap으로 계산한다.
- front corner frame도 예외가 아니다. 두 straight frame 대신 corner 하나를 쓰는 기존 조립 규칙을 유지하면서 동일한 무겹침 조건을 만족한다.
- front 동일-origin `6 themes × 2 resolutions × 3 floor variants × 3 front frames = 108`쌍은 frame-local 하위 검사다. rear는 별도의 `rear → floor` 최상위 source 순서 108쌍을 검사하며, 두 하위 검사를 모두 통과해도 layout 검사를 생략하지 않는다.

### 실제 layout 전역 소유권

- verifier는 `createFacilityTileLayout`과 같은 인접 규칙, runtime basis, manifest origin, 1×/2× display scale을 사용해 floor와 rear/front boundary instance를 공통 layout canvas에 배치해야 한다.
- layout의 모든 `floorTiles` 좌표 각각에 세 protected `S(v,r)`를 차례로 대입한다. front instance의 alpha union은 자기 tile이 아닌 이웃 또는 더 먼 floor surface와도 교집합 0이어야 한다.
- rear는 실제 layout의 raw alpha를 먼저 합성한 뒤 실제 floor Image만 그 위에 합성한다. 각 `S(v,r)`에서 floor가 최상위 source이고, 존재하지 않는 floor offset 때문에 rear에 투명 hole이 생기지 않아야 한다.
- 각 layout `L`에서 가능한 protected surface의 전역 union을 `S(L)`, front alpha union을 `F(L)`라 할 때 `count(S(L) ∩ F(L)) = 0`이어야 한다. rear 합성 결과에서는 모든 `p ∈ S(L)`에 floor가 rear보다 나중에 source-over되며, alpha 1 interior는 floor RGBA를 배타 소유한다.
- runtime offset·crop으로 특정 시설만 맞추는 것은 통과로 인정하지 않는다. rear 선합성 순서와 front atlas alpha 계약은 모든 승인 layout에 공통이어야 한다.
- 초기 직사각형 시설 전체를 다음 실제 크기로 검사한다.

| Visual key | 초기 `floorTiles` layout |
|---|---:|
| `home` | `6×5` |
| `starter-office` | `10×8` |
| `expansion-office` | `14×10` |
| `data-center` | `16×12` |
| `ocean-facility` | `20×14` |
| `space-facility` | `24×16` |

- 직사각형만으로 topology coverage를 대신하지 않는다. 승인 fixture는 모두 4-neighbor connected이며 `single={(0,0)}`, `straight-x={(0,0),(1,0)}`, `straight-y={(0,0),(0,1)}`, `L={(0,0),(1,0),(0,1)}`다. 각 fixture에서 front 전역 교집합 0과 rear 선합성 결과를 모두 검사한다.
- center-hole ring과 임의의 disconnected sparse topology는 R02 승인 범위 밖이다. concave hole의 대각선 맞은편 floor와 front exterior를 현 9-frame 단일-origin frame만으로 항상 alpha-disjoint하게 유지하면 다른 유효 위치의 fascia를 과도하게 carve하게 된다. 향후 이런 시설을 런타임 콘텐츠로 지원하려면 별도 topology/frame 또는 instance 합성 계약을 먼저 확정한다.

### R02 boundary geometry와 가독성 gate

- rear wall/corner geometry는 low-X/low-Y 경계의 연결된 exterior 실루엣을 보존한다. frame canvas와 manifest origin은 바꾸지 않으며 alpha masking으로 straight wall을 여러 조각으로 자르지 않는다.
- front plinth/corner geometry는 high-X/high-Y 경계에서 top surface 아래의 바깥쪽 fascia로 재배치한다. front cap/body가 protected `S(v,r)` 위로 솟아 타일 표면을 자르지 않아야 한다.
- alpha masking으로 front를 사실상 삭제해 무겹침을 통과시키거나 rear를 분절시킬 수 없다. 각 boundary frame은 alpha `≥0.95`인 solid opaque core를 1×에서 최소 `128px`, 2×에서 최소 `512px` 보존해야 한다. front의 mask 제거량은 raw alpha의 5% 이하여야 하고 mask 전후 connected-component 수를 유지한다.
- 각 boundary frame의 non-zero alpha bbox는 1×에서 최소 `16×6px`, 2×에서 최소 `32×12px`여야 한다. core와 bbox 중 하나라도 미달하면 package 생산을 실패시킨다.

### Front exterior와 world-depth

- protected top-surface mask 바깥의 front 턱·노출 하부·accent cap과 floor-base side 등 exterior pixel은 R02에서도 유효한 시각 자산이다.
- 이 exterior alpha를 protected surface와 겹치지 않게 하기 위해 frame 전체를 floor/rear pass로 내리거나 삭제해서는 안 된다. floor-base side와의 exterior alpha overlap은 허용한다.
- `front-plinth-x`, `front-plinth-y`, `front-corner` Image는 기존 공용 world-depth key에 계속 참여하며, exterior alpha가 World 오브젝트와 실제로 겹치는 부분에서 자연스러운 가림을 만든다.
- rear frame은 기존처럼 World 오브젝트보다 먼저 투영하며 base pass 내부에서는 floor보다 먼저 추가한다. R02는 rear/front의 depth 역할을 서로 바꾸지 않는다.

## 런타임 조립 계약

- 정상 Office 경로는 Phaser `TilemapLayer`를 새로 만들지 않는다.
- 도메인 `floorTiles`의 각 좌표에서 floor atlas `Image` 하나를 생성하고, 실제 인접 관계로 필요한 rear/front boundary atlas `Image`를 생성한다.
- 모든 frame은 manifest의 같은 tile origin을 사용한다. 런타임에서 boundary를 임의 offset해 결과를 가장하지 않는다.
- base pass의 결정적 순서는 `rear → floor`다. shadow와 occludable world pass는 그 뒤에 오며 front는 계속 world-depth pass에 참여한다.
- floor Image 수는 계속 도메인 `floorTiles` 수와 정확히 일치해야 한다.
- 클릭·배치·점유 판정은 도메인 `floorTiles`와 기존 hit polygon을 사용하며 alpha 교정으로 게임 규칙을 변경하지 않는다.
- 승인 layout 조립 후 front 하나가 다른 좌표의 protected top surface를 침범하는 경우도 package 결함이다. rear 선합성은 공통 base-pass 계약이며 시설별 예외가 아니다.

## Package revision 발급 계약

- runtime 경로, package ID, registry ownership, manifest와 integrity hash는 `facility-tile-atlas-r02`를 가리켜야 한다.
- R02 PNG와 atlas JSON은 새 revision 디렉터리에 생성하고 R01 파일을 덮어쓰지 않는다.
- 정상 preload·Office·시설 관리 preview·runtime coverage의 활성 소유자는 검증 완료 후 R02로 원자적으로 전환한다. 정상 경로에서 R01/R02 frame을 혼합하지 않는다.
- 전환 전에는 R01을 기존 승인 회귀 기준으로 사용할 수 있지만, 전환 뒤 R01은 비교·감사 이력으로만 남긴다.
- 새 manifest는 source/representation SHA-256, frame bounds, 공통 origin, 64×32 basis, 1×/2× 관계와 R02 alpha-overlap 검증 결과를 기록한다.

## 검증과 수락 기준

- 여섯 visual key × 1×/2×에서 세 protected floor surface mask와 세 front frame의 동일-origin 조합 `108`개는 교집합 0이다. 세 rear frame과의 `rear → floor` 합성 `108`개는 floor가 최상위 source이고 opaque interior RGBA가 floor와 정확히 같다.
- `6×5`, `10×8`, `14×10`, `16×12`, `20×14`, `24×16` 현재 런타임 직사각 layout 각각을 실제 runtime 좌표로 합성했을 때 모든 front alpha와 모든 tile/variant의 protected `S(v,r)` 전역 교집합이 0이고, rear-first 합성에서 floor가 모든 surface의 최상위 source다.
- connected `single`, `straight-x`, `straight-y`, `L` fixture도 같은 front alpha와 rear 합성 조건을 만족한다. center-hole ring과 임의 disconnected sparse layout은 이 승인 결과로 지원을 주장하지 않는다.
- 2×는 자체 native alpha mask로 위 조건을 만족해야 하며, 1× downsample 뒤 생긴 fringe를 포함해 1×도 독립적으로 만족해야 한다.
- 모든 floor frame은 승인된 한 칸 surface footprint를 온전히 보존하고 nonempty이며, 외곽 타일에서도 동일하게 한 장씩 투영된다.
- 모든 front frame은 protected surface와의 교집합이 0인 동시에 지정된 solid opaque core와 non-zero alpha bbox 최소치를 보존한다. rear frame은 raw connected silhouette와 동일 최소치를 보존한다.
- 대표 앞줄 World 오브젝트를 front exterior 앞·뒤에 배치한 depth 회귀에서 기존 world-depth occlusion이 유지된다.
- rear/front 생성 수와 corner 대체 규칙은 승인 connected fixture와 rectangular `floorTiles` 인접 테스트를 계속 통과한다.
- 정상 런타임은 R02만 preload·투영하고 `TilemapLayer`, 통짜 facility shell 또는 R01/R02 혼합으로 우회하지 않는다.
- 1×/2× 브라우저 QA에서 외곽을 포함한 모든 바닥 타일 표면이 온전하게 한 칸씩 보이고, seam·부분 가림·부분 렌더·origin drift가 없다.
- 독립 verifier, 전체 `npm test`, `npm run build`가 모두 통과한 뒤에만 R02를 양산 승인으로 표시한다.

## 변경 기록

- 2026-08-16: 브라우저 QA에서 모든 layout offset을 단일 rear frame에 영구 carve한 결과 phantom triangle hole과 wall 분절이 발생함을 확인. rear는 raw connected frame을 base pass에서 floor보다 먼저 합성하고, front만 전역 alpha-disjoint를 유지하는 하이브리드 소유권으로 정정
- 2026-08-16: 구현 가능성 검증에 따라 보호 대상을 floor 전체 RGBA가 아니라 manifest origin·64×32 basis로 만든 canonical diamond의 1× 1px/2× 2px AA outset과 실제 floor alpha의 교집합 `S(v,r)`로 정정. floor-base side overlap은 허용하고, 승인 layout을 현재 6개 직사각 시설과 connected single/straight/L로 한정. center-hole topology는 별도 frame/instance 계약 대상으로 분리하고 boundary opaque-core/bbox 최소 gate 추가
- 2026-08-16: 초기 조사에서 same-origin 216쌍만으로는 이웃 origin 침범을 잡지 못함을 확인하고 layout-global 검사를 도입. 후속 구현 가능성 검증으로 그 범위와 mask 정의는 바로 위의 canonical top-surface·connected 계약으로 구체화
- 2026-08-16: 사용자 빨간 외곽 영역 요구를 floor surface 배타 alpha 소유권으로 확정. 모든 rear/front boundary와 모든 floor variant의 동일-origin alpha overlap 0, front exterior world-depth occlusion 유지, per-tile atlas Image 조립 유지, R01 불변 보존과 R02 신규 package revision 발급을 수락 계약으로 기록
