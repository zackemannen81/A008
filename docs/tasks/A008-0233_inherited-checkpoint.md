# A008-0233 — Approved memory schema and whole-run usage

Task ID: A008-0233
Parent Task: None
Status: In Progress
Owner: Codex (operator/implementation)
Created: 2026-12-11
Charter frozen at: 2026-12-11, before substantive implementation

## Goal

Implement the owner-approved A008-0232 memory schema and semantic target with
bounded JSON contracts, compatible local persistence and whole-run usage signals.

## Primary Deliverable

An integrated, verified memory implementation supporting canonical knowledge
versions, explicit objects/sources/changes/conflicts, temporal qualification,
relevant dormant recall and deduplicated usage in ordinary model execution.

## In Scope

- Detailed field/variant mapping and executable schema based on the approved
  proposal; justified physical refinements preserve its single-owner structure.
- Canonical persistence, atomic transitions/corrections/conflicts, lifecycle,
  external identity mapping, source-owner references and project isolation.
- Migration/export and verified rollback boundaries on synthetic fixtures;
  preserve existing supported variants, public identities and recovery behavior.
- Self-contained projection, relevant history/corrections/conflict qualification,
  direct and associative dormant retrieval without read reinforcement.
- Projection-bound usage reports throughout ordinary execution, no private
  reasoning dependency or separate usage-identification model call; durable
  recovery and exactly-once reinforcement at accepted-turn commit.
- JSON-field backlog follow-up: typed contracts, validation, ownership audit,
  representative payload growth/query checks and documented remaining follow-up.
- Necessary A008 runtime/provider-adapter integration; ACME execution ownership
  remains unchanged. Document any necessary ACME prerequisite through governance.
- Verification, current documentation, archive, handoff and signed integration journal.

## Out of Scope

Global access/cross-project sharing, general runtime database redesign, new paid
services, automatic deletion of dormant memories, production database cutover,
package publication or deployment. No unrelated baseline-suite repairs.

## Definition of Done

1. Approved logical ownership is integrated into the normal local memory path;
   no duplicate authoritative old/new writers or arbitrary snapshot JSON escape hatch.
2. All 15 proposal acceptance scenarios have traceable passing checks or a named
   blocker; missing required checks do not count as complete.
3. Migration retains supported information/identities and source ownership;
   failed import/transactions leave no partial state. Recovery/rollback limits explicit.
4. Runtime usage identifies positions against the actual projection, accumulates
   intermediate use and refutation, deduplicates with extraction and survives retry
   without extra identification calls or database IDs in model content.
5. Each JSON field has bounded typed meaning, validated writes, documented
   necessity and no silent expansion/duplicated canonical fields. Backlog updated.
6. Builds and focused tests pass; broad failures compared with baseline and no
   newly unresolved regression. Live wire check accounted separately from fixtures.
7. Owning docs updated, immutable archive and handoff supplied, CURRENT_TASK
   restored byte-for-byte before integration; signed journal on merge.

## Necessity Gate

Contract revision: 6c1a474, PROJECT_BRIEF PC-LF-03/04/07/10; ADR 0067 and owner
approval of schema proposal plus autonomous implementation on 2026-12-11.

| Change | Accepted constraint and need | Smallest sufficient approach | Verification |
| --- | --- | --- | --- |
| Canonical schema/migration | PC-LF-03/07, M01–09/12–14: duplicate payloads and in-place correction do not implement approved history/source ownership | Typed relational storage, explicit changes/conflicts and bounded import mapping | Variant roundtrip, FK/isolation, rollback, old/new identity/source checks |
| Projection/retrieval | PC-LF-03, M02/04/07/09/10: labels alone and dormant filtering lose required meaning | Compose from established links, retain conflict/correction qualifiers and relevant dormant candidates | Fifteen proposal scenarios, negative isolation and budget cases |
| Usage/recovery | PC-LF-03/04/07, M11: intermediate use is otherwise lost | Structured reports in existing execution, bound map and idempotent commit | Tool/final wire, stale positions, interrupted/replayed turns, later refutation |
| JSON follow-up | PC-LF-03/07, M14 and owner request: unbounded bags recreate discarded duplication | Per-field contracts and purpose audit, validation and representative cost checks | Unknown field rejection, valid variants, growth and indexed query evidence |
| Closure/docs | PC-LF-10: target must remain distinguishable from measured implementation | Same-change system/status/map and evidence/handoff | Scope/necessity review and local link checks |

## Minimum Gates

- [ ] Detailed field/variant/source/JSON ownership audit and migration contract.
- [ ] Proposal acceptance cases 1–15 with executable evidence.
- [ ] Root/protocol/client builds, focused memory/runtime tests and broad regression comparison.
- [ ] Live ordinary-model usage wire verification with bounded accounting.
- [ ] JSON growth/query review, documentation, archive/handoff and template restoration.

## Verification Budget

Inherit TASK_WORKFLOW at 6c1a474: max 10 SEK, 10 physical attempts,
16384 input / 4096 generated tokens per call, 120 seconds per attempt.
Purpose: ordinary model output/tool-cycle usage signal, with no usage-only call.
Approved routes: existing configured gpt-5.6-luna or NVIDIA Nemotron as instructed
by CONTRIBUTING; environment/reviewed configuration references only. Resolve
actual route, price and reservation before dispatch; no secrets in records.
Serialize live attempts. Initial usage: 0 calls, 0 SEK, 0 reservations.
Synthetic databases only; no production cutover/deletion. Local integration and
completion authorized by owner's autonomous task request; no package publication.

## Checklist / Mutable implementation notes

- [x] Read governance and current design; allocate on main (6c1a474).
- [x] Owner's schema approval supplies implementation authority, not a claim of existing behavior.
- [ ] Inventory variants, schema constraints, source ownership and usage wire.
- [ ] Implement and verify canonical persistence/migration.
- [ ] Integrate semantic projection and whole-run usage/recovery.
- [ ] Complete JSON follow-up and acceptance/regression evidence.
- [ ] Update owning docs, archive, handoff and integration journal.

## References

- [Approved schema](../concepts_sandbox/A008-0232_memory-schema-proposal.md)
- [Target](../MEMORY_TARGET.md)
- [JSON follow-up](../backlog/memory-json-field-boundaries.md)

## Charter Amendment Log

None.

### Implementation checkpoint — 2026-12-11

- Canonical schema, closed JSON contracts and transactional store implemented as
  an isolated candidate; not yet the ordinary persistence path. Seven focused
  synthetic checks passed before runtime usage integration.
- Whole-run usage protocol uses an explicit structured prefix on ordinary
  assistant output, stripped from visible/history text; no private reasoning
  parser or extra usage-identification call. Ledger binds positions internally,
  retains refutation and checkpoints through existing runtime recovery.
- Runtime wiring/commit ordering is in progress, not accepted yet. Canonical
  migration/legacy variant mapping and default-path integration remain required.
- No production database, provider or ACME changes so far; zero live calls.

### Immediate session-limit checkpoint — 2026-12-11

Owner requested immediate documentation save. Task remains In Progress; not
complete or accepted. Resume from [detailed checkpoint](../handoffs/A008-0233.md). Latest tree
has unverified migration/schema refinements; start with build and focused tests.
Ordinary persistence is still schema 5. No production cutover or live calls.
