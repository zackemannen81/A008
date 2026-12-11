# Backlog Proposals

Discoverability: this index covers root-level proposal files; the [`_legacy/` index](_legacy/README.md) covers historical proposals.
Member state: proposal files declare a `Status:`; proposals are not active work unless explicitly allocated and chartered.

These proposals are in project direction but are not active unless explicitly
allocated and chartered. A008-0210 remains separately paused before
implementation; see [the paused task](../paused/A008-0210_remove-delete-project-chats.md)
and [handoff](../handoffs/A008-0210.md). A008-0211 and A008-0212 are stopped
and superseded by allocated A008-0214. No replacement A008-0214 charter or
handoff is present in this checkout, so it is not an active task. Preserve the
original records; do not resume their destructive-action scope without a
reviewed replacement charter and resolved trust boundary.

| Proposal | Status | Current relationship |
| --- | --- | --- |
| [`memory-json-field-boundaries.md`](memory-json-field-boundaries.md) | In Progress: A008-0233 | Owner-requested follow-up of memory JSON contracts, growth and ownership; prevent catch-all payloads. |
| [`baseline-regression-fixtures-0229.md`](baseline-regression-fixtures-0229.md) | Proposed | Existing broad-suite failures reproduced on a417712 during A008-0229; exact comparison is retained, no unrelated repair in the replacement task. |
| [`remove-project-chat-with-main-chat-confirmation.md`](remove-project-chat-with-main-chat-confirmation.md) | Paused as A008-0210 | Main-chat-only confirmation remains blocked on a host-verifiable identity/authorization boundary. |
| [`project-open-create-delete-actions.md`](project-open-create-delete-actions.md) | Stopped/superseded by allocated A008-0214 | Original root/main-chat, worktree lifecycle and project-unlink proposal; inactive pending a reviewed replacement charter and resolved trust boundary. |
| [`semantic-model-parity-fixture.md`](semantic-model-parity-fixture.md) | Proposed | Configure the independent semantic model in the Luna parity fixture; not a change to provider defaults and not an active task. |
| [`http-contract-visited-route-coverage.md`](http-contract-visited-route-coverage.md) | Proposed | Repair route/protocol fixture inventory mismatches observed during A008-0201; retain meaningful route coverage. |
| [`multiagent-process-layer.md`](multiagent-process-layer.md) | Open | Decide whether the optional local process supervisor is needed; no A008 dependency is approved. |
| [`multimodal-chat-content.md`](multimodal-chat-content.md) | Superseded by ADR 0045 / A008-0142 | The inherited text-only restriction is withdrawn; ADR 0045 owns canonical content and A008-0142 the migration. |
| [`kie-image-callback-completion.md`](kie-image-callback-completion.md) | Open | Separate KIE image-generation job lifecycle proposal. A008-0221 bounds model image inputs and MCP binary results; it does not replace KIE job polling or establish callback delivery/restart behavior. |
| [`gui-graph-project-fixtures.md`](gui-graph-project-fixtures.md) | Proposed, unallocated | Two GUI fixture failures (233/235) were recorded during A008-0218 task-worktree verification. This is historical, not a current post-merge suite result; revalidate before chartering. |
| [`A008-runtime-context-compaction-budget-recovery.md`](A008-runtime-context-compaction-budget-recovery.md) | Completed/integrated through A008-0196–0199 | Historical plan for bounded intra-turn context, durable checkpoints, live compaction and conservative process-loss recovery. Archives/handoffs retain original evidence; no fresh post-merge acceptance is implied. |
| [`_legacy/`](_legacy/README.md) | Historical | See the [legacy proposal index](_legacy/README.md); these records are not active tasks. |
