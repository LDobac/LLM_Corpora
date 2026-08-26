# Character appearance pool R01 — identity review

## Decision boundary

This is a reusable appearance pool, not a fixed gameplay roster. The profile names and genders are asset metadata only. Candidate count, recruitment, researcher instance IDs, saves, and UI labels remain unchanged.

The existing G r04 approval supplies only the common connected body structure, proportions, armature envelope, and semantic-anchor basis. This draft does not modify or broaden that approval. It does not modify any chair, desk, workstation render layer, or runtime package.

## Review lineup

| Position | Asset ID | Name | Gender | Primary read |
| --- | --- | --- | --- | --- |
| Top 1 | `founder-kang-dohyeon` | 강도현 | Male | Shaggy hair, full beard, round glasses, check flannel, developer-nerd |
| Top 2 | `researcher-seo-yuna` | 서윤아 | Female | Bob, round glasses, teal cardigan |
| Top 3 | `researcher-han-jimin` | 한지민 | Female | Low ponytail, rust turtleneck, cropped jacket |
| Top 4 | `researcher-oh-minseo` | 오민서 | Female | Short waves, lilac overshirt |
| Top 5 | `researcher-kim-taeo` | 김태오 | Male | Side part, square glasses, blue oxford |
| Bottom 1 | `researcher-park-junho` | 박준호 | Male | Curly crop, mustard sweater vest |
| Bottom 2 | `researcher-lee-doyun` | 이도윤 | Male | Buzz cut, olive field overshirt |
| Bottom 3 | `researcher-choi-hyunwoo` | 최현우 | Male | Wavy hair, hoodie under blazer |
| Bottom 4 | `researcher-kang-minjae` | 강민재 | Male | Center part, rectangular glasses, turtleneck |
| Bottom 5 | `researcher-lim-sion` | 임시온 | Male | Textured hair, moss work shirt |
| Bottom 6 | `researcher-bae-jihun` | 배지훈 | Male | Shaved sides, burgundy cardigan |

Researcher pool count: exactly 10, with 3 female and 7 male profiles.

## Generation record

- Mode: `imagegen-stylized-concept`
- Purpose: identity and clothing anchor only; not a runtime bitmap or Blender production asset
- References: G-connected-human r04 visual review for structure; Character C form anchor r01 for soft low-poly language
- Prompt summary: exactly 11 adult characters on one neutral lineup sheet, founder plus ten named researcher appearances, fixed shared G proportions and anchors, appearance-only differentiation, no furniture or environment
- Image SHA-256: `701281A254D7C3910D41500F267D713556C676574A4C381793EDC20B06BB85EA`

## Gate

The user's sit-work-only production instruction authorized reconstruction of the eleven appearances as Blender candidate meshes/materials. The generated batch keeps the common G rig/rest contract, emits actor-only frames, and does not generate or modify furniture.

Production candidate result:

- 11 profile Blend sources
- 8 sit-work frames per profile at 8 fps
- 1x and 2x actor PNGs: 176 files
- G core vertex mask and rig rest preserved for every profile
- pelvis/back/soles/palms/gaze contacts, unit scale, semantic joint continuity, full appearance collision, and actual-1x alpha continuity: PASS
- runtime acceptance remains false pending visual review

Review sheet: `public/assets/runtime/character/appearance-pool/r01/character-appearance-pool-r01.sit-work-review.png`
