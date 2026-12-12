# A008-0235 — SDEA execution and working memory
Status: Complete
Owner: Codex (operator)
Date: 2026-12-12
Frozen at Ready after local main claim 2f33d3c, before implementation.

## Goal and primary deliverable
Replace history-driven product execution with SDEA on a separate local branch.
Supply a dedicated local SQLite working store and a self-contained model view.
Owner request of 2026-12-12 and SDEA v0.1 sections 2–8 guide this branch.
The inherited 0233 checkpoint is preserved separately without changing its status.

## Scope and definition of done
- Stable last two completed turns and original task, revisioned task state, evidence,
  effects, selective native continuation, explicit changed-need retrieval and final
  eligible knowledge/use intake in normal A008 runtime.
- Keep existing classifier, retrieval, relationship, RAG and lifecycle owners.
  No internal memory identities instead of readable knowledge.
- Prove with local fixtures including isolation, rejection, restart and multi-round wire.
  Document gates, limitations and handoff. No new compatibility requirement.

Out of scope: shared access expansion, production migration, provider changes,
release, push or merge. Live comparison and billing claims require separate evidence.

## Necessity gate (PROJECT_BRIEF at a5070e9)
- PC-LF-03/07, ADR 0065/0068 and branch direction: replay grows with tool history.
  Store exact evidence and accepted revisions locally. Verify selective continuity,
  atomic rejection, stale checkpoint and unresolved dispatch refusal.
- PC-LF-03/04, ADR 0061/0067, M01/02/04/10/11: references alone lose meaning
  and unmapped usage misattributes reinforcement. Reuse scoped reader and commit
  path with invocation-bound positions. Inspect worker/extractor wire, rescope,
  repeat-use and lifecycle tests.
- PC-LF-05/07/08, ADR 0057: process loss risks effect replay. Bind the new database
  to existing recovery fences and test restart and provider continuation boundaries.
- PC-LF-10: distinguish implementation from design with ADR, map/status and evidence.

## Minimum gates and checklist
- [x] Inventory host/CLI/ACP session entry, platform recovery and memory ownership.
- [x] Integrate storage, execution, projection and finalization.
- [x] Build, SDEA and affected regression tests, diff/necessity review.
- [x] Update owning docs, archive, handoff and restore template.
Verification uses synthetic local stores and scripted transports. Zero live dispatches.

## Verification and close, 2026-12-12

Build passed. Final targeted rerun passed 96/96. Full core run and subsequent
reruns together cover 946 cases with 14 remaining failures also present at
a5070e9. The host crossed process loss in 110 rounds without repeated effects.
The SDEA modules passed lint. Broader lint remains red. See
[handoff](../handoffs/A008-0235.md) for counts, commands and limitations.
Local implementation scope only. No live acceptance attempt or spend.

Final review mapped the dedicated store and current projection to PC-LF-03/07,
the reader, labels, usage and semantic close to PC-LF-03/04, and host bindings,
receipts and recovery checks to PC-LF-05/07/08. Fixtures test these same
boundaries. Owning records satisfy PC-LF-10. No semantic migration, new access
rights, retrieval replacement, settings repair or provider change.
A008-0233 remains separately recoverable. Journal deferred until integration.
