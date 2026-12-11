# Task Charters

Active task: [A008-0233](A008-0233_memory-schema-implementation.md) — In Progress; [resume checkpoint](../handoffs/A008-0233.md).


Latest documentation completion: [A008-0232](A008-0232_memory-target-and-schema-review.md) — Complete locally; approved memory target and Proposed schema awaiting owner review.

Current completion: [A008-0231](A008-0231_information-persistence-redesign.md) — Complete;
selective knowledge persistence under ADR 0066. [Archive](../finished/A008-0231_information-persistence-redesign.md),
[handoff](../handoffs/A008-0231.md), [evidence](../evidence/A008-0231/README.md).

Previous completion: [A008-0229](A008-0229_state-driven-execution.md) — Complete;
state-driven execution replacement under completed A008-0230 / ADR 0065.
[Archive](../finished/A008-0229_state-driven-execution.md),
[handoff](../handoffs/A008-0229.md), [evidence](../evidence/A008-0229/README.md).

Discoverability: naming convention `A008-NNNN_task-slug.md`.
Member state: required. Every member declares a `Status:` line.

This directory holds frozen program and child charters. `docs/CURRENT_TASK.md`
on `main` is the empty template. The operator claims IDs and delegates one
charter per worker. A worker may copy its charter into `docs/CURRENT_TASK.md`
on its branch while working, then archives it to `docs/finished/` and restores
the template before push.

## A008-0228 on this task worktree

- **A008-0228:** Complete locally (research-only; non-authoritative). Report: [report](../concepts_sandbox/A008-0228_database-behavior-and-ownership.md); archive: [charter](../finished/A008-0228_database-behavior-and-ownership.md); [handoff](../handoffs/A008-0228.md). The identity is registered in `docs/TASK_IDS.md`; the signed journal entry remains operator-owned on merge. No runtime or schema changes.

## A008-0227 on this task worktree

- **A008-0227:** Complete (local, research-only; non-authoritative). Capability/gap report: [report](../concepts_sandbox/A008-0227_execution-architecture-capability-gap-analysis.md); [archive](../finished/A008-0227_execution-architecture-capability-gap-analysis.md); [handoff](../handoffs/A008-0227.md). Evidence baseline is the checked-out `46c6dad`; no adoption or implementation decision was made.

## Current disposition at `91e3f3a` (PR #161)

- **A008-0221–0225:** implementations are in PR #161 / current `main`, but the immutable charters and handoffs retain their branch-time statuses (local/not integrated, In Progress, or implemented locally with live Luna rerun pending). Treat those records as historical evidence, not current integration state. These tasks remain not Complete and have no finished archives. The last broad host/session run (A008-0224) was 81/87; no post-merge rerun or fresh long-provider run is recorded. Records: [0221 charter](A008-0221_vision-and-tool-payload-bounds.md) / [handoff](../handoffs/A008-0221.md); [0222 charter](A008-0222_reducer-evidence-recovery.md) / [handoff](../handoffs/A008-0222.md); [0223 charter](A008-0223_self-contained-execution-workflow.md) / [handoff](../handoffs/A008-0223.md); [0224 charter](A008-0224_readonly-evidence-recovery.md) / [handoff](../handoffs/A008-0224.md); [0225 charter](A008-0225_workflow-receipts-and-host-restart.md) / [handoff](../handoffs/A008-0225.md).
- **A008-0217–0220:** their implementation commits are ancestors of the current main baseline. The archives mark A008-0217–0219 Complete and A008-0220 Complete (local integration). The handoffs retain task-specific verification limits; integration is not new post-merge acceptance. See the [handoff index](../handoffs/README.md) and [archive index](../finished/README.md).
- **A008-0216:** [charter](A008-0216_runtime-working-context.md), [archive](../finished/A008-0216_runtime-working-context.md), and [handoff](../handoffs/A008-0216.md) — integrated and Complete; task-worktree verification evidence is preserved in the archive and handoff.
- **A008-0215:** [charter](A008-0215_turn-resilience-dynamic-tools-incremental-memory.md) — Ready (Emergency Exception) is stale; related slices were delivered later, but completion of its full original scope is not established. Preserve it as history and do not reactivate unchanged.
- **A008-0213:** integrated, Complete and archived; recorded verification was task-worktree evidence and made no live-provider calls.
- **A008-0214:** allocated as the consolidation of A008-0210–0212; A008-0213 is complete. No 0214 charter, handoff or archive exists in this checkout, so the replacement work is not active pending operator review and a published charter.
- **A008-0210:** separately paused before implementation; its frozen requirements are unchanged.
- **A008-0204:** implementation is present in the current baseline; the task is not archived/Complete and its remaining lifecycle/reconnect acceptance is in the handoff.

The original charter entries below retain their historical scope and decisions; use this disposition and `CURRENT_STATUS.md` for current status.

- [A008-0212_project-main-identity-confirmation.md](A008-0212_project-main-identity-confirmation.md) — Stopped/superseded by allocated A008-0214; former identity/broker prerequisite, not active. Preserve original charter. [handoff](../handoffs/A008-0212.md)
- [A008-0211_project-actions-and-session-lifecycle.md](A008-0211_project-actions-and-session-lifecycle.md) — Stopped/superseded by allocated A008-0214; original project-root/main and project-action scope is not active pending a reviewed replacement charter. [handoff](../handoffs/A008-0211.md)
- [A008-0210_remove-delete-project-chats.md](../paused/A008-0210_remove-delete-project-chats.md) — Paused before implementation; current platform cannot distinguish a main chat from a parallel/worker chat at the host authorization boundary. [handoff](../handoffs/A008-0210.md).
- [A008-0209_electron-first-run-setup-and-installer.md](A008-0209_electron-first-run-setup-and-installer.md) — Complete; Windows Squirrel installer and post-install setup for local provider, model, identity, theme and parallel-session defaults. [handoff](../handoffs/A008-0209.md)
- [A008-0208_gui-and-electron-turn-notifications.md](A008-0208_gui-and-electron-turn-notifications.md) — Complete locally; transient success/failure/uncertain notices in the GUI with opt-in audio and Electron window attention. [handoff](../handoffs/A008-0208.md)
- [A008-0207_finalize-edit-recovery-benchmark.md](../paused/A008-0207_finalize-edit-recovery-benchmark.md) — Paused by operator request while A008-0208 runs; implementation and verification remain outstanding.


- [A008-0204_electron-desktop-client.md](A008-0204_electron-desktop-client.md) — Implementation is present in the current baseline; task is not archived/Complete and remaining lifecycle/reconnect acceptance is documented in its handoff.

- [A008-0203_permission-replay.md](A008-0203_permission-replay.md) — Complete locally; suppress confirmed permission replays and stale prompts. [Archive](../finished/A008-0203_permission-replay.md), [handoff](../handoffs/A008-0203.md).

- [A008-0202_mcp-strictness.md](A008-0202_mcp-strictness.md) — Complete locally; explicit MCP strict policy through ACME 0.1.7 with original-schema validation. [Archive](../finished/A008-0202_mcp-strictness.md), [handoff](../handoffs/A008-0202.md).

- [A008-0201_gui-live-chat.md](A008-0201_gui-live-chat.md) — Complete locally; durable user-message reconciliation and event-driven live observation. [Archive](../finished/A008-0201_gui-live-chat.md), [handoff](../handoffs/A008-0201.md).

- [A008-0200_bounded-tool-context.md](A008-0200_bounded-tool-context.md) — Complete locally; sectional reads with whole-file hashes, compact edits and bounded command output. [Archive](../finished/A008-0200_bounded-tool-context.md), [handoff](../handoffs/A008-0200.md).

- [A008-0199_Task4.md](A008-0199_Task4.md) — Complete; implementation is integrated in the current baseline. The archived 110-round process-replacement proof and handoff report task-worktree verification; no fresh post-merge acceptance is implied. [Archive](../finished/A008-0199_Task4.md), [handoff](../handoffs/A008-0199.md).

- [A008-0198_Task3.md](A008-0198_Task3.md) — Complete; implementation is integrated in the current baseline. The archive and handoff record task-branch evidence for automatic completed-tool-round pressure measurement, durable checkpoint-before-adoption and repeated bounded same-run context rebuild; no fresh post-merge acceptance is implied. [Archive](../finished/A008-0198_Task3.md), [handoff](../handoffs/A008-0198.md).

- [A008-0197_Task2.md](A008-0197_Task2.md) — Complete; implementation is integrated in the current baseline. The archive and handoff record task-branch evidence for durable validated continuation checkpoints, exact A008-0196 interaction-to-raw-event provenance binding, latest-valid fallback and semantic-memory isolation; no fresh post-merge acceptance is implied. [Archive](../finished/A008-0197_Task2.md), [handoff](../handoffs/A008-0197.md).

- [A008-0196_bounded-intra-turn-context.md](A008-0196_bounded-intra-turn-context.md) — Complete; implementation is integrated in the current baseline. The archive and handoff record task-branch evidence for bounded run-local continuation state, cumulative source preservation, correct provider ordering and preserved raw tail; no fresh post-merge acceptance is implied. [Archive](../finished/A008-0196_bounded-intra-turn-context.md), [handoff](../handoffs/A008-0196.md).

- [A008-0175_atomic-dialogue-extraction.md](A008-0175_atomic-dialogue-extraction.md) — Complete on task branch; coherent report eligibility, atomic bindings and owner label ranges. [Archive](../finished/A008-0175_atomic-dialogue-extraction.md), [handoff](../handoffs/A008-0175.md).

- [A008-0174_memory-tags-continuity.md](A008-0174_memory-tags-continuity.md) — Complete on task branch; useful semantic tags and scoped indirect follow-ups. [Archive](../finished/A008-0174_memory-tags-continuity.md), [handoff](../handoffs/A008-0174.md).

- [A008-0173_faithful-memory-property-intake.md](A008-0173_faithful-memory-property-intake.md) — Complete on task branch; preserves stored retrieval metadata and extracts new properties of known entities. [Archive](../finished/A008-0173_faithful-memory-property-intake.md), [handoff](../handoffs/A008-0173.md).

- [A008-0172_domain-classification-regression.md](A008-0172_domain-classification-regression.md) — Complete; restores minimal broad-domain classification for classifiable durable dialogue knowledge while keeping tags/entities sparse. [Archive](../finished/A008-0172_domain-classification-regression.md).
- [A008-0171_librarian-prompt-contract-simplification.md](A008-0171_librarian-prompt-contract-simplification.md) — Complete; normal chat memory prompts aligned to current-state librarian semantics with fail-closed state-address validation. [Archive](../finished/A008-0171_librarian-prompt-contract-simplification.md).
- [A008-0170_instruction-inline-template.md](A008-0170_instruction-inline-template.md) — Complete; strict runtime `{{...}}` fields for system Instructions. [Archive](../finished/A008-0170_instruction-inline-template.md).
- [A008-0169_retrieved-context-knowledge-extraction.md](A008-0169_retrieved-context-knowledge-extraction.md) — Complete; same-turn retrieved knowledge baseline for post-output extraction. [Archive](../finished/A008-0169_retrieved-context-knowledge-extraction.md).
- [A008-0168_platform-admin-cli.md](A008-0168_platform-admin-cli.md) — Complete; inspect and cancel through the existing V3 client. [Archive](../finished/A008-0168_platform-admin-cli.md).
- [A008-0167_platform-gui-surface.md](A008-0167_platform-gui-surface.md) — Complete; additive bundled V3 page, V1 chat unchanged. [Archive](../finished/A008-0167_platform-gui-surface.md).
- [A008-0166_host-fixture-catalog-isolation.md](A008-0166_host-fixture-catalog-isolation.md) — Complete; isolate verification from user MCP configuration.
- [A008-0164_platform-local-backend.md](A008-0164_platform-local-backend.md) — Complete; local `/v3` host backend. [Archive](../finished/A008-0164_platform-local-backend.md).
- [A008-0165_platform-client.md](A008-0165_platform-client.md) — Merged; independent V3 SDK, PR #108.

- [A008-0163_trusted-conversation-seeding.md](A008-0163_trusted-conversation-seeding.md) — Complete; internal history seed, PR #106.

- [A008-0160_platform-implementation-program.md](A008-0160_platform-implementation-program.md) — In Progress; operator-owned platform task graph.
- [A008-0161_platform-durable-work-store.md](A008-0161_platform-durable-work-store.md) — Complete; durable platform store, PR #104.
- [A008-0162_platform-v3-protocol.md](A008-0162_platform-v3-protocol.md) — Complete; additive V3 wire contract, PR #103.

- [A008-0124_native-vision-input-and-model-capability-metadata.md](A008-0124_native-vision-input-and-model-capability-metadata.md) — Ready; final approved pre-Stage-4 task for model specs plus invocation-local native image input under ADR 0044.

- [A008-0118_acme-runtime-v2-consumer.md](A008-0118_acme-runtime-v2-consumer.md) — Complete; [archive](../finished/A008-0118_acme-runtime-v2-consumer.md). Stage 3.5 GO.

- [A008-0105_shared-v1-http-contracts.md](A008-0105_shared-v1-http-contracts.md) — Complete locally; HTTP contract closure.

- [A008-0103_stable-client-api-program.md](A008-0103_stable-client-api-program.md) — Active frozen program. Stages 1–5 complete; Stage 6 Expo proof is next.
- [A008-0149_stage5-client-sdk-web-migration.md](A008-0149_stage5-client-sdk-web-migration.md) — Complete; [archive](../finished/A008-0149_stage5-client-sdk-web-migration.md). Stage 5 SDK + web migration.
- [A008-0104_shared-v1-contract.md](A008-0104_shared-v1-contract.md) — First frozen child.


- [A008-0094_project-bootstrap.md](A008-0094_project-bootstrap.md)
  — Complete; [archive](../finished/A008-0094_project-bootstrap.md). Direction:
  [ADR 0039](../adr/_legacy/0039-project-bootstrap.md).

- [A008-0093_global-app-theme-system.md](A008-0093_global-app-theme-system.md)
  — Complete; [archive](../finished/A008-0093_global-app-theme-system.md).
  Direction: [ADR 0038](../adr/_legacy/0038-global-app-theme-system.md).

- [A008-0080_coherent-instruction.md](A008-0080_coherent-instruction.md) — Complete;
  [archive](../finished/A008-0080_coherent-instruction.md), verified L1 under
  ADR 0035; L2/L3 not active.

- [A008-0071_nvidia-catalog-images.md](A008-0071_nvidia-catalog-images.md) —
  Complete locally; [archive](../finished/A008-0071_nvidia-catalog-images.md).
- [A008-0070_workbench-help-memory-map.md](A008-0070_workbench-help-memory-map.md) —
  Complete locally; [archive](../finished/A008-0070_workbench-help-memory-map.md),
  workbench context, Help catalog and clustered memory map.
- [A008-0067_engine-package.md](A008-0067_engine-package.md) — Complete locally;
  [archive](../finished/A008-0067_engine-package.md), engine/panel/tool distribution.
- [A008-0066_runtime-preferences.md](A008-0066_runtime-preferences.md) — Complete;
  [archive](../finished/A008-0066_runtime-preferences.md), owner-merged preferences closure.

- [A008-0065_gui-session-controls.md](A008-0065_gui-session-controls.md) —
  Complete locally; session commands, runtime snapshots and model parameters;
  [archived](../finished/A008-0065_gui-session-controls.md).

- [A008-0064_gui-memory-diagnostics.md](A008-0064_gui-memory-diagnostics.md) —
  Complete locally; archived in
  [../finished/A008-0064_gui-memory-diagnostics.md](../finished/A008-0064_gui-memory-diagnostics.md).

- [`A008-0049_source-knowledge-extraction.md`](A008-0049_source-knowledge-extraction.md) —
  Complete; upload wave 2, amends ADR 0020 D7 with D10; archived
  [`../finished/A008-0049_source-knowledge-extraction.md`](../finished/A008-0049_source-knowledge-extraction.md).

- [`../finished/A008-0046_staging-budget.md`](../finished/A008-0046_staging-budget.md) —
  Complete; staging ceiling 8 to 128 and semantic output budget 1024 to 16384.
- [`../finished/A008-0047_analyzer-instruction.md`](../finished/A008-0047_analyzer-instruction.md) —
  Complete; owner-authored analyzer instruction adopted.
- [`../finished/A008-0048_gui-chat-autoscroll.md`](../finished/A008-0048_gui-chat-autoscroll.md) —
  Complete; shell grid capped so the chat transcript scrolls.

- [`A008-0041_source-upload-ingest.md`](A008-0041_source-upload-ingest.md) —
  Complete; source upload ingest program (ADR 0020), all four children merged
  2026-09-03; archived
  [`../finished/A008-0041_source-upload-ingest.md`](../finished/A008-0041_source-upload-ingest.md).
- [`A008-0042_source-extraction-port.md`](A008-0042_source-extraction-port.md) — Merged PR #16.
- [`A008-0043_runtime-source-ingest.md`](A008-0043_runtime-source-ingest.md) — Merged PR #19.
- [`A008-0044_gui-host-upload.md`](A008-0044_gui-host-upload.md) — Merged PR #18.
- [`A008-0045_gui-upload-module.md`](A008-0045_gui-upload-module.md) — Merged PR #17.

- [`A008-0030_a008-owned-gui.md`](A008-0030_a008-owned-gui.md) — Complete;
  product GUI program, all six children merged to `main` 2026-09-02; archived
  [`../finished/A008-0030_a008-owned-gui.md`](../finished/A008-0030_a008-owned-gui.md).
- [`A008-0032_gui-host.md`](A008-0032_gui-host.md) — Merged PR #11.
- [`A008-0033_gui-session.md`](A008-0033_gui-session.md) — Merged PR #10.
- [`A008-0034_gui-chat.md`](A008-0034_gui-chat.md) — Merged PR #12.
- [`A008-0035_gui-composer.md`](A008-0035_gui-composer.md) — Merged PR #8.
- [`A008-0036_gui-terminal.md`](A008-0036_gui-terminal.md) — Merged PR #7.
- [`A008-0037_gui-settings-brand.md`](A008-0037_gui-settings-brand.md) — Merged PR #9.

- [`A008-0038_acp-session-release.md`](A008-0038_acp-session-release.md) —
  Merged PR #13; archived
  [`../finished/A008-0038_acp-session-release.md`](../finished/A008-0038_acp-session-release.md).
- [`A008-0039_gui-test-command.md`](A008-0039_gui-test-command.md) —
  Merged PR #14; archived
  [`../finished/A008-0039_gui-test-command.md`](../finished/A008-0039_gui-test-command.md).
- [`A008-0040_ingest-provenance-relation.md`](A008-0040_ingest-provenance-relation.md) —
  Merged PR #15; archived
  [`../finished/A008-0040_ingest-provenance-relation.md`](../finished/A008-0040_ingest-provenance-relation.md).

- [`A008-0029_cli-slash-and-terminal.md`](A008-0029_cli-slash-and-terminal.md)
  — Complete; archived
  [`../finished/A008-0029_cli-slash-and-terminal.md`](../finished/A008-0029_cli-slash-and-terminal.md).

- [`A008-0021_close-knowledge-model-gap.md`](A008-0021_close-knowledge-model-gap.md)
  — Complete; archived
  [`../finished/A008-0021_close-knowledge-model-gap.md`](../finished/A008-0021_close-knowledge-model-gap.md).

- [`A008-0023_repair-direct-match-eligibility.md`](A008-0023_repair-direct-match-eligibility.md)
  — Merged to `main` 2026-09-02 (PR #2).
- [`A008-0024_semantic-addressing.md`](A008-0024_semantic-addressing.md)
  — Merged to `main` 2026-09-02 (PR #1).
- [`A008-0025_state-history-split.md`](A008-0025_state-history-split.md)
  — Merged to `main` 2026-09-02 (PR #4).
- [`A008-0026_first-class-evidence.md`](A008-0026_first-class-evidence.md)
  — Merged to `main` 2026-09-02 (PR #3).
- [`A008-0027_evidence-lifecycle-intents.md`](A008-0027_evidence-lifecycle-intents.md)
  — Merged to `main` 2026-09-02 (PR #5). Also archived under `docs/finished/`.
- [`A008-0028_storage-redesign.md`](A008-0028_storage-redesign.md)
  — Merged to `main` 2026-09-02 (PR #6). Also archived under `docs/finished/`.
`A008-0066`: [runtime preferences](A008-0066_runtime-preferences.md).
- [A008-0067_engine-package.md](A008-0067_engine-package.md) — In Progress; complete engine and external panel integration.
- [A008-0068_gui-repository-tools.md](A008-0068_gui-repository-tools.md) — Complete; standalone GUI file and Git tools.
- [A008-0081_evidence-lifecycle.md](A008-0081_evidence-lifecycle.md) — Complete; verified L2 evidence lifecycle.
- [A008-0082_association-lifecycle.md](A008-0082_association-lifecycle.md) — Complete; independent L3 associations and one-hop eligibility.

- [A008-0106_client-api-decisions.md](A008-0106_client-api-decisions.md) - Complete; accepted next-stage decisions.
- [A008-0176_resolved-extraction.md](A008-0176_resolved-extraction.md) — Ready; resolved extraction and structured restatement.
- [A008-0229 — State-driven execution](A008-0229_state-driven-execution.md) — Draft; owner-requested development, ACME reuse plan and concrete ADR 0063/0064 conflict resolution awaiting approval.
