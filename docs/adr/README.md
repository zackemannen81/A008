# Aktuella arkitekturbeslut

ADR [0067 — Memory target and usage](0067-memory-target-and-usage.md) is Accepted
for the owner's semantic target and narrowly scoped precedence. It does not
approve the proposed physical schema or claim implementation. Recorded 2026-12-11.

Senast uppdaterat: 2026-12-13, A008-0239.

## Aktiva beslut

ADR [0066 — Selective knowledge persistence](0066-selective-knowledge-persistence.md)
is Accepted under A008-0231. Existing semantic owners and schema 5 remain; local
writes select changed records while full integrity/bulk operations retain snapshots.

ADR [0065 — State-driven execution](0065-state-driven-execution.md) is Accepted
and replaces the mandatory incremental model-reducer lifecycle in 0063/0064
for new versioned state-driven runs. Their legacy recovery and other boundaries
remain applicable. Accepted 2026-12-10 under A008-0230; runtime delivery is A008-0229.

| ADR | Status | Omfattning |
| --- | --- | --- |
| [0060 — Explicit MCP tool strictness](0060-explicit-mcp-tool-strictness.md) | Accepted | Strict som standard, server-/verktygsval och lokal validering före MCP-exekvering via ACME 0.1.7. |
| [0055 — Beständiga sessioner och utbytbara sessionsprocesser](0055-durable-sessions-and-process-ownership.md) | Accepted | Ny arkitekturgrund, ägarskap, egen worktree och process vid nästa meddelande. |
| [0056 — Minimal memory context](0056-minimal-memory-context.md) | Accepted | Minimalt modellkuvert, relevant urval och bevarad koppling för reinforcement. |
| [0057 — Checkpointed unfinished-turn recovery](0057-checkpointed-turn-recovery.md) | Accepted | Verifierad checkpoint, beständig effektspärr och konservativ återupptagning genom befintlig coordinator. |
| [0058 — Bounded native tool context](0058-bounded-native-tool-context.md) | Accepted | Sektionsläsning med helfilshash, begränsade verktygsresultat och bibehållna skrivskydd. |
| [0059 — Durable GUI live observation](0059-durable-gui-live-observation.md) | Accepted | Händelsestyrd live-observation och auktoritativ meddelandehistorik utan att ändra bakgrundskörningens ägarskap. |
| [0061 — Minimal memory context](0061-minimal-memory-context.md) | Accepted; supersedes 0056 | Minimal model-facing memory items with conditional history/provenance. |
| [0062 — OpenAI API calls](0062-openai-api-calls.md) | Accepted | Prefer native Responses whenever the selected model supports it; no Chat Completions fallback for ordinary supported turns. |
| [0063 — Runtime working context](0063-runtime-working-context.md) | Accepted | Label-only model projection, demand-loaded schemas, incremental completed-work context and preserved native Responses tool cycles. |
| [0063 — Runtime working context](0063-runtime-working-context.md) | Accepted; failure behavior refined by 0064 | Compact per-run model context and demand-loaded tool schemas. |
| [0064 — Durable reducer recovery](0064-durable-reducer-recovery.md) | Accepted | Durable completed rounds, generation-bound projection adoption and explicit reducer resume. |
| [0068 — Runtime information continuity](0068-runtime-information-continuity.md) | Accepted for local candidate | Complete decision evidence within existing request ceiling; comparison pending. |
| [0069 — SDEA execution and working memory](0069-sdea-execution.md) | Accepted for isolated branch | Separate working database, evidence-backed execution and self-contained projections. |
| [0070 — SDEA v1](0070-sdea-v1.md) | Accepted on codex/sdea-v1 | Per-call interpretation, selective projection, scoped lessons and observation. |
| [0071 — Local SDEA observation](0071-sdea-observation.md) | Accepted on codex/sdea-v1 | Separata skrivskyddade vyer för långtidsminne, sparat arbetsminne och lokala loggar. |
| [0072 — SDEA progress](0072-sdea-progress.md) | Accepted on codex/sdea-v1 | Evidens, upprepade kontroller, aktualitet och nästa steg. |

Detta är hela den aktiva ADR-mängden. Numreringen fortsätter för att historiska
ID:n ska förbli entydiga; den börjar inte om på 0001.

## Auktoritet

[PROJECT_BRIEF.md](../PROJECT_BRIEF.md) äger produktgrund. Endast uttryckligen
aktiva ADR:er preciserar den. [SYSTEMDOC.md](../SYSTEMDOC.md) beskriver
implementation; [CURRENT_STATUS.md](../CURRENT_STATUS.md) beskriver nuläge.
Ett accepterat ADR är inte bevis på implementerat beteende.

Alla ADR:er före 0055 är [arkiverade](_legacy/README.md). Äldre `Status: Accepted`,
"must", "remains authoritative" och länkar mellan originaldokumenten beskriver
deras historiska sammanhang och har ingen aktuell beslutsauktoritet.
Historiska uppgifter och sök-/minnesträffar återaktiverar dem inte.

Arkiveringen tar inte bort kod eller användardata och återinför inte äldre
begränsningar. Funktioner och migrationer bedöms mot aktuell produktgrund.

