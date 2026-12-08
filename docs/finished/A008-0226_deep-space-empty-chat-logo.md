# A008-0226 — Deep Space empty-chat logo

Task ID: A008-0226
Parent Task: None
Status: Complete
Owner: Rickard (operator); Copilot (implementation)
Created: 2026-12-08
Last updated: 2026-12-08
Charter frozen at: 2026-12-08

## Read First

- `AGENTS.md`
- `docs/TASK_WORKFLOW.md`
- `docs/PROJECT_BRIEF.md`
- `docs/CONTRIBUTING.md`
- `docs/CURRENT_STATUS.md`
- `docs/SYSTEMDOC.md`
- `docs/JOURNAL.md`
- `docs/FILESTRUCTURE.md`

## Task Summary

Deep Space's empty-chat background is already active. Complete the matching
visual identity by showing the supplied Deep Space logo in the empty-chat
surface while preserving the existing Cyberpunk and ASCII marks.

## Task Charter

### Goal

Make the empty-chat logo reflect the selected theme.

### Primary Deliverable

Deep Space uses `gui/public/logo_space.png`; Cyberpunk keeps
`gui/public/logo_cyberpunk.png`; Neutral and Oldscool keep the existing ASCII
logo.

### In Scope

- Correct the incomplete Deep Space branch in `gui/src/brand/ascii-logo.tsx`.
- Add focused coverage for theme-to-logo selection.
- Update the owning system documentation and task handoff.

### Out of Scope

- Space FX background, theme selection or persistence changes.
- Changes to the logo assets, chat layout or other GUI branding.

### Definition of Done

- Deep Space selects `/logo_space.png` and an accurate accessible label.
- Cyberpunk continues selecting its existing logo.
- Neutral and Oldscool continue rendering the ASCII logo.
- Focused logo tests and GUI typecheck pass.

### Necessity Gate

Contract: `docs/PROJECT_BRIEF.md`, PC-GUI-01
Contract revision: `2b21930af873adf3fdcd4a0975ba660d629e2713`

| Change | Clause and accepted constraint | Outcome; consequence if omitted | Smallest sufficient change | Planned check |
| --- | --- | --- | --- | --- |
| Theme-matched empty-chat logo | PC-GUI-01; preserve existing Cyberpunk and ASCII marks | Deep Space shows branding from another theme or no matching mark | Select the existing public asset based on the observed theme; keep other branches unchanged | Focused mapping tests and GUI typecheck |

### Minimum Verification Gates

- [x] Focused `ascii-logo` tests.
- [x] GUI typecheck.
- [x] `git diff --check` and final scope review.

### Verification Budget

- Live verification purpose / required provider behavior: not required.
- Budget owner / parent allocation: A008-0226.
- Policy revision / inherited or explicit approved limits: local-only; no live calls.
- max_live_verification_cost: 0 SEK.
- max_live_verification_calls: 0.
- max_input_tokens_per_call / max_output_tokens_per_call: not applicable.
- live_call_timeout_seconds: not applicable.
- Approved provider/model routes / credential-source references: none.
- Price reference and checked-at / billing units / currency conversion / allowance: not applicable.
- Observed spend / outstanding reservations / unknown cost / attempts / remaining allowance: 0 SEK / 0 / 0 / 0 / 0.
- Worker allocations or serialized dispatch; resume retains prior usage: single local task.

## References

- `docs/PROJECT_BRIEF.md#pc-gui-01`
- `gui/src/brand/ascii-logo.tsx`
- `gui/src/brand/ascii-logo.test.ts`
- `gui/public/logo_space.png`

## Checklist

- [x] Confirm task ID claim, approved contract addition and existing asset.
- [x] Review current logo component and focused tests.
- [x] Implement theme-aware image selection and regression coverage.
- [x] Verify focused tests, GUI typecheck and diff hygiene.
- [x] Update owning documentation, handoff and task archive.
- [x] Restore `docs/CURRENT_TASK.md` from its template.

## Decisions and Notes

- The Deep Space background remains untouched; the user confirmed it is working.
- The Cyberpunk branch must retain its current asset, CSS class and accessible label.
- The theme observer remains renderer-local and continues to follow live theme changes.

## Charter Amendment Log

- none

## Verification

- Focused logo test:
  `node --experimental-strip-types --import ./test/loader.mjs --test src/brand/ascii-logo.test.ts` (from `gui/`): PASS, 2/2.
- GUI typecheck: `npm run typecheck` (from `gui/`): PASS.
- `git diff --check`: PASS.
- Asset check: `gui/public/logo_space.png` exists.
- No live calls or skipped minimum verification gates.

## Documentation Updates

- [x] `docs/SYSTEMDOC.md`
- [x] Reviewed `docs/CURRENT_STATUS.md`; no status change required.
- [x] `docs/JOURNAL.md` remains for the operator to append on merge.

## Handoff and Follow-ups

- Current state: implementation and local verification complete.
- Next recommended step: review and merge the task branch; operator appends journal on merge.
- Blockers: none.
- Child tasks: none.
- Resume condition: not applicable.
- Open questions: none.

## Finalize When Complete

- Archive this task under `docs/finished/`.
- Restore this template or activate the next approved task.
