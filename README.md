# @plasius/game-challenges

Pure bounded choice-rule compilation and immutable round-challenge scoring.
Scoring and director delivery are tracked in Tasks1 and6. Consume only a registry release whose
owning main/production CD, provenance and installed-consumer checks are verified.
Candidate archives, unavailable staging entries and registration markers are
never production dependencies. See [the registration/release boundary](docs/adrs/0002-temporary-registration-cd-only-releases.md).

Verified release: `@plasius/game-challenges@0.1.0`, published by owning main
`cd.yml` / `production` run51861492216 at691a97322b379e15ee4b323fe8d18f836c060106.
Registry bytes match its sealed artifact; signatures and source/workflow
provenance, ten independent archive and registry consumer cases, strict ESM/CJS
types and zero-vulnerability audits pass. Existing scoring remains compatible.
The initial0.0.1 registration stage was rejected and its list verified empty;
this additive update required no new stage or owner authentication. The provider
registration marker remains distinct from usable releases.

## Contract

`createRoundChallenge(rules, policy)` compiles1–16 distinct opaque choices and a
complete pairwise beats relation. Every distinct pair has exactly one winner;
duplicate, unknown or self edges and ambiguous pairs are rejected. IDs have1–80
ASCII characters (alphanumeric first; then alphanumeric, colon, dot, underscore
or hyphen). A policy explicitly supplies `roundLimit` (1–32) and `voidLimit`
(1–roundLimit); there are no hidden host-balance defaults.

The returned engine exposes `choices`, `create(opponent)`, `compare(player,
opponent)`, `resolve(match,player,opponent)` and `forfeit(match)`. Null player
choice means a void round, awarding no point. Void-limit takes precedence and
forfeits; at round-limit, points determine player/opponent/draw. Terminal matches
cannot gain rounds. Incoming match outcomes are recomputed and checked. Outputs
are detached/frozen; inputs remain unchanged. Fixed `ChallengeInputError` code
`INVALID_CHALLENGE_INPUT` and message never reflect supplied values.

`createRockPaperScissorsChallenge(policy)` supplies the standard three choices;
`ROCK_PAPER_SCISSORS_CHOICES` is immutable. Imports do not access the DOM, audio,
network, filesystem, clocks or randomness. Use synchronous ESM/CJS plus strict
TypeScript declarations; supported runtime is Node24+ or modern browsers.

Caller data must be bounded ordinary local JSON-like records/arrays. Accessors,
extra/symbol fields and exotic prototypes are rejected; this is not a sandbox for
arbitrary Proxy traps or modified builtins. Host authorization, persistence,
rewards, random choice commitment, timing, speech/capture and UI remain separate
responsibilities. Do not treat a supplied match as authenticated authority.

## Optional round director

`@plasius/game-challenges/director` exports `createChallengeDirector`,
`waitForChallenge` and their types. This separate entry has no runtime dependency
on scoring or a platform; pass a real compiled `RoundChallenge` as its first
argument, explicit policy, authored text and trusted host ports. The root scoring
entry remains unchanged. The optional runtime is included in verified0.1.0 (Task6).

Policy supplies `answerMs`, `captureMs`, `revealMs`, `pollMs`, `stallMs`, `operationMs` as
positive safe integer milliseconds up to300000 (`revealMs` may be zero).
`captureMs` bounds the whole capture wait and must cover the answer interval;
`pollMs` cannot exceed `stallMs`. Capture timeout cancels without scoring.
Explanation has at most32 lines; authored strings/input have at most4096
characters. Configuration containers are trusted host inputs, not a sandbox for
executable getters or callbacks. Invalid values produce fixed `DirectorInputError`.
Clock ports must be finite, nonnegative and monotonic within each run. Optional
`timeout` injects the operation deadline timer separately from cue/poll `wait`;
its default is the abortable real timer helper. Importing the entry starts no timer.

Capture owns timely onset/utterance completion through `push/ready/finish`.
The director chooses before preparation, starts capture after completed countdown,
accepts the first typed answer before the answer interval, waits for timely speech
to finish, and reveals only after delayed choice playback completes. Analysis
has its own operation timeout, never the answer interval. An operation timeout,
stalled capture, invalid actor or voice/analysis failure cancels without scoring.
Preparation, playback, analysis and delay promises are abort-raced; host ports
must still release their own resources when signalled. Ready/help waits are
intentionally user-paced and cancellable. No automatic retry is performed.

`start`, `cancel`, `active`, `snapshot`, `audio`, `answer`, `requestHelp`, `ready`
provide one active run. Help preserves scored history and replays unscored work.
A synchronous commit is invoked once before final speech; host persistence owns
authorization/atomicity. Interrupted final speech preserves a completed result.
No raw capture appears in snapshots, no logs/storage/network are added, and all
prose/default balance remains with the caller. See [design](docs/design/round-director.md)
and [ADR0003](docs/adrs/0003-optional-round-director.md).

## Delivery and development

Schema baseline5e538ff9c6779797f49d8e7c2d6211707ab93399 supplies governance/legal
and the approved tokenless release contract. Qualified Schema-derived package
checks/isolated consumers come from game-inventory16ae2cf. No domain runtime was
copied from either package. Follow `AGENTS.md`, `WORKFLOW.md` and `NFR.md`.

Run `npm ci`, `npm run typecheck`, `npm run lint`, `npm test`,
`npm run test:coverage` and `npm run pack:check`. Combined coverage includes every
runtime file and is gated at80%+. Source/main CI and normal main `cd.yml` /
`production` OIDC publication are required before registry consumption. First
registration requires its own concrete owner admission; no general local
publication or publishing-token fallback is permitted.

Tracking: [Task1](https://github.com/Plasius-LTD/game-challenges/issues/1),
[design](docs/design/round-challenges.md), [decision](docs/adrs/0001-round-scoring.md).
