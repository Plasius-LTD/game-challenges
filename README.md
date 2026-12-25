# @plasius/game-challenges

Pure bounded choice-rule compilation and immutable round-challenge scoring.
Source and delivery are tracked in Task1. Consume only a registry release whose
owning main/production CD, provenance and installed-consumer checks are verified.
Candidate archives, unavailable staging entries and registration markers are
never production dependencies. See [the registration/release boundary](docs/adrs/0002-temporary-registration-cd-only-releases.md).

Verified release: `@plasius/game-challenges@0.0.1`, published by owning main
`cd.yml` / `production` run51826570948. Registry bytes match its sealed artifact;
registry signatures and source/workflow provenance, six independent installed
consumer cases, strict ESM/CJS types and zero-vulnerability audits pass. The
temporary registration stage was rejected and the staging list verified empty.
The provider registration marker is not a usable release.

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
