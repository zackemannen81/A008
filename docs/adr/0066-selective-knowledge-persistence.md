# ADR 0066 — Selective knowledge persistence with unchanged semantic owners

Status: Accepted
Date: 2026-12-10
Authority: owner's A008-0231 implementation request; PC-LF-01/03/07/10
Task: A008-0231

## Decision

Memory Engine domain stores retain their existing semantic rules, identities,
ordering, lifecycle policies and model-facing representations. For ordinary local
mutations, the SQLite adapter selects affected records and new audit tails,
coalesces their first-before/final-after rows and commits the resulting write set
at the existing outer transaction boundary. It no longer reconstructs the whole
namespace to discover a local change. PlatformStore and ACME are outside this
decision; neither acquires ownership of A008 semantic memory.

SQLite schema 5 remains the reversible physical compatibility envelope. The
information/field audit does not establish a need for a new ID format or column
removal. Existing search projections and copied scalar fields remain compatible;
their retention does not assert that every historical projection is necessary.

Full validation and hydration remain at open, reload and external-revision
refresh. Explicit bulk hydrate/persist/replace operations retain full snapshots,
as does the historical explicitly staged registry-hydration path. These are
global operations, not the ordinary local persistence mechanism. Invalid caller
input remains the domain owner's validation responsibility.

Audit cursors are acquired during full refresh, then advanced transactionally
with the cache revision. Physical state-transition sequence numbers append;
full reads preserve the established grouping by first-seen slot and within-slot
order. Generated transition identities remain domain-owned. Imported IDs and
sequence positions are not assumed to be interchangeable.

## Consequences and verification

No production migration, data deletion, service adoption or release is required.
Baseline source must reopen candidate databases and candidate source must reopen
baseline writes. Rollback retains SQLite as authority; stale explicit persistence
continues to fail. Compound methods stage until outer commit, preserving foreign
keys, receipt idempotency, FTS binding multiplicity and child/parent write order.

Acceptance requires baseline-adapter operation/error/order parity, identical
fixed-response model requests, rollback/concurrency/isolation/migration checks
and four-scale measurements. The task evidence records what actually passed;
this decision alone is not evidence of implementation or verification.
