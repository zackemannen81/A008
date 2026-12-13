# Current Status — A008

## A008-0239 — SDEA v1.1 progress, 2026-12-13

On `codex/sdea-v1` execution tracks read freshness, qualified check failures,
repetition, expiring next actions and bounded interpretation. Memory → Runtime
shows these signals per revision. In an offline 140-round reconstruction,
history at revision 141 fell from 231 entries to 97. Ten of 19 notes still
required review. Live model response to guidance is unverified.
[Decision](adr/0072-sdea-progress.md) · [Verification](handoffs/A008-0239.md)

## A008-0238 — Super Observer and runtime inspection, 2026-12-13

Memory now separates the persistent inventory, task snapshots and local trace
review. Runtime follows the latest saved SDEA task in the selected durable
conversation every two seconds while visible. Super Observer accepts local
JSON lines and has a standalone version. No model or database migration is
needed. [Decision](adr/0071-sdea-observation.md) · [Verification](handoffs/A008-0238.md)

## A008-0237 — SDEA v1 local candidate, 2026-12-12

On `codex/sdea-v1`, new SDEA tool rounds produce per-call outcomes, selective
freshness and compact history automatically. The configured semantic model can
interpret large results and corrections. Scoped learning still uses the existing
memory owner. Scripted runs verified a fresh conversation recalling a contract
condition, 100 repeated reads, 100 distinct reads, and a real process replacement
during 110 reads. [Handoff and limits](handoffs/A008-0237.md) · [Decision](adr/0070-sdea-v1.md).
Live quality, costs, unknown external delivery and retention remain open.
The separate settings-version failure reported in A008-0235 persists.

## A008-0236 — SDEA proposal correction, 2026-12-12

SDEA now accepts scope directly on each note. Rejected proposals produce a
correctable tool result within the same turn. The local host fixture reproduced
the revision 26 failure, accepted a correction and completed 110 reads across
process loss. [Results and limits](handoffs/A008-0236.md).

## A008-0235 — SDEA local branch, 2026-12-12

New runtime turns use an independent task database, selective working state,
readable knowledge and explicit final semantic intake. Retrieval and long-term
storage retain their existing owners. A simulated provider and real local host
proved 110 tool rounds across a session-process loss. The branch has outstanding
baseline test failures. Live provider acceptance, cost comparison, unresolved
delivery reconciliation and evidence retention policy remain open.
[Handoff](handoffs/A008-0235.md) · [Decision](adr/0069-sdea-execution.md).
Older entries below describe their respective checkpoints.

## A008-0234 — runtime information continuity (local benchmark candidate)

Local branch fixes loss of recent dialogue and completed tool results under the
existing request ceiling. Version-bound recovery preserves complete rounds; old
checkpoints retain their previous policy. Raw trace limits are improved. No
semantic-memory migration or production cutover. Build and targeted local tests
pass, with one pre-existing ACME parity failure reproduced with baseline source
modules. Owner reported successful VTB documentation run and direct-image
visibility after awaited decoding; final browser implementation remains blocked
by visual tool access. Native MCP image projection is now verified through a
local stdio fixture and actual embedded Responses serializer (simulated endpoint);
owner verified live PDF/JPEG viewing. A subsequent 32-request live run failed
with fetch failed after 31 HTTP 200 responses; underlying network cause unknown.
Selective visual projection and safer diagnostics implemented and locally verified;
15-image fixture reduces actual request bytes from 52.11 MB to 2.79 MB when
explicitly released, same 25 provider calls, with exact image reactivation.
Live selective-projection acceptance pending. See [handoff](handoffs/A008-0234.md).

## A008-0233 — implementation in progress, session-limit checkpoint

Owner approved the schema and autonomous implementation. Candidate canonical storage,
source ownership and runtime usage code exist, but migration/default-path integration
and acceptance are incomplete. Ordinary memory persistence remains schema 5.
Latest tree is unverified after the last compiler fix. [Resume checkpoint](handoffs/A008-0233.md).


## A008-0232 — dokumenterad minnesmålbild och schemaförslag (2026-12-11)

[Godkänd målbild](MEMORY_TARGET.md) och [ADR 0067](adr/0067-memory-target-and-usage.md)
samlar ägarbesluten. [Schemaförslaget](concepts_sandbox/A008-0232_memory-schema-proposal.md)
är Proposed och inväntar granskning: 18 föreslagna logiska tabeller mot dagens 28,
inte en uppmätt eller implementerad förenkling. Källänkad gap-analys finns i förslaget;
bland annat krävs arbete för associativ hämtning av dormant minne och rapporterad
användning under hela körningen. Schema 5, runtime och användardata är oförändrade.
Dokumentationspaketet är lokalt på granskningsgrenen; ingen remote-integration påstås.
[Handoff](handoffs/A008-0232.md).

## A008-0231 — selective information persistence (2026-12-10; Complete, integrated)

Memory Engine now persists selected records and audit tails at the existing outer
transaction boundary. Ordinary warm writes no longer reconstruct the namespace.
Semantic rules, model requests/projection order, schema 5 and A008 ownership are
preserved. Full open/reload/external-revision validation and explicit bulk
operations retain their global scope. Before returning the file to an older
writer, explicit current `persist()` supplies its required canonical checkpoint.

Verification: 14/14 SQLite/parity tests pass, with fixed model responses and
actual baseline-source reopen/write checks. Root/protocol/client builds and
independent packed consumer checks pass. Core: 896/917, with 20 known baseline
failures and one host-start timeout that passes isolated; no newly unresolved
regression. Existing lint findings remain, with no new findings. At 100k synthetic
claims, one reinforcement serialized 1,667 bytes versus 245,916,339 and took
4.2 ms versus 3,719.3 ms in single instrumented samples. Disk sizes are unchanged;
this is not a production percentile claim. No live calls, production cutover,
PlatformStore change or ACME change was needed.

[Evidence and limits](evidence/A008-0231/README.md),
[accepted ADR 0066](adr/0066-selective-knowledge-persistence.md).

## A008-0229 — state-driven execution (2026-12-10; Complete, integrated)

New product runs replace mandatory model-reducer continuity with bounded,
revisioned operational state and selective context under ADR 0065. A008 owns
task meaning, predicates, tools, permissions and durable commit; published ACME
core 0.1.7 supplies pure state preparation in addition to existing model execution.
No ACME source modification or release was needed. Legacy checkpoints retain
their original recovery format and safeguards.

Explicit selected-tool dependency batches advance without intermediate model
calls; retained evidence is addressable through run-scoped lookup. Process loss
restores only committed boundaries under existing workspace/lease/effect checks.
There is no automatic replay of uncertain external work. Model interpretations
remain candidates, and operation predicates do not certify arbitrary task success.

Verification: 85 focused checks and 10 targeted compatibility checks pass; actual
host verification includes 110 rounds, child replacement and retained-evidence
lookup without replay. The controlled fixture removes reducer calls but does not
prove smaller prompts or better model quality. Small synthetic live candidate
acceptance passed; the first baseline/candidate format checks failed and the live
quality comparison remains inconclusive. Broad repository suites contain existing
failures, compared against a417712 rather than represented as all green.
See [evidence and limits](evidence/A008-0229/README.md),
[charter](tasks/A008-0229_state-driven-execution.md) and
[handoff](handoffs/A008-0229.md).

## A008-0228 — database behavior and ownership review (2026-12-09; Complete, integrated)

A008-0228 completed a bounded, documentation-only review against task-branch
source baseline `65c75689ec3a78268a66deaad29c8551cf57485f` on
`a008/session-A008_v1_conversation_c1734497-0fa5-4afe-9e30-bcb8d87e83a4`.
The [non-authoritative report](concepts_sandbox/A008-0228_database-behavior-and-ownership.md)
finds no evidence of competing owners writing the same authoritative rows.
It confirms separate connections for workspace settings/session metadata and
project-chat/semantic-knowledge tables, each under a shared owner lifecycle;
it also records a narrow async-transaction concern and unverified partial
construction cleanup risks. `SYSTEMDOC.md` documents the verified same-file,
disjoint-table and close behavior. No runtime, schema, dependency,
user-database, provider, benchmark or performance change was made. Existing
tests were inspected but not run because they were not needed to resolve the
source-level questions.

The task ID is registered in `docs/TASK_IDS.md` (A008-0228). The completed
charter is archived at [A008-0228](finished/A008-0228_database-behavior-and-ownership.md),
and the [handoff](handoffs/A008-0228.md) and indexes record the local outcome.
The worker did not append `docs/JOURNAL.md`. Operator review on 2026-12-10
confirmed integration through PR #166 at `c8a6bddd98d8712373a669cc4100ead1cf1c1c96`
and added the signed integration entry. The existing immutable archive remains
unchanged. `docs/CURRENT_TASK.md` remains the empty template on `main`.

## A008-0227 — execution-architecture capability/gap analysis (2026-12-08)

A008-0227 completed a bounded, documentation-only comparison on task-worktree
HEAD `46c6dadde1bf112e11e23b52c0ac32a2edfcc415`; this is not a claim that the
checked-out `main` integration baseline below changed. The concepts-sandbox
target remains non-authoritative. ACME 0.1.7 release declarations include domain
state/execution/replay/outbox/evaluation APIs, but A008 currently consumes ACME
for model/provider execution only; the published model runtime defaults to an
in-memory execution repository when none is supplied. A008's local durable
session/run/workspace, tool-policy, effect-fence and semantic-memory owners
remain distinct. The strongest confirmed functional gap is domain-operation
progression/scheduling; domain-engine fit, subagent orchestration and migration
remain UNKNOWN. No existing A008 function is justified for retirement. No code,
dependency or runtime change, live provider call, package install or benchmark
was made. Full source-linked matrix and limits:
[ A008-0227 report ](concepts_sandbox/A008-0227_execution-architecture-capability-gap-analysis.md).

## Current integration baseline and verification state

This review is against `91e3f3a28e0dc1cb2998aa54d59b805a0e67aa27`, the local `HEAD` and `origin/main` merge commit for PR #161 (A008-0221–0225). The code is present in the checked-out `origin/main` baseline; that does not by itself complete the task charters or prove end-to-end acceptance.

| Dimension | Observed state |
| --- | --- |
| Implemented | A008-0216 provides selected tool schemas and incremental completed-work context; A008-0217 maps the direct OpenAI Luna wire model; A008-0218 adds durable reducer pause/recovery; A008-0219 isolates project-sidebar lookup failures; A008-0220 protects paused checkpoints from lease shutdown; A008-0221–0225 add bounded payload handling, evidence-backed reducer recovery, durable workflow context, narrow read-only recovery evidence, and workflow receipts/guarded restart. |
| Merged | Git ancestry confirms A008-0217–0220 implementation commits are in the current `main` baseline. A008-0221–0225 are merged by PR #161; A008-0216 is also integrated. |
| Verified | Handoffs record task-worktree checks, not a fresh post-merge acceptance gate. A008-0225 reports 42/42 focused tests and a restart smoke response of HTTP 200. The latest recorded broad host/session run (A008-0224, before merge) was 81/87 with six failures; no post-merge rerun is recorded. Exact task limits are summarized below and in the handoffs. |
| Complete | Archives mark A008-0216–0219 Complete and A008-0220 Complete (local integration). A008-0221–0225 have no immutable finished archives and remain short of formal completion/acceptance. |

### Operational assessment (owner-reported, not formal acceptance)

The owner reports that A008 is approaching practical stability and generally follows the intended current design, while residual sporadic failures/crashes remain around context reduction and summarization during long, tool-heavy turns. Smaller flow defects and ACME integration/compatibility issues may also remain. This is practical-use evidence, not a formal acceptance result. KIE.ai/provider instability motivated focused repair work, but these records do not establish one proven provider-side root cause or guarantee that it is resolved.

### Outstanding acceptance evidence

- No fresh long live-provider/Luna run is recorded after PR #161; the 0221 image replay and 0223 workflow-persistence observation remain unverified with a real run.
- The six A008-0224 broad-suite failures were not resolved or rerun in A008-0225's handoff. The recorded failures include the 110-round checkpoint fixture, two reducer effect-file fixtures, two host authorization/concurrency fixtures, and one historical activity-event fixture.
- Focused task-worktree tests are evidence for those revisions, not a fresh verification of the merged `91e3f3a` baseline.
- `docs/CURRENT_TASK.md` is the empty template. No task is formally active on this checkout.

## A008-0225 — internal workflow receipt and restart entrypoint (2026-11-21)

After 20 successful ordinary tool calls in the first new Zac status task, a checkpoint failed with `Source tool is not retained terminal raw evidence for this run`. The local `a008_update_workflow` call was not published to durable UI activity; the host correctly refused to bind it. It now publishes a terminal receipt through `recordSelection` before checkpoint persistence, with no weakened verification for external effects. Worktree-root equality was changed to canonical, platform-aware path comparison. A repo-root `RESTART-A008.cmd` / `restart-a008.ps1` provides guarded one-click host restart. The interrupted run is not replayed; full host suite remains separately non-green and a new long Luna run is needed.

## A008-0224 read-only recovery observation (2026-11-21)

The first long status-report task under A008-0223 completed 33 successful tool calls in ~2m10s with improved forward progress, then stopped at a generic failed checkpoint boundary. Read-only Git calls were classed as opaque and the new internal workflow-status tool was not exempt; this fix whitelists strictly read-only Git arguments and local checklist-status updates while preserving fail-closed handling for writes/unknown options. It adds fixed workspace fingerprint failure reasons and bounded checkpoint validation errors. Importantly the earliest checkpoint was already unverifiable even before Git; the original cause of that transient fingerprint cannot be retroactively established. The worktree now fingerprints successfully, and future failures will be diagnostic. No old uncertain run is replayed.

## A008-0223 self-contained execution context (merged in PR #161; 2026-11-21)

A008 now constructs one bounded task plan per working run from the original user request and existing retrieved context. A runtime-owned task workflow contains its description, checklist, evidence-bound checked items and next concrete action, and is embedded in every new provider request together with chronological completed work, verified findings, source references and recent raw tool outcomes. Source tool rounds store the working purpose. The checklist can be updated using an always-available internal status tool; host only accepts completion updates citing a persisted, reported-successful tool round. Workflow JSON survives in the existing continuation recovery journal and is restored without another planning call or replay. Recent raw rounds are batched based on the configured window, with earlier compaction under route pressure; non-workflow callers retain legacy behavior. Live Luna behavior remains unverified; the user owns base-prompt simplification separately.

## A008-0222 reducer hardening — merged in PR #161 (2026-11-21)

Owner-reported Zac McKracken sessions paused repeatedly at reducer invalid state/response despite HTTP 200 model replies. The reducer now validates strict candidate source bindings, recovers omitted required references only from saved tool-round evidence or earlier verified state, and can fall back to a byte-bounded, source-backed observed ledger if both model attempts fail AND a durable continuation journal owns the effects. Without that journal, on unsupported sources, or when even the minimal ledger cannot fit, it still pauses safely. No previous tool call is replayed. Exact validation errors are retained in paused diagnostics instead of hidden behind a generic reason. Tests: 19/19 reducer/working context; 63/63 session/tools/ACME/ACP; 22/22 platform recovery/checkpoint. An existing paused checkpoint with unverifiable opaque effects remains blocked; the change does not bypass workspace verification. Database safety backup exists under .a008/backups. GUI host was restarted after commit; new Node PID 6880 is listening on 127.0.0.1:8787 and responded HTTP 200. Actual provider-side reducer behavior remains to be verified in a fresh run; prior unverifiable checkpoints remain blocked.

## Oversized vision/MCP payload repair — A008-0221 (merged in PR #161; 2026-11-19)

A repeated stored PNG attachment contributed roughly 25.8 MB to model requests and led to request-budget failures; an MCP screen.capture response also returned Base64 binary that was truncated mid-JSON. The merged A008-0221 implementation re-encodes oversized model-only images to bounded WebP and replaces MCP binary content blocks with metadata-only markers. Original source files remain unchanged, and durable tool recovery is not relaxed. Focused tests: 63/63; related runtime/ACP: 51/51. These are task-worktree results, not post-merge acceptance evidence. The required long-provider replay remains outstanding; provider-side SSE truncation itself is not proven resolved.

## Paused reducer lease recovery — A008-0220 (2026-11-05)

Coordinator reducer pauses used to release the run lease and then await session stop with renewal still active. A renewal failure could abort the run and fence its saved continuation, making the Resume button ineffective. The coordinator now cancels lease and timeout timers immediately after a durable pause before stopping the child. Existing Oldschool run with fence epoch 53 vs recovery epoch 52 and unverifiable artifact evidence cannot be automatically restored without bypassing effect safeguards. No live run state was overwritten.

## Project sidebar recovery — A008-0219 (2026-11-03)

A persisted `CONTINUATION_UNCERTAIN` run error was rejected by the strict V3 wire schema; the durable project sidebar discarded all projects when an individual read failed. The error is now admitted as a known run code, and per-project conversation and optional run-status lookups are isolated. All registered projects remain visible when another project's conversation endpoint fails. No stored data was rewritten. Local regression and builds passed; see A008-0219 handoff for baseline test exclusions.

## A008-0218 durable reducer pause and recovery (integrated; Complete archive)

The implementation preserves completed raw rounds across reducer failure, adopts projections only against the matching source revision and effect/workspace fences, and supports bounded same-run resume without replaying completed tools. Its archive records the task as Complete. The handoff reports task-worktree results: the broad host suite was 17/20 and the GUI suite 233/235; an invalid-reducer test timed out during concurrent verification but passed in isolation. No live-provider call was made. These results are not a fresh post-merge acceptance run.

## A008-0217 direct OpenAI Luna wire mapping (integrated; Complete archive)

The selected internal OpenAI GPT-6 Luna model is mapped to the provider wire name `gpt-6-luna` without changing provider selection or KIE.ai routing; request measurement follows the actual wire payload. The archive records the task as Complete. Its handoff reports root build/typecheck and 32 focused tests, but no live-provider acceptance. These are task-worktree results, not a post-merge rerun.

## Runtime context correction — A008-0216 (integrated; Complete archive)

Worker, extractor and serialized retrieval traces now use the same label-only
allowlist with conditional qualifications. Persistent knowledge identity is resolved
internally from extractor item positions. Product CLI/ACP/GUI offers a compact tool
catalog and selected schemas; completed work is reduced incrementally with a recent
complete raw round. Embedded native Responses preserves opaque continuation items
and exact call bindings. Existing approval and conservative recovery authority
remain. A008-0216 is integrated in the current main baseline and archived as Complete;
verification and remaining limits are recorded in its handoff.

## A008-0215 charter disposition

The Ready (Emergency Exception) charter predates later, related slices now integrated through A008-0216 and A008-0221–0225. It is not an active task; completion of its full original scope has not been established. Preserve the charter unchanged as history and do not reactivate it unchanged. Any residual work should be mapped against current behavior and assigned a new reviewed charter.

Historisk statusbaslinje; granskad 2026-09-30 och ersatt av integrationsoversikten ovan.
Källrevision: `921fa53` + A008-0203 på `codex/a008-0203-permission-replay`.
Senaste arkitekturimplementation: A008-0199 (checkpointbunden processåterhämtning med effektspärr och workspace-verifiering).
Senaste minneskontextimplementation: A008-0193 (retrieved labels in worker envelope).
A008-0196/0197/0198 provide bounded run-local context, durable checkpoints and automatic live-turn compaction. A008-0199 adds conservative process-loss recovery from a verified completed boundary. Tool replay remains excluded.

## Run-local execution-state projection — A008-0213 (integrated; Complete archive)

The implementation projects accepted-run objective, implementation/recovery phase, observed tool outcomes, next action and runtime-owned locked workspace identity into each durable GUI provider request. The compact state is transient and is not written to committed conversation history or semantic memory. The coordinator-to-session-process integration is covered by the real 110-round checkpoint recovery scenario: the same verified workspace locks reach provider requests before and after process replacement; recovery state is present and no tool is replayed. Root build/typecheck and focused continuation/session suites passed; no live provider calls were made. The implementation is integrated in the current main baseline and the task is recorded Complete in its archive; no live-provider calls were part of the recorded verification.

## Project root/main identity and confirmation — A008-0211/0212 (stopped; superseded by A008-0214)

The approved direction defines one durable root/main conversation per project in the original checkout, distinct from isolated parallel worktrees. Rickard approved an exact-target Yes in a host-owned native OS dialog for A008-0211 destructive actions; the request must first be host-verified as originating from that project's durable main chat. The current Platform store has no host-owned main-vs-parallel role, and Electron's main dialog is not connected to the separate, independently reusable GUI host through an authenticated out-of-band broker channel. Renderer/HTTP claims are not authority. A008-0211 and A008-0212 are stopped/superseded by allocated A008-0214 per the task records. A008-0214 is listed in TASK_IDS, but no corresponding charter, handoff or archive was found in this checkout; A008-0213 is complete, so the operator must publish/review the replacement charter before activating the consolidated work. Destructive project actions remain unimplemented, and the host identity/broker boundary remains unresolved. This does not amend A008-0210's separately frozen main-chat UI confirmation requirement.

## Transactional native edit checkpoint — A008-0205 / successor A008-0207

A008-0205 produced a verified predecessor checkpoint for transactional native text
editing: exact-match planning, bounded stale/ambiguity/closest-match diagnostics,
process-local same-path serialization and candidate validation with atomic same-directory
adoption. Success remains compact and fuzzy matching never writes. Focused model-tool
verification passes 26/26 after rebasing onto current main. The task is intentionally
Superseded rather than Complete: A008-0207 owns final integration/product verification
and the owner-requested Luna/Responses recovery-amplification benchmark.

## Embedded OpenAI Responses continuation measurement — A008-0206

The default `embedded-acme` OpenAI route now exposes exact A008-0198 request
measurement using ACME 0.1.7's exported Responses serializer. Measurement is
performed on the same final JSON body sent to `/v1/responses`, including
stream mode, function-tool schemas and A008's streamed reasoning-summary
augmentation. Luna therefore keeps native Responses and non-none reasoning;
there is no Chat Completions or reasoning-off fallback.

Embedded NVIDIA/KIE/compatible routes remain fail-closed for automatic
continuation until their exact wire serializers are explicitly owned. Focused
embedded-ACME + continuation tests pass 17/17 and the streamed Responses test
proves measured UTF-8 bytes equal the provider-observed request body exactly.

## Windows first-run setup and installer — A008-0209

The Electron client now declares product metadata and an Electron Forge Squirrel maker. `npm --prefix clients/electron run make:win32:x64` is the installer command; `npm --prefix clients/electron run package:win32:x64` remains the unpacked package command. The installer artifact is `A008-Setup.exe` under Forge output. Signing, publishing and auto-update remain deferred.

The GUI includes a post-install first-run setup overlay. It stores only completion/default-chat selection in renderer preferences, writes themes through existing local preference storage, writes provider credentials through the existing host-owned write-only provider route, writes name/custom instructions and semantic model through host-owned runtime preferences, and writes the parallel worktree root through the existing workspace route. `Use defaults` completes without provider or workspace writes. Setup can be reopened from Edit → First-run setup. API keys are never embedded in the installer or logged.

## Windows desktop package — A008-0204

`clients/electron` packages the existing GUI and a portable local host runtime
in a Forge Windows x64 directory. The shell reuses the host by its current
`/health` identity and served HTML surface, or launches the bundled Node host
on the configured loopback endpoint. Host ownership and authentication remain
unchanged; BrowserWindow close/reload is not host shutdown. Renderer privileges
and navigation are restricted, with no preload API. Installer/signing/publishing
were deferred by A008-0204 and are now provided by A008-0209 as a separate
installer slice.

The portable packager no longer requires removed engine documentation files
and dereferences the npm workspace protocol package into the runtime bundle.
See the A008-0204 handoff for exact checks and outstanding lifecycle/reconnect
verification.

## A008 GUI/Electron notifications — A008-0208

The GUI now tracks active-to-terminal transitions of the currently observed durable run, distinguishes success, failure and uncertain outcomes, and displays transient notices without replaying on an initial terminal snapshot. Page-title attention is bounded and restored on focus/visibility. A user-enabled completion/failure tone is available in Parameters → Appearance and is off by default. The Electron shell requests bounded native window flashing from the existing page-title signal while unfocused; no host/protocol or renderer privilege changes. Cross-reload/global notification receipts are not implemented. Verification is pending in the task handoff.


- Bekräftade godkännanden/avslag minns per körning och fråga i klientinstansen.
  Äldre live- eller polling-svar återvisar inte frågan och utlöser inte ny POST.
- Minnet består vid chatbyte. Nya permission-/run-ID:n fungerar fortsatt, och
  HTTP-fel registreras inte som lyckade beslut. Hostens behörighetskontroll består.
- [Handoff](handoffs/A008-0203.md) redovisar regressionsfallen och verifieringen.

## MCP strict-policy — A008-0202

- Publicerad ACME 0.1.7 används i embedded runtime och direkt compatible-adapter.
- MCP-katalog/API/GUI har `strict` och verktygsundantag `toolStrict`. Prioritet:
  verktyg → server → true. GUI visar valen; inga befintliga användarval ändras.
- ACP `_meta` för policyn vidare till ModelToolSession och ACME får explicit
  strict per verktyg. Katalog-fingerprint upptäcker policyändringar.
- Originalschemat valideras före godkännande/exekvering i båda lägena.
  Non-strict normaliserar inte otillåtna null-värden till utelämnade fält.
  Befintliga behörigheter, runtime-bindning och verktygsbudgetar består.
- Root/GUI build/typecheck och protocol/client-paketkontroller PASS; GUI 222/222,
  primära MCP/provider/katalog-tester 82/82. Utökad körning 107/108; separat
  semantisk modellfixture faller, se [uppföljning](backlog/semantic-model-parity-fixture.md).
- Lokala process- och wire-fixtures, 0 live-anrop/0 SEK. Ingen garanti för ett
  visst externt schema hos alla providers. [Handoff](handoffs/A008-0202.md),
  [ADR 0060](adr/0060-explicit-mcp-tool-strictness.md).

## GUI-chatt — A008-0201

- Accepterade användarmeddelanden kommer från beständig historik; äldre
  processögonblicksbilder kan inte skriva över dem. Utgående text visas direkt
  och stäms av mot körnings-ID, även när samma text skickas igen.
- Thought och svar uppdateras händelsestyrt via befintlig autentiserad
  activity-endpoint. Vanlig polling återstår för livscykel och återanslutning.
- Observationsavbrott stoppar inte bakgrundskörningen. Chatbyte skyddas mot
  sena svar; parallella behörighetsanrop samordnas. Misslyckat inskick behåller
  text och fel utan automatisk omsändning.
- Lokal verklig process/host med två klienter verifierar separat thought/svar
  före completion och körning efter båda klienternas frånkoppling. Provider eller
  nätverk kan fortfarande gruppera deltan; ingen syntetisk teckenanimation.
- [Handoff](handoffs/A008-0201.md) redovisar tester och tre befintliga, oförändrade
  kontraktstestfel som ligger i [backlog](backlog/http-contract-visited-route-coverage.md).
  [ADR 0059](adr/0059-durable-gui-live-observation.md). Inga live-anrop, 0 SEK.

## Verktygskontext — A008-0200

- `read_file` läser sektioner: nollbaserad offset, normalt högst 200 rader och
  8192 byte resultattext. Hela filens SHA-256 följer med tillsammans med
  radantal, totalantal, nästa offset och explicit fullständighetsmarkering.
- Små ändringar i filer större än resultatbudgeten fungerar nu. Lokal
  läsning/redigering har separat 16 MiB-gräns. Hash från lyckad create/edit kan
  användas för nästa ändring utan omläsning; stale- och unikhetskontroller består.
- Enhetliga LF/CRLF-filer bevarar sin radslutsstil även med andra radslut i
  modellargumenten. Blandade radslut matchas bokstavligt. Ingen fuzzy write.
- Terminal/Git får normalt högst 8192 byte resultattext och accepterar en
  mindre/större explicit gräns inom runtime-budgeten. Trunkering markeras.
- Verktygsbeskrivningar styr mot små sektioner, återanvända revisioner, avgränsade
  sökningar/diffar och MCP för kompletterande förmågor. Ingen automatisk
  MCP filtering was not introduced in 0200; 0216 now loads selected schemas on demand.
- Lokal 10 000-radersfixture: 248 890 byte helfil jämfört med 692 byte för en
  sektionsläsning och två edit-resultat. Detta mäter resultatbyte, inte token
  eller verklig modellprestanda. ACME strict-serialisering kontrollerad med fake fetch.
- Build/typecheck PASS; 92 relevanta tester PASS. Inga live-anrop, 0 SEK.
  [Handoff](handoffs/A008-0200.md), [ADR 0058](adr/0058-bounded-native-tool-context.md).

## Godkänd riktning

[PROJECT_BRIEF.md](PROJECT_BRIEF.md) och
[ADR 0055](adr/0055-durable-sessions-and-process-ownership.md) anger den aktuella
runtime-grunden: en beständig projektsession äger sin historik och worktree medan
sessionsprocessen är utbytbar. Klienten observerar/styr sessionen men äger inte
dess livstid. ADR:er före 0055 är arkiverade och saknar aktuell beslutsauktoritet.

A008-0191 implementerar process-per-session-grunden för durable registrerade
Git-projekt. [ADR 0056](adr/0056-minimal-memory-context.md) anger den minimala
modellvända minnesprojektionen och är implementerad genom A008-0189.

## Implementerat nuläge

| Område | Aktuellt beteende |
| --- | --- |
| Projekt och sessioner | Durable projekt-sessioner lagras i Platform SQLite. Intern `conversationId` är uttryckligen samma beständiga identitet som produktens `sessionId` på denna yta; varje writable session har egen beständig modell-/genereringskonfiguration. |
| Workspaces | Nya projektsessioner får egen Git-worktree och branch `a008/session-<sessionId>` före körbar publicering. Base branch och faktisk startcommit sparas. Ingen tyst fallback till projekt-roten finns. |
| Sessionsprocesser | Värden äger högst en levande `SessionProcess` per session. Processen är separat OS-process, återanvänds mellan meddelanden och ersätts med nytt `instanceId`/PID efter död eller explicit stopp. |
| Körningar | Flera sessioner kan arbeta parallellt upp till värdens kapacitet; varje session tillåter en aktiv run åt gången. Accepterat arbete fortsätter när GUI byter session/projekt eller kopplas bort. |
| Historik och återanslutning | Historik kan läsas utan processstart. Publik run-aktivitet lagras med cursor/snapshot så klienten kan återansluta utan att skicka senaste kommandot igen eller dubblera sparade event. |
| Verktyg och approvals | GUI-runnern kör verktyg i sessionens workspace-CWD. Pending approvals ägs av sessionsprocessen och kan besvaras av en behörig ansluten klient; disconnect avgör inte beslutet. |
| Crash recovery | Död sessionsprocess raderar inte session/workspace/historik. En verifierad checkpoint kan fortsätta samma run i en ny process; annars visas osäkerhet. Nästa nya meddelande kan fortfarande starta en ny process. Okända tidigare effekter återspelas aldrig automatiskt och måste granskas före beroende writes. |
| Workspace-fel | Saknad/discarded worktree gör runnen failed med `WORKSPACE_MISSING`; den kör aldrig i projekt-roten. |
| Semantiskt minne | Projektets semantiska ägare ligger kvar i värden. Sessionsprocesser begär retrieval/commit över IPC. Workspace-/revisionskontext bevaras för arbetskopiespecifika observationer. |
| Chatthistorik utan memory | Durable historik är separat från semantiskt minne; answer-, minnes- och external-effect-utfall lagras separat och kan rapporteras/återhämtas utan att göra dem till semantic memory. |
| GUI-status | Connection status, sessionsprocess och run-resultat exponeras som separata signaler. |
| Memory-vy | Memory-inspektion binds uttryckligen till valt durable `projectId`; projektbyte återanvänder inte längre den cacheade legacy ACP-bridgens tidigare memory owner. Memory-inspektion startar ingen sessionsprocess. |
| Globala runtime-inställningar | Semantic/Budgets/Instructions läses och sparas genom en host-owned `RuntimePreferencesStore`, oberoende av chat/session-processens livstid och tillgänglig även innan projektet har en chat. |

Verifiering och detaljer finns i [A008-0191-handoff](handoffs/A008-0191.md) och
[SYSTEMDOC.md](SYSTEMDOC.md).

## Minneskontext — A008-0193

Worker and extractor now share librarian-selected knowledge and the same minimal
presentation: label plus conditional history/provenance. A008-0216 replaces the
split serializer. Runtime resolves positional references to internal identity
before the existing validation/commit gates. Current state takes precedence;
oberoende adresser med samma värde hålls isär och dubbla råyttringar undertrycks.
Specifika taggträffar begränsar breda domänträffar. Befintlig ID-mappning för
förstärkning finns kvar; läsning förstärker inte.

Detaljer finns i [A008-0193-handoff](handoffs/A008-0193.md).

## Multi-agent context sharding

Operatorn och varje delegerad worker gör separat retrieval mot samma
projektägda semantic memory. Eftersom varje worker samtidigt har en egen
task/session/worktree blir den modellvända memory-projektionen task-specifik i
stället för en union av projektets eller övriga workers hela arbetskontext.
Detta dokumenteras som **task-scoped context envelopes / context sharding by
task** i [MULTIAGENT.md](MULTIAGENT.md) och [SYSTEMDOC.md](SYSTEMDOC.md).

Egenskapen skapar ingen separat worker-memory och gör inte worker-lokal discovery
till shared truth. Verifierad återanvändbar information måste fortfarande
integreras genom normal handoff/evidence och knowledge/state-lifecycle innan
andra workers kan få den som durable current truth vid senare retrieval.

## Observerad operational learning

En live A008-session 2026-09-29 gav agenten en explicit efterhandsfråga om varför
A008-0196 hade varit svår. Svaret identifierade att kodning påbörjades innan
aktuella repo-instruktioner/implementation och exakta task-krav hade verifierats,
vilket ledde till testfel. Den ordinarie post-output-extractorn bevarade detta som
en workspace-kvalificerad active claim med domains för projektledning och
programvaruutveckling.

Det visar att den befintliga knowledge-pipelinen redan kan göra:
`misstag → explicit reflektion → claim → senare retrieval`, utan en separat
reflection-memory-mekanism. Observationen bevisar mekanismen för detta fall; den
gör inte en enskild agents slutsats till universell policy.

## Kvarvarande uttryckliga gränser

- Legacy V1/V2/ACP/standalone-sessioner migreras inte automatiskt till durable
  projektsessioner. Befintliga kompatibilitetsytor finns kvar med egna interna
  identiteter.
- Durable `legacy-unbound` historik kan läsas men får inte köras innan en explicit
  migration binder sessionen till en separat worktree.
- Durable input-/kontrollparitet är inte fullständig mot alla äldre adaptrar;
  bildbilagor stöds nu i durable runs, medan undo och vissa generationskontroller
  fortfarande skiljer sig mellan ytorna.
- Worktree lifecycle gör ingen automatisk merge, push, publicering eller dirty
  delete. Sådana åtgärder är fortsatt uttryckliga.
- Automatisk idle-timeout för en levande sessionsprocess är inte beslutad i ADR
  0055 och införs inte implicit.
- Worktrees är arbetskopieisolering, inte en säkerhetssandbox för fientlig kod.

## Verifiering — A008-0191

Lokala fixtures och implementationstester 2026-09-27, inga live-provideranrop:

- protocol/client package verification: PASS/PASS;
- platform store/workspace/session-process: **10/10 pass**;
- full platform host integration: **13/13 pass**;
- full GUI suite: **215/215 pass**;
- ADR 0055 crash → uncertain effect → replacement process → reviewed effects →
  missing-workspace refusal: PASS;
- `WORKSPACE_MISSING` finns i TypeScript-kontrakt, JSON schemas och OpenAPI.

A008-0191 är därmed implementation/evidence för ADR 0055:s tio acceptanskriterier.
Äldre task-/ADR-texter under historik återaktiveras inte genom sökning eller minne.

## Verifiering — A008-0194

Lokala fixtures 2026-09-28, inga live-provideranrop:

- explicit projektbunden memory-inspektion: PASS;
- host-owned runtime-preferences read/save utan sessionsprocess: PASS;
- fokuserade host memory/settings-tester: **26/26 pass**;
- root + GUI typecheck: PASS/PASS;
- full GUI suite: **216/216 pass**.

Detaljer finns i [A008-0194-handoff](handoffs/A008-0194.md).

## Verifiering — A008-0195

Lokal verifiering mot `cba276a` 2026-09-28, inga live-provideranrop:

- root TypeScript build: **PASS**;
- fokuserade Platform/session/memory-tester: **24/24 pass**;
- durable GUI-klienttester: **6/6 pass**;
- durable session configuration, image run-input och separata
  answer-/memory-/effect-utfall finns i schema/runtime-kontrakten.


## Verification — A008-0196

Final local verification 2026-09-29, no live-provider calls:

- root `npm run typecheck --silent`: **PASS**;
- root `npm run build --silent`: **PASS**;
- continuation + existing ChatSession regressions: **17/17 PASS**;
- core-suite membership: **4/4 PASS**;
- 100 completed tool interactions project one bounded continuation state plus the configured raw tail;
- provider ordering, cumulative prior-state/source preservation, invalid replacement and unfinished-batch behavior have dedicated regressions;
- `git diff --check`: **PASS**;
- canonical checkout dependencies were exposed to the worktree only through a temporary local junction; no packages were installed and no dependency versions changed;
- no live provider calls; **0 SEK**.

## Verification — A008-0197

Final local verification 2026-09-29, no live-provider calls:

- Platform SQLite schema **v5** adds run-owned continuation source/event bindings and versioned checkpoints; v4→v5 migration is additive and verified.
- `PlatformStore.bindContinuationSourceInteraction()` consumes the exact A008-0196 `RunToolInteraction`, resolves its tool-call IDs against retained durable activity events, accepts terminal `completed`/`failed` evidence, and makes each source binding immutable/idempotent.
- Checkpoint save/read reuses the A008-0196 validator, exact run/turn/workspace binding and source coverage; newest corrupt/invalid rows are skipped read-only in favor of the latest earlier valid checkpoint.
- root `npm run typecheck --silent`: **PASS**; root `npm run build --silent`: **PASS**.
- focused checkpoint + core-membership regression: **10/10 PASS** (6 checkpoint + 4 membership).
- existing PlatformStore + platform-host suites: **23/23 PASS**.
- migration/reopen, fabricated or mismatched evidence, failed-tool provenance, immutable retry binding, corrupt-newer fallback, injected transaction rollback and ordinary semantic-memory isolation all have deterministic regressions.
- checkpoints cascade with the authoritative platform run; they are execution state only and never enter ordinary semantic-memory retrieval.
- no semantic reducer, automatic budget trigger/context rebuild, same-turn resume or process-loss replay was added; those remain later-task ownership.
- no live provider calls; **0 SEK**.

## Verification — A008-0198

Final local verification 2026-09-29, no live-provider calls:

- automatic continuation remains opt-in: runtime defaults use `0/0` for pressure/hard ceiling; malformed or half-enabled bounds fail configuration validation;
- OpenAI, NVIDIA, KIE and ACME expose exact selected-route serialized request measurement; the first measured route identity is bound for the live turn and later route drift fails closed;
- pressure is re-evaluated after every completed tool round; only interactions older than the configured raw tail are eligible and no in-flight batch is compacted;
- one bounded, tool-free reducer request may run per completed-operation boundary; canonical A008-0196 validation is applied before A008-0197 checkpoint persistence;
- candidate projection is measured and adopted only after durable checkpoint write; over-hard candidates are not dispatched and canonical chat/raw evidence remains unchanged;
- long-loop regression proves repeated progressive compaction across 12 tool rounds while preserving one recent raw interaction and one logical run identity;
- root `npm run typecheck --silent`: **PASS**; root `npm run build --silent`: **PASS**;
- focused continuation/session regressions: **22/22 PASS**;
- relevant core-membership, runtime-preferences, provider transports, EngineHost, PlatformStore and platform-host suites: **96/96 PASS**;
- additional ModelTools/session-process/checkpoint regressions: **26/26 PASS**;
- ACP agent/memory/process compatibility regressions: **17/17 PASS**;
- selected final verification total: **161/161 PASS**;
- `git diff --check`: **PASS**;
- no live provider calls; **0 SEK**.

Task 4 is implemented by A008-0199. Neither live compaction nor process recovery replays ambiguous effects.

## Interrupted-turn recovery — A008-0199

- SQLite v6 adds atomic recovery supplements and durable effect fences to the
  existing PlatformStore. v5 checkpoints remain readable without gaining resume
  authority. Recovery consumes the checkpoint's eligibility with a new lease.
- A stopped GUI sessionsprocess can be replaced for the same accepted run from
  a validated checkpoint. Raw tail, source refs, runtime turn ID, selected route,
  cumulative tool budget and duplicate protection survive. Public tool activity
  remains visible across process lifetimes; final chat output is committed once.
- Tool dispatch, final completion, cancellation, explicit stop and graceful host
  shutdown invalidate older recovery eligibility. Stale owners cannot save it.
- Workspace/artifact mutation or unverifiable evidence leaves
  `needs_reconciliation` / `CONTINUATION_UNCERTAIN`; missing workspace reports
  `WORKSPACE_MISSING`. Checkpoint findings are explicitly uncertain current facts
  until reviewed; historical evidence is preserved.
- Recovery is conservative: read/list/create/edit expose verifiable local paths;
  opaque terminal/Git/external tool evidence, symlinks/submodules, scan limits and
  races outside the comparison window are not guaranteed recoverable.
- Opt-in pressure requires an exactly measured route. A008-0206 now provides
  exact final-wire measurement for embedded ACME native OpenAI Responses,
  including streaming, function tools and reasoning-summary augmentation.
  Embedded NVIDIA/KIE/compatible routes still fail closed until they own an
  equivalent exact serializer. Defaults remain disabled and no fallback is added.

Verification details and final counts: [A008-0199 handoff](handoffs/A008-0199.md).

Final local verification: root build/typecheck and GUI typecheck PASS;
selected core/runtime suites **107/107**, full platform-host **17/17**, full GUI
**218/218**. Real 110-round continuation replaces the process after round 55,
preserves one run and 110 tool results, and keeps all measured main requests
below 50,000 bytes. No live-provider calls; **0 SEK**.

## Direct OpenAI Luna mapping repair — A008-0217

Corrected the internal OpenAI Luna ID leaking into the Responses request.
Installed-ACME local HTTP fixtures verify OpenAI/Kie endpoint and credential
separation, both streaming modes and exact wire measurement. Root build and
32 focused tests pass. Live provider acceptance remains unverified.

## Durable reducer pause/recovery — A008-0218 (local delivery)

Completed GUI tool rounds now survive malformed reduction and process replacement
independently of pressure settings. Revision-bound pending/ready checkpoints retain
raw results, duplicate protection, tool selection and attempt accounting. Explicit
GUI resume reuses the same run; unknown effects still require reconciliation.
The embedded OpenAI reducer requests strict JSON; retries and output growth have
finite bounds and state size stays fixed. Local fault injection proves malformed
JSON and process-loss recovery with one file creation, not repeated tool effects.
Live provider acceptance and model-summary quality are not asserted.

2026-10-28 follow-up: a user-reported repetitive run retained checkpoints but
summarized concrete observations too broadly. The reducer now receives the current
question and instructions to retain actionable findings; worker guidance avoids
restarting completed discovery. Synthetic multi-reduction context propagation
passes. Live Luna repetition/summary quality still needs observation after restart.
