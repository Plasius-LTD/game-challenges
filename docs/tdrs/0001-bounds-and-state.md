# TDR0001: Choice graph and match validation

Require1–16 rule rows, IDs1–80 ASCII characters and at most15 unique beats edges
per row. Each row owns one choice; each distinct pair must have exactly one
winning direction. Policy roundLimit1–32 and voidLimit1–roundLimit are explicit.
Use bounded maps/sets for compilation and bounded replay for match validation.

A match has opponent, rounds and outcome only. Every round has player (choice
or null), opponent choice and recomputed outcome. Reject rounds after terminal
completion, outcomes inconsistent with scores and unknown fields/values. An
explicit forfeit can end an otherwise unfinished match; it cannot override an
already completed winner/draw. All results are detached and deeply frozen.
Inputs are ordinary bounded local JSON-like data, not arbitrary executable
objects. No errors echo supplied values. No authority or reward is inferred.
