# A008-0232 — Memory target and schema review package

Task ID: A008-0232
Parent Task: None
Status: Complete
Owner: Codex (operator/documentation); direction owner Rickard
Created: 2026-12-11
Charter frozen at: 2026-12-11, before document authoring

## Goal

Preserve the owner's agreed memory target as current normative documentation
and deliver a concrete, quickly reviewable proposed schema before implementation.

## Primary Deliverable

An authoritative memory-target chapter, explicit decision precedence and a
separate Proposed schema with source-linked gap analysis, ownership, temporal,
conflict, usage and migration boundaries.

## In Scope

- Record the owner's explicitly approved semantics, distinguish recommendations
  and open questions, and link from current product/memory documentation.
- Read existing contracts and implementation; record reuse, mismatches and limits.
- Propose logical tables/fields/keys, operations, old-to-new mapping and acceptance.
- Document completion, archive and handoff; restore CURRENT_TASK template.

## Out of Scope

Runtime changes, executable DDL, migrations, production data access, provider
calls, deploying/publishing/pushing, choosing new retention/decay numeric policy,
removing current project access boundaries or implementing the proposed schema.

## Definition of Done

1. Every agreed behavior has a durable normative reference, including whole-run
   use signals, no separate usage-analysis call and projection-local positions.
2. Proposed physical choices are visibly unapproved and include a quick overview,
   exact ownership, state/history/conflict/time semantics and migration gates.
3. Known existing support/gaps are source-linked; no new runtime claim is made.
4. Local links, scope, decision traceability and unchanged runtime source verified;
   archive/handoff complete, CURRENT_TASK restored, owner review remains next.

## Necessity Gate

Contract revision: 0e2f7ba; PC-LF-03 (A008 cognition/memory), PC-LF-07 (local
state), PC-LF-10 (separate target and implementation), explicit owner decisions
and request on 2026-12-11.

| Change | Need / omission | Smallest sufficient approach | Verification |
| --- | --- | --- | --- |
| Target consolidation | Decisions otherwise exist only in chat and older text can contradict them | One normative chapter linked by CURRENT_MEMORY_MODEL and PROJECT_BRIEF, bounded ADR clarification | Owner-decision checklist and explicit precedence |
| Schema proposal | Owner needs an inspectable design before runtime changes | Markdown table/field design and example transactions, no deployed SQL | Scenario walkthrough, ownership, old-to-new map and open choices |
| Current gap review | Avoid treating existing behavior as missing or proposal as implemented | Bounded code/contract references | Source-linked findings with uncertainty |

## Minimum Gates

- [x] All agreed semantic decisions represented; proposals/open points distinct.
- [x] Referential/temporal/conflict/lifecycle/projection walkthrough and mapping.
- [x] Local links and unchanged runtime/schema files; no user input modified.
- [x] Immutable archive, handoff and template restoration.

## Budget

Zero live calls/cost; no runtime tests required for Markdown-only proposal.
Local document consistency checks only. ID allocated locally on main (e2d8aad);
no remote publication is authorized by this bounded save/review request.

## Progress

Started from empty CURRENT_TASK. Existing normative model, ADR 0061/0063/0066
and A008-0231 reports reviewed. Owner approvals authorize recording the target;
no additional approval is needed to restate those decisions. New physical
schema and wire/projection protocol choices still await review.

## Completion / verification — 2026-12-11

Documentation-only delivery complete locally on codex/a008-0232-memory-design.
MEMORY_TARGET M01–M14 records the agreed target; ADR 0067 limits precedence.
The separately Proposed schema supplies 18 logical tables, ownership/keys,
state/history/correction/conflict/usage walkthroughs, old-to-new mapping,
source-linked gaps and 15 acceptance scenarios. SQL, protocol and migration
choices are not approved or implemented by this task.

Reviewed final scope against PC-LF-03/07/10 and frozen deliverable. All new
package links resolve locally; 14 target clauses and 18 proposed table rows
checked. Markdown whitespace, unchanged runtime/schema source and exact
CURRENT_TASK restoration checked. Owner's root input remains unmodified and
untracked. No runtime tests: only Markdown changed; no claims of runtime
acceptance, database savings or model-reporting reliability. Zero live calls.

Immutable archive and handoff supplied. No push or merge performed. The signed
journal entry is intentionally operator-owned on future integration, per
TASK_WORKFLOW; this local completion is not remote integration. Next action:
owner reviews schema proposal, then freeze a separately authorized implementation
charter including unresolved constraints, wire contract and migration checks.
