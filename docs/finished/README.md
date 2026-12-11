# Finished Tasks

Latest documentation archive: [A008-0232](A008-0232_memory-target-and-schema-review.md) — Complete locally; no runtime implementation or remote integration.

Discoverability: naming convention `A008-NNNN_task-slug.md`.

Latest implementation archive: [A008-0231_information-persistence-redesign.md](A008-0231_information-persistence-redesign.md) — Complete; selective local writes preserve semantic/model contracts. Evidence and source-rollback limits are recorded.

Previous implementation archive: [A008-0229_state-driven-execution.md](A008-0229_state-driven-execution.md) — Complete; bounded operational state replaces new-run reducer continuity. Decision child A008-0230 is also Complete. Verification limits are preserved in the archive and evidence.

A008-0220 remains Complete (local integration); that implementation is present in the current main baseline, but its archive status is not a post-merge acceptance result.

A008-0221–0225 are merged but have no immutable finished archives and are not marked Complete; see `docs/CURRENT_STATUS.md`.
Member state: required. Every member declares a `Status:` line.

Archived tasks are immutable historical context. They are never renamed or
moved. Current behavior belongs in `docs/CURRENT_STATUS.md` and
`docs/SYSTEMDOC.md`.

A writing worker writes its completed charter here **before** restoring
`docs/CURRENT_TASK.md` to the template and pushing. That is how CURRENT_TASK
stays conflict-free against `main`.

- [A008-0230](A008-0230_execution-replacement-decision.md) — Complete; accepted state-driven replacement decision.
