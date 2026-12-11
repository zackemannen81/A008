# Concepts Sandbox

Discoverability: index. Every top-level member is listed below.
Member state: Markdown concepts retain their own `Status:` where present; assets and directories are indexed by type, not given an approval state.

This directory holds non-authoritative exploration, imported material and
assets. Some drafts overlap behavior now present in A008; that does not make
the draft authoritative or prove full acceptance. Product direction belongs in
`PROJECT_BRIEF.md`, implemented behavior in `SYSTEMDOC.md`, and observed
verification in `CURRENT_STATUS.md` plus the task handoffs/archives. A concept
becomes actionable only through an accepted decision or reviewed task.

## Contents

| Member | Current relationship |
| --- | --- |
| [A008-0232_memory-schema-proposal.md](A008-0232_memory-schema-proposal.md) | Proposed; memory schema review against the approved target, no implementation authority. |
| [`A008-information-persistence-redesign.md`](A008-information-persistence-redesign.md) | Owner-supplied non-authoritative proposal; reviewed implementation scope and verification belong to A008-0231 and ADR 0066. |
| [`A008_StateDrivenExecutionArchitecture.md`](A008_StateDrivenExecutionArchitecture.md) | Non-authoritative architectural proposal, explicitly a draft; not accepted product direction. |
| [`A008-0227_execution-architecture-capability-gap-analysis.md`](A008-0227_execution-architecture-capability-gap-analysis.md) | Non-authoritative, source-linked comparison of current A008 execution capabilities with ACME; see its handoff and `CURRENT_STATUS.md` for limits. |
| [`A008-0228_database-behavior-and-ownership.md`](A008-0228_database-behavior-and-ownership.md) | Non-authoritative, source-linked database ownership/lifecycle review; no implementation authorization. |
| `chat_components-colors.jpg` | Supporting image asset; not a product specification. |
| [`codex-chat-run-status-draft.md`](codex-chat-run-status-draft.md) | Non-authoritative UI concept. A008-0223's internal run workflow is not equivalent to the proposed user-facing live status surface. |
| `concept.jpg` | Supporting image asset; not a product specification. |
| [`draft-0051-memory-engine_solidifying.md`](draft-0051-memory-engine_solidifying.md) | Historical draft labelled “ADR 012”; it is not an accepted ADR. See `docs/adr/` and `CURRENT_MEMORY_MODEL.md` for current authority. |
| [`electron_application`](electron_application) | Historical desktop concept. The Windows x64 app is implemented in A008-0204; installer/setup is a separate A008-0209 slice. Do not reactivate the old concept as new work. |
| [`execution.md`](execution.md) | Historical ACME execution comparison; claims are non-authoritative. See A008-0227 for current source-based revalidation. |
| [`gui/`](gui/) | Design tree under `gui/cognitive_memory_assistant_gui/` with `a008_cybernetic_control_plane/`, `chat_view/`, `memory_map/`, `memory_view/`, `new_project_setup/` and `settings/`. |
| `Oldscool-theme.jpg` | Supporting image asset; not a product specification. |
| [`rz/`](rz/) | Imported template/reference files: `CONTRIBUTING.md`, `CURRENT_TASK.md`, `TASK_WORKFLOW.md` and `template_CURRENT_TASK.md`; not A008 governance. |
| [`tools-optimize.md`](tools-optimize.md) | Historical proposal with overlap against bounded tool I/O (A008-0200), runtime context/tool selection (A008-0216), and durable workflow/evidence updates (A008-0223–0225). Any distinct residual ideas need revalidation against current code before becoming tasks. |