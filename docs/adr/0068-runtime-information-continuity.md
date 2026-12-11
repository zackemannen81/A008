# ADR 0068 — Preserve operative information for the continuity benchmark

Status: Accepted for local candidate under explicit owner delegation
Date: 2026-12-11
Task: A008-0234
Authority: PC-LF-03/04/07/10, ADR 0065 and 0057.

For the bounded repair candidate, complete recent dialogue is supplied to the
worker and complete tool rounds are retained in new operational runs under the
existing request ceiling. No mandatory semantic reducer or extra model call.
A hard ceiling stops dispatch instead of silently evicting decision evidence.
The new retention policy is explicitly checkpoint-bound; legacy recovery keeps
its established policy. This refines ADR 0065 for the comparison, not a decision
to retain unlimited history or abandon future selective projection.

The test must establish that previous actual content remains accessible for
decisions. A model's real progression, total resource cost and long-run
selection remain open until controlled comparison. The increase in durable
checkpoint volume is a known tradeoff. No semantic memory or migration authority.
See [handoff](../handoffs/A008-0234.md).
