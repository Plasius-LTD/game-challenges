# ADR0002: Temporary exact-archive registration, then CD releases

Status: Accepted; trusted publisher, CD release and stage cleanup verified,2026-12-25.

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

Owner authentication enrolled trusted publisher
`56ee6553-3ffc-4469-a444-8fb6da897855`: GitHub `Plasius-LTD/game-challenges`,
`cd.yml`, environment `production`. CLI requested allow-publish; npm reported
createPackage/createStagedPackage permissions for this exact binding. Usable release
must be normal main/production OIDC CD from an unused version, with exact-source
CI, registry bytes, signed provenance and real consumer qualification. No
automated staging/approval path or publishing-token fallback is admitted.

After confirming that release, reject the obsolete stage through owner
authentication, verify the stage list is empty and retain its version reservation.
Do not unpublish a usable version or claim the provider marker was removed.
Package registration grants no Mac, game-player or site-administration access.
Task1 remains open until release/cleanup and actual host adoption pass.

## Verified outcome

Reservation PR3 merged `d34beb9ab12229d6fe56d7cfaac675b4b28bbcff` and passed
main CI51825911532. Normal prepare51826294756 produced PR4/version0.0.1;
release source/tag `5fea821738d30f3efd6f6f9b4db0c59fb2ca62d6` passed exact-main
CI51826354018. Approved main/production [CD51826570948](https://github.com/Plasius-LTD/game-challenges/actions/runs/51826570948)
succeeded and finalized v0.0.1 at2026-12-25T18:10:18Z. No local usable
publication, automated stage approval or publishing-token fallback occurred.

Archive17863778160 has SHA256
`0ceda655c2db7900edbc9ad9ab6441c4e1480561d1d5681bf3d07d96ac761a33`;
SBOM17864805237 has no runtime dependencies. Exact archive contents/metadata,
artifact digests/source binding and anonymous registry bytes match. Signed
provenance binds this archive to the exact main source and owning cd.yml.
Anonymous archive and direct-registry installations each passed six independent
consumer cases, strict ESM/CJS types, full audit0 and original-host conformance:
1884 round paths,1884 explicit forfeits and1737 terminal transitions per module.
Registry audit verified three signatures and two attestations.

After those checks, owner-authenticated rejection deleted stage
`2e3eff0d-19d4-4c73-843e-f5cff7804975`; `npm stage list` returned `[]`.
The0.0.0 reservation remains. No claim is made that npm's registration marker
was removed. The usable0.0.1 release remains public; future usable publication
continues exclusively through owning main/production CD.

Tracking: [Task1](https://github.com/Plasius-LTD/game-challenges/issues/1).
