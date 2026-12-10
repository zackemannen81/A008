# A008-0230 — Adopt state-driven execution replacement

Task ID: A008-0230
Parent Task: A008-0229
Status: Complete
Owner: Codex (operator/implementation); decision owner Rickard
Created: 2026-12-10
Charter frozen at: 2026-12-10, after owner approval and published ID fccdf25

## Goal
Remove the approved architecture conflict so A008-0229 can implement state-driven continuity.

## Primary Deliverable
Accepted ADR 0065 and aligned authority documentation, preserving legacy recovery and A008/ACME ownership.

## In Scope
Adopt the exact replacement in the parent charter; update active decision index, product contract clarification, status and memory boundary. Archive, handoff and signed integration journal.

## Out of Scope
Runtime code, dependency changes, new permission/memory ownership, migration of stored runs or provider calls.

## Definition of Done
ADR 0065 explicitly replaces only mandatory incremental model-reducer bookkeeping for new versioned state-driven runs. ADR 0057 protections and legacy checkpoints remain. Product contract and active ADR index point to the replacement. Parent can resume design verification. Archive and handoff exist and CURRENT_TASK is restored before push.

## Necessity Gate
Contract: docs/PROJECT_BRIEF.md at 851e538.
PC-LF-03/04/07/10 and owner's explicit 2026-12-10 approval authorize replacing reducer continuity while retaining cognition/persistence in A008 and model execution in ACME. Without this clarification, new behavior conflicts with ADR 0063/0064. Smallest change: one refining ADR and references, no runtime changes. Verification: compare adopted text against approved parent decision and preserved invariants.

## Minimum Verification Gates
- [x] Decision comparison and ownership review.
- [x] Links/fences, diff check and CURRENT_TASK byte equality.

## Verification Budget
No live verification needed: 0 calls, 0 tokens, 0 SEK.

## Checklist
- [x] ID published on main before Ready.
- [x] Owner decision and necessity reviewed; charter frozen.
- [x] Adopt decision and align owning docs.
- [x] Verify, archive, handoff, integrate and unpause parent.

## Verification
PASS: approved text matches ADR 0065; ownership and legacy protections preserved. Local links/fences, diff and template checked. No runtime tests required for this decision-only child.

## Charter Amendment Log
None.
