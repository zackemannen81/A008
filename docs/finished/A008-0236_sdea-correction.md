# A008-0236 — Repairable SDEA proposals
Status: Complete
Owner: Codex (operator)
Date: 2026-12-12
Ready freeze after local main claim f1d7a4b. Branch codex/a008-0235-sdea.

## Charter
Goal and deliverable — Accept per-note scope, diagnose invalid evidence and
allow the ordinary worker to correct a rejected proposal in the current turn.
The observed revision 26 failure involved two prose entries in projectFindings.
Scope covers the SDEA contract, validation, native result handling, tests and docs.
Excluded are retrieval and sharing changes, migrating or replaying existing runs,
provider changes, release, merge and publication.

## Necessity gate and definition of done
Contract at 632ce63. PC-LF-03/04, ADR 0065/0067/0069 and owner correction
require self-contained findings. A parallel key list caused false evidence errors.
Put task/project scope on each note and bind reusable text internally. Test the
advertised schema, task isolation, failed sources and successful project intake.
PC-LF-05/07, ADR 0057/0069 require progress without repeated effects.
Return specific validation failures as tool results and retain receipts. Verify
rejected changes do not enter accepted knowledge, an ordinary correction can
continue after checkpoint, and storage or retrieval failures still stop safely.

## Minimum gates
- [x] Build, reproduce malformed prose input locally and verify correction,
  evidence distinctions, scope and continuation, plus relevant regressions.
- [x] Review necessity and diff, update owners, archive and restore template.
Synthetic local tests only. Zero live provider calls or cost. No live acceptance.

## Close
2026-12-12. Build passed. 114 targeted checks and the separate GUI host case
passed. The revision 26 rejection and revision 27 correction preceded 110
completed reads in total with one process replacement. Lint of the SDEA module
and diff checks passed. See [handoff](../handoffs/A008-0236.md) for scope.
Final review mapped inline scope and evidence checks to PC-LF-03/04, and
native repair receipts, host activity and restart verification to PC-LF-05/07.
No broader retrieval or authority changes. Full suite and live acceptance
were outside this verification. Journal deferred until integration.
