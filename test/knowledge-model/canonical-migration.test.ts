import test from "node:test";
import assert from "node:assert/strict";
import Database from "better-sqlite3";
import { createKnowledgeContext } from "../../src/memory/knowledge/read.js";
import { captureSnapshot } from "../../src/memory/knowledge/knowledge-transaction.js";
import { ingest } from "../../src/memory/knowledge/ingest.js";
import {
  asClaimId,
  asProvenanceId,
} from "../../src/memory/knowledge/evidence.js";
import { CanonicalMemoryStore } from "../../src/memory/knowledge/canonical-store.js";
import { SourceEvidenceStore } from "../../src/runtime/source-evidence-store.js";
import {
  auditSchema5Import,
  importSchema5Subset,
} from "../../src/memory/knowledge/canonical-migration.js";
const now = "2026-12-11T12:00:00.000Z";
function fixture() {
  const context = createKnowledgeContext(() => now);
  const source = ingest(
    {
      content: "The file contains conditional patches.",
      speaker: "assistant",
      locator: "conversation:fixture",
      scope: { verified: true },
    },
    { store: context.evidence },
  );
  const utterance = source.utterances[0]!;
  const claim = context.evidence.recordClaim({
    id: asClaimId("old-claim"),
    label: "Conditional patches include SSE2.",
    proposition: {
      kind: "predicate",
      name: "conditional_patch",
      arguments: ["SSE2"],
    },
    certainty: "possible",
    attributedTo: "assistant",
    derivedFrom: { kind: "utterance", id: utterance.id },
    aboutInterval: { from: { unknown: true }, to: null },
    provenanceId: asProvenanceId("old-provenance"),
  });
  context.lifecycle.attach({
    evidenceId: claim.id,
    evidenceKind: "claim",
    severity: "minor",
    creationOccurrenceId: "creation-turn",
    at: now,
  });
  context.lifecycle.reinforceOccurrence({
    evidenceId: claim.id,
    occurrenceId: "old-turn",
    at: now,
  });
  context.labels.attach({
    recordId: claim.id,
    recordKind: "claim",
    tags: ["patches"],
    domains: ["software"],
  });
  return { context, claim, source, snapshot: captureSnapshot(context) };
}
test("schema-5 subset preserves source ownership, original IDs, lifecycle receipts and unknown world time", () => {
  const { snapshot, claim } = fixture();
  assert.deepEqual(auditSchema5Import(snapshot).blockers, []);
  const db = new Database(":memory:");
  try {
    const memory = new CanonicalMemoryStore(db, "a"),
      sources = new SourceEvidenceStore(db, memory.partitionId);
    importSchema5Subset({
      snapshot,
      memory,
      sources,
      projectDisplayName: "Thorium",
      observedAt: now,
    });
    const mapped = memory.lookupExternal("claim", claim.id)!;
    assert.equal(mapped.kind, "knowledge");
    const record = memory.knowledge(mapped.id);
    assert.equal(JSON.parse(record.about_time_json).from.kind, "unknown");
    assert.equal(JSON.parse(record.meaning_json).text, claim.label);
    assert.equal(record.known_at, now);
    assert.equal(
      memory.reinforce(mapped.id, "old-turn", now, "guided_action"),
      false,
    );
    assert.equal(
      memory.reinforce(mapped.id, "creation-turn", now, "guided_action"),
      false,
    );
    assert.equal(db.prepare("PRAGMA foreign_key_check").all().length, 0);
    const source = memory.lookupExternal(
      "utterance",
      snapshot.utterances[0]!.id,
    )!;
    const ref = memory.source(source.id);
    assert.deepEqual(
      sources.utterance(Number(ref.owner_ref), ref.version_ref!),
      snapshot.utterances[0],
    );
  } finally {
    db.close();
  }
});
test("unmapped variants fail before importing anything, never disappear into generic JSON", () => {
  const { snapshot } = fixture();
  const bad = {
    ...snapshot,
    state: { ...snapshot.state, contestedSlotKeys: ["unresolved-address"] },
  };
  const db = new Database(":memory:");
  try {
    const memory = new CanonicalMemoryStore(db, "a"),
      sources = new SourceEvidenceStore(db, memory.partitionId);
    assert.throws(
      () =>
        importSchema5Subset({
          snapshot: bad,
          memory,
          sources,
          projectDisplayName: "Thorium",
          observedAt: now,
        }),
      /not ready/,
    );
    for (const table of [
      "A008_semantic_object",
      "A008_source_artifact",
      "A008_semantic_knowledge",
    ])
      assert.equal(
        (db.prepare(`SELECT COUNT(*) n FROM ${table}`).get() as { n: number })
          .n,
        0,
      );
  } finally {
    db.close();
  }
});
