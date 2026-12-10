# A008-0231 verification evidence

Status: Complete local verification; operator integration recorded in handoff/journal
Date: 2026-12-10
Boundary: synthetic local fixtures, zero live provider requests/cost, no user database cutover

## Information and design

- [Requirements and operation contracts](requirements-and-contracts.md): baseline information needs and required read/write/error/ordering boundaries.
- [Field inventory](field-inventory.md): 28 declared tables, 119 columns, typed payload contracts and consumer/producer ownership. No speculative field deletion was approved.
- [Reviewed design](design.md) and [ADR 0066](../../adr/0066-selective-knowledge-persistence.md): selective local writes, unchanged semantic owners and schema 5, retained global integrity/bulk contracts.
- [External corruption baseline](corruption-parity.json): unrelated invalid lifecycle data must still reject a write after revision refresh.

## Measurement

Same fixed clock, predicate claims, lifecycle seed and one distinct reinforcement
occurrence through the real compiled adapter and SQLite WAL. The harness is
`scripts/measure-knowledge-persistence.mjs`. Each row is one instrumented sample;
JSON accounting adds overhead. No production workload frequency, percentile,
provider latency or model-quality claim is made.

| Claims | Baseline serialized bytes | Candidate serialized bytes | Baseline ms | Candidate ms |
| ---: | ---: | ---: | ---: | ---: |
| 100 | 245,127 | 1,663 | 15.0 | 7.5 |
| 1,000 | 2,448,327 | 1,663 | 68.2 | 3.8 |
| 10,000 | 24,516,333 | 1,665 | 504.2 | 3.9 |
| 100,000 | 245,916,339 | 1,667 | 3719.3 | 4.2 |

[Baseline](baseline.json) and [candidate](candidate.json) retain SQL counts,
serialization counts, database/index/WAL sizes and event-loop delay. Candidate
serializations stay at 16; the few byte differences are numeric counter width.
SQL count stays at 13; database/index/WAL sizes are unchanged at each scale. The
change removes global CPU/serialization work, not disk storage. Initial candidate
measurement exposed a per-write audit MAX(seq) scan; the final implementation
reads these cursors only at full load/reload, then advances them with the revision.
The candidate report is the corrected final measurement, not that initial attempt.

## Behavioral and compatibility gates

The new parity suite uses the adapter source frozen from 881c788 (only imports
relocated and formatting adjusted) with the unchanged semantic owners. For each of 42 named mutation/error
operations it compares return/error values, in-memory snapshots and durable
snapshots. It covers entities, slots, evidence/provenance, references, labels,
state change/correction/retraction/conflict/events, lifecycle operations/receipts,
and independent association persistence/attraction. Compound mutations forbid
full-snapshot/global-load helpers and verify one outer commit; later parents,
repeated keys, caught nested errors and rollback are exercised.

Fixed scope/analyzer responses compare retrieval/order, worker envelopes,
extractor requests and position-to-identity expansion before/after reload. No
independent live responses are used as a parity oracle. The combined new suite
and existing SQLite suite verify actual SQLite failure/receipt rollback,
external revision including just-after-commit races, namespace isolation,
indexes/FTS historical multiplicity, corruption rejection and legacy migration.

[Source rollback](source-rollback.json) uses the actual compiled a417712 checkout;
`git diff a417712 881c788 -- src/memory/knowledge` is empty. Direct old context
reads pass. Before using an older writer, current `persist()` supplies a canonical
bulk checkpoint; then close and switch. Alternating slot history is preserved
through old writes and reopen in both directions. The script is
`scripts/verify-knowledge-source-rollback.mjs`; it only creates disposable fixtures.

Root and protocol/client builds pass. [Lint comparison](lint-comparison.json)
records no new findings; existing findings in touched source files remain and
are not presented as a clean repository-wide lint result. Test files are excluded
by existing lint configuration and are covered by TypeScript/runtime tests.

## Limits and retirement

The required ordinary-local full capture/project/compare path is removed. Full
helpers remain for explicit bulk operations, staged registry hydration,
open/reload and external-revision integrity. These intentionally retain global
cost and existing error-detection timing. In-memory domain reads retain their
existing algorithms; this is not a new fully lazy query engine or disk compactor.
No ID/schema compression, production data rewrite, prompt change, PlatformStore
change or ACME release is claimed. Older-writer rollback needs the documented
explicit checkpoint; raw replacement of running code is not that procedure.


## Final acceptance

- Root TypeScript build: pass. Protocol/client builds: pass.
- Packed protocol and client: pass; installed offline outside A008, independent
  TypeScript consumer compiled and ran for each.
- Final SQLite/parity: **14/14 pass**, including seven new acceptance cases.
- Full core run: **896/917 pass, 21 fail**. Twenty failure names match the previous
  integrated candidate's known baseline. The additional Stage 4 failure was an
  eight-second child-GUI-host startup timeout under parallel load; the same test
  passes isolated without any code change. The failed run remains counted.
- [Regression comparison](regression-comparison.json) preserves exact names and
  the isolated recheck; no newly unresolved regression was found. Existing issues
  remain in the [baseline backlog](../../backlog/baseline-regression-fixtures-0229.md).
- Actual old-source read/checkpoint/write/reopen: pass in both directions.
- No new lint findings versus baseline; twelve existing findings remain in the
  touched source set. No GUI code changed; GUI suite was not rerun.

Final necessity review: all code serves the frozen selective local persistence,
atomicity, ordering or rollback contracts. Domain algorithm bodies, prompts,
provider policy, PlatformStore and ACME remain unchanged. The only required
compatibility procedure is the documented explicit bulk checkpoint before older
writers. No production cutover or destructive cleanup was performed or needed.
