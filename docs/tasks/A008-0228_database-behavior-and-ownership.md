# A008-0228 — database behavior and ownership review

Task ID: A008-0228
Parent Task: None
Status: Ready
Owner: A008 (task owner); Rickard (operator)
Created: 2026-12-09
Last updated: 2026-12-09
Charter frozen at: 2026-12-09; contract revision `2b21930af873adf3fdcd4a0975ba660d629e2713`

## Read First

- `AGENTS.md`
- `docs/TASK_WORKFLOW.md`
- `docs/PROJECT_BRIEF.md`
- `docs/CURRENT_STATUS.md`
- `docs/SYSTEMDOC.md`
- `docs/adr/0055-durable-sessions-and-process-ownership.md`
- `docs/adr/0057-checkpointed-turn-recovery.md`
- `docs/adr/0064-durable-reducer-recovery.md`

## Task Summary

The current project has multiple durable SQLite-backed subsystems, including
platform session/run state and project semantic memory. Their distinct purposes
do not by themselves establish either duplicate ownership or good resource
lifecycle. Trace the implemented ownership, connection and transaction
boundaries, then report any evidence-backed risks and smallest justified
improvements. This is a research and documentation task; it does not authorize
runtime or schema changes.

## Task Charter

### Goal

Produce a source-linked review of database responsibilities and runtime behavior
that establishes which component owns each persisted state domain, how database
connections and transactions are created, shared, and closed, and whether the
observed behavior supports concerns about double ownership or unnecessarily
long-lived connections/transactions. Identify proportionate improvements only
where the inspected evidence supports them.

### Primary Deliverable

A bounded, non-authoritative research report at
`docs/concepts_sandbox/A008-0228_database-behavior-and-ownership.md`. It will
record the observed database inventory, ownership map, connection/transaction
lifecycle, evidence and uncertainty, and prioritized improvement opportunities
(or state explicitly when a suspected issue is not substantiated). It is not an
architecture decision or authorization to implement recommendations.

### In Scope

- Inventory in-repository database-backed persistence reachable from the A008
  runtime, beginning with PlatformStore/SQLite schema and coordinator ownership,
  project-workspace persistence, and semantic-memory SQLite repositories. Trace
  their factories/callers and shutdown/disposal paths; include other local
  database-backed adapters discovered in those paths only when relevant to the
  task's ownership/lifecycle questions.
- For each persisted domain, identify canonical owner, stored responsibilities,
  database path/configuration, process/object owner, and whether another
  component maintains overlapping state. Distinguish intentional separation or
  projection from competing ownership; do not infer duplication merely from
  multiple SQLite files or repositories.
- Inspect connection construction, reuse/caching, close/dispose, process and
  host shutdown, test teardown, schema migration, and transaction boundaries.
  Establish whether transactions contain only synchronous local database work
  or span unrelated/awaited work, using source and existing tests as evidence.
- Assess the user-raised risks of duplicate ownership and unnecessary open
  connections/transactions. Separate verified behavior, deductions, hypotheses,
  and unknowns; make no performance, leak, or concurrency claim without suitable
  evidence.
- Recommend only the smallest evidence-backed follow-up actions, with an
  explicit owner and verification question where useful. Keep proposals
  non-binding and prioritize by demonstrated risk.
- Update `SYSTEMDOC.md` only for verified current implementation details that
  are missing or materially incomplete; update `CURRENT_STATUS.md` with the
  bounded task outcome. Add the task journal entry and handoff, archive the
  completed charter, and update the task/handoff/archive indexes.

### Out of Scope

- Any application/runtime, database schema, migration, connection-pool,
  transaction, retention, data, provider, or dependency change.
- Editing or inspecting user databases or credentials; destructive operations;
  production-like load tests, benchmarks, or live provider/network calls.
- Designing a replacement storage architecture, selecting a new database,
  approving implementation, or creating an ADR. Those require separate scope.
- A complete audit of unrelated file/config stores, external services, or
  third-party database internals. Mention them only to delimit ownership where
  a direct A008 boundary requires it.
- Inferring that separate persistence domains are defects or proposing
  performance benefits without measurements.

### Definition of Done

- The report identifies each in-scope database/store and its authoritative data
  responsibility, with file/symbol evidence and relevant lifecycle callers.
- Connection construction, reuse, closure and host/process shutdown are traced
  as far as repository evidence allows; transaction boundaries are described
  without assuming database calls are asynchronous or long-running.
- Findings distinguish direct observation from deduction, hypothesis and
  unknown. Every risk/recommendation is tied to evidence and no runtime change is
  made.
- `SYSTEMDOC.md` is updated only where verified implementation behavior is
  missing; otherwise the handoff records why no update was warranted.
  `CURRENT_STATUS.md`, journal and handoff agree with the report.
- The completed charter is archived under `docs/finished/`; task, handoff and
  archive indexes link to the durable records. `docs/CURRENT_TASK.md` remains
  the repository's empty template.
- Scope review confirms no code, schema, dependency or database changes;
  `git diff --check` passes. Automated tests are run only if existing tests are
  needed to resolve an implementation ambiguity; no test is claimed otherwise.

### Necessity Gate

Contract: `docs/PROJECT_BRIEF.md`, Core Product Contract
Contract revision: `2b21930af873adf3fdcd4a0975ba660d629e2713`

| Change | Clause and accepted constraint | Outcome; consequence if omitted | Smallest sufficient change | Planned check |
| --- | --- | --- | --- | --- |
| Evidence-linked database ownership and lifecycle review | PC-LF-03: A008 owns semantic memory, its lifecycle, and retrieval; PC-LF-07: local durable state is authoritative and synchronization is explicit. Accepted constraints: active ADR 0055 establishes the durable session/platform ownership boundary; SYSTEMDOC describes implementation, not authority. | Verify whether platform/session state, workspace state and semantic memory have distinct canonical owners and whether open connections or transactions outlive their needed operation. Omission leaves the operator's double-ownership and resource-lifetime concerns unassessed, risking either missed lifecycle defects or unnecessary redesign of intentionally separate stores. | Read the in-scope persistence adapters, their actual construction/call/shutdown paths and relevant existing tests; map each owner and lifecycle in a source-linked report. Update only owning docs whose verified implementation description is incomplete. No runtime/data changes. | Review each ownership/lifecycle claim against source and call sites; review recommendations against observed evidence and uncertainty labels; compare report and owning docs; inspect changed paths and run `git diff --check`. |

### Minimum Verification Gates

- [ ] Identify and inspect each in-scope database adapter, its runtime construction
  path and its relevant shutdown/disposal path; list any exclusions and why.
- [ ] Trace every report claim to a source path and symbol, or label it as
  deduction, hypothesis or unknown.
- [ ] Check the task against current `SYSTEMDOC.md` and `CURRENT_STATUS.md`;
  make only the documentation updates authorized above.
- [ ] Confirm no code, schema, dependency, user database or runtime change.
- [ ] Confirm journal, handoff, archive and indexes agree; `git diff --check` PASS.

### Verification Budget

- Live verification purpose / required provider behavior: Not needed; no live calls.
- Budget owner / parent allocation: A008-0228; no live allocation.
- Policy revision / inherited or explicit approved limits: `docs/TASK_WORKFLOW.md` at contract revision `2b21930af873adf3fdcd4a0975ba660d629e2713`; not-needed/zero.
- max_live_verification_cost: 0 SEK
- max_live_verification_calls: 0
- max_input_tokens_per_call / max_output_tokens_per_call: 0 / 0
- live_call_timeout_seconds: 0
- Approved provider/model routes / credential-source references: None; no calls.
- Price reference / billing units / allowance: Not applicable.
- Observed spend / outstanding reservations / unknown cost / attempts / remaining allowance: 0 SEK / none / none / 0 / not applicable.
- Worker allocations or serialized dispatch: Single-worker local source/documentation review; no dispatch.

## References

- `docs/PROJECT_BRIEF.md` — PC-LF-03 and PC-LF-07; contract revision above.
- `docs/TASK_WORKFLOW.md` — necessity gate, Ready freeze, completion records and verification budget.
- `docs/CURRENT_STATUS.md`, `docs/SYSTEMDOC.md` — current implementation/status descriptions to compare against source.
- Active ADR 0055, 0057 and 0064 — durable session/platform ownership and recovery context; not proof of implementation.
- `src/platform/`, `src/runtime/`, `src/memory/`, and directly relevant `src/gui-host/` persistence construction/shutdown call sites, schemas, and existing tests.

## Checklist

- [ ] Confirm task registration and freeze this bounded research charter to Ready.
- [ ] Inventory database adapters and trace ownership, construction, use, and closure.
- [ ] Review transaction scope and relevant existing tests; distinguish evidence from inference.
- [ ] Produce and review the report; reconcile SYSTEMDOC/CURRENT_STATUS as scoped.
- [ ] Add journal and handoff, archive the completed charter, update indexes, and verify documentation hygiene.

## Decisions and Notes

- This is research-only. No implementation or architecture decision follows from a finding or recommendation in the report.
- Separate stores are not duplicate ownership unless evidence shows that the same authoritative state is independently owned/written without a defined boundary.
- Source inspection can establish object/transaction lifetimes and shutdown paths, but does not alone prove production leak rates, contention, latency, or performance benefit.
- Keep `docs/CURRENT_TASK.md` unchanged; the frozen program charter is the task record under `docs/tasks/`.

## Charter Amendment Log

- none

## Verification

- Pending; record actual review, changed paths, and checks before completion.

## Documentation Updates

- Pending.

## Handoff and Follow-ups

- Pending implementation of the research-only charter.

## Finalize When Complete

- Archive this task under `docs/finished/A008-0228_database-behavior-and-ownership.md`.
- Leave `docs/CURRENT_TASK.md` byte-for-byte at `docs/template_CURRENT_TASK.md`.
- Write `docs/handoffs/A008-0228.md`; append the task journal entry.
