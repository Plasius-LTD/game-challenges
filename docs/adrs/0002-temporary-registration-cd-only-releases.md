# ADR0002: Temporary exact-archive registration, then CD releases

Status: Accepted; trusted publisher and usable release pending,2026-12-25.

The owner explicitly authorized temporary staging of the reviewed pipeline
archive to confirm CD, followed by deleting the staging entry and routing all
usable publication through CD. This admission is only for this exact package
and archive. It does not authorize a local usable release, stored publishing
credential, fabricated placeholder, stage approval or another package's staging.

Read-only [pack51768075978](https://github.com/Plasius-LTD/game-challenges/actions/runs/51768075978),
attempt1/main source `e0a780a7cf69984da6c1a50fb24f13111a8c9aea`, produced
archive17840739756, SHA256
`26c61a34c13ba90dd228e7f00fccb1e1163e1912fa7117aa49e3e879936af6e5`.
Source/main CI, exact archive/SBOM inventory, independent installed ESM/CJS/types,
audits and original host scoring vectors passed before registration.

That archive was staged with scripts disabled/public access as
`2e3eff0d-19d4-4c73-843e-f5cff7804975`. Its actual stage-ID-suffixed downloaded
tarball matches the SHA256 above; do not confuse npm's metadata filename with
the physical download filename. Reserve0.0.0 in normal release preparation;
never approve or consume the stage. The provider's registration marker is
distinct from a usable library version.

Intended trusted publisher: GitHub `Plasius-LTD/game-challenges`, `cd.yml`,
environment `production`. Enrollment requires owner authentication. Record its
actual resulting identity/permissions before claiming success. Usable release
must be normal main/production OIDC CD from an unused version, with exact-source
CI, registry bytes, signed provenance and real consumer qualification. No
automated staging/approval path or publishing-token fallback is admitted.

After confirming that release, reject the obsolete stage through owner
authentication, verify the stage list is empty and retain its version reservation.
Do not unpublish a usable version or claim the provider marker was removed.
Package registration grants no Mac, game-player or site-administration access.
Task1 remains open until release/cleanup and actual host adoption pass.

Tracking: [Task1](https://github.com/Plasius-LTD/game-challenges/issues/1).
