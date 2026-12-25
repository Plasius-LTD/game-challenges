# ADR 0003: Optional host-neutral round director

Status: implemented and registry release verified for Task6.

Keep pure scoring unchanged. Add ./director as a separate optional entry whose
runtime composes supplied rules, clock/capture/voice/analysis/commit ports and
explicit policy/text. This makes cancellation, timed revelation, readiness and
exactly-once completion reusable without loading browser/provider code or
claiming utterance capture ownership. No runtime dependency is added.

Use explicit bounded operation timeouts and abort races so noncooperative ports
do not retain a cancelled run. Host capture decides timely onset; the director
never applies the answer deadline to model completion. Isolate each run and
observe concurrent failures. Authoritative persistence/authentication remain
host duties. Source/main CI and existing main/production OIDC CD precede actual
registry qualification/adoption. Parent site Feature2637 retains disabled
hearthward.family-playtest.enabled; no product access granted.

Source PR7/head98bc4b15 passed CI51860916441 and merged92056439/mainCI51861037336.
Normal prepare51861257464/PR8 produced0.1.0 at691a97322b379e15ee4b323fe8d18f836c060106;
exact-mainCI51861315567 and owning main/production OIDC CD51861492216 succeeded.
Final release published2026-12-25T23:06:49Z, production deployment8851956766.
Archive17878495330 SHA2564de6e94df84e1ea47beabe2d2b89075190829f54ea9c4c493df72f4994156911
and zero-runtime-dependency SBOM17877558612 match pipeline metadata and registry
bytes. Signed SLSA provenance binds source/main/cd.yml; archive and registry
installations each pass10 independent ESM/CJS consumer cases/strict types/full
audits0 and1884 original round paths/1884 forfeits/1737 terminal transitions per
module. No new stage, token, auth scope or local usable publication. At this release checkpoint Task remains
open until actual host adapter and rendered regression gates complete.
