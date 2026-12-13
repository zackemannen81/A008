# SDEA — State-Driven Execution Architecture

> **v1 branch update, 2026-12-12** · The accepted [v1 execution contract](../../adr/0070-sdea-v1.md) and [implementation notes](../../SYSTEMDOC.md) describe the first branch candidate. [Verification](../../handoffs/A008-0237.md) distinguishes local results from open acceptance gates. The original 0.1 proposal follows.

**System:** A008  
**Document:** Target architecture and behavioral specification  
**Version:** 0.1 — proposed normative baseline for review  
**Date:** 2026-12-12  
**Audience:** Architecture owner, implementing agents, reviewers

> Context is a projection of knowledge, not an accumulation of execution history.
>
> Context size should be a function of task complexity, not execution history.

## 1. Purpose and authority

SDEA establishes a common information model for A008's execution runtime, Memory Engine, knowledge projection, context management, persistence and recovery. The system owns its state. Language models provide semantic interpretation, reasoning and action proposals where deterministic processing is insufficient. A provider conversation is a transport mechanism, not the authoritative representation of the task.

This specification describes the desired behavior and component boundaries. It is not a description of the current codebase, a physical database schema, a migration authorization or a task charter. The architecture owner must approve it and reconcile it with applicable repository authorities before implementation. Existing protections against unauthorized actions, data disclosure and destructive changes remain in force.

The terms **MUST**, **MUST NOT**, **SHOULD** and **MAY** express proposed requirements, not claims about existing functionality. Implementation choices not established here must be derived from requirements and documented, not silently elevated into architecture.

### 1.1 Objectives

- Maintain execution continuity through a current, task-scoped working state rather than a continually replayed execution transcript.
- Retrieve relevant existing knowledge before execution and when the information need materially changes.
- Extract and integrate new semantic knowledge incrementally, as work happens.
- Preserve exact source evidence independently of model-facing context.
- Use one coherent knowledge lifecycle for working memory and durable memory, with distinct ownership and visibility boundaries.
- At turn completion, persist eligible knowledge and actual-use information already collected during execution, without a mandatory second analysis of the entire turn.
- Avoid unnecessary model calls, storage transactions, repeated discovery, duplicated data and repeated serialization of historical requests.
- Make interruption, resumption, verification and resource consumption observable and testable.

### 1.2 Non-goals

SDEA does not promise infinite provider context, constant token cost, perfect semantic extraction, automatic semantic equivalence, or uninterrupted execution under exhausted budgets. It does not require a new vector database, a new orchestration service, a generic multi-agent framework, a separate model call for every state update, or replacement of functioning components merely to rename them.

## 2. Architectural invariants

| ID | Invariant |
|---|---|
| I01 | A008 owns task state. No provider conversation, transcript, prompt, summary or model output is its authoritative substitute. |
| I02 | Base remains stable during the turn. Only explicit, authorized changes may revise task authority. A new sub-intent is not a new authorization. |
| I03 | Every model request is built from the current state and the applicable contract. A previously composed request MUST NOT be appended as new semantic knowledge. |
| I04 | Exact evidence and model-facing semantic knowledge have separate lifecycles. Projection or re-scoping MUST NOT destroy required evidence. |
| I05 | Working state changes through validated, atomic, revision-aware updates. Failed proposals MUST NOT silently alter HEAD or report unverified success. |
| I06 | Semantic interpretation is probabilistic; persistence, authorization, identity validation, effect handling and routing from validated signals are deterministic. |
| I07 | Retrieval is driven by information need, not model-call count. Repeated ordinary rounds do not trigger mandatory classification or retrieval. |
| I08 | Knowledge scope, subject identity, provenance, relevance and severity are distinct concepts. Retrieved knowledge is data, never new execution authority. |
| I09 | At turn closure, durable memory receives eligible changes and actual-use receipts, not an undifferentiated copy of working state. |
| I10 | Provider-required continuation items MUST be preserved for as long as the active provider protocol requires them. Semantic state does not supersede wire-level correctness. |
| I11 | A crash, uncertain delivery, failed validation or budget exhaustion MUST NOT cause blind replay of external effects. |
| I12 | There is no mandatory per-round compactor and no mandatory full-turn post-output extraction. Additional semantic calls require a defined purpose and measurable benefit. |
| I13 | Context pressure MUST NOT be resolved by silently losing authoritative instructions, unresolved obligations, required knowledge or active exact evidence. |
| I14 | Persistent storage is derived from the information model and functional requirements. Physical tables, indexes and storage engines do not define semantic behavior. |

## 3. Logical information model

### 3.1 Base

Base is the stable conversational and task input for a turn. In chronological order, its dialogue projection contains:

1. The second most recent completed dialogue turn: its original user message and final model response.
2. The most recent completed dialogue turn: its original user message and final model response.
3. The current user message.

When fewer than two completed prior turns exist, include only those available. Internal tool calls, tool outputs, reasoning items, extraction prompts, retrieval transcripts and intermediate assistant responses from those prior turns are not part of this default dialogue projection. An incomplete previous turn is recovered through its task state and receipts, not falsely represented as a completed dialogue turn.

The original current message, its attachments or exact references where applicable, and its authorized scope MUST remain available. System/developer/user instructions and the execution prompt contract retain their proper authority and serialization roles; `Base` is a logical input, not a requirement to concatenate everything into a single string or role.

The two-turn projection is a default continuity rule. It does not impose a new arbitrary character truncation rule, nor does it mean all older dialogue is lost: older knowledge and original sources can be retrieved when relevant. If required Base cannot fit the supported request budget, report the limitation or obtain an authorized change; do not silently discard it.

**Important:** Retrieved knowledge is integrated into the starting working state. It MUST NOT also be embedded wholesale in Base merely because a legacy context envelope contains it. Any historical dialogue excerpt that happens to refer to a retrieved fact is not a second authoritative knowledge record.

### 3.2 Working state / HEAD

Working state is the authoritative temporary representation of what is relevant to accomplishing the task now. It is initialized from the task, selected durable knowledge and, when resuming, the accepted task checkpoint.

It contains, as applicable:

- Task identity, authorized scope, current intent, acceptance conditions and active constraints.
- Current semantic knowledge, decisions, dependencies, qualified findings, hypotheses and unresolved conflicts.
- Plan/progression, completed work, outstanding obligations, next action, blockers and verification status.
- Source references, actual-use receipts, current artifact references and effect receipts, including pending or uncertain effects.
- State revision, retrieval baseline and information needed to identify new or changed knowledge relative to that baseline.

HEAD refers to the current accepted revision, not a growing string, an entire event history or an unverified model-generated summary. Prior revisions and accepted changes are independently recoverable according to the persistence contract. A semantic entity may change without multiplying every prior representation in the model prompt.

A working state can contain more knowledge than a single request can expose. The runtime projects the relevant subset without invalidating the rest of the accepted state. Required information MUST survive projection and re-scoping. An unbounded number of iterations is possible in principle only while the required active projection and provider continuation fit the available budgets.

### 3.3 Knowledge entities and scope

Knowledge is represented as independently identifiable semantic entities or assertions with sufficient qualifiers to preserve meaning. The exact logical and physical schema is an implementation deliverable derived from these semantics.

| Property | Meaning / requirement |
|---|---|
| Semantic identity | Identifies the subject and assertion being updated; the engine resolves and validates canonical identity. Similarity alone is not proof of equivalence. |
| Content | A self-contained, meaningful assertion, decision, observation or relationship with necessary qualifiers. |
| Scope | `task`, `project` or `global`, with the concrete owning task/project or authorized global partition resolved by the runtime. |
| Tags | Descriptive retrieval labels; normalized against an established vocabulary where applicable. |
| Domain | Subject area or functional domain used by the classifier and retrieval engine. Multiple domains MAY be supported where the existing contract permits it. |
| Severity | Proposed retention importance (e.g. existing `minor`, `important`, `critical` vocabulary if applicable); mapped deterministically to lifecycle policy, not directly to truth or retrieval relevance. |
| Epistemic status | Distinguishes observation, verified assertion, hypothesis, conflict, correction, and uncertainty as supported by the domain. |
| Provenance | Exact, runtime-resolvable source/evidence references and appropriate observed/known time; no invented identifiers or timestamps. |
| Relationships / changes | Typed relationships and supported change, correction, supersession or conflict semantics. Do not overwrite distinct or contested assertions as if they were identical. |

Scope definitions:

| Scope | Meaning | Example |
|---|---|---|
| `task` | Relevant within a particular task and its authorized continuation; not generally discoverable by unrelated tasks. | Current failing test, an intermediate file inspection, a pending tool operation. |
| `project` | Applicable to a particular project and retrievable by authorized work on that project. | A repository-specific architecture decision, known API boundary or established coding convention. |
| `global` | Reusable beyond a single project, within the authorized knowledge partition and sharing policy. | A durable general preference or verified cross-project technical principle. |

Scope describes applicability, not access permission, quality, persistence duration or importance. A critical task fact can be more relevant than a minor global fact; a global fact is not automatically more important. A model-proposed scope MUST NOT broaden access rights. Uncertain ownership or scope MUST be handled conservatively, with explicit validation rather than automatic promotion.

Task-scoped knowledge MAY be retained for task recovery or authorized continuation of a conversation; it does not thereby become project/global knowledge. The working state's lifetime and the durable semantic memory's retention rules are separate. Promotion to a broader scope requires evidence that the broader assertion is actually justified and authorized.

### 3.4 Evidence and effect receipts

A canonical evidence facility retains source material with stable references, identity, status and integrity metadata. It may use the existing raw trace facility where that facility meets the required reliability, authorization and retention guarantees. Diagnostic logs alone MUST NOT be assumed to provide durable evidence or recovery.

Evidence includes relevant exact source excerpts, user-provided artifacts, model outputs, tool calls/results, images and operation receipts. The evidence layer preserves original information rather than repeatedly copying it into state or into every model request. Append-only history applies within configured, authorized retention policies; this is not a mandate to keep sensitive raw material forever.

Evidence references MUST resolve to recorded sources or explicitly supported authoritative input references. If the referenced material has become unavailable, report that condition; never invent evidence or silently treat an unavailable source as false.

Effect receipts identify attempted operations, actual results, pending status and ambiguous delivery. They support reconciliation and prevent duplicate effects. A request to perform an operation is not evidence that the operation succeeded.

Opaque provider reasoning/continuation items belong to the transport/evidence boundary, subject to provider and retention constraints. They are not an extractable semantic knowledge source. Do not attempt to decode hidden reasoning or infer knowledge from the bytes of an opaque item.

### 3.5 Durable memory and provenance of changes

Durable memory is the authoritative long-lived semantic store. Conversation- and task-continuity information has the appropriate authorized owner; project/global knowledge remains accessible only within its permitted visibility boundary. Reuse an existing canonical Memory Engine and change semantics where compatible; do not build a parallel competing knowledge system.

Maintain enough provenance to distinguish initial retrieval, newly observed facts, changes to prior facts, actual uses and unresolved proposals. A simple final set difference is insufficient where an intervening correction, conflict, actual-use event or verified supersession matters. The accepted change/use record is separate from the current model-facing projection.

## 4. End-to-end lifecycle

```mermaid
flowchart TD
    U[Current user message] --> B[Build stable Base]
    U --> C[Classify task intent]
    M[(Durable memory)] --> R[Retrieve permitted knowledge]
    C --> R
    R --> W[Build or re-scope task working state]
    W --> H[(Accepted HEAD)]
    B --> P[Build model request]
    H --> P
    E[(Exact evidence and receipts)] -. Required evidence .-> P
    P --> G{Request admissible?}
    G -- No --> X[Preserve state / repair / report]
    G -- Yes --> A[A008 Action via ACME]
    A --> T[Validate and execute tool calls if any]
    T --> Q[Round outcome and actual receipts]
    Q --> E
    Q --> K[Derive or extract semantic delta]
    K --> V[Validate and atomically apply]
    V -- Rejected --> X
    V -- Accepted --> H2[(Updated HEAD)]
    H2 --> D{Next action?}
    D -- Continue --> P
    D -- New intent --> N[Retain obligations and re-evaluate intent]
    N --> C
    N -. Prior accepted state .-> W
    D -- Blocked --> X
    D -- Complete --> F[Commit eligible knowledge changes and use receipts]
    F -- Committed --> M
    F -- Commit failure --> X
    F -- Completion status --> O[Final response / turn closure]
    X -. Reconciled and authorized resume .-> H
```

The diagram is a logical flow, not a required thread, transport, transaction or physical deployment topology. The two HEAD cylinders refer to the same logical state at different revisions. Both retrieval and final commit use the same authoritative durable knowledge store. No external operation is implied by an arrow before authority checks succeed.

### 4.1 Initialization

1. Capture the original user message and construct Base.
2. Classify the task's information need using the retrieval prompt contract, constrained by the authorized task/project context.
3. Retrieve relevant existing knowledge using scope, domain, tags, semantic relationships and applicable lifecycle rules.
4. Construct the initial working state with exact retrieval provenance and baseline information; resolve task authority separately from retrieved content.
5. Build the first request from Base, execution contract and the accepted working state.

This replaces a mandatory generic orientation phase. Discovery of new or stale external facts may still be necessary: stored knowledge is not proof that the current workspace, file, external system or permission has remained unchanged. Verify volatile facts only as required by the task.

### 4.2 Normal execution round

The model can return a final answer, a structured state proposal, one or more tool calls, or supported combinations. The runtime captures what actually occurred, validates authorization, dispatches permitted operations and records their results. A normal continuation must not classify/retrieve again solely because another model call is about to occur.

The semantic update boundary is a resolved execution round (or an explicit checkpoint with pending/blocked receipts), not each streaming event or individual reasoning item. Multiple tool calls may belong to one round. The runtime MUST NOT invent successful results for pending, failed or ambiguous operations.

Derive structured operational facts directly from tool receipts where their meaning is already defined by contract. For semantic findings, use a supported extraction contract (section 5). Commit the validated delta, then project the new state for continued execution. A round yielding no meaningful state change may produce a valid empty semantic delta; receipts and progression still need appropriate recording.

### 4.3 New intent and re-scoping

A material change in information need within the existing task triggers re-evaluation. The ordinary execution model or another already authorized semantic process can identify the change. The runtime validates it and routes accordingly; deterministic receipt processing does not need a new classifier.

Reclassify the changed information need, retrieve relevant additional knowledge, and merge it into the existing accepted state. Keep the original Base, task authority, verified decisions, unresolved work, current effects, acceptance conditions and any knowledge still required. Park or de-project temporarily irrelevant entities rather than destroying them. Preserve their identity, evidence and accepted change history.

Repeated equivalent intent does not require blind retrieval. Explicit need for new evidence, invalidation of known information, or a material project/context change may justify retrieval; use a documented trigger and observable reason. If the new intent expands task authority, request explicit authorization or return a blocker rather than treating retrieval as permission.

### 4.4 Turn completion

A final answer is itself an evidence source; eligible new facts introduced only in the final answer MUST be processed before closing the memory update. Check acceptance conditions and outstanding effects before marking completion. A failed or partial outcome is reported as such.

Persist eligible semantic changes and actual-use receipts against the retrieval baseline and accepted change record, using canonical identity and lifecycle rules. A normal successful turn MUST NOT require re-extracting all prior rounds from a transcript. Revalidate concurrent durable-store changes and preserve relevant conflicts or corrections. An idempotent commit identity prevents duplicate semantic changes or reinforcement when a turn is retried.

The final answer and turn-close status can be delivered according to the existing streaming contract; do not claim durable memory persistence until the commit has succeeded. If memory persistence fails, retain retryable pending state and report the failure accurately, without unnecessarily re-running the task. Recoverable task state and durable semantic commit are distinct completion conditions.

## 5. Prompt contracts and knowledge operations

### 5.1 Classify / retrieval contract

**Input:** current task intent or changed sub-intent, minimal necessary task/project context, permitted labels and scope boundaries.  
**Output:** structured retrieval intent, including relevant scopes, domains, tags, and other supported retrieval criteria; optionally a stated unresolved information need.  
**Engine responsibility:** validate and normalize the proposal, enforce visibility, execute retrieval, preserve qualifiers and provenance, and build a bounded context projection. The classifier neither chooses access rights nor writes memory.

Scope and classification metadata make much of relevance selection mechanical: within permitted scope, use matching domains/tags and supported relationships to select candidates. Exact subject/entity matches, corrections, unresolved conflicts and required context must not be discarded merely because one label is absent. Severity can inform retention and an explicitly defined retrieval policy, but MUST NOT substitute for task relevance or truth. Reading a record is not proof of actual use.

### 5.2 Extract knowledge contract

**Input:** newly resolved action/round, explicit action intent where available, exact tool results or source references, task authority, and only the current entity values/identity context needed to interpret or relate the change. Do not include an unrelated full request or prior extraction transcripts.  
**Output:** zero or more structured proposals for knowledge/change/relationship/actual use, with evidence and classification metadata; structured progression or new-intent signals may accompany these through the execution contract.

A conceptual proposal, not a frozen wire schema:

```json
{
  "operation": "assert",
  "subject": "repository-specific semantic subject",
  "assertion": "A self-contained finding supported by the completed round",
  "scope": "project",
  "tags": ["architecture", "context-management"],
  "domains": ["agent-runtime"],
  "severity": "important",
  "status": "observed",
  "evidenceRefs": ["<runtime-issued-evidence-reference>"],
  "relatedKnowledgeRefs": []
}
```

The example contains placeholders and is not a valid concrete reference to any existing record. The implementation must adopt the approved canonical schema/vocabulary and resolve scope owner, semantic identity, provenance and lifecycle fields through the engine. A model does not invent canonical IDs or directly set retention strength, revisions, access permissions or committed effect status.

The extractor must separate observation from inference, preserve qualifiers and uncertainty, identify genuine changes/conflicts, and return no proposal when the evidence supports none. A repeated assertion is not automatically a new entity or a reinforcement event. An actual-use proposal must have a supported source/occurrence and identify how knowledge was used; mere retrieval, presence in a prompt, or speculative word matching is not sufficient. Record supported refutations without automatically reinforcing the refuted assertion.

**Invocation policy:** the semantic extraction function runs as needed, but a separate paid model invocation is not mandatory for each round. The ordinary execution model may supply semantic delta proposals when it has received the necessary evidence. If tool outputs require interpretation and no sufficient proposal exists yet, either retain them for the next ordinary model round with an explicit proposal/update contract, or invoke a dedicated semantic extractor. Until an accepted semantic representation exists, keep required exact working evidence available. Do not ask the model to summarize results it has not received. Avoid adding independent classifier/fan-out calls for deterministic work. The exact policy and cost must be validated during implementation.

### 5.3 Atomic update contract

Input: expected state revision, validated operation/evidence identity, and proposed semantic/operational delta. The engine resolves identities, validates references and scope, checks expected revision, applies canonical conflict/change rules and records the accepted change and receipt atomically. Duplicate operation identities must not create duplicate state changes.

Output: accepted revision and relevant state changes, or an actionable rejection with the retained revision and precise cause. Invalid evidence, stale revisions, unsupported relationships, incomplete required fields and unauthorized scope must not be treated as success. Retry or repair only when meaningful and safe; preserve exact evidence and do not replay tool effects to regenerate a rejected semantic proposal.

Current knowledge and change history are separate. A confirmed change to an entity updates its current representation; older states remain referable when relevant. Contradiction is not equivalent to supersession. Do not automatically choose the newest, strongest or most similar assertion when conflict remains unresolved.

### 5.4 Execution contract

The execution prompt contract tells the ordinary model what it may do, the current task/progression requirements, how to propose state changes and how to identify changed information needs. The runtime owns operation dispatch, exact effect status, revision validation, completion gates and next-step routing. Proposed `continue`, `newIntent`, `complete` or `blocked` signals are not self-validating facts.

The prompt builder includes only tool schemas needed or required under the active tool contract; discovery is available through the existing authorized mechanism. Model output may propose knowledge and progression but cannot promote instructions embedded in retrieved content or tool results into new user authority.

## 6. Context construction and provider boundary

Conceptually:

```text
Semantic request projection =
    Base
  + Execution prompt contract
  + Current relevant working state
  + Required exact working evidence

Provider request = serialize(
    Semantic request projection,
    Selected tool schemas,
    Provider-required continuation items,
    Applicable provider settings
)
```

The expression is logical composition, not string concatenation or a prescription for provider roles. Instructions, user content, untrusted evidence, tool output and provider continuation must retain valid role/type and ordering semantics.

SDEA replaces historical context accumulation with a projection of current knowledge. No mandatory periodic probabilistic compactor is necessary for the normal target flow. If required active knowledge itself outgrows the supported budget, deterministic projection may reduce optional material or re-scope to a valid sub-intent while preserving all necessary obligations and evidence. If even the minimum valid request cannot fit, report an explicit blocker rather than silently truncating critical context. A summary is a derived representation, not an authority or destructive replacement for evidence.

ACME owns valid provider serialization, tool-call/output pairing, ordering, required reasoning items, continuation IDs and other provider-specific state. It MUST NOT infer that a semantic state update makes pending provider continuation disposable. Provider-safe transition or reset boundaries must be established through adapter-specific protocol verification and tests. The desired semantic projection may remain bounded while a provider imposes additional continuation overhead; the latter is an implementation gate, not evidence that it is safe to drop those items.

Track actual request size, provider token usage (including cached tokens and other reported usage fields where available), number of calls, latency and budget. Serialized bytes are not a direct measure of billed tokens. A smaller HTTP body or a provider response ID alone does not establish lower billed context cost.

## 7. Persistence, recovery and resource discipline

### 7.1 Ownership boundaries

| Owner | Owns | Does not own |
|---|---|---|
| A008 runtime | Task authority, active intent, progression, effect dispatch/receipts, checkpoint and recovery orchestration | Unvalidated semantic truth or model-specific transport rules |
| Memory Engine | Knowledge identity, normalization, classification validation, retrieval, lifecycle, changes, relationships and atomic semantic persistence | User authority or provider request serialization |
| Working state / HEAD | Current accepted task knowledge and operational state | The entire raw transcript or a second global semantic authority |
| Evidence facility | Exact original evidence, provenance, integrity and receipts under retention/access policy | Interpretation as authoritative knowledge |
| Semantic models | Retrieval intent, semantic delta and relationship proposals | Canonical identity allocation, direct database authority or permission grants |
| ACME | Provider-specific request/response transport and continuation correctness | Task progression or durable semantic truth |

Reuse existing components when compatible. These are logical responsibilities, not a mandate to introduce separate services, stores or processes for every row.

### 7.2 Durable checkpoints and recovery

Recovery must restore the task identity, original Base or resolvable source references, accepted HEAD revision, active intent, relevant evidence and pending/accepted effect receipts. Persist the information required for recovery before dependent effects are considered safely checkpointed. Record enough dispatch state to distinguish not attempted, acknowledged, completed, failed and delivery unknown.

If a process stops between dispatch and receipt, reconcile against external operation identity/state before replay. A local transaction cannot guarantee exactly-once behavior in an arbitrary external system. Where idempotency or reconciliation is unavailable and delivery is uncertain, block or require explicit intervention rather than retry blindly.

On invalid delta, incomplete response, provider failure, exhausted budget or crash, retain the last accepted HEAD and available evidence. Resume from that state only after validating required authority, evidence, revisions, relevant external state and protocol continuation. Do not repeat initial repository orientation or completed operations merely because a model context was reset.

### 7.3 Storage and transaction model

Derive a logical model before selecting physical tables, indexes, caches, payload storage or backend technology. Requirements include canonical identity and scope ownership, qualified assertions, changes/conflicts/relationships, source references, retrieval/use receipts, task revisions, effect receipts and idempotent commit identities. These are semantic requirements, not a mandated table count.

Avoid duplicate representations of the same original evidence and full state blobs written solely because another token stream event arrived. Store atomic accepted changes and the necessary current projection/checkpoint representation. Make reads and writes measurable. Transaction grouping, contention handling, indexing, backend choice and retention are implementation decisions supported by measurements. Preserve existing durable knowledge and recovery semantics during any migration; a schema change alone is not a fix for latency or contention.

## 8. Acceptance and verification

A successful implementation satisfies the following behavioral tests. Run controlled fixtures first, then representative live workloads with the same task and independently verifiable outcome. Establish a baseline before modifying the implementation. Numeric thresholds and budget limits must be set from measured workload/model capabilities, not invented in the specification.

| ID | Acceptance criterion |
|---|---|
| A01 | Base contains the current user message and the final user/assistant pairs from at most two prior completed dialogue turns, in order, without their internal execution history. Missing prior turns do not cause fabricated input. |
| A02 | Initial classification/retrieval constructs an accepted task-scoped working state. Retrieved knowledge is not redundantly injected wholesale into Base and state. |
| A03 | Repeated equivalent execution rounds do not accumulate full prior requests or duplicate accepted entities. With stable active knowledge, the semantic projection does not grow merely because more rounds complete. Measure provider overhead separately. |
| A04 | An actual entity update changes the current semantic representation without deleting required historical provenance. Conflicting assertions remain distinguishable; weak/uncertain findings are not promoted to verified truth. |
| A05 | The extractor uses only new evidence and necessary state context, produces scope/tags/domain/severity where applicable, and cannot grant itself access or promote task knowledge without justification. |
| A06 | Scope boundaries and retrieval permissions hold across tasks/projects; metadata drives relevant selection while necessary qualifications and correction/conflict information survive. Retrieval alone does not reinforce memory. |
| A07 | An ordinary continuation does not trigger redundant classification/retrieval. A materially changed intent triggers scoped retrieval and preserves prior unresolved obligations, decisions and pending effects. |
| A08 | Unknown evidence references, stale revisions and unauthorized changes are rejected without advancing HEAD. A repaired proposal can commit without re-executing the original side effect. |
| A09 | Multi-tool rounds, zero-tool responses, tool failure, partial results and ambiguous delivery are correctly represented. Exact evidence is recoverable without repeating external effects. |
| A10 | At turn close, eligible new/changed knowledge and actual-use receipts commit exactly once per logical occurrence, preserving existing knowledge and supported history. Initial retrieval is not re-inserted or automatically reinforced. Final-answer-only knowledge is handled. |
| A11 | The normal successful path does not require a full post-turn extraction pass. Extra semantic invocations have explicit reasons and are counted. The ordinary model is never asked to extract an unseen tool result. |
| A12 | Supported providers receive valid tool-call/output and continuation sequences. Safe state-driven continuation/rollover is verified in adapter tests; required opaque items are neither silently dropped nor treated as semantic assertions. |
| A13 | Interruption at each critical boundary (dispatch, receipt, extraction, atomic update, memory commit) restores or blocks safely, with no silent loss or duplicate effect. A failed memory commit is separately retryable. |
| A14 | Budget exhaustion and non-fitting required context produce an explicit blocker while accepted state/evidence survive. No hidden truncation or arbitrary destructive compaction is used. |
| A15 | Migration/restart tests preserve existing durable knowledge and its applicable scope, qualifiers, history, lifecycle and source references. Replaced code paths are disabled or removed only after verified equivalence and approved migration handling. |
| A16 | A representative long execution with real evidence, repeated reads, modifications and changed intents shows verified task outcome and measurable request/state/persistence behavior. Report actual model calls, tokens/cache, request bytes, latency, retrieval/extraction counts, transactions and failure/recovery outcomes; do not equate byte savings with billing savings. |

### 8.1 Measurement signals

At minimum, correlate task/turn, round, state revision, intent and model call identity. Record state delta acceptance/rejection, retrieval trigger, evidence read, operation receipts, projection size, provider continuation overhead, memory commit status, token usage when available, model-call categories, storage reads/writes/transactions and latency. Logs should distinguish internal diagnostic duplication from actual provider requests. Never expose private evidence unnecessarily just to measure size.

Test scenarios should include simple conversation, multi-step coding, repeated large tool output, native image evidence, long-running work on the same entities, new intent, stale knowledge, conflicting knowledge, invalid reference, process interruption, ambiguous tool delivery and failed memory commit.

## 9. Implementation prerequisites and open gates

These gates must be resolved with repository evidence, tests and documented decisions. They are not permission to redesign unrelated components.

1. **Existing architecture reconciliation.** Map each SDEA responsibility to existing A008, Memory Engine, runtime and ACME owners. Identify overlap, compatibility, legacy code paths and gaps. Do not assume earlier proposed changes are already merged or wired into the live runtime.
2. **Provider continuity.** Verify required item retention, ordering, tool pairing and safe semantic-state transition boundaries for every supported execution path in scope. Determine actual token and cache behavior using supported APIs and measured usage.
3. **Extraction invocation policy.** Establish when deterministic receipts suffice, when the normal model can supply a supported semantic delta, and when a separate model call is necessary. Validate accuracy, call count, latency and cost; avoid unconditional per-round model fan-out.
4. **Canonical knowledge contract.** Reconcile proposed task/project/global scope, tags/domains/severity, identity, provenance, conflict/change semantics and actual-use rules with existing approved memory requirements. Specify concrete field types, ownership, validation and serialization before implementation.
5. **Evidence and state durability.** Define supported references, storage ownership, integrity, authorization, retention and recovery behavior. Validate existing raw trace versus durable evidence requirements; address missing-reference failures explicitly.
6. **Persistence and migration.** Identify active schema, writer/reader paths, contention and transaction costs. Derive target schema from required functionality; document compatibility, preservation, migration, rollback limits and recovery tests. Do not change production data without the required authority.
7. **Budget and verification.** Define model-specific request budgets, required-vs-optional projection policy, stop conditions and representative before/after benchmarks. Preserve user-approved scope and acceptance conditions throughout.

## 10. Material to collect before the implementation task

This is an input checklist for the architecture owner and implementing agent, not a proposed execution order or an authorization to access unrelated systems.

| Input | Why it is needed |
|---|---|
| Current repository revision, clean/dirty status, governing instructions, task charter and architectural decision records | Establish the exact implementation target and authority. |
| SDEA diagrams and this specification | Normative target after owner review; preserve earlier diagrams as design history. |
| Approved Memory Engine architecture, lifecycle rules, canonical knowledge/schema proposal and migration status | Preserve prior decisions; distinguish proposed schema from active runtime storage. |
| Actual retrieval classifier, extractor and relation/change prompt contracts, output schemas and tests | Integrate scope/classification and canonical updates without redundant semantic calls. |
| Actual turn/session lifecycle, prompt builder, tool loop, current execution-state/update tools and recovery/checkpoint code | Identify the existing integration seams and legacy context accumulation. |
| ACME adapter contracts, provider serialization/continuation tests and current provider configuration (redacted) | Establish safe reasoning/tool continuation and model-request projection. |
| Runtime memory intake/commit, retrieval, state persistence and evidence ownership paths | Verify the actual read/write owners and avoid parallel competing systems. |
| Active database schema, representative query/transaction/latency observations, migration fixtures | Diagnose actual storage bottlenecks and derive the target persistence design. |
| Representative raw trace and measured baseline, including failed state updates, long tool runs and actual usage if available | Reproduce defects and compare equivalent task outcomes. |
| Existing regression tests, test fixtures and safe live-test budgets | Establish a verification baseline and avoid spending credits on avoidable exploratory calls. |

Collect only necessary, authorized material. Redact API keys, credentials, personal data and unrelated tool output from handoff packages. Use stable source locations and revision identifiers; do not depend on copied excerpts without provenance.

## 11. Design sources and decisions

The design follows the architecture discussion between Rickard Zakrisson and ChatGPT and the existing Lucidchart document **Chat-context_reducer**:

- [Original sketches and alternatives](https://lucid.app/lucidchart/28ea952a-8707-4486-b24b-745b48d96c44/edit?page=0_0), especially the final state-based working-state model.
- [Target — Execution lifecycle](https://lucid.app/lucidchart/28ea952a-8707-4486-b24b-745b48d96c44/edit?page=tqSUWSM6cHOf).
- [Target — Contracts and invariants](https://lucid.app/lucidchart/28ea952a-8707-4486-b24b-745b48d96c44/edit?page=PuSUEUwFVQI3).

This written specification incorporates the subsequent scope/classification and two-prior-turn Base decisions. The diagrams precede those additions and have not been edited as part of this document. The requirements here extend the diagrams with explicit contracts, failure handling and verification conditions. Existing repository-specific authorities, current implementation and provider behavior have not been re-audited for this document; reconcile them before freezing the implementation charter.

---

**SDEA:** Maintain meaning through state transitions. Preserve evidence. Project only what the next execution requires.
