# A008-0231 — Memory information and persistence redesign

Task ID: A008-0231
Parent Task: None
Status: Complete
Owner: Codex (operator/implementation), direction owner Rickard
Created: 2026-12-10
Last updated: 2026-12-10
Charter frozen at: 2026-12-10 after field/operation/baseline review

## Task Summary

Owner requests allocation, charter(s), Ready freeze and implementation from
[the supplied proposal](../concepts_sandbox/A008-information-persistence-redesign.md).
Implement the staged redesign of Memory Engine physical persistence while keeping
semantic behavior, prompts, model requests, selection/order and external identities
unchanged. PlatformStore is explicitly outside this task.

## Authority and current stage

PC-LF-01/03/07/10; CURRENT_MEMORY_MODEL; ADR 0055/0061/0065. Reference baseline
881c788. User's implementation request authorizes implementation work beyond the
proposal's recommended read-only first delivery; it does not authorize destructive
production cutover. Establish and review information requirements, field inventory,
operation contracts and measured baseline before physical design/Ready. Freeze a
concrete bounded charter only after this evidence defines the implementation.
Do not treat schema shape or internal dependencies as product requirements.

## Planned sequence

1. Inventory required information, existing fields and their actual producers and consumers.
2. Define operation read/write sets, errors, atomicity, identity, ordering and parity oracles.
3. Measure a synthetic baseline with fixed inputs; choose the smallest sufficient physical design.
4. Review design against owning contracts; adopt a bounded persistence ADR as needed, then freeze Ready.
5. Implement selective access and persistence with unchanged semantic logic and model contracts.
6. Verify parity, isolation, concurrent commits, rollback/reopen, migration and resource costs on isolated test data.
7. Retire only proved-redundant mechanisms, document actual results and cutover/rollback boundary.
8. Archive, hand off, restore current-task template, integrate and append signed journal.

## Constraints

- No production database mutation during inventory/design; test data are synthetic.
- No semantic fixes, prompt/model-policy changes or PlatformStore redesign.
- No new ACME ownership or package publication inferred from this task.
- Supplied root and concepts-sandbox files are identical SHA256
  b0cff0d74e2dc7fb2db168541832ec723c2483c40457dc32561820d13611f958.
  Preserve the root copy as owner input; version only the referenced sandbox copy.
- Model parity uses identical recorded/fixed responses, not independent random live calls.
- No live requests planned during inventory; any later need resolves the existing budget before dispatch.

## Initial Draft verification (historical)

- Governance and proposal read; current main equals origin/main at 881c788.
- Current SQLite adapter hydrates the whole namespace and captures/projects before/after snapshots per outer atomic mutation. Actual field/consumer and cost audit remains in progress.
- No runtime change, physical schema adoption, migration or performance claim yet.

## Initial Draft handoff (historical)

Current task is Draft, at information inventory. No blocker established. Ready
requires concrete reviewed operations, design and verification gates. Production
cutover, if required, is a separately reviewable final approval action.

## Frozen Task Charter

### Goal

Preserve every existing Memory Engine semantic/model-facing contract while removing whole-namespace snapshot reconstruction from ordinary local persistence operations.

### Primary Deliverable

Selective, atomic persistence of actually affected records under the existing SQLite owner, with source-linked information/operation/design evidence and measured parity/cost acceptance.

### In Scope

- Information requirements, 28-table/119-column audit, operation contracts and reviewed logical/physical choice.
- Existing domain mutators and their selective persistence views; stage/coalesce changed rows until the outer atomic commit.
- Identity/order/index/audit/counter preservation; existing full validation at open/external-revision refresh and explicit bulk snapshot operations.
- Exact semantic outputs, errors, model-facing inputs and retrieval order; fixed-response baseline replay.
- SQLite rollback, concurrent revisions, namespace isolation, reopen, old-schema migration and source-version rollback compatibility.
- Measured synthetic scales 100/1000/10000/100000; retirement of replaced mandatory whole-namespace local-write path; owning docs and closure.

### Out of Scope

- Semantic fixes, prompts/model policy changes, new capabilities or new ranking/selection rules.
- PlatformStore, ACME changes, production database cleanup/cutover, package publication and deployment.
- Speculative ID compression or table/column removal without a demonstrated necessary consumer-preserving design. Schema 5 remains the reversible compatibility envelope.

### Definition of Done

1. Information/field/operation/design evidence is traceable to current code and normative capabilities.
2. Ordinary local mutations use affected records/audit tails, not whole-namespace capture/project/compare. Explicit bulk and global integrity operations retain their required full scope.
3. All domain mutation families preserve observable outputs, errors, order, generated identity and post-restart state; prompts and fixed-response model requests remain identical.
4. Compound operations commit once with unchanged foreign-key, rollback, idempotency and external-revision guarantees.
5. The same four-scale workload demonstrates work dependent on targeted records for a local reinforcement; timings and limits are honestly reported.
6. Schema 5 and baseline source reopening remain compatible; replaced local-write snapshot path is retired and full helpers retained only for actual bulk/integrity contracts.
7. Owning docs, immutable archive, handoff, template restoration, integration and signed journal are complete.

### Necessity Gate

Contract revision: 881c788; PROJECT_BRIEF PC-LF-01/03/07/10; CURRENT_MEMORY_MODEL and ADR 0055/0061/0065.

| Change | Clause / constraint | Observable need and omission | Smallest sufficient approach | Verification |
| --- | --- | --- | --- | --- |
| Selective local persistence | PC-LF-03/07; same semantic engine | One reinforcement serializes 245916339 bytes at 100k claims; retaining full captures keeps avoidable global work | Existing owner/methods, affected-record deltas, no schema rewrite | Fixed operation outputs and four-scale instrumentation |
| Atomic delta staging | PC-LF-07; exact errors/order/identity | Flushing nested methods early can reject valid compound references or expose partial state | Coalesce first-before/final-after under existing outer lock | SQL failure, nested transactions, receipts and cross-connection tests |
| Integrity and migration parity | PC-LF-01/07/10; proposal strict preservation | Target-only external refresh would miss demonstrated unrelated corruption and change errors | Retain full open/external-revision integrity and explicit bulk contracts | Corruption reproduction, reopen, legacy migration and baseline reader |
| Model/semantic preservation | PC-LF-03/04; ADR 0061/0065 | Storage rewrite could alter order, selection or model envelope | Keep semantic algorithms/prompts intact; compare fixed responses | Existing semantic suites and exact request/projection comparisons |

### Minimum Verification Gates

- [x] Root build/typecheck and protocol/client compatibility.
- [x] Every mutation family and fixed-response model/projection parity.
- [x] Actual SQLite compound commit, rollback, exactly-once receipts, external revision and namespace isolation.
- [x] Four-scale measured baseline/candidate resource comparison with unchanged input.
- [x] Reopen/legacy migration/source-version rollback compatibility.
- [x] Broad relevant regressions compared to known baseline, no newly unresolved regression.
- [x] Final necessity review, doc/link checks, immutable archive, template equality and signed integration journal.

### Verification Budget

Zero live calls / zero cost: no provider behavior changes; deterministic fixed responses are the proposal-required parity oracle. Synthetic temporary SQLite files only. Live authority is not needed or consumed.

### References

- docs/evidence/A008-0231/requirements-and-contracts.md
- docs/evidence/A008-0231/field-inventory.md
- docs/evidence/A008-0231/design.md
- docs/evidence/A008-0231/baseline.json
- docs/evidence/A008-0231/corruption-parity.json

## Ready review

The explicit global validation boundary preserves current corruption-error behavior while ordinary local writes become selective. No contradiction requiring new direction was established. No semantic requirement or permission owner changes. User implementation authority covers this reviewed design; destructive production cutover remains excluded. Earlier Draft notes are historical.


## Implementation progress — 2026-12-10

Selective mutation views and coalesced SQL write sets are implemented under ADR
0066. No semantic algorithm, prompt, physical schema, PlatformStore or ACME change.
Audit cursors refresh with the existing full integrity boundary; ordinary warm
writes do not scan audit tables. Explicit bulk persistence normalizes physical
state-audit positions before switching back to an older writer. This is an
explicit compatibility checkpoint, not a production cutover.

Initial new parity checks pass; final combined SQLite/parity suite passes 14/14,
including every mutation family, fixed-response model requests, caught nested
errors, outer rollback, corruption, FTS/namespaces and migration. Root and
protocol/client builds pass. Four-scale candidate measurement and actual baseline
source rollback pass. Broad regressions, final review and closure are in progress.


## Final acceptance and closure — 2026-12-10

Implementation: 5534e5c. ADR 0066 records the accepted bounded design. All frozen
implementation and verification gates are discharged; operator integration and
signed journal are recorded in the handoff/journal after this immutable archive.

- Root build and protocol/client builds pass; both packed packages install offline
  outside A008 and their independent TypeScript consumers compile/run.
- Final SQLite/parity: 14/14 pass. All 42 mutation/error operations, fixed model
  responses/requests, ordering, staged hydration, later SQL parents, nested errors,
  receipt rollback, external revisions, namespaces/FTS, corruption and migration
  are covered across the new and existing SQLite tests.
- Actual old-source reader and writer rollback/checkpoint/reopen pass in both
  directions. Current `persist()` is required before switching to an older writer
  because it canonicalizes grouped physical audit positions. No production file
  was opened, migrated or switched by this task.
- Four-scale candidate: 16 serializations and 1663–1667 bytes for one occurrence,
  versus 1410–1400010 serializations and 245127–245916339 bytes in the baseline.
  At 100k claims the single measured operation was 4.2 ms versus 3719.3 ms. Disk,
  index and WAL sizes are unchanged; these are synthetic samples, not percentiles.
- Full core: 896/917 pass; 20 known baseline failures and one host-start timeout
  that passes isolated without changes. No newly unresolved regression. Existing
  lint findings remain; new code introduces none. GUI code was unchanged and its
  suite was not rerun. No all-green broad-suite claim is made.
- Zero live model calls/cost. PlatformStore, ACME and semantic/prompt ownership
  are unchanged. The owner's separate root proposal remains untouched/untracked.

Final necessity review against PC-LF-01/03/07/10 permits the actual diff: targeted
views, coalesced outer transaction writes, retained integrity, exact semantic
parity, ordering/rollback checkpoint and verification/documentation only. No
schema/ID compression, speculative cleanup, new service or production cutover
was needed. No child or ACME task was required. The former mandatory full local
snapshot path is retired; explicit bulk/global contracts retain their helpers.

Evidence: docs/evidence/A008-0231/README.md and verification.json.
Handoff: docs/handoffs/A008-0231.md. Restore CURRENT_TASK from its template before
push. No required implementation work remains; source rollback and known baseline
limits are explicit in SYSTEMDOC and the evidence record.
