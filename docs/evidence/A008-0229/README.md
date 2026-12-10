# A008-0229 execution verification

Status: Complete
Date: 2026-12-10
Authority: frozen A008-0229; accepted ADR 0065 / completed A008-0230.
Implementation: 3cde81a. Baseline: a417712 (decision adopted; runtime unchanged), tested in a detached
local worktree with the same installed dependencies. No owner data was migrated.

## Task-specific acceptance

- Root TypeScript build and protocol/client builds pass. GUI production build
  passes (existing bundle-size and third-party annotation warnings only).
- Final focused acceptance: **85/85 pass**. Includes legacy continuation/workflow,
  ACME embedded provider wire, state/hash/revision/source validation, dependency
  predicates, selected-tool/budget/denial/cancellation, SQLite reopen/rollback,
  recovery fences, evidence lookup and native Responses stream/non-stream identity.
- After moving state projection before the original request (preserving native
  message order), the ten ACP and Stage 4 session/reconnect checks pass **10/10**.
  The earlier ordering regressions were detected and fixed, not waived.
- Long deterministic recovery: 110 physical reads, 114 decision requests including
  explicit selection/note update and injected process loss; zero model reducers,
  one unresolved blocker retained, no repeated completed call. Final/max measured
  request 18,945 bytes; bounded plateau rather than transcript growth.
- Real host: 110 reads with child-process death after read 55, replacement under
  the same run and historical evidence lookup after read 60. No read/effect replay;
  request sizes plateau around 20 kB. Changed/missing workspace and explicit stop
  refuse automatic recovery. Actual create/read batch follows normal authorization
  and durable nested receipts; process-loss creation occurs exactly once.

## Controlled comparison and interpretation

Both deterministic modes independently reach the exact same 110-read outcome:

| Fixture mode | Real tool dispatches | Model fixture calls | Reducer calls | Maximum request bytes |
| --- | ---: | ---: | ---: | ---: |
| Legacy reducer | 110 | 222 | 110 | 2,040 |
| State-driven | 110 | 112 | 0 | 9,389 |

This verifies removal of mandatory model bookkeeping and bounded state. The tiny
legacy summary is smaller than the richer state projection in this synthetic
fixture. It does **not** show universally smaller prompts, provider savings, or
improved model completion quality. The actual host test measures serialized wire
requests; this table measures serialized ChatRequest objects, not token bills.

## Live acceptance and budget

[Accounting](live-comparison.json) retains all ten physical attempts and all three
cases without prompt/answer payloads or credentials. Existing approved NVIDIA
Nemotron free endpoint; no paid fallback and no ACME publication.

The initial legacy and candidate cases each read once but failed the exact answer
format oracle. A candidate-only retry with a clearer exact-output instruction
passed (one read, three calls). This is a small synthetic live acceptance of the
candidate, **not a successful like-for-like live quality comparison**. Timing is
recorded but is not a defensible comparative performance claim. The first legacy
planner used 1,800 reasoning/output tokens. No raw reasoning was retained.

Budget exhausted: **10/10 calls**, 0 SEK on the documented free endpoint; each
request remained below 16,384 serialized UTF-8 bytes and 4,096 output tokens,
with a 120-second timeout. The harness reserves each attempt before dispatch and
refuses further calls against this record. No additional live calls are authorized
by completing this task. Price basis is linked in the accounting record.
Reported aggregate usage: 15,139 input and 1,994 output tokens; largest serialized
request 6,694 bytes. Limits above apply per request, except the aggregate call cap.

## Regression comparison

[Exact regression report](regression-comparison.json): final core **890/910 pass**,
20 failures; baseline **870/899 pass**, 29 failures. Final GUI **235/237 pass**,
two failures; baseline **234/237 pass**, three failures. Every remaining candidate
failure name also occurs on the baseline: **zero new failure names**. This is not
an all-green repository claim. The changed/new acceptance cases pass; the other
failures are routed to [bounded backlog triage](../../backlog/baseline-regression-fixtures-0229.md).
No assertion was weakened to hide a failure. New-run host scenarios now assert
the replacement lifecycle; legacy checkpoint/workflow tests retain their coverage.

Final review: necessity rechecked against PC-LF-03/04/05/07/08/09/10 and ADR 0065;
no new product ownership, external service, database owner or unrelated repair.
Local link targets, current-task/template equality and Git whitespace checks pass
at closure. The initial prior-task integration record and decision child are
preserved in their archives and signed journal entries.

## Operational limits

Evidence lookup exposes retained terminal activity, with its existing truncation
policy; it does not invent an unlimited raw-output archive. Model notes remain
candidates. Operation verification applies to its declared predicate at execution
time, not to arbitrary task completion or future workspace state. Detached jobs
need an actual completion observation. In-flight external effects are not resumed
or replayed automatically; only committed, verified boundaries can recover.
