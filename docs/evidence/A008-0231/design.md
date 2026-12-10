# A008-0231 — Reviewed selective persistence design

Status: Reviewed for implementation under the owner's task authority
Reference: requirements-and-contracts.md, field-inventory.md, baseline.json.

## Logical and physical choice

Keep the existing public domain contracts and SQLite schema 5 as the physical
compatibility envelope. The measured dominant defect is reconstruction and
serialization of the whole namespace for a local update, not SQL write volume.
First remove that mandatory work. Do not mix in a speculative compressed identity
format or drop columns merely because they look redundant. The audit identifies
unused search projections and copied scalar fields explicitly; their current
retention is for compatibility/rollback of this transparent transition, not a
claim that every copy is intrinsically necessary. No new redundant store is added.

Existing IDs, namespaces, bindings, claims, source chains and classifications
remain byte-compatible domain data. Full snapshots remain explicit operations.
The representation can still be inspected/opened by the prior version: no schema
migration, identity mapping or production cutover is required for this change.

## Operation implementation

At an outer atomic boundary acquire the same SQLite write lock and check the same
revision. Retain the current full refresh/validation when an external change is
detected. This global integrity operation deliberately has a global read set;
calling it target-only would change the demonstrated corruption rejection.

While the cache is current, collect before/after images of only the records touched
by actual existing domain methods. Use exact target IDs/slot references/occurrence
keys and new audit tails. Reuse domain methods for semantic decisions, cloning and
validation. Additional selective accessors are persistence views, not new semantic
operations. Do not use list()/snapshot() on unrelated collections to discover a
local delta.

Stage row deltas until the outer operation completes. Coalesce each row's first
before and final after image; preserve existing child-delete/parent-insert order
and transactional rollback. Do not flush every nested method independently: later
methods in the same atomic operation may establish referenced parents. Commit the
same generated counters and changed rows under one transaction. Explicit hydrate,
replace and persist use the existing full path because they request bulk state.

State and lifecycle audit tails retain generated identities. Physical sequence
allocation must preserve observable full-snapshot order, including state grouping
by first-seen slot. Any required internal ordering adjustment must be proven
against the baseline; no ordering normalization is presumed harmless.

On failure, rollback and reload from the authoritative SQLite state exactly as
today. On success, preserve revisionAfterCommit's handling of external commits
immediately after releasing the write lock. Existing non-persisted direct hydrate
behavior and explicit persist's stale-cache rejection require regression coverage.

## Phase review and verification

Operator review finds no conflict with PC-LF-01/03/07/10 or ADR 0055/0061/0065.
The owner requested implementation; the proposal's recommendation to authorize
only a read-only first delivery does not limit that explicit request. The staged
information/design review is now recorded; it does not authorize user-database
cleanup or semantic fixes.

Compare identical domain operations, fixed model responses, outputs, errors,
snapshots, selected items/order and model-facing requests. Exercise all mutation
families, compound transactions, cross-connection revisions, injected SQL errors,
reopen, namespaces, temporal/correction/retraction/contested states, receipts,
associations and legacy migration. Repeat the same four-scale baseline harness;
report serialized work and latency, with no production-frequency or live-model
quality claim. Preserve broad-suite baseline failures separately.

Retire mandatory whole-namespace before/after captures for ordinary local writes
only once parity passes. Keep bulk helpers for their explicit callers and rollback
compatibility. Source-version rollback remains compatible with schema 5; test
candidate writes reopened/read by the baseline adapter before closing the task.


## Implemented ordering and source-rollback detail

Local audit cursors are acquired only at full load/reload, then advanced with the
cache revision. No ordinary local MAX(seq) table scan remains. State transitions
append physically and full load groups by each slot's first physical position,
then within-slot position. Explicit full update compares actual physical positions
and restores the snapshot's canonical grouped sequence. Before changing to an
older writer, current `persist()` is the required bulk checkpoint, followed by
close/switch; stale persistence still refuses. Direct old context reads work.
The actual old-source compatibility script tests alternating slot histories,
old writes after the checkpoint, and reopening in both directions. No schema
migration or production operation was needed. This refines the physical rollback
procedure without changing the frozen deliverable or semantic contracts.
