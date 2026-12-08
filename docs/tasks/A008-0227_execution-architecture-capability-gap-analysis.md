# A008-0227 — execution-architecture capability and gap analysis

Task ID: A008-0227
Parent Task: None
Status: Complete
Owner: A008 (task owner)
Created: 2026-12-08
Last updated: 2026-12-08
Charter frozen at: 2026-12-08; contract revision `46c6dadde1bf112e11e23b52c0ac32a2edfcc415`

## Read First

- `AGENTS.md`
- `docs/TASK_WORKFLOW.md`
- `docs/PROJECT_BRIEF.md`
- `docs/CURRENT_STATUS.md`
- `docs/SYSTEMDOC.md`
- `docs/concepts_sandbox/A008_StateDrivenExecutionArchitecture.md` (non-authoritative target proposal)
- `docs/concepts_sandbox/execution.md` (investigation context; non-authoritative)

## Task Summary

Before considering implementation of the proposed state-driven execution
architecture, map its capabilities against A008's observed implementation and
ACME's relevant reusable mechanisms. The current ACME dependency is the published
0.1.7 surface; development-repository code is not assumed to match that release.
A008-0227 is a bounded research/documentation task, not adoption of the proposal.

## Task Charter

### Goal

Produce an evidence-linked capability map and gap analysis for the identified
requirements in the state-driven execution proposal, comparing existing A008
behavior with the applicable ACME 0.1.7 mechanisms, and classify each need using
the required REUSE / ADAPT / COMPOSE / EXTEND / NEW / RETIRE / UNKNOWN taxonomy.

### Primary Deliverable

A research report at
`docs/concepts_sandbox/A008-0227_execution-architecture-capability-gap-analysis.md`
containing a target-to-A008-to-ACME capability matrix, evidence and boundaries,
classification rationale, cross-cutting ownership/reuse conclusions, evidence
gaps, and the smallest next verification questions. It remains non-authoritative
input; it does not approve an architecture or implementation.

### In Scope

- Derive a finite, traceable set of needs from the relevant sections of the
  state-driven execution proposal: task/operation contracts; runtime state and
  transitions; evidence and recovery; validation and persistence; progression,
  dependencies and scheduling; asynchronous jobs/callbacks; context projection;
  long-term memory boundary; evaluation; and migration/deprecation.
- Inventory current A008 implementation and its ownership/behavior using current
  source and governing implementation/status documentation.
- Map relevant ACME mechanisms against those needs, distinguishing the ACME
  model-only runtime that A008 already consumes from candidate domain/runtime
  mechanisms. Treat A008's exact dependency-lock release (`acme-engine` and
  `@acme-engine/*` 0.1.7) as the consumable baseline. Other ACME source or docs
  are discovery evidence only unless release equivalence is demonstrated.
- Assign exactly one primary classification per matrix need using the definitions
  supplied by the task owner. Explain the A008/ACME mechanism and why that
  classification is warranted. Use UNKNOWN when evidence cannot establish fit.
- Identify overlap, ownership conflicts, reuse prerequisites, real gaps, and
  items that are not yet justified; record source paths, revisions/releases, and
  section/symbol references sufficiently for another worker to verify.
- Update the owning research/status/task records, journal, archive, and handoff
  without changing runtime behavior.

### Out of Scope

- Implementing or adopting any target architecture, API, schema, database,
  persistence strategy, scheduler, state engine, progression controller, or
  evidence ledger.
- Treating either concepts-sandbox document as accepted authority or changing
  `PROJECT_BRIEF.md` / accepted ADRs to legitimize the proposal.
- Modifying the ACME repository, publishing/upgrading dependencies, installing
  packages, making live provider calls, running benchmarks, or claiming empirical
  product benefits without a separate authorized task.
- Declaring components RETIRE solely because the draft target differs; RETIRE
  requires evidence that an existing function is superseded and no longer needed.
- Expanding this investigation into a complete design, implementation plan, or
  migration specification.

### Definition of Done

- The report covers each in-scope target need with an A008 mapping, an ACME
  mapping or explicit evidence limitation, exactly one primary classification,
  rationale, and source references.
- Published ACME 0.1.7 is distinguished from unverified development-repository
  state; no ACME capability is called directly reusable without release/API
  evidence sufficient for that assertion.
- Conclusions separate verified facts, deductions, hypotheses, and unknowns;
  document that the target remains a non-authoritative proposal and that no
  implementation/adoption decision was made.
- The report and current-status update agree with the checked-out A008 baseline;
  `SYSTEMDOC.md` remains unchanged because behavior is unchanged.
- A008-0227 is archived Complete; `docs/CURRENT_TASK.md` is restored byte-for-byte
  from `docs/template_CURRENT_TASK.md`; task index, handoff, and journal entry
  link to the durable result.
- Review confirms no code/dependency/runtime changes and `git diff --check`
  passes.

### Necessity Gate

Contract: `docs/PROJECT_BRIEF.md`, Core Product Contract
Contract revision: `46c6dadde1bf112e11e23b52c0ac32a2edfcc415`

| Change | Clause and accepted constraint | Outcome; consequence if omitted | Smallest sufficient change | Planned check |
| --- | --- | --- | --- | --- |
| Evidence-linked capability map and gap analysis | PC-LF-03 (A008 owns operational state, retrieval, lifecycle and context construction); PC-LF-04 (ACME owns model execution while A008 owns sessions, tool permission, memory and semantic policy); PC-LF-10 (document target separately from observed implementation; concepts sandbox is non-authoritative). Accepted constraint: `AGENTS.md` says ACME 0.1.7 is the bounded published model-runtime surface A008 consumes; `C:\\code\\acme` is not an adopted source baseline. | Before implementation is considered, establish which proposed needs already have mechanisms and their owners. Omission risks duplicating working A008/ACME mechanisms, conflating model execution with domain execution, or introducing competing state/persistence/memory ownership without evidence. | Read-only, source-linked comparison of the bounded proposal, A008 implementation, and exact locked ACME release; classify each need and leave unresolved release/API fit as UNKNOWN. No runtime changes. | Review every matrix row against target clauses, A008 source/docs and ACME 0.1.7 lock/API evidence; check classification definitions and ownership boundaries; `git diff --check`. |

### Minimum Verification Gates

- [x] Every target need in the report has A008 evidence, ACME evidence/explicit gap,
  one classification and rationale.
- [x] Claims about the ACME baseline match A008 `package.json` and
  `package-lock.json`; development-source evidence is clearly qualified.
- [x] Report distinguishes proposal, current implementation, deduction and
  unknown; linked paths and cited sections/symbols are relevant.
- [x] Check task scope against the final changed paths; no code or dependency edits.
- [x] `git diff --check` passes.

### Verification Budget

- Live verification purpose / required provider behavior: Not needed; zero live calls.
- Budget owner / parent allocation: A008-0227; no live allocation.
- Policy revision / inherited or explicit approved limits: `docs/TASK_WORKFLOW.md` at `46c6dadde1bf112e11e23b52c0ac32a2edfcc415`; not-needed/zero.
- max_live_verification_cost: 0 SEK
- max_live_verification_calls: 0
- max_input_tokens_per_call / max_output_tokens_per_call: 0 / 0
- live_call_timeout_seconds: 0
- Approved provider/model routes / credential-source references: None; no calls.
- Price reference and checked-at / billing units / currency conversion / allowance: Not applicable.
- Observed spend / outstanding reservations / unknown cost / attempts / remaining allowance: 0 SEK / none / none / 0 / not applicable.
- Worker allocations or serialized dispatch; resume retains prior usage: Single-worker read-only research; no dispatch.

## References

- `docs/concepts_sandbox/A008_StateDrivenExecutionArchitecture.md` — target draft; especially §§4–19 and §20 open questions.
- `docs/concepts_sandbox/execution.md` — ACME/A008 capability hypotheses; not verified authority.
- `docs/PROJECT_BRIEF.md` — PC-LF-03, PC-LF-04 and PC-LF-10.
- `docs/CURRENT_STATUS.md`, `docs/SYSTEMDOC.md` — observed A008 behavior.
- `package.json`, `package-lock.json`, `src/providers/acme/` — actual A008 ACME integration and locked package identity.
- `src/core/`, `src/platform/`, `src/tools/`, `src/memory/` — A008 capability evidence.
- `C:\\code\\acme` source, if cited, is discovery evidence only and not an adopted dependency baseline.

## Checklist

- [x] Confirm claim and freeze bounded research charter to Ready.
- [x] Extract target needs and inspect A008/ACME evidence with release/version boundaries.
- [x] Produce and review the capability/gap report and classifications.
- [x] Update current-status/task index and journal; complete archive and handoff.
- [x] Restore `docs/CURRENT_TASK.md` template and verify final diff/hygiene.

## Decisions and Notes

- The user-provided target is an architectural proposal in `concepts_sandbox`, not
  accepted product direction. This task reports evidence and does not decide to
  implement it.
- A008 currently consumes ACME's embedded model runtime; this does not establish
  that ACME's separate domain-level `ExecutionEngine` is part of A008's consumed
  package/API or can own A008 state.
- Source checkout findings must be scoped to their observed commit and cleanliness.
  The A008 package lock, not a mutable sibling checkout, identifies the published
  packages A008 resolves.
- Classification definitions: REUSE = direct reuse; ADAPT = mechanism needs
  adaptation; COMPOSE = mechanisms must be combined; EXTEND = capability needs
  extension; NEW = functionality absent; RETIRE = existing function becomes
  redundant; UNKNOWN = insufficient evidence.

## Charter Amendment Log

- none

## Verification

- [x] Reviewed actual changes against the necessity argument and frozen scope; no runtime or dependency changes were made.
- [x] Recorded exact paths, release evidence, review results and `git diff --check`; final result PASS (exit 0).
- [x] Skipped build, automated tests, package installation, benchmark and live-provider calls; these were not needed for this bounded research-only task.

## Documentation Updates

- [x] `docs/CURRENT_STATUS.md` — updated with bounded research result and evidence boundary.
- [x] `docs/SYSTEMDOC.md` — no change needed; runtime behavior is unchanged.
- [x] `docs/JOURNAL.md` — A008-0227 entry present and links to report, archive and handoff.
- [x] `docs/FILESTRUCTURE.md` — no change needed; repository structure is unchanged.
- [x] `docs/tasks/README.md`, finished archive, and handoff — updated; no architecture decision was made.

## Handoff and Follow-ups

- Current state: A008-0227 research is complete; report, archive, journal entry and handoff are present. No runtime or dependency changes were made.
- Next recommended step: Review the report and archive, then commit/push the documentation-only changes if accepted. Any architecture decision or implementation requires separate authority and task scope.
- Blockers: none. UNKNOWN classifications remain evidence limitations, not approval to proceed.
- Child tasks: none.
- Resume condition: not applicable.
- Open questions: any future architecture decision and empirical pilot require separate authority and frozen task scope.

## Finalize When Complete

- Archive this task under `docs/finished/A008-0227_execution-architecture-capability-gap-analysis.md`.
- Restore `docs/CURRENT_TASK.md` byte-for-byte from `docs/template_CURRENT_TASK.md`.
- Write `docs/handoffs/A008-0227.md`; append the signed journal entry.
