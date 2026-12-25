# Cancellable round director

Task6, Story Plasius-LTD/plasius-ltd-site#2661 / Feature2637. Generic library
consumption inherits the host's disabled hearthward.family-playtest.enabled;
the library grants no access. Existing scoring exports stay stable.

Add optional ./director with actual orchestration over supplied RoundChallenge
rules. Host supplies explicit timing, choice selection, monotonic clock/delay,
validity, capture, preparation/playback, analysis, persistence, notices and text.
No browser, native, network or provider imports; no game-specific choices, IDs,
default timing, text, VAD or parsing. Capture push/ready/finish decides onset and
utterance completion; inference latency never changes answer admission.

Choose before input/preparation. Start capture after countdown voice finishes,
schedule opponent voice after reveal delay and reveal choice only after its
playback completes. First typed answer before deadline locks; otherwise wait
for capture readiness after answer interval. Missing capture progress cancels.
Help plays bounded configured teaching then explicit readiness, preserving old
rounds and replaying unscored work. Learning records only completed teaching.
Cancellation aborts awaits, clears reveal and isolates restarted runs/stale
results. Async ports are raced against cancellation and explicit operation
timeout. Exactly-once commit occurs before final announcement; failed final
playback retains the committed result. No retry, reward or save authority.

Tests precede source: fake clocks/capture and deferred promises exercise all
lifecycle/technical failure/cancellation boundaries, readiness/help, once-only
commit, immutable snapshots, invalid timing/text and restart. A second neutral
color exercise uses custom timing/text via packed ESM+CJS optional exports and
strict types. Preserve existing scoring tests/vectors, >=80% combined LCOV for
all changed runtime files, unchanged gates, tests/types/lint/build/privacy/
exact packed exports/full audits. Release only main/cd.yml/production OIDC;
verify source/main CI, registry bytes/signatures/provenance/consumers before
host adoption. Existing trust only, no new stage or local usable publication.
