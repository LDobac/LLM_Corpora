# C4-P2 contract audit

Date: 2026-08-15  
Conclusion: no conflict. Five facility package-contract policies were scoped-approved on 2026-08-15 while production remains fail-closed.

## Authorities checked

| Authority | SHA-256 | Audit result |
|---|---|---|
| runtime-package-contract v1.0.0 | `56B37E6423FB1882CE2EA26B5D3743CAECD2A2A01FE309D85F5224449546BDE6` | referenced unchanged |
| runtime schema v1.0.0 | `CFC12FB413FB6DB9E39A01FA9459FF58E3DB640DF7D5E6C0EEE26CE346F75738` | referenced unchanged |
| C4-A B approval | `244C61728B19F93E0CD8B8F8FE677D3185D9456E9B699B20892AD69A768BEF10` | unchanged |
| C4-B W1 approval | `757673BA8A939CBB9D1FEF8E7CBE71B8CDFD85DB556B65B91297F5398A1F3726` | unchanged |
| C4-C K2 approval | `1373D2B70DDD14A71ED6E41C3CF1B87A2E5D9F7210AD4878DB8995744C0D27F9` | unchanged |
| C4-S1 L1 approval | `AA3AF065C23D5F682DA0CCF1636BDEB31E240A0ED7E006191B0BECD86CDC9C1F` | unchanged |
| C4-P1 approval | `9C06AC916C8AC41167294571E8AE608D937F57F69CCC4DB48D11D5786FBDA690` | unchanged |
| common R2 approval | `C545B063BC3F27DCF07AB1D261A89D44C85D7E55C5D2B010B2F1E16721000A93` | scoped look pin only |
| common R2 data | `2E6AB45089334F1223D727BCE5E8E32E0B1FE67F22B6946E22E2952A59EB4CCD` | pinned input |

## Gaps that prevent v1.0 acceptance

1. v1.0 manifest and detached acceptance enumerate only `accepted`; an approval-pending candidate cannot honestly validate as v1.0.
2. v1.0 segmented parts lack part-specific texture representation, state/role binding, and explicit interleave/order constraints needed for `far → interior → front`.
3. v1.0 `axis_mapping` examples are tied to the C0 2x2 footprint; copying the `1.5` mapping to 1x1 facility boundaries would be wrong. C4-P2 therefore uses separate `facility_occupancy` proposal data.
4. Exact stable asset IDs, content crosswalk, package revision, and stableInstanceId grammar are not specified. Only independent-module identity and topology-derived persisted-instance policy are selected.
5. Fixed architectural shadow is scoped-approved disabled/no-baked. Movable-object S2 remains separate; no dummy S2 parameters are invented.
6. The shown D1/N1/E1/CAP1 rigid-four projections are scoped-approved without mirroring. Door swing/handed variants remain unapproved.
7. F1 `0.46 BU` is scoped-approved only for ordinary structural front walls. D1/N1/E1/CAP1 remain full-height, avoiding removal of the D1 leaf/handle and N1 glazing.

## Topology proof

A single rectangular complete-office boundary is a degree-2 closed cycle. W1, D1, and N1 occupy/substitute boundary edges; K2/E1 turn edges; CAP1 terminates an optional open run. No degree-3 or degree-4 node exists, so T/cross are `not-required-for-current-minimum` and were not generated.
