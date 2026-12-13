# File Structure

A008-0239 — [SDEA progress](adr/0072-sdea-progress.md)

- `src/core/sdea-checks.ts` recognizes inspection commands and failure signals.
- `src/core/sdea-progress.ts` plans evidence invalidation, repetition and guidance.
- `src/core/sdea.ts` applies that plan at the revision boundary.

A008-0238 — [Super Observer and SDEA inspection](adr/0071-sdea-observation.md)

- `gui/public/super-observer.html` is the canonical standalone and embedded viewer.
- `gui/test/super-observer.test.mjs` tests the embedded parser and file indexing.
- `gui/src/memory/runtime-observer.tsx` follows a selected durable conversation.
- `src/platform/sdea-observer.ts` owns the shared working path and read-only view.
- `src/gui-host/platform-v3-http.ts` serves the GUI route described in
  `packages/protocol/src/gui-durable.ts`.

A008-0237 — [SDEA v1](adr/0070-sdea-v1.md) on the isolated branch

- `src/core/sdea-results.ts` interprets native and nested tool receipts,
  validates grounded extraction and builds readable operation history.
- `src/core/sdea.ts` owns the revision and derived freshness/source indexes.
- `scripts/extend-sdea-observer.mjs` creates a local viewer from Super Observer.
- `scripts/measure-sdea-projection.mjs` measures old trace projections offline.
- `test/memory-aware-chat-session.test.ts`, `test/local-memory-runtime.test.ts`
  and `test/debug-trace.test.ts` cover recovery, later retrieval and telemetry.

A008-0235 — [SDEA](adr/0069-sdea-execution.md) on the local branch

- `src/core/sdea-store.ts` owns the independent SQLite task, revision,
  receipt, rejection, transport and measurement records.
- `src/core/sdea.ts` owns the working view, retrieval baselines and deltas.
  `chat-session.ts` pairs native results and executes the current view.
- `src/orchestration/memory-aware-chat-session.ts` binds the reader and Base.
  `src/runtime/local-memory-runtime.ts` opens the store and closes turns.
  `src/platform/coordinator.ts` assigns the worker database path.
- `src/memory/knowledge/projection-items.ts` and `src/memory/serialization.ts`
  resolve readable knowledge. `live-commit.ts` applies semantic batches and use.
- [Verification and handoff](handoffs/A008-0235.md) and
  [inherited A008-0233 state](tasks/A008-0233_inherited-checkpoint.md).

A008-0233 work in progress: `src/memory/knowledge/canonical-{contracts,schema,store,migration}.ts`,
`src/core/memory-usage.ts`, `src/runtime/source-evidence-store.ts`; tests under
`test/knowledge-model/` and `test/memory-usage.test.ts`. [Checkpoint](handoffs/A008-0233.md),
[evidence](evidence/A008-0233/README.md). These additions are not a completed migration.


Memory design ownership (A008-0232):

- [MEMORY_TARGET.md](MEMORY_TARGET.md): current approved semantic target, owned chapter of CURRENT_MEMORY_MODEL.
- [ADR 0067](adr/0067-memory-target-and-usage.md): bounded decision precedence, no physical-schema approval.
- [Schema proposal](concepts_sandbox/A008-0232_memory-schema-proposal.md): Proposed review package; no executable migration.
- [Charter](tasks/A008-0232_memory-target-and-schema-review.md), [archive](finished/A008-0232_memory-target-and-schema-review.md), [handoff](handoffs/A008-0232.md): documentation task records.

A008-0231 persistence slice: `src/memory/knowledge/sqlite-selection.ts` selects
existing domain records; `sqlite-context.ts` stages outer transactions and
`sqlite-rows.ts` writes/coalesces deltas. Selective owner views are beside their
domain stores. `test/knowledge-model/selective-persistence.test.ts` compares the
frozen baseline adapter in `test/fixtures/knowledge-snapshot-context.ts` and fixed
model responses. `scripts/measure-knowledge-persistence.mjs`,
`scripts/audit-knowledge-fields.mjs` and `scripts/verify-knowledge-source-rollback.mjs`
produce synthetic measurement/inventory/rollback evidence under
`docs/evidence/A008-0231/`; ADR 0066 owns the accepted persistence boundary.

This is the current high-level repository map. It intentionally omits generated output, dependencies, screenshots, and the internal contents of historical provenance trees. Detailed behavior belongs in `SYSTEMDOC.md`; product direction belongs in `PROJECT_BRIEF.md`.

## Repository root

```text
A008/
├── AGENTS.md                 repository working rules and authority order
├── README.md                 public project entry point
├── src/                      A008 runtime and application implementation
├── clients/                  platform-specific client shells
│   └── electron/             Windows x64 desktop shell and host supervisor
├── gui/                      A008-owned web GUI
├── packages/                 independently consumable protocol/client packages
├── scripts/                  build, verification, benchmark and packaging scripts
├── test/                     root runtime/integration/contract tests
├── docs/                     current project documentation and historical records
├── public/                   public GUI/static assets
└── package.json              root build/test/runtime commands
```

## Runtime source

`core/operational-state.ts` owns A008's versioned operational schema, pure ACME
state preparation, explicit notes, evidence freshness, dependency predicates and
selective projection. ChatSession/continuation own dispatch and recovery format;
PlatformStore extends its existing transaction/source bindings for operational
revisions and retained-evidence lookup. No new database owner is introduced.
`test/operational-execution.test.ts` verifies the state, comparison, native wire
and batch gates; platform tests cover SQLite and real process replacement.
`scripts/verify-state-driven-execution.mjs` is the opt-in bounded synthetic live
harness, with safe accounting under `docs/evidence/A008-0229/`.

`core/runtime-tool-context.ts` owns per-run schema selection/catalog projection;
`core/current-scope.ts` provides bounded classifier excerpts and complete recent
worker dialogue. A008-0234 adds version-bound complete-round retention in
ChatSession/continuation and a policy guard in PlatformStore; raw trace repair
is in `runtime/debug-trace.ts`. `runtime/vision-image.ts` awaits decoding;
`tools/model-tools.ts` separates tool text from bounded image parts, and
`core/chat-image-projection.ts` binds invocation-only tool images to provider
input; `core/visual-evidence-bank.ts` owns transient deduplicated pixels, source
bindings and explicit release/reactivation. See [handoff](handoffs/A008-0234.md). The embedded ACME
`providers/acme/responses-continuation.ts` carries native opaque continuation items
between completed tool rounds using per-execution async context. These modules do
not own semantic memory or tool execution permissions.

`src/` is organized by responsibility rather than by historical task:
- `acp/` — ACP compatibility/server surfaces.
- `bootstrap/` — project bootstrap and registry helpers.
- `core/` — core chat/invocation contracts.
- `core/mcp-tool-policy.ts` — explicit server/tool strictness carried in ACP metadata; catalog and model tools retain policy ownership.
- `engine/` — portable/shared engine host.
- `gui-host/` — local GUI HTTP/WebSocket host and project/session routes.
- `identity/` — application/runtime identity primitives.
- `ingest/` — source/document ingestion.
- `memory/` — A008-owned semantic memory, persistence, retrieval and knowledge state.
- `orchestration/` — application orchestration and semantic model coordination.
- `platform/` — durable store/coordinator and session process manager used by normal GUI chat and public V3.
- `platform/session-process.ts`, `session-worker.ts`, `session-ipc.ts` — host ownership, OS child and private instance/run-bound IPC.
- `platform/gui-run-session.ts` — EngineHost/tool adapter running inside the session child.
- `platform/continuation-workspace.ts` — bounded Git/file evidence for checkpoint recovery; persistence and effect fences remain in PlatformStore, dispatch in the coordinator.
- `memory/knowledge/workspace-observation.ts` — qualifies session observations and structured addresses by workspace.
- `prompt-contracts/` — maintained prompt contracts.
- `providers/` — provider/model adapters and catalogs.
- `runtime/` — project runtime, workspace/session ownership and local composition.
- `tools/` — model/tool execution surfaces.
- `tools/repository-tools.ts` — paginated native file reads with whole-file revisions,
  guarded edits and bounded Git output; `model-tools.ts` owns native/MCP registration,
  approvals and per-call output ceilings.
- `tools/file-edit-engine.ts` — exact edit planning, bounded failure diagnostics,
  same-path serialization and candidate validation/atomic adoption for native text edits.

## GUI

`gui/src/session/run-notifications.ts` owns renderer-lifetime durable-run outcome transitions, title attention and optional audio; `notification-preferences.ts` stores the sound choice in existing GUI preferences. `clients/electron/src/window-attention.ts` adapts same-origin page-title updates to bounded native frame flashing without preload or IPC.


`gui/src/` contains the product GUI. Major current surfaces include:
- `chat/`, `composer/`, `session/` — conversation/session UX.
- `session/durable-chat-client.ts` and `use-durable-chat.ts` — normal GUI selection and durable-run observation; engine panels retain the existing V1 adapter.
- `session/durable-observation.test.ts`, `chat/durable-live-transcript.test.ts` —
  authoritative durable messages, optimistic submission and stale observation regressions.
- `projects/` — project tree, saved chats and parallel workspace controls.
- `memory/` — memory inspection and relationship map.
- `settings/` — runtime/provider/appearance settings.
- `tools/`, `terminal/`, `files/`, `workbench/` — operator/developer surfaces.
- `platform/` — optional platform UI.
- `browser/`, `images/`, `upload/`, `artifact/` — supporting product surfaces.

## Packages

```text
packages/
├── protocol/                 shared schemas, parsers, routes and generated OpenAPI/JSON Schema
└── client/                   typed A008 client adapters for supported protocol surfaces
```
## Documentation

The docs root is deliberately small. New topic-specific authority documents should not be added when one of the current owners below can hold the information.

```text
docs/
├── PROJECT_BRIEF.md          approved product direction and Core Product Contract
├── CURRENT_STATUS.md         current observed state and gaps against the approved architecture
├── SYSTEMDOC.md              durable behavior that actually exists
├── CURRENT_MEMORY_MODEL.md   current semantic memory/context model
├── CURRENT_TASK.md           active branch task; empty template on main
├── TASK_WORKFLOW.md          task lifecycle, necessity gate and completion rules
├── CONTRIBUTING.md           contributor workflow
├── MULTIAGENT.md             multi-agent working rules
├── FILESTRUCTURE.md          this repository map
├── JOURNAL.md                append-only dated integration history
├── TASK_IDS.md               task identity allocation
├── adr/                      active ADRs 0055–0060 (sessions, context, recovery, tools, GUI observation, MCP strictness); pre-0055 records are _legacy history
├── backlog/                  current deferred work plus _legacy retired backlog
├── tasks/                    durable task/program records
├── finished/                 immutable completed task records
├── handoffs/                 task handoffs
├── paused/                   paused task records
├── evidence/                 verification evidence; A008-0188 preserves pre-reset document snapshots
├── platform/                 implementation-local docs for existing optional platform components
├── prompts/                  maintained prompt documentation
├── concepts_sandbox/         non-authoritative concepts and design exploration
└── _legacy/                  historical provenance; never current authority
```

### Documentation ownership rule

Prefer updating `PROJECT_BRIEF.md`, `CURRENT_STATUS.md`, `SYSTEMDOC.md`, `CURRENT_MEMORY_MODEL.md`, or this map over creating a new root-level topic document. Accepted ADRs record bounded durable decisions. Historical records remain available under task/history/legacy collections but do not override current owners.

A008-0225 adds root-level `RESTART-A008.cmd`, `restart-a008.ps1`, and `check-a008-active.cjs` for guarded Windows host restart; `src/core/chat-session.ts` logs terminal receipts for runtime-owned workflow updates before durable checkpoint persistence. Regression: `test/self-contained-workflow.test.ts`.

A008-0224 extends `src/platform/continuation-workspace.ts` with narrow read-only Git classification, runtime-only workflow tool recognition and bounded failed-fingerprint diagnostics. Test: `test/continuation-readonly-tool-evidence.test.ts`; details in `docs/tasks/A008-0224_readonly-evidence-recovery.md`.

A008-0223 adds `src/core/task-workflow.ts` for run-local initial planning, evidence-bound checklist updates and chronological, self-contained provider context. Test coverage lives in `test/self-contained-workflow.test.ts`; workflow state is persisted inside the existing continuation recovery record.

A008-0218 adds `src/core/working-state-reducer.ts` for bounded validated reduction.
Existing PlatformStore recovery tables also hold pending execution boundaries and
revision/attempt metadata; no second journal service or scheduler was introduced.
