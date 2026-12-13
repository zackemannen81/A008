# System Document — aktuell implementation

## A008-0239 — SDEA v1.1, 2026-12-13

For fresh runs on this branch [ADR 0072](adr/0072-sdea-progress.md) refines
the v1 description below. Restart the host on the new build and reload the GUI.
Start a new task. There is no conversion of in-flight provider requests.

**Memory → Runtime** displays the guidance sent in the working state, counts
of new and repeated results in the selected round, consecutive rounds without
change, newly historical observations, reasons for review and affected notes.
It also shows the last tracked failed check and optional interpretation status.
Older revisions without these fields retain their saved next action.

- A new result, changed notes, operation state or information need resets the
  unchanged-round counter. Administrative rounds can increment it. Two rounds
  trigger a change-of-approach prompt and five prompt an alternative or blocker
  report. The same negative diagnostic can recur across different command
  output. Pending effects always need reconciliation first. Existing tool
  budgets still apply. The model decides what to do next.
- Explicit next actions expire after an external attempt unless a new update
  accompanies it. Keep obligations in notes or operations. A completed receipt
  with a negative check has separate `receiptStatus` and `checkFailure`.
  Recognized examples include a nonzero named exit marker and a Git patch
  failure. Shell output is untrusted and may be ambiguous or incomplete.
- Only a known read is eligible for reuse. Repeat counts restart when a
  dependency expires. A matching versioned physical read can renew the source
  of an existing note. Distinct pages and all original calls stay accessible.
- A well-formed extraction batch can return partial success. Each accepted
  claim still requires its own valid position, scope and exact quote. Invalid,
  unavailable or timed-out interpretation leaves the native group intact.
  An unchanged known read does not trigger another optional extraction.
  The local wait limit is 15 seconds and does not guarantee remote cancellation.

## A008-0238 — Memory and Super Observer, 2026-12-13

**Memory → Runtime** reads the latest saved task of the selected durable chat.
It refreshes after two seconds while visible. Pause holds the view. Previous,
Next and a round link pin a task and revision. Follow latest returns to the
latest task. A result from round N is recorded at revision N+1. Rejections are
counted through the selected revision. Task status and unconfirmed effects
refer to the current task record, even on an earlier revision. A running
record may outlive its process.

The GUI-only GET route `/v1/chat/v3/conversations/{conversationId}/observer`
uses the existing GUI authorization and resolves the conversation before
opening the project file read-only. Optional `task` is the SDEA run UUID.
`revision` requires that task. `known` carries a previously returned version.
The result is empty, unchanged or a snapshot and cannot be cached. No file
is initialized and no tools are called by this read. The query checks both
project and conversation on the task key and Base.

Previews include up to 100 task notes, the last 100 retained source references,
32 results of the selected round and 60 items from the last retrieval batch.
Text is shortened. Native groups over 2 MiB are omitted and marked limited.
The ordinary revision checksum is checked for groups within the size bound.
The reader does not replay the full journal or recompute derived freshness.
Use the trace for model-visible history, historical markers and exact
projection. The usage badges describe the revision ledger, which may precede
the final answer. A project-scoped interpretation is separate from an explicit
note or an accepted long-term record.

**Overview**, **Relationship map** and **Knowledge manager** reflect stored
knowledge. Domain grouping uses the primary effective domain when available.
The inspector distinguishes inherited labels, activation, stored and evaluated
strength, threshold, severity, pinning and decay when present. A truncated
detail may lack structured fields. Focus frames the selected node and its
displayed neighbours. A manager selection can open the map if included in the
bounded graph. Visual proximity never creates a connection.

**Memory → Super Observer** imports a local JSON lines trace in a sandboxed
frame. The same file in `gui/public/super-observer.html` runs offline with
no server. Open standalone and use the file picker in a browser supporting
file handles to watch updates every three seconds. Drop and standard file
input load snapshots. Indexing uses byte offsets and checks the start and
previous boundary on growth. Reopen after editing the middle of a file.

Revisions show sizes from safe events or derive them from raw internal
requests. Changes compares the preceding lower revision, including note
changes when the previous event is at most 4 MiB and both payloads exist.
Native tail, schemas and HTTP bytes have separate meanings. Usage is summed
only where captured. HTTP replies are matched by call ID. Turns without a
usable trace association fall back to file order, so concurrent uncorrelated
events remain ambiguous. The viewer previews up to 200,000 JSON characters.
Copy JSON includes the entire selection. Handle raw logs and exports as
private data. The older extension script remains for earlier viewer formats.

## A008-0237 — SDEA v1 on codex/sdea-v1, 2026-12-12

This section takes precedence over A008-0235/0236 on this branch for new
SDEA runs. Start a fresh task when switching versions. The existing separate
SQLite database, project boundaries, authorized Base, scoped retrieval and
semantic owner remain in place. There is no migration of old live checkpoints.

### From action to decision

1. A008 adds `a008_purpose` to closed object tool schemas without a collision.
   The native exchange preserves the supplied intent and expected outcome.
   Tool dispatch strips this extra metadata before validation and execution.
   Other schemas use the round purpose and a generic expected result.
2. After receipts arrive, A008 interprets each call including nested operations.
   Single sources use `round-N`, multiple sources use `round-N.K` in displayed
   order, with native observations followed by executed operations. Selection
   and note administration do not supply findings. A project note must cite
   successful original calls individually. Status checks include job envelopes
   in MCP text. A known pending job waits for a terminal receipt with the same
   server index and job ID. No automatic polling or ambiguous effect replay.
3. For new completed bodies over 4,096 JS string units or a success following
   a failed action, at most one tool-free `sdea_observation` request per round
   goes through the configured semantic route. The input carries current need,
   actions, outcomes sought, relevant prior failure and the new bodies. No
   provider reasoning. Validate position, quote, allowed scope and shape before
   accepting any interpretation from the batch. A failed extraction is visible
   and leaves the original available. Task notes remain available for explicit
   corrections. Lifecycle and semantic identity remain downstream.
4. Save the round, accepted notes, usage, selected excerpts and optional
   retrieval atomically with the revision. Rebuild source and freshness indexes
   from the checksummed journal on reopen. SDEA no longer relies on the legacy
   twelve-observation window for validity. The note count is bounded by the
   configured state byte budget, with up to 4,000 characters per note.
5. The user envelope keeps `message`, `retrievedContext` and `workingState`.
   Under `sdea_v1`, `executionHistory` supplies intent, action, desired outcome,
   reported status and interpreted finding or marked preview. Repeated matching
   resolved results replace earlier projections. Older completed previews use
   96 characters outside the recent 12 results, otherwise 360. Unique results
   and necessary findings still consume space. Hard ceilings stop dispatch.
   The latest native group is supplied separately. `keepExcerpts` accepts
   up to eight exact passages of up to 4,000 characters for one decision.
   `a008_read_evidence` pages originals without executing the source tool.
6. Close filters historical candidates and passes readable source descriptions,
   outcomes and available supporting quotes with findings. Final answer and
   actual use pass through existing intake. No cross-project sharing, new
   lifecycle policy or automatic preference inference is introduced.

### Inspecting a run

Safe trace request sizes include revision, task note counts, historical count,
retrieval, history, evidence, envelope, schema and native tail bytes. These
are measurements of internal JSON, separate from HTTP and provider token usage.
Run `node scripts/extend-sdea-observer.mjs original.html new.html` to add the
SDEA panel to the supplied Super Observer version. The output must be new.
The viewer runs locally. Selecting a revision displays the envelope only when
the trace includes its contents. Protect raw traces as sensitive material.
After building, `node scripts/measure-sdea-projection.mjs old.jsonl` compares
old evidence arrays with estimated compact history without dispatching tools.

## A008-0236 — SDEA update contract, 2026-12-12

The strict `a008_update_execution` schema requires `scope` on each note.
Use `task` for local work and `project` for reusable findings backed by
completed original results. Missing scope on non-strict input defaults to
task. The runtime binds project eligibility to the accepted note internally.
Editing a note with task scope or deleting it cancels its eligibility.
The old `projectFindings` list returns instructions to move scope onto notes.

A rejected proposal writes a diagnostic and returns a failed native tool
result. Its receipt advances the round. The proposed notes, next action, new
intent and releases are discarded together. The model can correct the proposal
at the newly displayed revision within the existing call and byte limits.
A rejection never triggers automatic replay. Retrieval, storage, cancellation
and effect fences remain independent. GUI activity records the rejected and
corrected calls separately. See [verification](handoffs/A008-0236.md).

## A008-0235 — SDEA on the isolated branch, 2026-12-12

This section takes precedence over earlier execution descriptions for new
LocalMemoryRuntime turns in CLI, ACP and GUI host sessions. Bare ChatSession
callers and recovery objects without an SDEA task binding keep their prior paths.

- SQLite creates `<memory-file>.sdea.sqlite` by default. Explicit `:memory:`
  uses a separate transient database. Platform session workers receive
  `<platform-file>.<first 24 hex digits of SHA-256(projectId)>.sdea.sqlite`
  even when using host-owned semantic memory. Task identity includes project,
  conversation and turn. The SDEA application ID guards against opening an
  unrelated populated database. No migration of existing knowledge is required.
- Base preserves the original message and up to two complete recent dialogue
  pairs in native roles. Recovery compares scopes, authority digest and task.
  Retrieval initializes revision one. The worker receives instructions,
  execution contract, readable retrieved items, current intent, notes, next
  action, operation statuses, active evidence and selected tool schemas.
- Each completed tool group advances the expected revision in one transaction
  with its evidence, any additional retrieval and usage. Dispatch and result
  records cover the gap before that transaction. Opaque native items for the
  latest group are separately checksum-bound and expire on replacement or close.
  Earlier groups remain available locally. Identical observations share a
  projected copy. Use `a008_update_execution` with expectedRevision, notes
  and displayed round names to release covered evidence, identify reusable
  findings or request newIntent. Only a source-linked successful observation can
  support a project finding. Unresolved delivery, stale checkpoints and missing
  evidence stop recovery. Host workspace and permission checks still apply.
- Explicit blockers, pending job statuses and unverified batch operations
  prevent semantic close. A final response may already have streamed. The
  semantic owner processes eligible changes and reported usage. Known failed
  closes remain pending. A local owner can invoke
  `retrySdeaMemory(conversationId, taskId, model)` to reanalyze the saved
  close without repeating chat or tools. A crash while committing remains
  fenced. This is not a distributed transaction. No GUI retry action is added.
- Successful model calls record serialized A008 request bytes, elapsed time
  and available usage in request_metric. These are distinct from HTTP bytes,
  transport retry counts and cost. See [ADR 0069](adr/0069-sdea-execution.md)
  and [local verification](handoffs/A008-0235.md).

## Earlier implementation records

Implementation checkpoint A008-0233: canonical schema/store are candidates, not
the ordinary persistence path. Runtime usage wiring is under verification. Do not
treat this working branch as accepted behavior. [Detailed resume state](handoffs/A008-0233.md).


Designstatus 2026-12-11: [MEMORY_TARGET.md](MEMORY_TARGET.md) beskriver godkänd
målbild; [schemaförslaget](concepts_sandbox/A008-0232_memory-schema-proposal.md)
är ännu Proposed. A008-0232 ändrar endast dokumentation. Befintligt schema 5 och
implementerat beteende nedan gäller tills en separat verifierad implementation finns.

## Selective Memory Engine persistence (A008-0231 / ADR 0066)

Ordinary SQLite-backed knowledge mutations capture only their selected records
and new audit tails. `sqlite-selection.ts` chooses the domain-owned views;
`sqlite-context.ts` stages them under the existing outer immediate transaction;
`sqlite-rows.ts` coalesces first-before/final-after keys and applies child removals
before parent/child upserts. Receipt idempotency, FTS binding multiplicity and
rollback remain atomic. In-memory domain methods retain semantic decisions and
ordering; model projection and prompts are unchanged. PlatformStore and ACME are
not involved in this persistence path.

Full validation/hydration remains at open, reload and external-revision refresh.
Explicit hydrate, replace and persist retain full snapshots. Direct registry
hydrate retains its historical staged-only behavior until explicit persistence;
that bulk-staged state also retains full comparisons. Audit positions are cached
with the loaded revision rather than scanned for each local write. State audit
rows append physically; reads preserve first-seen-slot grouping and within-slot
order. Schema 5, IDs, table/column layout and legacy migrations remain compatible.

Before switching a database to an older **writer**, call the current context's
explicit `persist()` while it owns a current revision, then close it and switch.
This global checkpoint canonicalizes grouped physical state-audit positions that
older write-diff code assumes. A stale context must reload first; do not bypass
its stale-revision refusal. Older context reads work directly. The synthetic
source-version check verifies both directions and resumed old writes; no user
file was migrated or switched by this task. See
[A008-0231 evidence](evidence/A008-0231/README.md) for gates and measurement limits.

## State-driven execution — A008-0229 (ADR 0065)

New product runs use A008-owned structured operational state. A pure
`@acme-engine/core@0.1.7` StateEngine validates schema, hash, identity, invariants
and revision; A008's PlatformStore remains the sole commit/persistence owner.
ACME domain execution and domain memory are not invoked. No database migration
or second semantic store is introduced.

Each completed provider/tool boundary commits the operational snapshot, exact
source-to-terminal-activity bindings and recovery envelope in the existing
lease/fence transaction. Duplicate or stale boundaries cannot advance state.
The snapshot contains bounded observations (12), candidate notes (16), next action
and operation outcomes (8). Explicit notes require a current revision and real
source references. Candidate findings/hypotheses/blockers are interpretations;
reported tool success is not proof of arbitrary task completion. Mutation or
unknown effects advance the observation epoch; older evidence is historical.
Operation predicates record success at execution time, never ongoing validity.

Provider requests retain the original task/retrieval input, runtime-owned
workspace locks and current state. A008-0234 local candidate: newly started
operational runs retain every complete native tool round until the existing
request-byte ceiling refuses dispatch; no silent automatic eviction. The
checkpoint carries retainCompleteRounds=true and cannot change policy midway.
Older operational checkpoints keep their one-round policy. There is no new
planner, reducer or model call. Retained raw rounds increase request volume and
recovery snapshot size; this is a continuity-first benchmark candidate, not an
optimal long-run selection algorithm. For older retained evidence, `a008_read_evidence`
returns a 3,000-character page from existing run-scoped terminal activity through
private IPC. This is retained historical activity, subject to existing activity
retention/truncation, not an unlimited raw-output archive. `a008_update_execution`
updates explicit evidence-linked candidate notes and next action; unresolved notes
are not silently evicted. Active observations use a bounded window, while cited
older evidence stays addressable.

`a008_execute_operations` executes at most eight explicitly selected authorized
tools in dependency order. A dependent operation starts only after its predecessors
report completed and match their declared JSON-result predicates. Failure, unknown
and blocked outcomes are distinct; independent operations can continue. Each real
tool consumes the cumulative tool budget and uses normal permission/schema checks
and the effect fence. Tool promises are awaited without intermediate model calls.
Detached-job acknowledgement is not job completion. Cancellation and exceptions
after dispatch preserve uncertain-effect handling; batches are never replay plans.
A batch is checkpointed only at its completed boundary, not atomically with its
external side effects. Nested call IDs and actual touched paths bind to existing
activity/workspace evidence.

Recovery selects the version from the saved checkpoint. Old checkpoints retain
the legacy workflow/reducer rules below; a run cannot change format midway. New
snapshots restore selected tools, budget consumption and state under the same
lease, workspace and no-replay guards. Opaque native Responses continuation stays
transient; persisted evidence excludes reasoning and opaque response items.
Native function call/result identities remain intact. CLI, ACP, GUI host and
external client ownership are unchanged.

The earlier reducer/workflow sections below describe legacy recovery behavior
where they differ from this version. Verification and limits:
[A008-0229 evidence](evidence/A008-0229/README.md).

### A008-0234 dialogue and diagnostic repair (local candidate)

The worker receives complete text for up to four recent dialogue messages
(two completed turns), under the existing invocation/request limits. Retrieval
classification retains its existing 1,000-character excerpts. No memory item
projection, classifier contract or extraction behavior is changed.
Explicit raw tracing defaults to 8 Mi characters per event and 256 MiB per file;
safe-mode defaults are unchanged. Oversized escaped payloads retain the largest
prefix that fits when possible; truncation remains explicitly marked. Raw logs
remain sensitive local diagnostics. See [handoff](handoffs/A008-0234.md).

## Durable workflow progress receipt (A008-0225)

`ChatSession` calls `recordSelection` for both `a008_select_tools` and `a008_update_workflow` before saving a durable continuation boundary, so each locally executed tool is backed by a terminal GUI activity event. The PlatformStore source-binding test remains strict; no synthetic receipts or replay of external effects. Worktree-root fingerprinting uses `path.relative(realpath(root), realpath(gitRoot)) === ""` for platform-aware canonical identity. The repo-root `RESTART-A008.cmd` delegates to `restart-a008.ps1` and the Node SQLite guard `check-a008-active.cjs`, which validates ownership of port 8787, refuses to interrupt active runs absent deliberate `-Force`, restarts the Node GUI host and checks HTTP availability.

## Read-only Git evidence and checkpoint diagnostics — A008-0224

`continuationArtifactPaths` treats only a strict read-only Git command/option allowlist plus runtime-owned `a008_select_tools` and `a008_update_workflow` as having no external filesystem effect. Git checkout/reset/commit/push/config and unknown flags remain opaque. Workspace evidence is still verified through current Git HEAD/index, tracked and untracked files and previously observed paths. Opaque effects or fingerprint inspection failures still return `verifiable:false`; a fixed `reason` distinguishes policy causes, repository mismatch, limits and exceptions without storing file contents. The ChatSession durable boundary catch now passes through the bounded underlying exception class/code/message rather than hiding it. No replay/authorization or persisted schema version change.

## Self-contained execution working document (A008-0223)

For product working-context runs, A008 issues one bounded, tool-free provider request to propose a task description, up to 12 checklist items and the first next action from the composed user/retrieval request. Strict validation and a safe generic fallback prevent bad planning output from blocking the run. The plan is run-local execution metadata, not semantic memory and never a new permission source. The base instructions and retrieval pipeline remain unchanged.

Every provider tool request carries the original user message and committed retrieval context plus a self-contained current execution document: task description, explicit checklist, chronological source-bound compacted action findings, verified facts, hypotheses, recent raw tool results, and the next action. Each tool round keeps its purpose; no reference to invisible provider context is needed. An always-loaded internal `a008_update_workflow` tool records model-proposed milestone completion only when cited source refs match persisted tool rounds reporting success; it updates next action, never project files. The workflow is validated and stored in the existing durable recovery JSON. On process replacement it is restored without replanning, and old effects are not replayed.

The runtime respects the configured recent raw interaction window (default 8) and reduces in batches or earlier under pressure instead of reducing after every call. This behavior is gated to product working-context runs; other existing test/legacy routes keep their old compaction cadence. The prior strict reducer, recovery, no-replay and route-byte guards still apply. Model-progress semantics are evidence-linked but not proof that an arbitrary user milestone is substantively finished; status verification only checks reported successful tool evidence. No live provider acceptance is claimed until operator testing.

## Validated reducer recovery — A008-0222

During reduction a structurally valid model proposal is checked against real required sourceRef IDs. If IDs were omitted, only actual prior verified entries or persisted completed tool-round output can supply source coverage; malformed or fabricated sources never become facts. When both reducer attempts fail or exhaust their token cap, A008 may build a bounded observational ledger from exact durable, already-executed tool rounds, with reported outcomes and limited source excerpts. This fallback requires a durable working-context checkpoint owner, cannot replay tool effects, and will fail closed if a required source is unobserved or even the minimal ledger cannot fit. Non-durable sessions preserve their previous strict failure behavior. Existing workspace verification for opaque Git/MCP effects remains unchanged.

## Bounded model vision and MCP result payload — A008-0221 (integrated in PR #161; task-worktree verification)

Native stored PNG/JPEG/WebP images larger than 1,000,000 bytes are resized and encoded as WebP with a finite 1 MB provider-only ceiling, before the image data URL is assembled. The original source artifact and its locator are unchanged. Small images and GIFs retain their original bytes; failed optimization is reported as a configuration error without silently sending an oversized replacement. The portable runtime now directly depends on @napi-rs/canvas 1.0.8.

MCP tool results retain textual blocks, metadata, outcomes and artifact paths; binary Base64 never enters the text or activity record. A008-0234 follow-up awaits native image decoding (including direct attachments) and sends successful MCP image blocks as separate native visual input, explicitly attributed to the originating tool call and content index. ACME tool results remain JSON; the visual evidence is projected after completed results in runtime-generated untrusted user-role image messages. The original user attachment stays on its existing message. Audio and unsupported/unpreparable images remain explicitly omitted. Per MCP result the binary image allowance is min(512,000 bytes, floor(chatInputBytes/3)), divided among returned images; existing whole-request ceilings remain authoritative. Images remain available throughout the live turn in an invocation-local VisualEvidenceBank, deduplicated by hash of the prepared media type and data reference, with all source-call and round bindings retained. New observations are projected automatically. Operational a008_update_execution accepts releaseImages (exact visual IDs) only for previously delivered active images with source-linked candidate notes; a008_read_evidence with exact visual ID and offset 0 restores the same retained pixels without replay. No time-based eviction. A manifest exposes active state and source bindings. Non-operational runs retain images as before. Ordinary memory, activity and durable checkpoint text do not contain image payloads. Recovery of a process that lost this transient evidence fails closed; no tool is replayed. Explicit raw provider traces may contain encoded images. Owner verified live PDF/JPEG visibility before selective projection; selective release is verified in deterministic fixtures, not yet in live operation. Canonical request ceiling remains in force; when active tool images and a measurement method are present, the exact selected-route serializer is also measured against the working request ceiling. Embedded routes without that exact measurement fail closed rather than bypass it. Debug traces include imageDataBytes on chat requests and elapsedMs plus allowlisted nested network errorCode on fetch failures where available. Ambiguous delivery remains non-retryable.

## Reducer-pause lease lifecycle — A008-0220

On a `ReductionPausedError`, the coordinator first persists `REDUCTION_PAUSED`, then cancels the run lease-renewal and timeout timers synchronously before awaiting session shutdown. This prevents an obsolete renewal from aborting the paused run and calling `disableContinuationRecovery` on its checkpoint. Legitimate aborts, cancels and unknown external effects retain their existing safety fences; no previously fenced checkpoint is reauthorized.

## Durable project sidebar error isolation — A008-0219

The V3 run error contract recognizes `CONTINUATION_UNCERTAIN` (written by persisted continuation-recovery rejection). GUI project-sidebar enrichment treats per-project conversation list and per-chat optional run-status lookup failures independently so a single HTTP error does not prevent rendering all registered projects. Failed conversation reads display an empty set for that project in the current refresh; they do not change or delete stored conversations. The next refresh retries normally. No schema migration or recovery-policy change.

## Runtime working context — A008-0216

The product CLI/ACP/GUI tool path now provides a names/short-descriptions catalog
and `a008_select_tools`. A selection loads up to sixteen unchanged schemas at once
and replaces the previous selection. Unloaded tools cannot execute. Selection is
recorded as terminal raw evidence, has no external effects and does not request
tool execution approval. Actual selected tools retain their original validation,
strictness, approval, workspace and output bounds. Discovery counts toward the
existing call budget; oversized catalogs/schemas fail before provider dispatch.

ChatSession incrementally reduces completed rounds even with 0/0 pressure settings.
The latest complete round remains raw (or zero if explicitly configured), including
all parallel calls and outputs. Raw evidence and internal sourceRefs remain owned
by existing runtime/checkpoint paths; the worker summary contains statements only.
Reducer requests omit opaque native continuation/reasoning fields. Invalid/oversized
summaries fail closed. Exact route measurement/checkpoint persistence remains opt-in
and retains its existing fences; working context alone is not crash recovery.

Worker and extractor now share `label` plus conditional history/provenance. Extractor
references use one-based array positions; runtime expands them to persistent IDs
and semantic addresses before the unchanged commit/reinforcement validators. The
label of a historical fallback explicitly says Historical. Context budgeting and
trace serialization use the shared allowlist rather than extractor-oriented records.

Recent dialogue enters a bounded `currentScope` excerpt of up to two turns, separate
from the clean current message, without replaying raw dialogue messages. Retrieval
classification sees the same bounded scope in addition to its existing vocabulary
and domain signals. No retrieval ranking or memory lifecycle policy changes.

Embedded native Responses preserves original function-call and opaque reasoning
items in per-execution async context and attaches them to the matching recent
round. The same body augmentation runs for measurement and dispatch; store=false
and encrypted reasoning continuation avoid an accumulating server history chain.
Original call IDs/results remain paired. These items are not committed chat or
semantic memory. See ADR 0063 and the A008-0216 handoff for verification.

Granskad: 2026-09-30; A008-0203 hindrar upprepad leverans av behandlade GUI-godkännanden.
Källrevision: `921fa53` + A008-0203 på `codex/a008-0203-permission-replay`.
Verifiering och avgränsningar: se CURRENT_STATUS och task-handoffs.

## Run-local execution-state projection — A008-0213

A008-0213 adds a bounded per-request projection of accepted-run objective, runtime phase, observed completed tool outcomes, next action and explicitly runtime-owned locked decisions. The durable GUI coordinator supplies workspace identity/mode/path and available branch/base commit; it does not infer a task ID. `prepareAcpTools` carries this state alongside the optional continuation pressure/recovery policy into the GUI `ChatSession` provider-request path. Without that propagation in the pressure-enabled branch, the durable session-process route lost the projection even though unit-level and non-pressure paths were correct.

The platform-host integration verifies the actual provider wire payload across a coordinator-owned sessions-process replacement after 55 of 110 fixture tool rounds. Initial and recovery requests contain the same exact coordinator workspace locks, the replacement is marked recovery, completed checkpoint steps are present, and the run/tool history continues without tool replay. Execution metadata is only added to the transient system context; it is not committed to conversation history or semantic memory. Focused unit suites, root build/typecheck and the 110-round integration passed locally. No live provider was used. See [A008-0213 archive](finished/A008-0213_run-local-execution-state-projection.md) and [handoff](handoffs/A008-0213.md).

## Project root/main identity and confirmation — A008-0211/0212 (in progress)

The approved product contract distinguishes one durable project root/main conversation from parallel worktree conversations. Rickard approved a host-owned native OS dialog as the exact-target Yes surface for destructive actions in A008-0211, provided the host first verifies the request originated from the project's durable main chat. The current Platform schema stores project/workspace binding only; it has no authoritative root/main role. Electron main has a native `dialog` API but no renderer IPC bridge, and the GUI host is a separate process that may be independently reused. There is no authenticated out-of-band host-to-Electron confirmation channel today. Consequently native UI or renderer/HTTP approval is not yet a host-verifiable authorization boundary; destructive actions remain blocked. A008-0212 is the prerequisite to persist identity and prove an exact-target, expiring, single-use broker channel that rejects direct caller forgery. This A008-0211 direction does not amend A008-0210's frozen main-chat UI gate. See its charter and handoff for current evidence.


`clients/electron` now sets A008 product metadata and uses `@electron-forge/maker-squirrel`. `make:win32:x64` first builds the existing portable host resources and then produces the Windows installer; the configured setup artifact is `A008-Setup.exe`. No signing, publishing or auto-update is included.

The bundled GUI presents a renderer-side first-run setup after the host is ready. It reuses existing host routes for write-only provider secrets, global runtime instructions/semantic model and parallel worktree root, while theme and chat-model defaults remain local renderer preferences. The user name is composed into the existing persistent instruction field. `Use defaults` marks setup complete without writing provider or workspace values. The setup can be reopened from Edit → First-run setup. No API key is part of the installer, process arguments or logs.

The empty-chat logo observes the root `data-a008-theme` attribute. Deep Space
uses `/logo_space.png`, Cyberpunk keeps `/logo_cyberpunk.png`, and Neutral and
Oldscool use the existing ASCII mark. Theme changes affect presentation only.
See [A008-0226](finished/A008-0226_deep-space-empty-chat-logo.md).

## Electron desktop client — A008-0204

`clients/electron` is a thin Windows x64 shell around existing `gui/` and the
local GUI host. On startup the single-instance Electron main process resolves
the loopback bind/port, probes `/health` identity and the host-served GUI HTML,
then reuses a compatible host or launches the packaged Node/runtime host as a
separate, detached OS process. Renderer creation waits for the compatible local
GUI surface. Bind/start conflicts trigger endpoint re-probe; incompatible
listeners are left untouched. Host PIN/authentication remains host-owned.

The renderer loads from the host origin so existing API/WebSocket origin and
cookie behavior remain in force. BrowserWindow disables Node integration and
enables context isolation, sandbox and web security; new windows and navigation
away from the configured origin are blocked. No preload is exposed. Closing the
window does not signal the host. A second per-profile launch focuses the current
shell through Electron's single-instance lock.

Forge's Windows x64 package carries the existing host, production runtime,
Node executable and GUI assets under `resources`. Installer/signing/publishing
are outside A008-0204. Electron adds no runtime, session, accepted-work or lease
ownership.
`DurableChatClient` and `App` project terminal transition notifications from existing durable run observations. The renderer keeps a run-identity/status edge tracker for its lifetime, so initial completed history stays quiet and polling does not duplicate notices; this is not durable across reloads or shared among clients. The GUI shows a dismissible result, blinks a localized document title, and plays a generated brief Web Audio tone only when the Appearance preference `notifications.sound` is enabled. The preference is local, off by default, and preserves other `a008.preferences`; unavailable storage and rejected/unsupported audio are non-fatal. Title attention ends on window focus, visible-document transition or an eight-second timeout. Electron's existing BrowserWindow observes only its same-origin GUI page-title updates: while unfocused, it retains the outcome title and requests a bounded native frame flash. Focus or the timer stops flashing. Existing sandbox/context-isolation/Node restrictions remain; no preload, IPC, host endpoint or run lifecycle changes.


MCP-serverposter i användarkatalogen och `/v1/mcp-servers` accepterar valfria
`strict` och `toolStrict`. Verktygsundantag använder ursprungligt MCP-namn,
inte modellens hashade alias. Exempel: `"strict": false, "toolStrict": {"inspect": true}`.
Prioritet: verktygsundantag → serverstandard → true. GUI:s MCP-editor visar
serverstandard och redigerbara undantag; inga sparade användarval ändras automatiskt.

`core/mcp-tool-policy.ts` läser den namespacade ACP-utökningen
`_meta["a008/toolPolicy"]`. ModelToolSession löser policyn vid discovery och
ACME-mappningen skickar explicit boolean per verktyg. `acme-engine` och direkt
Chat Completions-adapter använder 0.1.7. Ändrad policy ingår i MCP-fingerprint
för omstartsdiagnostik. Aktiva verktygssessioner behåller sin katalog; öppna en
ny GUI-chatt för att säkert använda sparade ändringar.

Argument valideras mot originalschemat före godkännande och exekvering i båda
lägena. Bara strict använder befintlig normalisering av optional-null till
utelämnat fält. Runtime-ägd session-bindning och containment/replay-spärrar
består. Non-strict ger ingen automatisk schemaförenkling eller fallback;
providerfel exponeras. Ogiltiga argument ger befintligt invalid_arguments-resultat
inom befintlig verktygsbudget. Strukturerade slutsvar påverkas inte.

Detta dokument beskriver implementerade ansvar och flöden. Målarkitekturen finns
i [PROJECT_BRIEF.md](PROJECT_BRIEF.md) och [ADR 0055](adr/0055-durable-sessions-and-process-ownership.md).
Skillnader mot målbilden finns i [CURRENT_STATUS.md](CURRENT_STATUS.md).

## Lokal värd och klienter

[src/gui-host/server.ts](../src/gui-host/server.ts) är den lokala HTTP/WebSocket-värden.
Vanliga fristående GUI-chattar använder den autentiserade fasaden
`/v1/chat/v3/*`. Första åtkomsten kan öppna den gemensamma Platform-backenden
med `platform.sqlite` vid projektregistret, eller använda konfigurerad sökväg.

[platform-v3-http.ts](../src/gui-host/platform-v3-http.ts) binder resurserna till
HTTP. GUI-fasaden och offentlig V3 använder samma beständiga backend men skilda
autentiserings-/adaptervägar. Offentlig V3 har textadapter; normal GUI-körning
kan använda EngineHost-verktyg. Befintliga V1/V2/ACP-ytor har egna kontrakt;
den nya arkitekturgrunden har inte migrerat dem.

[DurableChatClient](../gui/src/session/durable-chat-client.ts) och
[useDurableChat](../gui/src/session/use-durable-chat.ts) äger GUI-observationen.
Vald session lagras per flik. Dispose/navigering kopplar bort observation utan
att skicka cancellation. Explicit avbrytning använder värdens körningsväg.

ADR 0059: live aktivitet läses via `/v1/chat/v3/runs/:id/activity` med en
ephemeral `liveRevision`. `?afterLive=<revision>` väntar på nästa host-uppdatering
eller högst 25 sekunder, utan fast pollingfördröjning. Detta är event-driven
long polling med kumulativa snapshots. Thought/svar ersätts vid mottagning och
konkateneras inte igen. Vanlig view-polling finns kvar för status och reconnect.
Värden kontrollerar behörighet före väntan och före leverans. Frånkoppling städar
väntaren utan cancellation; live-revisioner rensas när GUI-runnen avslutas.

GUI:t behåller beständiga meddelanden även om en process-snapshot fortfarande
bara innehåller tidigare historik. Live-suffix (exempelvis pending bild) tillåts
när hela den beständiga prefixhistoriken finns i snapshoten. Ny användartext visas
under acceptans med `pendingTextUncommitted` och ersätts av beständig text när
den accepterade körningens user-post syns. Upprepad identisk text är en ny post.
Misslyckad submission behåller text/fel utan automatisk retry. Abort/selection-
epoch hindrar gamla observer-svar från att påverka en annan chat.

A008-0203: DurableChatClient minns HTTP-bekräftade behörighetsbeslut per
`runId`/permission-ID under klientinstansens livstid, även efter chatbyte.
Live-observation och refresh filtrerar bort dessa gamla frågor; sändvägen
spärrar också upprepning. Det gäller både godkännande och avslag. Samtidiga
anrop delar fortsatt samma promise. Misslyckade anrop markeras inte som klara,
och nya frågor/körningar påverkas inte. Minnet är lokalt och inte ett löfte om
exakt-en-gång mellan klienter eller efter sidomladdning; värdens 409-spärr består.

Memory-vyn skickar valt durable `projectId` till `/v1/memory`; värden resolve:ar
projektets runtime via `ProjectRuntimeRegistry` och inspekterar just den
projektägda memory-store:n. Legacy-klienter utan `projectId` kan fortfarande gå
via den äldre ACP-bridgen, men durable projektbyte är inte längre beroende av
hostens globala `workspace`/bridge-cache.

Semantic/Budgets/Instructions använder `/v1/runtime-preferences` mot en host-owned
`RuntimePreferencesStore`. Read/save/reload kräver därför varken vald chat,
worktree eller levande sessionsprocess. Durable session snapshots kan bära samma
preferences för befintlig UI-kompatibilitet, men den globala settingsytan ägs inte
av sessionens livscykel. Modell och generation parameters lagras separat per
durable conversation med revisionskontroll och kan inte ändras under aktiv run.

## Beständig körningsdata

[PlatformStore](../src/platform/platform-store.ts) lagrar conversation,
meddelanden, körningar, kommandokvitton, händelser och lease-/återhämtningsdata
i SQLite. Conversation innehåller workspace-ID, som kopieras till accepterad
körning. Äldre obundna poster markeras `legacy-unbound`.

[Coordinator](../src/platform/coordinator.ts) schemalägger accepterat arbete,
hanterar ägarskap och återhämtning samt håller aktiva GUI-körningar.
Utgångna leases hanteras konservativt: redan dispatchat arbete med okänt
utfall kan bli `needs_reconciliation`, utan implicit återspelning.

SQLite-schema version 6 lagrar även per-session-konfiguration och run-input för
bilagor samt A008-0197:s run-owned continuation checkpoints/source bindings,
utöver senaste sessionsinstans och publik körningsaktivitet.
Version 6 lägger additivt till checkpointbundna recovery-supplement och
effektspärrar. Gamla checkpoints får ingen implicit återupptagningsrätt.
Varje publik förändring får en stigande cursor; svarstext sparas som append/replace,
verktyg uppdateras med ID och väntande godkännanden kan sättas eller tas bort.
En materialiserad snapshot och dess cursor skrivs i samma transaktion. Klienten
kan läsa snapshot och därefter `activity-events?after=<cursor>` i sidor om 100.
Händelser med redan behandlad cursor ignoreras. GUI:s live-observation och
fallback-polling ersätter aktivitetssnapshoten och lägger aldrig samma textdelta
till svaret två gånger. LiveRevision är separat från den beständiga cursorn.
Privat resonemang och interna enginesnapshotar är endast liveinformation.
Run-resultat skiljer beständigt på `effectStatus`, `answerStatus` och
`memoryStatus`, så ett sparat answer inte behöver behandlas som misslyckat bara
för att efterföljande memory-arbete gör det.
Historikläsning skapar varken sessionsprocess eller semantisk runtime.

## Workspace

[ProjectWorkspaceStore](../src/runtime/project-workspace-store.ts) hanterar
SQLite-metadata och Git-worktrees. Den skapar en separat branch, registrerar
sökväg/base och stöder status, keep samt borttagning av en ren worktree.
Dirty discard nekas. Den slår inte automatiskt ihop eller publicerar ändringar.

På den lokala projekt-runtime-vägen öppnar `ProjectConversationStateStore`
och `SqliteKnowledgeContext` varsin anslutning till samma projektfil, men de
använder skilda tabellfamiljer. `LocalMemoryRuntime.close()` stänger båda.
`PlatformStore` äger i stället Platform-sessioner och körningar; den lokala
Platform-konfigurationen avvisar en kanonisk filväg som sammanfaller med den
filbaserade semantiska minnesdatabasen. Samma SQLite-fil innebär alltså inte i
sig dubbla ägare till samma rader. Se
[conversation-state-store.ts](../src/runtime/conversation-state-store.ts),
[sqlite-context.ts](../src/memory/knowledge/sqlite-context.ts),
[local-memory-runtime.ts](../src/runtime/local-memory-runtime.ts) och
[platform/local-config.ts](../src/platform/local-config.ts).

[workspace-routes.ts](../src/gui-host/workspace-routes.ts) äger GUI-värdens
workspace-inställningar och projektbundna operationer. Global rot används för
nya worktrees; rotvalet exponeras i Parameters → Parallel sessions.

GUI-värden håller en `GuiWorkspaceStore` per host. Den skapas vid första behovet
av workspace-inställning eller Platform-backend och öppnar en anslutning till
den konfigurerade SQLite-filen (standardnamn `workspaces.sqlite`); dess
`ProjectWorkspaceStore` öppnar en andra anslutning till samma fil. De använder skilda tabellfamiljer:
`A008_gui_workspace_settings` respektive `A008_project_workspace_sessions`.
`GuiWorkspaceStore.close()` stänger båda anslutningarna, och hostens shutdown
samt uppstarts-felvägar anropar den.

Nya durable GUI/V3-conversations får en worktree före körbar publicering.
Coordinator slår upp körningens sparade workspace och skickar dess sökväg som
CWD. Saknad eller discarded arbetsyta ger run-felet `WORKSPACE_MISSING` och ingen
modell-/verktygsexekvering startas. Projekt-roten är ingen implicit fallback. Den beständiga conversation-identiteten är produktens `sessionId`.
Nya branches heter `a008/session-<sessionId>`; worktree-sökvägen använder hela
identiteten. Utgångsbranch och faktisk startcommit lagras separat. Ändrad rot
gäller nya sessioner; befintliga worktrees flyttas inte.

## Exekvering och processgräns

Coordinator öppnar projektets gemensamma runtime via
[ProjectRuntimeRegistry](../src/engine/project-runtime-registry.ts) och äger
[SessionProcess](../src/platform/session-process.ts) per beständig session.
Den forkade [session-worker](../src/platform/session-worker.ts) är en separat
OS-process med worktree som CWD. Den lever mellan meddelanden. EngineHost och
GuiRunSession skapas för varje GUI-körning inne i sessionsprocessen; deras
interna session-ID är tillfälliga adapteridentiteter. Offentlig V3 använder
textadaptern i samma processmodell. Värdens exklusiva lease och seriella
kommandointag kombineras med en aktiv körning per session och lokal busy-spärr.

Privat [SessionIpc](../src/platform/session-ipc.ts) använder Node:s ärvda
processkanal, utan nätverksport. Kuvertet har version 1, `instanceId`, request-ID,
request/response/cancel och operation. Körningsbundna anrop innehåller `runId`.
Handshake verifierar child-PID; PID används aldrig ensamt för att återansluta
en gammal process. Processbyte ger nytt instanceId och PID. Värden accepterar
aktivitet och minnesanrop endast från aktuell instans och aktuell körning.

Väntande verktygsgodkännande finns i sessionsprocessen och speglas till värden.
Alla anslutna behöriga klienter kan svara med dess ID. Frånkoppling ger inget
beslut. Avbrott/explicit processstopp avslutar det ägda processträdet; workspace
och historik består. Efter avbrott med okänt utfall markeras körningen
`needs_reconciliation`. Ett nytt meddelande får starta en ny instans men gamla
kommandon återspelas inte. Tills användaren granskat effekterna tillåts endast
filinspektion i GUI:s verktygsväg; övriga verktyg nekas. Revisionstyrd
`effect-review` markerar den gamla körningen som avbruten/granskad, inte lyckad.
En redan startad inspektionskörning behåller spärren till sitt slut.

GUI visar anslutning, process och körningsutfall separat. Runtime details har
processstatus/PID, uttryckligt processstopp och kontroll för granskade effekter.
Värdshutdown avbryter och inväntar ägda processer och slutliga lagringsskrivningar.
Värden kan köras utan ett öppet GUI; stängning av själva värden är ett annat steg.

## Run-local execution-state projection — A008-0213

The current worktree contains A008-0213 implementation changes that are not yet integrated. The intended durable GUI tool-run path passes runtime-owned objective/seed through `SessionProcessRun`/`GuiRunSession`/`EngineHost` into `ChatSession`, which rebuilds a bounded projection in the existing system context for each provider request. Workspace identity/mode/path and available branch/base commit are runtime locked values. Completed actions from a verified continuation checkpoint are projected on recovery. The state is transient, not canonical chat history or semantic memory; no model-generated state can change locks, and existing recovery fencing/no-replay behavior remains. Treat these implementation notes as provisional until the task's end-to-end verification and integration are complete.

## Run-local continuation context — A008-0196

`src/core/chat-continuation.ts` defines a versioned, UTF-8-bounded `RunContinuationState` with distinct verified facts, hypotheses and completed actions. Every entry must cite retained source interactions. The opt-in `ChatTools.continuation` policy in `src/core/chat-session.ts` offers only complete rounds older than the configured raw tail to a caller-owned reducer. Output is validated for run ID, shape, byte limit and resolvable source refs before projected provider context is replaced. Recent rounds remain raw; in-flight tool operations are never passed to the reducer. Canonical raw messages stay untouched. Without the explicit policy, existing full wire history is preserved. Continuation data is sent as untrusted user context, not system instruction or semantic memory.

Projection preserves provider chronology: the current user message remains before temporary continuation data and the recent raw assistant/tool tail. A replacement state must retain source coverage already represented by the previous valid state as well as newly compacted interactions, and the reducer receives a detached full prior state including its run binding. Invalid or source-dropping output therefore cannot silently erase already compacted work.

This slice does not implement a semantic reducer, context-budget triggers, automatic context rebuild or process-loss recovery. Durable checkpoint persistence is now implemented separately by A008-0197; A008-0196 remains the source of truth for the continuation-state/source-reference contract.

## Durable run-continuation checkpoints — A008-0197

`PlatformStore` owns continuation persistence in the existing local Platform SQLite database. Schema v5 adds run-owned source bindings, source-event links and versioned checkpoint rows. Checkpoints inherit the authoritative platform run lifecycle through `ON DELETE CASCADE`; no independent retention policy or replay authority is introduced.

`bindContinuationSourceInteraction()` consumes the exact completed A008-0196 `RunToolInteraction`. The runtime interaction ID remains `${runtimeRunId}:n`; PlatformStore derives the runtime run identity and tool-call IDs from that object, resolves each tool call against retained durable `A008_session_activity` evidence, and stores only the binding to the authoritative raw event. Terminal successful and failed tool evidence are both admissible. Rebinding the same source to the same interaction is idempotent; attempting to mutate an existing source reference to different evidence fails closed.

`saveContinuationCheckpoint()` validates the canonical `RunContinuationState` against the durable source set, exact platform run/turn/workspace binding and byte limit before an atomic append. `latestContinuationCheckpoint()` validates rows newest-first and returns the latest valid checkpoint; malformed or mismatched newer rows are skipped without mutation so an older valid checkpoint remains recoverable. Checkpoint payloads are execution state, are not copied into the raw evidence stream, and are not candidates for ordinary semantic-memory retrieval.

A008-0197 does not itself choose when to compact or authorize recovery/replay. A008-0198 owns live context pressure and A008-0199 owns conservative process recovery, as described below.

## Automatic live-turn context pressure — A008-0198

A008-0198 activates A008-0196/0197 only when runtime preferences configure both a finite soft pressure threshold and a larger hard serialized-request ceiling. Defaults remain disabled (0/0). After every completed tool round, `ChatSession` measures the next complete provider wire request through the selected transport's real serializer. Direct OpenAI/NVIDIA/KIE transports expose exact serialized-body measurement. A008-0206 adds exact measurement for the default embedded-ACME native OpenAI Responses route by reusing ACME's Responses serializer and A008's final reasoning-summary wire transform. Embedded NVIDIA/KIE/compatible routes still fail closed when automatic continuation is enabled until an exact serializer owner is wired.

The first exact measurement binds the selected route identity for the live turn. Every later main request, reducer request and rebuilt candidate must report the same route identity. Route drift, unavailable measurement, invalid bounds or a request above the hard ceiling prevents dispatch.

When the soft threshold is reached and older completed interactions are eligible, the selected provider route performs one tool-free bounded reducer call for that completed-operation boundary. Reducer output is strict JSON validated by the canonical A008-0196 state/provenance/byte contract. The validated state and its raw source interactions are persisted through the A008-0197 PlatformStore bridge before any live projection is adopted. A candidate projection is then built from authoritative current-turn inputs, continuation state and the configured recent raw tail, measured against the same hard route ceiling, and adopted only if it fits.

Raw execution evidence and canonical conversation history are never rewritten by compaction. In-flight tool work is never eligible. Repeated completed tool rounds may therefore cause repeated bounded compactions during one logical run while older raw provider/tool rounds leave active model context. Failed reduction, persistence, route validation or candidate measurement leaves the prior live projection usable and prevents unsafe/over-budget dispatch. A008-0198 does not itself resume after process death or authorize replay; A008-0199 supplies the bounded recovery path below.

## Interrupted-turn recovery — A008-0199

ADR 0057 refines ADR 0055 without granting tool replay. Automatic continuation
still requires Task 3's opt-in pressure policy and an exactly measurable selected
route. Direct dispatch, runtime timeout composition and debug tracing forward
the underlying serializer's measurement. A008-0206 makes the embedded-ACME
native OpenAI Responses route exactly measurable as well; embedded routes
without an owned exact serializer still fail closed and no estimated fallback
is introduced.

At each compacted completed boundary, PlatformStore atomically validates the
current lease, binds newly completed source interactions and the recent raw tail,
saves the canonical checkpoint and adds a versioned recovery supplement. It
contains the raw tail, cumulative consumed tool IDs, interaction count, runtime
run ID/route and workspace evidence. Private provider reasoning is omitted from
the persisted recovery tail. Earlier bindings remain authoritative; already
bound historical rounds are not retransmitted at every checkpoint.

Before every subsequent tool execution, and before final completion/post-output
work, the child awaits a host-owned durable effect fence. Earlier checkpoints
cannot resume after that fence. Cancellation, explicit process stop and graceful
host shutdown also invalidate eligibility. A disconnected process cannot save
state using a stale instance/run/lease. The usual uncertain-effect status remains
in place until conservative recovery or explicit effect review resolves it.

The existing coordinator discovers the latest valid checkpoint for an unfinished
GUI run after process loss or lease expiry. It requires a stopped former owner,
no newer accepted work in that session, exact run/workspace/source bindings and
matching Git/file evidence. The ordinary lease transition consumes recovery
eligibility atomically before dispatching the replacement process. A second
crash needs a new checkpoint; the same recovery authorization cannot loop.

Evidence hashes HEAD, branch, index, tracked/nonignored files and explicitly referenced
local artifacts (including ignored files). Local read/list/create/edit tools
expose those artifact paths. Terminal, Git and other opaque tool effects make
the accumulated evidence unverifiable for automatic recovery. Symlinks,
submodules, unsupported file types, scan failure, more than 10,000 paths or more
than 64 MiB of file content also fail closed. Comparison is not a filesystem
transaction and does not prevent subsequent external writes.

Changed/unverifiable evidence leaves `needs_reconciliation` with
`CONTINUATION_UNCERTAIN`; missing workspace uses `WORKSPACE_MISSING`. The error
qualifies checkpoint findings as uncertain current facts; the historical
checkpoint and raw evidence remain unchanged. No stale finding is dispatched
as verified current context. Existing effect review remains the exit path.

A successful replacement rebuilds current authoritative input/memory context,
validated continuation state and raw tail under the same durable run/session/
workspace and runtime turn identity, with a new process instance/PID. Cumulative
tool budget, duplicate IDs, route identity and full serialized request ceilings
remain enforced. Stored tool calls are context only and are never executed by
restoration. Public tool activity merges by ID across process lifetimes;
cursor events and canonical chat history remain durable. Normal memory intake
runs after final completion; recovery data is never a retrieval candidate.

## Minne och kontext

ProjectRuntimeRegistry återanvänder en gemensam projekt-runtime och dess
A008-ägda semantiska minne. Worktrees skapar inte oberoende semantiska ägare.
Sessions-CWD och projektets minnesidentitet är separata.

### Task-scoped context envelopes / context sharding by task

Multi-agent-delegation delar inte bara execution utan även den aktiva
modellkontexten. Operatorn och varje worker har en egen session/turn och gör
därför en separat retrieval mot samma projektägda semantiska minne. Den
modellvända memory-projektionen byggs för den aktuella requesten; den är inte en
kopia av hela projektminnet och inte en union av övriga workers kontext.

Konsekvensen är en task-specifik context-envelope per worker. En worker som
arbetar med exempelvis desktop-paketering kan få relevant host-, auth- och
desktop-knowledge medan en annan worker i samma projekt kan få memory- eller
tool-relaterad state. De delar durable project knowledge men behöver inte bära
varandras råa tool-historik eller arbetskontext. Detta dokument kallar
egenskapen **context sharding by task**.

Det är en emergent kombination av befintlig worker-isolation, request-specifik
retrieval/projection och gemensamt project memory; det finns ingen separat
worker-memory-databas som garanterar specialisering. Kvaliteten beror därför på
retrieval, necessity/budgetering och att användbar worker-lokal information
integreras genom normal knowledge/state/evidence-lifecycle.

Worker-lokal discovery, tentativa slutsatser och tool output blir inte
automatiskt shared truth. När verifierad återanvändbar information committas
eller integreras enligt normala ägarregler kan senare retrieval projicera den
nya current state till Operatorn eller andra workers. Hidden model state eller
worker-transkript används inte som cross-worker authority.

Minnesimplementationen finns under [src/memory](../src/memory/), med lokal
runtime-komposition under [src/runtime](../src/runtime/) och semantisk
orkestrering under [src/orchestration](../src/orchestration/).
[CURRENT_MEMORY_MODEL.md](CURRENT_MEMORY_MODEL.md) är den detaljerade målmodellen;
dess normativa text är inte bevis på fullständig implementation.

[ADR 0056](adr/0056-minimal-memory-context.md) är implementerad för den
modellvända projektionen. `KnowledgeMemoryReader` hämtar kandidater;
[projection-items.ts](../src/memory/knowledge/projection-items.ts) väljer en
aktuell state per semantisk adress eller senaste tillämpliga claim. Lika värden
på olika adresser behåller separata identiteter. En rå yttring som stödjer en
vald claim följer inte med som en andra kopia. Specifika taggträffar begränsar
överspill från breda domänträffar; detta är ingen generell semantisk reranker.

[serialization.ts](../src/memory/serialization.ts) now shares the label allowlist
between worker and extractor (A008-0216). Persistent IDs, semantic addresses and
full state/claim remain internal. Extractor positions resolve to internal identity
before the existing reinforcement/state-update validation. Conditional history
and provenance preserve necessary source/workspace qualifications.
Urvalet följer befintliga intents och underlag: det skapar ingen saknad källa
eller workspace-information. Poster som inte ryms i kontextbudgeten utelämnas
med intern diagnostik, även om det gäller den första posten.

Rika interna poster och kopplingen mellan kunskaps-ID och evidens finns kvar.
Extractor instrueras att återanvända/förstärka oförändrad kunskap; runtime
validerar identiteten. Förändrade värden går genom befintligt state-/historikflöde.
Läsning ensam förstärker ingenting. Ingen databasrensning eller migrering ingår.

Post-output-pipelinen kan även bevara återanvändbar operational knowledge från
assistentens explicita reflektion. I en observerad A008-0196-session svarade
agenten på varför uppgiften blivit svår; extractorn skapade därefter en
workspace-kvalificerad claim om att implementation hade börjat innan aktuella
repo-instruktioner och exakta krav verifierats, med följden testfel. Claimens
domains klassificerades som projektledning/programvaruutveckling. Detta använder
ingen särskild reflection-store: det är vanlig generated knowledge med normal
provenance, scope, lifecycle och retrieval. En enskild sådan observation är inte
automatiskt en global workflow-regel.

Sessionsprocessen öppnar inget projektminne i SQLite. Retrieval, post-output-
uppdatering och ACP:s minnesoperationer går över IPC till värdens projektägare.
Den lokala konversationskopian i child-processen är flyktig och seedas från
värdens sparade historik för varje körning. Chatthistoriken kräver inte minnesmotorn.

Nya sessionsobservationer kvalificeras konservativt med workspace-ID: claimtext
och strukturerade entity-adresser skiljer arbetskopior åt. Relation classification
kan inte supersede en annan arbetskopias claim. Turn-källan behåller observerad
HEAD och markeringen `working tree observation`; detta påstår inte att ocommittade
filer motsvarar exakt HEAD. Projektionen tar med denna provenance även utan en
explicit källfråga, eftersom kvalifikationen behövs för tolkningen. Samma
projektägare kan fortfarande hämta flera arbetskopiors observationer. Globala
källor och äldre claims skrivs inte om eller tilldelas påhittad workspace-historik.
Detta gör inte en modellgenererad observation automatiskt verifierad.

## Native tool context — A008-0200

ADR 0058 defines the native read contract. `read_file({path, offset?, limit?,
max_output_bytes?})` returns exact UTF-8 content for a line section, the SHA-256
of the whole local snapshot, zero-based `offset`, returned `lines`, `total_lines`,
`next_offset` (null at EOF) and `complete` (only true for the entire file).
Defaults are 200 lines and 8192 serialized result-text bytes, capped by the runtime
tool-output budget. Byte-limited reads shorten the page at whole-line boundaries;
a single line that cannot fit fails explicitly. Empty files return zero lines.
Trailing line terminators do not invent an extra empty line. Ranges past EOF return
an empty page at EOF. Optional null sentinels from strict providers use the defaults.

Local snapshot processing reads at most 16 MiB plus one detection byte, independent
of the model output budget. Hashing still reads local file bytes; only the selected
section enters model context. Binary/non-UTF-8 files and larger snapshots are refused.
`edit_file` uses the same snapshot ceiling rather than the output ceiling. It requires
the whole-file hash and exactly one exact match, keeps compact success results with the
new hash and allows chaining edits without redundant reads. Uniform LF/CRLF/CR files
normalize request line endings to the file style; mixed styles stay literal. A008-0205
adds process-local same-path serialization plus candidate write/validation and atomic
same-directory adoption. Fuzzy similarity is diagnostic only and can never authorize a
write. Stale, ambiguous and no-match outcomes are non-destructive and may include a
bounded current section, occurrence anchors or closest-match/diff recovery capsule.
A008-0207 owns final integration and live recovery-amplification verification.

`exec_command` and `git` accept `max_output_bytes`, default 8192, bounded by
`toolOutputBytes`. Their final result text is capped with explicit truncation;
the small status/JSON envelope sits outside the text-byte ceiling. Native tool
descriptions direct the model toward small file sections, reuse of successful
revision hashes, narrow rg searches, scoped Git output and targeted tests. MCP
remains available for extra capabilities. All enabled MCP definitions still enter
the catalog; model compliance and live token savings are not guaranteed.

Approvals, workspace boundaries and continuation artifact paths are unchanged.
Existing callers using only path must now check completeness for larger files.
Local verification and byte measurements are recorded in the A008-0200 handoff.

## Övriga befintliga ytor och begränsningar

Repositoryt innehåller även CLI/ACP, modell-/provideradaptrar, MCP-verktyg,
filbrowser/editor, källmaterial, bilder och klient-/protokollpaket.
[FILESTRUCTURE.md](FILESTRUCTURE.md) visar deras platser. Omläggningen har inte
ändrat dessa implementationer eller verifierat alla deras beteenden på nytt.

Vanliga durable GUI-runs kan bära en bildbilagas locator och media type som
beständigt run-input. Undo och generationsinställningar är fortfarande inte
likvärdigt exponerade mellan alla adaptrar.
Modellens bildgenereringsverktyg hanteras i GUI-körningen innan svaret sparas.
Legacy V1-historik migreras inte automatiskt till durable conversations.

### Identitets- och migrationsinventering (A008-0191)

| Yta/data | Mappning och hantering |
| --- | --- |
| Normal GUI och offentlig V3 | `conversationId = sessionId`; workspace-bindning och runId består. Nya körningar använder session-worker. SDK har process/status/stopp, activity-events och effect-review. |
| Befintlig bunden V3-session | Behåller sitt workspace, äldre branchnamn och historik. Ny process skapas vid nästa meddelande. Okänd startcommit förblir okänd; inga namn eller filer ändras automatiskt. |
| Obunden V3 (`legacy-unbound`) | Historik kan läsas; körning nekas. Ägaren behöver uttryckligen välja migration till separat worktree. Ingen rotfallback eller automatisk import. |
| V1/V2/ACP, engine-panel och standalone CLI | Befintliga kompatibilitetsadapteridentiteter och historiklager består. De blir inte automatiskt durable projektsessioner och kopieras inte till V3. Anslutna klienter använder V3 för den nya sessionslivscykeln. |
| Platform SQLite äldre versioner | Transaktionell uppgradering till schema v4; historik/receipts bevaras, instance/activity-tabeller samt session config/run input migreras additivt. Ingen process återansluts utifrån ett sparat PID. |
| Workspace SQLite | Additiva, nullable sessionId/baseCommit-fält. Endast nya allokeringar får verifierad startrevision och nya branchformatet. |

Process- och aktivitetsscheman finns i `packages/protocol/src/session-lifecycle.ts`.
HTTP/OpenAPI och klientpaket levereras tillsammans. Kompatibilitetsbegränsningarna
ovan är inga nya produktförbud och ingen automatisk datamigration av äldre GUI-
eller CLI-sessioner har utförts.

## Historik

Det tidigare långa systemdokumentet bevaras som
[historisk ögonblicksbild](evidence/A008-0188/previous-SYSTEMDOC.md).
Det innehåller tidsbundna och delvis motstridiga påståenden och ska endast läsas
för specifik historisk spårning, inte som aktuell arkitekturauktoritet.

## Direct OpenAI Luna wire selection — A008-0217

The embedded ACME route maps internal selection `openai_gpt-6-luna` to provider
model `gpt-6-luna`. Transport routing retains the original execution selection,
so OpenAI uses its own endpoint/credential even though Kie shares the wire model
name. Request measurement uses the same alias. Saved model choices are unchanged.

## Durable reducer boundaries — A008-0218

Completed product GUI tool rounds are durably saved through the existing
PlatformStore checkpoint/recovery owner before reduction, including when
continuation pressure thresholds are 0/0. The saved boundary contains the prior
validated state, uncompacted complete raw rounds, consumed call IDs, selected tool
names, source revision and reduction generation/attempt metadata. An initially
empty projection is allowed only with a validated journal supplement. Ordinary
checkpoint writes still require source references. Existing raw terminal tool
activity remains authoritative evidence; summaries are derived execution context.

Before each reducer dispatch the next attempt count is committed. Reduction gets
at most two attempts; initial generation uses half of the configured
continuationReducerOutputTokens hard ceiling, with the full ceiling only after a
confirmed finishReason=length. Input size and continuationStateBytes remain hard
limits; the requested target is 75% of the state byte ceiling. The default embedded
ACME OpenAI profiles use strict Responses JSON schema and no reasoning for this
bounded reducer. A008 still validates version, run identity, shape, byte size and
source coverage. This does not prove the factual accuracy of model summaries.

Pending and ready boundaries commit under the current lease with compare-and-swap
on generation and source revision; same-source writes also verify the effect fence
and workspace evidence. A ready result must match a pending boundary. Stale or
changed-workspace candidates cannot replace the earlier saved journal. Explicit
resume appends a new generation rather than overwriting the old checkpoint.

Exhaustion becomes needs_reconciliation with REDUCTION_PAUSED (not terminal failed).
The GUI exposes Resume saved work, using POST /v3/runs/{runId}/reduction-resume with
expectedRevision. The command restores a bounded attempt allowance; the existing
coordinator verifies workspace/ownership and resumes the same run. It does not
submit a new user message or execute retained tool calls. Unexpected process loss
can resume a saved eligible pending boundary without resetting its attempts.

Unknown effects, changed or unverifiable workspaces, explicit cancellation/stop,
and stale leases retain ADR 0057 conservative behavior. Arbitrary external effects
are not exactly-once; generic terminal/MCP effects can still require reconciliation.
CLI/ACP or standalone child callers without a durable owner get bounded reduction
but no durable recovery promise. Semantic knowledge processing is unchanged.

Reduction input also includes the current user question so retention can be
task-relevant. Its prompt asks for concrete paths/symbols/behavior and observed
outcomes, distinguishes truncated evidence, and preserves earlier useful findings
instead of replacing them with inspection narration. The worker is told that this
is prior work in the same task and that loaded schemas need not be reselected.
These are model instructions; structural/source validation does not establish
summary completeness or guarantee absence of repeated model actions.

## Integrated provider and durable-turn safeguards (A008-0216–0225)

A008-0216 projects a compact tool catalog and selected schemas into CLI/ACP/GUI
requests, uses label-only context projections, and reduces completed work
incrementally while retaining a recent complete raw round. Approval and
conservative recovery authority remain unchanged.

A008-0217 maps the selected internal OpenAI GPT-6 Luna identifier to the provider
wire model `gpt-6-luna` without changing provider selection or KIE.ai routing; the
measurement path follows the actual request bytes.

A008-0218 persists pre-reduction boundaries, adopts reducer output atomically
against source revision and effect/workspace fences, and exposes bounded same-run
resume after a durable pause. Resume does not submit a new user message or replay
completed tools. Unknown effects and unverifiable workspaces still require
reconciliation.

A008-0219 admits the persisted `CONTINUATION_UNCERTAIN` run code in the V3
contract and isolates sidebar project/conversation/run lookups, so one failed
lookup does not suppress the remaining project list. A008-0220 stops lease and
timeout renewal immediately after a reducer pause is durably saved, before child
shutdown can accidentally fence that checkpoint.

A008-0221 bounds oversized model-only image inputs and replaces MCP image/audio
Base64 blocks in model-visible text with metadata. A008-0234 additionally projects
prepared MCP images separately; recovery refuses lost transient visual evidence.
Original attachment files and effect fences are unchanged. A008-0222 validates reducer source
bindings and may construct a bounded observed-evidence ledger only when a durable
continuation journal owns the effects and the evidence fits. Otherwise the run
pauses safely; it does not replay tools.

A008-0223 carries a run-bound workflow (original objective, checklist, verified
evidence, and next action) into provider requests and persists it in the existing
continuation recovery record. Completion updates must cite persisted successful
tool evidence. A008-0224 recognizes only a narrow set of strictly read-only Git
operations and internal workflow observations as safe checkpoint evidence; writes
and unknown options remain opaque, while checkpoint/fingerprint failures receive
bounded diagnostic reasons. A008-0225 emits a terminal receipt for internal
workflow updates before durable source binding and provides guarded host-restart
entrypoints. None of these changes weakens effect or workspace fences.
