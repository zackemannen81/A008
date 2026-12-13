# ADR 0072 — SDEA progress and evidence freshness

Accepted for A008-0239 on codex/sdea-v1, 2026-12-13. Owner direction to
implement the follow-up to [0070](0070-sdea-v1.md) and [0071](0071-sdea-observation.md).

A repeated inspection can express a new question about identical evidence.
A command can return normally while reporting a failed check. Treating every
command as a write and every receipt as goal completion loses both distinctions.

1. Keep exact native groups and every operation in the task journal. Collapse
   repeated resolved reads in the projection by operation, target, returned
   content, coverage and status. Exclude declared purpose and file read limits.
   Retain the latest intent, original intent when different, and count within
   the current freshness period. Unknown deliveries and effects remain separate.
2. Use a limited inspection vocabulary for Git and PowerShell. This is a
   freshness heuristic only. Unknown effects require broad review. A file write
   or observed version change expires dependent results and potentially dependent
   command snapshots. An independent successful read of the same versioned page
   may bind a stale note to that new source. Reading the journal cannot do this.
3. Detect explicit negative check signals before clipping. Preserve the receipt.
   A failed check cannot verify a dependent operation or supply successful
   project evidence. Absence of a negative signal never certifies the user goal.
4. Save progress and the effective guidance with HEAD. A proposed next action
   describes the next attempt. An attempt can consume it without satisfying an
   obligation. Outstanding deliveries take precedence. Repeated evidence and a
   recurring failure prompt a different step or a blocker report. These signals
   do not autonomously stop, retry or authorize an operation.
5. Limit optional tool interpretation to 15 seconds of local waiting. Validate
   findings independently inside a bounded batch. Keep the exact originals if
   any proposal fails. No change to retrieval, reinforcement, decay, scope or
   authority. Use the existing read-only observer boundary for diagnostics.
