# Bridge Bay r02p01 runtime consumer audit

- Audit date: 2026-08-15
- Candidate: `furniture/research-seat.bridge-bay-r02p01`
- Scope: authoring package only; no registration or promotion is claimed.

## Current consumer capability

`OfficeScene` currently projects furniture procedurally and projects the assigned
researcher as a separate domain circle. `PlacedInventoryItemState` has no
orientation or rotation field. Therefore this package preserves `o000` and
`o090` as authoring/runtime-target representations but does not claim that either
orientation or any interaction state is currently selectable by the consumer.

The default furniture layer is `static-empty-seat`. Character layers belong only
to the assigned-workstation presentation and must never be baked into the static
furniture texture. The chair remains a separate movable layer.

## Handoff blockers

1. The current catalog footprint for `furniture/research-seat` is 2x1, while the
   approved Bridge Bay visual candidate has a 2x2 footprint.
2. Placed inventory state cannot preserve orientation/rotation.
3. OfficeScene has no component/state layer compositor, shared world-depth input,
   or package-manifest registration path for this candidate.
4. The researcher domain projection is independent of the furniture projection;
   state/contact mapping requires an explicit controller boundary.

No `src/`, catalog, save model, approved authority, acceptance, or supersession
record is changed by this production export.
