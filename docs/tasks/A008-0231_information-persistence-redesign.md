# A008-0231 — Memory information and persistence redesign

Task ID: A008-0231
Parent Task: None
Status: Draft
Owner: Codex (operator/implementation), direction owner Rickard
Created: 2026-12-10
Last updated: 2026-12-10
Charter frozen at: not yet

## Task Summary

Owner requests allocation, charter(s), Ready freeze and implementation from
[the supplied proposal](../concepts_sandbox/A008-information-persistence-redesign.md).
Implement the staged redesign of Memory Engine physical persistence while keeping
semantic behavior, prompts, model requests, selection/order and external identities
unchanged. PlatformStore is explicitly outside this task.

## Authority and current stage

PC-LF-01/03/07/10; CURRENT_MEMORY_MODEL; ADR 0055/0061/0065. Reference baseline
881c788. User's implementation request authorizes implementation work beyond the
proposal's recommended read-only first delivery; it does not authorize destructive
production cutover. Establish and review information requirements, field inventory,
operation contracts and measured baseline before physical design/Ready. Freeze a
concrete bounded charter only after this evidence defines the implementation.
Do not treat schema shape or internal dependencies as product requirements.

## Planned sequence

1. Inventory required information, existing fields and their actual producers and consumers.
2. Define operation read/write sets, errors, atomicity, identity, ordering and parity oracles.
3. Measure a synthetic baseline with fixed inputs; choose the smallest sufficient physical design.
4. Review design against owning contracts; adopt a bounded persistence ADR as needed, then freeze Ready.
5. Implement selective access and persistence with unchanged semantic logic and model contracts.
6. Verify parity, isolation, concurrent commits, rollback/reopen, migration and resource costs on isolated test data.
7. Retire only proved-redundant mechanisms, document actual results and cutover/rollback boundary.
8. Archive, hand off, restore current-task template, integrate and append signed journal.

## Constraints

- No production database mutation during inventory/design; test data are synthetic.
- No semantic fixes, prompt/model-policy changes or PlatformStore redesign.
- No new ACME ownership or package publication inferred from this task.
- Supplied root and concepts-sandbox files are identical SHA256
  b0cff0d74e2dc7fb2db168541832ec723c2483c40457dc32561820d13611f958.
  Preserve the root copy as owner input; version only the referenced sandbox copy.
- Model parity uses identical recorded/fixed responses, not independent random live calls.
- No live requests planned during inventory; any later need resolves the existing budget before dispatch.

## Verification / progress

- Governance and proposal read; current main equals origin/main at 881c788.
- Current SQLite adapter hydrates the whole namespace and captures/projects before/after snapshots per outer atomic mutation. Actual field/consumer and cost audit remains in progress.
- No runtime change, physical schema adoption, migration or performance claim yet.

## Handoff

Current task is Draft, at information inventory. No blocker established. Ready
requires concrete reviewed operations, design and verification gates. Production
cutover, if required, is a separately reviewable final approval action.
