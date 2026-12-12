# A008-0236 — Repairable SDEA proposals
Status: In Progress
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
- [ ] Build, reproduce malformed prose input locally and verify correction,
  evidence distinctions, scope and continuation, plus relevant regressions.
- [ ] Review necessity and diff, update owners, archive and restore template.
Synthetic local tests only. Zero live provider calls or cost. No live acceptance.
