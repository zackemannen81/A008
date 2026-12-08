# A008-0227 — Capability and gap analysis: state-driven execution

- **Task ID:** A008-0227
- **Status:** Complete — research only; non-authoritative
- **A008 baseline:** `46c6dadde1bf112e11e23b52c0ac32a2edfcc415` (checked-out HEAD)
- **ACME baseline:** published `0.1.7` packages resolved by A008 `package-lock.json`
- **Date:** 2026-12-08

## Executive findings

1. **Direct reuse is established only for model execution.** A008's
   `EmbeddedAcmeChatTransport` already calls ACME's embedded model runtime and
   owns the A008-to-ACME request/result/stream mapping. This is the model-only
   boundary in PC-LF-04, not proof that A008 uses ACME's separate domain-level
   `ExecutionEngine`.
2. **The proposed state/domain execution mechanisms do exist in the exact
   published ACME 0.1.7 package surface.** `@acme-engine/core` exports domain
   execution, state transitions, repositories, replay evidence, outbox,
   validation and memory APIs. Their presence in a separately published package
   does not mean A008 currently imports or uses them.
3. **The persistence gap is material.** A008 does not pass a
   `ModelExecutionRepository` to `createAcmeModelRuntime`; the published 0.1.7
   implementation defaults to `createInMemoryModelExecutionRepository`. The
   locked ACME memory adapter also exposes an in-memory domain repository and
   in-memory quality-evaluation store, not a durable A008-backed adapter.
   Therefore ACME's resume/replay interfaces are not durable recovery for A008
   as currently composed.
4. **A008 already owns adjacent durable responsibilities.** Platform SQLite,
   accepted runs, run leases, session/workspace identity, tool permission,
   effect fences, checkpointed continuation and project semantic memory are
   established A008 mechanisms. They must not be silently displaced by a
   second store, run owner, semantic-memory owner or scheduler.
5. **The clearest missing capability is a domain-operation dependency
   scheduler/progression controller.** A008 has a durable queued-run coordinator
   and ACME has bounded outbox draining, but neither is a dependency-graph
   scheduler that chooses/wakes the next domain operation. ACME explicitly
   separates event delivery from caller-owned scheduling.
6. **No adoption decision follows.** The concept documents are proposals, not
   accepted product direction. Several integration-fit and migration questions
   remain `UNKNOWN`; no existing function is justified for retirement.

## Evidence boundary and method

The target is `docs/concepts_sandbox/A008_StateDrivenExecutionArchitecture.md`,
principally §§5–20 (Task Contract through open design questions). The
investigation context is `docs/concepts_sandbox/execution.md`. Both are
non-authoritative. The accepted constraints are `docs/PROJECT_BRIEF.md`
(PC-LF-03, PC-LF-04, PC-LF-07, PC-LF-10) and accepted ADRs 0055 and 0057.

A008 source and status were compared at the checked-out `46c6dad` baseline.
For ACME, `package.json` declares `acme-engine: ^0.1.7` and the OpenAI and Chat
Completions adapters at `0.1.7`; `package-lock.json` resolves the relevant
`acme-engine`, `@acme-engine/model-runtime`, `@acme-engine/core`, adapter and
evaluation packages to `0.1.7` tarballs with integrity values. The published
`acme-engine@0.1.7/package.json`, model-runtime JavaScript/declarations, and
`@acme-engine/core@0.1.7` and `@acme-engine/evaluation@0.1.7` declaration files
were inspected from the versioned unpkg package paths listed below. This is
release-surface evidence, not a claim of a production A008 integration test.

A bounded A008 source/document search (1,099 `.ts`/`.md` files) found the
existing `createAcmeModelRuntime` use and no matches for
`createExecutionEngine`, `createStateEngine` or `@acme-engine/evaluation`.
Searches also found no domain `dependsOn`/scheduler implementation in source;
they did find the existing Platform queued-run/lease coordinator and local
lease-expiry timers. These searches support the inventory but are not a proof
that no differently named mechanism exists anywhere.

Facts below are distinguished from fit judgments: package exports and A008
symbols are **observed**; direct mapping of unlike abstractions is a **deduction**;
future integration suitability is **unknown** until tested against a chosen
product use case.

## Classification key

- **REUSE** — directly reusable as currently integrated.
- **ADAPT** — an existing mechanism needs an explicit interface or behavior
  change to fit the need.
- **COMPOSE** — multiple existing mechanisms/owners must be combined.
- **EXTEND** — an existing capability requires additional behavior or durable
  backing.
- **NEW** — the required capability is not evidenced in either current A008 or
  the locked ACME surface.
- **RETIRE** — existing behavior is demonstrably redundant and can be removed.
- **UNKNOWN** — evidence does not establish whether a mechanism fits.

## Target-to-capability matrix

| Target need (proposal section) | A008 evidence / present behavior | ACME 0.1.7 evidence | Classification and rationale |
| --- | --- | --- | --- |
| Model/provider execution (overview; §§9, 14) | `src/providers/acme/embedded-acme-chat-transport.ts` maps the A008 `ChatTransport` request into `createAcmeModelRuntime().execute()`, forwards cancellation and events, and owns provider routing/transport composition. | `acme-engine` root exports `createAcmeModelRuntime`; `@acme-engine/model-runtime` exposes model execution, provider profiles, transports, repository injection and model execution options. | **REUSE** for model/provider invocation only. This is already A008's established ACME boundary; it does not grant ACME ownership of sessions, tools, workspaces or semantic policy. |
| Task/operation contracts and domain execution (§§5, 8–9) | `TaskWorkflow` is a bounded, evidence-backed run checklist; A008 has tool calls and durable runs, not a generic entity-bound domain-task contract. | `ExecutionRequest`, `TaskDefinition`, `DomainModule`, `ContractRegistry` and `createExecutionEngine` are exported by `@acme-engine/core@0.1.7`. | **UNKNOWN** for adopting ACME's domain engine as the target's operation engine. API existence is verified, but equivalence with A008's accepted run/session/tool lifecycle and the proposal's richer resource/dependency semantics is not. A pilot must resolve that before choosing ADAPT or COMPOSE. |
| Stable operation/invocation identity (§§5, 8, 14) | A008 distinguishes session, run, workspace and model request identities. The ACME adapter currently supplies `requestKey` from `randomUUID()` by default and does not inject a persistent repository. | ACME exports deterministic execution IDs, operation keys, request fingerprints and model-execution identities; the runtime accepts `ids` and a repository. | **ADAPT**. Retain A008-owned session/run/workspace identity and define a stable mapping to ACME execution/request identity. The current random request key is not evidence of stable logical-operation reuse. |
| Atomic entity state, revision and transitions (§6) | A008 persists Platform/session/run state and recovery checkpoints, but the examined source does not expose the proposal's general domain-entity snapshot/transition ledger. | `StateSnapshot`, `StateTransition`, `PreparedState`, `DomainModule.reduce/invariants` and `createStateEngine().prepare(...)` are in the published `@acme-engine/core@0.1.7` declarations. | **ADAPT**. ACME supplies a real revision/hash/reducer mechanism, but A008 would need explicit entity/namespace ownership and a durable integration. Its presence does not make it A008's current state model. |
| Atomic validation and commit across state/evidence/events (§§6–8, 14, 17) | `PlatformStore` owns transactional local run/session records, leases, events and continuation checkpoints; its `#immediate` helper wraps better-sqlite3 `database.transaction(work).immediate()` across existing writes such as `claimRun`, `commitAnswer` and `saveContinuationCheckpoint` (`src/platform/platform-store.ts`). A008 also has a separate project semantic-memory repository. | ACME's `ExecutionRepository.commit(PreparedCommit)` accepts `expectedRevision` and prepared documents, memory decisions, state, evaluator runs, events and optional replay evidence. The locked `@acme-engine/adapter-memory` implements this repository in memory only. | **EXTEND**. A durable A008-owned implementation/adapter would need to extend the existing local persistence boundary, not introduce a second authoritative database. The published interface is evidence of a contract, not evidence of a durable adapter or cross-store atomicity in A008. |
| Evidence ledger, model-call provenance and deterministic replay (§§7, 16–17) | A008 retains raw completed tool rounds, source bindings, workflow receipts and continuation checkpoints; accepted ADR 0057 fences effects and refuses implicit tool replay when evidence is uncertain. | ACME provides model-call reservation/completion/failure records, `ExecutionReplayEvidence`, `ExecutionResumeState`, `replayVerify`, and stranded-execution inspection/discharge APIs. | **COMPOSE**. A008's effect/workspace fence remains authoritative for tool/external effects; ACME model-call evidence can only complement it after a durable repository and identity mapping exist. ACME model-call replay is not authority to replay A008 tools. |
| Contract and response validation, permission and approval (§§5, 8, 14, 17) | A008 validates bounded workflow/checkpoint shapes and preserves existing tool approval/permission boundaries. | ACME exports input/output schemas, semantic contract validation, a `ResponsePipeline`, bounded repair hooks, and domain `allow`/`block`/`revise` decisions. | **COMPOSE**. Combine domain-output validation with A008's tool authorization, effect fencing and task/workspace validation; neither layer substitutes for the other's responsibility. |
| Domain dependency graph, operation selection and progression (§§8–10, 13–14) | A008's `PlatformCoordinator` claims queued runs and enforces run leases; `TaskWorkflow` is a bounded checklist, not a domain DAG/controller. | ACME 0.1.7's `ExecutionEngine.execute(request, options?)` takes one `ExecutionRequest` containing one task/entity and no dependency graph; `drainOutbox` leases one bounded batch per call and its declaration says scheduling is caller-owned. No dependency-graph scheduler is exported in this surface. | **NEW** for the proposed domain-operation dependency scheduler/progression controller. Reuse of the A008 run queue or ACME outbox alone would not provide dependency evaluation, next-operation selection or wake scheduling. |
| Asynchronous operations, completion events and callbacks (§10) | A008's `KieJobTransport` submits and polls a provider-specific image job inside one bounded request; Platform run events are durable status observations, not a generic callback-to-next-operation path. | ACME `Transactional Outbox` leases committed events and dispatches at-least-once through a composition-root callback; each drain is one bounded batch and the caller invokes it again. | **COMPOSE**. ACME can deliver committed domain events and A008 can own the consumer/orchestration, but a generic external-job callback and scheduler binding is not supplied by either API as currently integrated. Do not describe Outbox as a scheduler. |
| Isolated intelligence/sub-agents (§11) | A008 provides distinct durable sessions and parallel worktrees; each session has its own run/process/workspace. No same-run sub-agent orchestration API was found in the bounded search. | The examined ACME execution APIs expose one bounded execution/task flow; no sub-agent orchestration surface was evidenced in the pinned declarations. | **UNKNOWN**. Workspace/process isolation is relevant but does not establish delegation, shared evidence contracts or safe child-result incorporation. The target itself needs a concrete use case before this is a justified capability. |
| Runtime Librarian and context projection (§12) | A008 already creates task-scoped working context, bounded execution-state projections, retrieved knowledge labels, verified facts and recent raw tool rounds (`src/core/chat-continuation.ts`, runtime working-context flow). | ACME supplies per-execution read sets (state, memories, documents) and task projection/interpretation hooks; they are domain-execution context, not A008's semantic librarian. | **ADAPT**. Extend the existing A008 context builder to project only operation-relevant state/evidence while retaining A008 retrieval, qualifications, route budgets and ownership. Do not add a competing librarian. |
| Long-term semantic memory and domain memory boundary (§15) | PC-LF-03 assigns semantic knowledge, retrieval, lifecycle and context construction to A008; `src/memory/memory-engine.ts` and its repositories implement that owner. | ACME has a separate domain `MemoryEngine`, domain memory policy and memory adapter for execution read/write sets. | **COMPOSE** with strict ownership. ACME domain-execution memory may be an operation-local mechanism; it must not replace or silently duplicate A008 project semantic memory. Current evidence does not justify retiring A008 memory. |
| Recovery and continuity across interruption (§16) | A008's Platform store/coordinator owns durable sessions/runs, leases, workspace-bound checkpoints and effect fences; recovery continues only from verified completed boundaries. | ACME 0.1.7 records model-call resume/replay evidence and can report stranded model executions; the default model repository in the published runtime is in memory. | **COMPOSE**. Preserve A008's run/process/workspace recovery authority and use ACME model-call evidence only behind a durable repository. Without that repository, ACME's default records do not survive process loss. |
| Empirical verification and quality evaluation (§18) | A008 has local regression/scenario suites and targeted benchmarks, but the source search found no ACME evaluation harness use in A008. | `@acme-engine/evaluation@0.1.7` exposes deterministic/recorded/live-model quality evaluators, a quality harness/store contract; locked adapter supplies an in-memory store. | **ADAPT**. An A008-facing adapter would need stable run/workspace/artifact digests and durable evaluation evidence. The ACME package's existence is not A008 empirical acceptance or a live-provider result. |
| Migration, compatibility and retirement (§§19–20) | PC-LF-10 and ADR 0055 require preserving current authority and explicit migration; legacy session surfaces are not silently rebound. | ACME 0.1.7 APIs contain versioned contracts/state schema, but the inspected package surface does not define an A008 migration for existing sessions, runs, memory or workspaces. | **UNKNOWN**. No target-approved migration mapping or proof of a superseded A008 function exists. **RETIRE is not warranted** for any current A008 capability on this evidence. |

## Cross-cutting ownership and reuse conclusions

- **ACME model runtime vs domain execution are distinct.** `acme-engine@0.1.7`
  re-exports the model runtime. The broader APIs live in the separately
  published `@acme-engine/core@0.1.7` surface (locked transitively); A008
  currently imports `createAcmeModelRuntime` from the root package and does not
  import `createExecutionEngine`, `createStateEngine` or the evaluation package.
- **A008 remains the durable product owner.** Its SQLite PlatformStore, session
  process/workspace lifecycle, tool permissions, effect reconciliation and
  semantic-memory policy are governed by PC-LF-03/04/07 and ADRs 0055/0057.
  An ACME in-memory repository cannot replace that persistence boundary.
- **ACME's Outbox is a delivery primitive.** Its own API describes at-least-once
  delivery, bounded one-batch drains and caller-owned scheduling. It does not
  create a dependency graph, guarantee exactly-once external effects, or decide
  which operation should execute next.
- **No `RETIRE` finding.** The target is not accepted authority and no existing
  A008 function was shown to be redundant. Existing run lifecycle, memory,
  permissions and checkpoints remain necessary regardless of any future domain
  engine.

## Smallest next verification questions

1. What single user-visible workflow requires entity state plus multiple
   dependent operations, beyond an existing A008 run/tool interaction?
2. For that workflow, who is the sole durable owner of entity state, operation
   identity, domain memory and completion events: A008 PlatformStore or an
   explicit A008 adapter implementing ACME repository contracts?
3. Can one commit atomically bind state revision, operation result, model-call
   evidence and emitted event in A008's existing local persistence without a
   second database or weakening workspace/effect fences?
4. Which interruption boundary must be resumed, and which external effects must
   remain review-only? Demonstrate this with a local fixture before any provider
   or production-facing trial.
5. Does the exact ACME 0.1.7 `ExecutionEngine` request/result lifecycle fit that
   use case without changing PC-LF-03/04/07/10? If not yet demonstrated, retain
   `UNKNOWN` and do not mark it REUSE.

These questions bound a possible future design/verification charter; they do
not authorize implementation, dependency changes, migration or live testing.

## Verification limits

- No packages were installed or upgraded; no ACME source checkout was treated as
  the release authority.
- No code, runtime configuration, dependency manifest or lockfile was changed.
- No live model/provider calls, benchmarks or performance/quality claims were
  made. Verification was source/API inspection only.
- The report is non-authoritative input. Any architecture decision requires
  separate operator review against the accepted product contract.

## Evidence references

### A008

- `docs/PROJECT_BRIEF.md` — PC-LF-03/04/07/10 (accepted ownership and authority).
- `docs/CURRENT_STATUS.md` — current implementation boundaries and recorded
  verification limits.
- `docs/adr/0055-durable-sessions-and-process-ownership.md` — durable local
  session/process/workspace owners and no implicit external replay.
- `docs/adr/0057-checkpointed-turn-recovery.md` — evidence-bound recovery and
  effect fences.
- `src/providers/acme/embedded-acme-chat-transport.ts` — `#runtimeFor`,
  `executionRequest`, request-key generation and call to `runtime.execute`;
  runtime construction does not supply `repository`.
- `src/core/task-workflow.ts` — `TaskWorkflow`, validation and source references.
- `src/core/chat-continuation.ts` — `RunExecutionState`, `RunContinuationState`,
  `RunContinuationRecovery`, checkpoint and effect-bridge contracts.
- `src/platform/platform-store.ts`, `src/platform/coordinator.ts`,
  `src/platform/sqlite-schema.ts` — queued runs, `claimRun`, leases, durable
  store/checkpoint ownership and bounded queue dispatch.
- `src/providers/kie/kie-jobs.ts` — provider-specific create/poll/timeout flow.
- `src/memory/memory-engine.ts`, `src/memory/sqlite-memory-repository.ts` —
  A008-owned semantic memory and local persistence.
- `package.json`, `package-lock.json` — declared and resolved package versions.

### Published ACME 0.1.7

All URLs below are version-pinned package artifacts, not mutable repository
branches:

- [`acme-engine@0.1.7/package.json`](https://unpkg.com/acme-engine@0.1.7/package.json)
  — root export/dependency boundary.
- [`@acme-engine/model-runtime@0.1.7/dist/index.d.ts`](https://unpkg.com/@acme-engine/model-runtime@0.1.7/dist/index.d.ts)
  and [`index.js`](https://unpkg.com/@acme-engine/model-runtime@0.1.7/dist/index.js)
  — model runtime and observed in-memory default.
- [`@acme-engine/core@0.1.7/dist/index.d.ts`](https://unpkg.com/@acme-engine/core@0.1.7/dist/index.d.ts)
  — public core exports, including state, module, contract, identity, execution,
  replay and model-execution APIs.
- [`execution-engine.d.ts`](https://unpkg.com/@acme-engine/core@0.1.7/dist/execution-engine.d.ts)
  and [`execution-types.d.ts`](https://unpkg.com/@acme-engine/core@0.1.7/dist/execution-types.d.ts)
  — single-request execution surface and request shape.
- [`repository.d.ts`](https://unpkg.com/@acme-engine/core@0.1.7/dist/repository.d.ts)
  — `ExecutionRepository` and prepared commit/evidence contracts.
- [`outbox.d.ts`](https://unpkg.com/@acme-engine/core@0.1.7/dist/outbox.d.ts)
  — bounded batch delivery, caller-owned scheduling and at-least-once behavior.
- `state.d.ts`, `state-engine.d.ts`, `modules.d.ts`, `execution-identity.d.ts`,
  `contracts.d.ts`, `stranded-execution.d.ts` and `model-execution-engine.d.ts`
  — additional version-pinned core declarations.
- [`@acme-engine/adapter-memory@0.1.7/dist/repository.d.ts`](https://unpkg.com/@acme-engine/adapter-memory@0.1.7/dist/repository.d.ts),
  `model-execution-repository.d.ts` and `quality-evaluation-store.d.ts` —
  in-memory adapters.
- [`@acme-engine/evaluation@0.1.7/dist/contracts.d.ts`](https://unpkg.com/@acme-engine/evaluation@0.1.7/dist/contracts.d.ts)
  and `harness.d.ts` — quality-evaluation contracts and harness.
