# ADR 0065 — State-driven execution replaces reducer continuity

Status: Accepted
Date: 2026-12-10
Decision owner: Rickard (explicit approval of A008-0229 replacement decision)
Task: A008-0230, prerequisite of A008-0229

## Decision

For newly activated state-driven runs, A008 maintains operational state through
validated revision-bound transitions over retained observations. Provider
context is a bounded selective projection of this state. Semantic synthesis may
interpret unstructured observations, but is not mandatory bookkeeping for known
operation outcomes and does not own execution continuity. This supersedes only
the mandatory incremental model-reducer lifecycle in ADR 0063/0064 for these
versioned runs. Existing reducer checkpoints retain their legacy validation and
resume behavior. A008 retains task meaning, scheduling, tools, permissions,
persistence ownership and semantic memory; ACME supplies model execution and
proven domain-neutral mechanisms. ADR 0057's lease, workspace, evidence and
no-replay protections, ADR 0061's memory projection and ADR 0062's native
Responses requirement remain in force.

## Consequences

The original task intent and authority are distinct from a revisable execution
plan. An observed tool result is not proof of arbitrary task completion. A008
owns completion predicates, dependency progression, freshness and reconciliation.
Known authorized dependencies may progress without artificial model calls.
Unknown external effects remain unknown; callback duplication cannot authorize
replay or duplicate progression. Model-authored interpretations remain candidates.

Retained raw evidence and operational HEAD have different purposes and one
explicit owner each. Context selects relevant current state and addressable
evidence; it need not enumerate all historical sources in every request. Losing
a projected excerpt must not lose the underlying evidence. A projection is never
a new source of permission, instruction authority or semantic truth.

New and legacy execution formats must be explicitly distinguished. Existing
pending/ready reducer checkpoints remain recoverable under their original
validation and bounded resume rules. No automatic rewriting of user data is
authorized by this decision. Native Responses tool/result bindings remain valid.

ACME's state preparation can be composed only after executable fit verification;
its availability does not adopt the full domain ExecutionEngine, domain memory,
outbox or a second durable owner. A008 owns its domain rules and commit boundary.

## Verification and implementation boundary

The adopted decision matches the owner's approved replacement text. PC-LF-03,
04, 07 and 10 retain their ownership meanings. A008-0229 must separately prove
bounded context, meaningful completion, deterministic progression, atomicity,
freshness, protocol compatibility and process-loss recovery. This decision is
not a claim that the replacement runtime exists or improves model performance.
