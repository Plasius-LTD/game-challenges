# ADR0001: Bounded pure round scoring

Status: Accepted for implementation,2026-12-25.
Tracking: Task1 / site Story2661 / Feature2637. Host rollout inherits its existing
default-disabled feature; this library grants no access or entitlement.

Compile caller-provided complete pairwise choice rules, then resolve bounded
immutable rounds under explicit host round/void limits. Include a standard RPS
rule set and an independent alternate rule set consumer. Recompute serialized
round outcomes and reject inconsistency, unsafe/oversized data and ambiguous
relations. Return detached frozen snapshots with fixed input errors.

`game-runtime` owns simulation, inventory owns physical stock and economy owns
site Tokens; none supplies this scoring behavior. Keep capture, timelines,
localization, authority, effects and host policy outside this first scoring slice.
Those later public extractions are not implied complete by this package.

Use current Schema main5e538ff9c6779797f49d8e7c2d6211707ab93399 for legal,
governance and approved workflows. Reuse its qualified artifact/consumer tooling
from game-inventory16ae2cf. Keep pure finite domain invariants here rather than
introducing a new validation framework; no external runtime dependency is needed.
Both ESM/CJS and declarations must pass real installed consumers. Every runtime
file enters combined LCOV with80%+ gates. Usable release remains normal owning
main/production CD/OIDC with exact-source/registry/provenance verification.
First registration requires its own concrete owner admission; no other package's
exception, local usable publish, stored token or weaker gate is allowed.
