# Character appearance pool R02 — thumbnail and sit-work review

## Acceptance result

R02 is the runtime-accepted replacement for the broken R01 appearance and sit-work output. The approved Character C thumbnails remain the identity authority. The Bridge Bay R02 selected rig, body proportions, and workstation sockets remain the common researcher sit-work authority. The founder uses the same short, thick Bridge-proportioned body but is solved against the Personal PC R03 station sockets used by the office scene.

No R01 assets or locked workstation bytes were overwritten. Every R02 actor is rendered on the shared full canvas with transparent background; there is no crop, screen offset, or per-frame display-origin correction.

## Authorities

- Identity: `character/appearance-thumbnails`, revision `character-thumbnails-r01`, approved Character C
- Identity anchor SHA-256: `701281A254D7C3910D41500F267D713556C676574A4C381793EDC20B06BB85EA`
- Research workstation: `furniture/research-seat`, revision `bridge-bay-r02p01`
- Locked Bridge Bay source SHA-256: `7E36FEB8DEC3E8996C1AF840DB2D793B61851E269816BAFEBB24CEC6D260C526`
- Founder workstation: `equipment/personal-pc-desk`, revision `personal-pc-desk-r03`
- Personal PC source SHA-256: `B9F5D672C2F51D0F272713FD533E6CA6D2AC0F872C643A4DB55C7B26BAEA1337`

## Appearance gate

The review board pairs all eleven approved R01 thumbnails with an R02 identity render and the final workstation composite. All profiles share the 2.58-head Bridge body while retaining recognizable hair, eyewear, facial hair, clothing silhouette, and palette cues. Every profile uses a thumbnail-derived deep black or dark-brown, rough, zero-specular hair treatment rather than the washed shared grey from the earlier render. The founder's shaggy hair uses a dark cap with low, flattened, pointed layers rather than the former round-bun cluster or spike crown. Lim Sion's textured style uses tapered spiky leaves; Park Junho's curly style alone retains round curl clusters.

Review board:

`public/assets/runtime/character/appearance-pool/r02/character-appearance-pool-r02.identity-and-sit-work-review.png`

Review board SHA-256: `8A845C8A5849F8599D22B3A1EAB8BEF71FB1C7DDB41D4E793E76D5213D6D5F84`

## Sit-work gate

- 11 profile Blend sources
- 11 identity renders and 11 final workstation composites
- 8 back frames for all 11 profiles at 1x and 2x
- 8 `o000/right` and 8 `o090/left` frames for each of 10 researchers at 1x and 2x
- 496 actor PNG representations, plus the review board
- At least four distinct 2x frame hashes per clip
- Moving hand/elbow/head signal with fixed pelvis, back, soles, and palms
- Per-frame palm and other contact residuals no greater than 0.005 BU
- Per-frame gaze and collision evidence for the founder and both researcher orientations
- Every researcher `o090` socket record is the exact rigid transform of its matching `o000` frame
- Actor-only render and furniture mutation prohibition: PASS
- Legacy screen-offset fields: absent

## Runtime records

- Main manifest SHA-256: `8889459F6CBCD3DFE05B076DAA1207E6BEA093F0BDA892524E42814B6015D8D6`
- Research-seat clips SHA-256: `4A61527575BC8E8D8ACD3EB7C32B4E5F613B2278D85ED775C7AA3D32D9EBA58D`
- Technical validation SHA-256: `086277E2D4FB91A3EFF6776929719F4C4105824E1B261579C4CAC9583124AAF9`

Focused Python validation: 15 tests passed.
