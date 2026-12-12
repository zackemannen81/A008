# ADR 0069 — SDEA execution and working memory

Status: Accepted for the isolated local branch only
Date: 2026-12-12
Task: A008-0235

## Decision

The owner requested SDEA with its own database, self-contained projections and
the existing retrieval engine. PC-LF-03/04/05/07/08/10 and ADRs 0057, 0061,
0065, 0066 and 0067 continue to apply. This branch replaces the full-round
projection experiment in 0068 for new product turns. Integration, migrations,
provider acceptance and sharing policy are separate decisions.

1. Give each task a stable Base and a revisioned working state in a dedicated
   SQLite file. Recover through the host's current authorization, workspace,
   lease and delivery checks. A task checkpoint alone cannot authorize execution.
2. Keep the existing semantic store as the sole long-term owner. Use its scoped
   query on entry and on explicit changed need. Semantic relevance, identity,
   conflict, relationships, reinforcement and decay stay with that engine.
3. Derive observations from receipts. Accept semantic notes via the ordinary
   execution model's evidence-bound update tool. This avoids an additional model
   request on every round. Under the owner-approved A008-0236 refinement,
   each note states its own task or project scope. Return input errors as
   repairable tool results. The receipt advances the round without applying
   the rejected proposal. Preserve active evidence and current authority.
4. Project readable facts, relevant history, sources and exact active results.
   Local evidence names are paired with content. Position handles select only
   among items supplied in the same request. Retain the last native group for
   protocol continuity. A ceiling violation stops dispatch.
5. Process final answer, eligible observations and actual-use records at close.
   The semantic batch executes synchronously after classification. Keep a
   separate completion marker in the working database. A crash across these
   database boundaries may require reconciliation. Never retry unknown delivery
   on the assumption that a write or tool failed.

## Consequences

The database holds sensitive task content including exact tool results. Protect
it like the project itself. It grows with evidence and snapshots. No new
retention schedule, erasure UI or backup mechanism ships here. Resumption loads
the task history locally. Request size can still grow with unreleased evidence.
A referenced result proves origin, not the truth of every model interpretation.
Selection quality, live continuation behavior, costs and retention remain open.

See [implementation](../SYSTEMDOC.md), [memory boundaries](../CURRENT_MEMORY_MODEL.md)
and [verification](../handoffs/A008-0235.md).
