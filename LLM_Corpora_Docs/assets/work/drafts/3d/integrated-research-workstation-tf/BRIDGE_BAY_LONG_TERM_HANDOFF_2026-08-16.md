# Bridge Bay integrated research workstation — long-term handoff

- Audit date: 2026-08-16 (Asia/Seoul)
- Scope: Bridge Bay integrated-research-workstation TF only
- Stable asset ID: `furniture/research-seat`
- Authority revision: `bridge-bay-r02`
- Production package revision: `bridge-bay-r02p01`
- Candidate key: `furniture/research-seat.bridge-bay-r02p01`

## 1. Purpose and final status

Bridge Bay replaces the former C0 research-seat authority without changing the stable gameplay or visual asset ID. The Bridge Bay r02 integrated visual is approved, the authority supersession is active, and the detached r02p01 runtime package acceptance is complete. The later authority-pointer sync acceptance is also complete and records that no payload bytes, texture keys, URLs, geometry, origin, depth, shadow, or material-role mappings changed.

The status boundary is deliberately split:

- **COMPLETE / APPROVED:** Bridge Bay r02 visual approval, authority supersession, strict-v1 authoring/runtime-target package, deterministic provenance, detached 179-file hash lock, and authority-pointer sync acceptance.
- **HOLD:** game catalog integration, orientation-domain design, image preload/manifest registration, layer/state compositor, WebGL runtime verification, and deployment. The package index's `runtime_registered=false` and `production_approved=false` describe this consumer/deployment boundary; they do not revoke the accepted package or active authority records.

Do not treat acceptance as proof that the current game consumes or displays Bridge Bay. It does not yet do so.

Quick links: [active authority](../../../approved/3d/integrated-research-workstation-tf/research-seat_bridge-bay-r02.authority-supersession.yaml), [visual approval](../../../approved/3d/integrated-research-workstation-tf/bridge-bay-selected_r02.scoped-visual-approval.yaml), [detached acceptance](../../../approved/runtime-packaging/research-seat_bridge-bay-r02p01.runtime-package-acceptance.json), [package index](production-package/bridge-bay-r02p01.integrated-package-index.json), [validation](production-package/bridge-bay-r02p01.validation.json), [provenance](production-package/bridge-bay-r02p01.provenance.json), and [actual-1x review](../../../review/runtime/furniture/research-seat/bridge-bay-r02p01/bridge-bay-r02p01_package-review-actual-1x.png).

## 2. Canonical chain and current SHA-256

These file bytes are the authority chain audited on 2026-08-16. A directory has no intrinsic SHA-256; the runtime package directory is locked per file by the detached acceptance record.

| Role | Absolute path | SHA-256 |
| --- | --- | --- |
| Active authority supersession | `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\3d\integrated-research-workstation-tf\research-seat_bridge-bay-r02.authority-supersession.yaml` | `86330DC11DB2EAEDD81F98EDC0431589AD44837EB729618050BA11515B061F2B` |
| Scoped visual approval | `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\3d\integrated-research-workstation-tf\bridge-bay-selected_r02.scoped-visual-approval.yaml` | `853A730E5AB2EF7B6F596A0599C59323A35931BA91EC13C1ED25B25A9A8E1E00` |
| Detached package acceptance (179 locked files) | `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\runtime-packaging\research-seat_bridge-bay-r02p01.runtime-package-acceptance.json` | `BC9C14CF277E28C04C379D521EED3ECB0ADCEED9B384DA0D859EE425152A7EED` |
| Authority-pointer sync acceptance | `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\runtime-packaging\research-seat_bridge-bay-r02p01.authority-pointer-sync-r02c01.acceptance.json` | `B808DAD5DC64D526419C49013053570F63D58E9C73BB4C8D5C0720C05960858C` |
| Integrated package index | `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\integrated-research-workstation-tf\production-package\bridge-bay-r02p01.integrated-package-index.json` | `249C1A052D67961BD934A5B28E2CA044A812468B2689B9AEF0A54716F70F0C1F` |
| Package validation | `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\integrated-research-workstation-tf\production-package\bridge-bay-r02p01.validation.json` | `37C6CD036DE297F4271DCA19C1D1A2398240EC096AA3A2A01AA9D659C6B8474B` |
| Deterministic provenance | `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\integrated-research-workstation-tf\production-package\bridge-bay-r02p01.provenance.json` | `6BA81730EA85305C502C1D4CEBD96BAC40AF271E4343CE401ACA93BA6E77C01F` |
| Canonical Blender source | `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\integrated-research-workstation-tf\concept-b_bridge-bay-selected_r02.blend` | `7E36FEB8DEC3E8996C1AF840DB2D793B61851E269816BAFEBB24CEC6D260C526` |
| Approved final visual review | `C:\Workspace\LLM_Corpora_Docs\assets\work\review\3d\integrated-research-workstation-tf\integrated-research-workstation_bridge-bay-selected_final-review_r02.png` | `EB67B7E639211D9FF7F504D5FF2370E4304E12428745E7121B44DD73F6898257` |
| Actual-1x package review | `C:\Workspace\LLM_Corpora_Docs\assets\work\review\runtime\furniture\research-seat\bridge-bay-r02p01\bridge-bay-r02p01_package-review-actual-1x.png` | `7A0791F4CD245DDF0B61A385FD7E708A83AF2B683D2C5617EB617C310DE65AC1` |
| Strict contract v1 | `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\runtime-packaging\runtime-package-contract_v1.0.0.md` | `56B37E6423FB1882CE2EA26B5D3743CAECD2A2A01FE309D85F5224449546BDE6` |
| JSON Schema 2020-12 authority | `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\runtime-packaging\runtime-package-contract_v1.0.0.schema.json` | `CFC12FB413FB6DB9E39A01FA9459FF58E3DB640DF7D5E6C0EEE26CE346F75738` |

Runtime package directory: `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\runtime\furniture\research-seat\bridge-bay-r02p01`. It contains 84 component files. Use the detached acceptance's 179 `locked_files` entries—not a timestamp or directory name—as the byte-level acceptance lock.

Any change to an authority, package, or locked byte requires a new revision and a new acceptance record. Never “repair” a mismatch in place.

## 3. Superseded and historical evidence

C0 is no longer eligible for new release selection. Its files remain immutable, hash-addressable history and must not be deleted, modified, relabeled as current, or used as a fallback payload for a new release.

| Historical role | Absolute path | SHA-256 | Disposition |
| --- | --- | --- | --- |
| C0 runtime acceptance | `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\runtime-packaging\c0-research-seat_c0-r02t01.runtime-package-acceptance.json` | `6A019404C9F0D8315679C52578F6ABC809928A66224CFB6A0606FDD60C154679` | Historical/deprecated; no new-release selection |
| C0 scoped visual approval | `C:\Workspace\LLM_Corpora_Docs\assets\work\approved\3d\research-seat-runtime-candidate\research-seat_c0-r02t01.scoped-visual-approval.yaml` | `F45AC895E826DE21B84AE377F9B4871D5C2A0CFCB3FB99F2748B82E1DB838A65` | Historical/deprecated |
| C0 authoring manifest | `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\runtime\furniture\research-seat\c0-r02t01\manifest.json` | `8251BE8F8629E05D7EA4E48DF12413BDD028FD6C2ACD46FEC263B865A2F75415` | Preserve unchanged |
| P1 character structure | `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\character-pilot\character-c_structure-pilot_r01.blend` | `ADC1E2B09818B32F38B689CC94B4DA4FD84892E15B21A8DB24DAEAAC5FFB7CF0` | Deprecated only for research-seat workstation integration; unrelated character authority is unchanged |
| P2 contact exploration | `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\character-pilot\character-c_seated-contact-feasibility_r01.metadata.yaml` | `1B5FE5CE48286DC2F08006D109437C7E448F3DF19B0DCFB3894B894AFBF34274` | Historical failed-integration evidence |
| Gate 4B desk/chair | `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\research-seat-pilot\research-seat-pilot_chair-desk_0deg-greybox_r02t01.blend` | `66E09CD3B019C39C9E5A3AE1BFFAFE1459144202E0DA3704743A489A6E09ADEE` | Superseded workstation structure; preserve history |
| Gate 4C seated contact | `C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\research-seat-pilot\research-seat-pilot_mannequin-desk-chair_0deg-greybox_r01t01.blend` | `5805A5577349646F0FBC5D0007B371D4A79F94A5493031A083C8CE286CFADE55` | Superseded workstation contact; preserve history |

Bridge Bay's researcher rig authority applies only while a researcher is assigned to `furniture/research-seat`. It does not replace founder, unassigned researcher, general idle/walk, or unrelated character authority. Common lookdev/material authority is not deprecated by this workstation supersession.

## 4. Stable identity and package contract

### Geometry and orientation

- Stable ID remains `furniture/research-seat`; `identity_change=false`.
- Authority revision is `bridge-bay-r02`; package revision is `bridge-bay-r02p01`.
- Both `o000` and `o090` use logical footprint `[2, 2]`.
- `o090` is the rigid transform `[y, 2-x, z]` about pivot `[1.0, 1.0, 0.0]`; do not remodel, re-pose, rescale, or add direction-specific image offsets.
- Fixed 2:1 orthographic projection uses 1x tile pixels `[64, 32]`.
- Every component/state shares crop `256x205` at 1x and `512x410` at 2x, with no direction-specific offset.
- Pixel-authoritative 1x origin is `[128.000046, 118.637338]` for both orientations.

### Layer and state separation

- Static furniture, movable interaction chair, assigned-workstation character state, and the S2 engine shadow pass are separate layers.
- Default empty furniture is `static-empty-seat`, composed from `static` plus `chair-in`, and contains no character.
- Character pixels must never be baked into the empty furniture body. Full composites are review-only.
- The six preserved states are `approach`, `pre_sit`, `sit_out`, `work`, `exit_sit`, and `depart` (frames 10, 20, 30, 45, 60, 75).
- All six currently have `runtime_supported=false`. Preserve them in the package; do not guess-register animations or state transitions.
- The exact work decomposition uses the visible-fragment components `work-static-visible`, `work-character-visible`, and `work-chair-visible`. Consumers must read the manifest/index alpha-over and occlusion metadata rather than infer draw order from asset names.
- The accepted work contacts are pelvis–seat, back–backrest, both feet–floor, and both hands–keyboard. Hit, bounds, occlusion, contact, and state metadata travel with the strict-v1 manifest/metadata documents; do not replace them with hard-coded scene branches.

### Identity, depth, shadow, and resolution

- A3 identity resolution uses revisioned keys with 1x as default and an explicit 2x tier displayed at scale `0.5`; there is no runtime master representation.
- The canonical texture-key shape is `llm.asset::<asset-id>::bridge-bay-r02p01::<orientation>::<resolution>`.
- Shared world-depth sort input is `(round(worldDepthAnchor.y*1024), round(worldDepthAnchor.x*1024), stableInstanceId)` across `floor/base`, `S2-shadow`, `occludable-world`, `overlay`, and `UI` passes. Do not introduce class bands.
- Shadow policy is S2's separate renderer-common eight-ring ellipse, sRGB `#0B1722`. Body PNGs contain no baked floor shadow.
- Strict production loading is fail-closed. Any explicit development fallback must remain separate from production acceptance and cannot silently select C0.

## 5. TF ownership and unchanged systems

This TF's document/asset scope consists of Bridge Bay concept/source, metadata, renders, review evidence, production-package tooling and records, runtime-target component payload, visual approval, authority supersession, detached acceptance, and pointer-sync acceptance under `C:\Workspace\LLM_Corpora_Docs\assets\work`.

This TF did **not** change production source code under `C:\Users\yikol\.codex\worktrees\0699\LLM_Corpora\src`, the catalog/runtime integration, save/domain state, facility/C1/C2/C3 folders, or deployed public assets. This 2026-08-16 audit changes only this Markdown handoff; it does not modify Blender, PNG, JSON/YAML authority/package payload, approval/acceptance records, catalog, runtime, or code.

## 6. Validation evidence

| Check | Result | Boundary |
| --- | --- | --- |
| Python unit tests | `6/6 PASS` | Re-run read-only with Blender 5.1 bundled Python and `-B` during this audit |
| Strict schema v1 | `36/36 PASS` | JSON Schema 2020-12 recorded validation |
| Runtime PNG inventory | `48/48 PASS` | 12 components × 2 orientations × 2 resolutions |
| Runtime master files | `0` | Only 1x/2x runtime representations allowed |
| Approved work visual | `o000` and `o090`: RGBA MAE `0.0/255`, max error `0`, alpha exact, pixel exact | No new visual gate required for accepted work output |
| Non-work preserved states | maximum RGBA MAE `0.787505/255` | Within recorded threshold `5.0/255`; authoring-preserved, not runtime-supported |
| Deterministic regeneration | `92/92 unchanged` | Last completed deterministic rerun; not regenerated during this documentation-only audit |
| Detached acceptance lock | `179` files | Current acceptance record; each path and hash must match |
| `npm test` / `npm run build` | Not run / not applicable to this TF package-document task | Must run when runtime/catalog integration changes code |
| WebGL runtime test | Not run / not applicable before integration | Required after preload/compositor/registration work exists |

The package validation also records shared crop/origin equality, transparent RGB zero for alpha-zero pixels, no character baked into the static layer, and no forbidden runtime master.

## 7. Main and commit status

`C:\Workspace\LLM_Corpora_Docs` is not a Git repository in the audited environment, so there is no Docs branch, commit, or evidence that these asset records are on `main`. Main incorporation is therefore **unverified / not evidenced**, not assumed.

The code worktree `C:\Users\yikol\.codex\worktrees\0699\LLM_Corpora` was clean at audit time and detached at commit `a3c76bf8865b2b6dfd686414a378e8eb3b381938`. That commit identifies code context only; Bridge Bay Docs assets are outside that Git repository, and the commit does not prove their incorporation. There is no Bridge Bay TF code commit to report.

## 8. HOLD items, prohibitions, and next gate

The next gate is explicit runtime integration followed by code tests/build and WebGL visual verification. Until that gate passes:

1. Update the stable catalog footprint from current `[2, 1]` to authoritative `[2, 2]`, with catalog/content tests and documentation required by the code repository conventions.
2. Resolve orientation explicitly at the domain/save-model boundary. `PlacedInventoryItemState` currently has no orientation/rotation field; do not invent a rendering-only orientation default that state cannot preserve.
3. Add a strict-v1 package loader, A3 1x/2x selection, image preload/manifest registration, and a shared-origin static/chair/character compositor.
4. Preserve furniture/researcher domain separation and use package world-depth, hit/bounds, occlusion, contact, state, and S2 shadow metadata.
5. Do not register any of the six interaction states by guesswork. An explicit state/controller design and tests are required first.
6. Do not delete or mutate C0/P1/P2/4B/4C evidence. Do not silently fall back to C0 for a new release.
7. Do not edit any accepted/locked Bridge Bay byte in place. Make a new revision and acceptance if a payload or contract must change.
8. If runtime integration produces a result visually different from the approved r02 work image or accepted actual-1x review, stop and request a new visual gate before deployment.

## 9. First-worker verification in a new task

Run these checks before changing runtime/catalog code. They are read-only.

### A. Verify the detached 179-file lock

```powershell
$acceptancePath = 'C:\Workspace\LLM_Corpora_Docs\assets\work\approved\runtime-packaging\research-seat_bridge-bay-r02p01.runtime-package-acceptance.json'
$acceptance = Get-Content -Raw -LiteralPath $acceptancePath | ConvertFrom-Json
$lockFailures = @($acceptance.locked_files | ForEach-Object {
    if (-not (Test-Path -LiteralPath $_.path)) {
        [pscustomobject]@{ Path = $_.path; Problem = 'missing' }
    } else {
        $actual = (Get-FileHash -Algorithm SHA256 -LiteralPath $_.path).Hash
        if ($actual -ne $_.sha256) {
            [pscustomobject]@{ Path = $_.path; Problem = "hash $actual != $($_.sha256)" }
        }
    }
})
[pscustomobject]@{ Locked = $acceptance.locked_files.Count; Failures = $lockFailures.Count }
$lockFailures
```

Expected: `Locked=179`, `Failures=0`.

### B. Re-run strict schema validation without rewriting package records

```powershell
$validationPath = 'C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\integrated-research-workstation-tf\production-package\bridge-bay-r02p01.validation.json'
$validation = Get-Content -Raw -LiteralPath $validationPath | ConvertFrom-Json
$schemaPath = $validation.contract_schema.path
$schemaFailures = @($validation.schema_documents | ForEach-Object {
    try {
        if (-not (Get-Content -Raw -LiteralPath $_.path | Test-Json -SchemaFile $schemaPath -ErrorAction Stop)) { $_.path }
    } catch { "$($_.path): $($_.Exception.Message)" }
})
[pscustomobject]@{ Documents = $validation.schema_documents.Count; Failures = $schemaFailures.Count }
$schemaFailures
```

Expected: `Documents=36`, `Failures=0`.

### C. Re-run the six contract unit tests with bundled Python

```powershell
& 'C:\Program Files\Blender Foundation\Blender 5.1\5.1\python\bin\python.exe' -B -m unittest discover `
  -s 'C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\integrated-research-workstation-tf\production-package' `
  -p 'test_bridge_bay_runtime_spec.py' -v
```

Expected: `Ran 6 tests`, `OK`. Keep `-B` to prevent new bytecode files. Do not run `validate_bridge_bay_runtime.py` as a read-only check: that script rewrites validation/provenance JSON even on success.

### D. Confirm package inventory and HOLD boundary

```powershell
$runtimePackage = 'C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\runtime\furniture\research-seat\bridge-bay-r02p01'
$pngs = @(Get-ChildItem -LiteralPath $runtimePackage -File -Filter '*.png')
$masters = @(Get-ChildItem -LiteralPath $runtimePackage -File | Where-Object Name -Match 'master')
[pscustomobject]@{ RuntimePng = $pngs.Count; RuntimeMaster = $masters.Count }
```

Expected: `RuntimePng=48`, `RuntimeMaster=0`. Then inspect the package index and current catalog/domain consumer before editing: confirm current catalog footprint `[2,1]`, missing orientation field, and missing preload/compositor/registration are still true rather than relying on this handoff as live code authority.

After runtime integration is implemented, run `npm test` and `npm run build` from `C:\Users\yikol\.codex\worktrees\0699\LLM_Corpora`, then perform a WebGL smoke/visual comparison at actual 1x for both orientations and supported states. A visually different result requires a new visual gate.

## 10. Provenance/context that is not authority

- Source thread ID `01a000e7-80e4-7642-824b-ac56010ad046` is provenance/context only. It is not an approval, package, acceptance, or authority record.
- Absolute code worktree path `C:\Users\yikol\.codex\worktrees\0699\LLM_Corpora` is environment context only. It is not authority and may not exist in a future task.
- Absolute Docs paths above identify the audited files, but authority comes from the accepted record contents and their locked hashes, not from path spelling, chat memory, timestamps, or this handoff.
- When this handoff and a canonical locked record disagree, stop. Verify hashes and follow the canonical record; do not “fix” authority based on chat text.
