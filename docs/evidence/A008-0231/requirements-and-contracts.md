# A008-0231 — Information requirements and operation contracts

Status: Draft review evidence; not an adopted physical design
Baseline: 881c788, local source; proposal SHA256 recorded in the task.

## Required information

PC-LF-01/03/07 and CURRENT_MEMORY_MODEL §§2–13, 14–30, 31–49 and 62 require:

| Capability | Necessary information | Authority / consumers |
| --- | --- | --- |
| Stable identity and isolation | Project namespace, entity identity/aliases, workspace-qualified addresses and external evidence IDs | PROJECT_BRIEF PC-LF-03/07; registry.ts, workspace-observation.ts, project-runtime-registry.ts |
| Claims without invented state | Structured proposition, label, certainty, attribution, source reference, world-time, status/acceptance | Memory model §§3/4/10/47/50; evidence.ts, live-commit.ts, projection-items.ts |
| Current state and history | Slot definition/cardinality, binding interval, owning claim, causal transition and explicit correction/retraction/contested evidence | §§5–9/48–49/62; state.ts, reconcile.ts, update.ts, retrieve.ts |
| Provenance | Artifacts, utterances and source kinds, timestamps, directed provenance links and readable qualifications | §§10–13/36–37/51–53; ingest.ts, interpret.ts, evidence.ts, payload.ts |
| Retrieval classification | Normalized tags/domains per record and vocabulary; separate claim-to-entity membership | §§25–29/32–40; labels.ts, entity-references.ts, define.ts, retrieve.ts |
| Lifecycle | Evidence identity/kind, severity/policy, strength/time baseline, pin/threshold, receipt identity and transitions | §§14–24/62; lifecycle.ts, live-reader.ts, live-commit.ts |
| Associations | Directed typed/scoped edges, strength and signed attraction, occurrence/provenance receipts and audit | §30/38/62; association-lifecycle.ts, association-commit.ts, expand.ts |
| Context and extraction parity | Existing selected items/order, labels and conditional history/provenance; internal identity mapping | ADR 0061/0063; live-reader.ts, projection-items.ts, project.ts, semantic-json-model.ts |
| Durable atomicity | Commit ordering, generated transition identity, rollback, reopen, namespace isolation and existing errors | PC-LF-07; sqlite-context.ts, sqlite-store.ts, knowledge-transaction.ts |

No model request field, semantic policy or ranking rule is authorized to change.
Physical copies are not requirements merely because an existing writer emits them.
Conversely, an externally observable order or error is part of the requested parity
even if its implementation origin is incidental.

## Existing operation boundaries

The public KnowledgeReadContext exposes the existing domain owners. Ordinary
mutators are wrapped by sqlite-context.ts; nested calls run under one outer
BEGIN IMMEDIATE. External connection changes are noticed through data_version;
same-connection changes through total_changes. Explicit persist rejects a stale
cache instead of overwriting another owner's commit. Preserve these behaviors.

| Operation | Minimum relevant reads | Writes and invariants | Required parity checks |
| --- | --- | --- | --- |
| Entity get/register/ensure | Requested ID; exact label, slug-ID and alias candidates in existing precedence/order | One identity/alias record and its derived lookup/FTS entries; duplicate error preserved | Duplicate, exact-vs-slug precedence, ambiguous labels, order, reopen |
| Slot get/register/widen | One semantic address and its definition | Definition only; single→set permitted, narrowing forbidden | Error type/text, existing bindings preserved |
| Evidence add/claim/accept | Existing IDs; referenced source artifact/utterance; target claim | Artifact/utterance/claim/provenance and affected FTS rows; original attribution and world-time | Duplicate/reference errors, immutable source chains, acceptance parity |
| Current/history/conflict/update | Requested slot and relevant bindings/claims, contested marker, generated sequence | Affected bindings/claims/correction and transition; same cardinality/world-time/error rules | Current/set/history/future/contested/correction/retraction and exact snapshot ordering |
| Classification attach/match/vocabulary | Target label record for attach; requested normalized terms for matching; all terms for vocabulary | Merge normalized arrays with existing insertion order; derived memberships | Matching union and order, duplicate normalization, empty record kind |
| Structural entity membership | Target claim/entity membership | Unique claim↔entity pairs; existing locale sort | Exact output order, foreign keys, no L3 semantic edge inference |
| Reinforce/weaken/reactivate/targeted decay | Requested lifecycle records; current occurrence receipt; transition counter | Changed lifecycle, receipt and audit atomically; duplicate occurrence has no effect | Same strength/time/state, creation occurrence, bad support span, rollback/retry |
| Global decay | Explicitly requested all lifecycle records | Existing eligible changes only | Global operation is allowed to visit its full requested set |
| Association establish/attraction | Target edge and occurrence, required audit/provenance for that edge | Edge, receipt/audit or attraction adjustment; same sign/decay/idempotence | Duplicate occurrence, independent edges, corruption rejection, neighbor order |
| Retrieval/extraction | Existing selection inputs; same scope/current/history/provenance and vocabulary | Retrieval does not reinforce; post-output commit remains unchanged | Identical fixed model responses yield identical requests, selected IDs/order and results |
| Snapshot/export/hydrate/replace | Explicitly requested whole snapshot | Bulk replacement remains explicit, atomic and namespace-bound | Full export, legacy migration, retention, integrity and rollback |
| Open / external-revision refresh | Existing adapter validates whole lifecycle/association namespace | No write on invalid state; current implementation reloads cache | Corruption timing, stale persist, cross-connection commit ordering |

## Measured baseline

The reproducible synthetic harness is scripts/measure-knowledge-persistence.mjs.
It uses the actual compiled adapter and SQLite WAL, fixed clock and one distinct
reinforcement occurrence. Inputs are 100, 1,000, 10,000 and 100,000 claims with
lifecycle records/transitions. Reports contain no user data or model payloads.
The first attempted seed used an unsupported proposition kind; it was rejected
before measurement. The recorded baseline uses the existing predicate variant.

| Claims | JSON serializations | Serialized bytes | Operation ms | SQL statements |
| ---: | ---: | ---: | ---: | ---: |
| 100 | 1,410 | 245,127 | 15.0 | 13 |
| 1,000 | 14,010 | 2,448,327 | 68.2 | 13 |
| 10,000 | 140,010 | 24,516,333 | 504.2 | 13 |
| 100,000 | 1,400,010 | 245,916,339 | 3,719.3 | 13 |

[Machine report](baseline.json) also records DB/index/WAL bytes and event-loop
delay. These are one instrumented sample per scale, not statistical percentiles.
Serialization accounting adds measurement overhead. No post-change improvement is
claimed. SQL statement count alone hides the dominant whole-namespace work.

## Compatibility constraints requiring explicit design treatment

1. **Unrelated corruption is currently observable.** In a real temporary database,
   another connection corrupts only an unrelated lifecycle strength. Reinforcing a
   healthy target then throws invalid_input and writes zero receipts because the
   external revision triggers full hydrate/validation. See [reproduction](corruption-parity.json).
   A target-only refresh cannot silently claim exact error parity. A design must
   preserve full validation at this boundary, or obtain approval for the precise
   change in error-detection timing. This is separate from semantic truth rules.
2. **Ordering is behavior.** Maps preserve insertion order between own writes;
   reload establishes database ordering. Classification arrays and matching union
   order are observable. State transition snapshots group by first-seen slot,
   while lifecycle audit is chronological. Do not normalize these orders casually.
3. **Two binding intervals exist physically.** sqlite-store.ts restoreBinding
   takes valid_from/valid_to columns over payload_json.interval. Removing either
   representation requires tests for disagreement and exact restore behavior.
4. **Classification JSON is not trivially redundant.** It preserves empty label
   records, record kind and array insertion order. Current relation rows alone
   lack all three. Deriving it requires representing those existing facts elsewhere.
5. **Explicit export is not an ordinary local mutation.** Full snapshots remain
   legitimate for requested export, hydration, migration and integrity validation;
   their existence does not justify using them for every warm local update.

## Phase gate

Information needs and operation contracts above are ready for design review.
The field inventory distinguishes canonical payload, identity, indexes, restore
overrides and unresolved physical redundancy. No schema or runtime code has yet
changed. Design must decide the full-validation boundary and ordering strategy
before Ready; do not claim a final selective implementation or migration exists.
