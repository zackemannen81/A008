# A008-0229 — State-driven execution and selective runtime context

Task ID: A008-0229
Parent Task: None
Status: Ready
Owner: Codex (operator/implementation), direction owner Rickard
Created: 2026-12-10
Last updated: 2026-12-10
Charter frozen at: 2026-12-10 after A008-0230 and installed-package fit verification

## Task Summary

Owner-requested autonomous development to address growing within-run context and
loss of task continuity. The target inputs are the draft
[architecture](../concepts_sandbox/A008_StateDrivenExecutionArchitecture.md),
[execution discussion](../concepts_sandbox/execution.md), and
[A008-0227 report](../concepts_sandbox/A008-0227_execution-architecture-capability-gap-analysis.md).
They are design inputs, not silently adopted product authority. A008-0228's
already merged research archive is preserved; its operator journal closure is
recorded separately.

## Task Charter

### Goal

Long tool-heavy A008 runs retain task continuity through A008-owned structured
operational state and bounded selective context, without repeatedly reconstructing
established execution facts with a model or replaying uncertain effects.

### Primary Deliverable

An integrated, verified state-driven execution path in the existing A008 runtime:
task/operation state, revision-bound evidence and progression, selective provider
context, deterministic dispatch for explicit dependencies, and safe recovery.

### In Scope

- A bounded architecture decision refining the current reducer lifecycle.
- A008-owned task contract, operation identities, state revisions, observations,
  outcomes, blockers and dependency progression in the existing run lifecycle.
- State/evidence transactions through the existing PlatformStore owner; no second
  authoritative store for the same state. Addressable retained tool evidence.
- Selective bounded context from current state, relevant evidence and existing
  memory retrieval. Preserve exact native tool-call/result protocol bindings.
- Authorized deterministic operation chains and pending/completed/failed/unknown
  transitions; idempotent completion handling and conservative reconciliation.
- ACME reuse verification against the installed 0.1.7 release. Necessary generic
  ACME gaps, if demonstrated, receive their own IDs, charters and verification.
- Explicit migration/version dispatch for old checkpoints and compatibility
  surfaces; no reinterpretation of existing reducer checkpoints as new state.
- Controlled baseline/candidate comparison, process-loss tests, documentation,
  immutable final archive, handoff and signed integration journal.

### Out of Scope

- Replacing A008 semantic memory, session/workspace identity or permission owners.
- Adopting ACME's full domain ExecutionEngine or domain MemoryEngine by inference.
- A generic entity version-control platform, automatic provider fallback, arbitrary
  tool replay, unrelated GUI redesign, package publication or deployment.
- Same-run subagents without a concrete acceptance case demonstrating necessity.
  Existing separate project sessions are not proof of same-run delegation.
- Repairing unrelated historical task archives or the ACME owner's manifest edits.

### Definition of Done

1. Accepted ownership and migration decision removes the recorded conflict.
2. One state owner can explain current task/operation status without replaying the
   transcript. Observations, model interpretations and verified outcomes differ.
3. Explicit authorized dependent tool operations proceed without artificial model
   calls; failures/unknown effects block dependent work, not independent work.
4. Duplicate/late completion cannot advance state twice. Stale revisions and
   changed evidence cannot establish current verification or overwrite state.
5. Active context is bounded independently of accumulated raw evidence; necessary
   evidence remains addressable, and negative evidence/blockers survive projection.
6. Process replacement restores committed work under existing lease/workspace/
   effect checks, without replay or reset of cumulative limits.
7. Baseline/candidate fixtures reach the same independently checked outcome;
   context distributions, model/reducer calls, repeats and recovery are reported.
   A live comparison qualifies model-behavior claims; no savings claim from mocks.
8. Compatibility tests pass, owning docs describe actual behavior, all necessary
   ACME child tasks are closed, and final archive/handoff/journal are delivered.

### Necessity Gate

Contract: `docs/PROJECT_BRIEF.md`, revision
`c8a6bddd98d8712373a669cc4100ead1cf1c1c96`.

| Change | Clause and accepted constraint | Need / omission consequence | Smallest sufficient approach | Planned check |
| --- | --- | --- | --- | --- |
| Operational state and selective context | PC-LF-03/07; ADR 0061/0063/0064, pending bounded replacement below | Owner reports growing context and loss of continuity; repeated reducer reconstruction remains the continuity dependency | Extend current run/checkpoint owner, retain evidence once and project selected current state | Long-run baseline/candidate task with independently checked artifacts, bounded wire size and retained blockers |
| Deterministic progression | PC-LF-03/04; owner-requested architecture §§8–14, pending adoption | Known dependencies otherwise require model bookkeeping and can be marked complete from mere tool success | A008 operation state machine using existing tool authorization/dispatch, explicit predicates and dependency IDs | Chain executes without intermediate model calls; failed predicate blocks dependents; duplicate completion ignored |
| Atomic persistence/recovery | PC-LF-05/07/08/09; ADR 0057/0064 | Crash or stale callback could expose partial state or repeat an effect | Existing PlatformStore transaction/lease/fence boundary with revisioned state/evidence binding | Inject crashes before/after commit and external effect; stale lease/revision, changed workspace and restart tests |
| ACME composition | PC-LF-04 and PC-LF-03 | Unverified adoption risks a second state/memory owner | Reuse model runtime; prove pure state preparation separately; introduce only demonstrated generic prerequisites | Installed-package state/CAS fixture and existing embedded provider-wire tests |
| Migration and acceptance | PC-LF-05/09/10; ADR 0062 | Existing saved runs or native Responses tool cycles could break | Version-dispatched legacy recovery and explicit new-run activation | Legacy checkpoint fixtures, CLI/ACP/GUI path tests, native wire verification and controlled live comparison |

### Minimum Verification Gates

- [ ] Root build/typecheck and changed protocol/client/GUI build/typecheck.
- [ ] State transition, stale revision, evidence validity and idempotent callback tests.
- [ ] Real local SQLite transaction rollback and process-replacement scenario.
- [ ] Long tool-heavy run with exact request measurement, stable task constraints,
  negative evidence, blocker retention and no completed-effect replay.
- [ ] Dependency success/failure/unknown/cancellation and permission tests.
- [ ] Legacy checkpoint, native Responses and supported CLI/ACP/GUI regressions.
- [ ] Baseline/candidate comparison with the same objective and acceptance oracle.
- [ ] Bounded live provider acceptance using the approved route and recorded price.
- [ ] Final necessity/scope review, docs/link checks, template equality and diff check.

### Verification Budget

No live dispatch is authorized by this Draft record. Before Ready, resolve the
route and price against TASK_WORKFLOW's live-verification policy at the contract
revision above. Planned aggregate ceiling: 10 SEK, 10 physical calls, 16,384 input
tokens and 4,096 output tokens per call, 120 seconds per call; child allocations
share this ceiling. If the planned comparison cannot fit, request a concrete
budget amendment rather than weaken its acceptance criteria. Credentials remain
environment/approved-secret references only. Observed: 0 calls, 0 SEK, no reservations.

## Decision conflict and proposed smallest replacement

ADR 0063 says: “Completed rounds are reduced incrementally” and requires source
coverage of compacted work. ADR 0064 prescribes model reducer retries, pending/
ready adoption and reducer-pause recovery. The target's §§6/12 instead require
structured operational state and selective projection, with semantic reduction
no longer the primary continuity mechanism. Removing the reducer dependency
without an explicit decision would leave behavior contrary to active decisions;
keeping it mandatory would fail the target outcome.

**Proposed decision text for an adoption child / ADR 0065:**

> For newly activated state-driven runs, A008 maintains operational state through
> validated revision-bound transitions over retained observations. Provider
> context is a bounded selective projection of this state. Semantic synthesis may
> interpret unstructured observations, but is not mandatory bookkeeping for known
> operation outcomes and does not own execution continuity. This supersedes only
> the mandatory incremental model-reducer lifecycle in ADR 0063/0064 for these
> versioned runs. Existing reducer checkpoints retain their legacy validation and
> resume behavior. A008 retains task meaning, scheduling, tools, permissions,
> persistence ownership and semantic memory; ACME supplies model execution and
> proven domain-neutral mechanisms. ADR 0057's lease, workspace, evidence and
> no-replay protections, ADR 0061's memory projection and ADR 0062's native
> Responses requirement remain in force.

Approval requested is for this bounded replacement, not a transfer of A008
ownership to ACME. Per AGENTS.md's explicit contradiction procedure, do not
freeze or implement the dependent runtime changes until approved. After approval:
record the parent pause, claim/publish the next child ID on main, charter/freeze
the decision child, adopt the decision and update its owning docs, archive the
child, then resume this parent and finish design verification before Ready.

## ACME reuse assessment and implementation plan

Source inspection: A008 baseline above; ACME checkout HEAD
`ff8357f4ccf0b8945410f3c2f181da4ee8d03717`; installed core 0.1.7.
ACME has pre-existing modifications in seven package manifests, which remain
untouched. Checkout source is engineering input, not an adopted A008 baseline.

| Mechanism | Evidence / fit | Planned disposition |
| --- | --- | --- |
| Embedded model runtime, routing, streaming/cancel | Existing A008 adapter and ACME model-runtime | REUSE existing published boundary |
| `createStateEngine().prepare` | ACME core state-engine validates namespace/entity, expected revision, prior hash, schemas, reducer and invariants; returns prepared snapshot/transition without I/O | Prove COMPOSE with A008 domain rules and PlatformStore commit; this is not durable CAS by itself |
| `DomainModule` state contract | State engine currently accepts a module that also declares tasks and memoryPolicy | Candidate generic ACME change: narrow the state-only parameter to the actually consumed state contract, retaining DomainModule structural compatibility, only if the integration proof shows this avoids artificial domain-memory composition |
| ExecutionRepository / Unit of Work | Domain commit groups domain documents, memories, state and events | Do not adopt full domain execution transaction merely to obtain state preparation; A008's existing transaction remains commit authority |
| Outbox | `drainOutbox` leases/delivers one batch; caller owns scheduling | Reuse only if durable external event delivery is needed; local dependency evaluation is A008-owned and does not require an outbox by itself |
| ModelExecutionRepository | accept/get/reserve/complete/fail/loadResumeState/markTerminal already injectable; A008 defaults to in-memory runtime | No new ACME API is established as necessary. A008-owned adapter and stable logical invocation identity are prerequisites if durable model-result reuse is included; random keys alone cannot provide recovery |
| Full domain ExecutionEngine / MemoryEngine | Broader task/domain/memory lifecycle distinct from A008 | Not selected: no evidence that adopting these preserves the existing single owners more simply |
| Evaluation | Separate quality/evidence primitives exist | Prefer existing A008 acceptance harness unless a concrete missing measurement requires composition |

Ordered delivery:

1. Close A008-0228 operator records and publish A008-0229 identity on main.
2. Resolve the specific decision conflict through the approval/child procedure.
3. Prove state preparation plus atomic A008 commit with installed 0.1.7. Specify
   state schemas, identities, freshness predicates, retention, authorization,
   transition timing and old/new checkpoint dispatch before freezing the parent.
4. If the proof demonstrates an ACME prerequisite, read ACME's complete workflow,
   allocate/publish its ID on main, charter and freeze only the generic change,
   run its conformance/compatibility gates and archive it. Any required package
   publication needs an explicit release action; a local source change is not a
   published dependency. Do not mix the owner's existing manifest modifications.
5. Recheck and finalize A008 charter against the actual ACME surface; freeze Ready.
6. Implement state/evidence persistence and versioned recovery first, then context
   projection/evidence lookup, then explicit dependency progression. Each phase
   verifies its crash and permission boundaries before the next.
7. Run controlled baseline/candidate verification and bounded live acceptance;
   compare completion quality as well as bytes/calls. Record unresolved failures.
8. Update SYSTEMDOC, CURRENT_STATUS, memory-boundary clarification and repository
   map; archive immutable task, write handoff, restore CURRENT_TASK template,
   integrate through the review path and append signed journal on merge.

## Checklist and Verification

- [x] Read governance, architecture inputs, 0227/0228 handoffs and relevant runtime/ACME contracts.
- [x] Fetch remote and verify clean A008 main equals origin/main at c8a6bdd.
- [x] Confirm 0228 is already archived and merged via PR #166; close operator records.
- [x] Allocate A008-0229 on main; publish before Ready.
- [x] Record draft charter, ownership matrix, delivery order and concrete decision replacement.
- [x] Owner approves the recorded contradiction resolution (2026-12-10).
- [ ] Adopt decision child and resolve ACME fit through executable verification.
- [ ] Freeze and implement the complete A008 charter, run gates and finalize.

Source inspection only so far; no executable integration-fit proof, model call,
runtime test or new runtime implementation is claimed. Draft verification cannot
establish that every planned mechanism is necessary; recheck before Ready.

## Documentation Updates / Handoff

Current state: Draft awaiting the above explicit architecture decision, not Complete.
Next action: owner decision, then the AGENTS.md child-task procedure.
Child tasks: none allocated; no ACME changes made.
Resume condition: approval of the quoted bounded replacement decision.
CURRENT_TASK remains the empty template on main; this record owns the proposed work.
Charter Amendment Log: none; Draft is not frozen.

## Resumption — 2026-12-10

Owner explicitly approved replacement and autonomous implementation. A008-0230 is Complete; ADR 0065 removes the conflict. Parent resumed Draft to finalize executable fit and design before Ready. No renewed approval is needed for the approved work.

## Frozen implementation design — 2026-12-10

Authority revalidated at a417712, including accepted ADR 0065. Installed ACME
0.1.7 executable fit passes: pure state preparation creates a validated revision,
rejects a stale revision and never invokes domain execution/memory. Compose this
published mechanism through an A008-owned domain schema/reducer; unused domain
memory hooks fail closed. No ACME modification is necessary for this contract,
so no artificial ACME task or package release is introduced.

New product runs select an explicit stateDrivenEnabled mode; recovery with no
operational version retains the legacy reducer path. A versioned operational
snapshot contains bounded observations, candidate findings/hypotheses/blockers,
explicit operation plans and deterministic outcomes. One ACME-prepared revision
is committed with each completed provider-tool boundary through PlatformStore's
existing lease/fence transaction. Evidence references bind to existing durable
terminal tool activity; lookup returns retained evidence on demand through the
run/instance-bound private IPC. No duplicate semantic store or public API.

A bounded operation batch specifies existing selected tools, dependencies and
explicit JSON-result predicates. It dispatches through the same authorization,
argument-validation and effect-fence path. Independent nodes continue after a
failed dependency; dependent nodes block. Every physical tool consumes the
existing cumulative budget. An interrupted external action remains uncertain;
no stored batch is replayed. Atomic adoption occurs at completed batch boundaries,
not across external side effects. Generic asynchronous tool promises are awaited
without polling the model; externally detached jobs remain observed results unless
their actual completion predicate is satisfied.

Projection retains task intent/runtime locks, current bounded state and one
complete native tool round, never the whole accumulated transcript. Explicit
state updates require expected revision and existing evidence. Findings are
model interpretations, not verified task completion; result predicates establish
only their named operation outcomes. Mutation/unknown-effect boundaries invalidate
prior current-evidence qualifications. Negative observations and unresolved
blockers stay addressable and are not silently promoted or discarded. Oversized
mandatory state or a full active plan fails closed with a bounded diagnostic.

Acceptance includes a 100+ round deterministic task plus a small live baseline/
candidate comparison, same outcome oracle. Live ceiling inherits TASK_WORKFLOW:
10 SEK / 10 calls / 16384 input / 4096 output tokens / 120 seconds. Use an existing
approved NVIDIA Nemotron or direct OpenAI Luna route and environment-backed
credentials only; resolve current price and reserve before dispatch. No calls yet.

- Installed ACME fit: PASS (local package, no live request).
- A008-0230 archived Complete; parent design and necessity reviewed before Ready.
