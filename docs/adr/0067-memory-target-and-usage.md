# ADR 0067 — Agreed memory target and whole-run usage

Status: Accepted target clarification; implementation not implied
Date: 2026-12-11
Decision owner: Rickard, explicit approvals in the memory design dialogue
Task: A008-0232 (documentation and proposal only)

## Decision

[MEMORY_TARGET](../MEMORY_TARGET.md) records the current approved functional
clarifications under PC-LF-03/07/10. It is an owned normative chapter of
CURRENT_MEMORY_MODEL, not a sandbox proposal. The owner explicitly requested
recording these decisions before reviewing a physical design.

Specific precedence over older wording:
- History records prior memory content, including errors; known corrections must
  qualify its projection. It is not necessarily a sequence of previously true facts.
- A contested topic has no silently selected uncontested winner; known conflict
  cannot disappear when a participant becomes dormant. Single resolved HEAD and
  cardinality constraints remain applicable to resolved state.
- Relevant associative recall as well as direct demand may admit dormant knowledge.
  Neither admission nor exposure boosts strength. Activation follows threshold
  crossing after validated reinforcement, not recall alone.
- Whole-run use includes intermediate decisions/actions, not just final-answer
  mentions. Structured reports in normal model execution use projection-local
  positions; no database IDs and no additional usage-identification model call.
  No dependency on private reasoning content is introduced.
- Source ownership is separate from semantic memory; decay does not authorize
  automatic deletion. New source information does not automatically overwrite
  historical world-time or resolve contradictory evidence.

ADR 0061's minimal knowledge content and worker/extractor semantic consistency,
0063's existing positional extraction, 0065's runtime ownership and 0066's current
schema-5 implementation remain relevant. Position control metadata is not semantic
content. The new whole-run reporting path is a target, not a claim that the current
extractor implements it. This decision does not freeze a wire protocol or abolish
existing extraction calls for new knowledge.

## Boundaries

Existing per-project access remains until a separately reviewed shared-memory
access/identity design exists. PC-LF-03's project owner currently describes deployed
composition; cross-project reuse is a direction, not permission to bypass it.
The schema proposal is unapproved. Schema 5 remains operational; no migration,
package release, production deletion, new database owner or runtime implementation
is authorized by this documentation delivery.

## Consequences

Acceptance must exercise corrected history, unresolved conflict, unknown times,
identity separation, dormant direct/associative use, retry deduplication and stale
projection positions. Source-linked existing support/gaps and the proposed physical
choices are recorded separately in the review package. Later implementation needs
an approved schema/charter and migration/compatibility decisions.
