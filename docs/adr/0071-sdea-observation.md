# ADR 0071 — Local SDEA inspection in Memory

Accepted for the local SDEA branch, 2026-12-13, A008-0238. Extends ADRs 0059,
0069 and 0070 under PC-LF-01/03/07/09.

The owner needs to distinguish what exists in long-term memory, what the task
recorded and what actually entered a model request. Preserve those boundaries.

- Stored inspection retains the existing knowledge service, project selection,
  read-only search and bounded graph. Domain inheritance is for presentation.
- A GUI-only authenticated read resolves the conversation and authorized
  project before deriving the same working database path as the session
  coordinator. It opens an existing file read-only, checks the application
  identifier and reads a transactionally consistent revision. A known version
  permits an unchanged response. Pausing, closing or reconnecting an observer
  has no effect on a run. The ordinary durable activity protocol is unchanged.
- Query the selected task while the pane is visible. This samples committed
  changes. It avoids exporting a new stream of raw evidence or introducing
  a second writer in the session process. A saved task is not a process
  liveness signal or a guarantee of valid knowledge.
- Review exact recorded envelopes locally in a separate sandboxed viewer.
  Ship that same file as the standalone viewer. The GUI has no log ingestion
  endpoint. A file can contain sensitive material including provider payloads.
  Viewing and exporting it is an operator action.

The observer surfaces limited previews and actual persisted use reports.
Runtime previews may be incomplete. No new retention, provider calls, memory
policy, cross-project grants or write operations result from inspection.

See [implementation and bounds](../SYSTEMDOC.md) and [verification](../handoffs/A008-0238.md).
