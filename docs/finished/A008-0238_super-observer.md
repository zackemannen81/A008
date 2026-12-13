# Current Task

Task ID: A008-0238
Parent Task: None
Status: Complete
Owner: Codex (operator)
Created: 2026-12-13
Last updated: 2026-12-13
Charter frozen at: 2026-12-13 after local main claim 8700930

## Task Charter
### Goal
Let the operator inspect SDEA execution and distinguish task knowledge, retrieved material and persistent records in A008 and local trace review.
### Primary Deliverable
A read-only Super Observer experience with a standalone HTML file and integrated memory diagnostics.
### In Scope
Current/legacy trace review, GUI integration, live committed task snapshots, inspection of stored memory in overview, relationship map and knowledge manager, tests and docs.
### Out of Scope
Changing retrieval, execution decisions, lifecycle or stored history, live provider calls, remote publishing and raw log upload.
### Definition of Done
Local offline import and inspection work with SDEA and missing fields. A008 can observe scoped committed working state as it changes, pause it and inspect persistent records with readable responsive controls. Document limitations.
### Necessity Gate
Contract: docs/PROJECT_BRIEF.md at 14f3303
| Change | Clause and accepted constraint | Need and consequence | Smallest sufficient change | Planned check |
| --- | --- | --- | --- | --- |
| Local trace review | PC-LF-01/09, ADR 0070 | Inspect actual projections without misclassifying calls or uploading data | One offline viewer also embedded in GUI | Synthetic and local trace checks |
| Runtime | PC-LF-03/07/09, ADR 0059/0069/0070 | A stored graph cannot describe active work | Bounded authorized read of committed task data and visible-only refresh | Isolation, freshness and no writes |
| Stored views | PC-LF-03/09, ADR 0067 | Misreading stored links as active knowledge obscures evidence | Improve existing inspection, navigation and layout | GUI tests and layout review |
### Minimum Verification Gates
Build host and GUI, targeted offline tests, visual inspection, diff and scope review.
### Verification Budget
Offline only. All live costs, attempts, token and timeout ceilings zero.
## Checklist
- Review trace and observation surfaces, implement, verify, document, hand off.
## Verification
Implementation 4d7e6b1 on codex/sdea-v1, based on 14f3303. Final diff
review confirms the PC clauses and frozen scope. A coordinator path helper
preserves the existing database naming. The host checks GUI access and
conversation membership. Stored inspection remains read-only. No application
database mutation, raw trace upload or model call was required for delivery.

Both builds passed. All 21 selected host, SDEA and memory checks, 10 GUI
memory tests and 2 offline viewer tests passed. Chromium exercised large and
small existing traces, synthetic app views, watch controls with a simulated
file handle and narrow screens. GUI suite 237/238. Unrelated Projects wizard
assertion and existing host lint errors are detailed in the [handoff](../handoffs/A008-0238.md).
Final documentation covers status, system, memory, file structure and ADR 0071.
Journal on integration.
