# ADR 0003: Optional host-neutral round director

Status: accepted for Task6; release/adoption pending.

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
