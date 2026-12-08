# A008-0227 — State-driven execution capability/gap analysis

- **Task ID:** A008-0227
- **Status:** Complete (local research; non-authoritative)
- **Owner:** A008
- **Created:** 2026-12-08
- **A008 evidence baseline:** `46c6dadde1bf112e11e23b52c0ac32a2edfcc415`

## Necessity and frozen scope

- Authority: `docs/PROJECT_BRIEF.md` PC-LF-03, PC-LF-04, PC-LF-10, reviewed at
  contract revision `46c6dadde1bf112e11e23b52c0ac32a2edfcc415`.
- Outcome: compare the non-authoritative state-driven execution proposal with
  A008 implementation and the exact ACME 0.1.7 release surface before any
  adoption is considered.
- Scope: capability map, gap analysis, one primary REUSE/ADAPT/COMPOSE/EXTEND/
  NEW/RETIRE/UNKNOWN classification per need, source-linked findings, current
  status, journal, archive and handoff.
- Exclusions: code/runtime/dependency changes, mutable ACME development source as
  release authority, live provider calls, install/build/benchmarks, migration or
  architecture decision.

## Result

The full matrix and evidence are in
[`docs/concepts_sandbox/A008-0227_execution-architecture-capability-gap-analysis.md`](../concepts_sandbox/A008-0227_execution-architecture-capability-gap-analysis.md).

- **REUSE (1):** A008 already uses ACME for model/provider execution only.
- **ADAPT (4):** stable identity mapping, state integration, context projection,
  evaluation integration.
- **COMPOSE (5):** evidence/replay with A008 effect fences, validation and tool
  policy, outbox plus orchestration, distinct A008/ACME memory owners, recovery.
- **EXTEND (1):** A008-owned durable persistence for an ACME-compatible state /
  evidence commit boundary.
- **NEW (1):** domain-operation dependency scheduling/progression; the existing
  A008 run queue and ACME outbox do not provide it.
- **UNKNOWN (3):** domain ExecutionEngine fit, same-run subagent orchestration,
  and migration/retirement. **RETIRE (0):** no existing A008 function is shown
  to be redundant.

The ACME 0.1.7 core APIs are present in the published release declarations; A008
currently consumes the embedded model runtime, not the separate domain execution
engine. The published runtime defaults to an in-memory model execution
repository when none is injected. No architecture decision or product benefit
is asserted. Unknowns and smallest next verification questions remain in the
report.

## Verification and limits

- Confirmed the A008-0227 claim in `docs/TASK_IDS.md` on the supplied baseline;
  charter was frozen Ready before research.
- Compared proposal §§5–20, A008 sources and the `0.1.7`-locked published package
  manifests/declarations. No ACME package was installed; release artifacts were
  read from version-pinned unpkg URLs.
- A bounded search of 1,099 A008 `.ts`/`.md` files found model-runtime use and no
  domain `createExecutionEngine`, `createStateEngine` or evaluation import.
- No source code, runtime configuration or dependency/lockfile was changed.
  No build, test suite, package install, benchmark or live provider call was
  necessary or authorized for this research task.
- Final whitespace verification: `git diff --check` — see A008-0227 handoff.

## Follow-up

No blocker remains for the bounded investigation. Any pilot, adoption decision,
implementation or migration needs a separate reviewed charter and must preserve
A008's accepted local-durability, session/workspace, tool-permission and semantic
memory ownership constraints.
