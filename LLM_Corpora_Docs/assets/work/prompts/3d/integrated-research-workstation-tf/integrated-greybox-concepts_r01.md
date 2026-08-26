# Integrated research workstation TF — deterministic greybox brief r01

## 상태

`execution record · experimental replacement candidates · not approved`

## authoritative visual inputs

- `assets/README.md`, `에셋_제작_규칙.md`, `에셋_기술_규격.md`: 확정 미니어처 디자인 언어, 2:1·64×32, 80px, 방향·광원 규칙
- `assets/references/main_visual_concept.png`: 차가운 컴퓨터 사무실, 둥근 고급 미니어처 실루엣과 재질 분위기
- `assets/references/characters/character_form_anchor_c_r01.png`: 큰 둥근 머리, 압축 몸통, 짧고 굵은 팔다리와 성인 연구원 인상
- `anchor/projection r03`, `anchor/scale r01`: 투영과 실제 1× 기준
- `common-lookdev R2`: scoped greybox 시각 비교용 재질·조명 수치. production material authority가 아니다.
- P1/4B/4C/C0/r04/r05: 실패 패턴과 회귀 비교만을 위한 read-only history. 신규 구조 좌표의 입력이 아니다.

## generation request

Blender에서 책상, 의자, 캐릭터와 착석 작업 자세를 하나의 canonical 0° 시스템으로 처음부터 구성한다. 세 후보는 단순 치수 변형이 아니라 서로 다른 furniture topology, 좌석 이동 방식, 작업면 높이, 캐릭터 비례와 접근 경로를 가져야 한다.

- A `Halo Dock`: open crescent rail + low pedestal chair + rear-left exit
- B `Bridge Bay`: straight bridge desk + sliding sled chair + front-center approach
- C `Sidecar Step`: split-level sidecar desk + swivel chair + side approach

각 후보는 같은 0° source에서 전체 조합을 pivot `(1,1,0)` 주위로 `x′=y, y′=2−x, z′=z` 강체 변환하여 90°를 만든다. 방향별 mesh, pose, scale, offset을 만들지 않는다.

## required outputs per concept

- seated work 0°/90° RGBA at 4× and deterministic 1×
- standing character front/right/back/left at actual 1×
- top 2×2 footprint and ground-contact view
- front/side structure views
- contact/clearance and interaction-envelope overlays
- one review sheet with dimensions and delta summary
- canonical Blender source, JSON metadata, validation and SHA-256 provenance

## hard visual and technical constraints

- logical footprint `[2,2]` in both orientations
- orthographic 2:1, tile `64×32px`, standing crown→ground `80px@1×`
- character 2.5–3 heads tall, adult professional, large round head, compact rounded torso, short thick limbs
- cold gray, graphite, muted steel blue, small cyan functional accents; rounded premium miniature construction
- no floor or baked shadow in body render; review overlays may draw non-authoritative floor guides
- pelvis/seat, back/backrest, both feet/floor and both hands/workpoint must visually meet without obvious penetration
- no obvious mesh intersection, thin stretched limbs, submerged pelvis, floating feet, shoulder-level keyboard, toy-block silhouette or oversized empty desk gap

## approval boundary

The r01 package stops at the first visual choice. It does not create or modify approved, runtime, catalog or game-code authority. Production material, final rig normalization, animation, runtime packaging and authority replacement require a selected concept and a later explicit approval.

