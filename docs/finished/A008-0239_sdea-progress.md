# Current Task

Task ID: A008-0239
Parent Task: None
Owner: Codex (operator)
Status: Completed
Created: 2026-12-13
Last updated: 2026-12-13
Charter frozen at: 2026-12-13 after local claim 443ef67

## Task Charter
### Goal
Prevent SDEA inspection loops from displacing outcomes and stalling task progress.
### Primary Deliverable
A working v1.1 execution and observation path on codex/sdea-v1.
### In Scope
Scoped freshness, command outcome versus goal, repeated evidence and history compaction, progress, loop response, extraction reliability/latency, runtime inspection, offline replay and documentation.
### Out of Scope
Changing permissions, recovery eligibility, retrieval, lifecycle, user projects, remote publishing or dispatching a live model.
### Definition of Done
Read-only checks retain applicable notes. Failures survive compound command receipts. Identical results under changed intent reuse evidence without suppressing new data. Expire stale actions, detect repetition, preserve unresolved obligations and original sources. Show progress and reasons in Runtime. Verify representative offline cases including resume.
### Necessity Gate
Contract: docs/PROJECT_BRIEF.md at ef7463c
| Change | Clause and constraint | Need and consequence | Smallest sufficient change | Check |
| --- | --- | --- | --- | --- |
| Evidence and progression | PC-LF-03/07, ADR 0065/0069/0070 | Repeated reads and false success obscure next action | Derive scoped outcomes and progress from journal | Loop, negative results, corrections, recovery |
| Extraction | PC-LF-03/04, ADR 0070 | Invalid batches and optional waits stall execution | Bound and validate optional proposals independently | timeout, malformed, citations |
| Inspection | PC-LF-09, ADR 0071 | Invisible invalidation and repeated work hamper diagnosis | Surface saved round metadata and guidance | GUI and host tests |
### Minimum Verification Gates
Build host/GUI, targeted automated checks and offline reproduction, diff and scope review.
### Verification Budget
Offline only. Live calls, costs, input and output tokens and timeout zero.
## Checklist
- Implement, test, document and archive with handoff.
## Verification
Implementation 35f9c84. Verification and limits in [handoff](../handoffs/A008-0239.md).
Host and GUI builds, scoped lint, 27 targeted checks, 68 overlapping core
and viewer checks and 10 GUI memory tests passed. Chromium exercised both
desktop and narrow layouts. Offline reconstruction covered 140 rounds.
PC-LF-03/04/07/09 and accepted boundaries reviewed against the final diff.
No live provider, remote publishing or change to memory lifecycle or retrieval.
Journal on integration.
