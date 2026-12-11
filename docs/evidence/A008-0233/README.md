# A008-0233 — verification in progress

Status: In Progress; not acceptance or completion
Baseline: 6c1a474 (schema 5 runtime)

## Candidate schema checks

Seven synthetic in-memory SQLite tests pass for the isolated canonical candidate:
18 owned tables, qualified correction history, atomic rollback, explicit conflicts,
partition isolation, dormant read/no-boost and exactly-once threshold activation,
closed JSON/depth/size/precision contracts. This does not prove migration or
ordinary-path integration. Candidate code: canonical-contracts/schema/store.ts.

## Runtime usage checks

Focused combined run: 29/29 pass (canonical-memory, memory-usage,
memory-aware-chat-session, post-output-memory-coordinator and its SQLite test).
Includes two ordinary model rounds with intermediate usage, no usage-only call,
control-frame stripping, reordered bindings, negative/invalid reports and existing
coordinator retry behavior. Deterministic fixtures; no live provider call yet.

Build and typecheck pass at this checkpoint. The structured report is model-reported
use, not evidence of private reasoning or truth. Current control frame is stripped
from displayed/committed assistant content. Runtime ledger is checkpoint metadata.

## Remaining required gates

Full legacy field/variant migration, default canonical persistence integration,
all fifteen proposal scenarios, source transfer/retention, live wire check,
broad baseline comparison and JSON audit/growth/query evidence remain open.
No production database touched. Live calls/spend/reservations: 0 / 0 SEK / 0.

## Latest checkpoint supersedes earlier candidate scope

See [resume handoff](../../handoffs/A008-0233.md) and [verification checkpoint](checkpoint-verification.json).
Schema now has 19 semantic tables (ordered event effects added) plus two separately
owned source tables. Later refinements are unverified; last compiler fix needs rerun.
